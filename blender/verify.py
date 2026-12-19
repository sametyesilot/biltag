"""Üretilen glb'leri denetler. Blender gerektirmez: python3 blender/verify.py [areaId ...]"""
import json, struct, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MODELS = ROOT / "public/models"
EPS = 0.012


def load(path):
    data = path.read_bytes()
    magic, _, total = struct.unpack("<4sII", data[:12])
    assert magic == b"glTF" and total == len(data), f"{path}: bozuk glb"
    n, _ = struct.unpack("<I4s", data[12:20])
    return json.loads(data[20:20 + n])


def stats(g):
    tris, lo, hi = 0, [1e9] * 3, [-1e9] * 3
    for node in g["nodes"]:
        if "mesh" not in node:
            continue
        assert not {"rotation", "scale", "matrix"} & node.keys(), f"uygulanmamış dönüşüm: {node['name']}"
        t = node.get("translation", [0, 0, 0])
        for p in g["meshes"][node["mesh"]]["primitives"]:
            tris += g["accessors"][p["indices"]]["count"] // 3
            a = g["accessors"][p["attributes"]["POSITION"]]
            for i in range(3):
                lo[i] = min(lo[i], a["min"][i] + t[i])
                hi[i] = max(hi[i], a["max"][i] + t[i])
    return tris, lo, hi


def check(area):
    err, spec = [], json.loads((ROOT / f"blender/slots/{area}.json").read_text())

    def need(ok, msg):
        if not ok:
            err.append(f"{area}: {msg}")

    g = load(MODELS / f"areas/{area}/base.glb")
    tris, lo, hi = stats(g)
    names = {n.get("name") for n in g["nodes"]}
    need("KHR_draco_mesh_compression" in g.get("extensionsUsed", []), "base Draco değil")
    need(tris <= 50000, f"base {tris} üçgen > 50000")
    need(6 <= len(spec["slots"]) <= 14, f"{len(spec['slots'])} slot (6-14 olmalı)")
    need(len({s['id'] for s in spec['slots']}) == len(spec["slots"]), "tekrarlı slot id")
    need({"seat", "camera1p"} <= spec["markers"].keys(), "seat/camera1p eksik")
    for s in spec["slots"]:
        need(all(lo[i] - .05 <= s["position"][i] <= hi[i] + .05 for i in range(3)), f"slot {s['id']} alan dışında")
        need(s.get("replaces") is None or s["replaces"] in names, f"{s['id']}: node yok {s.get('replaces')}")
    print(f"{area:10} base {tris:6} üçgen  {len(spec['slots'])} slot")
    cats = {c for s in spec["slots"] for c in s["accepts"]}
    items = spec.get("items", [])
    if items:
        need(cats <= {i["category"] for i in items}, f"eşyasız kategori: {cats - {i['category'] for i in items}}")
    for it in items:
        path = MODELS / f"items/{area}/{it['id']}.glb"
        g = load(path)
        tris, lo, hi = stats(g)
        tag = f"item {it['id']}"
        need("KHR_draco_mesh_compression" in g.get("extensionsUsed", []), f"{tag} Draco değil")
        need(tris <= 5000, f"{tag} {tris} üçgen > 5000")
        need(it["category"] in cats, f"{tag}: {it['category']} kabul eden slot yok")
        edge = {"floor": lo[1], "wall": lo[2], "ceiling": hi[1], "cloth": hi[1]}[it["anchor"]]
        need(abs(edge) < EPS, f"{tag}: {it['anchor']} orijini kaymış ({edge:.3f})")
        size = [hi[i] - lo[i] for i in range(3)]
        need(.03 < max(size) < 3.8, f"{tag}: boyut şüpheli {size}")
        need((MODELS / f"thumbs/{area}/{it['id']}.png").exists(), f"{tag}: thumbnail yok")
        print(f"   {it['id']:20} {tris:5} üçgen  {path.stat().st_size // 1024:4} KB  " + " x ".join(f"{v:.2f}" for v in size))
    content = ROOT / f"content/areas/{area}.json"
    if content.exists():
        c, mine = json.loads(content.read_text()), {i["id"]: i for i in items}
        for it in c["items"]:
            need(it["id"] in mine, f"içerikteki eşyanın modeli yok: {it['id']}")
            if it["id"] in mine and mine[it["id"]]["category"] != it["category"]:
                print(f"   UYARI {it['id']}: içerikte '{it['category']}', modelde '{mine[it['id']]['category']}'")
        need({s["id"] for s in c["slots"]} <= {s["id"] for s in spec["slots"]}, "içerikteki slot modelde yok")
        pos = {s["id"]: s["position"] for s in spec["slots"]}
        if any(pos.get(s["id"]) != s["position"] for s in c["slots"]):
            print("   UYARI içerikteki slot konumları blender/slots ile farklı")
    return err


def check_avatar():
    """Kıyafet node'ları wardrobe.json ile aynı; alt mesh adı kıyafet önekiyle başlamaz (yoksa uygulama gizler)."""
    g = load(MODELS / "avatar/avatar.glb")
    nodes = {n["name"]: n for n in g["nodes"]}
    ids = {i["id"] for i in json.loads((ROOT / "content/wardrobe.json").read_text())["items"]}
    clips = {a["name"] for a in g.get("animations", [])}
    tris = {n: sum(g["accessors"][p["indices"]]["count"] // 3 for p in g["meshes"][v["mesh"]]["primitives"]) for n, v in nodes.items() if "mesh" in v}
    rules = [(ids <= tris.keys(), f"modelde olmayan kıyafet: {ids - tris.keys()}"), ({"idle", "typing", "sit"} <= clips, f"klipler eksik: {clips}"),
             (all("skin" in nodes[n] for n in tris), "iskelete bağlı olmayan parça var"), (all(m["name"].startswith("mesh-") for m in g["meshes"]), "mesh adı 'mesh-' ile başlamalı"),
             (all((MODELS / f"thumbs/wardrobe/{i}.png").exists() for i in ids), "dolap thumbnail'ı eksik")]
    print(f"avatar     {sum(tris.values())} üçgen (tüm kıyafetler), klipler: {sorted(clips)}")
    return ["avatar: " + m for ok, m in rules if not ok]


if __name__ == "__main__":
    areas = sys.argv[1:] or sorted(p.stem for p in (ROOT / "blender/slots").glob("*.json"))
    assert areas, "denetlenecek alan yok"
    errors = [e for a in areas for e in check(a)]
    if not sys.argv[1:]:
        errors += check_avatar()
    print("\n".join("HATA " + e for e in errors) or "TAMAM")
    sys.exit(bool(errors))
