"""Every frame of a video, for study: sheets with every single frame, and numbers for every frame.

    python every_frame.py VIDEO OUT [from] [to]     (seconds)

OUT/sheet_NNN.jpg   24 frames each, frame number and time on each picture
OUT/frames.csv      frame, t, dx dy (% of the width per second), zoom (%/s), roll (deg/s), diff (new picture or a held one), left (what moves apart from the camera)
OUT/motion.png      the curves
"""
import csv, os, subprocess, sys
import cv2, numpy as np
from concurrent.futures import ThreadPoolExecutor
src, out = sys.argv[1:3]
a, b = (float(v) for v in (sys.argv[3:5] + ['0', '1e9'])[:2]) if len(sys.argv) > 4 else (0, 1e9)
os.makedirs(out, exist_ok=True)
cv2.setNumThreads(1)
v = cv2.VideoCapture(src); fps = v.get(cv2.CAP_PROP_FPS); F = []; first = int(round(a * fps)); i = 0
while True:
    ok = v.grab()
    if not ok or i / fps > b: break
    if i >= first: F.append(cv2.resize(v.retrieve()[1], (540, 960), interpolation=cv2.INTER_AREA))
    i += 1
n = len(F); print(n, 'frames', fps, 'fps')
G = [cv2.cvtColor(f, cv2.COLOR_BGR2GRAY) for f in F]
def pair(i):
    p, q = G[i], G[i + 1]; d = float(np.abs(p.astype(int) - q).mean())
    m = np.full(p.shape, 255, np.uint8); m[600:790] = 0  # the words
    k = cv2.goodFeaturesToTrack(p, 700, 0.006, 9, mask=m)
    if k is None or len(k) < 12: return [0, 0, 0, 0, d, 0, 0]
    r, s, _ = cv2.calcOpticalFlowPyrLK(p, q, k, None, winSize=(25, 25), maxLevel=4)
    s = s.ravel() == 1; k, r = k[s, 0] - (270, 480), r[s, 0] - (270, 480)
    if len(k) < 12: return [0, 0, 0, 0, d, 0, 0]
    M, inl = cv2.estimateAffinePartial2D(k, r, method=cv2.RANSAC, ransacReprojThreshold=1.2, maxIters=3000)
    if M is None: return [0, 0, 0, 0, d, 0, 0]
    z = np.hypot(M[0, 0], M[1, 0]); w = np.degrees(np.arctan2(M[1, 0], M[0, 0]))
    e = np.linalg.norm(k @ M[:, :2].T + M[:, 2] - r, axis=1)
    return [M[0, 2] / 5.4 * fps, M[1, 2] / 5.4 * fps, (z - 1) * 100 * fps, w * fps, d, float(np.percentile(e, 90)), 0]
with ThreadPoolExecutor(3) as ex: R = [[0] * 7] + list(ex.map(pair, range(n - 1)))
R = np.array(R, float)
for i in range(1, n):  # a cut: one new picture between two that hardly differ from their own neighbours (a fast move or a dissolve has many)
    near = np.r_[R[max(1, i - 4) : i, 4], R[i + 1 : i + 5, 4]]
    R[i, 6] = len(near) > 3 and R[i, 4] > 14 and R[i, 4] > 2.5 * np.max(near)
with open(f'{out}/frames.csv', 'w', newline='') as f:
    w = csv.writer(f); w.writerow('frame t dx dy zoom roll diff left cut'.split())
    for i, r in enumerate(R): w.writerow([first + i, round((first + i) / fps, 3)] + [round(x, 3) for x in r])
for s in range(0, n, 24):
    P = []
    for i in range(s, min(n, s + 24)):
        p = cv2.resize(F[i], (300, 533), interpolation=cv2.INTER_AREA)
        cv2.putText(p, f'{first+i}  {(first+i)/fps:.2f}', (6, 20), 0, 0.55, (0, 0, 0), 4); cv2.putText(p, f'{first+i}  {(first+i)/fps:.2f}', (6, 20), 0, 0.55, (255, 255, 255), 1)
        if R[i, 6]: cv2.rectangle(p, (0, 0), (299, 532), (0, 0, 255), 5)
        P.append(p)
    P += [np.zeros_like(P[0])] * (24 - len(P))
    cv2.imwrite(f'{out}/sheet_{s//24:03d}.jpg', np.vstack([np.hstack(P[r * 8 : r * 8 + 8]) for r in range(3)]), [1, 88])
H = 170; W = max(900, min(3000, n * 2)); C = np.full((H * 5, W, 3), 255, np.uint8)
for j, (name, y, lim) in enumerate((('pan %w/s', np.hypot(R[:, 0], R[:, 1]), 300), ('zoom %/s', R[:, 2], 120), ('roll deg/s', R[:, 3], 60), ('difference', R[:, 4], 40), ('own motion px', R[:, 5], 25))):
    x = (np.arange(n) * (W - 1) / max(1, n - 1)).astype(int); o = H * j + (H - 8 if lim in (300, 40, 25) else H // 2); g = (H - 20) if lim in (300, 40, 25) else H // 2 - 8
    cv2.line(C, (0, o), (W, o), (200, 200, 200), 1)
    cv2.polylines(C, [np.stack([x, o - (np.clip(y / lim, -1, 1) * g).astype(int)], 1).reshape(-1, 1, 2)], False, (160, 60, 20), 1, cv2.LINE_AA); cv2.putText(C, name, (6, H * j + 16), 0, 0.5, (0, 0, 0), 1)
    for i in np.flatnonzero(R[:, 6]): cv2.line(C, (x[i], H * j), (x[i], H * j + H), (0, 0, 255), 1)
for t in range(int(np.ceil(first / fps)), int((first + n) / fps) + 1): cv2.line(C, (int((t * fps - first) * (W - 1) / max(1, n - 1)), 0), (int((t * fps - first) * (W - 1) / max(1, n - 1)), 6), (0, 0, 0), 2)
cv2.imwrite(f'{out}/motion.png', C)
sp = np.hypot(R[1:, 0], R[1:, 1]); print('pan median %.0f p90 %.0f | zoom |%.1f| p90 %.0f | roll p90 %.1f | held %.0f%% | cuts at' % (np.median(sp), np.percentile(sp, 90), np.median(np.abs(R[1:, 2])), np.percentile(np.abs(R[1:, 2]), 90), np.percentile(np.abs(R[1:, 3]), 90), (R[1:, 4] < 0.25).mean() * 100), [round((first + i) / fps, 2) for i in np.flatnonzero(R[:, 6])])
