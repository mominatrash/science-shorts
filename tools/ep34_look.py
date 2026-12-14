"""look metrics per still (cartoon-shorts-kit look_and_light.md §1-2): L50, L90-L50, C90, black % (L*<5), near-black % (L*<12), hue families.
usage: python3 -I tools/ep34_look.py dir_of_jpegs"""
import sys, glob, os
import numpy as np
from PIL import Image
def lab(rgb):
    c = rgb / 255.0
    c = np.where(c > 0.04045, ((c + 0.055) / 1.055) ** 2.4, c / 12.92)
    M = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
    xyz = c @ M.T / np.array([0.95047, 1.0, 1.08883])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return 116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])
for p in sorted(glob.glob(os.path.join(sys.argv[1], '*.jp*g'))):
    im = np.asarray(Image.open(p).convert('RGB').resize((270, 480)), dtype=np.float64)
    L, a, b = lab(im)
    C = np.hypot(a, b); h = (np.degrees(np.arctan2(b, a)) + 360) % 360
    m = C > 12; n = max(1, m.sum())
    fam = lambda lo, hi: ((h >= lo) & (h < hi) & m).sum() / n * 100
    ob, gr, bv = fam(30, 110), fam(110, 200), fam(200, 320); pr = 100 - ob - gr - bv
    f = int(''.join(ch for ch in os.path.basename(p) if ch.isdigit()) or 0)
    print(f"{f:5d} {f/30:5.1f}s L50 {np.percentile(L,50):5.1f} L90-50 {np.percentile(L,90)-np.percentile(L,50):5.1f} C90 {np.percentile(C,90):5.1f} "
          f"black {(L<5).mean()*100:4.1f}% dark<12 {(L<12).mean()*100:4.1f}% | orange {ob:3.0f} green {gr:3.0f} blue {bv:3.0f} pink {pr:3.0f}")
