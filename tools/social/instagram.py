"""Mizwala Instagram helper: check the account, pull reel stats, publish a reel.

Uses the Instagram API with Instagram Login (graph.instagram.com) — no Facebook Page needed.
Token: env INSTAGRAM_TOKEN, or a file tools/.instagram_token (one line, never printed).

  python -I tools/social/instagram.py whoami
  python -I tools/social/instagram.py refresh            # extend the 60-day token (run monthly)
  python -I tools/social/instagram.py stats --days 30    # reel stats -> tools/social/data/
  python -I tools/social/instagram.py publish --video studio/out/ep20/ep20.mp4 \
      --caption-file episodes/ep20/caption_instagram.txt --thumb-ms 1500          # dry run
  python -I tools/social/instagram.py publish ... --confirm                      # really posts

Account safety (by design):
  - Official API only, own account, app in Development mode: no scraping, no password, no unofficial clients.
  - Only GET requests are retried. A POST (create / publish) is never repeated, so a network hiccup
    can't double-post.
  - Rate-limit errors stop the run immediately instead of retrying.
  - publish refuses a video that was already posted (tools/social/data/published.json) unless --force,
    checks the 24h API publishing quota first, and is a dry run unless --confirm.
"""
import argparse, contextlib, datetime as dt, hashlib, json, os, re, shutil, socket, subprocess, sys, tempfile, threading, time, \
    urllib.error, urllib.parse, urllib.request, uuid

VERSION = "v23.0"
IG_API = f"https://graph.instagram.com/{VERSION}"     # Instagram-login tokens (start with "IG")
FB_API = f"https://graph.facebook.com/{VERSION}"      # system-user / Facebook-login tokens
UPLOAD = f"https://rupload.facebook.com/ig-api-upload/{VERSION}"
IG_USER_ID = "17841468452616393"                      # @mizwala.ar (public account id, not a secret)
HERE = os.path.dirname(os.path.abspath(__file__))
TOKEN_FILE = os.path.join(HERE, "..", ".instagram_token")
DATA = os.path.join(HERE, "data")
DURATIONS = os.path.join(DATA, "durations.json")      # media id -> seconds (never changes, cached)
FFPROBE = os.path.join(HERE, "..", "..", "studio", "node_modules", "@remotion",
                       "compositor-win32-x64-msvc", "ffprobe.exe")

REEL_METRICS = ["views", "reach", "likes", "comments", "shares", "saved",
                "total_interactions", "ig_reels_avg_watch_time", "ig_reels_video_view_total_time",
                "reels_skip_rate", "reposts"]   # skip rate = % اللي سحبوا بأول 3 ثواني


def token():
    t = os.environ.get("INSTAGRAM_TOKEN", "").strip()
    if not t and os.path.exists(TOKEN_FILE):
        t = open(TOKEN_FILE, encoding="utf-8").read().strip()
    if not t:
        sys.exit("No token: create tools/.instagram_token (one line) or set INSTAGRAM_TOKEN")
    return t


class ApiError(Exception):
    def __init__(self, code, msg):
        super().__init__(msg)
        self.code = code


RATE_LIMIT_CODES = {4, 17, 32, 613, 80002}   # Meta "too many calls" error codes


def is_ig_token():
    return token().startswith("IG")


def api():
    return IG_API if is_ig_token() else FB_API


def ig():
    """Path segment for the account: 'me' with an Instagram token, the account id otherwise."""
    return "me" if is_ig_token() else IG_USER_ID


def call(path, params=None, method="GET", base=None, data=None, headers=None, timeout=120):
    base = base or api()
    params = dict(params or {})
    params["access_token"] = token()
    url = f"{base}/{path}?{urllib.parse.urlencode(params)}"   # never print: holds the token
    req = urllib.request.Request(url, data=data, headers=headers or {}, method=method)
    tries = 4 if method == "GET" else 1          # never repeat a POST: it could double-post
    for attempt in range(tries):
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                time.sleep(0.3)                  # stay gentle on the API
                return json.loads(r.read().decode("utf-8") or "{}")
        except urllib.error.HTTPError as e:
            body = e.read().decode("utf-8", "replace")
            try:
                err = json.loads(body).get("error", {})
                msg, code = err.get("message", body[:300]), err.get("code")
            except ValueError:
                msg, code = body[:300], None
            if code in RATE_LIMIT_CODES or e.code == 429:
                raise ApiError(code, "rate limit reached — stopped. Try again in an hour.") from None
            if e.code in (500, 502, 503) and attempt < tries - 1:
                time.sleep(10 * (attempt + 1))
                continue
            raise ApiError(code, f"HTTP {e.code}: {msg}") from None
        except urllib.error.URLError as e:
            if attempt < tries - 1:
                time.sleep(5)
                continue
            raise ApiError(None, f"network: {e.reason}") from None


def me():
    if is_ig_token():
        return call("me", {"fields": "user_id,username,account_type,followers_count,media_count"})
    m = call(IG_USER_ID, {"fields": "id,username,followers_count,media_count"})
    m["user_id"], m["account_type"] = m.get("id"), "BUSINESS"
    return m


# ---------- whoami / refresh ----------

def cmd_whoami(_):
    m = me()
    kind = "instagram-login" if is_ig_token() else "system-user"
    print(f"@{m.get('username')}  type={m.get('account_type')}  followers={m.get('followers_count')}  "
          f"posts={m.get('media_count')}  id={m.get('user_id')}  token={kind}")


def cmd_refresh(_):
    if not is_ig_token():
        print("system-user token: never expires, nothing to refresh")
        return
    r = call("refresh_access_token", {"grant_type": "ig_refresh_token"}, base="https://graph.instagram.com")
    new = r.get("access_token")
    if not new:
        sys.exit("refresh failed: no token returned")
    if os.environ.get("INSTAGRAM_TOKEN"):
        sys.exit("Token comes from INSTAGRAM_TOKEN env; refreshed token not saved. Use the file instead.")
    with open(TOKEN_FILE, "w", encoding="utf-8") as f:
        f.write(new)
    days = int(r.get("expires_in", 0)) // 86400
    print(f"token refreshed, valid ~{days} days")


# ---------- stats ----------

_valid_metrics = None   # learned once per run, so a rejected metric doesn't cost a call per reel


def reel_insights(media_id):
    """One call per reel. If Instagram rejects a metric name, probe each metric once on this
    reel, then reuse the accepted list for every other reel."""
    global _valid_metrics

    def parse(r):
        out = {}
        for item in r.get("data", []):
            vals = item.get("values") or [{}]
            out[item["name"]] = item.get("total_value", {}).get("value", vals[0].get("value"))
        return out

    metrics = _valid_metrics or REEL_METRICS
    try:
        return parse(call(f"{media_id}/insights", {"metric": ",".join(metrics)}))
    except ApiError as e:
        if e.code in RATE_LIMIT_CODES:
            raise
        if _valid_metrics is not None:
            return {}                            # this reel has no insights (e.g. too old)
    ok, out = [], {}
    for m in REEL_METRICS:
        try:
            out.update(parse(call(f"{media_id}/insights", {"metric": m})))
            ok.append(m)
        except ApiError as e:
            if e.code in RATE_LIMIT_CODES:
                raise
    _valid_metrics = ok or None
    return out


def recent_media(days):
    since = dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=days)
    fields = "id,caption,media_type,media_product_type,permalink,timestamp,like_count,comments_count,media_url"
    items, after = [], None
    while True:
        p = {"fields": fields, "limit": 50}
        if after:
            p["after"] = after
        r = call(f"{ig()}/media", p)
        for it in r.get("data", []):
            ts = dt.datetime.strptime(it["timestamp"], "%Y-%m-%dT%H:%M:%S%z")
            if ts < since:
                return items
            items.append(it)
        after = r.get("paging", {}).get("cursors", {}).get("after")
        if not after or not r.get("paging", {}).get("next"):
            return items


def reel_duration(m, cache):
    """Video length in seconds, read by ffprobe from the reel's CDN link; cached by media id."""
    if m["id"] in cache:
        return cache[m["id"]]
    url = m.get("media_url")
    if not url or not os.path.exists(FFPROBE):
        return None
    try:
        r = subprocess.run([FFPROBE, "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", url],
                           capture_output=True, text=True, timeout=60)
        d = round(float(r.stdout.strip()), 2)
    except (ValueError, subprocess.TimeoutExpired):
        return None
    cache[m["id"]] = d
    return d


def cmd_stats(a):
    acct = me()
    media = [m for m in recent_media(a.days) if m.get("media_product_type") == "REELS"]
    cache = json.load(open(DURATIONS, encoding="utf-8")) if os.path.exists(DURATIONS) else {}
    rows = []
    for m in media:
        ins = reel_insights(m["id"])
        dur = reel_duration(m, cache)
        avg_ms = ins.get("ig_reels_avg_watch_time")
        rows.append({
            "id": m["id"], "date": m["timestamp"][:10], "permalink": m.get("permalink"),
            "title": " ".join((m.get("caption") or "").translate(
                {0x2066: None, 0x2067: None, 0x2068: None, 0x2069: None}).split("\n")[0].split())[:60],
            "views": ins.get("views"), "reach": ins.get("reach"), "likes": ins.get("likes"),
            "comments": ins.get("comments"), "shares": ins.get("shares"), "saved": ins.get("saved"),
            "avg_watch_s": round(avg_ms / 1000, 1) if avg_ms else None,
            "skip_rate": ins.get("reels_skip_rate"), "reposts": ins.get("reposts"),
            "duration_s": dur,
            "retention": round(avg_ms / 1000 / dur, 3) if avg_ms and dur else None,
        })
    os.makedirs(DATA, exist_ok=True)
    with open(DURATIONS, "w", encoding="utf-8") as f:
        json.dump(cache, f, indent=1)
    snap = {"platform": "instagram", "taken_at": dt.datetime.now().isoformat(timespec="seconds"),
            "username": acct.get("username"), "followers": acct.get("followers_count"), "reels": rows}
    os.makedirs(DATA, exist_ok=True)
    path = os.path.join(DATA, f"instagram_{dt.date.today().isoformat()}.json")
    with open(path, "w", encoding="utf-8") as f:
        json.dump(snap, f, ensure_ascii=False, indent=2)

    print(f"@{snap['username']}  followers={snap['followers']}  reels in last {a.days} days: {len(rows)}")
    print(f"{'date':10}  {'views':>7}  {'reach':>7}  {'likes':>6}  {'shares':>6}  {'saved':>5}  {'avg s':>5}  {'hold':>4}  title")
    for r in rows:
        f = lambda v: "-" if v is None else v
        hold = f"{r['retention'] * 100:.0f}%" if r.get("retention") else "-"
        print(f"{r['date']:10}  {f(r['views']):>7}  {f(r['reach']):>7}  {f(r['likes']):>6}  "
              f"{f(r['shares']):>6}  {f(r['saved']):>5}  {f(r['avg_watch_s']):>5}  {hold:>4}  {r['title']}")
    print(f"saved -> {os.path.relpath(path)}")


# ---------- publish ----------

CLOUDFLARED = shutil.which("cloudflared") or r"C:\Program Files (x86)\cloudflared\cloudflared.exe"


@contextlib.contextmanager
def public_image(path):
    with public_media(cover=path) as urls:
        yield urls["cover"]


@contextlib.contextmanager
def public_media(video=None, cover=None):
    """Temporary public HTTPS links for Instagram's video_url / cover_url (Instagram downloads the files itself).

    Serves only a fresh temp folder holding the video (hard link, no extra disk) and a JPEG copy of the cover,
    through a Cloudflare quick tunnel (random *.trycloudflare.com name, no account, random file names).
    Everything is shut down and deleted on exit."""
    from PIL import Image
    tmp = tempfile.mkdtemp(prefix="mizwala_media_")
    names = {}
    if cover:
        names["cover"] = f"cover_{uuid.uuid4().hex[:10]}.jpg"
        Image.open(cover).convert("RGB").save(os.path.join(tmp, names["cover"]), "JPEG", quality=92)
    if video:
        names["video"] = f"reel_{uuid.uuid4().hex[:10]}.mp4"
        try:
            os.link(video, os.path.join(tmp, names["video"]))
        except OSError:
            shutil.copyfile(video, os.path.join(tmp, names["video"]))
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        port = s.getsockname()[1]
    srv = subprocess.Popen([sys.executable, "-I", "-m", "http.server", str(port), "--bind", "127.0.0.1", "--directory", tmp],
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    cf = subprocess.Popen([CLOUDFLARED, "tunnel", "--no-autoupdate", "--url", f"http://127.0.0.1:{port}"],
                          stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding="utf-8", errors="replace")
    found: list = []
    def drain():                                   # keep reading so cloudflared never blocks on a full pipe
        for line in cf.stdout:
            m = re.search(r"https://[a-z0-9-]+\.trycloudflare\.com", line)
            if m and not found:
                found.append(m.group(0))
    threading.Thread(target=drain, daemon=True).start()
    try:
        for _ in range(120):
            if found or cf.poll() is not None:
                break
            time.sleep(0.5)
        if not found:
            raise ApiError(None, "could not open a temporary link (cloudflared)")
        urls = {k: f"{found[0]}/{n}" for k, n in names.items()}
        for url in urls.values():                  # wait until each link really answers from outside (HEAD: no download)
            for _ in range(60):
                try:
                    with urllib.request.urlopen(urllib.request.Request(url, method="HEAD"), timeout=10) as r:
                        if r.status == 200:
                            break
                except (urllib.error.URLError, OSError):
                    pass
                time.sleep(2)
            else:
                raise ApiError(None, "temporary link never became reachable")
        yield urls
    finally:
        for p in (cf, srv):
            p.terminate()
            try:
                p.wait(timeout=10)
            except subprocess.TimeoutExpired:
                p.kill()
        shutil.rmtree(tmp, ignore_errors=True)


def cmd_cover_test(a):
    """Open the temporary cover link, fetch it like Instagram would, then close it. Posts nothing."""
    with public_image(a.cover) as url:
        with urllib.request.urlopen(url, timeout=20) as r:
            body = r.read()
            print(f"reachable: HTTP {r.status}, {r.headers.get('Content-Type')}, {len(body) / 1e3:.0f} KB from {url.split('/')[2]}")
    print("link closed")


def cmd_publish(a):
    if not os.path.isfile(a.video):
        sys.exit(f"video not found: {a.video}")
    caption = open(a.caption_file, encoding="utf-8").read().strip() if a.caption_file else (a.caption or "")
    size = os.path.getsize(a.video)
    if size > 1024 ** 3:
        sys.exit("video over 1 GB")
    if len(caption) > 2200:
        sys.exit(f"caption is {len(caption)} chars; Instagram max is 2200")
    if caption.count("#") > 30:
        sys.exit("more than 30 hashtags")

    log_path = os.path.join(DATA, "published.json")
    log = json.load(open(log_path, encoding="utf-8")) if os.path.exists(log_path) else []
    h = hashlib.sha1()
    with open(a.video, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    digest = h.hexdigest()
    dup = next((e for e in log if e.get("sha1") == digest), None)
    if dup and not a.force:
        sys.exit(f"this exact video was already posted on {dup['at']}: {dup.get('permalink')}\n"
                 "Add --force only if you really mean to post it again.")

    acct = me()
    uid = acct["user_id"]
    quota = call(f"{uid}/content_publishing_limit", {"fields": "quota_usage,config"}).get("data", [{}])[0]
    used, total = quota.get("quota_usage", 0), quota.get("config", {}).get("quota_total", 50)
    print(f"account : @{acct.get('username')}  ({acct.get('account_type')})")
    print(f"quota   : {used}/{total} API posts in the last 24h")
    print(f"video   : {a.video}  ({size / 1e6:.1f} MB)")
    if a.cover and not os.path.isfile(a.cover):
        sys.exit(f"cover not found: {a.cover}")
    print(f"cover   : {a.cover} (sent via a temporary link)" if a.cover else
          (f"cover   : frame at {a.thumb_ms} ms" if a.thumb_ms is not None else "cover   : Instagram default"))
    print(f"caption : {caption[:120]}{'…' if len(caption) > 120 else ''}")
    if used >= total - 5:
        sys.exit("close to the 24h publishing limit — stopping.")
    if not a.confirm:
        print("\nDry run — nothing uploaded. Add --confirm to post.")
        return

    p = {"media_type": "REELS", "caption": caption, "share_to_feed": "true" if a.feed else "false"}
    if a.thumb_ms is not None:
        p["thumb_offset"] = a.thumb_ms
    # الفيديو والكفر على روابط مؤقتة (إنستغرام بينزّلهم بنفسه). الرفع المباشر (rupload) رفض توكن الـsystem-user
    # بـ"File not found" ووصله 0 بايت، فرجعنا للطريقة الرسمية التانية: video_url.
    # الروابط بتضل مفتوحة لحد ما المعالجة تخلص، وبعدها بتتسكّر وبتنمسح.
    with public_media(video=a.video, cover=a.cover) as urls:
        p["video_url"] = urls["video"]
        if "cover" in urls:
            p["cover_url"] = urls["cover"]
        print("temporary links open", flush=True)
        container = call(f"{uid}/media", p, method="POST")["id"]
        print(f"container {container} created, Instagram is downloading…", flush=True)

        for _ in range(60):                       # up to ~10 min of processing
            st = call(container, {"fields": "status_code,status"})
            code = st.get("status_code")
            if code == "FINISHED":
                break
            if code in ("ERROR", "EXPIRED"):
                sys.exit(f"processing failed: {st.get('status')}")
            print(f"  processing… ({code})", flush=True)
            time.sleep(10)
        else:
            sys.exit("processing timed out; container stays valid 24h — retry publish later")

    post = call(f"{uid}/media_publish", {"creation_id": container}, method="POST")["id"]
    link = call(post, {"fields": "permalink"}).get("permalink")
    os.makedirs(DATA, exist_ok=True)
    log.append({"sha1": digest, "video": os.path.basename(a.video), "media_id": post,
                "permalink": link, "at": dt.datetime.now().isoformat(timespec="seconds")})
    with open(log_path, "w", encoding="utf-8") as f:
        json.dump(log, f, ensure_ascii=False, indent=2)
    print(f"published: {link}")


def main():
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")   # Arabic captions on Windows consoles
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("whoami").set_defaults(fn=cmd_whoami)
    sub.add_parser("refresh").set_defaults(fn=cmd_refresh)
    s = sub.add_parser("stats")
    s.add_argument("--days", type=int, default=30)
    s.set_defaults(fn=cmd_stats)
    p = sub.add_parser("publish")
    p.add_argument("--video", required=True)
    g = p.add_mutually_exclusive_group()
    g.add_argument("--caption-file")
    g.add_argument("--caption")
    p.add_argument("--thumb-ms", type=int, help="cover frame, ms from start")
    p.add_argument("--cover", help="custom cover image (PNG/JPG); sent through a temporary public link")
    c = sub.add_parser("cover-test", help="open the temporary cover link, fetch it, close it (posts nothing)")
    c.add_argument("cover")
    c.set_defaults(fn=cmd_cover_test)
    p.add_argument("--no-feed", dest="feed", action="store_false", help="Reels tab only, not the grid")
    p.add_argument("--confirm", action="store_true", help="actually post (default is a dry run)")
    p.add_argument("--force", action="store_true", help="allow re-posting a video already posted")
    p.set_defaults(fn=cmd_publish)
    a = ap.parse_args()
    try:
        a.fn(a)
    except ApiError as e:
        sys.exit(f"Instagram API error: {e}")


if __name__ == "__main__":
    main()
