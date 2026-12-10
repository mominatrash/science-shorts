import bpy, os
for im in bpy.data.images:
    if 'skin' in im.name.lower() or 'lightskinned' in im.filepath.lower() or 'sss' in im.name.lower():
        print('IMG', im.name, '|', im.filepath, '|', bpy.path.abspath(im.filepath), os.path.exists(bpy.path.abspath(im.filepath)), 'packed' if im.packed_file else '')
