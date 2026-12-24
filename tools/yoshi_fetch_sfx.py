"""CC0 sound effects from Freesound (runs on GitHub Actions). List: "<key> <seconds at most> <query>" or "<key> id <id> ...".
Best matches first, not the most downloaded; writes after every sound, so a stop loses nothing."""
import concurrent.futures as cf, json, os, sys, threading, time, urllib.parse
sys.argv = [sys.argv[0]]
src = open(os.path.join(os.path.dirname(__file__), 'ep34_fetch_sfx.py'), encoding='utf-8').read().split('\nres = ')[0]
exec(src)  # get(), page(), OUT
import re
res, lock, t0 = json.load(open(f'{OUT}/cand.json')) if os.path.exists(f'{OUT}/cand.json') else {}, threading.Lock(), time.time()

def one(line):
    w = line.split()
    key = w[0]
    if w[1] == 'id': ids = w[2:]
    else:
        q = {'q': ' '.join(w[2:]), 'f': f'license:"Creative Commons 0" duration:[0 TO {w[1]}]', 's': 'Automatic by relevance'}
        s = get('https://freesound.org/search/?' + urllib.parse.urlencode(q)).decode('utf-8', 'replace')
        ids = list(dict.fromkeys(re.findall(r'/people/[^/]+/sounds/(\d+)/', s)))[:4]
    print(key, w[1:], '->', ids, flush=True)
    for sid in ids:
        if time.time() - t0 > 1500: return
        i = page(sid)
        if not i or not i['cc0'] or not i['mp3']: print('skip', sid, flush=True); continue
        u = i['mp3']; u = u[u.rfind('https://'):]
        d = get(u.replace('-lq.mp3', '-hq.mp3')) if u.endswith('-lq.mp3') else get(u)
        if not 2000 < len(d) < 3_000_000: print('size', sid, len(d), flush=True); continue
        i['file'] = f'{key}__{sid}.mp3'; i['key'] = key; i['license'] = "CC0 1.0 (checked on the sound's Freesound page)"
        with lock:
            open(f"{OUT}/{i['file']}", 'wb').write(d); res[i['file']] = i
            json.dump(res, open(f'{OUT}/cand.json', 'w'), ensure_ascii=False, indent=1)
        print('saved', i['file'], i['title'], flush=True)

L = [l for l in open(os.environ['SFX_LIST'], encoding='utf-8') if l.strip() and l[0] != '#']
with cf.ThreadPoolExecutor(4) as p: list(p.map(one, L))
