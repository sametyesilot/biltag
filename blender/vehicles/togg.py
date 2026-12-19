"""Togg tarzı kompakt SUV, üstü açık (cabrio). Ana sayfadaki trafik sahnesi için.
Çalıştır: blender -b --python blender/vehicles/togg.py [-- --render çıktı.png]
Eksen (lib.py): +Z yukarı. Aracın önü +Y (glTF'te -Z), sürücü solda (-X).
Çıktı: public/models/vehicles/togg-<renk>.glb"""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import lib
from lib import *

COLORS = {"red": "#b3122a", "white": "#ecebe7", "black": "#17181c", "blue": "#2a4f9e", "grey": "#7d828b"}

W, L = 1.9, 4.45          # genişlik, uzunluk
WB = 1.42                  # aks yarı mesafesi
TR = .82                   # tekerlek yanal konumu
WR = .4                   # tekerlek yarıçapı


def body_shell(paint, dark):
    # Alt gövde: yuvarlatılmış ana hacim
    box((W, L, .6), (0, 0, .66), paint, bevel=.16, seg=5)
    # Kaput (öne doğru hafif eğimli) ve arka güverte
    box((W - .06, 1.32, .16), (0, 1.5, .98), paint, rot=(-.07, 0, 0), bevel=.07, seg=4)
    box((W - .06, .95, .18), (0, -1.72, 1.0), paint, rot=(.05, 0, 0), bevel=.08, seg=4)
    # Açık kabinin yan duvarları (omuz çizgisi) ve arka koltuk arkası
    for s in (-1, 1):
        box((.13, 2.25, .22), (s * (W / 2 - .07), -.18, 1.02), paint, bevel=.05, seg=3)
    # Alt kaplama (siyah), yan marşpiyel
    box((W + .04, L - .3, .2), (0, 0, .32), dark, bevel=.06)
    for s in (-1, 1):
        box((.04, 2.1, .1), (s * (W / 2 + .01), 0, .42), dark, bevel=.02)
    # Çamurluk kemerleri: tekerleğin üstünü saran siyah yay (jantı örtmez)
    for y in (WB, -WB):
        for s in (-1, 1):
            tube([(s * (W / 2 + .015), y + math.cos(t) * (WR + .07), WR + math.sin(t) * (WR + .07)) for t in [PI * (.05 + .9 * i / 16) for i in range(17)]], .05, dark, seg=8)


def wheels(dark, rim, rim2):
    for y in (WB, -WB):
        for s in (-1, 1):
            x = s * TR
            cyl(WR, .27, (x - s * .135, y, WR), dark, seg=40, rot=(0, s * PI / 2, 0), bevel=.06)   # lastik
            cyl(.27, .015, (x + s * .136, y, WR), rim2, seg=36, rot=(0, s * PI / 2, 0))            # koyu jant zemini
            tube([(x + s * .152, y + math.cos(t) * .255, WR + math.sin(t) * .255) for t in [i * PI / 18 for i in range(36)]], .014, rim, closed=True)  # jant dudağı (halka)
            for k in range(10):                                                                     # çok kollu, iki tonlu jant
                a = k * PI / 5
                box((.012, .21, .036), (x + s * .158, y + math.cos(a) * .125, WR + math.sin(a) * .125), rim, rot=(a, 0, 0), bevel=.005)
            cyl(.055, .03, (x + s * .15, y, WR), rim, seg=20, rot=(0, s * PI / 2, 0))


def front(chrome, dark, light, paint):
    fy = L / 2 + .01
    # Siyah ızgara zemini + krom çerçeve + dikey krom çubuklar (Togg'un imza ızgarası)
    box((1.28, .04, .42), (0, fy, .64), dark, bevel=.02)
    tube([(-.66, fy + .02, .86), (.66, fy + .02, .86), (.6, fy + .02, .42), (-.6, fy + .02, .42)], .018, chrome, closed=True)
    for i in range(17):
        x = -.58 + i * (1.16 / 16)
        box((.028, .03, .38), (x, fy + .03, .64), chrome, bevel=.008)
    # İnce LED farlar ve altta bumerang gündüz ışıkları
    for s in (-1, 1):
        box((.42, .05, .05), (s * .66, fy - .02, .9), light, rot=(0, 0, s * -.12), bevel=.015)
        tube([(s * .62, fy, .5), (s * .82, fy - .06, .5), (s * .88, fy - .14, .6)], .016, chrome)
    # Alt hava girişi, plaka yeri
    box((1.4, .06, .14), (0, fy - .02, .36), dark, bevel=.03)
    box((.52, .02, .12), (0, fy + .02, .36), mat("plate", "#f4f4f4", .4), bevel=.01)
    # Kaput önündeki elmas logo
    box((.09, .02, .09), (0, fy + .02, .92), chrome, rot=(0, PI / 4, 0), bevel=.006)


def rear(dark, tail):
    ry = -L / 2 - .01
    box((W - .2, .04, .06), (0, ry, .92), tail, bevel=.015)       # boydan stop lambası
    box((W - .1, .08, .2), (0, ry + .01, .42), dark, bevel=.04)    # tampon
    box((.52, .02, .12), (0, ry - .02, .62), mat("plate", "#f4f4f4", .4), bevel=.01)


def cabin(dark, glass, leather, trim):
    # Ön cam: siyah çerçeve + eğimli cam (tavan yok)
    tube([(-.82, .72, 1.08), (-.76, .42, 1.62), (.76, .42, 1.62), (.82, .72, 1.08)], .03, dark)
    box((1.56, .52, .015), (0, .57, 1.34), glass, rot=(-.95, 0, 0), bevel=0)
    # Taban, gösterge paneli, direksiyon
    box((W - .3, 2.2, .06), (0, -.2, .5), dark, bevel=.02)
    box((W - .3, .42, .26), (0, .86, .95), dark, bevel=.06)
    box((1.2, .02, .16), (-.12, .66, 1.06), mat("screen", "#1b2433", .2, emit=.6), rot=(-.4, 0, 0), bevel=.01)
    tube([(-.42 + .17 * math.cos(a), .55 + .02 * math.sin(a), 1.0 + .17 * math.sin(a)) for a in [i * PI / 12 for i in range(24)]], .02, dark, closed=True)
    tube([(-.42, .55, 1.0), (-.42, .72, .92)], .025, dark)
    # Koltuklar: iki ön, bir arka sıra (açık bej deri, Togg iç mekânı gibi)
    for x in (-.42, .42):
        box((.5, .5, .12), (x, -.25, .62), leather, bevel=.04, seg=3)
        box((.5, .12, .62), (x, -.52, .95), leather, rot=(-.18, 0, 0), bevel=.05, seg=3)
        box((.26, .1, .14), (x, -.6, 1.33), leather, rot=(-.18, 0, 0), bevel=.04, seg=3)
    box((1.5, .5, .12), (0, -1.12, .64), leather, bevel=.04, seg=3)
    box((1.5, .12, .5), (0, -1.38, .92), leather, rot=(-.15, 0, 0), bevel=.05, seg=3)
    # Orta konsol, kapı içi kaplama
    box((.18, .8, .22), (0, -.05, .66), dark, bevel=.04)
    for s in (-1, 1):
        box((.04, 1.9, .3), (s * (W / 2 - .15), -.2, .86), trim, bevel=.02)


def mirrors(paint, dark):
    for s in (-1, 1):
        tube([(s * .82, .62, 1.08), (s * .98, .58, 1.12)], .015, dark)
        box((.16, .08, .1), (s * 1.03, .57, 1.14), paint, bevel=.035, seg=3)


def build(color):
    reset()
    paint = mat(f"paint_{color}", COLORS[color], .22, .55, coat=1., plain=True)
    dark = mat("black", "#141519", .55, plain=True)
    chrome = mat("chrome", "#e3e6ea", .08, 1., plain=True)
    rim = mat("rim", "#c9ccd1", .18, 1., plain=True)
    rim2 = mat("rim2", "#2b2d32", .3, .8, plain=True)
    light = mat("led", "#ffffff", emit=4.)
    tail = mat("tail", "#ff1f2d", emit=3.)
    glass = mat("glass", "#9fb3c4", .02, alpha=.25)
    leather = mat("leather", "#e6dccb", .5, plain=True)
    trim = mat("trim", "#3a3633", .6, plain=True)
    body_shell(paint, dark); wheels(dark, rim, rim2); front(chrome, dark, light, paint); rear(dark, tail)
    cabin(dark, glass, leather, trim); mirrors(paint, dark)
    merge(f"togg_{color}")
    return paint


def render(path):
    import bpy
    sc = bpy.context.scene
    sc.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items] else "BLENDER_EEVEE"
    sc.render.resolution_x, sc.render.resolution_y = 1100, 760
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (.75, .8, .9, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .9
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
    cam.location = (4.6, 5.4, 2.7); cam.rotation_euler = Euler((math.radians(70), 0, math.radians(140)))
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN")); sun.data.energy = 4; sun.rotation_euler = Euler((.7, .2, .8)); sc.collection.objects.link(sun)
    floor = bpy.data.meshes.new("f"); bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=20); bm.to_mesh(floor)
    fo = bpy.data.objects.new("floor", floor); sc.collection.objects.link(fo)
    fo.data.materials.append(mat("ground", "#d8d2c8", .8, plain=True))
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)


args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
if "--render" in args:
    build("red")
    render(args[args.index("--render") + 1])
else:
    for c in COLORS:
        build(c)
        lib._export(MODELS / f"vehicles/togg-{c}.glb")
