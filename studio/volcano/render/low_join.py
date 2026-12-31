"""the eight light drafts (15 pictures a second, 540 x 960) + captions + sound -> one small film; takes that are not there yet are left out only if told"""
import cv2, json, os, subprocess, sys
import numpy as np
S = os.environ['WORK']  # holds kc2/lit, kc2/w1..w8 and v2/mix_low.wav
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, S + '/kc2/lit/film')
import short
out = sys.argv[1]
conf = json.load(open(R + '/render/film.json'))
fps, total = 30, round(conf['seconds'] * 30)
takes = [(t['scene'], round(t['start'] * fps), t.get('melt', 0)) for t in conf['takes']]
last = {}
def pic(k, u):
    d = f'{S}/kc2/w{k + 1}/film/draft'
    u = max(0, u // 2 * 2)
    if (k, u) not in last:
        while u > 0 and not os.path.exists(f'{d}/{u:04d}.jpg'):
            u -= 2
        if len(last) > 8: last.clear()
        last[(k, u)] = cv2.imread(f'{d}/{u:04d}.jpg')
    return last[(k, u)]
words = json.load(open(R + '/words.json'))
words = words if isinstance(words, list) else words['words']
counts = short.by_hand(words, open(R + '/cards.txt', encoding='utf-8').read())
os.makedirs(S + '/v2/fonts', exist_ok=True)
subprocess.run(['cp', '-L', f'{S}/kc2/w1/pub/Cairo.ttf', S + '/v2/fonts/'], check=True)
open(S + '/v2/low.ass', 'w', encoding='utf-8').write(short.subtitles(words, conf['font'], conf['size'], conf['seconds'], counts, conf['outline']))
p = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', '540x960', '-r', '15', '-i', '-', '-i', S + '/v2/mix_low.wav',
    '-vf', 'scale=720:1280:flags=lanczos,format=yuv444p,ass=low.ass:fontsdir=fonts,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '25', '-maxrate', '1350k', '-bufsize', '2700k',
    '-profile:v', 'high', '-c:a', 'aac', '-b:a', '112k', '-ar', '48000', '-shortest', '-movflags', '+faststart', out], stdin=subprocess.PIPE, cwd=S + '/v2')
for f in range(0, total, 2):
    k = max(i for i, t in enumerate(takes) if f >= t[1])
    u = f - takes[k][1]
    x = pic(k, u)
    if k and u < takes[k][2]:
        a = (u + 1) / (takes[k][2] + 1)
        x = cv2.addWeighted(x, a, pic(k - 1, f - takes[k - 1][1]), 1 - a, 0)
    p.stdin.write(x.tobytes())
p.stdin.close()
print('done' if p.wait() == 0 else 'ffmpeg failed', os.path.getsize(out) / 1e6, 'MB')
