"""blender/slots/*.json -> content/areas/*.json: slot konum, dönüş, accepts ve replaces alanlarını işler.
python3 blender/sync_slots.py [--check]   (--check: yazmaz, fark varsa hata kodu döner)"""
import json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent; check = "--check" in sys.argv; bad = 0
KEYS = ("position", "rotation", "accepts", "replaces")
for f in sorted((ROOT / "blender/slots").glob("*.json")):
    g = ROOT / "content/areas" / f.name; raw = g.read_text(); area = json.loads(raw); src = {s["id"]: s for s in json.loads(f.read_text())["slots"]}
    old = {s["id"]: s for s in area["slots"]}; lost = set(old) - set(src); fark = []
    if lost:
        sys.exit(f"HATA {f.stem}: içerikteki slot Blender'da yok: {sorted(lost)}")
    area["slots"] = [{"id": i, **{k: src[i][k] for k in KEYS if k in src[i]}} for i in [*old, *(i for i in src if i not in old)]]
    for s in area["slots"]:
        o = old.get(s["id"], {}); d = [k for k in KEYS if o.get(k) != s.get(k)]
        if d:
            fark.append(s["id"]); extra = (set(o.get("accepts", [])) ^ set(s["accepts"])); print(f"{f.stem:9} {s['id']:20} {','.join(d)}", f"accepts±{sorted(extra)}" if extra else "", "" if o else "YENİ")
    orphan = [i["id"] for i in area["items"] if not any(i["category"] in s["accepts"] for s in area["slots"])]
    if orphan:
        print(f"HATA {f.stem}: hiçbir slota uymayan eşya: {orphan}")
    bad += bool(fark) + bool(orphan)
    if not check and fark:
        g.write_text(json.dumps(area, indent=2, ensure_ascii=False) + "\n")
sys.exit(1 if check and bad else 0)
