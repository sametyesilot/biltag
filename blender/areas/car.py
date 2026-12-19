"""Araba alanı: akşam şehir sokağı, ortada üstü açık beyaz Togg (önü -Z, sürücü solda).
blender -b --python blender/areas/car.py"""
import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import lib
from lib import *
from shared import move

# vehicles/togg.py içindeki gövde fonksiyonlarını dışa aktarma kısmı çalışmadan al
_src = (Path(__file__).resolve().parent.parent / "vehicles/togg.py").read_text().split("\nargs = sys.argv")[0]
T = {"__file__": str(Path(__file__).resolve().parent.parent / "vehicles/togg.py")}; exec(compile(_src, "togg.py", "exec"), T)

K, X0 = .85, .35            # araç ölçeği (4 m alana sığsın), yanal konum
S = lambda x, y, z: (X0 + x * K, y * K, z * K)


def cabin(dark, glass, leather, trim, chrome):
    tube([(-.86, .74, 1.09), (-.78, .36, 1.6), (.78, .36, 1.6), (.86, .74, 1.09)], .032, dark)
    box((1.6, .6, .015), (0, .55, 1.345), glass, rot=(-.9, 0, 0), bevel=0)
    box((1.66, 2.2, .06), (0, -.4, .62), dark, bevel=.02)
    box((T["W"] - .3, .42, .26), (0, .86, .95), dark, bevel=.06)                                        # gösterge paneli, üstü z 1.08
    box((.5, .02, .16), (.05, .66, 1.06), mat("screen", "#1b2433", .2, emit=.6), rot=(-.4, 0, 0), bevel=.01)
    box((.3, .02, .1), (-.42, .67, 1.07), mat("cluster", "#16202c", .2, emit=.5), rot=(-.5, 0, 0), bevel=.01)
    tube([(-.42 + .17 * math.cos(a), .55 + .02 * math.sin(a), 1.0 + .17 * math.sin(a)) for a in [i * PI / 12 for i in range(24)]], .02, dark, closed=True)
    tube([(-.42, .55, 1.0), (-.42, .72, .92)], .025, dark)
    for x in (-.42, .42):
        box((.5, .5, .12), (x, -.25, .62), leather, bevel=.04, seg=3)
        box((.5, .12, .62), (x, -.52, .95), leather, rot=(-.18, 0, 0), bevel=.05, seg=3)
        box((.26, .1, .14), (x, -.6, 1.33), leather, rot=(-.18, 0, 0), bevel=.04, seg=3)
    box((1.5, .5, .12), (0, -1.12, .64), leather, bevel=.04, seg=3)
    box((1.5, .12, .5), (0, -1.38, .92), leather, rot=(-.15, 0, 0), bevel=.05, seg=3)
    box((.18, .8, .22), (0, -.05, .66), dark, bevel=.04)
    for s in (-1, 1):
        box((.04, 2.1, .3), (s * .83, -.4, .9), trim, bevel=.02)
    # dikiz aynası (ön cam üst çerçevesinden sarkar)
    tube([(0, .37, 1.6), (0, .34, 1.52)], .01, dark); box((.24, .03, .07), (0, .33, 1.49), dark, bevel=.015)
    # arka güverte: bagaj ızgarası
    box((1.3, .62, .04), (0, -1.86, 1.1), dark, bevel=.01)
    for x in (-.6, .6):
        tube([(x, -1.56, 1.12), (x, -2.16, 1.12)], .012, chrome)


def rack(chrome, dark):
    """Tavan çerçevesi: ön cam üstünden ve koltuk arkasından yükselen iki kemer + iki boyuna bar."""
    zt = 1.62 / K
    for y, z0 in ((.33, 1.6), (-.86, 1.09)):
        tube([(-.82, y, z0), (-.8, y, zt), (.8, y, zt), (.82, y, z0)], .024, dark)
    for x in (-.55, .55):
        tube([(x, .4, zt + .03), (x, -.95, zt + .03)], .018, chrome)
    for y in (-.2 - .35 / K, -.2, -.2 + .35 / K):                      # çapraz taşıyıcı barlar (eşyaların bastığı yüzey)
        box((1.2, .05, .03), (0, y, zt + .063), dark, bevel=.008)


def car():
    paint = mat("paint_white", T["COLORS"]["white"], .22, .55, coat=1., plain=True)
    dark = mat("black", "#141519", .55, plain=True); chrome = mat("chrome", "#e3e6ea", .08, 1., plain=True)
    rim = mat("rim", "#c9ccd1", .18, 1., plain=True); rim2 = mat("rim2", "#2b2d32", .3, .8, plain=True)
    light = mat("led", "#ffffff", emit=4.); tail = mat("tail", "#ff1f2d", emit=3.); glass = mat("glass", "#9fb3c4", .02, alpha=.25)
    leather = mat("leather", "#e6dccb", .5, plain=True); trim = mat("trim", "#3a3633", .6, plain=True)
    n = mark()
    T["body_shell"](paint, dark, chrome); T["wheels"](dark, rim, rim2); T["front"](chrome, dark, light, paint); T["rear"](dark, tail)
    cabin(dark, glass, leather, trim, chrome); T["mirrors"](paint, dark); rack(chrome, dark)
    move(n, (X0, 0, 0), scale=K)
    ob = merge("togg_car", n); ms = ob.data.materials; pi = list(ms).index(paint)
    for i in [i for i, m in enumerate(ms) if m is None]:
        for f in ob.data.polygons:
            if f.material_index == i: f.material_index = pi
    for i in reversed([i for i, m in enumerate(ms) if m is None]): ms.pop(index=i)


reset()
road = mat("asphalt", rough=.92, tex=tex_plaster("#2f3237", 5, .22), scale=1.2); pave = mat("paving", rough=.85, tex=tex_grid("#9c978c", "#8f8a80", "#6e6a62", 4), scale=1.4, bump=2)
kerb = mat("kerb", "#c8c4b8", .8); line = mat("road_line", "#f0ead2", .8); yel = mat("line_yellow", "#e8b830", .8)
brick = mat("brick", rough=.9, tex=tex_brick("#5e3a30", "#7f4f3e", "#a99c8c"), scale=.9, bump=3); steel = mat("steel", "#3d434a", .45, .7)
lit = mat("window_lit", "#ffd28a", .3, emit=1.6); dim = mat("window_dim", "#4d6a86", .2, emit=.35); frame_m = mat("window_frame", "#2a2c30", .6)
sky = mat("evening_sky", tex=tex_sky("#2b3566", "#f0905a", "#3b3a4e", 47, 1024), emit=.9, rough=1)
# zemin: yol (x -1..2), kaldırım (x -2..-1, 12 cm yüksek)
box((3.0, 4, .1), (.5, 0, -.05), road, bevel=0); box((1.0, 4, .12), (-1.5, 0, .06), pave, bevel=0); box((.1, 4, .14), (-1.0, 0, .07), kerb, bevel=.01)
for i in range(4):
    box((.08, .55, .003), (1.75, -1.5 + i, .0015), line, bevel=0)
box((.08, 4, .003), (-.82, 0, .0015), yel, bevel=0)
# arka fon ve sol cephe (x = -2)
box((4, .1, 3.0), (0, 2.05, 1.5), mat("backdrop", "#3b3a4e", 1), bevel=0); panel(4, 2.9, (0, 1.995, 1.45), sky)
box((.1, 4.1, 3.0), (-2.05, .05, 1.5), brick, bevel=0)
n = mark()
for y, w in ((-1.2, lit), (.1, dim), (1.3, lit)):
    box((.04, .9, 1.1), (-1.99, y, 1.75), frame_m, bevel=.01); box((.02, .8, 1.0), (-1.965, y, 1.75), w, bevel=0); box((.02, .02, 1.0), (-1.955, y, 1.75), frame_m, bevel=0)
    box((.1, 1.0, .05), (-1.95, y, 1.17), frame_m, bevel=.005)
box((.06, 4, .2), (-1.97, 0, .22), mat("plinth", "#3c3a38", .8), bevel=.01)
merge("facade", n)
n = mark()                                                  # sokak lambası
cyl(.05, .04, (-1.75, 1.45, .12), steel, seg=16); cyl(.035, 2.8, (-1.75, 1.45, .12), steel, seg=16)
tube([(-1.75, 1.45, 2.9), (-1.5, 1.45, 3.0), (-1.25, 1.45, 2.95)], .025, steel)
box((.3, .14, .06), (-1.25, 1.45, 2.9), steel, bevel=.02); box((.24, .1, .01), (-1.25, 1.45, 2.865), mat("lamp", "#ffe0a8", emit=6), bevel=0)
merge("street_lamp", n)
car()

# slotlar (Blender ekseni)
DASH = 1.08 * K
slot("dash-center", S(.12, .95, 1.08), ["dashboard"])
slot("dash-left", S(-.7, .95, 1.08), ["dashboard"])
slot("mirror", S(0, .33, 1.455), ["hanging"])
slot("roof", (X0, -.2 * K, 1.62 + .078 * K), ["roof"])
slot("trunk", S(0, -1.86, 1.12), ["cargo"])
slot("passenger-seat", S(.42, -.17, .68), ["seat"], yaw=PI)
slot("roadside", (-1.5, -.3, .12), ["roadside"])
marker("seat", S(-.42, -.27, .68)); marker("camera1p", (X0 - .42 * K, -.1, 1.16))
export_area("car")
