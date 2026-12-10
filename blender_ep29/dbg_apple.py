import bpy
from mathutils import Vector
sc=bpy.context.scene
for f in (237,238,262):
    sc.frame_set(f)
    ap=bpy.data.objects['Apple']; arm=next(o for o in bpy.data.objects if o.type=='ARMATURE'); P=arm.pose.bones
    eyes=(arm.matrix_world@P['eye.L'].head+arm.matrix_world@P['eye.R'].head)/2
    w=arm.matrix_world@P['wrist.R'].head
    kids=[o for o in bpy.data.objects if o.parent==ap]
    print('F',f,'apple',tuple(round(v,3) for v in ap.matrix_world.translation),'kids',[(o.name,tuple(round(v,3) for v in o.matrix_world.translation)) for o in kids][:2],'eyes',tuple(round(v,3) for v in eyes),'wrist',tuple(round(v,3) for v in w))
