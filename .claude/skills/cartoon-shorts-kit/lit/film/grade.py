"""From light to the finished picture: bright areas held back, colours kept, a gentle S."""
import cv2
import numpy as np

from optics import to_display

LUMA = np.array([0.2126, 0.7152, 0.0722])


def grade(x, people, hold=0.45, contrast=0.24, warm=0.0):
    """x: light after exposure; people: 1 where a drawn person stands (their own white is held back a little less);
    warm 0..1: strong reds and oranges glow towards yellow, as by a fire, not towards pink"""
    h, w = x.shape[:2]
    # only what is too strong comes down: the exposure of bright areas, while their own detail stays
    g = np.log2(np.maximum(x @ LUMA, 1e-4)).clip(-8, 3)
    r = 2 * (w // 90) + 1
    mean = lambda q: cv2.blur(q, (r, r), borderType=cv2.BORDER_REPLICATE)
    mg = mean(g)
    edge = mean(g * g) - mg * mg
    edge = edge / (edge + 0.12)
    base = mean(edge) * g + mean(mg * (1 - edge))
    over = np.maximum(base - np.log2(0.36), 0)
    over = over * over / (over + 0.35) * (1 - 0.2 * people)
    x = x * (2 ** (-hold * over))[..., None]
    # the lens darkens the corners
    yy, xx = np.mgrid[0:h, 0:w]
    q = ((xx / w - 0.5) ** 2 + ((yy / h - 0.5) * h / w) ** 2) * 4
    x = x * (1 / (1 + 0.13 * q) ** 2)[..., None]
    # colours stay what they are up to 0.76, only highlights roll off (after Khronos PBR Neutral)
    low = x.min(-1)
    x = x - 0.6 * np.where(low < 0.08, low - 6.25 * low * low, 0.04)[..., None]
    peak = np.maximum(x.max(-1), 1e-6)
    start = 0.76
    room = 1 - start
    rolled = 1 - room * room / (peak + room - start)
    y = x * np.where(peak < start, 1, rolled / peak)[..., None]
    white = np.where(peak < start, 0, 1 - 1 / (0.15 * (peak - rolled) + 1))[..., None]
    s = warm * np.clip((x[..., 0] - x[..., 2]) / peak, 0, 1)
    top = rolled[..., None] * np.stack([np.ones_like(s), 1 - 0.36 * s, 1 - 0.88 * s], -1)
    y = to_display(np.clip(y * (1 - white) + top * white, 0, 1))
    return np.clip(y * (1 - contrast) + (y * y * (3 - 2 * y)) * contrast, 0, 1)
