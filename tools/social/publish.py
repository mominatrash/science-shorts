"""Mizwala publishing queue (Instagram for now; YouTube/TikTok later).

Flow:  prepare  ->  (you check the preview)  ->  approve  ->  Windows runs it at the set time.

  python -I tools/social/publish.py prepare studio/ep20_tingling_post.md --option 1 \
      --at "2026-11-15 19:00" [--video studio/out/x.mp4] [--thumb-ms 1500]
  python -I tools/social/publish.py list
  python -I tools/social/publish.py approve <id>     # schedules it (Windows Task Scheduler, one-shot)
  python -I tools/social/publish.py cancel <id>
  python -I tools/social/publish.py run <id>         # what the scheduled task calls; posts if approved & due

Nothing is posted unless the item was approved. The post itself goes through
instagram.py publish --confirm, which refuses duplicates and checks the 24h quota.
The PC must be on (signed in) at the scheduled time; if it's off, Windows runs it at next start.
"""
import argparse, datetime as dt, json, os, re, subprocess, sys, uuid

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
DATA = os.path.join(HERE, "data")
QUEUE = os.path.join(DATA, "queue.json")
PREVIEW = os.path.join(HERE, "queue")
LOG = os.path.join(DATA, "publish_log.txt")
BIN = os.path.join(ROOT, "studio", "node_modules", "@remotion", "compositor-win32-x64-msvc")
FFPROBE, FFMPEG = os.path.join(BIN, "ffprobe.exe"), os.path.join(BIN, "ffmpeg.exe")
TASK_FOLDER = "\\Mizwala\\"


# ---------- queue storage ----------

def load():
    return json.load(open(QUEUE, encoding="utf-8")) if os.path.exists(QUEUE) else []


def save(q):
    os.makedirs(DATA, exist_ok=True)
    tmp = QUEUE + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(q, f, ensure_ascii=False, indent=2)
    os.replace(tmp, QUEUE)


def find(q, item_id):
    for it in q:
        if it["id"] == item_id:
            return it
    sys.exit(f"no queue item {item_id}")


def log(msg):
    os.makedirs(DATA, exist_ok=True)
    with open(LOG, "a", encoding="utf-8") as f:
        f.write(f"[{dt.datetime.now().isoformat(timespec='seconds')}] {msg}\n")


# ---------- post.md parsing ----------

def parse_post(path, option):
    text = open(path, encoding="utf-8").read()
    m = re.search(rf"^##\s*خيار\s*{option}\s*$(.*?)(?=^##\s|^---\s*$|\Z)", text, re.M | re.S)
    if not m:
        sys.exit(f"'## خيار {option}' not found in {path}")
    caption = m.group(1).strip()
    vids = re.findall(r"`(out/[^`]+\.mp4)`", text)
    cover = re.findall(r"`(out/[^`]+cover[^`]*\.png)`", text)
    base = os.path.join(ROOT, "studio")
    return (caption, os.path.join(base, vids[0]) if vids else None,
            os.path.join(base, cover[0]) if cover else None)


# ---------- video checks ----------

def probe(video):
    r = subprocess.run([FFPROBE, "-v", "error", "-select_streams", "v:0",
                        "-show_entries", "stream=width,height,codec_name,r_frame_rate",
                        "-show_entries", "format=duration,size", "-of", "json", video],
                       capture_output=True, text=True)
    if r.returncode:
        return None
    j = json.loads(r.stdout)
    s, f = j["streams"][0], j["format"]
    num, den = (s.get("r_frame_rate") or "0/1").split("/")
    return {"w": s["width"], "h": s["height"], "codec": s["codec_name"],
            "fps": round(int(num) / max(int(den), 1), 2),
            "dur": float(f["duration"]), "mb": int(f["size"]) / 1e6}


def check(info, caption):
    problems = []
    if info:
        if abs(info["w"] / info["h"] - 9 / 16) > 0.01:
            problems.append(f"aspect {info['w']}x{info['h']} is not 9:16")
        if not 3 <= info["dur"] <= 900:
            problems.append(f"duration {info['dur']:.1f}s outside 3s–15min")
        if info["codec"] not in ("h264", "hevc"):
            problems.append(f"codec {info['codec']} (Instagram wants H.264/HEVC)")
        if info["mb"] > 1000:
            problems.append(f"file {info['mb']:.0f} MB > 1 GB")
        if info["fps"] > 60:
            problems.append(f"{info['fps']} fps > 60")
    if len(caption) > 2200:
        problems.append(f"caption {len(caption)} chars > 2200")
    if caption.count("#") > 30:
        problems.append("more than 30 hashtags")
    return problems


def frame_preview(video, ms, out):
    subprocess.run([FFMPEG, "-y", "-v", "error", "-ss", f"{ms / 1000:.3f}", "-i", video,
                    "-frames:v", "1", "-vf", "scale=540:-1", out], capture_output=True)
    return os.path.exists(out)


# ---------- Windows Task Scheduler ----------

def ps(cmd):
    return subprocess.run(["powershell", "-NoProfile", "-NonInteractive", "-Command", cmd],
                          capture_output=True, text=True)


def schedule_task(item):
    at = dt.datetime.fromisoformat(item["at"])
    script = os.path.abspath(__file__)
    action_args = f'-I "{script}" run {item["id"]}'
    cmd = (
        f"$a = New-ScheduledTaskAction -Execute '{sys.executable}' -Argument '{action_args}' -WorkingDirectory '{ROOT}';"
        f"$t = New-ScheduledTaskTrigger -Once -At ([datetime]'{at.isoformat()}');"
        "$s = New-ScheduledTaskSettingsSet -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Hours 1);"
        f"Register-ScheduledTask -TaskPath '{TASK_FOLDER}' -TaskName 'post-{item['id']}' -Action $a -Trigger $t "
        "-Settings $s -Description 'Mizwala: publish one approved reel' -Force | Out-Null"
    )
    r = ps(cmd)
    if r.returncode:
        sys.exit(f"could not create the Windows scheduled task:\n{r.stderr.strip()}")


def unschedule_task(item_id):
    ps(f"Unregister-ScheduledTask -TaskPath '{TASK_FOLDER}' -TaskName 'post-{item_id}' -Confirm:$false "
       "-ErrorAction SilentlyContinue")


# ---------- commands ----------

def cmd_prepare(a):
    caption, vid_from_md, cover = parse_post(a.post, a.option)
    video = os.path.abspath(a.video) if a.video else vid_from_md
    if not video or not os.path.isfile(video):
        sys.exit(f"video not found: {video} (pass --video)")
    at = dt.datetime.strptime(a.at, "%Y-%m-%d %H:%M")
    if at <= dt.datetime.now() + dt.timedelta(minutes=5):
        sys.exit("--at must be at least 5 minutes in the future")
    info = probe(video)
    problems = check(info, caption)

    item = {"id": uuid.uuid4().hex[:6], "platform": "instagram",
            "episode": os.path.basename(a.post).replace("_post.md", ""),
            "post_md": os.path.relpath(a.post, ROOT), "option": a.option,
            "video": os.path.relpath(video, ROOT), "cover_png": os.path.relpath(cover, ROOT) if cover and not a.no_cover else None,
            "caption": caption, "thumb_ms": a.thumb_ms, "at": at.isoformat(timespec="minutes"),
            "status": "pending_approval", "created": dt.datetime.now().isoformat(timespec="seconds")}
    os.makedirs(PREVIEW, exist_ok=True)
    thumb = os.path.join(PREVIEW, f"{item['id']}_cover_frame.jpg")
    has_thumb = frame_preview(video, a.thumb_ms, thumb)
    q = load()
    q.append(item)
    save(q)

    print(f"queued {item['id']}  ({item['episode']}, option {a.option})  -> NOT approved yet")
    print(f"when    : {at:%a %Y-%m-%d %H:%M} (local time)")
    print(f"video   : {item['video']}" + (f"  {info['w']}x{info['h']} {info['codec']} {info['fps']}fps "
                                          f"{info['dur']:.1f}s {info['mb']:.1f}MB" if info else "  (could not probe)"))
    print(f"cover   : frame at {a.thumb_ms} ms" + (f" -> {os.path.relpath(thumb, ROOT)}" if has_thumb else ""))
    if cover and not a.no_cover:
        print(f"          custom cover {item['cover_png']} will be sent (temporary link) — the frame is only a fallback")
    print("caption :\n" + "\n".join("   " + line for line in caption.splitlines()))
    if problems:
        print("\nPROBLEMS:\n" + "\n".join("  - " + p for p in problems))
        print("Fix these, cancel this item, and prepare again.")
    else:
        print(f"\nLooks good. To schedule:  python -I tools/social/publish.py approve {item['id']}")


def cmd_approve(a):
    q = load()
    it = find(q, a.id)
    if it["status"] != "pending_approval":
        sys.exit(f"{a.id} is {it['status']}, not pending_approval")
    if dt.datetime.fromisoformat(it["at"]) <= dt.datetime.now():
        sys.exit("its time has passed — cancel it and prepare again with a new --at")
    if problems := check(probe(os.path.join(ROOT, it["video"])), it["caption"]):
        sys.exit("still has problems: " + "; ".join(problems))
    schedule_task(it)
    it["status"], it["approved"] = "scheduled", dt.datetime.now().isoformat(timespec="seconds")
    save(q)
    log(f"{a.id} approved for {it['at']}")
    print(f"{a.id} scheduled for {it['at']} — Windows task {TASK_FOLDER}post-{a.id}")


def cmd_cancel(a):
    q = load()
    it = find(q, a.id)
    if it["status"] in ("published", "publishing"):
        sys.exit(f"{a.id} is already {it['status']}")
    unschedule_task(a.id)
    it["status"] = "cancelled"
    save(q)
    log(f"{a.id} cancelled")
    print(f"{a.id} cancelled")


def cmd_list(_):
    q = load()
    if not q:
        print("queue is empty")
    for it in q:
        extra = f"  {it.get('permalink')}" if it.get("permalink") else (f"  {it.get('error')}" if it.get("error") else "")
        print(f"{it['id']}  {it['status']:16} {it['at']}  {it['platform']:9} {it['episode']} (option {it['option']}){extra}")


def cmd_run(a):
    q = load()
    it = find(q, a.id)
    if it["status"] != "scheduled":
        log(f"{a.id} run skipped: status {it['status']}")
        return
    if dt.datetime.now() < dt.datetime.fromisoformat(it["at"]) - dt.timedelta(minutes=2):
        log(f"{a.id} run skipped: too early")
        return
    it["status"] = "publishing"
    save(q)
    cap = os.path.join(PREVIEW, f"{it['id']}_caption.txt")
    os.makedirs(PREVIEW, exist_ok=True)
    with open(cap, "w", encoding="utf-8") as f:
        f.write(it["caption"])
    cmd = [sys.executable, "-I", os.path.join(HERE, "instagram.py"), "publish",
           "--video", os.path.join(ROOT, it["video"]), "--caption-file", cap,
           "--thumb-ms", str(it["thumb_ms"]), "--confirm"]
    if it.get("cover_png") and os.path.isfile(os.path.join(ROOT, it["cover_png"])):
        cmd += ["--cover", os.path.join(ROOT, it["cover_png"])]
    r = subprocess.run(cmd,
                       capture_output=True, text=True, encoding="utf-8", cwd=ROOT)
    out = (r.stdout + r.stderr).strip()
    q = load()
    it = find(q, a.id)
    link = re.search(r"published: (\S+)", out)
    if r.returncode == 0 and link:
        it["status"], it["permalink"] = "published", link.group(1)
        it["published"] = dt.datetime.now().isoformat(timespec="seconds")
    else:
        it["status"], it["error"] = "failed", out.splitlines()[-1][:300] if out else f"exit {r.returncode}"
    save(q)
    log(f"{a.id} {it['status']}: {out[-500:]}")
    unschedule_task(a.id)


def main():
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("prepare")
    p.add_argument("post", help="studio/epN_<topic>_post.md")
    p.add_argument("--option", type=int, default=1)
    p.add_argument("--at", required=True, help='local time, "YYYY-MM-DD HH:MM"')
    p.add_argument("--video")
    p.add_argument("--thumb-ms", type=int, default=0)
    p.add_argument("--no-cover", action="store_true", help="don't send the custom cover PNG from the post file")
    p.set_defaults(fn=cmd_prepare)
    for name, fn in (("approve", cmd_approve), ("cancel", cmd_cancel), ("run", cmd_run)):
        s = sub.add_parser(name)
        s.add_argument("id")
        s.set_defaults(fn=fn)
    sub.add_parser("list").set_defaults(fn=cmd_list)
    a = ap.parse_args()
    a.fn(a)


if __name__ == "__main__":
    main()
