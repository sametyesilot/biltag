"""Oyundaki ışığa yakın kontrol render'ı (aynı HDRI + yön ışığı), Eevee 1024 px.
blender -b --python blender/render_check.py -- <areaId> [--items [id ...]] [--rev]
Alan: blender/renders/<alan>_{1p,3p}.png · Eşya: blender/renders/items/<alan>/<id>.png"""
import sys, json, math
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import bpy
from mathutils import Vector, Matrix
from lib import MODELS, SLOTS, ROOT, reset

area, *args = sys.argv[sys.argv.index("--") + 1:]; flags = [a for a in args if a.startswith("--")]; ids = [a for a in args if not a.startswith("--")]
reset(); sc = bpy.context.scene; spec = json.loads((SLOTS / f"{area}.json").read_text()); V = Vector
hour = int(json.loads((ROOT / f"content/areas/{area}.json").read_text())["timeOfDay"].split(":")[0])
hdr = "kiara_1_dawn" if hour < 9 else "lebombo" if hour < 17 else "venice_sunset" if hour < 20 else "dikhololo_night"


def aim(o, loc, target):
    o.location = loc; o.rotation_euler = (V(target) - V(loc)).to_track_quat("-Z", "Y").to_euler(); sc.collection.objects.link(o); return o


def load(path, M=Matrix()):
    old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=str(path)); new = [o for o in bpy.data.objects if o not in old]
    for o in new:
        if o.parent is None:
            o.matrix_world = M @ o.matrix_world
    return new


w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; nt = w.node_tree; e = nt.nodes.new("ShaderNodeTexEnvironment"); e.image = bpy.data.images.load(str(ROOT / f"blender/hdri/{hdr}.hdr"))
nt.links.new(e.outputs[0], nt.nodes["Background"].inputs[0]); sc.render.engine = "BLENDER_EEVEE"; sc.eevee.use_raytracing = True; sc.eevee.taa_render_samples = 48
d = bpy.data.lights.new("s", "SUN"); d.energy = 2.2; d.angle = .06; aim(bpy.data.objects.new("s", d), (4, -5, 7), (0, 0, 0))
c = bpy.data.cameras.new("c"); cam = bpy.data.objects.new("c", c); sc.camera = cam; r = sc.render; r.resolution_x, r.resolution_y = 1024, 720; sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"
out = ROOT / "blender/renders"; out.mkdir(exist_ok=True)
if "--items" in flags:
    sc.render.resolution_y = 1024; c.lens = 60; (out / "items" / area).mkdir(parents=True, exist_ok=True); cam_ = aim(cam, (1, -2, 1), (0, 0, 0)); r.film_transparent = False
    for it in spec["items"]:
        if ids and it["id"] not in ids:
            continue
        s = 1 / max(it["size"]); new = load(MODELS / f"items/{area}/{it['id']}.glb", Matrix.Scale(s, 4)); bpy.context.view_layer.update(); P = [o.matrix_world @ V(b) for o in new if o.type == "MESH" for b in o.bound_box]
        m = V([(min(p[k] for p in P) + max(p[k] for p in P)) / 2 for k in range(3)]); L = m + V((.95, -1.9, .95)); cam.location = L; cam.rotation_euler = (m - L).to_track_quat("-Z", "Y").to_euler()
        r.filepath = str(out / "items" / area / f"{it['id']}.png"); bpy.ops.render.render(write_still=True)
        for o in new:
            bpy.data.objects.remove(o)
else:
    base = load(MODELS / f"areas/{area}/base.glb"); used = set(); pool = spec["items"][::-1 if "--rev" in flags else 1]
    for s in spec["slots"]:
        it = next((i for i in pool if i["category"] in s["accepts"] and i["id"] not in used), None)
        if it:
            used.add(it["id"]); p = s["position"]; load(MODELS / f"items/{area}/{it['id']}.glb", Matrix.Translation((p[0], -p[2], p[1])) @ Matrix.Rotation(s.get("rotation", [0, 0, 0])[1], 4, "Z"))
            for o in base:
                o.hide_render |= o.name == s.get("replaces")
    aim(cam, (2.3, -4.2, 2.2), (-.15, .55, 1.0)); c.lens = 30; r.filepath = str(out / f"{area}_3p.png"); bpy.ops.render.render(write_still=True)
    q = spec["markers"]["camera1p"]; e_ = V((q[0], -q[2], q[1])); cam.location = e_; cam.rotation_euler = (math.radians(80), 0, 0); c.lens = 18; r.filepath = str(out / f"{area}_1p.png"); bpy.ops.render.render(write_still=True)
