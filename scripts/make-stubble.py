# Cold-season corn stubble from the cleaned corn model: cut the plant off near the ground and dry its colours.
# Usage: /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/make-stubble.py -- public/models/corn.glb public/models/corn-stubble.glb <cut_height_m>
import bpy, bmesh, sys
import numpy as np

src, dst, cut = sys.argv[-3], sys.argv[-2], float(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
obj = next(o for o in bpy.context.scene.objects if o.type == 'MESH')

# drop everything above the cut (the model stands on z = 0 in Blender's z-up space)
bm = bmesh.new()
bm.from_mesh(obj.data)
geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
bmesh.ops.bisect_plane(bm, geom=geom, plane_co=(0, 0, cut), plane_no=(0, 0, 1), clear_outer=True)
# leaf tips that arched down below the cut are now loose pieces away from the stalk: keep only pieces reaching near it
bm.verts.ensure_lookup_table()
seen, drop = set(), []
for v in bm.verts:
    if v in seen: continue
    part, stack = [], [v]
    seen.add(v)
    while stack:
        u = stack.pop()
        part.append(u)
        for e in u.link_edges:
            w = e.other_vert(u)
            if w not in seen:
                seen.add(w)
                stack.append(w)
    if min((u.co.x ** 2 + u.co.y ** 2) ** 0.5 for u in part) > 0.08: drop += part
bmesh.ops.delete(bm, geom=drop, context='VERTS')
bm.to_mesh(obj.data)
bm.free()

# dry the base colour: keep the texture's light and dark detail, move every pixel onto a straw-to-brown ramp
mat = obj.data.materials[0]
base = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color']
img = base.links[0].from_node.image
px = np.array(img.pixels[:], dtype=np.float32).reshape(-1, 4)
lum = (0.3 * px[:, 0] + 0.59 * px[:, 1] + 0.11 * px[:, 2])[:, None]
t = np.clip(lum / max(float(lum.max()), 1e-6), 0, 1)
dark, light = np.array([0.20, 0.14, 0.08]), np.array([0.62, 0.52, 0.34])
px[:, :3] = dark + (light - dark) * t
img.pixels[:] = px.ravel()
img.update()

obj.data.calc_loop_triangles()
print("RESULT tris", len(obj.data.loop_triangles))
bpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', export_image_format='WEBP', export_apply=True)
