"""Paints the surfaces that no photograph gives: python paint.py <work folder>

Granite, brick, boards, slate, sailcloth, water, leather, tyre and car paint, 2048 pixels each, made from noise, so they
belong to you. All of them repeat without a seam. Files ending in _d are colour, _n direction, _r roughness.
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as nd
from scipy.spatial import cKDTree

N = 2048
WORK = sys.argv[1] if len(sys.argv) > 1 else '.'
OUT = os.path.join(WORK, 'pub', 'tex')
YY, XX = np.mgrid[0:N, 0:N].astype(np.float32)


# ---------------------------------------------------------------- tools
def save(a, name):
    Image.fromarray(np.clip(a * 255 + 0.5, 0, 255).astype(np.uint8)).save(os.path.join(OUT, name))
    print('painted', name, flush=True)


def noise(steep, coarse, fine, seed, stretch=1):
    """noise with features between N/fine and N/coarse pixels; the steeper, the smoother; stretch > 1 draws it out sideways"""
    f = np.fft.fftfreq(N) * N
    fx, fy = np.meshgrid(f, f)
    k = np.hypot(fx * stretch, fy)
    k[0, 0] = 1
    gain = k ** (-steep / 2) * (k >= coarse) * (k <= fine)
    x = np.fft.ifft2(np.fft.fft2(np.random.default_rng(seed).standard_normal((N, N))) * gain).real
    return (x - x.mean()) / x.std()


def blur(a, s):
    return nd.gaussian_filter(a, s, mode='wrap')


def step(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def screen(c):
    """light -> file colour"""
    c = np.clip(c, 0.02, 0.98)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)


def bumps(h, strength=1.0):
    """height -> direction map"""
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2 * strength
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2 * strength
    n = np.dstack([-dx, dy, np.ones_like(h)])
    return n / np.linalg.norm(n, axis=2, keepdims=True) * 0.5 + 0.5


def cells(count, seed, points=None, near=1):
    """which of `count` random seeds is nearest to every pixel"""
    p = np.random.default_rng(seed).uniform(0, N, (count, 2))
    q = np.stack([XX.ravel(), YY.ravel()], 1) if points is None else points
    return cKDTree(p, boxsize=N).query(q, k=near, workers=-1)


# ---------------------------------------------------------------- surfaces
def granite():
    """kerbs and setts, 1 m: crystals of feldspar, quartz and mica, worn and stained"""
    r = np.random.default_rng(11)
    wobble = np.stack([noise(1.5, 30, 400, 1).ravel(), noise(1.5, 30, 400, 2).ravel()], 1) * 2.2
    at = (np.stack([XX.ravel(), YY.ravel()], 1) + wobble) % N
    _, i = cells(90000, 3, at)
    kind, tone = r.uniform(0, 1, 90000), r.normal(0, 1, 90000)
    minerals = np.array([[0.60, 0.565, 0.51], [0.44, 0.43, 0.415], [0.33, 0.33, 0.33], [0.075, 0.07, 0.068]])
    which = np.searchsorted([0.44, 0.74, 0.88], kind)
    c = (minerals[which] * (1 + 0.10 * tone[:, None]))[i].reshape(N, N, 3)
    _, j = cells(420000, 4, at)
    grain = r.uniform(0, 1, 420000)[j].reshape(N, N)
    c = c * (0.86 + 0.28 * grain[..., None])
    c = np.where((grain > 0.955)[..., None], c * 0.35, c)
    c = np.dstack([blur(c[..., q], 0.75) for q in range(3)])
    stain = noise(2.2, 2, 60, 5)
    pits, hollows = step(noise(0.9, 60, 340, 6), 1.35, 2.3), step(noise(1.4, 14, 90, 7), 1.5, 2.6)
    wear = 0.22 * step(stain, -0.2, 1.4)[..., None]
    c *= (1 + 0.11 * stain)[..., None] * (1 - 0.55 * pits[..., None])
    c *= 1 - 0.38 * hollows[..., None] * np.array([0.85, 1, 1.15])
    save(screen(c * (1 - wear) + np.array([0.36, 0.31, 0.24]) * wear), 'granite_d.png')
    mica = (which[i] == 3).reshape(N, N).astype(np.float32)
    h = tone[i].reshape(N, N) * 0.10 + noise(1.8, 8, 200, 8) * 0.55 + noise(1.0, 150, 700, 9) * 0.14
    h = h - 1.5 * blur(pits, 1) - 2.6 * blur(hollows, 2) - blur(mica, 0.8) * 0.35
    save(bumps(blur(h, 0.6), 1.1), 'granite_n.png')
    rough = 0.70 + 0.05 * noise(2, 3, 80, 10) + 0.16 * pits + 0.12 * hollows - 0.14 * blur(mica, 0.6) + 0.05 * (grain - 0.5)
    rough = np.clip(rough, 0.3, 1)
    save(np.dstack([np.ones_like(rough), rough, np.zeros_like(rough)]), 'granite_r.png')


def brick():
    """2.78 m: 36 courses of 12 stretchers, grey-white: the wall's own colour multiplies it"""
    rows, cols = 36, 12
    x, y = XX + 2.2 * noise(2, 4, 200, 1), YY + 1.8 * noise(2, 4, 200, 2)
    high, wide = N / rows, N / cols
    j = np.floor(y / high).astype(int) % rows
    x = x + (j % 2) * wide / 2
    i = np.floor(x / wide).astype(int) % cols
    u, v = (x / wide) % 1 * wide, (y / high) % 1 * high
    edge = np.minimum(np.minimum(u, wide - u), np.minimum(v, high - v)) + 1.1 * noise(1.2, 60, 600, 3)
    stone = step(edge, 3.6, 6.4)
    r = np.random.default_rng(4)
    tone, dark, hue = r.normal(0, 1, (rows, cols)), r.uniform(0, 1, (rows, cols)), r.normal(0, 0.05, (rows, cols))
    h = hue[j, i]
    c = (0.70 + 0.10 * tone[j, i] - 0.22 * (dark[j, i] > 0.88))[..., None] * np.dstack([1 + h, 1 - h * 0.3, 1 - h])
    c *= (1 + 0.09 * noise(1.4, 20, 900, 5) - 0.16 * step(noise(1.1, 80, 700, 6), 1.4, 2.4))[..., None]
    mortar = np.array([0.80, 0.74, 0.66]) * (0.86 + 0.07 * noise(1, 60, 900, 7))[..., None]
    c = mortar * (1 - stone[..., None]) + c * stone[..., None]
    c *= (1 + 0.07 * noise(2.4, 1, 14, 8))[..., None]
    save(screen(c * (1 - 0.18 * step(-noise(2, 2, 30, 9), 0.8, 2))[..., None]), 'brick_d.png')
    face = stone * (3.2 + 0.7 * tone[j, i]) + 0.35 * noise(1.1, 60, 900, 10) * stone + 0.5 * noise(1, 60, 500, 11) * (1 - stone)
    save(bumps(blur(face, 0.9), 0.75), 'brick_n.png')


def boards():
    """2.38 m: 16 painted weatherboards"""
    count, high = 16, N / 16
    which, t = np.floor(YY / high).astype(int), (YY / high) % 1
    grain = noise(1.5, 4, 900, 12, 14)
    h = np.where(t > 0.965, -12, -t * 6.0) + 0.35 * grain
    c = 0.86 + 0.035 * np.random.default_rng(4).normal(0, 1, count)[which] + 0.018 * grain
    c *= 1 - 0.55 * np.exp(-(((1 - t) * high / 4.5) ** 2)) - 0.10 * np.exp(-((t * high / 6) ** 2))
    bare = 0.55 * step(noise(1.7, 6, 500, 13, 6), 1.7, 2.5)[..., None]
    c = np.repeat(np.clip(c, 0, 1)[..., None], 3, 2) * (1 - bare) + np.array([0.33, 0.29, 0.24]) * bare
    save(screen(c * (1 - 0.10 * step(noise(2.2, 2, 40, 14, 0.4), 0.4, 2))[..., None]), 'clap_d.png')
    save(bumps(blur(h, 0.8), 0.8), 'clap_n.png')


def slate():
    """roofs, 2.6 m"""
    rows, cols = 16, 14
    r = np.random.default_rng(3)
    high, wide = N / rows, N / cols
    j = (YY / high).astype(int)
    x = XX + (j % 2) * wide / 2
    i = (x / wide).astype(int) % cols
    u, v = x % wide, YY % high
    tone, hue = r.normal(0, 1, (rows, cols))[j, i], r.uniform(0, 1, (rows, cols))[j, i]
    grain = noise(1.6, 6, 1e9, 1)
    gap = np.clip((np.minimum(u, wide - u) + grain) / 5, 0, 1)
    h = np.where(high - v + 1.5 * grain < 3, -5, v / high * 7) * gap + grain * 0.5 + tone * 0.8
    c = (0.62 + 0.07 * tone + 0.045 * grain)[..., None] * np.dstack([1 + 0.05 * (hue - 0.5), np.ones((N, N)), 1 + 0.10 * (hue - 0.3)])
    c *= (0.35 + 0.65 * gap)[..., None] * (1 - 0.55 * np.exp(-((v / 7) ** 2)))[..., None]
    save(screen(c), 'slate_d.png')
    save(bumps(blur(h, 0.9), 0.8), 'slate_n.png')


def water():
    """the harbour, 9 m"""
    h = noise(2.6, 5, 40, 15) + 0.45 * noise(2.4, 24, 160, 16) + 0.16 * noise(2.2, 120, 700, 17)
    save(bumps(h * 3.2), 'water_n.png')


def sail():
    """sailcloth, 3 m: seams and creases"""
    s = (XX / N * 6) % 1
    c = 0.80 + 0.02 * noise(1.6, 2, 300, 18)
    c -= 0.16 * np.exp(-((np.minimum(s, 1 - s) * N / 6 / 3) ** 2)) + 0.10 * step(noise(2, 2, 60, 19), 0.9, 2.2)
    save(screen(np.dstack([c, c * 0.945, c * 0.83])), 'sail_d.png')


def lacquer():
    """car paint: metal flakes, each tilted its own way, under a clear coat with a faint orange peel"""
    r = np.random.default_rng(7)
    _, i = cells(150000, 8)
    tilt = r.normal(0, 0.33, (150000, 2))
    nx, ny = tilt[i, 0].reshape(N, N), tilt[i, 1].reshape(N, N)
    q = 1 / np.sqrt(1 + nx**2 + ny**2)
    save(np.dstack([nx * q, ny * q, q]) * 0.5 + 0.5, 'flake_n.png')
    save(bumps(noise(1.0, 40, 130, 20), 1.6), 'peel_n.png')


def leather():
    d, _ = cells(26000, 9, near=2)
    ridge = np.clip(blur((d[:, 1] - d[:, 0]).reshape(N, N), 1) / 6, 0, 1)
    save(bumps(ridge + 0.05 * noise(0.6, 150, 1e9, 21), 2.2), 'leather_n.png')


def tyre():
    """the side of a tyre: across = half its circumference, up = from the rim to the tread"""
    font = os.path.join(WORK, 'pub', 'Cairo.ttf')
    plate = Image.new('L', (4096, 1024), 0)

    def write(s, x, y, size, narrow=1.0):
        f = ImageFont.truetype(font, size)
        f.set_variation_by_axes([900 if a['name'] in (b'Weight', 'Weight') else 0 for a in f.get_variation_axes()])
        box = f.getbbox(s)
        t = Image.new('L', (box[2] + 10, box[3] - box[1] + 10), 0)
        ImageDraw.Draw(t).text((0, -box[1]), s, font=f, fill=255)
        t = t.resize((int(t.width * narrow), t.height))
        plate.paste(t, (x, y), t)

    write('GRAN TURISMO', 160, 360, 290)
    write('235/35 ZR20  88Y', 2300, 420, 175)
    write('RADIAL TUBELESS   EXTRA LOAD   MAX PRESS 340 kPa', 2300, 600, 66)
    write('DOT 1482 R4X 3223', 300, 670, 72)
    a = nd.gaussian_filter(np.asarray(plate) / 255.0, 2.2)
    y = np.arange(1024)[:, None]
    for ring in (180, 205, 230, 840, 865):
        a = np.maximum(a, np.exp(-(((y - ring) / 5.0) ** 2)) * 0.7 * np.ones((1, 4096)))
    ribs = ((np.arange(4096) // 16) % 2)[None] * ((y > 890) & (y < 980)) * 0.6
    a = np.maximum(a, nd.gaussian_filter(ribs, 1.5))
    h = np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).resize((N, N)), float) / 255
    dx = np.clip((np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2 / 0.55, -1.2, 1.2)  # a pixel is .55 mm wide, .035 mm high
    dy = np.clip((np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2 / 0.035, -1.2, 1.2)
    q = 1 / np.sqrt(1 + dx**2 + dy**2)
    save(np.dstack([-dx * q, dy * q, q]) * 0.5 + 0.5, 'tyre_n.png')


def timber():
    """one sawn board, 1.6 m along, 0.8 m across: rings, pores and knots; `timber` bare, `gloss` painted and rubbed at the grain"""
    r = np.random.default_rng(31)
    u, v = XX / N, YY / N
    bend = 0.030 * noise(2.6, 1, 14, 32, 5) + 0.006 * noise(1.8, 8, 90, 33, 7)
    knots, ring = np.zeros((N, N)), np.zeros((N, N))
    for _ in range(9):
        x0, y0, s = r.uniform(0, 1), r.uniform(0, 1), r.uniform(0.009, 0.019)
        dx, dy = (u - x0 + 0.5) % 1 - 0.5, (v - y0 + 0.5) % 1 - 0.5
        d2 = (dx * 2 / 2.2) ** 2 + dy**2
        bend = bend + 0.055 * np.sign(dy) * np.exp(-d2 / (s * 2.4) ** 2 / 2) * np.exp(-np.abs(dy) / (s * 5))
        d = np.sqrt((dx * 2 / 1.35) ** 2 + dy**2) / s
        knots = np.maximum(knots, step(1.08 - d, 0, 0.25))
        ring = np.maximum(ring, np.exp(-(((d - 1.02) / 0.13) ** 2)))
    phase = (v + bend) * 26
    late = (0.5 + 0.5 * np.sin(2 * np.pi * phase + 1.6 * np.sin(2 * np.pi * (v + bend) * 3))) ** 3.2
    pores, streak = noise(0.9, 30, 1000, 34, 26), noise(1.7, 3, 300, 35, 16)
    dash = step(noise(0.5, 70, 1000, 44, 20), 1.0, 2.4)
    c = 0.64 - 0.20 * late + 0.055 * streak + 0.06 * pores - 0.17 * dash
    c = c * (1 - 0.42 * knots) * (1 - 0.45 * ring) * (1 + 0.07 * noise(2.4, 1, 10, 36))
    warm = np.dstack([1.10 + 0.05 * late, 0.90 - 0.05 * late, 0.66 - 0.13 * late - 0.1 * knots])
    crack = step(noise(1.3, 6, 700, 37, 40), 2.3, 3.0)
    save(screen(c[..., None] * warm * (1 - 0.6 * crack[..., None])), 'timber_d.png')
    h = -1.7 * late + 0.8 * pores - 1.6 * dash - 5 * crack - 1.2 * ring + 0.7 * knots + 0.25 * noise(1.0, 200, 900, 38, 4)
    save(bumps(blur(h, 0.8), 0.62), 'timber_n.png')
    rough = 0.56 + 0.14 * late + 0.05 * pores + 0.06 * noise(2, 3, 60, 39) + 0.2 * crack
    save(np.dstack([np.ones_like(rough), np.clip(rough, 0.25, 1), np.zeros_like(rough)]), 'timber_r.png')
    # paint over the same board: the grain still shows, a little is rubbed through
    worn = step(noise(1.5, 5, 700, 40, 7) + 0.25 * pores, 2.05, 2.5)
    p = 0.86 - 0.045 * late + 0.016 * streak + 0.014 * pores - 0.035 * dash + 0.02 * noise(2.3, 1, 18, 41) - 0.05 * step(noise(1.6, 4, 60, 42, 3), 1.1, 2.4)
    p = p[..., None] * np.array([1, 0.992, 0.975]) * (1 - worn[..., None]) + (c[..., None] * warm * 0.55) * worn[..., None]
    save(screen(p), 'gloss_d.png')
    save(bumps(blur(-0.8 * late + 0.25 * pores - 1.6 * worn + 0.3 * noise(1.2, 20, 300, 43, 8), 0.9), 0.55), 'gloss_n.png')


def iron():
    """hammered wrought iron, 0.6 m: dents, scale and spots of rust"""
    dents = noise(2.4, 9, 60, 51) + 0.35 * noise(1.6, 60, 260, 52)
    rust = step(noise(1.8, 5, 500, 53) + 0.3 * noise(1.1, 60, 900, 54), 1.0, 2.0)[..., None]
    c = (0.40 + 0.05 * noise(1.9, 6, 300, 55))[..., None] * np.array([0.97, 1.0, 1.06])
    c = c * (1 - rust) + np.array([0.46, 0.20, 0.085]) * (1 + 0.22 * noise(1.2, 60, 900, 56)[..., None]) * rust
    save(screen(c), 'iron_d.png')
    save(bumps(blur(2.6 * dents + 1.3 * rust[..., 0] * noise(1.1, 80, 900, 57), 1), 1.0), 'iron_n.png')
    q = 0.34 + 0.05 * noise(1.8, 10, 300, 58) + 0.5 * rust[..., 0]
    save(np.dstack([np.ones_like(q), np.clip(q, 0.12, 1), 0.92 - 0.9 * rust[..., 0]]), 'iron_r.png')


ALL = {'granite_r': granite, 'brick_n': brick, 'clap_n': boards, 'slate_n': slate, 'water_n': water, 'sail_d': sail}
ALL |= {'peel_n': lacquer, 'leather_n': leather, 'tyre_n': tyre}
ALL |= {'gloss_n': timber, 'iron_r': iron}

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for last, make in ALL.items():  # the last file of each group says that the group is there
        if not os.path.exists(os.path.join(OUT, last + '.png')):
            make()
