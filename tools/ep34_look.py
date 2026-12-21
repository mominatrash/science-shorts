"""ep34 look metrics per still (look_and_light.md §1-2): L50, L90-L50, C90, near-black share (L* < 5), hue families.
usage: python3 tools/ep34_look.py <dir of jpgs> [step]   (step = frames per file index, for the time column)"""
import sys, glob, re
import numpy as np
from PIL import Image


def _open5(m):
    # binary opening with a 5x5 square, numpy only (no scipy): erode then dilate
    from numpy.lib.stride_tricks import sliding_window_view as sw
    pe = np.pad(m, 2, constant_values=False); er = sw(pe, (5, 5)).all(axis=(-1, -2))
    pd = np.pad(er, 2, constant_values=False); return sw(pd, (5, 5)).any(axis=(-1, -2))


def lab(rgb):
    c = rgb / 255.0
    c = np.where(c > 0.04045, ((c + 0.055) / 1.055) ** 2.4, c / 12.92)
    M = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
    xyz = c @ M.T / np.array([0.95047, 1.0, 1.08883])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return 116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])


d = sys.argv[1]; step = int(sys.argv[2]) if len(sys.argv) > 2 else 1
files = sorted(glob.glob(d + '/*.jp*g'), key=lambda f: int(re.findall(r'(\d+)\D*$', f)[0]))
print(' frame     t   L50  L90-50  C90  black% areas  orange green blue pink')
worst = worst_a = 0
for f in files:
    n = int(re.findall(r'(\d+)\D*$', f)[0]) * step
    im = np.asarray(Image.open(f).convert('RGB').resize((432, 768)), float)
    L, a, b = lab(im)
    C = np.hypot(a, b); h = (np.degrees(np.arctan2(b, a)) + 360) % 360
    col = C > 12; nc = max(1, col.sum())
    fam = [((h >= 30) & (h < 110) & col).sum(), ((h >= 110) & (h < 200) & col).sum(), ((h >= 200) & (h < 320) & col).sum(), (((h >= 320) | (h < 30)) & col).sum()]
    blk = 100 * (L < 5).mean(); area = 100 * _open5(L < 5).mean(); worst = max(worst, blk); worst_a = max(worst_a, area)
    print(f'{n:6d} {n / 30:5.1f} {np.percentile(L, 50):5.1f} {np.percentile(L, 90) - np.percentile(L, 50):6.1f} {np.percentile(C, 90):5.1f} {blk:6.2f} {area:5.2f}  ' + ' '.join(f'{100 * x / nc:5.0f}' for x in fam))
print(f'near-black worst frame, all pixels: {worst:.2f} % -> {"PASS" if worst <= 3 else "FAIL"} (target <= 3 %)')
print(f'near-black worst frame, areas only (ink lines and stick legs removed): {worst_a:.2f} % -> {"PASS" if worst_a <= 3 else "FAIL"}')
