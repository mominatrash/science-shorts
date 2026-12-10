# Nicely modelled props for ep30 (toon style): an organic carrot with growth rings, a slight bend, a crown, curling
# leafy stems and a few root hairs. Local axes: +Z = up (leaves), tip at z=0.
import math
import numpy as np
import bpy, bmesh
import mz
from mz import toon, obj, sphere, cyl, empty, Vector, Matrix


def carrot_bm(L=1.0, R=0.13, seg=40, rings=60, bend=0.05, seed=1, half=0):
    rng = np.random.default_rng(seed)
    bm = bmesh.new(); prev = None; ring_list = []
    groove = rng.uniform(0.55, 1.0, 12)
    for i in range(rings + 1):
        u = i / rings; z = L * u
        r = R * (u ** 0.7) * (1 - 0.18 * (1 - u) ** 3)                    # long taper to the tip
        if u > 0.93: r *= math.sqrt(max(0.0, 1 - ((u - 0.93) / 0.075) ** 2)) * 0.85 + 0.15   # rounded shoulder
        k = int(u * 11.999)
        r *= 1 - 0.045 * groove[k] * math.exp(-((u * 12 - round(u * 12)) ** 2) * 60)      # growth rings
        cx = bend * L * math.sin(math.pi * u)
        ring = [bm.verts.new((cx + r * math.cos(2 * math.pi * j / seg), r * math.sin(2 * math.pi * j / seg) * 0.96, z)) for j in range(seg)]
        if prev:
            for j in range(seg): bm.faces.new((prev[j], prev[(j + 1) % seg], ring[(j + 1) % seg], ring[j]))
        else:
            tip = bm.verts.new((0, 0, -0.01 * L))
            for j in range(seg): bm.faces.new((tip, ring[(j + 1) % seg], ring[j]))
        prev = ring; ring_list.append(ring)
    top = bm.verts.new((bend * L * math.sin(math.pi), 0, L * 1.005))
    for j in range(seg): bm.faces.new((prev[j], prev[(j + 1) % seg], top))
    if half: mz.bisect_keep(bm, (0, 0, 0), (half, 0, 0))
    return bm


def carrot(name, parent=None, loc=(0, 0, 0), L=1.0, R=0.13, fog=None, seed=1, leaves=True, half=0, outline=0.012):
    """Returns the root empty. half=+1/-1 gives one half (cut lengthwise) with the paler core showing."""
    rng = np.random.default_rng(seed)
    T = lambda n, c: toon(n, c, fog=fog)
    root = empty(name, parent, loc)
    obj(name + "_body", carrot_bm(L, R, seed=seed, half=half), T("carrot_skin", "#f07a2e"), root, outline=outline * L)
    if half:  # the cut face: cream core + orange cortex
        core = carrot_bm(L * 0.96, R * 0.55, seed=seed, half=half); obj(name + "_core", core, T("carrot_core", "#ffc070"), root, loc=(-half * 0.002, 0, L * 0.02))
    for k in range(int(10 * L / max(L, 0.4))):   # root hairs
        u = rng.uniform(0.15, 0.8); a = rng.uniform(0, 2 * math.pi); r = R * u ** 0.7
        p = Vector((0.05 * L * math.sin(math.pi * u) + 0.95 * r * math.cos(a), 0.95 * r * math.sin(a), L * u)); d = Vector((math.cos(a), math.sin(a), -0.4)).normalized()
        if half and (p.x * half) < 0: continue
        mz.capsule(p, p + d * 0.05 * L, 0.003 * L, f"{name}_hair{k}", T("carrot_hair", "#d8692a"), root)
    if not leaves: return root
    obj(name + "_crown", sphere((R * 0.45, R * 0.45, R * 0.25), 16, 8), T("carrot_crown", "#8a7a3a"), root, loc=(0, 0, L), outline=outline * L * 0.5)
    for s_ in range(7):   # curling stems with leaflets
        a = 2 * math.pi * s_ / 7 + rng.uniform(-0.2, 0.2); tilt = rng.uniform(0.25, 0.6); h = L * rng.uniform(0.55, 0.85)
        pts = []
        for k in range(5):
            u = k / 4; rr = h * u
            pts.append(Vector((math.cos(a) * math.sin(tilt) * rr * (1 + 0.6 * u), math.sin(a) * math.sin(tilt) * rr * (1 + 0.6 * u), L + math.cos(tilt) * rr - 0.25 * h * u * u)))
        for k in range(4):
            mz.capsule(pts[k], pts[k + 1], 0.012 * L * (1 - 0.15 * k), f"{name}_stem{s_}{k}", T("carrot_stem", "#4f9a3e"), root)
        for k in range(2, 5):
            for q in (-1, 1):
                lf = obj(f"{name}_lf{s_}{k}{q}", sphere((0.05 * L, 0.018 * L, 0.006 * L), 12, 6), T("carrot_leaf" + ("a" if q > 0 else "b"), "#5aa847" if q > 0 else "#3f8a35"), root,
                         loc=pts[k] + Vector((math.cos(a + q * 1.2), math.sin(a + q * 1.2), 0.3)) * 0.035 * L, outline=0.003 * L)
                lf.rotation_euler = (rng.uniform(-0.6, 0.6), rng.uniform(-0.4, 0.4), a + q * 0.9)
    return root
