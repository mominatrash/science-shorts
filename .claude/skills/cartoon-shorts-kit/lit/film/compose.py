"""Puts the film together, frame by frame, from the raster pass, the traced light, the sky and the drawn people.

    python compose.py <work folder> sizes | sky | fit | choose | light | draft [every] | frames [list] [--wait]

film.mjs calls these in the right order; ../references/lit_film.md explains the method.
"""
import json
import os
import sys
import time

import cv2
import numpy as np

import air
import lamps as lamps_
import light as light_
import people as people_
import sky
from blur import Shutter
from grade import grade
from optics import eye_of, project, rays, read_raster, remap, sun_direction, to_linear, unit


def pose(p):
    """[x, y, z, rx, ry, rz] as a matrix, turned the way three.js does it"""
    (a, b, c), m = [(np.cos(v), np.sin(v)) for v in (list(p[3:]) + [0, 0, 0])[:3]], np.eye(4)
    x, y, z = np.array([[1, 0, 0], [0, a[0], -a[1]], [0, a[1], a[0]]]), np.array([[b[0], 0, b[1]], [0, 1, 0], [-b[1], 0, b[0]]]), np.array([[c[0], -c[1], 0], [c[1], c[0], 0], [0, 0, 1]])
    m[:3, :3], m[:3, 3] = x @ y @ z, p[:3]
    return m


def uneven(p):
    """-0.5..0.5, smooth, without any pattern: a chance value at every corner of a grid one unit wide, and between them a soft way over"""
    low = np.floor(p).astype(np.int64)
    f = (p - low).astype(np.float32)
    f = f * f * (3 - 2 * f)
    out = np.zeros(len(p), np.float32)
    for corner in np.ndindex(2, 2, 2):
        q = (low + corner) % 1024
        n = (q[:, 0] * 73856093 ^ q[:, 1] * 19349663 ^ q[:, 2] * 83492791) & 0xFFFFFFFF
        for _ in range(2):
            n = ((n >> 16) ^ n) * 0x45D9F3B & 0xFFFFFFFF
        out += np.where(corner, f, 1 - f).prod(1) * (((n >> 16) ^ n) % 65536 / 65536 - 0.5).astype(np.float32)
    return out


class Film:
    def __init__(self, work):
        self.work, self.folder = work, os.path.join(work, 'film') + os.sep
        self.conf = json.load(open(os.path.join(work, 'scene.json')))
        self.w, self.h = self.conf['film']['w'], self.conf['film']['h']
        self.lw, self.lh = self.conf['light']['w'], self.conf['light']['h']
        s = self.conf['sun']
        self.sun = sun_direction(s['azimuth'], s['elevation'])
        self.ev = self.conf['exposure']
        self.shutter = self.conf['film'].get('shutter', 0)
        sky.mood(self.conf)
        self.cams = self.read('cams.json')
        self.cast = self.read('actors.json')

    def read(self, name):
        path = self.folder + name
        return json.load(open(path)) if os.path.exists(path) else None

    # ------------------------------------------------------------ one frame
    def open_world(self):
        self.world = light_.World(self.folder)
        s = self.conf['sun']
        self.sunlight = np.array(s.get('colour', [1.36, 0.98, 0.56]), np.float32) * s['strength'] / np.pi
        self.points = bool(self.conf['light'].get('points'))
        if not self.points:
            self.shade, self.lit = light_.shade_and_sun(self.world, self.conf['ground'])
        self.lights = self.read('around.json' if self.points else 'people.json')
        if self.conf.get('open'):  # what a level place under the whole sky gets from it, without the sun's own disc
            h, w = self.world.around.shape[:2]
            up = (0.5 - (np.arange(h) + 0.5) / h) * np.pi
            self.dome = (np.minimum(self.world.around, 4) * np.maximum(np.sin(up) * np.cos(up), 0)[:, None, None]).sum((0, 1)) * 2 * np.pi / h / w

    def frame(self, f, out):
        cam, colour, normal, cover, lacquer, dist = read_raster(self.folder, f, self.w, self.h)
        d, eye, fov, t = rays(cam, self.w, self.h), eye_of(cam), self.cams[f]['fov'], f / self.conf['film']['fps']
        points = (eye + d * dist[..., None]).astype(np.float32)
        keys = self.conf.get('expose')  # like an eye getting used to a dark room: [[frame, stops], ...] on top of the scene's exposure
        self.ev = self.conf['exposure'] + (float(np.interp(f, *zip(*keys))) if keys else 0)
        self.flow = lacquer > 0.03 if self.conf.get('lava') else None  # what of the picture is lava
        look = self.conf.get('look', {})
        reach = lambda q: light_.sunlit(q, self.folder)
        lamps = lamps_.lamps_of(f, self.folder, self.conf, self.cast)
        portrait = self.conf.get('portrait')
        if portrait:
            level = portrait['level']
            level = level if np.isscalar(level) else float(np.interp(t, *zip(*level)))  # [[second, level], ...]
            portrait = {**portrait, 'level': level / 2**self.ev}
            for name in ('white', 'steam'):
                if name in portrait:
                    portrait[name] = {**portrait[name], 'ev': self.ev}
        crowd = people_.people_of(f, cam, self.folder, self.cast, self.lights, self.sun, reach, lamps, portrait)
        n = unit(normal)

        def under(home):
            light, unseen = self.world.light(cam, fov, home, dist, cover, normal=n)
            light = self.later(self.seams(light, points, dist, cover, fov), points, dist, cover, fov)
            light = self.under_the_sky(light, points, n, f, colour)
            return (self.under_people(light, points, n, cover, dist, lamps, crowd, home) if self.points else light), unseen

        light, unseen = self.at_homes(points, f, under)
        light = lamps_.shine(light.astype(np.float32), points, n, cover > 0.3, lamps, crowd)
        # the plates' light is meant for colour + 0.05; a lacquered thing that no plate has seen is as black as it is
        x = light * (colour + (0.05 * (1 - 0.8 * lacquer[..., None]) if self.conf.get('late') else 0.05))
        if not self.points:
            x = x * self.cast_shadows(points, n, cover, crowd)
        x = self.lacquer(x, light, points, normal, n, d, cover, lacquer, dist, crowd)
        if self.conf.get('lava'):
            x = self.glow(x, colour, light, points, lacquer, cover, t, True)
        water = self.below(f, crowd, lamps) if self.conf.get('planar') else None
        if water and self.conf['set'].get('sea'):
            x = self.sea(x, eye, d, dist, t, fov, water)
        for p in self.conf.get('puddles', []) if not self.conf['set'].get('sea') and water or (not self.conf.get('planar') and 'water' in self.world.probes) else []:
            x = self.puddle(x, p, eye, d, dist, t, crowd, water)
        x = x * 2**self.ev
        haze = self.conf['haze']
        far = np.where(cover > 0.5, dist, 0)
        k = np.where(cover > 0.05, (1 - np.exp(-np.maximum(far - haze['from'], 0) / haze['depth'])) * cover, 0)[..., None]
        x = (x * (1 - k) + k * to_linear(np.array(haze['colour']))) * np.where(cover > 0.3, 1, 0)[..., None]
        dust = self.conf.get('air')
        if dust:  # warm dust hangs between the people and what stands behind them: `most` of it from `depth` metres on
            k = (dust['most'] * (1 - np.exp(-np.maximum(far - dust['from'], 0) / dust['depth'])) * np.where(cover > 0.05, cover, 0))[..., None]
            x = x * (1 - k) + k * to_linear(np.array(dust['colour']))
        if look.get('edges'):  # a pixel half on a thing and half behind it lies in the air between them, where no light was seen: no stitches along edges
            solid_, three = np.where(cover > 0.3, dist, 200).astype(np.float32), np.ones((3, 3), np.uint8)
            front = cv2.erode(solid_, three)
            seam = (cv2.dilate(solid_, three) - front > 0.02 * front) & (front < 9) & (cover > 0.95)
            calm = cv2.erode(cv2.dilate(x.astype(np.float32), three), three)  # dark threads narrower than three pixels go,
            calm = cv2.dilate(cv2.erode(calm, three), three)  # then bright ones
            x[seam] = calm[seam]
        above = self.gulls(self.world.sky(d) * 2**self.ev, t, cam)
        # smoke that stands far behind everything is drawn on the sky first: else a thread of blue sky stays along every edge before it
        away = [q for q in crowd if q.airy and q.far(eye) > 60]
        for q in sorted(away, key=lambda q: -q.far(eye)):
            above = q.draw(above.astype(np.float32), cam, d, np.full(dist.shape, 1e4, np.float32), 2**self.ev)
        x = x * cover[..., None] + above * (1 - cover)[..., None]
        self.flow = lacquer > 0.03 if self.conf.get('lava') else None  # below() asked for the mirrored picture
        blur = Shutter(self.cams, f, self.shutter, cam, eye + d * np.where(cover > 0.3, dist, 1e3)[..., None], np.where(cover > 0.3, dist, 1e3), self.drift(f)) if self.shutter else None
        if blur:
            x = blur.world(x)
        before = x.copy()
        solid = np.where(cover > 0.3, dist, 1e4).astype(np.float32)
        x = air.shafts(x, self.conf, self.folder, eye, d, solid, self.sun, t)
        for q in sorted(crowd, key=lambda q: -q.far(eye)):
            x = q.draw(x, cam, d, np.where(cover > 0.3, solid, 0) if q in away else solid, 2**self.ev, blur)
        x = self.lamps(x, t, cam, fov, dist)
        drawn = (np.abs(x - before).max(-1) > 1e-4).astype(np.float32)
        body = np.zeros(drawn.shape, np.float32)
        if look.get('white'):  # where drawn people stand, and how solid: their white is not held back with the scene's
            for q in crowd:
                if not q.airy:
                    r = q.mask(cam, d, solid)
                    body = np.maximum(body, r)
                else:
                    r = q.mask(cam, d, solid) if q.far(eye) < min((p.far(eye) for p in crowd if not p.airy), default=0) else 0
                    body = body * (1 - np.clip(r, 0, 1))
        y = grade(x.astype(np.float32), drawn, warm=self.conf.get('warm', 0), look=look, body=body)
        cv2.imwrite(out, cv2.cvtColor((y * 255 + 0.5).astype(np.uint8), cv2.COLOR_RGB2BGR))
        return unseen

    def glow(self, x, colour, light, points, amount, cover, t, halo=False):
        """parts/lava.js: what glows between the blocks, black where it is crust, grey where water has cooled it by now"""
        c = self.conf['lava']
        lava, heat = amount > 0.03, np.clip((amount - 0.06) / 0.94, 0, 1) * (cover > 0.3)
        if not lava.any():
            return x
        dead = np.zeros(heat.shape, np.float32)
        cools = np.zeros(heat.shape, np.float32)  # 0 hot, 1 where the cold is about to arrive: "tint" shows it as colour, orange to dark red
        p = None
        for a, b, e, r, start, end in c.get('cool', []):
            k = np.clip((t - start) / max(end - start, 1e-3), 0, 1)
            if k <= 0:
                continue
            if p is None:
                p = points[lava]
                rough = 0.5 * uneven(p * 0.7) + 0.34 * uneven(p * 1.9 + 7) + 0.16 * uneven(p * 5.3 + 3)  # no sum of waves: it shows as rows of dots
            far = np.linalg.norm(p - np.array([a, b, e], np.float32), axis=1) / (r * np.sqrt(k)) + rough
            q = np.clip((1.05 - far) / 0.3, 0, 1)
            dead[lava] = np.maximum(dead[lava], q * q * (3 - 2 * q))
            if end > 0:  # what was cold before the film began has no glowing rim left
                cools[lava] = np.maximum(cools[lava], np.clip((1.05 + c.get('tint', 0) - far) / max(c.get('tint', 0), 1e-3), 0, 1))
        # wet black at first, then the pale grey of cold rock
        grey = np.array([0.105, 0.104, 0.109], np.float32) * (0.75 + 0.5 * np.minimum(colour.mean(-1, keepdims=True) * 9, 1))
        x = x + light * (grey * c.get('cold', 1) - 0.6 * colour) * (c.get('dull', 0.62) * dead * lava)[..., None]
        x = x - light * (0.036 * lava * (1 - dead))[..., None]  # fresh lava is black: without the floor that every colour gets
        v = c.get('veins', 0)  # so much of the glow is taken off: 0 all of it, 0.6 only the hottest cracks are left
        heat = np.clip((cv2.GaussianBlur(heat.astype(np.float32), (0, 0), 1.0) - v) / (1 - v), 0, 1) if v else heat  # far cracks are rows of dots: joined before they are cut
        k = heat * (1 - dead) * (0.94 + 0.06 * np.sin(t * 3.1 + points[..., 0] * 0.7 + points[..., 2] * 0.9))
        shine = c.get('glow', 1) * (np.clip(k * 1.6, 0, 1)[..., None] ** 1.6 * np.array([1.75, 0.19, 0.012]) + np.clip((k - 0.42) / 0.58, 0, 1)[..., None] ** 1.5 * np.array([2.9, 1.55, 0.14])) / 2**self.ev
        if c.get('tint') and cools.any():
            u = cools[..., None]
            hue = np.where(u < 0.5, (1 - 2 * u) * np.array([2.6, 0.75, 0.05]) + 2 * u * np.array([1.5, 0.13, 0.02]), (2 - 2 * u) * np.array([1.5, 0.13, 0.02]) + (2 * u - 1) * np.array([0.22, 0.02, 0.012]))
            far_on = np.clip(u * 3, 0, 1)
            stone = np.clip((cv2.GaussianBlur(amount.astype(np.float32), (0, 0), 3) - 0.14) / 0.1, 0, 1)[..., None]  # a block that was never hot does not turn orange
            shine = shine * (1 - far_on) + far_on * hue * (0.35 * stone + 0.65 * np.clip(k * 1.6, 0, 1)[..., None]) * (lava * (1 - dead))[..., None] * c.get('glow', 1) / 2**self.ev
        shine = shine.astype(np.float32)
        x = x + shine
        if halo:  # hot air and dust round it take the light
            small = cv2.resize(shine, (self.w // 6, self.h // 6), interpolation=cv2.INTER_AREA)
            soft = 0.10 * cv2.GaussianBlur(small, (0, 0), 3) + 0.10 * cv2.GaussianBlur(small, (0, 0), 12)
            x = x + cv2.resize(soft, (self.w, self.h), interpolation=cv2.INTER_CUBIC).clip(0)
        return x

    def seams(self, light, points, dist, cover, fov):
        """conf 'walls': boarded walls that no daylight may leak through; threads of light thinner than 5 cm are taken off them"""
        for w in self.conf.get('walls', []):
            on = cover > 0.3
            for a, k in enumerate('xyz'):
                on &= (points[..., a] > w[k][0]) & (points[..., a] < w[k][1])
            if on.sum() < 50:
                continue
            size = 0.05 / float(np.median(dist[on])) * self.h / (2 * np.tan(np.radians(fov) / 2))
            size = int(np.clip(size, 7, 121)) | 1
            power = light.max(-1).astype(np.float32)
            low = cv2.erode(np.where(on, power, 1e6).astype(np.float32), np.ones((1, size), np.uint8))
            calm = cv2.dilate(np.where(on, low, 0).astype(np.float32), np.ones((1, size), np.uint8))
            light = np.where(on[..., None], light * np.minimum(1, 1.12 * calm / np.maximum(power, 1e-6))[..., None], light)
        return light

    def later(self, light, points, dist, cover, fov):
        """conf 'later': places where marks appear one after another. The plates saw them all at once, and what they leave in the
        light would show marks not made yet: there the light is evened out over 6 cm, edges of sun and shade stay."""
        for w in self.conf.get('later', []):
            k = (cover > 0.3).astype(np.float32)
            for a, e in enumerate('xyz'):
                k *= np.clip(np.minimum(points[..., a] - w[e][0], w[e][1] - points[..., a]) / (0.03 if e != w['flat'] else 1e-4), 0, 1)
            if (k > 0).sum() < 50:
                continue
            size = 0.06 / float(np.median(dist[k > 0])) * self.h / (2 * np.tan(np.radians(fov) / 2))
            size = int(np.clip(size, 7, 151)) | 1
            x = np.log2(np.maximum(light, 1e-4)).astype(np.float32)
            lo, hi = np.percentile(x[k > 0], [0.2, 99.8])
            x = np.clip((x - lo) / (hi - lo + 1e-6) * 255, 0, 255).astype(np.uint8)
            x = cv2.morphologyEx(cv2.medianBlur(x, 5), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (size // 2 | 1,) * 2))
            even = np.dstack([cv2.medianBlur(x[..., c], size) for c in range(3)])
            even = cv2.GaussianBlur(even.astype(np.float32), (0, 0), 2.5) / 255 * (hi - lo) + lo
            light = light * (1 - k[..., None]) + 2**even * k[..., None]
        return light

    def home(self, points, f, to=None):
        """what travels (a boat) keeps the light it had where the plates saw it: its points as they lay at the second light.home"""
        rides = (self.cast or {}).get('rides')
        return self.shift(points, f, lambda name: pose(rides[self.at_home(f) if to is None else to][name])) if rides else points

    def at_home(self, f):
        """light.home: a second, or [[from second, home], ...] when one thing takes another's place (film/trace.mjs, home)"""
        return self.homes(f)[-1][0]

    def homes(self, f):
        """[[home, how much], ...]: two of them while one light goes over into the next, [from second, home, seconds it takes]"""
        home, fps = self.conf['light'].get('home', 0), self.conf['film']['fps']
        steps = [s for i, s in enumerate(home if isinstance(home, list) else [[0, home]]) if not i or s[0] * fps <= f + 1e-6]
        frame, (start, to, *long) = (lambda s: int(s * fps + 0.5)), steps[-1]
        k = min(1, (f / fps - start) / long[0]) if long and len(steps) > 1 else 1
        return [[frame(steps[-2][1]), 1 - k * k * (3 - 2 * k)], [frame(to), k * k * (3 - 2 * k)]] if k < 1 else [[frame(to), 1]]

    def at_homes(self, points, f, under):
        """under(points at home) -> light, unseen; the mean of two while light.home changes"""
        light, unseen = 0, 0
        for to, much in self.homes(f):
            a, b = under(self.home(points, f, to))
            light, unseen = light + a * np.float32(much), unseen + b * much
        return light, unseen

    def strays(self):
        """things that are in the picture far from where their light is made: their light would be guessed"""
        rides, known = (self.cast or {}).get('rides'), tuple(self.conf.get('open', [])) + ('lava',)
        for name in rides[0] if rides else []:
            if name.startswith(known):
                continue
            seen = []
            for f, c in enumerate(self.cams):
                at, eye = np.array(rides[f][name][:3], float), np.array(c['eye'], float)
                way, look = at - eye, np.array(c['look'], float) - eye
                far = np.linalg.norm(way)
                if at[1] < -15 or far > 60 or way @ look < np.cos(np.radians(c['fov'] * 0.6)) * far * np.linalg.norm(look):
                    continue
                seen.append((np.linalg.norm(at - np.array(rides[self.at_home(f)][name][:3], float)) / max(far, 1), f))
            bad = [f for much, f in seen if much > 0.35]
            if bad:
                calm = min((f for _, f in seen), key=lambda g: max(np.linalg.norm(np.subtract(rides[f][name][:3], rides[g][name][:3])) for _, f in seen))
                print(f'  ! "{name}" is in the picture at {bad[0] / self.conf["film"]["fps"]:.1f}-{bad[-1] / self.conf["film"]["fps"]:.1f} s, far from where its light is made. '
                      f'scene.json: "light": {{"home": {calm / self.conf["film"]["fps"]:.1f}}}, or its name under "open"', flush=True)

    def drift(self, f):
        """for the motion blur: where the points of travelling things are a part of a frame later"""
        rides = (self.cast or {}).get('rides')
        if not rides:
            return None
        a, b = rides[max(0, f - 1)], rides[min(len(rides) - 1, f + 1)]
        step = max(1, min(len(rides) - 1, f + 1) - max(0, f - 1))
        later = lambda name, e: pose((np.array(rides[f][name], float) + (np.array(b[name], float) - np.array(a[name], float)) * e / step).tolist())
        return lambda points, e: self.shift(points, f, lambda name: later(name, e))

    def under_the_sky(self, light, points, n, f, colour):
        """conf 'open': travelling things that lay where no plate could see them at 0 s (a wake under the quay, a sign that rises out of
        the sea) and are out in the open when they are in the picture: sun and sky, worked out, not looked up"""
        for on in self.in_the_open(points, f):
            if on.any():
                light = light.copy()
                light[on] = self.conf.get('open_level', 1) * (self.sunlight * np.maximum(n[on] @ self.sun, 0)[:, None] + self.dome * (0.5 + 0.5 * n[on][:, 1:2])) * colour[on] / (colour[on] + 0.05)  # like the plates, see prepare() in light.py
        return light

    def in_the_open(self, points, f):
        """which points belong to the things named in 'open', one thing after the other"""
        names = tuple(self.conf.get('open', []))
        rides = (self.cast or {}).get('rides') if names else None
        if not rides:
            return
        self.shift(points[:1, :1], f, lambda name: pose(rides[f][name]))  # reads the boxes
        for name in rides[f]:
            if name.startswith(names) and name in self.boxes:
                (lo, hi), now = self.boxes[name], pose(rides[f][name])
                q = (points - now[:3, 3]) @ now[:3, :3]
                yield ((q > np.array(lo) - 0.03) & (q < np.array(hi) + 0.03)).all(-1)

    def shift(self, points, f, to):
        """points of travelling things in frame f, as they lie when each thing stands at to(name)"""
        rides = self.cast['rides']
        if not hasattr(self, 'boxes'):
            self.boxes = self.read('rides.json') or {}
        out = points
        for name, (lo, hi) in sorted(self.boxes.items(), key=lambda b: b[0] != 'lava'):
            now, then = pose(rides[f][name]), to(name)
            if np.allclose(now, then):
                continue
            q = (points - now[:3, 3]) @ now[:3, :3]
            on = ((q > np.array(lo) - 0.03) & (q < np.array(hi) + 0.03)).all(-1)
            if name == 'lava':  # a creeping flow lies in a box as large as the shore: only the lava in it moves
                flow = getattr(self, 'flow', None)
                if flow is None or flow.shape != on.shape:
                    continue
                on &= flow
            if on.any():
                out = out.copy() if out is points else out
                out[on] = (q[on] @ then[:3, :3].T + then[:3, 3]).astype(np.float32)
        return out

    def under_people(self, light, points, n, cover, dist, lamps, crowd, home=None):
        """what people keep from the scene: the sun, sharp, and the light from all round, soft and only close to them"""
        solid = cover > 0.3
        left = np.ones(dist.shape, np.float32)
        for q in crowd:
            left = left * (1 - q.shadow(points, self.sun, self.conf['sun'].get('round', 0)))
        direct = (light_.sunlit(points if home is None else home, self.folder) * solid * np.maximum(n @ self.sun, 0))[..., None] * self.sunlight * self.conf['sun'].get('through', 1)  # panes keep some
        # the grain of a board turns single pixels from the sun: the plates, coarser, did not see that
        direct = np.maximum(direct, cv2.blur(direct.astype(np.float32), (9, 9)))
        direct = direct * np.minimum(1, 0.88 * (light / np.maximum(direct, 1e-4)).min(-1, keepdims=True))  # all colours alike, or shade turns violet
        direct = direct * self.conf['sun'].get('shade', 1)  # beside a fire full shade of the moon would be a brown line on the snow
        size = (self.w // 4, self.h // 4)
        small = lambda q: cv2.resize(q, size, interpolation=cv2.INTER_NEAREST)
        p, m, z = small(points), small(n.astype(np.float32)), small(np.where(solid, dist, 0).astype(np.float32))
        open_ = np.ones(z.shape, np.float32)
        for q in crowd:
            if q.airy:
                continue
            near = (z > 0) & (np.linalg.norm(p - q.at - np.array([0, 1.2 * q.k, 0], np.float32), axis=-1) < 5 * q.k)
            if near.any():
                fade = np.clip(2.5 - 0.5 * np.linalg.norm(p[near] - q.at - np.array([0, 1.2 * q.k, 0], np.float32), axis=-1) / q.k, 0, 1)
                open_[near] *= 1 - fade * q.covers(p[near][None], m[near][None])[0]
        # from the small picture to the large one without crossing an edge
        total, weight = np.zeros(dist.shape, np.float32), np.full(dist.shape, 1e-4, np.float32)
        yy, xx = np.mgrid[0 : self.h, 0 : self.w].astype(np.float32)
        for dx, dy in ((-1.5, -1.5), (1.5, -1.5), (-1.5, 1.5), (1.5, 1.5), (0, 0)):
            u, v = (xx + dx) / 4 - 0.375, (yy + dy) / 4 - 0.375
            zz = cv2.remap(z, u, v, cv2.INTER_NEAREST, borderMode=cv2.BORDER_REPLICATE)
            g = np.exp(-np.abs(zz - dist) / (0.012 * dist + 1e-3)) + 1e-4
            total += g * cv2.remap(open_, u, v, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
            weight += g
        return ((light - direct) * np.minimum(1, total / weight)[..., None] + direct * left[..., None]).astype(np.float32)

    def cast_shadows(self, points, n, cover, crowd):
        """the people take the sun from stones, walls and car, as deep as the light itself says"""
        reach = light_.sunlit(points, self.folder) * (cover > 0.3)
        direct = np.maximum(self.lit - self.shade, 0.01) / max(0.2, self.sun[1]) * np.maximum(n @ self.sun, 0)[..., None]
        left = np.ones(points.shape[:2], np.float32)
        for q in crowd:
            left *= 1 - q.shadow(points, self.sun)
        return 1 - ((1 - left) * reach)[..., None] * (1 - self.shade / (self.shade + direct))

    def lacquer(self, x, light, points, normal, n, d, cover, amount, dist, crowd):
        """the car paint's own mirror"""
        box = self.conf.get('mirror')
        if not box or 'car' not in self.world.probes:
            return x
        for axis, (lo, hi) in enumerate(box):
            amount = amount * ((points[..., axis] > lo) & (points[..., axis] < hi))
        m = amount > 0.02
        if not m.any():
            return x
        h, w = m.shape
        nn, dd = n[m], d[m].astype(np.float32)
        facing = np.abs((dd * nn).sum(1))
        away = dd - 2 * (dd * nn).sum(1, keepdims=True) * nn
        fresnel = (0.04 + 0.96 * (1 - facing) ** 5)[:, None] * amount[m][:, None]
        open_ = np.clip(light[m].mean(1) / 0.32, 0, 1)[:, None] ** 1.5  # a gap that gets no light mirrors none
        ys, xs = np.nonzero(m)
        area = np.s_[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]
        image = np.zeros((h, w, 3), np.float32)
        image[m] = np.minimum(self.world.mirror(points[m], away, 'car', crowd), 12)
        part, inside = image[area].copy(), m[area].astype(np.float32)
        direction = n[area] * inside[..., None]
        curve = np.linalg.norm(direction - cv2.blur(direction, (5, 5)) / (cv2.blur(inside, (5, 5)) + 1e-4)[..., None], axis=-1)
        calm = cv2.medianBlur(part, 5)  # single wild pixels take their neighbours' value
        a, b = part.mean(-1), calm.mean(-1)
        part = np.where(((np.abs(a - b) > 0.25 * (b + 0.15)) & (cv2.erode(inside, np.ones((3, 3))) > 0))[..., None], calm, part)
        soft = lambda s: cv2.GaussianBlur(part * inside[..., None], (0, 0), s) / (cv2.GaussianBlur(inside, (0, 0), s) + 1e-4)[..., None]
        k = np.clip(cv2.blur(curve, (7, 7)) / 0.05, 0, 1)[..., None]
        image[area] = soft(0.7) * (1 - k) + soft(2.6) * k  # tight curves show their mirror softer
        x[m] = x[m] * (1 - fresnel) + image[m] * fresnel * open_
        # clean edges: no sparks where the body ends
        three = np.ones((3, 3), np.uint8)
        z = np.where(cover > 0.3, dist, 200).astype(np.float32)
        jump = cv2.dilate(z, three) - cv2.erode(z, three) > 0.04 * z
        beside = jump & (cv2.dilate(m.astype(np.uint8), three) > 0)
        seam = (np.linalg.norm(normal, axis=-1) < 0.93) | ((amount > 0.02) & (amount < 0.98))
        edge = (m & (jump | seam)) | beside
        calm = cv2.medianBlur(x.astype(np.float32), 5)
        x[edge] = np.minimum(x[edge], calm[edge] * 1.15)
        x[beside] = np.maximum(x[beside], calm[beside] * 0.7)
        return x

    def below(self, f, crowd, lamps):
        """the world as still water shows it: the same picture, from a camera that stands as far below the water as the real one above"""
        name = f'{self.folder}{f}m'
        if not os.path.exists(name + '.n16'):
            return None
        cam, colour, normal, cover, lava, dist = read_raster(self.folder, f'{f}m', self.w, self.h)
        d, eye = rays(cam, self.w, self.h), eye_of(cam)
        points, n = (eye + d * dist[..., None]).astype(np.float32), unit(normal)
        self.flow = lava > 0.03 if self.conf.get('lava') else None

        def under(home):
            light, unseen = self.world.light(cam, self.cams[f]['fov'], home, dist, cover)
            light = self.under_the_sky(self.seams(light, points, dist, cover, self.cams[f]['fov']), points, n, f, colour)
            return (self.under_people(light, points, n, cover, dist, lamps, crowd, home) if self.points else light), unseen

        light, _ = self.at_homes(points, f, under)
        light = lamps_.shine(light.astype(np.float32), points, n, cover > 0.3, lamps, crowd)
        x = light * (colour + 0.05)
        if self.conf.get('lava'):
            x = self.glow(x, colour, light, points, lava, cover, f / self.conf['film']['fps'])
        x = x * cover[..., None] + self.world.sky(d) * (1 - cover)[..., None]
        solid = np.where(cover > 0.3, dist, 1e4).astype(np.float32)
        for q in sorted(crowd, key=lambda q: -q.far(eye)):
            x = q.draw(x, cam, d, solid, 1)
        return cam, x.astype(np.float32), np.where(cover > 0.3, dist, 30).astype(np.float32)

    def puddle(self, x, p, eye, d, dist, t, crowd, water=None):
        """water lies where the view meets its level before it meets the ground; small waves run over it"""
        cx, cz, rx, rz = p[:4]
        down = np.where(d[..., 1] < -1e-3, d[..., 1], -1e-3)
        reach = (self.conf['water'] - eye[1]) / down
        spot = eye + d * reach[..., None]
        depth = (dist - reach) * -d[..., 1]
        near = np.clip(1.9 - ((spot[..., 0] - cx) / rx) ** 2 - ((spot[..., 2] - cz) / rz) ** 2, 0, 1)
        wet = np.clip(depth / 0.0035, 0, 1) * (near > 0) * (d[..., 1] < -1e-3)
        m = wet > 0.02
        if not m.any():
            return x
        s, v = spot[m].astype(np.float32), d[m].astype(np.float32)
        wave = lambda a, b, speed, phase: np.sin(s[:, 0] * a + s[:, 2] * b + t * speed + phase)
        nx = 0.0028 * wave(21, 13, 2.1, 0) + 0.0018 * wave(-34, 27, 3.0, 2)
        nz = 0.0028 * wave(9, 24, -1.7, 1) + 0.0018 * wave(29, 38, 2.6, 4)
        n = np.stack([nx, np.ones(len(s), np.float32), nz], 1).astype(np.float32)
        n /= np.linalg.norm(n, axis=1, keepdims=True)
        c = -(v * n).sum(1)
        fresnel = (0.053 + 0.947 * (1 - np.clip(c, 0, 1)) ** 5)[:, None]
        if water:
            cam, picture, far = water
            h, w = far.shape
            at = lambda q, a, how: remap(a, *project(cam, q, w, h)[0].astype(np.float32).T[:, :, None], how)
            beyond = np.clip(at(s, far, cv2.INTER_NEAREST)[:, 0] - np.linalg.norm(s - eye_of(cam), axis=1), 0.05, 8)
            image = np.minimum(at((s + (v + 2 * c[:, None] * n) * beyond[:, None]).astype(np.float32), picture, cv2.INTER_LINEAR)[:, 0], 2.6)
        else:
            image = np.minimum(self.world.mirror(s, v + 2 * c[:, None] * n, 'water', crowd), 2.6)
        tint = np.array([0.80, 0.76, 0.68], np.float32)
        k = wet[m][:, None]
        x[m] = x[m] * (1 - k) + (x[m] * tint * (1 - fresnel) + image * fresnel) * k
        return x

    def sea(self, x, eye, d, dist, t, fov, water):
        """set.sea: open water at conf 'water'. Waves long and short run over it; those smaller than a pixel spread what it mirrors"""
        down = np.where(d[..., 1] < -1e-4, d[..., 1], -1e-4)
        reach = (self.conf['water'] - eye[1]) / down
        m = (d[..., 1] < -1e-4) & ((dist > reach) | (dist <= 0)) & (reach < 3000)
        if not m.any():
            return x
        v, r = d[m].astype(np.float32), reach[m].astype(np.float32)
        s = (eye + v * r[:, None]).astype(np.float32)
        foot = r * np.tan(np.radians(fov / 2)) * 2 / self.h / np.maximum(-v[:, 1], 0.02) ** 0.7  # metres a pixel covers, along the water
        calm = self.conf['set'].get('swell', 1)
        n, rest = np.zeros((len(s), 2), np.float32), np.zeros(len(s), np.float32)
        rng = np.random.default_rng(5)
        for i in range(22):
            long = 0.22 * 1.22**i  # wave length, 0.2 to 14 m
            a, slope = rng.uniform(-1.1, 1.1) + 0.5, 0.014 * calm * (1 if i < 14 else 0.6)
            k, q = 2 * np.pi / long, np.clip(long / (4 * foot) - 0.5, 0, 1)
            w = np.sin(k * (s[:, 0] * np.sin(a) + s[:, 2] * np.cos(a)) - np.sqrt(9.81 * k) * t + rng.uniform(0, 6.3)) * slope * q
            n[:, 0] += w * np.sin(a)
            n[:, 1] += w * np.cos(a)
            rest += (slope * (1 - q)) ** 2 / 2
        rest = np.sqrt(rest)
        cam, picture, far = water
        h, w = far.shape
        at = lambda q, a, how: remap(a, *project(cam, q, w, h)[0].astype(np.float32).T[:, :, None], how, borderMode=cv2.BORDER_REPLICATE)
        beyond = np.clip(at(s, far, cv2.INTER_NEAREST)[:, 0] - np.linalg.norm(s - eye_of(cam), axis=1), 0.05, 140)[:, None]
        image = np.zeros_like(s)
        spread = [(0.0, 0.0), (0.3, -0.9), (-0.4, 0.8), (0.8, 0.35), (-0.9, -0.3), (0.1, 1.6), (-0.1, -1.5)]
        for a, b in spread:
            e = np.stack([n[:, 0] + a * rest, np.ones(len(s), np.float32), n[:, 1] + b * rest], 1).astype(np.float32)
            e /= np.linalg.norm(e, axis=1, keepdims=True)
            c = np.maximum(-(v * e).sum(1), 0.01)[:, None]
            out = v + 2 * c * e
            out[:, 1] = np.maximum(out[:, 1], 0.01)
            fresnel = 0.02 + 0.98 * (1 - np.minimum(c, 1)) ** 5
            image += np.minimum(at((s + out * beyond).astype(np.float32), picture, cv2.INTER_LINEAR)[:, 0], 6) * fresnel
        deep = np.array(self.conf['set'].get('deep', [0.004, 0.012, 0.02]), np.float32)
        far = lambda a, b, p: np.sin(s[:, 0] * a + s[:, 2] * b + p + 1.7 * np.sin(s[:, 0] * b * 0.6 - s[:, 2] * a * 0.8 + p))
        patch = (0.9 + 0.22 * far(0.045, 0.028, 0) + 0.16 * far(-0.11, 0.09, 2) + 0.1 * far(0.21, 0.34, 4))[:, None]  # gusts and depth
        x[m] = deep * patch * self.shade_of_day() + image / len(spread)
        return x

    def shade_of_day(self):
        return 0.6 if self.conf.get('sky') == 'night' else 6.0

    def lamps(self, x, t, cam, fov, dist):
        """headlamps that flash: core, glow and a flat streak"""
        c = self.conf.get('lamps')
        if not c or not any(a <= t < b for a, b in c['on']):
            return x
        h, w = x.shape[:2]
        yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
        for lamp in np.array(c['at']):
            u, z = project(cam, lamp[None], w, h)
            u = u[0]
            if z[0] < 0.3 or not (0 <= u[0] < w and 0 <= u[1] < h):
                continue
            if abs(dist[int(u[1]), int(u[0])] - np.linalg.norm(lamp - eye_of(cam))) > 0.25:
                continue  # something stands before it
            k = h / 2 / np.tan(np.radians(fov / 2)) / z[0]
            dx, dy = np.abs(xx - u[0]) / k, np.abs(yy - u[1]) / k
            r = np.sqrt(dx * dx + dy * dy)
            g = 1.7 * np.exp(-((r / 0.075) ** 2)) + 0.5 * np.exp(-r / 0.10) + 0.10 * np.exp(-r / 0.45)
            g += 0.55 * np.exp(-dy / 0.012) * np.exp(-dx / 0.30)
            x = x + g[..., None] * np.array([1, 0.93, 0.78], np.float32)
        return x

    def gulls(self, x, t, cam):
        """small birds: curved tapering wings with dark tips and a slim body, beating, gliding between beats"""
        h, w = x.shape[:2]
        side = cam[1][:3, 0]
        for px, py, pz, vx, vz, span, phase in self.conf.get('gulls', []):
            p = np.array([px + vx * t, py + 0.35 * np.sin(1.1 * t + phase * 6), pz + vz * t])
            u, z = project(cam, p[None], w, h)
            if z[0] < 0.5:
                continue
            u = u[0]
            tip, _ = project(cam, (p + side * span * 0.6)[None], w, h)
            half = float(abs(tip[0, 0] - u[0]))
            m = int(half * 1.6) + 4
            x0, y0 = int(u[0]) - m, int(u[1]) - m
            if x0 < 0 or y0 < 0 or x0 + 2 * m >= w or y0 + 2 * m >= h:
                continue
            fine = 8
            art = np.zeros((2 * m * fine, 2 * m * fine, 3), np.uint8)
            c = np.array([u[0] - x0 + 0.5, u[1] - y0 + 0.5]) * fine
            k = half * fine
            beats = np.sin((t * 0.45 + phase) * 2 * np.pi) > -0.2
            beat = np.sin((t * 2.6 + phase) * 2 * np.pi) * (0.3 + 0.7 * beats)
            flies = np.sign(vx)
            fill = lambda pts, col: cv2.fillPoly(art, [np.round(np.asarray(pts) * k + c).astype(np.int32)], col, cv2.LINE_AA)
            for e in (-1, 1):
                v = np.linspace(0, 1, 24)
                rise = (0.34 * np.sin(v * 2.0) - 0.20 * v**2) * (0.55 + 0.75 * beat) + 0.05 * v
                top = np.stack([e * v * (1 - 0.06 * beat), -rise - 0.03], 1)
                low = top + (0.085 * (1 - v) ** 0.6 * (1 + 0.5 * v))[:, None] * np.array([[0, 1]])
                fill(np.concatenate([top, low[::-1]]), (235, 235, 0))
                fill(np.concatenate([top[17:], low[17:][::-1]]), (235, 60, 0))
            body = (int(c[0] + flies * 0.03 * k), int(c[1]))
            cv2.ellipse(art, body, (int(0.24 * k), max(1, int(0.062 * k))), 0, 0, 360, (235, 235, 0), -1, cv2.LINE_AA)
            head = (int(c[0] + flies * 0.24 * k), int(c[1] - 0.03 * k))
            cv2.circle(art, head, max(1, int(0.055 * k)), (235, 235, 0), -1, cv2.LINE_AA)
            art = cv2.resize(art, (2 * m, 2 * m), interpolation=cv2.INTER_AREA).astype(np.float32) / 235
            a, white = art[..., :1], np.divide(art[..., 1:2], np.maximum(art[..., :1], 1e-3))
            feather = np.array([0.98, 0.93, 0.86], np.float32) * (0.18 + 0.82 * np.clip(white, 0, 1))
            spot = x[y0 : y0 + 2 * m, x0 : x0 + 2 * m]
            spot[:] = spot * (1 - a) + feather * a
        return x

    # ------------------------------------------------------------ steps
    def do_sizes(self):
        people_.sizes(self.folder, self.cams, self.w, self.h, self.cast)

    def do_sky(self):
        """the part of the sky the cameras can see, with room to spare"""
        az, el = [], []
        for q in self.cams:
            v = np.array(q['look']) - np.array(q['eye'])
            mid, up = np.degrees(np.arctan2(v[0], -v[2])), np.degrees(np.arctan2(v[1], np.hypot(v[0], v[2])))
            half = q['fov'] / 2 + abs(q.get('roll', 0)) + 3
            top = min(89, up + half)
            wide = half / max(0.2, np.cos(np.radians(max(0, top - 8))))
            az += [mid - wide, mid + wide]
            el += [up - half, top]
        # unwrap: the sheet may cross due south
        az = np.array(az)
        az = az[0] + (az - az[0] + 180) % 360 - 180
        left, right = az.min(), min(az.max(), az.min() + 360)
        sky.Window.paint(self.folder + 'sky.npz', left, right, -6, max(el), self.ev)

    def do_fit(self):
        c = self.conf['still']
        people_.fit(self.folder, os.path.join(self.work, 'still') + os.sep, c['w'], c['h'], self.cast, self.sun)

    def do_choose(self):
        self.strays()
        part = 4 if os.path.isdir(self.work + '/low') else 1
        l, fps = self.conf['light'], self.conf['film']['fps']
        light_.choose(self.folder, self.cams, self.w // part, self.h // part, self.conf.get('probes', []), l.get('plates', 13), part,
                      l['away'] * fps if 'away' in l else None, [round(t * fps) for t in l.get('also', [])], self.from_home if (self.cast or {}).get('rides') else None)

    def from_home(self, points, f, lacquer):
        """home() for the small pictures, which have their own list of boxes; and which points need no plate"""
        self.boxes, self.flow = json.load(open(self.work + '/now/rides.json')), lacquer > 0.03
        free = np.zeros(lacquer.shape, bool)
        for on in self.in_the_open(points, f):
            free |= on
        return self.home(points, f), free

    def do_places(self):
        people_.places(self.folder, self.cast)

    def do_around(self):
        s = self.conf['sun']
        people_.around(self.folder, np.array(s.get('colour', [1.36, 0.98, 0.56])) * s['strength'] / np.pi)

    def do_light(self):
        light_.prepare(self.folder, self.lw, self.lh)

    def do_draft(self, frames):
        """plain light, half size, in seconds: is the staging right?"""
        os.makedirs(self.folder + 'draft', exist_ok=True)
        flat = [[[0.9] * 3] + [[0] * 3] * 9] * len(self.cast['actors'])
        window = sky.Window(self.folder + 'sky.npz')
        for f in map(int, frames.split(',')):
            cam, colour, normal, cover, _, dist = read_raster(self.folder, f, self.w, self.h, 2)
            h, w = dist.shape
            d = rays(cam, w, h)
            x = colour * (0.55 + 0.75 * np.maximum(normal @ self.sun, 0))[..., None] * 1.5
            x = (x * cover[..., None] + window(d) * 2**self.ev * (1 - cover)[..., None]).astype(np.float32)
            solid = np.where(cover > 0.3, dist, 1e4).astype(np.float32)
            crowd = people_.people_of(f, cam, self.folder, self.cast, flat, self.sun)
            for q in sorted(crowd, key=lambda q: -q.far(eye_of(cam))):
                x = q.draw(x, cam, d, solid, 1)
            y = np.clip(x, 0, 1) ** (1 / 2.2)
            cv2.imwrite(f'{self.folder}draft/{f:04d}.jpg', cv2.cvtColor((y * 255).astype(np.uint8), cv2.COLOR_RGB2BGR))

    def do_preview(self, frames):
        """the small film in plain light, with the glow of lava and a plain blue sea: takes each picture as soon as it is there and tidies up"""
        flat = [[[0.9] * 3] + [[0] * 3] * 9] * len(self.cast['actors'])
        window = sky.Window(self.folder + 'sky.npz')
        fps, bright = self.conf['film']['fps'], 2**self.ev
        level = self.conf['set'].get('level', -1.25) if 'deep' in self.conf['set'] else None
        for f in map(int, frames.split(',')):
            name, jpg = f'{self.folder}{f}', f'{self.folder}draft/{f:04d}.jpg'
            whole = lambda: all(os.path.exists(name + e) for e in ('.json', '.n16', '.a8')) and os.path.getsize(name + '.n16') == self.w * self.h * 8
            while not (whole() and time.time() - os.path.getmtime(name + '.json') > 0.5):
                time.sleep(0.15)
            cam, colour, normal, cover, lacquer, dist = read_raster(self.folder, f, self.w, self.h)
            h, w = dist.shape
            d, eye = rays(cam, w, h), eye_of(cam)
            light = np.repeat((0.55 + 0.75 * np.maximum(normal @ self.sun, 0))[..., None] * 1.5, 3, -1).astype(np.float32)
            points = (eye + d * dist[..., None]).astype(np.float32)
            x = colour * light
            if level is not None:
                sea = (np.abs(points[..., 1] - level) < 0.4) & (colour.max(-1) < 0.075) & (normal[..., 1] > 0.8) & (cover > 0.3)
                up = (d * np.array([1, -1, 1])).astype(np.float32)
                graze = 0.12 + 0.5 * (1 - np.clip(-d[..., 1:2], 0, 1)) ** 4
                water = np.array([0.012, 0.085, 0.16]) * (0.8 + 0.9 * (normal[..., :1] + normal[..., 2:])) + window(up) * bright * graze
                x = np.where(sea[..., None], water, x).astype(np.float32)
            if self.conf.get('lava'):
                x = self.glow(x, colour, light, points, lacquer, cover, f / fps, True)
            x = (x * cover[..., None] + window(d) * bright * (1 - cover)[..., None]).astype(np.float32)
            solid = np.where(cover > 0.3, dist, 1e4).astype(np.float32)
            for go in range(2400):  # the drawings are made at the same time
                try:
                    crowd = people_.people_of(f, cam, self.folder, self.cast, flat, self.sun)
                    break
                except (FileNotFoundError, AttributeError, TypeError, cv2.error):
                    if go == 2399:
                        raise
                    time.sleep(0.25)
            for q in sorted(crowd, key=lambda q: -q.far(eye)):
                x = q.draw(x, cam, d, solid, 1)
            y = np.clip(x, 0, 1) ** (1 / 2.2)
            cv2.imwrite(jpg, cv2.cvtColor((y * 255).astype(np.uint8), cv2.COLOR_RGB2BGR), [cv2.IMWRITE_JPEG_QUALITY, 92])
            for e in ('.json', '.n16', '.a8'):
                os.remove(name + e)

    def do_frames(self, which='all', *options):
        """Several of these may run at once, beside the raster pass: each takes a frame that is ready and not yet taken."""
        self.open_world()
        out = os.path.join(self.work, 'frames')
        os.makedirs(out, exist_ok=True)
        todo = list(range(len(self.cams))) if which == 'all' else [int(q) for q in which.split(',')]
        full = self.w * self.h * 8

        def ready(f):
            name = f'{self.folder}{f}'
            if not all(os.path.exists(name + e) for e in ('.json', '.n16', '.a8')):
                return False
            return os.path.getsize(name + '.n16') == full and time.time() - os.path.getmtime(name + '.json') > 1

        while todo:
            for f in list(todo):
                name = os.path.join(out, f'{f:04d}')
                if os.path.exists(name + '.png'):
                    todo.remove(f)
                    continue
                if not ready(f):
                    continue
                try:
                    os.close(os.open(name + '.lock', os.O_CREAT | os.O_EXCL))
                except FileExistsError:
                    todo.remove(f)
                    continue
                t = time.time()
                unseen = self.frame(f, name + '.part.png')
                os.replace(name + '.part.png', name + '.png')
                if '--tidy' in options:  # this picture's own raster files, 25 MB
                    for e in ('.a8', '.n16'):
                        os.remove(f'{self.folder}{f}{e}')
                        if os.path.exists(f'{self.folder}{f}m{e}'):
                            os.remove(f'{self.folder}{f}m{e}')
                todo.remove(f)
                print(f'frame {f}: {time.time() - t:.1f} s, without light of its own {100 * unseen:.2f}%', flush=True)
            if todo:
                if '--wait' not in options:
                    raise SystemExit(f'not ready: frames {todo[:10]}')
                time.sleep(2)


if __name__ == '__main__':
    film = Film(sys.argv[1])
    getattr(film, 'do_' + sys.argv[2])(*sys.argv[3:])
