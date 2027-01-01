"""The light of the scene, path traced from a few places and carried into every frame.

A handful of "plates" are path traced. Divided by the surface's own colour, a plate is pure light, and light on matt
surfaces does not depend on where the camera stands: each frame looks it up at the same point in space.
"""
import json
import os

import cv2
import numpy as np

import sky
from optics import camera, denoise, eye_of, project, rays, read_light, read_raster, remap


def half_height(q):
    return np.tan(np.radians(q['fov'] / 2))


def choose(folder, cams, w, h, probes, most=13, part=1, away=None, also=(), home=None):
    """As few plates as will do: every point of every frame must be seen, sharply enough, by at least one of them.
    home(points, frame, lacquer): where the points of things that travel lie while the light is made"""
    step, n = 16 // part, len(cams)
    beside = lambda name: os.path.join(os.path.dirname(folder.rstrip(os.sep)), name) + os.sep
    source = beside('low') if part > 1 else folder
    frames = list(range(0, n, 3))
    seen_from = {}
    for f in frames:
        cam, _, _, cover, _, dist = read_raster(source, f, w, h, step)
        seen_from[f] = cam, dist, rays(cam, dist.shape[1], dist.shape[0]), cover > 0.5
    asked = {f: (z, eye_of(c) + d * z[..., None], solid) for f, (c, z, d, solid) in seen_from.items()}
    if home and part > 1 and os.path.isdir(beside('now')):  # what the film shows, as the plates will know it
        for f in frames:
            cam, _, _, cover, lacquer, dist = read_raster(beside('now'), f, w, h, step)
            points = (eye_of(cam) + rays(cam, dist.shape[1], dist.shape[0]) * dist[..., None]).astype(np.float32)
            points, free = home(points, f, lacquer)
            asked[f] = dist, points, (cover > 0.5) & ~free

    def sees(g, f):
        """which points of frame f does a plate at frame g show"""
        cg, zg, _, _ = seen_from[g]
        z, points, solid = asked[f]
        rows, cols = z.shape
        u, depth = project(cg, points, cols, rows)
        far = np.linalg.norm(points - eye_of(cg), axis=-1)
        there = remap(zg, u[..., 0].astype(np.float32), u[..., 1].astype(np.float32), cv2.INTER_NEAREST, borderValue=0)
        coarser = far * half_height(cams[g]) / np.maximum(z * half_height(cams[f]), 1e-3)
        return (np.abs(there - far) < 0.06 * far + 0.03) & (depth > 0) & (coarser < 1.45) & solid

    table = {g: [sees(g, f) for f in frames] for g in frames}
    solid = [asked[f][2] for f in frames]
    seen = [np.zeros_like(s) for s in solid]
    picked = []
    while len(picked) < most:
        gain = lambda g: sum((m & ~s).sum() for m, s in zip(table[g], seen))
        best = max(frames, key=gain)
        if gain(best) < 0.003 * sum(s.sum() for s in solid):
            break
        picked.append(best)
        seen = [s | m for m, s in zip(table[best], seen)]
    share = lambda: [s.sum() / max(1, a.sum()) for s, a in zip(seen, solid)]

    def patch(k):
        """the largest unseen patch of one view, in cells: thin edges behind things do not show, a whole patch does"""
        gap = cv2.morphologyEx((solid[k] & ~seen[k]).astype(np.uint8), cv2.MORPH_OPEN, np.ones((2, 2), np.uint8), borderType=cv2.BORDER_REPLICATE)
        return max(cv2.connectedComponentsWithStats(gap)[2][1:, 4], default=0)

    done = set()
    for _ in range(90):  # no view may be left with a part that no plate saw: a plate goes where the gap is
        worst = [0 if k in done else max((1 - q) / 0.015, patch(k) / 10) for k, q in enumerate(share())]
        i = int(np.argmax(worst))
        if worst[i] <= 1:
            break
        done.add(i)
        new = lambda g: (table[g][i] & ~seen[i]).sum()
        g = max(frames, key=lambda g: (new(g), g == frames[i]))
        if g not in picked and new(g) > 0.3 * (solid[i] & ~seen[i]).sum():  # not for a few cells of a gap that stays
            picked.append(g)
            seen = [s | m for m, s in zip(table[g], seen)]
    c = share()
    dark = [f for f, q in zip(frames, c) if q < 0.94]
    if dark:
        print(f'  ! more than 6 % of the pictures {dark[:12]} is seen by no plate, its light will be guessed: what travels there needs its own light.home, or its name under "open"')
    print(f'light plates at frames {sorted(picked)}; seen: mean {np.mean(c):.3f}, worst {min(c):.3f} at frame {frames[int(np.argmin(c))]}')
    # what travels leaves at frame `away`: the plates made later see the place without it. `also`: frames whose view is needed with it too
    gone = lambda g: {'gone': True} if away is not None and g >= away else {}
    json.dump([{**cams[g], 'f': g, **gone(g)} for g in sorted(picked)] + [{**cams[g], 'f': g} for g in also] + probes, open(folder + 'plates.json', 'w'))


def prepare(folder, w, h, only=None):
    """denoises the plates and takes the surface colour out of them"""
    for i, q in enumerate(json.load(open(folder + 'plates.json'))):
        name = f'{folder}L{i}'
        if (only is not None and i not in only) or os.path.exists(name + '.npz') or not os.path.exists(name + '.ok'):
            continue
        light, colour, normal = read_light(folder, w, h, f'L{i}')
        albedo = np.clip(colour[..., :3], 0, 1).copy()
        clean = denoise(light, albedo, normal[..., :3].copy())
        cover = np.clip(colour[..., 3], 0, 1)
        dist = np.abs(normal[..., 3])
        dist = np.where(np.isfinite(dist), dist, 6e4) / np.maximum(cover, 0.3)
        np.savez(
            name + '.npz',
            light=np.minimum(clean / (albedo + 0.05), 6e4).astype(np.float16),
            picture=np.minimum(clean, 6e4).astype(np.float16) if q.get('probe') else 0,
            distance=np.where(cover > 0.3, dist, 0).astype(np.float32),
            cover=(cover * 255).astype(np.uint8),
        )
        print('light plate', i, 'ready', flush=True)


def relit(light, hole, seen, normal):
    """light that was only spread into a gap is flat: there it gets the grain of a seen place of the same shape beside the gap"""
    core = cv2.erode(hole.astype(np.uint8), np.ones((9, 9), np.uint8))
    out = light
    for x, y, w, h, count in cv2.connectedComponentsWithStats(cv2.dilate(core, np.ones((13, 13), np.uint8)))[2][1:]:
        if count < 400:
            continue
        m = max(60, w, h) + 40
        top, left = max(0, y - m), max(0, x - m)
        area = np.s_[top : y + h + m, left : x + w + m]
        q, n, known = np.maximum(light[area], 1e-4), normal[area].astype(np.float32), seen[area]
        gap = np.zeros_like(known)
        gap[y - top : y - top + h, x - left : x - left + w] = hole[y : y + h, x : x + w]
        k = known.astype(np.float32)
        rough = np.linalg.norm(n - cv2.blur(n, (31, 31)), axis=-1)
        if k.sum() < 2000 or np.median(rough[gap]) < 0.03:  # smooth boards and walls look right as they are
            continue
        level = lambda a, k: cv2.GaussianBlur(a * k[..., None], (0, 0), 30) / np.maximum(cv2.GaussianBlur(k, (0, 0), 30), 1e-3)[..., None]
        even = level(np.log(q), k)
        ys, xs = np.nonzero(gap)
        best, use = 0, None
        for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (1, -1), (-1, 1), (1, 1)):
            v, u = ys + dy * (h + 6), xs + dx * (w + 6)
            ok = (v >= 0) & (u >= 0) & (v < k.shape[0]) & (u < k.shape[1])
            v, u = np.where(ok, v, 0), np.where(ok, u, 0)
            ok &= known[v, u] & ((n[v, u] * n[ys, xs]).sum(-1) > 0.8)
            if ok.mean() > best:
                best, use = ok.mean(), (v, u, ok)
        if best < 0.5:
            continue
        v, u, ok = use
        grain, there = np.zeros_like(q), np.zeros_like(k)
        grain[ys, xs], there[ys, xs] = np.clip(np.log(q[v, u]) - even[v, u], -1.2, 1.2) * ok[:, None], ok
        edge = cv2.blur((gap & (there > 0)).astype(np.float32), (13, 13))  # half at its border, whole from 6 pixels on
        inside = np.clip(2 * edge - 1, 0, 1)[..., None]
        calm = cv2.GaussianBlur(np.log(q), (0, 0), 12)
        new = np.exp(calm + grain)
        out = out.copy() if out is light else out
        out[area] = np.where(gap[..., None], out[area] * (1 - inside) + new * inside, out[area])
    return out


class World:
    """everything the plates know, asked point by point"""

    def __init__(self, folder):
        self.folder = folder
        self.plates, self.outlines, self.probes = [], [], {}
        self.sky = sky.Window(folder + 'sky.npz')
        self.around = np.load(folder + '../pub/sky.npy').astype(np.float32)
        for i, q in enumerate(json.load(open(folder + 'plates.json'))):
            if not os.path.exists(f'{folder}L{i}.npz'):
                continue
            z, cam = np.load(f'{folder}L{i}.npz'), camera(f'{folder}L{i}.json')
            self.plates.append((cam, z['light'].astype(np.float32), z['distance'], q))
            # beside an outline a plate's pixels hold some of both sides: 1 over the distance is straight on every plane
            near = np.where(z['distance'] > 0, 1 / np.maximum(z['distance'], 1e-3), 0).astype(np.float32)
            bend = np.maximum(np.abs(cv2.filter2D(near, -1, np.float32([[1, -2, 1]]))), np.abs(cv2.filter2D(near, -1, np.float32([[1], [-2], [1]]))))
            self.outlines.append(cv2.dilate((bend > 0.012 * near + 1e-5).astype(np.uint8), np.ones((5, 5), np.uint8)))
            if q.get('probe'):
                entry = cam, z['picture'].astype(np.float32), z['distance'], z['cover'].astype(np.float32) / 255
                self.probes.setdefault(q['probe'], []).append(entry)

    def light(self, cam, fov, points, dist, cover, near=5, normal=None):
        """the light on every point of a frame, from the plates closest to its camera; plus the share nobody saw"""
        h, w = dist.shape
        eye, forward, tan = eye_of(cam), -cam[1][:3, 2], np.tan(np.radians(fov / 2))
        away = []
        for c, _, _, q in self.plates:
            wider = max(0, half_height(q) / tan - 1)
            turned = 1 - float(forward @ -c[1][:3, 2])
            away.append(np.linalg.norm(eye_of(c) - eye) * 0.5 + wider + turned * 1.5 + 0.12 + (3 if q.get('probe') else 0))
        order = np.argsort(away)
        limit = away[order[min(near, len(order) - 1)]] * 1.0001
        solid = cover > 0.3
        pts, zs = points[solid].astype(np.float32), dist[solid]
        total, weight = np.zeros((len(pts), 3), np.float32), np.zeros(len(pts), np.float32)
        # beside the best plate's border the others take over: a second, more even mean of the same plates
        even, level_, whole = np.zeros((len(pts), 3), np.float32), np.zeros(len(pts), np.float32), np.zeros(len(pts), np.float32)
        sure = np.zeros(len(pts), np.float32)  # how far inside a plate's picture a point lies: 0 at the border
        trust = np.zeros(len(pts), np.float32)  # 1: some plate saw it away from every outline

        def add(i, gain, k):
            """plate i answers for the points k that it sees"""
            c, light, zmap, q = self.plates[i]
            rows, cols = zmap.shape
            u, depth = project(c, pts[k], cols, rows)
            x, y = u.astype(np.float32).T
            edge = np.minimum(np.minimum(x, cols - 1 - x), np.minimum(y, rows - 1 - y))
            t = (depth > 0.05) & (edge > 0)
            k, x, y, edge = k[t], x[t], y[t], edge[t]
            if not len(k):
                return
            v = pts[k] - eye_of(c).astype(np.float32)
            far = np.sqrt(np.einsum('ij,ij->i', v, v))
            there = remap(zmap, x[:, None], y[:, None], cv2.INTER_NEAREST)[:, 0]
            t = np.abs(there - far) < 0.014 * far + 0.012
            k, x, y, edge, far, off = k[t], x[t], y[t], edge[t], far[t], (there - far)[t]
            if not len(k):
                return
            coarser = far * half_height(q) / np.maximum(zs[k] * tan, 1e-3)
            inside = np.minimum(edge / (0.15 * cols), 1)
            clean = 1 - 0.9995 * remap(self.outlines[i], x[:, None], y[:, None], cv2.INTER_NEAREST)[:, 0].astype(np.float32)
            fits = np.exp(-((off / (0.004 * far + 0.003)) ** 2)) + 0.01  # the wall of a groove is not the board beside it
            g = np.minimum(1, 1 / np.maximum(coarser, 0.3)) ** 3 * gain * clean * fits
            whole[k] += g
            level_[k] += g ** 0.33 * inside**2
            g = g * inside
            sure[k] = np.maximum(sure[k], inside * clean)
            trust[k] = np.maximum(trust[k], clean)
            source = cv2.blur(light, (2, 2)) if np.median(coarser) < 0.6 else light
            seen = remap(source, x[:, None], y[:, None], cv2.INTER_LINEAR)[:, 0]
            even[k] += seen * ((g / np.maximum(inside, 1e-6)) ** 0.33 * inside**2)[:, None]
            total[k] += seen * g[:, None]
            weight[k] += g

        for i in order[:near]:
            add(i, (1 - away[i] / limit) ** 2 / away[i] ** 2, np.arange(len(pts)))
        # near a border, and where they see nothing, the plates farther away take over step by step
        k = (weight / np.maximum(whole, 1e-15))[:, None]
        first = total / np.maximum(weight, 1e-15)[:, None] * k + even / np.maximum(level_, 1e-15)[:, None] * (1 - k)
        had, known = weight > 0, sure.copy()
        total[:], weight[:], sure[:] = 0, 0, 0
        good = trust > 0.5
        for i in order[near:]:
            missing = np.flatnonzero((known < 0.999) & (weight < 1e-4))
            if len(missing) < 300:
                break
            add(i, 0.02, missing)
        # step by step, too, from the border of those farther plates inwards; and seen from far off, at a low angle, snow and boards
        # look brighter or darker than they are: what a near plate saw well keeps its measure
        k = np.where(weight > np.where(had, 1e-5, 1e-12), np.where(had, 1 - (1 - known) * sure, 0), had).astype(np.float32)
        far = total / np.maximum(weight, 1e-15)[:, None]
        g = far.sum(1) / np.maximum(first.sum(1), 1e-6)
        far = np.where((had & good)[:, None], far * (np.clip(g, 0.75, 1.33) / np.maximum(g, 1e-6))[:, None], far)
        total = first * k[:, None] + far * (1 - k)[:, None]
        weight = np.where(had | (weight > 1e-12), 1, 0).astype(np.float32)
        s, g = np.zeros((h, w, 3), np.float32), np.zeros((h, w), np.float32)
        s[solid], g[solid] = total, weight
        # a point seen only beside outlines (the gap between two boards) may not be brighter than what lies next to it
        doubt, open_ = np.zeros((h, w), bool), solid.copy()
        doubt[solid] = trust < 0.5
        open_ &= ~doubt & (g > 1e-4)
        beside = cv2.GaussianBlur(open_.astype(np.float32), (0, 0), 4)
        most = 1.2 * cv2.GaussianBlur(np.where(open_[..., None], s, 0).astype(np.float32), (0, 0), 4) / np.maximum(beside, 1e-6)[..., None]
        m = doubt & (g > 1e-4) & (beside > 0.03)
        s[m] = np.minimum(s[m], most[m])
        hole = g < 1e-4
        if hole.any():  # what nobody saw takes the light next to it
            for width, part in ((3, 1), (12, 4), (60, 12), (300, 60)):  # the wide ones on a small picture: the same, many times faster
                blur = lambda q: cv2.GaussianBlur(cv2.resize(q, (w // part, h // part), interpolation=cv2.INTER_AREA) if part > 1 else q, (0, 0), width / part)
                back = lambda q: cv2.resize(q, (w, h), interpolation=cv2.INTER_LINEAR) if part > 1 else q
                known = blur((g > 1e-4).astype(np.float32))
                mean = np.where((g > 1e-4)[..., None], s / np.maximum(g, 1e-6)[..., None], 0)
                fill = back(blur(mean) / np.maximum(known, 1e-6)[..., None])
                m = (g < 1e-4) & (back(known) > 0.02)
                s[m], g[m] = fill[m], 1
            if normal is not None:
                s = relit(s / np.maximum(g, 1e-6)[..., None], hole & solid, solid & ~hole, normal)
                g = np.ones_like(g)
        return s / np.maximum(g, 1e-6)[..., None], float((hole & solid).mean())

    def sky_around(self, d):
        """the whole sphere, as mirrors see it"""
        h, w = self.around.shape[:2]
        u = ((np.arctan2(d[..., 2], d[..., 0]) / (2 * np.pi) + 0.5) * w - 0.5) % w
        v = (0.5 - np.arcsin(np.clip(d[..., 1], -1, 1)) / np.pi) * h - 0.5
        return remap(self.around, u.astype(np.float32), v.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)

    def mirror(self, points, direction, which, people=()):
        """What a mirror at `points` shows in `direction`: the surroundings seen from the probes near by,
        moved to where they really stand, with the people of this frame in front."""
        n = len(points)
        dist, colour = np.full(n, 6.0, np.float32), np.zeros((n, 3), np.float32)
        rounds = 7
        for turn in range(rounds):  # walk along the ray until the probe's own distance agrees
            q = points + direction * dist[:, None]
            found, best = np.full(n, -1.0, np.float32), np.zeros(n, np.float32)
            seen, cover = np.zeros((n, 3), np.float32), np.zeros(n, np.float32)
            for cam, picture, zmap, cov in self.probes[which]:
                c, (h, w) = eye_of(cam), zmap.shape
                u, z = project(cam, q, w, h)
                u = np.nan_to_num(u, nan=-1e4, posinf=1e6, neginf=-1e6).astype(np.float32)
                x, y = u[:, 0], u[:, 1]
                inside = (z > 0.02) & (x > 0.5) & (x < w - 1.5) & (y > 0.5) & (y < h - 1.5)
                if not inside.any():
                    continue
                centred = np.clip(np.minimum(np.minimum(x, w - x) / w, np.minimum(y, h - y) / h) * 10, 0.01, 1) * inside
                at = lambda a, how: remap(a, u[:, :1], u[:, 1:], how)[:, 0]
                zz = at(zmap, cv2.INTER_NEAREST)
                v = q - c
                hit = c + v / np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-5) * np.where(zz > 0, zz, 1e3)[:, None]
                along = ((hit - points) * direction).sum(1)
                b = centred > best
                found = np.where(b, np.clip(along, 0.04, 1e3), found)
                if turn == rounds - 1:
                    seen[b], cover[b] = at(picture, cv2.INTER_LINEAR)[b], at(cov, cv2.INTER_LINEAR)[b]
                best = np.maximum(best, centred)
            dist = np.where(found > 0, 0.35 * dist + 0.65 * found, dist)
        above = np.minimum(self.sky_around(direction[None])[0], 12)
        mixed = seen * np.where(cover > 0.02, 1, 0)[:, None] + above * (cover <= 0.02)[:, None]
        colour = np.where((best > 0)[:, None], mixed, above)
        for q in sorted((q for q in people if q.small is not None), key=lambda q: -np.linalg.norm(q.at - points.mean(0))):
            slope = direction @ q.front
            t = ((q.at - points) @ q.front) / np.where(np.abs(slope) < 1e-4, 1e-4, slope)
            u, v = q.pixel(points + direction * t[:, None], q.small.shape[0])
            r = remap(q.small, u[:, None], v[:, None], cv2.INTER_LINEAR, borderValue=0)[:, 0]
            r = r * ((t > 0.02) & (t < dist * 1.05))[:, None]
            colour = colour * (1 - r[:, 3:]) + r[:, :3]
        return colour


def sunlit(points, folder, _kept={}):
    """1 where the sun reaches, 0 in the shade of buildings and things"""
    if folder not in _kept:
        j = json.load(open(folder + 'sun.json'))
        _kept[folder] = np.array(j['m']).reshape(4, 4).T, j['H'], j['N'], np.fromfile(folder + 'sun', np.float32).reshape(j['N'], j['N'])
    m, half, n, depth = _kept[folder]
    q = points @ m[:3, :3].T + m[:3, 3]
    u = (((q[..., 0] / half + 1) / 2) * n - 0.5).astype(np.float32)
    v = (((q[..., 1] / half + 1) / 2) * n - 0.5).astype(np.float32)
    z = remap(np.minimum(depth, 200), u, v, cv2.INTER_NEAREST, borderValue=200)
    return cv2.GaussianBlur((-q[..., 2] < z + 0.045).astype(np.float32), (0, 0), 0.8)


def shade_and_sun(world, box):
    """the light on level ground, in shade and in sun, read off the plates: it says how deep a cast shadow is"""
    dark, lit = [], []
    (x0, x1), (z0, z1) = box
    for cam, light, zmap, _ in world.plates[::3]:
        h, w = zmap.shape
        z = zmap[::6, ::6]
        p = eye_of(cam) + rays(cam, w, h)[::6, ::6] * z[..., None]
        level = (np.abs(p[..., 1]) < 0.035) & (z > 0) & (p[..., 2] < z1) & (p[..., 2] > z0) & (p[..., 0] > x0) & (p[..., 0] < x1)
        s = sunlit(p, world.folder)
        dark.append(light[::6, ::6][level & (s < 0.02)])
        lit.append(light[::6, ::6][level & (s > 0.98)])
    return np.median(np.concatenate(dark), 0), np.median(np.concatenate(lit), 0)
