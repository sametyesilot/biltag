"""Mağaza kartları için 256px saydam PNG: public/models/thumbs/<alan>/<itemId>.png
blender -b --python blender/thumbs.py -- <areaId> [itemId ...]"""
import sys, json, math
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import bpy
from mathutils import Vector
from lib import MODELS, SLOTS, reset

area, *only = sys.argv[sys.argv.index("--") + 1:]
reset(); sc = bpy.context.scene; D = Vector((.55, -1, .42)).normalized()       # kamera yönü: ön-sağ-üst


def aim(o, loc, target):
    o.location = loc; o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); sc.collection.objects.link(o)


c = bpy.data.cameras.new("c"); c.type = "ORTHO"; c.ortho_scale = 1.; cam = bpy.data.objects.new("c", c); aim(cam, D * 6, (0, 0, 0)); sc.camera = cam
for loc, e, s in (((-2.5, -3, 3.5), 260, 2.), ((3.5, -2.5, 1), 90, 2.5), ((.5, 3, 3), 160, 1.5)):
    d = bpy.data.lights.new("l", "AREA"); d.energy, d.size = e, s; aim(bpy.data.objects.new("l", d), loc, (0, 0, 0))
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes["Background"]; bg.inputs[0].default_value = (.9, .94, 1, 1); bg.inputs[1].default_value = .7
r = sc.render; r.resolution_x = r.resolution_y = 256; r.film_transparent = True; r.image_settings.file_format = "PNG"; r.image_settings.color_mode = "RGBA"; r.image_settings.compression = 90; sc.view_settings.view_transform = "Standard"; sc.view_settings.exposure = -.45
out = MODELS / "thumbs" / area; out.mkdir(parents=True, exist_ok=True); V = cam.rotation_euler.to_matrix().transposed()
for it in json.loads((SLOTS / f"{area}.json").read_text())["items"]:
    if only and it["id"] not in only:
        continue
    old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=str(MODELS / f"items/{area}/{it['id']}.glb")); new = [o for o in bpy.data.objects if o not in old]
    piv = bpy.data.objects.new("pivot", None); sc.collection.objects.link(piv)
    for o in new:
        if o.parent is None:
            o.parent = piv
    flat = it["size"][1] < .12 * max(it["size"])                # yere serili eşya: izleyiciye doğru kaldır
    piv.rotation_euler = (.75 if flat else 0, 0, 0); bpy.context.view_layer.update()
    P = [V @ (o.matrix_world @ v.co) for o in new if o.type == "MESH" for v in o.data.vertices]
    lo = [min(p[k] for p in P) for k in range(3)]; hi = [max(p[k] for p in P) for k in range(3)]; s = .9 / max(hi[0] - lo[0], hi[1] - lo[1]) * (4 if it["id"] == "string-lights" else 1)      # ışık zinciri: yalnız orta kesit
    piv.scale = (s,) * 3; piv.location = V.transposed() @ Vector([-(a + b) / 2 * s for a, b in zip(lo, hi)])
    sc.view_settings.exposure = -1.0 if it["id"] == "plain-plate" else -.45      # düz beyaz tabak patlamasın
    r.filepath = str(out / f"{it['id']}.png"); bpy.ops.render.render(write_still=True)
    for o in new + [piv]:
        bpy.data.objects.remove(o)
