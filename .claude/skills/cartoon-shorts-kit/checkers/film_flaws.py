#!/usr/bin/env python3
"""Single frames that went wrong: run this on every finished film, beside quality_floor.py.

    python film_flaws.py VIDEO [--cuts 846,1246] [--sheet flaws.jpg]        needs ffmpeg, numpy, opencv

It lists:
  repeated   a picture that is the same as the one before (the film stands still for a moment)
  cut        a cut that is not in --cuts (without --cuts: all cuts, to compare with your plan)
  sudden     a patch that changes at once, more than the movement explains: light nobody saw, a person who vanishes, a thing
             that jumps or appears
The first two fail. `sudden` is a list to look at: fast turns of the camera are in it, and so was every person who ever
vanished for a moment. The sheet shows them: picture before, picture itself, picture after.
"""
import argparse
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

import cv2
import numpy as np

W, H = 216, 384


def load(video):
    c = ['ffmpeg', '-v', 'error', '-i', video, '-vf', f'scale={W}:{H}:flags=area', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-']
    b = subprocess.run(c, capture_output=True, check=True).stdout
    return np.frombuffer(b, np.uint8).reshape(-1, H, W, 3)


def sudden(pair):
    """how large the patch is that the movement of the picture does not explain, and where"""
    a, b = pair
    ga, gb = (cv2.cvtColor(q, cv2.COLOR_BGR2GRAY) for q in (a, b))
    flow = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_FAST).calc(gb, ga, None)
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    moved = cv2.remap(a, x + flow[..., 0], y + flow[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    far = np.abs(moved.astype(np.int16) - b).max(-1).astype(np.float32)
    m = (cv2.blur(far, (5, 5)) > 16).astype(np.uint8)
    m[:, :6] = m[:, -6:] = m[:6] = m[-6:] = 0  # what comes in over the edge is new
    n, _, box, _ = cv2.connectedComponentsWithStats(m)
    if n < 2:
        return 0, [0, 0, 1, 1]
    k = 1 + int(np.argmax(box[1:, 4]))
    return int(box[k, 4]), box[k, :4].tolist()


def flashes(v, cuts):
    """pictures in which a patch changes far more at once than in the pictures round them"""
    with ThreadPoolExecutor() as pool:
        found = [(0, [0, 0, 1, 1]), *pool.map(sudden, zip(v[:-1], v[1:]))]
    size = np.array([q[0] for q in found], float)
    out = []
    for i in range(1, len(v)):
        if any(abs(i - c) <= 1 for c in cuts):
            continue
        near = np.r_[size[max(1, i - 7) : max(1, i - 1)], size[i + 2 : i + 8]]
        if size[i] > 150 and size[i] > 3 * (np.median(near) + 40) and size[i] > 1.3 * near.max():
            out.append((i, *found[i]))
    return out


def main():
    p = argparse.ArgumentParser()
    p.add_argument('video')
    p.add_argument('--cuts', default=None)
    p.add_argument('--sheet')
    o = p.parse_args()
    v = load(o.video)
    step = np.array([np.abs(v[i + 1].astype(np.int16) - v[i]).mean() for i in range(len(v) - 1)])
    same = [i + 1 for i in np.where(step < 0.02)[0]]
    cuts = [i + 1 for i in range(1, len(step) - 1) if step[i] > 25 and step[i] > 2.2 * max(step[i - 1], step[i + 1])]
    planned = [int(q) for q in o.cuts.split(',') if q] if o.cuts is not None else []
    new = [c for c in cuts if all(abs(c - q) > 1 for q in planned)]
    flash = flashes(v, cuts)
    print(len(v), 'pictures')
    print('repeated:', same or 'none')
    print('cuts:', cuts or 'none', '| not planned:' if o.cuts is not None else '| compare them with your plan', (new or 'none') if o.cuts is not None else '')
    print('sudden:', [(i, n) for i, n, _ in flash] or 'none', '(picture, size of the patch)')
    if o.sheet and flash:
        rows = []
        for i, n, (x, y, w, h) in sorted(flash, key=lambda q: -q[1])[:21]:
            row = [v[j].copy() for j in (max(0, i - 1), i, min(len(v) - 1, i + 1))]
            for q in row:
                cv2.rectangle(q, (x - 3, y - 3), (x + w + 3, y + h + 3), (255, 0, 255), 1)
            cv2.putText(row[0], str(i), (6, 22), 0, 0.7, (0, 255, 255), 2)
            rows.append(np.hstack(row))
        while len(rows) % 3:
            rows.append(np.zeros_like(rows[0]))
        cv2.imwrite(o.sheet, np.vstack([np.hstack(rows[k : k + 3]) for k in range(0, len(rows), 3)]))
    bad = bool(same or (new and o.cuts is not None))
    print('RESULT:', 'FAIL' if bad else 'PASS', f'({len(flash)} sudden changes: look at every one)' if flash else '')
    sys.exit(bad)


if __name__ == '__main__':
    main()
