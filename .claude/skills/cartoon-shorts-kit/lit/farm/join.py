"""The takes' pictures -> one film with subtitles, without sound, and contact sheets.

    python join.py takes.json <folder with the takes' work folders> <out folder>
"""
import json
import os
import shutil
import subprocess
import sys

import cv2
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', 'film')]
import short  # noqa: E402
from share import load  # noqa: E402

spec, folder, out = sys.argv[1:4]
conf = json.load(open(spec, encoding='utf-8'))
takes, fps = load(spec), conf['fps']
melt = [t.get('melt', 0) for t in conf['takes']]
total = round(conf['seconds'] * fps)
os.makedirs(os.path.join(out, 'fonts'), exist_ok=True)


def picture(k, f):
    x = cv2.imread(f'{folder}/{takes[k][0]}/frames/{f:04d}.png')
    if x is None:
        raise SystemExit(f'{takes[k][0]} has no picture {f}')
    return x


# the words are written after the step to video colours: some versions of ffmpeg write white as a grey 235 on RGB pictures
colours, words_on = 'scale=out_color_matrix=bt709:out_range=tv', ''
if conf.get('words'):
    beside = os.path.dirname(os.path.abspath(spec))
    words = json.load(open(os.path.join(beside, conf['words']), encoding='utf-8'))
    if conf.get('cards'):
        counts = short.by_hand(words, open(os.path.join(beside, conf['cards']), encoding='utf-8').read())
    else:
        counts = short.together(words, conf.get('together', 1))
    shutil.copy(os.path.realpath(f"{folder}/{takes[0][0]}/pub/{conf['font']}.ttf"), os.path.join(out, 'fonts'))
    open(os.path.join(out, 'words.ass'), 'w', encoding='utf-8').write(short.subtitles(words, conf['font'], conf['size'], conf['seconds'], counts, conf.get('outline', 6)))
    words_on = ',format=yuv444p,ass=words.ass:fontsdir=fonts'
filters = colours + words_on + ',format=yuv420p'
h, w = picture(0, 0).shape[:2]
colour = '-colorspace bt709 -color_primaries bt709 -color_trc bt709'.split()
coder = subprocess.Popen(
    ['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{w}x{h}', '-r', str(fps), '-i', '-', '-vf', filters]
    + f"-c:v libx264 -preset slow -crf {(os.environ.get('CRF') or '14').strip()} -profile:v high -pix_fmt yuv420p".split()
    + [*colour, '-movflags', '+faststart', 'picture.mp4'],
    stdin=subprocess.PIPE,
    cwd=out,
)
sheet = []
for f in range(total):
    k = max(i for i, t in enumerate(takes) if f >= t[1])
    u = f - takes[k][1]
    x = picture(k, u)
    if k and u < melt[k]:
        a = (u + 1) / (melt[k] + 1)
        x = cv2.addWeighted(x, a, picture(k - 1, f - takes[k - 1][1]), 1 - a, 0)
    coder.stdin.write(x.tobytes())
    if f % (fps // 2) == fps // 4:
        sheet.append(cv2.resize(x, (270, 480), interpolation=cv2.INTER_AREA))
coder.stdin.close()
if coder.wait():
    raise SystemExit('ffmpeg failed')
while len(sheet) % 14:
    sheet.append(np.zeros_like(sheet[0]))
for k in range(0, len(sheet), 42):
    part = sheet[k : k + 42]
    cv2.imwrite(f'{out}/sheet{k // 42}.jpg', np.vstack([np.hstack(part[r : r + 14]) for r in range(0, len(part), 14)]))
print('joined', total, 'pictures')
