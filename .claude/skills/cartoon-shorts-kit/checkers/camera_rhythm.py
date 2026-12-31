#!/usr/bin/env python3
"""The rhythm of the camera and the colours of the picture, beside the numbers of the frame study (references/frame_study.md).

    python camera_rhythm.py VIDEO [--night] [--sheets FOLDER] [--csv frames.csv]        needs ffmpeg, numpy, opencv; about a minute for a minute of film

Every pair of pictures is measured. Speeds are % of the picture's width per second, pan and zoom together; the band of the
subtitles is left out. A move is fast above 45 for 4 pictures, a stretch is calm below 14 for 10; lengths are counted in
pictures of 1/30 s, whatever the film has.
It prints your number, the study's number and the range to stay in. `look` is a line to think about, not a fault: a
film of one long take has fewer fast moves. --night: the goals of a night for brightness and dark. Strong colour above 30 % of the
picture is tiring for the eye, by day and by night.
--sheets writes every single picture of the film, 24 to a sheet, numbered: for studying a film, yours or another.
"""
import argparse
import csv
import json
import os
import subprocess
from concurrent.futures import ThreadPoolExecutor

import cv2
import numpy as np

W, H = 540, 960
WORDS = slice(600, 790)  # the subtitles
# name, number of the study, from, to
GOALS = [
    ('speed, median', 30, 18, 45),
    ('calm (below 14), % of the time', 33, 20, 45),
    ('in between (14-45), % of the time', 24, 14, 40),
    ('one calm stretch, pictures', 23, 14, 40),
    ('fast moves a minute', 26, 18, 32),
    ('a fast move: pictures to its peak', 13, 7, 18),
    ('a fast move: pictures to settle', 15, 10, 26),
    ('pictures held twice, %', 0, 0, 1),
    ('mean brightness, 0-255', 121, 90, 140),
    ('strong colour, % of the picture', 27, 5, 30),
    ('dark, % of the picture', 2, 0, 8),
]
NIGHT = {'mean brightness, 0-255': (55, 100), 'dark, % of the picture': (0, 50)}


def pictures(video):
    c = ['ffmpeg', '-v', 'error', '-i', video, '-vf', f'scale={W}:{H}:flags=area', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-']
    pipe, size = subprocess.Popen(c, stdout=subprocess.PIPE), W * H * 3
    while len(b := pipe.stdout.read(size)) == size:
        yield np.frombuffer(b, np.uint8).reshape(H, W, 3)


def rate(video):
    c = ['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=r_frame_rate', '-of', 'json', video]
    a, b = json.loads(subprocess.run(c, capture_output=True, check=True, text=True).stdout)['streams'][0]['r_frame_rate'].split('/')
    return int(a) / int(b)


def step(pair):
    """how the camera went from one picture to the next: right, down (pixels), larger (part of 1), turned (degrees), and how much changed"""
    p, q = pair
    change = float(np.abs(p.astype(int) - q).mean())
    m = np.full(p.shape, 255, np.uint8)
    m[WORDS] = 0
    a = cv2.goodFeaturesToTrack(p, 700, 0.006, 9, mask=m)
    if a is None or len(a) < 12:
        return 0, 0, 0, 0, change
    b, ok, _ = cv2.calcOpticalFlowPyrLK(p, q, a, None, winSize=(25, 25), maxLevel=4)
    ok, middle = ok.ravel() == 1, (W / 2, H / 2)
    a, b = a[ok, 0] - middle, b[ok, 0] - middle
    if len(a) < 12:
        return 0, 0, 0, 0, change
    m, _ = cv2.estimateAffinePartial2D(a, b, method=cv2.RANSAC, ransacReprojThreshold=1.2, maxIters=3000)
    if m is None:
        return 0, 0, 0, 0, change
    return m[0, 2], m[1, 2], np.hypot(m[0, 0], m[1, 0]) - 1, np.degrees(np.arctan2(m[1, 0], m[0, 0])), change


def colours(f):
    """mean brightness, dark share, share of strong colour, without the subtitles"""
    f = np.delete(cv2.resize(f, (360, 640), interpolation=cv2.INTER_AREA), np.s_[400:520], 0)
    g, lab = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY), cv2.cvtColor(f.astype(np.float32) / 255, cv2.COLOR_BGR2LAB)
    return g.mean(), (g < 40).mean() * 100, (np.hypot(lab[..., 1], lab[..., 2]) > 45).mean() * 100


def runs(on, least):
    edge = np.flatnonzero(np.diff(np.r_[0, on.astype(int), 0]))
    return [(a, b) for a, b in edge.reshape(-1, 2) if b - a >= least]


def measure(video, sheets=None):
    fps, before, steps, tones, page, n = rate(video), None, [], [], [], 0
    cv2.setNumThreads(1)
    if sheets:
        os.makedirs(sheets, exist_ok=True)

    def turn_page():
        rows = page + [np.zeros_like(page[0])] * (24 - len(page))
        cv2.imwrite(f'{sheets}/sheet_{(n - 1) // 24:03d}.jpg', np.vstack([np.hstack(rows[r : r + 8]) for r in (0, 8, 16)]), [1, 88])
        page.clear()

    with ThreadPoolExecutor(os.cpu_count()) as pool:
        waiting = []
        for f in pictures(video):
            g = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY)
            if before is not None:
                waiting.append(pool.submit(step, (before, g)))
            if n % 5 == 0:
                tones.append(colours(f))
            if sheets:
                s = cv2.resize(f, (300, 533), interpolation=cv2.INTER_AREA)
                for colour, thick in (((0, 0, 0), 4), ((255, 255, 255), 1)):
                    cv2.putText(s, f'{n}  {n / fps:.2f}', (6, 20), 0, 0.55, colour, thick)
                page.append(s)
            before, n = g, n + 1
            if len(page) == 24:
                turn_page()
            while len(waiting) > 64:  # so that a long film does not fill the memory
                steps.append(waiting.pop(0).result())
        steps += [w.result() for w in waiting]
        if page:
            turn_page()
    a = np.array([(0, 0, 0, 0, 99)] + steps, float) * [100 * fps / W, 100 * fps / W, 100 * fps, fps, 1]
    return fps, a, np.array(tones)


def rhythm(fps, a, tones):
    unit = fps / 30  # so many pictures of this film in 1/30 s
    pan = np.hypot(a[:, 0], a[:, 1])
    v = np.hypot(pan, 0.6 * np.abs(a[:, 2]))
    lost = (np.abs(a[:, 2]) > 400) | (pan > 900)  # a cut, a flash
    x = np.arange(len(v))
    v = np.interp(x, x[~lost], v[~lost])
    v = np.array([np.median(v[max(0, i - 1) : i + 2]) for i in x])
    fast = []
    for s, e in runs(v > 45, max(2, 4 * unit)):
        if fast and s - fast[-1][1] < 5 * unit:
            fast[-1][1] = e
        else:
            fast.append([s, e])
    up, down = [], []
    for s, e in fast:
        top = s + int(np.argmax(v[s:e]))
        slow = v < 0.2 * v[top]
        up.append(next((top - i for i in range(top, -1, -1) if slow[i]), top))
        down.append(next((i - top for i in range(top, len(v)) if slow[i]), len(v) - 1 - top))
    calm = runs(v < 14, 10 * unit)
    middle = lambda q: float(np.median(q)) if len(q) else 0.0
    bright, dark, strong = np.median(tones, 0)
    held = float((a[1:, 4] < 0.05).mean() * 100)
    values = [
        middle(v), (v < 14).mean() * 100, ((v >= 14) & (v < 45)).mean() * 100, middle([e - s for s, e in calm]) / unit,
        len(fast) / (len(v) / fps / 60), middle(up) / unit, middle(down) / unit, held, bright, strong, dark,
    ]  # fmt: skip
    return v, values, fast, calm


def main():
    q = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    q.add_argument('video')
    q.add_argument('--night', action='store_true')
    q.add_argument('--sheets')
    q.add_argument('--csv')
    o = q.parse_args()
    fps, a, tones = measure(o.video, o.sheets)
    v, values, fast, calm = rhythm(fps, a, tones)
    print(f'{len(a)} pictures, {len(a) / fps:.1f} s\n{"":40}{"yours":>8}{"study":>8}   stay in')
    for (name, study, lo, hi), x in zip(GOALS, values):
        lo, hi = NIGHT.get(name, (lo, hi)) if o.night else (lo, hi)
        print(f'{name:40}{x:8.1f}{study:8g}   {lo:g}-{hi:g}{"" if lo <= x <= hi else "   look"}')
    print('fast moves at (s):', ', '.join(f'{s / fps:.1f}-{e / fps:.1f}' for s, e in fast) or 'none')
    long = [(s, e) for s, e in calm if e - s > 3 * fps]
    if long:
        print('calm for more than three seconds (right only where something is explained):', ', '.join(f'{s / fps:.1f}-{e / fps:.1f}' for s, e in long))
    if o.csv:
        with open(o.csv, 'w', newline='') as f:
            w = csv.writer(f)
            w.writerow('picture second right down zoom roll change speed'.split())
            w.writerows([i, round(i / fps, 3), *(round(float(x), 3) for x in r), round(float(v[i]), 2)] for i, r in enumerate(a))


if __name__ == '__main__':
    main()
