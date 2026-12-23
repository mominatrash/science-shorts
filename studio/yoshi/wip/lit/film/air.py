"""Sunlight that shows in the air of a room: where the sun comes through skylight and windows it leaves soft beams.

scene.json: "shafts": {"amount": 0.05, "box": [[x0, x1], [y0, y1], [z0, z1]]}, the box is the room's own air.
"""
import cv2
import numpy as np

import light as light_

STEPS = 30


def shafts(x, conf, folder, eye, d, dist, sun, seconds=0.0):
    """adds to the picture x the light that sunlit air sends to the eye, up to whatever the view meets"""
    c = conf.get('shafts')
    if not c:
        return x
    h, w = dist.shape
    small = (max(1, w // 5), max(1, h // 5))
    dd = cv2.resize(d.astype(np.float32), small, interpolation=cv2.INTER_AREA)
    far = cv2.resize(np.where(dist > 0.05, dist, 1e3).astype(np.float32), small, interpolation=cv2.INTER_NEAREST)
    lo, hi = np.array(c['box'], np.float32).T
    with np.errstate(divide='ignore', invalid='ignore'):
        a, b = (lo - eye) / dd, (hi - eye) / dd
    enter = np.maximum(np.nanmax(np.minimum(a, b), -1), 0.05)
    leave = np.minimum(np.nanmin(np.maximum(a, b), -1), far)
    length = np.maximum(leave - enter, 0)
    # another start for every ray, always the same one: no steps in the beams, no flicker in the film
    start = np.random.default_rng(5).random(far.shape, np.float32)
    total = np.zeros(far.shape, np.float32)
    for i in range(STEPS):
        t = enter + (i + start) / STEPS * length
        p = (eye + dd * t[..., None]).astype(np.float32)
        dust = 1 + 0.35 * np.sin(p[..., 0] * 2.1 + p[..., 1] * 1.3 + seconds * 0.35) * np.sin(p[..., 2] * 1.7 - p[..., 1] * 1.9 - seconds * 0.22)
        total += light_.sunlit(p, folder) * dust * (length > 0)
    glow = total / STEPS * length
    towards = 0.55 + 0.45 * np.clip(dd @ sun.astype(np.float32), -1, 1) ** 2
    glow = cv2.GaussianBlur(glow * towards, (0, 0), 2.2)
    glow = cv2.resize(glow, (w, h), interpolation=cv2.INTER_CUBIC)
    colour = np.array(conf['sun'].get('colour', [1.36, 0.98, 0.56]), np.float32)
    return x + np.maximum(glow, 0)[..., None] * c['amount'] * colour / colour.max()
