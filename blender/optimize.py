"""Dışa aktarılan varlıkları küçültür; üretimden sonra son adım. python3 blender/optimize.py   (Pillow ister)
Küçük resimler ayrı: node blender/optimize_png.mjs
GLB: gömülü dokular yeniden sıkıştırılır (eşya ≤ 512 px, alan ≤ 1024 px), geometriye dokunulmaz.
İşlenen dosya işaretlenir, ikinci kez çalıştırmak kaliteyi düşürmez."""
import io, json, struct
from pathlib import Path
from PIL import Image

MODELS = Path(__file__).resolve().parent.parent / "public/models"


def glb(path):
    d = path.read_bytes(); n = struct.unpack("<I", d[12:16])[0]; g = json.loads(d[20:20 + n]); b = d[28 + n:]
    if g["asset"].get("extras", {}).get("optimized") or not g.get("images"):
        return 0
    area = "areas" in path.parts; role = {}
    src = lambda t: (lambda x: x.get("extensions", {}).get("EXT_texture_webp", x).get("source"))(g["textures"][t["index"]])
    for m in g["materials"]:
        p = m.get("pbrMetallicRoughness", {})
        for t, r in ((p.get("metallicRoughnessTexture"), "data"), (m.get("occlusionTexture"), "data"), (m.get("normalTexture"), "normal")):
            if t:
                role[src(t)] = r
    new = {}
    for i, im in enumerate(g["images"]):
        v = g["bufferViews"][im["bufferView"]]; raw = b[v.get("byteOffset", 0):][:v["byteLength"]]; x = Image.open(io.BytesIO(raw)); r = role.get(i, "color")
        cap = (512 if r == "data" else 1024) if area else (256 if r == "data" else 512)
        if len(raw) < 12000 or x.format != "WEBP":
            continue
        if max(x.size) > cap:
            x = x.resize([max(1, s * cap // max(x.size)) for s in x.size], Image.LANCZOS)
        o = io.BytesIO(); x.save(o, "WEBP", quality={"color": 76, "normal": 72, "data": 60}[r], method=6)
        if len(o.getvalue()) < .9 * len(raw):
            new[im["bufferView"]] = o.getvalue()
    out = bytearray()
    for k, v in enumerate(g["bufferViews"]):
        x = new.get(k) or b[v.get("byteOffset", 0):][:v["byteLength"]]
        out += b"\0" * (-len(out) % 4); v["byteOffset"], v["byteLength"] = len(out), len(x); out += x
    out += b"\0" * (-len(out) % 4); g["buffers"][0]["byteLength"] = len(out); g["asset"].setdefault("extras", {})["optimized"] = True
    j = json.dumps(g, separators=(",", ":"), ensure_ascii=False).encode(); j += b" " * (-len(j) % 4)
    path.write_bytes(struct.pack("<4sII", b"glTF", 2, 28 + len(j) + len(out)) + struct.pack("<I4s", len(j), b"JSON") + j + struct.pack("<I4s", len(out), b"BIN\0") + out)
    return len(d) - path.stat().st_size


for pat, f in (("*.glb", glb),):
    L = sorted(MODELS.rglob(pat)); saved = sum(map(f, L)); now = sum(p.stat().st_size for p in L)
    print(f"{pat}: {len(L)} dosya, {(now + saved) / 1e6:.1f} -> {now / 1e6:.1f} MB")
