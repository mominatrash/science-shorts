"""Motion blur of a moving camera: what the picture passes over while the shutter is open (scene.json, film.shutter).

The people bring the blur of their own movement in their drawings (actors.js); here the camera's is added.
"""
import cv2
import numpy as np

from optics import project

LONGEST = 0.12  # of the picture's width: more than that is a smear and no picture


def lens(cams, f, w, h):
    """the camera at a moment between two frames, as a pair like optics.camera"""
    f = np.clip(f, -0.5, len(cams) - 0.5)
    i = int(np.clip(np.floor(f), 0, max(0, len(cams) - 2)))
    a, b, u = cams[i], cams[min(i + 1, len(cams) - 1)], f - i
    mix = lambda k: np.array(a.get(k, 0), float) * (1 - u) + np.array(b.get(k, 0), float) * u
    eye, back = mix('eye'), mix('eye') - mix('look')
    back /= np.linalg.norm(back)
    right = np.cross([0, 1, 0], back)
    right /= np.linalg.norm(right)
    up, r = np.cross(back, right), np.radians(mix('roll'))
    world = np.eye(4)
    world[:3, 0], world[:3, 1] = right * np.cos(r) + up * np.sin(r), up * np.cos(r) - right * np.sin(r)
    world[:3, 2], world[:3, 3] = back, eye
    tall = 1 / np.tan(np.radians(mix('fov') / 2))
    near, far = 0.05, 1000
    out = np.array([[tall * h / w, 0, 0, 0], [0, tall, 0, 0], [0, 0, (far + near) / (near - far), 2 * far * near / (near - far)], [0, 0, -1, 0]])
    return np.linalg.inv(out), world


class Shutter:
    """one frame: how far every point of it moves in the picture from the shutter's opening to its closing"""

    def __init__(self, cams, f, shutter, cam, points, dist, moved=None):
        """moved(points, e): where points of travelling things are e frames later"""
        h, w = dist.shape
        self.cams, self.f, self.shutter = cams, f, shutter
        (a, za), (b, zb) = (project(lens(cams, f + e * shutter / 2, w, h), moved(points, e * shutter / 2) if moved else points, w, h) for e in (-1, 1))
        way = np.where(((za > 0.05) & (zb > 0.05))[..., None], b - a, 0).astype(np.float32)
        long = np.linalg.norm(way, axis=-1)
        way *= np.minimum(1, LONGEST * w / np.maximum(long, 1e-3))[..., None]
        self.way, self.long, self.dist = way, np.minimum(long, LONGEST * w), dist.astype(np.float32)
        self.n = int(np.clip(np.ceil(np.percentile(self.long, 99.8) / 1.5), 1, 24))
        self.yy, self.xx = np.mgrid[0:h, 0:w].astype(np.float32)

    def world(self, picture):
        """the mean along each point's way; what stands still in front does not run out over what moves behind it"""
        if self.n < 2:
            return picture
        flat = picture.ndim == 3 and picture.shape[2] == 1
        total, weight = np.zeros(picture.shape, np.float32), np.zeros(self.long.shape, np.float32)
        for j in range(self.n):
            e = (j + 0.5) / self.n - 0.5
            u, v = self.xx + self.way[..., 0] * e, self.yy + self.way[..., 1] * e
            look = lambda q, how: cv2.remap(q, u, v, how, borderMode=cv2.BORDER_REPLICATE)
            fits = (look(self.dist, cv2.INTER_NEAREST) > 0.93 * self.dist) | (look(self.long, cv2.INTER_NEAREST) > 0.8 * self.long)
            k = np.maximum(fits.astype(np.float32), 1e-4)
            q = look(picture.astype(np.float32), cv2.INTER_LINEAR)
            total += (q[..., None] if flat else q) * k[..., None]
            weight += k
        return total / weight[..., None]

    def card(self, corners, now, w, h):
        """where the corners of a person's card are while the shutter is open"""
        at = lambda e: project(lens(self.cams, self.f + e * self.shutter, w, h), corners, w, h)[0]
        n = int(np.clip(np.ceil(np.abs(at(0.5) - at(-0.5)).max() / 3), 1, 16))
        return [now] if n < 2 else [at((j + 0.5) / n - 0.5) for j in range(n)]
