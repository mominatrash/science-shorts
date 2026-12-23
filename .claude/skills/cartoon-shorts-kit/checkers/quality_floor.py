#!/usr/bin/env python3
"""The quality floor: no video leaves below the approved harbour scene.

    python quality_floor.py VIDEO [--sheet out.jpg] [--json]        needs ffmpeg, numpy, opencv

Prints PASS or FAIL per line and ends with RESULT; the exit code is 1 on FAIL.
It measures how clean and rich the picture is, not whether the drawing is good: look at the sheet as well.
"""
import json
import os
import re
import subprocess
import sys

import cv2
import numpy as np

REF = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'references', 'quality_floor')


def run(*command, **more):
    return subprocess.run(command, capture_output=True, **more)


def probe(video):
    what = 'stream=codec_type,width,height,r_frame_rate:format=duration'
    j = json.loads(run('ffprobe', '-v', 'error', '-show_entries', what, '-of', 'json', video, text=True, check=True).stdout)
    s = next(q for q in j['streams'] if q['codec_type'] == 'video')
    a, b = map(int, s['r_frame_rate'].split('/'))
    sound = any(q['codec_type'] == 'audio' for q in j['streams'])
    return dict(w=s['width'], h=s['height'], fps=a / b, dur=float(j['format']['duration']), sound=sound)


def frames(video, p, every):
    """every n-th frame, decoded one after the other"""
    pick = ['-vf', f"select='not(mod(n,{every}))'", '-fps_mode', 'passthrough']
    c = ['ffmpeg', '-v', 'error', '-i', video, *pick, '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-']
    pipe, size = subprocess.Popen(c, stdout=subprocess.PIPE), p['w'] * p['h'] * 3
    while len(b := pipe.stdout.read(size)) == size:
        yield np.frombuffer(b, np.uint8).reshape(p['h'], p['w'], 3)


def picture(f):
    """crispness, middle detail, share of the frame with detail, compression blocks, light parts, burnt-out share"""
    g = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY).astype(np.float32)
    b1, b2, b4 = (cv2.GaussianBlur(g, (0, 0), s) for s in (0.7, 1.4, 2.8))
    fine, mid, low = np.abs(g - b1), np.abs(b1 - b2), np.abs(b2 - b4)
    e = low > np.percentile(low, 80)  # only where there is something to see
    h, w = g.shape
    dh, dw = h // 12, w // 7
    tiles = [low[y : y + dh, x : x + dw].mean() for y in range(0, h - dh + 1, dh) for x in range(0, w - dw + 1, dw)]
    dx = np.abs(np.diff(g, axis=1)).mean(0)
    k = np.arange(len(dx)) % 8 == 7  # the seams of the coder's 8-pixel blocks
    return (
        fine[e].mean() / low[e].mean(),
        mid[e].mean() / low[e].mean(),
        np.mean(np.array(tiles) > 0.55),
        dx[k].mean() / max(1e-3, dx[~k].mean()),
        np.percentile(g, 95) / 255,
        (f.min(-1) >= 252).mean(),
    )


def measure(video):
    p = probe(video)
    every = max(1, round(p['fps'] * max(0.25, p['dur'] / 120)))
    m = np.array([picture(f) for f in frames(video, p, every)])
    o = dict(
        p,
        crisp=float(np.median(m[:, 0])),
        crisp_low=float(np.percentile(m[:, 0], 10)),
        middle=float(np.median(m[:, 1])),
        filled=float(np.median(m[:, 2])),
        blocks=float(np.median(m[:, 3])),
        p95=float(np.median(m[:, 4])),
        burnt=float(np.percentile(m[:, 5], 90)),
        still=0.0,
    )
    if p['dur'] < 200:
        small = [
            cv2.resize(cv2.cvtColor(f, cv2.COLOR_BGR2GRAY), (108, 192), interpolation=cv2.INTER_AREA).astype(np.float32)
            for f in frames(video, p, 1)
        ]
        o['still'] = float(np.mean([np.abs(a - b).mean() < 0.12 for a, b in zip(small, small[1:])] or [0]))
    if p['sound']:
        t = run('ffmpeg', '-hide_banner', '-i', video, '-af', 'ebur128=peak=true', '-f', 'null', '-', text=True).stderr
        t = t[t.rfind('Summary:') :]
        o['lufs'] = float(re.search(r'I:\s+(-?[\d.]+)', t)[1])
        o['peak'] = float(re.search(r'Peak:\s+(-?[\d.]+)', t)[1])
    return o


def sheet(video, p, to):
    """approved crops above, as many crops of this video below, one to one, each where its frame has most detail"""
    good = [cv2.imread(os.path.join(REF, q)) for q in sorted(os.listdir(REF)) if q.endswith('.jpg')]
    (h, w), n, mine = good[0].shape[:2], len(good), []
    for i in range(n):
        at = str(p['dur'] * (i + 0.5) / n)
        raw = run('ffmpeg', '-v', 'error', '-ss', at, '-i', video, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-').stdout
        f = np.frombuffer(raw, np.uint8).reshape(p['h'], p['w'], 3)
        g = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY)
        spots = [(y, x) for y in range(0, p['h'] - h + 1, 80) for x in range(0, p['w'] - w + 1, 80)]
        y, x = max(spots, key=lambda q: cv2.Laplacian(g[q[0] : q[0] + h : 2, q[1] : q[1] + w : 2], cv2.CV_32F).std())
        mine.append(f[y : y + h, x : x + w])
    rows = [np.hstack([np.pad(a, ((0, 8), (0, 8), (0, 0))) for a in q]) for q in (good, mine)]
    cv2.imwrite(to, np.vstack(rows), [cv2.IMWRITE_JPEG_QUALITY, 93])
    print('sheet: approved crops on top, this video below, pixels one to one')


def main():
    video = sys.argv[1]
    o = measure(video)
    if '--json' in sys.argv:
        print(json.dumps(o))
        return 0
    floor = json.load(open(os.path.join(REF, 'floor.json')))
    bad = 0
    for k, (what, lo, hi) in floor['limits'].items():
        x = o.get(k)
        ok = x is not None and (lo is None or x >= lo) and (hi is None or x <= hi)
        bad += not ok
        limit = ' '.join([f'>= {lo}'] * (lo is not None) + [f'<= {hi}'] * (hi is not None))
        value = 'missing' if x is None else round(x, 3)
        print('PASS' if ok else 'FAIL', f'{what}: {value} | floor {limit} | approved {round(floor["approved"].get(k, 0), 3)}')
    if '--sheet' in sys.argv:
        sheet(video, o, sys.argv[sys.argv.index('--sheet') + 1])
    print('RESULT:', 'FAIL' if bad else 'PASS')
    return int(bad > 0)


if __name__ == '__main__':
    if len(sys.argv) < 2 or sys.argv[1].startswith('-'):
        sys.exit(__doc__)
    sys.exit(main())
