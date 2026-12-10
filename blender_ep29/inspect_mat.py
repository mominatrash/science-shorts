import bpy
for o in bpy.data.objects:
    if o.type!='MESH': continue
    for sl in o.material_slots:
        m=sl.material
        if not m or not m.node_tree: continue
        if not any(k in o.name.lower() for k in ('short02','body')): continue
        print('==',o.name,m.name,'blend',getattr(m,'blend_method',None))
        def walk(nt,ind=''):
            for n in nt.nodes:
                extra=''
                if n.type=='TEX_IMAGE' and n.image: extra=n.image.name
                if n.type=='BSDF_PRINCIPLED': extra='SSS w=%.2f scale=%.3f alpha_linked=%s'%(n.inputs['Subsurface Weight'].default_value,n.inputs['Subsurface Scale'].default_value,bool(n.inputs['Alpha'].links))
                print(ind,n.type,n.name,extra)
                if n.type=='GROUP' and n.node_tree: walk(n.node_tree,ind+'  ')
        walk(m.node_tree)
