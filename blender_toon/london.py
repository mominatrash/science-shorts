# London street kit (from ep30 scene 1): brick terraces with sash windows (taped X), slate roofs, chimneys + pots,
# shops with signs + striped awnings, doors/steps/sandbags, lamps, phone box, pillar box, double-decker, car, trees,
# clock tower. build(..., day=True) gives the same street by daylight (windows unlit, lamps off).
import os, math
import numpy as np
import bpy, bmesh
import mz
from mz import toon, obj, cube, cyl, sphere, empty, emit_mat, mat, label, Vector, Matrix, ss, cr, lin

HERE = os.path.dirname(os.path.abspath(__file__))
CW, CH = 2.6, 3.2
FOG = (40, 420, "#22324d")
Y_FAR = 440.0
FRONT_NODES = []
CELL_IMG = None

# ---------------------------------------------------------------- node helper
class N:
    def __init__(self, m): self.nt = m.node_tree; self.nt.nodes.clear()

    def n(self, t, **kw):
        x = self.nt.nodes.new(t)
        for k, v in kw.items(): setattr(x, k, v)
        return x

    def l(self, a, b): self.nt.links.new(a, b)

    def _in(self, sock, v):
        if hasattr(v, "is_output"): self.l(v, sock)
        else: sock.default_value = v

    def math(self, op, a, b=0.0, clamp=False):
        x = self.n("ShaderNodeMath", operation=op, use_clamp=clamp); self._in(x.inputs[0], a); self._in(x.inputs[1], b); return x.outputs[0]

    def mixf(self, f, a, b):
        x = self.n("ShaderNodeMix", data_type="FLOAT", clamp_factor=True); self._in(x.inputs[0], f); self._in(x.inputs[2], a); self._in(x.inputs[3], b); return x.outputs[0]

    def mixc(self, f, a, b, blend="MIX"):
        x = self.n("ShaderNodeMix", data_type="RGBA", blend_type=blend, clamp_factor=True)
        self._in(x.inputs[0], f); self._in(x.inputs[6], lin(a) if isinstance(a, str) else a); self._in(x.inputs[7], lin(b) if isinstance(b, str) else b)
        return x.outputs[2]

    def maprange(self, v, a, b, c, d):
        x = self.n("ShaderNodeMapRange", clamp=True); self._in(x.inputs[0], v)
        for i, val in zip((1, 2, 3, 4), (a, b, c, d)): self._in(x.inputs[i], val)
        return x.outputs[0]

    def finish(self, col_sock, fog=None, extra=None):
        """toon shading (3 steps) of col_sock + optional emission, then distance fog."""
        d = self.n("ShaderNodeBsdfDiffuse"); d.inputs[0].default_value = (1, 1, 1, 1)
        s2 = self.n("ShaderNodeShaderToRGB"); self.l(d.outputs[0], s2.inputs[0])
        rp = self.n("ShaderNodeValToRGB"); rp.color_ramp.interpolation = "CONSTANT"; el = rp.color_ramp.elements
        el[0].position = 0; el[0].color = (0.55, 0.55, 0.55, 1); el[1].position = 0.5; el[1].color = (1, 1, 1, 1); e = el.new(0.13); e.color = (0.8, 0.8, 0.8, 1)
        self.l(s2.outputs[0], rp.inputs[0])
        a = self.mixc(1.0, col_sock, rp.outputs[0], "MULTIPLY"); b = self.mixc(1.0, col_sock, s2.outputs[0], "MULTIPLY")
        va = self.n("ShaderNodeVectorMath", operation="SCALE"); self.l(a, va.inputs[0]); va.inputs[3].default_value = 0.8
        vb = self.n("ShaderNodeVectorMath", operation="SCALE"); self.l(b, vb.inputs[0]); vb.inputs[3].default_value = 0.22
        ad = self.n("ShaderNodeVectorMath", operation="ADD"); self.l(va.outputs[0], ad.inputs[0]); self.l(vb.outputs[0], ad.inputs[1])
        out_col = ad.outputs[0]
        if extra is not None:
            ad2 = self.n("ShaderNodeVectorMath", operation="ADD"); self.l(out_col, ad2.inputs[0]); self.l(extra, ad2.inputs[1]); out_col = ad2.outputs[0]
        em = self.n("ShaderNodeEmission"); self.l(out_col, em.inputs[0])
        fog = fog or FOG
        cam = self.n("ShaderNodeCameraData"); f = self.maprange(cam.outputs["View Distance"], fog[0], fog[1], 0, 1)
        fe = self.n("ShaderNodeEmission"); fe.inputs[0].default_value = lin(fog[2])
        mx = self.n("ShaderNodeMixShader"); self.l(f, mx.inputs[0]); self.l(em.outputs[0], mx.inputs[1]); self.l(fe.outputs[0], mx.inputs[2])
        o = self.n("ShaderNodeOutputMaterial"); self.l(mx.outputs[0], o.inputs[0])




def facade_mat(name, wall):
    """Brick wall + sash windows (taped X) tiled by world position; random lit windows; blackout front by world Y."""
    m = bpy.data.materials.new(name); m.use_nodes = True; k = N(m)
    geo = k.n("ShaderNodeNewGeometry"); P = k.n("ShaderNodeSeparateXYZ"); k.l(geo.outputs["Position"], P.inputs[0])
    Nn = k.n("ShaderNodeSeparateXYZ"); k.l(geo.outputs["Normal"], Nn.inputs[0])
    isx = k.math("GREATER_THAN", k.math("ABSOLUTE", Nn.outputs[0]), 0.5)
    ucoord = k.mixf(isx, P.outputs[0], P.outputs[1]); other = k.mixf(isx, P.outputs[1], P.outputs[0])
    u = k.math("DIVIDE", ucoord, CW); v = k.math("DIVIDE", k.math("SUBTRACT", P.outputs[2], 0.15), CH)
    cu, cv_ = k.math("FLOOR", u), k.math("FLOOR", v)
    cb = k.n("ShaderNodeCombineXYZ"); k.l(k.math("FRACT", u), cb.inputs[0]); k.l(k.math("FRACT", v), cb.inputs[1])
    global CELL_IMG
    if CELL_IMG is None:
        CELL_IMG = bpy.data.images.load(os.path.join(HERE, "tex", "facade_cell.png")); CELL_IMG.colorspace_settings.name = "Non-Color"
    img = k.n("ShaderNodeTexImage", image=CELL_IMG, interpolation="Linear"); k.l(cb.outputs[0], img.inputs[0])
    sc_ = k.n("ShaderNodeSeparateColor"); k.l(img.outputs["Color"], sc_.inputs[0])
    A = img.outputs["Alpha"]
    glass = k.math("GREATER_THAN", A, 0.3); tape = k.math("MULTIPLY", glass, k.math("LESS_THAN", A, 0.8))
    rid = k.n("ShaderNodeCombineXYZ"); k.l(cu, rid.inputs[0]); k.l(cv_, rid.inputs[1]); k.l(k.math("FLOOR", k.math("DIVIDE", other, 3.0)), rid.inputs[2])
    wn = k.n("ShaderNodeTexWhiteNoise", noise_dimensions="3D"); k.l(rid.outputs[0], wn.inputs["Vector"])
    lit = k.math("GREATER_THAN", wn.outputs["Value"], 0.42)
    front = k.n("ShaderNodeValue"); front.outputs[0].default_value = Y_FAR + 60; FRONT_NODES.append(front)
    on = k.maprange(P.outputs[1], k.math("SUBTRACT", front.outputs[0], 10.0), front.outputs[0], 1.0, 0.0)
    litf = k.math("MULTIPLY", k.math("MULTIPLY", lit, on), k.math("GREATER_THAN", v, 0.0))
    brick = k.n("ShaderNodeCombineColor"); [k.l(sc_.outputs[0], brick.inputs[i]) for i in range(3)]
    c = k.mixc(1.0, wall, brick.outputs[0], "MULTIPLY")
    c = k.mixc(sc_.outputs[1], c, "#e6dfcf"); c = k.mixc(sc_.outputs[2], c, "#cbc2ae")
    c = k.mixc(glass, c, "#192131"); c = k.mixc(tape, c, "#b9ad8e")
    warm = k.mixc(wn.outputs["Value"], "#ffb35c", "#ffd08a")
    es = k.math("MULTIPLY", k.math("MULTIPLY", litf, glass), k.math("SUBTRACT", 1.0, k.math("MULTIPLY", tape, 0.85)))
    ev = k.n("ShaderNodeVectorMath", operation="SCALE"); k.l(warm, ev.inputs[0]); k.l(k.math("MULTIPLY", es, 3.2), ev.inputs[3])
    k.finish(c, extra=ev.outputs[0])
    return m


def roof_mat(name, col="#2c3240"):
    m = bpy.data.materials.new(name); m.use_nodes = True; k = N(m)
    geo = k.n("ShaderNodeNewGeometry"); P = k.n("ShaderNodeSeparateXYZ"); k.l(geo.outputs["Position"], P.inputs[0])
    br = k.n("ShaderNodeTexBrick"); br.inputs["Scale"].default_value = 1.0; br.inputs["Mortar Size"].default_value = 0.02
    br.inputs["Brick Width"].default_value = 0.6; br.inputs["Row Height"].default_value = 0.3
    br.inputs["Color1"].default_value = lin(col); br.inputs["Color2"].default_value = lin("#353c4b"); br.inputs["Mortar"].default_value = lin("#1b1f28")
    cb = k.n("ShaderNodeCombineXYZ"); k.l(P.outputs[1], cb.inputs[0]); k.l(k.math("ADD", P.outputs[2], P.outputs[0]), cb.inputs[1]); k.l(cb.outputs[0], br.inputs["Vector"])
    k.finish(br.outputs["Color"])
    return m


def glow_mat(name, col, k_=1.0, p=3.0):
    """Soft additive glow ball (lamp halos, moon halo): bright in the middle, fading to nothing at the edge."""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    m.surface_render_method = "BLENDED"; m.use_backface_culling = True
    lw = nt.nodes.new("ShaderNodeLayerWeight"); lw.inputs[0].default_value = 0.5
    inv = nt.nodes.new("ShaderNodeMath"); inv.operation = "SUBTRACT"; inv.inputs[0].default_value = 1; nt.links.new(lw.outputs["Facing"], inv.inputs[1])
    pw = nt.nodes.new("ShaderNodeMath"); pw.operation = "POWER"; pw.inputs[1].default_value = p; nt.links.new(inv.outputs[0], pw.inputs[0])
    mu = nt.nodes.new("ShaderNodeMath"); mu.operation = "MULTIPLY"; mu.inputs[1].default_value = k_; nt.links.new(pw.outputs[0], mu.inputs[0])
    e = nt.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = lin(col); nt.links.new(mu.outputs[0], e.inputs[1])
    tr = nt.nodes.new("ShaderNodeBsdfTransparent"); ad = nt.nodes.new("ShaderNodeAddShader")
    nt.links.new(tr.outputs[0], ad.inputs[0]); nt.links.new(e.outputs[0], ad.inputs[1])
    o = nt.nodes.new("ShaderNodeOutputMaterial"); nt.links.new(ad.outputs[0], o.inputs[0])
    return m


def soft_cloud_mat(name, col, k=1.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); m.surface_render_method = "BLENDED"
    lw = nt.nodes.new("ShaderNodeLayerWeight"); lw.inputs[0].default_value = 0.5
    inv = nt.nodes.new("ShaderNodeMath"); inv.operation = "SUBTRACT"; inv.inputs[0].default_value = 1; nt.links.new(lw.outputs["Facing"], inv.inputs[1])
    pw = nt.nodes.new("ShaderNodeMath"); pw.operation = "POWER"; pw.inputs[1].default_value = 1.8; nt.links.new(inv.outputs[0], pw.inputs[0])
    mu = nt.nodes.new("ShaderNodeMath"); mu.operation = "MULTIPLY"; mu.inputs[1].default_value = k; nt.links.new(pw.outputs[0], mu.inputs[0])
    d = nt.nodes.new("ShaderNodeBsdfDiffuse"); d.inputs[0].default_value = lin(col)
    tr = nt.nodes.new("ShaderNodeBsdfTransparent"); mx = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(mu.outputs[0], mx.inputs[0]); nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(d.outputs[0], mx.inputs[2])
    o = nt.nodes.new("ShaderNodeOutputMaterial"); nt.links.new(mx.outputs[0], o.inputs[0])
    return m


def build(rng, fog=None, day=False, shop_name="MIZWALA & SONS", sign_y=150.0):
    """Builds the street. Returns handles for animation (lamps, shop glow, bus, clock, front nodes...)."""
    global FOG
    if fog: FOG = fog
    FRONT_NODES.clear()
    # ---------------------------------------------------------------- materials palette
    WALLS = ["#8c5a44", "#a88a62", "#7a5c4c", "#9a6b52", "#b39c78", "#6f5446"]
    F_MATS = {c: facade_mat("facade" + c, c) for c in WALLS}
    STUCCO = facade_mat("stucco", "#d8ccb4")
    R_MAT = roof_mat("slate")
    T = lambda n, c: toon(n, c, fog=FOG)
    M_STONE = T("stone", "#9d978a"); M_PAVE = T("pave", "#4a4f57"); M_ROAD = T("road", "#262b33"); M_KERB = T("kerb", "#7c7a74")
    M_POT = T("pot", "#a45a3c"); M_DOORS = [T("door_g", "#2f5a45"), T("door_r", "#7a2e2e"), T("door_b", "#26406b"), T("door_k", "#1d1f24")]
    M_FASCIA = [T("fas_g", "#264a3a"), T("fas_m", "#5a2430"), T("fas_n", "#1f2f52")]
    M_LAMP_POST = T("lamppost", "#1f2a24"); M_RED = T("red", "#c8302f"); M_SAND = T("sand", "#bfa679")
    M_BUS_CREAM = T("bus_cream", "#e7dcc0"); M_TYRE = T("tyre", "#141414"); M_BLACK = T("carblack", "#1a1c20"); M_CHROME = T("chrome", "#c9ccd1")
    M_LEAF = T("leaf", "#2f4a33"); M_TRUNK = T("trunk", "#4a3a2c"); M_BALLOON = T("balloon", "#aab3bf")


    def awning_mat(name, a="#ff8a3d", b="#efe4cf"):
        m = bpy.data.materials.new(name); m.use_nodes = True; k = N(m)
        tc = k.n("ShaderNodeTexCoord"); P = k.n("ShaderNodeSeparateXYZ"); k.l(tc.outputs["Object"], P.inputs[0])
        st = k.math("GREATER_THAN", k.math("FRACT", k.math("MULTIPLY", P.outputs[0], 1.4)), 0.5)
        k.finish(k.mixc(st, a, b))
        return m


    AWN = [awning_mat("awn_o", "#ff8a3d"), awning_mat("awn_g", "#3f7a55"), awning_mat("awn_r", "#b8433f"), awning_mat("awn_b", "#3d5f8f")]

    # ---------------------------------------------------------------- street + pavements
    ROAD_W, PAVE_W, DEPTH = 9.0, 3.2, 9.0
    XF = ROAD_W / 2 + PAVE_W                   # house front line
    obj("ground", cube((1200, 1200, 1)), T("ground", "#141c2b"), None, loc=(0, 150, -0.5), smooth=False)
    obj("road", cube((ROAD_W, 620, 0.1)), M_ROAD, None, loc=(0, 175, 0.0), smooth=False)
    dash = bmesh.new()
    for y in np.arange(-120, 470, 7): bmesh.ops.create_cube(dash, size=1, matrix=Matrix.Translation((0, y, 0.06)) @ Matrix.Diagonal((0.18, 2.6, 0.02, 1)))
    obj("roadlines", dash, T("roadline", "#cfc8b4"), None, smooth=False)
    for s in (-1, 1):
        obj(f"pave{s}", cube((PAVE_W, 620, 0.3)), M_PAVE, None, loc=(s * (ROAD_W / 2 + PAVE_W / 2), 175, 0.15), smooth=False)
        obj(f"kerb{s}", cube((0.3, 620, 0.32)), M_KERB, None, loc=(s * (ROAD_W / 2 + 0.15), 175, 0.16), smooth=False)

    CROSS = [(55, 70), (205, 220), (330, 344)]   # cross streets (y ranges)
    in_cross = lambda y: any(a - 1 <= y <= b + 1 for a, b in CROSS)

    # ---------------------------------------------------------------- terraces
    walls = {c: bmesh.new() for c in WALLS}; stucco_bm = bmesh.new(); roof_bm = bmesh.new(); pots_bm = bmesh.new(); stone_bm = bmesh.new()
    door_bms = [bmesh.new() for _ in M_DOORS]; sand_bm = bmesh.new()
    SHOPS = []; LAMPS = []


    def box(bm, c, s): bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Translation(c) @ Matrix.Diagonal((s[0], s[1], s[2], 1)))


    def gable(bm, x0, x1, y0, y1, z, h):  # ridge along Y
        xm = (x0 + x1) / 2
        v = [bm.verts.new(p) for p in ((x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z), (xm, y0, z + h), (xm, y1, z + h))]
        for f in ((v[0], v[4], v[5], v[3]), (v[1], v[2], v[5], v[4]), (v[0], v[1], v[4]), (v[3], v[5], v[2]), (v[0], v[3], v[2], v[1])): bm.faces.new(f)


    def terrace(side, xf, y0, y1, depth, main=False):
        y = y0
        while y < y1 - 4:
            cells = int(rng.choice([2, 2, 3])); w = cells * CW
            if y + w > y1: break
            floors = int(rng.choice([3, 3, 4, 2] if main else [2, 3, 3, 4])); h = floors * CH + 0.15
            x_in = xf + side * depth / 2
            col = WALLS[int(rng.integers(len(WALLS)))]; bm = stucco_bm if rng.random() < 0.15 else walls[col]
            box(bm, (x_in, y + w / 2, h / 2), (depth, w, h))
            if rng.random() < 0.8: gable(roof_bm, x_in - depth / 2 - 0.3, x_in + depth / 2 + 0.3, y - 0.05, y + w + 0.05, h, 2.6)
            else: box(stone_bm, (x_in, y + w / 2, h + 0.4), (depth + 0.2, w + 0.02, 0.8))
            if rng.random() < 0.85:  # chimney stack on the party wall + pots
                cz = h + 2.0; box(walls[col], (x_in, y, cz), (1.1, 1.8, 2.6)); box(stone_bm, (x_in, y, cz + 1.35), (1.3, 2.0, 0.18))
                for k in range(int(rng.integers(2, 5))):
                    bmesh.ops.create_cone(pots_bm, cap_ends=True, segments=10, radius1=0.17, radius2=0.13, depth=0.7,
                                          matrix=Matrix.Translation((x_in, y - 0.6 + k * 0.4, cz + 1.8)))
            if main:  # ground floor: shop or front door with step (+ sandbags)
                fx = xf - side * 0.02
                if rng.random() < 0.38 and not in_cross(y + w / 2):
                    SHOPS.append((side, fx, y + w / 2, w))
                else:
                    dy = y + w / 2 + (CW / 2 if cells == 3 else 0) - CW / 2
                    box(door_bms[int(rng.integers(len(door_bms)))], (fx - side * 0.05, dy, 1.25), (0.2, 1.1, 2.3))
                    box(stone_bm, (fx - side * 0.25, dy, 0.38), (0.6, 1.7, 0.18)); box(stone_bm, (fx - side * 0.03, dy, 2.6), (0.25, 1.5, 0.25))
                    if rng.random() < 0.35:
                        for r_ in range(3):
                            for q in range(4 - r_):
                                bmesh.ops.create_uvsphere(sand_bm, u_segments=12, v_segments=6, radius=1,
                                    matrix=Matrix.Translation((fx - side * 0.9, dy - 1.1 + q * 0.62 + r_ * 0.31, 0.45 + r_ * 0.3)) @ Matrix.Diagonal((0.35, 0.33, 0.17, 1)))
            y += w


    for s in (-1, 1):
        segs = [(-140, CROSS[0][0]), (CROSS[0][1], CROSS[1][0]), (CROSS[1][1], CROSS[2][0]), (CROSS[2][1], 470)]
        for a, b in segs:
            terrace(s, s * XF, a, b, DEPTH, main=True)
            for xf2 in (32, 58, 86, 116):       # back streets for a full skyline
                terrace(s, s * xf2, a - rng.uniform(0, 8), b, DEPTH)
                terrace(-s, s * (xf2 + 19), a, b - rng.uniform(0, 8), DEPTH)
    for col, bm in walls.items(): obj("walls" + col, bm, F_MATS[col], None, outline=0.06, smooth=False)
    obj("stucco", stucco_bm, STUCCO, None, outline=0.06, smooth=False)
    obj("roofs", roof_bm, R_MAT, None, outline=0.06, smooth=False)
    obj("pots", pots_bm, M_POT, None, outline=0.03, smooth=False)
    obj("stone", stone_bm, M_STONE, None, outline=0.04, smooth=False)
    for i, bm in enumerate(door_bms): obj(f"doors{i}", bm, M_DOORS[i], None, outline=0.03, smooth=False)
    obj("sandbags", sand_bm, M_SAND, None, outline=0.03, smooth=True)

    # ---------------------------------------------------------------- shops: glass front, fascia with sign, striped awning
    NAMES = ["GROCER", "BAKERY", "TEA ROOM", "CHEMIST", "NEWS", "BUTCHER", "DRAPER", "WIRELESS", "FISH & CHIPS", "IRONMONGER"]
    SHOP_GLOW = []
    near_shop = min(range(len(SHOPS)), key=lambda i: abs(SHOPS[i][2] - sign_y)) if SHOPS else -1
    for i, (side, fx, yc, w) in enumerate(SHOPS):
        r = empty(f"shop{i}", None, (fx, yc, 0.3))
        r.rotation_euler = (0, 0, math.radians(90 if side < 0 else -90))   # local +Y faces the street
        obj(f"shopbase{i}", cube((w - 0.3, 0.35, 0.6), bevel=0.04), M_FASCIA[i % 3], r, loc=(0, 0.15, 0.3), outline=0.03)
        gm = emit_mat(f"shopglass{i}", "#ffc27a", 2.2); SHOP_GLOW.append((gm.node_tree.nodes["Emission"], yc))
        obj(f"shopglass{i}", cube((w - 0.6, 0.1, 2.0)), gm, r, loc=(0, 0.12, 1.65), smooth=False)
        for q in (-1, 0, 1): obj(f"mull{i}{q}", cube((0.12, 0.2, 2.1)), M_FASCIA[i % 3], r, loc=(q * (w - 0.6) / 2, 0.16, 1.65), smooth=False)
        obj(f"fascia{i}", cube((w - 0.1, 0.3, 0.75), bevel=0.04), M_FASCIA[i % 3], r, loc=(0, 0.2, 3.05), outline=0.03)
        name = shop_name if i == near_shop else NAMES[i % len(NAMES)]
        label(name, r, (0, 0.36, 3.05), (math.radians(90), 0, math.pi), 0.42 if len(name) < 10 else 0.3, "#e9d9a8")
        if i % 3 != 2:
            aw = cube((w - 0.2, 1.6, 0.08)); obj(f"awning{i}", aw, AWN[i % len(AWN)], r, loc=(0, 0.95, 2.55), rot=(math.radians(-22), 0, 0), outline=0.03, smooth=False)

    # ---------------------------------------------------------------- street furniture
    for s in (-1, 1):
        for y in np.arange(-120, 460, 17):
            if in_cross(y): continue
            x = s * (ROAD_W / 2 + 0.55)
            p = empty(f"lamp{s}_{int(y)}", None, (x, y, 0.3))
            obj("lp_post", cyl(0.09, 4.6, 12, r2=0.06), M_LAMP_POST, p, loc=(0, 0, 2.3), outline=0.02)
            obj("lp_base", cyl(0.2, 0.6, 12, r2=0.12), M_LAMP_POST, p, loc=(0, 0, 0.3), outline=0.02)
            obj("lp_head", cyl(0.32, 0.6, 4, r2=0.2), M_LAMP_POST, p, loc=(0, 0, 4.85), rot=(0, 0, math.radians(45)), outline=0.02, smooth=False)
            lm = emit_mat(f"lampglass{s}{int(y)}", "#ffd9a0", 7.0)
            obj("lp_glass", cyl(0.25, 0.42, 4, r2=0.3), lm, p, loc=(0, 0, 4.4), rot=(0, 0, math.radians(45)), smooth=False)
            halo = obj("lp_halo", sphere(0.9, 24, 12), glow_mat(f"halo{s}{int(y)}", "#ffcf8a", 0.6, 3.0), p, loc=(0, 0, 4.45))
            halo.visible_shadow = False
            LAMPS.append((lm.node_tree.nodes["Emission"], halo, float(y)))
    pb = empty("phonebox", None, (-(ROAD_W / 2 + 1.6), 150.0, 0.3))
    obj("pb_body", cube((1.0, 1.0, 2.5), bevel=0.05), M_RED, pb, loc=(0, 0, 1.25), outline=0.03)
    obj("pb_crown", cyl(0.62, 0.35, 4, r2=0.5), M_RED, pb, loc=(0, 0, 2.68), rot=(0, 0, math.radians(45)), outline=0.03, smooth=False)
    obj("pb_glass", cube((1.02, 0.7, 1.4)), emit_mat("pbglass", "#ffe3b0", 1.2), pb, loc=(0, 0, 1.45), smooth=False)
    obj("pb_sign", cube((1.04, 0.5, 0.18)), emit_mat("pbsign", "#f3efe2", 1.0), pb, loc=(0, 0, 2.3), smooth=False)
    px = empty("pillarbox", None, ((ROAD_W / 2 + 0.9), 158.0, 0.3))
    obj("px_body", cyl(0.3, 1.3, 24), M_RED, px, loc=(0, 0, 0.65), outline=0.02)
    obj("px_cap", sphere((0.36, 0.36, 0.18), 24, 12), M_RED, px, loc=(0, 0, 1.3), outline=0.02)
    obj("px_slot", cube((0.25, 0.05, 0.05)), M_TYRE, px, loc=(0, -0.3, 1.05), smooth=False)

    BUS = empty("bus", None, (2.2, 150, 0))     # double-decker, dimmed for the blackout, pulling away
    obj("bus_body", cube((2.5, 9.0, 4.0), bevel=0.25), M_RED, BUS, loc=(0, 0, 2.35), outline=0.05)
    obj("bus_band", cube((2.56, 9.05, 0.28)), M_BUS_CREAM, BUS, loc=(0, 0, 2.55), smooth=False)
    BUS_WIN = emit_mat("bus_win", "#ffcf8a", 1.4)
    for zc in (1.75, 3.45): obj(f"bus_win{zc}", cube((2.54, 8.0, 0.75)), BUS_WIN, BUS, loc=(0, 0.2, zc), smooth=False)
    for wy in (-3.0, 2.9):
        for s in (-1, 1): obj(f"bus_wheel{wy}{s}", cyl(0.55, 0.35, 20), M_TYRE, BUS, loc=(s * 1.15, wy, 0.55), rot=(0, math.radians(90), 0), outline=0.02)
    obj("bus_sign", cube((2.0, 0.08, 0.4)), emit_mat("bus_sign", "#f3e6c8", 1.2), BUS, loc=(0, -4.55, 4.0), smooth=False)
    CAR = empty("car", None, (-(ROAD_W / 2 - 1.2), 136, 0)); CAR.rotation_euler = (0, 0, math.radians(180))
    obj("car_body", cube((1.7, 4.2, 0.9), bevel=0.25), M_BLACK, CAR, loc=(0, 0, 0.85), outline=0.03)
    obj("car_cabin", cube((1.5, 2.0, 0.8), bevel=0.2), M_BLACK, CAR, loc=(0, -0.4, 1.65), outline=0.03)
    for wy in (-1.35, 1.35):
        for s in (-1, 1): obj(f"car_wheel{wy}{s}", cyl(0.38, 0.25, 18), M_TYRE, CAR, loc=(s * 0.85, wy, 0.4), rot=(0, math.radians(90), 0), outline=0.02)
    for s in (-1, 1): obj(f"car_lamp{s}", sphere(0.14, 16, 8), M_CHROME, CAR, loc=(s * 0.55, 2.15, 1.05))
    for i, (x, y) in enumerate(((-8.5, 62), (8.5, 66), (-9, 212), (9, 214))):
        tr = empty(f"tree{i}", None, (x, y, 0))
        obj("trunk", cyl(0.3, 6, 12, r2=0.2), M_TRUNK, tr, loc=(0, 0, 3), outline=0.03)
        for k in range(6):
            obj(f"crown{k}", sphere(rng.uniform(1.8, 2.6), 20, 10), M_LEAF, tr, loc=(rng.uniform(-1.6, 1.6), rng.uniform(-1.6, 1.6), 6.5 + rng.uniform(-0.6, 1.4)), outline=0.04)

    # ---------------------------------------------------------------- clock tower at the end of the street
    TW = empty("tower", None, (0, 470, 0))
    TM = T("tower", "#a8946f"); TM2 = T("tower2", "#b8a37c"); TR = T("spire", "#2e3542")
    obj("tw_body", cube((11, 11, 74), bevel=0.3), TM, TW, loc=(0, 0, 37), outline=0.1)
    for s1 in (-1, 1):
        for s2 in (-1, 1):
            obj("tw_rib", cube((1.2, 1.2, 74)), TM2, TW, loc=(s1 * 5.4, s2 * 5.4, 37), outline=0.08, smooth=False)
            obj("tw_pin", cyl(0.9, 7, 4, r2=0.05), TR, TW, loc=(s1 * 6.5, s2 * 6.5, 100), outline=0.08, smooth=False)
    for z in np.arange(8, 70, 6): obj("tw_band", cube((11.4, 11.4, 0.5)), TM2, TW, loc=(0, 0, z), smooth=False)
    obj("tw_belfry", cube((13.5, 13.5, 15), bevel=0.4), TM2, TW, loc=(0, 0, 82), outline=0.1)
    obj("tw_roof", cyl(10.5, 22, 4, r2=0.4), TR, TW, loc=(0, 0, 100.5), rot=(0, 0, math.radians(45)), outline=0.1, smooth=False)
    obj("tw_spike", cyl(0.25, 10, 8, r2=0.02), TR, TW, loc=(0, 0, 116), smooth=False)
    CLOCK = emit_mat("clock", "#ffe2a8", 6.0); CLOCK_E = CLOCK.node_tree.nodes["Emission"]
    for i in range(4):
        a = i * math.pi / 2
        f_ = empty(f"clock{i}", TW, (math.sin(a) * 6.85, -math.cos(a) * 6.85, 82)); f_.rotation_euler = (math.radians(90), 0, a)
        obj("face", cyl(4.6, 0.2, 48), CLOCK, f_, smooth=False)
        obj("rim", mz.torus(4.7, 0.35, 48, 8), TR, f_, rot=(math.radians(90), 0, 0))
        for h_, (L, ang) in enumerate(((3.2, 25), (2.2, 130))):
            hand = obj(f"hand{h_}", cube((0.28, 0.06, L)), M_TYRE, f_, loc=(0, -0.15, 0), smooth=False)
            hand.data.transform(Matrix.Translation((0, 0, L / 2))); hand.rotation_euler = (0, math.radians(ang), 0)


    if day:
        for fn_ in FRONT_NODES: fn_.outputs[0].default_value = -1000.0
        for node, yc in SHOP_GLOW: node.inputs[1].default_value = 0.0
        for node, halo, y in LAMPS: node.inputs[1].default_value = 0.0; halo.hide_render = True
        CLOCK_E.inputs[1].default_value = 0.0; BUS_WIN.node_tree.nodes["Emission"].inputs[1].default_value = 0.0
    return dict(SHOP_GLOW=SHOP_GLOW, LAMPS=LAMPS, BUS=BUS, BUS_WIN=BUS_WIN, CLOCK_E=CLOCK_E, CAR=CAR, SHOPS=SHOPS,
                XF=XF, ROAD_W=ROAD_W, PAVE_W=PAVE_W, in_cross=in_cross, FRONT_NODES=FRONT_NODES, AWN=AWN, M_FASCIA=M_FASCIA)
