import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from lib import *

from shared import *

WOOD = lambda: mat("mahogany", rough=.38, tex=tex_wood("#45210f", "#7e4526", 43, n=256), scale=.7)
BRASS = lambda: mat("brass", "#c79a4b", .28, 1)


def reading_lamp():
    b = BRASS()
    lathe([(0, 0), (.085, 0), (.088, .01), (.07, .02), (.02, .03), (.012, .05), (.011, .3), (.016, .31), (0, .315)], (0, 0, 0), b, 28)
    tube(arc((0, 0, .3), .075, 0, 180, 14), .004, b, seg=6)
    bm = bmesh.new(); rows = []                             # yeşil bankacı abajuru
    for i in range(13):
        a = PI * i / 12; rows.append([bm.verts.new((x, -.075 * math.cos(a), .3 + .06 * math.sin(a) * (1 - .12 * (abs(x) > .12)))) for x in (-.14, -.12, .12, .14)])
    for p, q in zip(rows, rows[1:]):
        for k in range(3):
            bm.faces.new((p[k], p[k + 1], q[k + 1], q[k]))
    from lib import _finish
    _finish(bm, mat("green_glass", "#14694a", .12, coat=1, emit=.25), (0, 0, 0), (0, 0, 0), smooth=70)
    cyl(.014, .2, (-.1, 0, .318), mat("tube", "#ffe9b8", .4, emit=5), seg=14, rot=(0, PI / 2, 0))
    tube([(.05, -.02, .29), (.05, -.02, .2)], .0015, b, seg=5); sphere(.006, (.05, -.02, .197), b, seg=8, rings=6)


def open_book():
    box((.36, .25, .006), (0, 0, .003), mat("cover", "#7a2630", .55), bevel=.002)
    im = canvas(256, 384, "#f3ead3"); rng = np.random.default_rng(4)
    for c0 in (24, 212):
        for r in range(17):
            if r in (5, 11):
                continue
            x = c0
            while x < c0 + 135:
                w = int(rng.integers(6, 22)); im[222 - r * 12:226 - r * 12, x:min(x + w, c0 + 148)] = rgb("#5b5347"); x += w + 5
    bm = bmesh.new(); L = bm.loops.layers.uv.verify(); rows = []
    for i in range(25):
        u = i / 24; d = abs(u - .5) * 2; rows.append([bm.verts.new(((u - .5) * .34, y, .007 + .026 * math.sin(PI * min(1, d * .93 + .04)) ** .6 * (1 - .45 * d))) for y in (-.115, .115)])
    for i, (p, q) in enumerate(zip(rows, rows[1:])):
        f = bm.faces.new((p[0], q[0], q[1], p[1]))
        for l, uv in zip(f.loops, ((i / 24, 0), ((i + 1) / 24, 0), ((i + 1) / 24, 1), (i / 24, 1))):
            l[L].uv = uv
    from lib import _finish
    _finish(bm, mat("page_print", tex=im, rough=.9), (0, 0, 0), (0, 0, 0), uv=None, smooth=60)
    for s in (-1, 1):
        box((.16, .228, .012), (s * .086, 0, .012), mat("pages", "#e9dfc6", .9), bevel=.001, seg=1)
    tube([(.0, .11, .016), (.004, -.1, .018), (.01, -.14, .008)], .002, mat("ribbon", "#d1a43c", .6), seg=5)


def globe():
    b, n = BRASS(), 384
    im = earth(n, ("#2c6f94", "#4fa0b8"), ("#6f9a4f", "#d8bd7c"), "#e9dcae")
    lathe([(0, 0), (.085, 0), (.085, .012), (.05, .025), (.018, .04), (.014, .08), (0, .08)], (0, 0, 0), WOOD(), 28)
    bm = bmesh.new(); bm.loops.layers.uv.verify(); bmesh.ops.create_uvsphere(bm, u_segments=36, v_segments=20, radius=.12, calc_uvs=True)
    from lib import _finish
    _finish(bm, mat("earth", tex=np.clip(im, 0, 1), rough=.35), (0, 0, .225), (0, .41, 0), uv=None, smooth=80)
    tube(arc((0, 0, .225), .134, -113, 67, 22), .005, b, seg=8)
    for s in (-1, 1):
        sphere(.008, (s * .134 * math.sin(.41), 0, .225 + s * .134 * math.cos(.41)), b, seg=10, rings=6)


def world_map():
    im = earth(512, ("#cfe0d8", "#b9d2cc"), ("#d9b777", "#a9b577"), "#6b5535")[40:490]
    framed(1.3, .6, im, WOOD(), t=.045)
    text("WORLD MAP", .05, (0, -.016, -.265), mat("print", "#4a3217", .7), depth=.001)


def library_clock():
    clock(.18, WOOD(), "#f1e6cb")
    tube(arc((0, -.036, 0), .163, 0, 345, 36), .004, BRASS(), seg=6, closed=True)


def armchair():
    f, w = mat("velvet", rough=.8, tex=tex_fabric("#8a3b2e"), scale=.15), WOOD()
    for x in (-.28, .28):
        for y in (-.26, .28):
            lathe([(0, 0), (.015, 0), (.026, .14), (0, .14)], (x, y, 0), w, 12)
    box((.7, .68, .16), (0, 0, .22), f, bevel=.04, seg=4); box((.5, .56, .14), (0, -.06, .36), f, bevel=.055, seg=5)
    box((.64, .16, .72), (0, .29, .64), f, rot=(-.15, 0, 0), bevel=.07, seg=5)
    for s in (-1, 1):
        box((.13, .62, .34), (s * .31, -.02, .41), f, bevel=.055, seg=5)
        box((.09, .22, .36), (s * .31, .24, .76), f, rot=(-.15, 0, s * .12), bevel=.042, seg=4)
    for x in (-.15, 0, .15):
        for z in (.62, .78):
            sphere(.011, (x, .2 + (z - .62) * .15, z), BRASS(), seg=8, rings=6)
    box((.34, .12, .26), (0, .1, .55), mat("cushion", rough=.9, tex=tex_fabric("#d8a24a"), scale=.1), rot=(-.25, 0, 0), bevel=.055, seg=4)


def ladder():
    w, b = WOOD(), BRASS()
    for s in (-1, 1):
        tube([(s * .22, -.28, .03), (s * .2, .28, 2.0)], .02, w); cyl(.03, .025, (s * .22 - .0125, -.28, .03), b, seg=16, rot=(0, PI / 2, 0))
        tube([(s * .2, .27, 1.95), (s * .2, .32, 2.02), (s * .2, .36, 1.97)], .008, b)
    for i in range(6):
        t = (i + 1) / 7; box((.42, .09, .022), (0, -.28 + .56 * t, .03 + 1.97 * t), w)


def book_cart():
    w, k = WOOD(), mat("wheel", "#1c1c1e", .6)
    for s in (-1, 1):
        box((.025, .36, .78), (s * .36, 0, .5), w, bevel=.01)
        for y in (-.14, .14):
            cyl(.045, .025, (s * .36 - .0125, y, .045), k, seg=20, rot=(0, PI / 2, 0)); box((.02, .05, .05), (s * .36, y, .095), BRASS())
    for z in (.18, .55):
        box((.7, .34, .022), (0, 0, z), w); box((.7, .018, .05), (0, .165, z + .035), w)
    tube([(-.36, -.14, .9), (-.42, -.14, .92), (-.42, .14, .92), (-.36, .14, .9)], .01, BRASS())
    pal = ["#24506b", "#b5542f", "#d6a441", "#3d6b4f", "#77324a"]
    for z, n in ((.191, 15), (.561, 12)):
        x = -.33
        for i in range(n):
            t, h = random.uniform(.028, .046), random.uniform(.19, .27)
            if x + t > .33:
                break
            box((t - .001, .2, h), (x + t / 2, -.03, z + h / 2), mat(f"cover{i % 5}", pal[i % 5], .6), bevel=.003, seg=1); x += t


def persian_rug():
    H, W = 384, 576; y, x = np.mgrid[0:H, 0:W]; d = np.minimum(np.minimum(x, W - 1 - x), np.minimum(y, H - 1 - y))
    im = canvas(H, W, "#7c2327")
    for a, b, c in ((0, 10, "#1f2a44"), (10, 14, "#d9b36a"), (14, 50, "#27365a"), (50, 55, "#d9b36a")):
        im[(d >= a) & (d < b)] = rgb(c)
    motif = (np.sin(x * .26) * np.sin(y * .26)); im[(motif > .62) & (d > 18) & (d < 46)] = rgb("#e0c58d"); im[(motif > .86) & (d >= 60)] = rgb("#c98a4b")
    q = np.abs(x - W / 2) / 170 + np.abs(y - H / 2) / 110
    for k, c in ((1, "#d9b36a"), (.95, "#27365a"), (.62, "#d9b36a"), (.57, "#7c2327"), (.25, "#e0c58d")):
        im[q < k] = rgb(c)
    rug(2.4, 1.6, np.clip(im * (.85 + .25 * noise(576, .5, 4)[:H, :W, None]), 0, 1))
    for s in (-1, 1):
        for i in range(40):
            box((.05, .006, .004), (s * 1.222, -.78 + i * .04, .003), mat("fringe", "#e5d6b4", 1), bevel=0)


export_items("library", [
    ("persian-rug", "rug", "floor", persian_rug),
    ("classic-books", "books", "floor", lambda: books(.8, ["#5a1f1f", "#1f3a2c", "#23304f", "#6b4a1f"], .25, .33, gold=True, lean=False)),
    ("colorful-books", "books", "floor", lambda: books(.8, ["#e2603f", "#2f8f9d", "#f0b93a", "#5aa469", "#8f5aa8", "#f2ead8"], .2, .31)),
    ("encyclopedia-set", "books", "floor", lambda: books(.8, ["#1f2f55"], .3, .301, gold=True, lean=False)),
    ("reading-lamp", "reading-lamp", "floor", reading_lamp), ("open-book", "open-book", "floor", open_book), ("globe", "desk-decor", "floor", globe),
    ("world-map", "wall-decor", "wall", world_map), ("library-clock", "wall-decor", "wall", library_clock), ("armchair", "armchair", "floor", armchair),
    ("library-ladder", "furniture", "floor", ladder), ("book-cart", "furniture", "floor", book_cart)])
