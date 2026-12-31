"""From light to the finished picture: bright areas held back, colours kept, a gentle S."""
import cv2
import numpy as np

from optics import to_display

LUMA = np.array([0.2126, 0.7152, 0.0722])


def grade(x, people, hold=0.45, contrast=0.24, warm=0.0, look=None, body=None):
    """x: light after exposure; people: 1 where a drawn person stands (their own white is held back a little less);
    warm 0..1: strong reds and oranges glow towards yellow, as by a fire, not towards pink
    look (scene.json): contrast; black: the level that becomes black; shade: the colour dark parts lean to, with its strength;
    calm: how much colour the scene behind people loses; white: drawn people keep their own white (body: where they stand);
    mid: the tones between are lifted (1.2 is a little)"""
    h, w = x.shape[:2]
    look = look or {}
    contrast, hold = look.get('contrast', contrast), look.get('hold', hold)
    own = x if look.get('white') else None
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
    if 'shade' in look:
        *tone, much = look['shade']
        grey = (y @ LUMA)[..., None]
        y = y + (grey * np.array(tone) / (np.array(tone) @ LUMA) - y) * much * (1 - np.clip(grey / 0.55, 0, 1)) ** 1.2
    if 'black' in look:
        y = np.clip((y - look['black']) / (1 - look['black']), 0, 1)
    y = np.clip(y * (1 - contrast) + (y * y * (3 - 2 * y)) * contrast, 0, 1)
    if own is not None and body is not None:
        p = to_display(np.clip(own, 0, 1))
        p = np.clip((p - 0.03) / 0.97, 0, 1)
        y = y * (1 - body[..., None]) + p * body[..., None]
    if look.get('crisp'):
        soft = cv2.GaussianBlur(y.astype(np.float32), (0, 0), 1.1)
        y = np.clip(y + (y - soft) * look['crisp'], 0, 1)
    return middle(y, look['mid']) if look.get('mid') else y


def middle(y, much):
    """lifts what lies between: black stays black, white stays white, colours keep their strength (much: 1.2 is a little)"""
    grey = np.maximum(y @ np.array([0.299, 0.587, 0.114], np.float32), 1e-3)
    up = grey + (grey ** (1 / much) - grey) * np.clip(grey / 0.13, 0, 1) ** 0.8
    y = y * (up / grey)[..., None]
    return np.clip(y - 0.7 * np.maximum(y.max(-1, keepdims=True) - 1, 0), 0, 1)
