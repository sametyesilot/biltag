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


# Gövde kesitleri (önden arkaya): (y, yarı genişlik, alt z, üst z, köşe yarıçapı)
SECTIONS = [
    (2.27, .80, .40, .74, .12),
    (2.18, .90, .32, .88, .16),
    (1.95, .95, .29, .97, .18),
    (1.40, .965, .28, 1.02, .18),
    (.72, .97, .28, 1.08, .18),
    (-.6, .97, .28, 1.09, .18),
    (-1.55, .965, .28, 1.08, .18),
    (-1.95, .95, .29, 1.04, .18),
    (-2.17, .91, .33, .96, .16),
    (-2.26, .84, .42, .86, .12),
]
CABIN = (-1.5, .72)   # açık kabinin y aralığı


def loft(sections, m, n=6):
    """Yuvarlatılmış dikdörtgen kesitleri y boyunca birleştiren kapalı gövde."""
    bm = bmesh.new(); rings = []
    for y, hw, zb, zt, r in sections:
        pts = []
        for cx, cz, a0 in ((hw - r, zt - r, 0), (-hw + r, zt - r, PI / 2), (-hw + r, zb + r, PI), (hw - r, zb + r, 1.5 * PI)):
            for i in range(n + 1):
                a = a0 + (PI / 2) * i / n
                pts.append((cx + r * math.cos(a), y, cz + r * math.sin(a)))
        rings.append([bm.verts.new(p) for p in pts])
    k = len(rings[0])
    for p, q in zip(rings, rings[1:]):
        for i in range(k):
            bm.faces.new((p[i], p[(i + 1) % k], q[(i + 1) % k], q[i]))
    bm.faces.new(rings[0]); bm.faces.new(list(reversed(rings[-1])))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return lib._finish(bm, m, (0, 0, 0), (0, 0, 0), uv=None, smooth=50)


def carve(ob, size, loc):
    """Gövdeden kutu şeklinde boşluk oyar (açık kabin)."""
    import bpy
    me = bpy.data.meshes.new("cut"); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts); bmesh.ops.translate(bm, vec=loc, verts=bm.verts); bm.to_mesh(me); bm.free()
    cut = bpy.data.objects.new("cut", me); bpy.context.scene.collection.objects.link(cut)
    mod = ob.modifiers.new("cabin", "BOOLEAN"); mod.operation = "DIFFERENCE"; mod.object = cut; mod.solver = "EXACT"
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
    new = bpy.data.meshes.new_from_object(ev); ob.modifiers.clear(); ob.data = new
    bpy.data.objects.remove(cut)


def body_shell(paint, dark, chrome):
    body = loft(SECTIONS, paint)
    # Kabini üstten oy: yan duvarlar (omuz çizgisi) kalır
    carve(body, (2 * .84, CABIN[1] - CABIN[0], 1.0), (0, (CABIN[0] + CABIN[1]) / 2, .62 + .5))
    # Omuz çizgisi boyunca krom şerit
    for s in (-1, 1):
        tube([(s * .93, CABIN[1], 1.085), (s * .935, -.4, 1.095), (s * .93, CABIN[0], 1.085)], .012, chrome)
    # Siyah alt kaplama ve yan marşpiyel
    for s in (-1, 1):
        box((.06, 2.0, .16), (s * .965, 0, .38), dark, bevel=.03)
    box((1.7, .5, .14), (0, 2.1, .36), dark, bevel=.04)
    box((1.7, .45, .16), (0, -2.08, .38), dark, bevel=.04)
    # Köşeli çamurluk kemerleri (Togg'un kaslı duruşu)
    for y in (WB, -WB):
        for s in (-1, 1):
            tube([(s * .975, y + math.cos(t) * (WR + .08), WR + math.sin(t) * (WR + .08)) for t in [PI * (.02 + .96 * i / 18) for i in range(19)]], .055, dark, seg=8)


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
    fy = 2.26
    # Geniş trapez ızgara: farların arasını tamamen doldurur
    box((1.56, .06, .42), (0, fy + .005, .63), dark, bevel=.03)
    tube([(-.8, fy + .04, .84), (.8, fy + .04, .84), (.68, fy + .04, .42), (-.68, fy + .04, .42)], .018, chrome, closed=True)
    for i in range(21):
        x = -.72 + i * (1.44 / 20); h = .34 - abs(x) * .06
        box((.022, .03, h), (x, fy + .045, .63), chrome, bevel=.007)
    # İnce LED farlar ızgaranın üst köşelerinden yanlara uzanır
    for s in (-1, 1):
        tube([(s * .55, fy - .02, .86), (s * .8, fy - .05, .86), (s * .9, fy - .2, .84)], .022, light)
        tube([(s * .66, fy - .02, .44), (s * .82, fy - .1, .47), (s * .88, fy - .26, .55)], .014, chrome)   # alt krom bumerang
    box((1.3, .08, .1), (0, fy - .06, .35), dark, bevel=.03)                                            # alt hava girişi
    box((.5, .02, .11), (0, fy + .01, .35), mat("plate", "#f4f4f4", .4), bevel=.01)
    box((.08, .02, .08), (0, fy - .02, .9), chrome, rot=(0, PI / 4, 0), bevel=.005)                    # elmas logo


def rear(dark, tail):
    ry = -2.25
    tube([(-.84, ry + .06, .9), (.84, ry + .06, .9)], .028, tail)                      # boydan stop lambası
    for s in (-1, 1):
        tube([(s * .84, ry + .06, .9), (s * .92, ry + .3, .92)], .026, tail)             # yanlara dönen uçlar
    box((.5, .02, .11), (0, ry - .01, .62), mat("plate", "#f4f4f4", .4), bevel=.01)


def cabin(dark, glass, leather, trim):
    # Ön cam: siyah çerçeve + eğimli cam (tavan yok)
    tube([(-.86, .74, 1.09), (-.78, .36, 1.6), (.78, .36, 1.6), (.86, .74, 1.09)], .032, dark)
    box((1.6, .6, .015), (0, .55, 1.345), glass, rot=(-.9, 0, 0), bevel=0)
    # Taban, gösterge paneli, direksiyon
    box((1.66, 2.2, .06), (0, -.4, .62), dark, bevel=.02)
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
        box((.04, 2.1, .3), (s * .83, -.4, .9), trim, bevel=.02)


def mirrors(paint, dark):
    for s in (-1, 1):
        tube([(s * .9, .64, 1.1), (s * 1.02, .6, 1.14)], .015, dark)
        box((.16, .08, .1), (s * 1.07, .59, 1.16), paint, bevel=.035, seg=3)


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
    body_shell(paint, dark, chrome); wheels(dark, rim, rim2); front(chrome, dark, light, paint); rear(dark, tail)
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
