# Usage: /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/clean-model.py -- art/meshy-raw/<name>.glb public/models/<name>.glb <height_in_m>
# Cleanup per ASSETS.md: real-world size, origin at base, 1024 px textures, compact .glb.
import bpy, sys
from mathutils import Vector
src, dst, height = sys.argv[-3], sys.argv[-2], float(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
bpy.ops.object.select_all(action='DESELECT')
for o in meshes: o.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]
if len(meshes) > 1: bpy.ops.object.join()
obj = bpy.context.view_layer.objects.active
obj.parent = None
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
ws = [v.co for v in obj.data.vertices]
lo = Vector((min(v.x for v in ws), min(v.y for v in ws), min(v.z for v in ws)))
hi = Vector((max(v.x for v in ws), max(v.y for v in ws), max(v.z for v in ws)))
k = height / (hi.z - lo.z)
base = Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))
for v in obj.data.vertices: v.co = (v.co - base) * k  # origin at base centre, scaled to real height
for o in list(bpy.context.scene.objects):
    if o != obj: bpy.data.objects.remove(o)
for img in bpy.data.images:
    if img.size[0] > 1024: img.scale(1024, 1024)
bpy.context.view_layer.update()
obj.data.calc_loop_triangles()
print("RESULT tris", len(obj.data.loop_triangles), "height", round((hi.z - lo.z) * k, 3))
bpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', export_image_format='WEBP', export_apply=True, use_selection=False)
