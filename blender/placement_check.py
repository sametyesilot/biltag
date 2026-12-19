"""T-32: her eşyayı kabul eden her slota koyar, oyun ışığında 3P + 1P render alır (ölçümler: place_check.py).
blender -b --factory-startup --python blender/placement_check.py -- <areaId ...>   ->  blender/renders/placement/<alan>_<n>.jpg
Her kare: solda 3P, sağda 1P; sıra no'ları <alan>.txt'teki satırlardır. Boş kalan slotlar taban modelin kendi hâliyle görünür."""
import sys, json, math
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import bpy, numpy as np
from mathutils import Vector as V, Matrix
from lib import MODELS, SLOTS, ROOT, reset

OUT = ROOT / "blender/renders/placement"; OUT.mkdir(parents=True, exist_ok=True); TMP = Path(bpy.app.tempdir); W, H, COLS, ROWS = 320, 240, 3, 6


def load(path):
    old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=str(path)); return [o for o in bpy.data.objects if o not in old]


def digits(a, n):
    """Karenin köşesine 3x5 noktalı sıra no."""
    G = {"0": "75557", "1": "26227", "2": "71747", "3": "71717", "4": "55711", "5": "74717", "6": "74757", "7": "71111", "8": "75757", "9": "75717"}
    s = str(n); a[-24:, :len(s) * 16 + 4, :3] = 0
    for k, ch in enumerate(s):
        for r, v in enumerate(G[ch]):
            for c in range(3):
                if int(v) >> (2 - c) & 1:
                    y = H - 5 - r * 3; x = 4 + k * 16 + c * 4; a[y - 2:y + 1, x:x + 4, :3] = 1


for area in sys.argv[sys.argv.index("--") + 1:]:
    reset(); sc = bpy.context.scene; content = json.loads((ROOT / f"content/areas/{area}.json").read_text()); mk = json.loads((SLOTS / f"{area}.json").read_text())["markers"]; hour = int(content["timeOfDay"].split(":")[0])
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; nt = w.node_tree; e = nt.nodes.new("ShaderNodeTexEnvironment"); e.image = bpy.data.images.load(str(ROOT / f"blender/hdri/{'kiara_1_dawn' if hour < 9 else 'lebombo' if hour < 17 else 'venice_sunset' if hour < 20 else 'dikhololo_night'}.hdr")); nt.links.new(e.outputs[0], nt.nodes["Background"].inputs[0])
    sc.render.engine = "BLENDER_EEVEE"; sc.eevee.taa_render_samples = 12; sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"; sc.render.resolution_x, sc.render.resolution_y = W, H; sc.render.image_settings.file_format = "PNG"
    d = bpy.data.lights.new("s", "SUN"); d.energy = 2.2; s = bpy.data.objects.new("s", d); s.rotation_euler = (V((0, 0, 0)) - V((4, -5, 7))).to_track_quat("-Z", "Y").to_euler(); sc.collection.objects.link(s)
    c = bpy.data.cameras.new("c"); cam = bpy.data.objects.new("c", c); sc.collection.objects.link(cam); sc.camera = cam
    base = load(MODELS / f"areas/{area}/base.glb"); items = {}
    for it in content["items"]:
        root = bpy.data.objects.new("r", None); sc.collection.objects.link(root); new = load(MODELS / f"items/{area}/{it['id']}.glb")
        for o in new:
            o.hide_render = True
            if o.parent is None:
                o.parent = root
        items[it["id"]] = (root, new)
    tiles, names = [], []
    for sl in content["slots"]:
        p = V((sl["position"][0], -sl["position"][2], sl["position"][1]))
        for it in content["items"]:
            if it["category"] not in sl["accepts"]:
                continue
            root, new = items[it["id"]]; root.matrix_world = Matrix.Translation(p) @ Matrix.Rotation(sl.get("rotation", [0, 0, 0])[1], 4, "Z")
            for o in new: o.hide_render = False
            for o in base: o.hide_render = o.name == sl.get("replaces")
            bpy.context.view_layer.update(); P = [o.matrix_world @ V(b) for o in new if o.type == "MESH" for b in o.bound_box]
            lo, hi = (V([f(q[k] for q in P) for k in range(3)]) for f in (min, max)); m = (lo + hi) / 2; size = (hi - lo).length; pair = []
            side = 1.3 if m.x < .6 else -.5
            for k in range(2):
                if k == 0:                              # 3P: eşyaya yakın, sağ önden
                    q = m + V((side, -2.2, 1.1)).normalized() * max(1.5, size * 1.9); q.z = max(q.z, .5); cam.location = q; cam.rotation_euler = (m - q).to_track_quat("-Z", "Y").to_euler(); c.lens = 38
                else:
                    q = mk["camera1p"]; cam.location = (q[0], -q[2], q[1]); cam.rotation_euler = (math.radians(80), 0, 0); c.lens = 18
                f = TMP / "t.png"; sc.render.filepath = str(f); bpy.ops.render.render(write_still=True); im = bpy.data.images.load(str(f)); a = np.empty(W * H * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); pair.append(a.reshape(H, W, 4))
            a = np.concatenate(pair, 1); names.append(f"{len(names) + 1:3} {sl['id']} ← {it['id']}"); digits(a, len(names)); tiles.append(a)
            for o in new: o.hide_render = True
    for o in OUT.glob(f"{area}_*.jpg"): o.unlink()
    for n in range(0, len(tiles), COLS * ROWS):
        part = tiles[n:n + COLS * ROWS]; rows = -(-len(part) // COLS); S = np.full((rows * H, COLS * W * 2, 4), 1, np.float32)
        for i, t in enumerate(part):
            r, q = rows - 1 - i // COLS, i % COLS; S[r * H:r * H + H, q * W * 2:q * W * 2 + W * 2] = t
        im = bpy.data.images.new("o", S.shape[1], S.shape[0]); im.pixels.foreach_set(S.ravel()); im.filepath_raw = str(OUT / f"{area}_{n // (COLS * ROWS) + 1}.jpg"); im.file_format = "JPEG"; sc.render.image_settings.quality = 80; im.save(quality=80)
    (OUT / f"{area}.txt").write_text("\n".join(names) + "\n"); print("YERLEŞİM", area, len(names))
