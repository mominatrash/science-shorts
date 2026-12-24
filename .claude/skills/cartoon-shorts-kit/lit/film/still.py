"""Develops the traced still: python still.py <work folder>  ->  still/still.png"""
import json
import os
import sys

import cv2
import numpy as np
from scipy import ndimage as nd

import air
import sky
from grade import grade
from optics import camera, denoise, eye_of, rays, read_light, remap, sun_direction, to_linear


def develop(work):
    folder = os.path.join(work, 'still') + os.sep
    c = json.load(open(os.path.join(work, 'scene.json')))
    w, h, ev = c['still']['w'], c['still']['h'], c['exposure']
    light, colour, normal = read_light(folder, w, h)
    x = denoise(light, np.clip(colour[..., :3], 0, 1).copy(), normal[..., :3].copy()) * 2**ev
    cover = np.clip(colour[..., 3], 0, 1)
    people = normal[..., 3] < 0
    dist = np.abs(normal[..., 3])
    dist = np.where(np.isfinite(dist), dist, 6e4) / np.maximum(cover, 0.25)
    # the air between here and there
    z = c['haze']
    k = np.where(cover > 0.05, (1 - np.exp(-np.maximum(dist - z['from'], 0) / z['depth'])) * cover, 0)[..., None]
    x = x * (1 - k) + k * to_linear(np.array(z['colour']))
    # the sky, painted again at the picture's own sharpness instead of the coarse one that gave the light
    cam = camera(folder + 'cam.json')
    d = rays(cam, w, h)
    sky.mood(c)
    around = np.load(os.path.join(work, 'pub/sky.npy')).astype(np.float32)
    rows, cols = around.shape[:2]
    u = ((np.arctan2(d[..., 2], d[..., 0]) / (2 * np.pi) + 0.5) * cols - 0.5) % cols
    v = (0.5 - np.arcsin(np.clip(d[..., 1], -1, 1)) / np.pi) * rows - 0.5
    coarse = remap(around, u.astype(np.float32), v.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    x = x + (1 - cover)[..., None] * (sky.radiance(d, ev, 2) - coarse) * 2**ev
    lit = air.shafts(x, c, folder, eye_of(cam), d, np.where(cover > 0.3, dist, 1e4), sun_direction(c['sun']['azimuth'], c['sun']['elevation']))
    x = np.where(people[..., None], x, lit)
    y = grade(x.astype(np.float32), people.astype(np.float32), warm=c.get('warm', 0))
    grain = nd.gaussian_filter(np.random.default_rng(1).standard_normal((h, w, 1)), (0.5, 0.5, 0))
    y = np.clip(y + grain * 0.0025 * (1 - 0.6 * y), 0, 1)
    cv2.imwrite(folder + 'still.png', cv2.cvtColor((y * 255 + 0.5).astype(np.uint8), cv2.COLOR_RGB2BGR))
    print('still:', folder + 'still.png')


if __name__ == '__main__':
    develop(sys.argv[1])
