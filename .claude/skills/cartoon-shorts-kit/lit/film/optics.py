"""Cameras, light and picture files: the small tools every other step stands on.

Conventions: metres, y up; pictures are arrays [row, column] with row 0 on top; light is linear;
a "camera" is a pair (inverse projection, world matrix) as three.js writes them.
"""
import ctypes
import glob
import importlib.util
import json
import os

import cv2
import numpy as np

# the denoiser's package asks for a second library by a name it does not bring: load it beforehand
_home = os.path.dirname(importlib.util.find_spec('oidn').origin)
for _f in glob.glob(_home + '/lib*/*tbb*'):
    ctypes.CDLL(_f, mode=getattr(ctypes, 'RTLD_GLOBAL', 0))
import oidn  # noqa: E402


def to_linear(s):
    """display colour (sRGB, 0..1) -> light"""
    return np.where(s <= 0.04045, s / 12.92, ((s + 0.055) / 1.055) ** 2.4)


def to_display(y):
    """light -> display colour (sRGB, 0..1)"""
    return np.where(y <= 0.0031308, y * 12.92, 1.055 * np.maximum(y, 1e-9) ** (1 / 2.4) - 0.055)


def sun_direction(azimuth, elevation):
    """unit vector towards the sun; azimuth in degrees from +z towards +x"""
    a, e = np.radians(azimuth), np.radians(elevation)
    return np.array([np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)], np.float32)


# ---------------------------------------------------------------- cameras
def camera(path):
    c = json.load(open(path))
    return np.array(c['p']).reshape(4, 4).T, np.array(c['m']).reshape(4, 4).T


def eye_of(cam):
    return cam[1][:3, 3]


def rays(cam, w, h):
    """the direction every pixel looks in"""
    inverse, world = cam
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    one = np.ones_like(xx)
    q = np.stack([(xx + 0.5) / w * 2 - 1, 1 - (yy + 0.5) / h * 2, one, one], -1) @ inverse.T.astype(np.float32)
    d = (q[..., :3] / q[..., 3:]) @ world[:3, :3].T.astype(np.float32)
    return d / np.linalg.norm(d, axis=-1, keepdims=True)


def project(cam, points, w, h):
    """points -> pixel positions (x, y) and depth in front of the camera"""
    inverse, world = cam
    m = (np.linalg.inv(inverse) @ np.linalg.inv(world)).astype(np.float32)
    q = np.asarray(points, np.float32) @ m[:, :3].T + m[:, 3]
    x = (q[..., 0] / q[..., 3] + 1) / 2 * w - 0.5
    y = (1 - q[..., 1] / q[..., 3]) / 2 * h - 0.5
    return np.stack([x, y], -1), q[..., 3]


# ---------------------------------------------------------------- pictures
def remap(image, u, v, how=cv2.INTER_LINEAR, **more):
    """cv2.remap that also takes lists of points longer than OpenCV allows"""
    if min(u.shape) > 1 or u.size < 32000:
        return cv2.remap(image, u, v, how, **more)
    n, width = u.size, 2048
    height = -(-n // width)
    grid = np.zeros((2, height * width), np.float32)
    grid[0, :n], grid[1, :n] = u.ravel(), v.ravel()
    r = cv2.remap(image, grid[0].reshape(height, width), grid[1].reshape(height, width), how, **more)
    tail = r.shape[2:]
    return r.reshape((height * width,) + tail)[:n].reshape(u.shape + tail)


def read_light(folder, w, h, name=''):
    """one path-traced picture: light, colour (alpha = coverage), direction (4th = distance, negative on people)"""
    get = lambda f, t: np.fromfile(folder + f, t).reshape(h, w, 4)[::-1]
    light = get(name + '.hdr' if name else 'hdr', np.float32)[..., :3]
    colour = get((name or 'aux') + '.alb', np.float16).astype(np.float32)
    normal = get((name or 'aux') + '.nrm', np.float16).astype(np.float32)
    return np.clip(np.nan_to_num(light.copy(), posinf=100), 0, 200), colour, normal


def read_raster(folder, frame, w, h, step=1):
    """one frame of the raster pass: camera, colour, direction, coverage, lacquer, distance"""
    cam = camera(f'{folder}{frame}.json')
    a = np.fromfile(f'{folder}{frame}.a8', np.uint8).reshape(h, w, 4)[::-1][::step, ::step].astype(np.float32) / 255
    n = np.fromfile(f'{folder}{frame}.n16', np.float16).reshape(h, w, 4)[::-1][::step, ::step].astype(np.float32)
    cover = np.minimum(1, a[..., 3] * 2)
    lacquer = np.clip(a[..., 3] * 2 - 1, 0, 1)
    distance = np.where(cover > 0.3, n[..., 3] / np.maximum(cover, 0.3), 0)
    return cam, a[..., :3] ** 2, n[..., :3].copy(), cover, lacquer, distance.astype(np.float32)


def denoise(light, colour, normal):
    """Intel Open Image Denoise, guided by colour and direction"""
    light, colour, normal = (np.ascontiguousarray(q, np.float32) for q in (light, colour, normal))
    h, w = light.shape[:2]
    device = oidn.NewDevice()
    oidn.CommitDevice(device)
    f = oidn.NewFilter(device, 'RT')
    out = np.zeros_like(light)
    for name, image in (('color', light), ('albedo', colour), ('normal', normal), ('output', out)):
        oidn.SetSharedFilterImage(f, name, image, oidn.FORMAT_FLOAT3, w, h)
    _library().oidnSetFilter1b(f, b'hdr', True)
    oidn.CommitFilter(f)
    oidn.ExecuteFilter(f)
    raw = oidn.RawFunctions if hasattr(oidn, 'RawFunctions') else oidn.capi.RawFunctions
    raw.oidnReleaseFilter(f)
    raw.oidnReleaseDevice(device)  # it keeps gigabytes otherwise
    return np.maximum(out, 0)


def _library():
    """the package's own library, for the one call its Python side leaves out"""
    lib = ctypes.CDLL(max(glob.glob(_home + '/lib*/*OpenImageDenoise*'), key=os.path.getsize))
    lib.oidnSetFilter1b.argtypes = [ctypes.c_void_p, ctypes.c_char_p, ctypes.c_bool]
    return lib


def harmonics(n):
    """nine smooth functions of a direction: enough to describe soft light"""
    x, y, z = n[..., 0], n[..., 1], n[..., 2]
    return np.stack([np.ones_like(x), x, y, z, x * y, y * z, 3 * y * y - 1, x * z, x * x - z * z], -1)


def unit(n):
    return n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-3)
