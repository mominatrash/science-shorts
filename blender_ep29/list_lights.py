import bpy
for o in bpy.data.objects:
    if o.type=='LIGHT': print('LIGHT',o.name,o.data.type,round(o.data.energy,1),'hidden' if o.hide_render else '')
for m in bpy.data.materials:
    if not m.node_tree: continue
    for n in m.node_tree.nodes:
        if n.type=='BSDF_PRINCIPLED' and n.inputs['Emission Strength'].default_value>0 and (n.inputs['Emission Color'].default_value[:3]!=(0,0,0) or n.inputs['Emission Color'].links):
            print('EMIT',m.name,round(n.inputs['Emission Strength'].default_value,2))
        if n.type=='EMISSION': print('EMITNODE',m.name)
w=bpy.context.scene.world; print('WORLD',[ (n.type) for n in w.node_tree.nodes])
