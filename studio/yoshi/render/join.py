"""The takes' pictures -> one film with subtitles (no sound yet) and a sheet to look at.

    python join.py <folder with takes> <kit>/lit <out folder>
Where one take follows another with a gap in time or place it melts into it over 0.2 s, otherwise the camera just runs on.
"""
import json
import os
import subprocess
import sys

import cv2
import numpy as np

folder, lit, out = sys.argv[1:4]
sys.path.insert(0, lit + '/film')
import short  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
FPS, END, MELT = 30, 49.0, 6
T0 = {'yoshi1': 0, 'yoshi2': 20.9, 'yoshi3': 28.2, 'yoshi4': 41.55, 'yoshi7': 42.25, 'yoshi6': 44.15}
MELTS = {'yoshi7', 'yoshi6'}
NAMES = list(T0)
START = [round(T0[n] * FPS) for n in NAMES]
os.makedirs(out, exist_ok=True)


def picture(take, f):
    x = cv2.imread(f'{folder}/{take}/frames/{f:04d}.png')
    if x is None:
        raise SystemExit(f'{take} has no picture {f}')
    return x


words = json.load(open(HERE + '/../words.json', encoding='utf-8'))
os.makedirs(out + '/fonts', exist_ok=True)
subprocess.run(['cp', '-L', f'{folder}/yoshi1/pub/Cairo.ttf', out + '/fonts/'], check=True)
open(out + '/words.ass', 'w', encoding='utf-8').write(short.subtitles(words, 'Cairo', 118, END))


def coder(name, *filters):
    c = f'ffmpeg -y -v error -f rawvideo -pix_fmt bgr24 -s 1080x1920 -r {FPS} -i -'.split()
    c += [*filters, *'-c:v libx264 -preset slow -crf 14 -profile:v high -level:v 4.2 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart'.split()]
    return subprocess.Popen([*c, name], stdin=subprocess.PIPE, cwd=out)


bt = 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p'
pipes = [coder('picture.mp4', '-vf', 'ass=words.ass:fontsdir=fonts,' + bt)]
sheet = []
for f in range(round(END * FPS)):
    i = max(k for k in range(len(NAMES)) if f >= START[k])
    x, u = picture(NAMES[i], f - START[i]), f - START[i]
    if NAMES[i] in MELTS and u < MELT:
        k = (u + 1) / (MELT + 1)
        x = cv2.addWeighted(x, k, picture(NAMES[i - 1], f - START[i - 1]), 1 - k, 0)
    for p in pipes:
        p.stdin.write(x.tobytes())
    if f % 15 == 7:
        sheet.append(cv2.resize(x, (270, 480), interpolation=cv2.INTER_AREA))
for p in pipes:
    p.stdin.close()
    if p.wait():
        raise SystemExit('ffmpeg failed')
while len(sheet) % 14:
    sheet.append(np.zeros_like(sheet[0]))
for k in range(0, len(sheet), 42):
    part = sheet[k : k + 42]
    cv2.imwrite(f'{out}/sheet{k // 42}.jpg', np.vstack([np.hstack(part[r : r + 14]) for r in range(0, len(part), 14)]), [cv2.IMWRITE_JPEG_QUALITY, 90])
print('joined', round(END * FPS), 'pictures')
