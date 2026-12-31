"""The painted sky: deep azure that pales towards the horizon, long feathered streaks of cloud with bright cores.

    python sky.py <work folder>     writes pub/sky.hdr (for the path tracer) and pub/sky.npy (for mirrors)

look(d) is the colour on the screen (0..1) in the directions d; radiance(d, ev) is the light that gives this colour
after an exposure of ev stops, so the sky in the finished picture has exactly the painted colours.
"""
import json
import os
import sys

import cv2
import numpy as np

from optics import remap, sun_direction, to_linear

SEED = 21  # another number paints other clouds
_noise = np.random.default_rng(12).standard_normal((512, 512)).astype(np.float32)


def noise(x, y, seed=0):
    x, y = x + seed * 37.7, y + seed * 91.3
    i, j = np.floor(x).astype(np.int32), np.floor(y).astype(np.int32)
    u, v = (x - i).astype(np.float32), (y - j).astype(np.float32)
    u, v = (q * q * q * (q * (6 * q - 15) + 10) for q in (u, v))
    at = lambda p, q: _noise[(j + q) & 511, (i + p) & 511]
    return (at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v


def layers(x, y, count, seed=0, gain=0.5):
    """noise on noise, each layer turned, twice as fine and weaker"""
    total, k, power = 0, 1, 0
    c, s = np.cos(0.6), np.sin(0.6)
    for q in range(count):
        total = total + k * noise(x, y, seed + q)
        power += k * k
        k *= gain
        x, y = 2.03 * (c * x - s * y), 2.03 * (s * x + c * y)
    return total / np.sqrt(power)


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


NIGHT = INDIGO = AZURE = False


def mood(conf):
    """scene.json says `"sky": "night"` for stars and a deep blue, `"sky": "indigo"` for a bright violet-blue night, `"sky": "azure"` for a strong clean blue with few soft clouds"""
    global NIGHT, INDIGO, AZURE
    NIGHT, INDIGO, AZURE = conf.get('sky') in ('night', 'indigo'), conf.get('sky') == 'indigo', conf.get('sky') == 'azure'


def night(d, detail=0):
    height = np.degrees(np.arcsin(np.clip(d[..., 1], -1, 1)))
    up = np.maximum(height, 0)
    stops = [0, 6, 16, 32, 60, 90]
    colours = np.array([[70, 104, 158], [50, 82, 142], [30, 56, 114], [18, 36, 84], [12, 25, 62], [9, 18, 48]], float) / 255
    if INDIGO:
        colours = np.array([[136, 112, 226], [108, 92, 214], [78, 72, 192], [56, 56, 164], [42, 44, 136], [34, 36, 116]], float) / 255
    c = np.stack([np.interp(up, stops, colours[:, k]) for k in range(3)], -1).astype(np.float32)
    az = np.arctan2(d[..., 0], -d[..., 2])
    near = 1 / np.maximum(np.sin(np.radians(up)) + 0.10, 0.03)
    x, y = np.sin(az) * np.cos(np.radians(up)) * near * 4, np.cos(az) * np.cos(np.radians(up)) * near * 2
    cloud = step(0.35, 1.9, layers(x * 0.6, y * 1.5, 5 + detail, SEED, 0.55)) * step(0.5, 6, height)
    # stars: one in a cell now and then, small and round
    u, v = np.degrees(az) * np.cos(np.radians(height)) * 1.1, height * 1.1
    i, j = np.floor(u).astype(np.int32), np.floor(v).astype(np.int32)
    pick = lambda q: np.abs(_noise[(j * 7 + q) & 511, (i * 13 + q * 3) & 511])
    dx, dy = u - i - 0.2 - 0.6 * (pick(1) % 1), v - j - 0.2 - 0.6 * (pick(2) % 1)
    size = 0.035 + 0.05 * (pick(3) % 1) ** 3
    star = np.exp(-(dx * dx + dy * dy) / (size * size)) * (pick(4) > 1.15) * step(3, 14, height)
    c = c * (1 - 0.55 * cloud[..., None]) + np.array([0.52, 0.46, 0.9] if INDIGO else [0.30, 0.38, 0.56]) * 0.55 * cloud[..., None]
    c = c + (star * (1 - cloud))[..., None] * np.array([1.0, 0.97, 0.86])
    ground = np.clip(-height / 6, 0, 1)[..., None]
    return np.clip(c * (1 - ground) + np.array([0.18, 0.25, 0.40]) * ground, 0, 1)


def look(d, detail=0):
    if NIGHT:
        return night(d, detail)
    height = np.degrees(np.arcsin(np.clip(d[..., 1], -1, 1)))
    az = np.arctan2(d[..., 0], -d[..., 2])
    up = np.maximum(height, 0)
    stops = [0, 3, 8, 15, 24, 36, 60, 90]
    colours = [
        [255, 226, 186], [250, 226, 198], [206, 217, 218], [140, 190, 224],
        [92, 158, 214], [70, 132, 196], [54, 108, 172], [46, 96, 158],
    ]  # fmt: skip
    if AZURE:
        colours = [[176, 204, 240], [150, 190, 240], [118, 170, 240], [88, 148, 236], [66, 126, 226], [54, 108, 208], [46, 92, 186], [42, 84, 172]]
    colours = np.array(colours, float) / 255
    c = np.stack([np.interp(up, stops, colours[:, k]) for k in range(3)], -1).astype(np.float32)
    # a sheet of cloud overhead, seen in perspective, with the wind running up to the right
    near = 1 / np.maximum(np.sin(np.radians(up)) + 0.10, 0.03)
    across = np.sin(az) * np.cos(np.radians(up)) * near * 5.2
    away = np.cos(az) * np.cos(np.radians(up)) * near * 2.6
    x = np.cos(0.30) * across + np.sin(0.30) * away
    y = -np.sin(0.30) * across + np.cos(0.30) * away
    x1 = x + 0.20 * layers(x * 0.55, y * 0.55, 4, 5)
    y1 = y + 0.15 * layers(x * 0.55, y * 0.55, 4, 9)
    big = layers(x1 * 0.55, y1 * 0.80, 3, SEED)
    streaks = layers(x1 * 1.15, y1 * 2.7, 6 + detail, 31, 0.60)
    feather = layers(x1 * 4.4 + 0.25 * streaks, y1 * 8.5, 5 + detail, 41, 0.55)
    dense = big * 0.85 + streaks * 0.55 + 0.22 * feather
    if AZURE:  # large and soft, one tone lighter than the blue on top, lilac below: they must not compete with the people
        dense = big * 1.0 + 0.45 * layers(x1 * 1.0, y1 * 2.0, 3, 31, 0.5)
        cloud = step(0.3, 1.7, dense) * step(0.2, 5, height)
        lit = step(-0.9, 1.1, layers(x1 * 1.0, y1 * 2.0 - 0.25, 3, 31, 0.5) - layers(x1 * 1.0, y1 * 2.0, 3, 31, 0.5) + 0.3)[..., None]
        a = 0.8 * cloud[..., None]
        c = c * (1 - a) + (np.array([0.67, 0.70, 0.87]) * (1 - lit) + np.array([0.93, 0.93, 0.97]) * lit) * a
        ground = np.clip(-height / 6, 0, 1)[..., None]
        return np.clip(c * (1 - ground) + np.array([0.60, 0.62, 0.72]) * ground, 0, 1)
    cloud = step(0.22, 1.65, dense) * step(0.2, 4, height)
    core = step(0.75, 1.9, dense)
    veil = step(0, 2, height) * step(0.0, 1.8, layers(x1 * 0.4 + 3, y1 * 1.6, 5, 61)) * 0.20 * step(2, 18, up)
    side = layers(x1 * 1.15 - 0.08, y1 * 2.7 - 0.20, 6 + detail, 31, 0.60) - streaks
    lit = step(-1.2, 1.3, side + 0.35 * feather)[..., None]
    paint = np.array([0.80, 0.79, 0.87]) * (1 - lit) + np.array([1.0, 0.955, 0.875]) * lit
    c = c + (np.array([0.97, 0.90, 0.84]) - c) * veil[..., None]
    a = np.clip(0.80 * cloud + 0.24 * core, 0, 0.985)[..., None]
    c = c * (1 - a) + paint * a
    ground = np.clip(-height / 6, 0, 1)[..., None]
    return np.clip(c * (1 - ground) + np.array([0.72, 0.64, 0.56]) * ground, 0, 1)


def radiance(d, ev, detail=0):
    return to_linear(look(d, detail)) / 2**ev


class Window:
    """the part of the sky that the film's cameras see, painted once at the picture's own sharpness"""

    PER_DEGREE = 33

    def __init__(self, path):
        z = np.load(path)
        self.picture, (self.left, self.top) = z['picture'].astype(np.float32), z['corner']

    def __call__(self, d):
        az = np.degrees(np.arctan2(d[..., 0], -d[..., 2]))
        az = self.left + (az - self.left + 20) % 360 - 20
        el = np.degrees(np.arcsin(np.clip(d[..., 1], -1, 1)))
        u, v = (az - self.left) * self.PER_DEGREE, (self.top - el) * self.PER_DEGREE
        return remap(self.picture, u.astype(np.float32), v.astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)

    @classmethod
    def paint(cls, path, left, right, bottom, top, ev):
        k = cls.PER_DEGREE
        w, h = int((right - left) * k), int((top - bottom) * k)
        az = np.radians(left + np.arange(w) / k)
        out = np.zeros((h, w, 3), np.float16)
        for y in range(0, h, 128):
            e, a = np.meshgrid(np.radians(top - np.arange(y, min(h, y + 128)) / k), az, indexing='ij')
            out[y : y + 128] = radiance(np.stack([np.sin(a) * np.cos(e), np.sin(e), -np.cos(a) * np.cos(e)], -1), ev, 2)
        np.savez(path, picture=out, corner=np.array([left, top], float))
        print(f'sky seen by the cameras: {left:.0f}..{right:.0f} degrees across, {bottom:.0f}..{top:.0f} up')


def sphere(ev, azimuth, elevation, strength, glow=1.25, colour=(1.36, 0.98, 0.56), size=0.42):
    """the whole sky with the sun in it, as light; `glow`: how much more light it gives than it shows;
    `size`: half the sun's width in degrees, a larger one makes softer shadows"""
    h, w = 2048, 4096
    yy, xx = np.mgrid[0:h, 0:w]
    a, p = (xx + 0.5) / w * 2 * np.pi - np.pi, np.pi / 2 - (yy + 0.5) / h * np.pi
    d = np.stack([np.cos(p) * np.cos(a), np.sin(p), np.cos(p) * np.sin(a)], -1)
    light = glow * radiance(d, ev).astype(np.float32)
    off = np.degrees(np.arccos(np.clip(d @ sun_direction(azimuth, elevation).astype(float), -1, 1)))
    disc = np.clip((size - off) / 0.08, 0, 1)
    area = np.cos(p) * (np.pi / h) * (2 * np.pi / w)
    light += (disc * strength / (disc * area).sum())[..., None] * np.array(colour, np.float32)
    halo = 0.9 * np.exp(-off / 2.2) + 0.3 * np.exp(-off / 9)
    if NIGHT:
        return light + 0.25 * halo[..., None] * np.array([0.7, 0.85, 1.1], np.float32)
    return light + halo[..., None] * np.array([1.15, 0.95, 0.65], np.float32)


def write_hdr(path, light):
    """Radiance .hdr, one byte of shared exponent per pixel"""
    m = light.max(-1)
    e = np.where(m > 1e-20, np.ceil(np.log2(np.maximum(m, 1e-20))), -128)
    e = np.where(m >= 2.0**e, e + 1, e)
    h, w = m.shape
    q = np.zeros((h, w, 4), np.uint8)
    q[..., :3] = np.clip(light * (256 * 2.0**-e)[..., None], 0, 255)
    q[..., 3] = e + 128
    q[:, :2] = np.where(q[:, :2] == 2, 3, q[:, :2])  # 2 2 would announce a packed row
    with open(path, 'wb') as f:
        f.write(b'#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y %d +X %d\n' % (h, w) + q.tobytes())


if __name__ == '__main__':
    work = sys.argv[1]
    conf = json.load(open(os.path.join(work, 'scene.json')))
    s = conf['sun']
    mood(conf)
    light = sphere(conf['exposure'], s['azimuth'], s['elevation'], s['strength'], conf.get('skylight', 1.25), s.get('colour', (1.36, 0.98, 0.56)), s.get('size', 0.42))
    np.save(os.path.join(work, 'pub/sky.npy'), np.minimum(light, 60))
    write_hdr(os.path.join(work, 'pub/sky.hdr'), light)
