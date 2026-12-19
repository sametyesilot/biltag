"""avatar.glb'yi geri yükleyip farklı kıyafet/kliplerle render alır; --thumbs: dolap kartı PNG'leri.
blender -b --python blender/avatar/preview.py -- <cikti.png> [--back | --close] | -- --thumbs"""
import sys, math
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import bpy
from mathutils import Vector, Matrix
from lib import MODELS, reset

args = sys.argv[sys.argv.index("--") + 1:]; reset(); sc = bpy.context.scene; V = Vector
LOOKS = [("idle", 0, "hair-short top-tshirt bottom-jeans shoes-sneakers"), ("typing", 10, "hair-long top-hoodie bottom-shorts shoes-sneakers acc-glasses"), ("idle", 60, "hair-curly top-leather-jacket bottom-cargo shoes-boots acc-watch"),
         ("typing", 30, "hair-bun top-shirt bottom-jeans shoes-gold-sneakers acc-crown"), ("idle", 100, "hair-short top-hoodie bottom-cargo shoes-boots acc-cap"), ("typing", 50, "hair-long top-tshirt bottom-shorts shoes-gold-sneakers acc-headphones")]
PRE = ("hair-", "top-", "bottom-", "shoes-", "acc-")


def load(x, look, clip, frame):
    old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=str(MODELS / "avatar/avatar.glb")); new = [o for o in bpy.data.objects if o not in old]; on = look.split()
    for o in new:
        n = o.name.split(".")[0]
        if n.startswith(PRE):
            o.hide_render = n not in on
        if o.parent is None:
            o.location.x += x
        if o.type == "ARMATURE":
            rig = o
    for t in rig.animation_data.nla_tracks:
        t.mute = not t.name.startswith(clip); t.is_solo = False
    rig.animation_data.action = None; off = frame
    for t in rig.animation_data.nla_tracks:
        for s in t.strips:
            s.action_frame_start += off if clip else 0; s.extrapolation = "HOLD"
    return new


def aim(o, loc, target):
    o.location = loc; o.rotation_euler = (V(target) - V(loc)).to_track_quat("-Z", "Y").to_euler(); sc.collection.objects.link(o)


w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes["Background"]; bg.inputs[0].default_value = (.85, .9, 1, 1); bg.inputs[1].default_value = .55
r = sc.render; c = bpy.data.cameras.new("c"); cam = bpy.data.objects.new("c", c); sc.camera = cam
for loc, e, s in (((-2, 4, 3.5), 170, 2), ((3.5, 3, 1.5), 70, 2.5), ((0, -3, 3), 120, 2)):
    d = bpy.data.lights.new("l", "AREA"); d.energy, d.size = e, s; aim(bpy.data.objects.new("l", d), loc, (0, 0, .8))
sc.frame_set(0)
if args[0] == "--thumbs":
    new = load(0, "", "sit", 0); aim(cam, (0, 6, 0), (0, 0, 0)); c.type = "ORTHO"; D = V((-.5, 1, .3)).normalized()
    r.resolution_x = r.resolution_y = 256; r.film_transparent = True; r.image_settings.file_format = "PNG"; r.image_settings.color_mode = "RGBA"; r.image_settings.compression = 90; sc.view_settings.view_transform = "Standard"; sc.view_settings.exposure = -.3
    out = MODELS / "thumbs/wardrobe"; out.mkdir(parents=True, exist_ok=True); dg = bpy.context.evaluated_depsgraph_get()
    for o in new:
        n = o.name.split(".")[0]
        if not n.startswith(PRE):
            continue
        for q in new:
            q.hide_render = q.name.split(".")[0] != n
        rot = (-D).to_track_quat("-Z", "Y"); R = rot.to_matrix().transposed(); me = o.evaluated_get(dg).to_mesh(); P = [R @ (o.matrix_world @ v.co) for v in me.vertices]
        lo = [min(p[k] for p in P) for k in range(3)]; hi = [max(p[k] for p in P) for k in range(3)]; m = V([(a + b) / 2 for a, b in zip(lo, hi)])
        c.ortho_scale = max(hi[0] - lo[0], hi[1] - lo[1]) * 1.12; cam.rotation_euler = rot.to_euler(); cam.location = R.transposed() @ m + D * 4; r.filepath = str(out / f"{n}.png"); bpy.ops.render.render(write_still=True)
else:
    L = LOOKS[:3] if "--close" in args else LOOKS
    if "--close2" in args:
        L = LOOKS[3:]
    for i, (clip, f, look) in enumerate(L):
        load((i - (len(L) - 1) / 2) * .72, look, clip, f); x = (i - (len(L) - 1) / 2) * .72
        bpy.ops.mesh.primitive_cube_add(size=1, location=(x, -.02, .235)); bpy.context.object.scale = (.36, .34, .46)
    b = -1 if "--back" in args else 1; close = len(L) == 3; aim(cam, (-1.5 if not close else -.7, 5 * b, 1.7 if not close else 1.35), (0, .1, .68 if not close else .98)); c.lens = 42 if not close else 82
    r.resolution_x, r.resolution_y = 1500, 640 if not close else 900; sc.view_settings.view_transform = "AgX"; r.filepath = args[0]; bpy.ops.render.render(write_still=True)
