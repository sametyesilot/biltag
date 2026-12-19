"""Poly Haven (CC0) dokularını ve modellerini indirir; dosyalar git'e girmez, tekrar çalıştırılınca eksikleri tamamlar.
python3 blender/fetch.py            -> TEXTURES + MODELS listesinin tamamı
python3 blender/fetch.py tex a b    -> yalnız verilen dokular · python3 blender/fetch.py model a b"""
import json, sys, urllib.request, hashlib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent
API = "https://api.polyhaven.com/files/"
TEXTURES = """oak_veneer_01 walnut_veneer wood_floor rough_linen poly_wool_herringbone painted_plaster_wall beige_wall_001 clean_asphalt red_brick_03 leather_white""".split()
MODELS = """painted_wooden_chair_01 painted_wooden_chair_02 desk_lamp_arm_01 potted_plant_04 potted_plant_02 potted_plant_01 standing_picture_frame_01 wall_clock
hanging_industrial_lamp modern_ceiling_lamp_01 mid_century_lounge_chair dining_chair_02 book_encyclopedia_set_01 Chandelier_03 fern_02
calathea_orbifolia_01 wooden_cutting_board food_apple_01 lemon food_lime_01 bananas yellow_onion brass_pot_01 brass_pot_02 brass_pan_01 sofa_02
croissant carrot_cake SchoolChair_01 SchoolDesk_01 industrial_microscope CashRegister_01 planter_box_01 street_lamp_01 metal_trash_can""".split()
HDRIS = ["lebombo", "potsdamer_platz", "kiara_1_dawn", "venice_sunset", "dikhololo_night"]      # drei preset'leriyle aynı


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "asset-fetch"}), timeout=60) as r:
        return r.read()


def save(entry, path):
    if path.exists():
        return 0
    data = get(entry["url"])
    assert hashlib.md5(data).hexdigest() == entry["md5"], f"bozuk indirme: {path.name}"
    path.parent.mkdir(parents=True, exist_ok=True); path.write_bytes(data)
    return len(data)


def texture(slug):
    d = ROOT / "textures"
    if all((d / f"{slug}_{k}.jpg").exists() for k in ("diff", "nor", "rough")):
        return 0
    f = json.loads(get(API + slug)); col = next(k for k in f if k.lower() in ("diffuse", "col_1", "col1", "coll1"))
    return sum(save(f[k]["1k"]["jpg"], d / f"{slug}_{n}.jpg") for k, n in ((col, "diff"), ("nor_gl", "nor"), ("Rough", "rough")))


def model(slug):
    d = ROOT / "models" / slug
    if (d / f"{slug}.gltf").exists():
        return 0
    g = json.loads(get(API + slug))["gltf"]["1k"]["gltf"]
    n = sum(save(e, d / p) for p, e in g.get("include", {}).items() if ".." not in p)
    return n + save(g, d / f"{slug}.gltf")


def hdri(slug):
    return save(json.loads(get(API + slug))["hdri"]["1k"]["hdr"], ROOT / "hdri" / f"{slug}.hdr")


if __name__ == "__main__":
    kind, *names = sys.argv[1:] or ["all"]
    jobs = [(texture, s) for s in (names if kind == "tex" else TEXTURES if kind == "all" else [])]
    jobs += [(model, s) for s in (names if kind == "model" else MODELS if kind == "all" else [])]
    jobs += [(hdri, s) for s in (names if kind == "hdri" else HDRIS if kind == "all" else [])]

    def run(j):
        try:
            return j[0](j[1])
        except Exception as e:
            print("HATA", j[1], repr(e)[:150]); return 0
    with ThreadPoolExecutor(6) as ex:
        n = sum(ex.map(run, jobs))
    print(len(jobs), "varlık,", n // 2 ** 20, "MB indirildi")
