"""Find and download CC0 sound effects from Freesound for ep34 (runs on GitHub Actions).
studio/sfx34.txt: one line per sound: "<key> <query words...>"  (or "<key> id <freesound id>" for a known sound).
For each query it reads Freesound's own search page filtered to Creative Commons 0, opens the top sounds' pages,
checks the license on the page says CC0, and saves the page's preview mp3 as
studio/public/ep34_bridge/sfx_cand/<key>__<id>.mp3, with title, author, url, duration, downloads and license in cand.json.
"""
import json, os, re, sys, time, urllib.parse, urllib.request, html

UA = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) sfx-fetch"}
OUT = os.environ.get("SFX_OUT", "studio/public/ep34_bridge/sfx_cand")
os.makedirs(OUT, exist_ok=True)

def get(url):
    for i in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40) as r:
                return r.read()
        except Exception as e:
            print("retry", url, e, flush=True); time.sleep(3 + 3 * i)
    return b""

def page(sid):
    url = f"https://freesound.org/s/{sid}/"
    h = get(url).decode("utf-8", "replace")
    if not h: return None
    lic = "Creative Commons 0" in h or "creativecommons.org/publicdomain/zero" in h
    mp3 = re.search(r'property="og:audio" content="([^"]+)"', h) or re.search(r'(https://cdn\.freesound\.org/previews/[^"\']+-hq\.mp3)', h)
    title = re.search(r'property="og:title" content="([^"]+)"', h)
    user = re.search(r'freesound\.org/people/([^/"]+)/', h)
    return {"id": sid, "url": url, "cc0": lic, "mp3": mp3.group(1) if mp3 else None,
            "title": html.unescape(title.group(1)) if title else "", "author": user.group(1) if user else ""}

res = json.load(open(f"{OUT}/cand.json")) if os.path.exists(f"{OUT}/cand.json") else {}
for line in open(os.environ.get("SFX_LIST", "studio/sfx34.txt"), encoding="utf-8"):
    w = line.split()
    if not w or w[0].startswith("#"): continue
    key, rest = w[0], w[1:]
    if rest[0] == "id": ids = rest[1:]
    else:
        q = " ".join(rest)
        s = get("https://freesound.org/search/?" + urllib.parse.urlencode({"q": q, "f": 'license:"Creative Commons 0"', "s": "Downloads (most first)"})).decode("utf-8", "replace")
        ids = []
        for m in re.finditer(r'/people/[^/]+/sounds/(\d+)/', s):
            if m.group(1) not in ids: ids.append(m.group(1))
        ids = ids[:4]
        print(key, q, "->", ids, flush=True)
    for sid in ids:
        info = page(sid)
        if not info or not info["cc0"] or not info["mp3"]:
            print("skip", sid, info and (info["cc0"], bool(info["mp3"]))); continue
        u = info["mp3"]; u = u[u.rfind("https://"):]   # Freesound's og:audio can come as "https://freesound.orghttps://cdn..."
        data = get(u.replace("-lq.mp3", "-hq.mp3")) if u.endswith("-lq.mp3") else b""
        if len(data) < 2000: data = get(u)
        if len(data) < 2000: continue
        fn = f"{key}__{sid}.mp3"
        open(f"{OUT}/{fn}", "wb").write(data)
        info["file"] = fn; info["key"] = key; info["license"] = "CC0 1.0 (checked on the sound's Freesound page)"
        res[fn] = info
        print("saved", fn, info["title"], "by", info["author"], flush=True)
        time.sleep(1)
json.dump(res, open(f"{OUT}/cand.json", "w"), ensure_ascii=False, indent=1)
