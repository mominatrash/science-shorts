"""Lamps, fire, lanterns: light from a place near by, with the shadows that walls, things and people throw in it.

What a lamp sees round itself comes from the browser as six square pictures of distances (engine/render.js, depths);
the light plates hold a lamp's light only if it always burns ("steady") or belongs to the set ("keys").
"""
import os

import cv2
import numpy as np

N = 512
FORWARD = np.array([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], np.float32)
UP = np.array([[0, 1, 0], [0, 1, 0], [0, 0, 1], [0, 0, 1], [0, 1, 0], [0, 1, 0]], np.float32)
RIGHT = np.cross(FORWARD, UP).astype(np.float32)
RING = [(np.cos(a) * r, np.sin(a) * r) for r, n, o in ((0.45, 4, 0.4), (1.0, 8, 0.0)) for a in np.arange(n) * 2 * np.pi / n + o]


class Lamp:
    """at: its place; power: light at one metre; known: how much of it the plates hold; size: its radius in metres;
    aim, cone: where a spotlight points, and its half angle in degrees; people: do they throw shadows in it"""

    def __init__(self, at, power, known=0, file=None, size=0.04, aim=None, cone=None, people=True):
        self.at, self.size, self.people = np.array(at, np.float32), size, people
        self.power = np.array(power, np.float32)
        self.known = np.zeros(3, np.float32) + np.array(known, np.float32)
        self.seen = None
        if file and os.path.exists(file):
            self.seen = np.fromfile(file, np.float16).reshape(6, N, N).astype(np.float32)
            self.seen[self.seen <= 0] = 1e3
        self.aim = None
        if aim is not None:
            v = np.array(aim, np.float32) - self.at
            self.aim, self.cone = v / np.linalg.norm(v), (np.cos(np.radians(cone)), np.cos(np.radians(cone * 0.2)))

    def reaches(self, points):
        """0..1 for every point: is it in the lamp's cone, and does nothing of the scene stand between"""
        v = points.reshape(-1, 3).astype(np.float32) - self.at
        far = np.sqrt((v * v).sum(1)) + 1e-6
        out = np.ones(len(v), np.float32)
        if self.aim is not None:
            q = np.clip((v @ self.aim / far - self.cone[0]) / (self.cone[1] - self.cone[0]), 0, 1)
            out = q * q * (3 - 2 * q)
        if self.seen is not None:
            axis = np.abs(v).argmax(1)
            side = axis * 2 + (v[np.arange(len(v)), axis] < 0)
            open_ = np.zeros(len(v), np.float32)
            for e in range(6):
                m = np.flatnonzero((side == e) & (out > 0))
                if not len(m):
                    continue
                z = v[m] @ FORWARD[e]
                x = ((v[m] @ RIGHT[e]) / z + 1) / 2 * N - 0.5
                y = ((v[m] @ UP[e]) / z + 1) / 2 * N - 0.5
                k = np.clip(self.size * N * 0.5 / far[m], 1.0, 14)  # a large source makes soft shadows
                need = far[m] * 0.985 - 0.012 - k * far[m] / N * 1.2
                total = np.zeros(len(m), np.float32)
                for a, b in RING:
                    u, w = np.clip(np.rint(x + a * k), 0, N - 1).astype(np.int32), np.clip(np.rint(y + b * k), 0, N - 1).astype(np.int32)
                    total += self.seen[e][w, u] > need
                open_[m] = total / len(RING)
            out = out * open_
        return out.reshape(points.shape[:-1])


def lamps_of(frame, folder, conf, cast):
    """all lamps as they are in this frame"""
    out = []
    unit = 5 / np.pi  # scene.js sets its lamps five times as strong as acting.ts says; light is per surface colour
    rows = cast.get('glows')
    if rows:
        for i, q in enumerate(rows[frame]):
            known = np.array(rows[0][i][3:]) * unit if conf['light'].get('steady') else 0
            if max(q[3:]) > 0 or np.max(known) > 0:
                out.append(Lamp(q[:3], np.array(q[3:]) * unit, known, f'{folder}{frame}.g{i}'))
    for i, (at, aim, radius, angle, colour, *people) in enumerate(conf['set'].get('keys') or []):
        power = np.array(colour) / np.pi
        out.append(Lamp(at, power, power, f'{folder}key{i}', radius, aim, angle, not people or people[0]))
    return out


def shine(light, points, n, solid, lamps, crowd):
    """puts the lamps' light on a picture's points and takes away what people keep from them"""
    for q in lamps:
        near = None
        shade = np.ones(solid.shape, np.float32)
        for p in crowd if q.people else []:
            shade = shade * (1 - p.shade_of(points, q.at, q.size))
        fixed = np.abs(q.power - q.known).max() < 1e-5
        need = solid & (shade < 0.995) if fixed else solid
        if not need.any():
            continue
        at, normal = points[need], n[need]
        v = q.at - at
        far = np.maximum((v * v).sum(-1), 0.02)
        k = np.maximum((v * normal).sum(-1), 0) / (far * np.sqrt(far)) * q.reaches(at + 0.012 * normal)
        near = light[need]
        change = k[:, None] * (shade[need][:, None] * q.power - q.known)
        light[need] = np.maximum(near + change, 0.12 * near)
    return light


def on_figure(lit, spots, normal, lamps):
    """a drawn figure in the light of the lamps: each point by its own distance and side; a face wraps the light a little"""
    for q in lamps:
        if q.power.max() <= 0:
            continue
        away = q.at - spots
        far = (away * away).sum(-1) + 0.05
        k = np.maximum((away * normal).sum(-1) / np.sqrt(far) * 0.85 + 0.15, 0) / far
        lit += (k * cv2.GaussianBlur(q.reaches(spots).astype(np.float32), (0, 0), 1.2))[..., None] * q.power
    return lit
