"""T-11 yerleşim denetimi: her eşyayı kabul edildiği her slota koyar, alan modeliyle ölçer.
blender -b --factory-startup --python blender/place_check.py -- [alan ...]
TAŞMA: oda sınırı dışı · HAVADA: altında/arkasında destek yok · GÖMÜLÜ: taban modelinin içine giriyor · ÇAKIŞMA: iki slotun eşyaları iç içe"""
import sys, json
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
import bpy, numpy as np
from mathutils import Vector as V, Matrix
from mathutils.bvhtree import BVHTree
from lib import MODELS, SLOTS, ROOT, reset

# kasıtlı: halı ayakların altında, örtü masayı sarar, yol kaldırımdan alçak, durak bankı örter
OK = ("rug", "table-linen"); OK_PAIR = {("shelter-back", "bench-spot"), ("shelter-back", "kiosk-spot"), ("sign-pole", "shelter-back")}; LOW = {"vehicle": .09}
args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []; total = 0; bad = {}


def load(path):
    old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=str(path)); out = {}; bpy.context.view_layer.update()
    for o in [o for o in bpy.data.objects if o not in old]:
        if o.type == "MESH":
            o.data.calc_loop_triangles(); n = o
            while n.parent:
                n = n.parent
            out.setdefault(n.name.split(".")[0], []).append(([o.matrix_world @ v.co for v in o.data.vertices], [t.vertices[:] for t in o.data.loop_triangles]))
    for o in [o for o in bpy.data.objects if o not in old]:
        bpy.data.objects.remove(o)
    return out


def tree(parts, M=Matrix()):
    P, F = [], []
    for v, f in parts:
        k = len(P); P += [M @ p for p in v]; F += [[i + k for i in t] for t in f]
    return P, F


for f in sorted((ROOT / "content/areas").glob("*.json")):
    if f.stem.startswith("_") or (args and f.stem not in args):
        continue
    reset(); area = json.loads(f.read_text()); anchor = {i["id"]: i["anchor"] for i in json.loads((SLOTS / f.name).read_text())["items"]}; base = load(MODELS / f"areas/{f.stem}/base.glb"); out = []; box = {}
    items = {i["id"]: sum(load(MODELS / f"items/{f.stem}/{i['id']}.glb").values(), []) for i in area["items"]}
    for s in area["slots"]:
        P, F = tree([p for n, L in base.items() if n != s.get("replaces") for p in L]); bvh = BVHTree.FromPolygons(P, F); x, y, z = s["position"]; M = Matrix.Translation((x, -z, y)) @ Matrix.Rotation(s.get("rotation", [0, 0, 0])[1], 4, "Z")
        for it in area["items"]:
            if it["category"] not in s["accepts"]:
                continue
            total += 1; rug = it["category"] in OK; Q, G = tree(items[it["id"]], M); A = np.array(Q); lo, hi = A.min(0), A.max(0); rug or box.setdefault(s["id"], []).append((it["id"], lo, hi)); tag = f"{s['id']} ← {it['id']}"; an = anchor[it["id"]]
            for k, (v, lim) in {"sol": (-lo[0], 2.03), "sağ": (hi[0], 2.03), "arka": (hi[1], 2.03), "ön": (-lo[1], 2.05), "üst": (hi[2], 2.82), "alt": (-lo[2], LOW.get(it["category"], .01))}.items():
                if v > lim:
                    out.append(f"TAŞMA {tag}: {k} {100 * (v - lim):.0f} cm")
            o = M.translation; d = {"wall": M.to_3x3() @ V((0, 1, 0)), "ceiling": V((0, 0, 1))}.get(an, V((0, 0, -1)))
            low = A[(A @ np.array(d)) > (A @ np.array(d)).max() - .012]; gaps = []
            for p in [V(low.mean(0)), *(V(q) for q in low[:: max(1, len(low) // 12)])]:
                h = bvh.ray_cast(p - d * .03, d, 3); gaps.append(h[3] - .03 if h[0] else 9)
            if it["category"] in OK:
                continue
            g = min(gaps, key=abs)
            if g > .02:
                out.append(f"HAVADA {tag}: {100 * min(g, 9):.0f} cm boşluk")
            # gömülme: 2.5 cm içeri çekilmiş kopyanın taban modeliyle kesişimi
            c = V((lo + hi) / 2); half = (hi - lo) / 2; sc = [max(.3, 1 - .025 / max(h, .001)) for h in half]; R = [V([c[i] + (p[i] - c[i]) * sc[i] for i in range(3)]) for p in Q]; hit = bvh.overlap(BVHTree.FromPolygons(R, G))
            if len(hit) > 0:
                H = np.array([bvh_p for a, b in hit for bvh_p in [R[G[b][0]]]]); out.append(f"GÖMÜLÜ {tag}: {len(hit)} üçgen, bölge {np.ptp(H, 0).round(2).tolist()} @ {H.mean(0).round(2).tolist()}")
    ids = list(box)
    for i, a in enumerate(ids):
        for b in ids[i + 1:]:
            if (a, b) in OK_PAIR:
                continue
            L = [(p[0], q[0], float(np.prod(np.clip(np.minimum(p[2], q[2]) - np.maximum(p[1], q[1]), 0, None)) / max(1e-9, min(np.prod(p[2] - p[1]), np.prod(q[2] - q[1]))))) for p in box[a] for q in box[b] if p[0] != q[0]]
            L = [l for l in L if l[2] > .12]
            if L:
                w = max(L, key=lambda l: l[2]); out.append(f"ÇAKIŞMA {a} × {b}: {len(L)} çift, en çok {w[0]} / {w[1]} %{100 * w[2]:.0f}")
    bad[f.stem] = len(out); print(f"== {f.stem}"); print("\n".join("  " + o for o in out))
print("TOPLAM", total, "yerleşim,", sum(bad.values()), "bulgu", bad)
