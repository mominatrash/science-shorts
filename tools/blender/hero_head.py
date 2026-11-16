"""Hero shot: realistic human head, smooth SSS skin, orbiting camera, EEVEE, transparent bg.
usage: blender -b --python tools/blender/hero_head.py -- <out_dir> [--still N] [--samples S] [--frames N]
Output: PNG RGBA sequence (composited over the brand background in Remotion)."""
import bpy, sys, os, math, time
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else 'out/head')


def opt(name, default):
    return type(default)(argv[argv.index(name) + 1]) if name in argv else default


STILL = opt('--still', -1)
SAMPLES = opt('--samples', 32)
NF = opt('--frames', 150)
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
HDRI = os.path.join(ROOT, 'studio', 'public', 'assets', 'brown_photostudio_02_2k.hdr')

# ---------- clean scene ----------
bpy.ops.wm.read_homefile(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'BLENDER_EEVEE'
sc.render.resolution_x, sc.render.resolution_y = 1080, 1920
sc.render.fps = 30
sc.frame_start, sc.frame_end = 1, NF
sc.render.film_transparent = True
sc.render.image_settings.file_format = 'PNG'
sc.render.image_settings.color_mode = 'RGBA'
sc.render.image_settings.compression = 30
sc.view_settings.view_transform = 'AgX'
try:
    sc.view_settings.look = 'AgX - Medium High Contrast'
except TypeError:
    pass
ee = sc.eevee
ee.taa_render_samples = SAMPLES
for k, v in (('use_raytracing', True), ('use_shadows', True), ('shadow_ray_count', 2), ('shadow_step_count', 8)):
    if hasattr(ee, k):
        setattr(ee, k, v)
sc.render.use_motion_blur = True
sc.render.motion_blur_shutter = 0.5

# ---------- human (MPFB; generated humans are CC0) ----------
from bl_ext.blender_org.mpfb.services.humanservice import HumanService
from bl_ext.blender_org.mpfb.services.targetservice import TargetService

macro = TargetService.get_default_macro_info_dict()
macro['gender'] = 1.0
macro['age'] = 0.5
macro['muscle'] = 0.55
macro['weight'] = 0.5
body = HumanService.create_human(macro_detail_dict=macro)
body.name = 'Human'

# MPFB targets are shape keys: read final vertex positions with the helper mask off
mask = body.modifiers.get('Hide helpers')
if mask:
    mask.show_viewport = False
bpy.context.view_layer.update()
dg = bpy.context.evaluated_depsgraph_get()
ev = body.evaluated_get(dg)
me_ev = ev.to_mesh()
CO = [body.matrix_world @ v.co.copy() for v in me_ev.vertices]
ev.to_mesh_clear()
if mask:
    mask.show_viewport = True


def ev_box(name):
    gi = body.vertex_groups[name].index
    pts = [CO[v.index] for v in body.data.vertices if any(g.group == gi and g.weight > 0.5 for g in v.groups)]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return (lo + hi) / 2, (hi - lo)


eyeL, eyeLs = ev_box('helper-l-eye')
eyeR, eyeRs = ev_box('helper-r-eye')
mid = (eyeL + eyeR) / 2
head_c = mid + Vector((0, 0.08, 0.02))
head_s = Vector((0.17, 0.2, 0.25))
print('EYES', tuple(round(x, 3) for x in eyeL), tuple(round(x, 3) for x in eyeLs), 'HEAD', tuple(round(x, 3) for x in head_c), tuple(round(x, 3) for x in head_s))

sub = body.modifiers.new('Smooth', 'SUBSURF')
sub.levels = 1
sub.render_levels = 2


# ---------- materials ----------
def skin_mat():
    m = bpy.data.materials.new('Skin')
    m.use_nodes = True
    n = m.node_tree.nodes
    L = m.node_tree.links
    p = n['Principled BSDF']
    p.inputs['Roughness'].default_value = 0.58
    p.inputs['Subsurface Weight'].default_value = 0.35
    p.inputs['Subsurface Radius'].default_value = (1.0, 0.35, 0.2)
    p.inputs['Subsurface Scale'].default_value = 0.012
    p.inputs['Specular IOR Level'].default_value = 0.32
    if 'Coat Weight' in p.inputs:
        p.inputs['Coat Weight'].default_value = 0.0
    tc = n.new('ShaderNodeTexCoord')
    nz = n.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = 14
    nz.inputs['Detail'].default_value = 4
    ramp = n.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (0.50, 0.28, 0.18, 1)
    ramp.color_ramp.elements[1].color = (0.56, 0.32, 0.21, 1)
    L.new(tc.outputs['Object'], nz.inputs['Vector'])
    L.new(nz.outputs['Fac'], ramp.inputs['Fac'])
    L.new(ramp.outputs['Color'], p.inputs['Base Color'])
    pores = n.new('ShaderNodeTexNoise')
    pores.inputs['Scale'].default_value = 900
    pores.inputs['Detail'].default_value = 2
    bump = n.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.06
    bump.inputs['Distance'].default_value = 0.0004
    L.new(tc.outputs['Object'], pores.inputs['Vector'])
    L.new(pores.outputs['Fac'], bump.inputs['Height'])
    L.new(bump.outputs['Normal'], p.inputs['Normal'])
    return m


body.data.materials.clear()
body.data.materials.append(skin_mat())


def eye_mat(name):
    """Unit-sphere object coords: forward is -Y. Ramp on distance from the forward axis."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n = m.node_tree.nodes
    L = m.node_tree.links
    p = n['Principled BSDF']
    p.inputs['Roughness'].default_value = 0.05
    if 'Coat Weight' in p.inputs:
        p.inputs['Coat Weight'].default_value = 1.0
    tc = n.new('ShaderNodeTexCoord')
    sep = n.new('ShaderNodeSeparateXYZ')
    L.new(tc.outputs['Object'], sep.inputs['Vector'])
    xz = n.new('ShaderNodeCombineXYZ')
    L.new(sep.outputs['X'], xz.inputs['X'])
    L.new(sep.outputs['Z'], xz.inputs['Y'])
    ln = n.new('ShaderNodeVectorMath')
    ln.operation = 'LENGTH'
    L.new(xz.outputs['Vector'], ln.inputs[0])
    back = n.new('ShaderNodeMath')  # 1 on the back half -> force sclera
    back.operation = 'GREATER_THAN'
    back.inputs[1].default_value = 0.0
    L.new(sep.outputs['Y'], back.inputs[0])
    mx = n.new('ShaderNodeMath')
    mx.operation = 'MAXIMUM'
    L.new(ln.outputs['Value'], mx.inputs[0])
    L.new(back.outputs['Value'], mx.inputs[1])
    ramp = n.new('ShaderNodeValToRGB')
    cr = ramp.color_ramp
    cr.elements[0].position = 0.0
    cr.elements[0].color = (0.01, 0.01, 0.01, 1)
    cr.elements[1].position = 0.16
    cr.elements[1].color = (0.12, 0.06, 0.025, 1)
    for pos, col in ((0.40, (0.22, 0.11, 0.045, 1)), (0.45, (0.05, 0.03, 0.02, 1)), (0.50, (0.86, 0.81, 0.77, 1)), (1.0, (0.80, 0.70, 0.66, 1))):
        e = cr.elements.new(pos)
        e.color = col
    L.new(mx.outputs['Value'], ramp.inputs['Fac'])
    L.new(ramp.outputs['Color'], p.inputs['Base Color'])
    return m


eyes = []
for c, s in ((eyeL, eyeLs), (eyeR, eyeRs)):
    r = max(s.x, s.z) / 2 * 0.98
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=32, radius=1, location=c)
    e = bpy.context.active_object
    e.scale = (r, r, r)
    bpy.ops.object.shade_smooth()
    e.data.materials.append(eye_mat('Eye'))
    eyes.append(e)

# ---------- head pivot (subtle head turn) ----------
pivot = bpy.data.objects.new('HeadPivot', None)
sc.collection.objects.link(pivot)
pivot.location = head_c - Vector((0, 0, head_s.z * 0.55))
bpy.context.view_layer.update()
for o in [body] + eyes:
    o.parent = pivot
    o.matrix_parent_inverse = pivot.matrix_world.inverted()

# ---------- lights ----------
world = bpy.data.worlds.new('W')
sc.world = world
world.use_nodes = True
wn = world.node_tree.nodes
env = wn.new('ShaderNodeTexEnvironment')
env.image = bpy.data.images.load(HDRI)
wn['Background'].inputs['Strength'].default_value = 0.15
world.node_tree.links.new(env.outputs['Color'], wn['Background'].inputs['Color'])

aim = bpy.data.objects.new('Aim', None)
sc.collection.objects.link(aim)
aim.location = head_c


def area(name, loc, energy, color, size, target):
    d = bpy.data.lights.new(name, 'AREA')
    d.energy = energy
    d.color = color
    d.size = size
    o = bpy.data.objects.new(name, d)
    sc.collection.objects.link(o)
    o.location = loc
    tr = o.constraints.new('TRACK_TO')
    tr.target = target
    tr.track_axis = 'TRACK_NEGATIVE_Z'
    tr.up_axis = 'UP_Y'
    return o


area('Key', head_c + Vector((-0.9, -1.0, 0.6)), 45, (1.0, 0.86, 0.72), 1.0, aim)
area('Rim', head_c + Vector((1.0, 0.7, 0.35)), 110, (0.45, 0.80, 1.0), 0.5, aim)
area('RimL', head_c + Vector((-1.0, 0.7, 0.25)), 70, (1.0, 0.62, 0.35), 0.4, aim)
area('Fill', head_c + Vector((0.9, -0.8, -0.1)), 6, (0.75, 0.85, 1.0), 1.5, aim)

# ---------- camera: eased orbit + slow push-in ----------
rig = bpy.data.objects.new('CamRig', None)
sc.collection.objects.link(rig)
rig.location = head_c
cd = bpy.data.cameras.new('Cam')
cd.lens = 85
cd.sensor_width = 36
cd.dof.use_dof = True
cd.dof.focus_object = eyes[1]
cd.dof.aperture_fstop = 2.0
cam = bpy.data.objects.new('Cam', cd)
sc.collection.objects.link(cam)
sc.camera = cam
cam.parent = rig
look = cam.constraints.new('TRACK_TO')
look.target = aim
look.track_axis = 'TRACK_NEGATIVE_Z'
look.up_axis = 'UP_Y'
# captions live at the top of the frame: aim above the head so it sits lower
aim.location = head_c + Vector((0, 0, opt('--aimz', 0.07)))


def key(obj, path, f, val):
    setattr(obj, path, val)
    obj.keyframe_insert(path, frame=f)


key(rig, 'rotation_euler', 1, (0, 0, math.radians(-38)))
key(rig, 'rotation_euler', NF, (0, 0, math.radians(22)))
key(cam, 'location', 1, (0, -opt('--dist0', 1.55), 0.05))
key(cam, 'location', NF, (0, -opt('--dist1', 1.15), 0.0))
key(pivot, 'rotation_euler', 1, (math.radians(4), 0, math.radians(10)))
key(pivot, 'rotation_euler', NF, (math.radians(-3), 0, math.radians(-8)))

os.makedirs(OUT, exist_ok=True)
t0 = time.time()
if STILL >= 0:
    sc.frame_set(STILL)
    sc.render.filepath = os.path.join(OUT, f'still_{STILL:04d}.png')
    bpy.ops.render.render(write_still=True)
else:
    sc.render.filepath = os.path.join(OUT, '')
    bpy.ops.render.render(animation=True)
print(f'RENDER_TIME {time.time() - t0:.1f}s')
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'hero_head.blend'))
