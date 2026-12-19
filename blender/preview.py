"""Dışa aktarılan glb'leri geri yükleyip render alır (gidiş-dönüş testi).
blender -b --python blender/preview.py -- <areaId> <cikti.png> [--empty | --items | --rev]   (--rev: slotlara listedeki son eşyaları koyar)"""
import sys, json, math
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import bpy
from mathutils import Vector, Matrix
from lib import MODELS, SLOTS, reset

area, out, *flags = sys.argv[sys.argv.index("--") + 1:]
reset()
spec = json.loads((SLOTS / f"{area}.json").read_text())


def load(path):
    old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=str(path))
    return [o for o in bpy.data.objects if o not in old]


def put(path, p, yaw=0):
    M = Matrix.Translation((p[0], -p[2], p[1])) @ Matrix.Rotation(yaw, 4, "Z")
    for o in load(path):
        if o.parent is None:
            o.matrix_world = M @ o.matrix_world


def light(kind, loc, energy, size=2., color=(1, 1, 1), target=(0, 0, .8)):
    d = bpy.data.lights.new("l", kind); d.energy, d.color = energy, color
    if kind == "AREA":
        d.size = size
    o = bpy.data.objects.new("l", d); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(o)


def camera(loc, target, lens):
    c = bpy.data.cameras.new("c"); c.lens = lens
    o = bpy.data.objects.new("c", c); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(o); bpy.context.scene.camera = o


sc = bpy.context.scene
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
w.node_tree.nodes["Background"].inputs[0].default_value = (.8, .87, 1, 1)
w.node_tree.nodes["Background"].inputs[1].default_value = .45
sc.render.resolution_x, sc.render.resolution_y = 1280, 900
if "--items" in flags:      # her eşya boyuna göre ölçeklenip ızgaraya dizilir
    cols = 4
    for i, it in enumerate(spec["items"]):
        s = 1 / max(it["size"]); x, z = (i % cols) * 1.35, -(i // cols) * 1.35
        for o in load(MODELS / f"items/{area}/{it['id']}.glb"):
            if o.parent is None:
                off = {"floor": 0, "wall": it["size"][1] * s / 2, "ceiling": it["size"][1] * s, "cloth": .5}[it["anchor"]]
                o.matrix_world = Matrix.Translation((x, 0, z + off)) @ Matrix.Rotation(.45, 4, "Z") @ Matrix.Scale(s, 4) @ o.matrix_world
    rows = -(-len(spec["items"]) // cols); c = (1.35 * (cols - 1) / 2, 0, .5 - 1.35 * (rows - 1) / 2)
    camera((c[0], -9, c[2] + 2.6), c, 60 * min(1, 2.6 / rows))
    light("AREA", (c[0] - 4, -6, 5), 900, 4, target=c); light("AREA", (c[0] + 5, -5, 1), 300, 4, target=c)
else:
    base = load(MODELS / f"areas/{area}/base.glb")
    if "--empty" not in flags:
        used = set(); pool = spec.get("items", [])[::-1 if "--rev" in flags else 1]
        for s in spec["slots"]:
            it = next((i for i in pool if i["category"] in s["accepts"] and i["id"] not in used), None)
            if it:
                used.add(it["id"])
                put(MODELS / f"items/{area}/{it['id']}.glb", s["position"], s.get("rotation", [0, 0, 0])[1])
                for o in base:
                    if s.get("replaces") and o.name == s["replaces"]:
                        o.hide_render = True
    camera((2.5, -4.4, 2.3), (-.1, .5, 1.05), 30)
    light("AREA", (1.5, -2.5, 3.6), 130, 2.5, (1, .95, .88)); light("AREA", (-.5, .6, 2.75), 45, 1.6, (1, .9, .78))
    light("SUN", (4, -5, 6), 1.6, color=(1, .97, .92))
sc.view_settings.view_transform = "AgX"
sc.render.filepath = out
bpy.ops.render.render(write_still=True)
