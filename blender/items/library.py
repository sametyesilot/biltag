import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from lib import *

from shared import *
import lib

WOOD = lambda: mat("mahogany", rough=.38, tex=tex_wood("#45210f", "#7e4526", 43, n=256), scale=.7)
GOLD = lambda: mat("gold", "#e2ad45", .22, 1)
BRASS = lambda: mat("brass", "#c79a4b", .28, 1)


def banker_lamp():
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
    framed(.74, .34, im, WOOD(), t=.035)
    text("WORLD MAP", .03, (0, -.016, -.15), mat("print", "#4a3217", .7), depth=.001)


def library_clock():
    clock(.18, WOOD(), "#f1e6cb")
    tube(arc((0, -.036, 0), .163, 0, 345, 36), .004, BRASS(), seg=6, closed=True)


def armchair():
    f, w = mat("leather", "#7a3a22", .38, coat=.3), WOOD()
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


def library_chair(cushion=False):
    w, g = mat("oak", rough=.45, tex=tex_wood("#8a5a32", "#c08e5a", 71, n=256), scale=.6), mat("chair_green", "#2f5a48", .5)
    box((.45, .43, .035), (0, 0, .44), w, bevel=.012, seg=3); box((.4, .38, .03), (0, -.005, .468), g, bevel=.014, seg=3)
    for s in (-1, 1):
        box((.035, .035, .43), (s * .19, -.18, .215), w); box((.035, .035, .9), (s * .19, .2, .45), w); box((.02, .36, .025), (s * .19, .01, .18), w)
    for z, h in ((.86, .08), (.62, .04)):
        box((.36, .022, h), (0, .2, z), w, bevel=.008)
    for x in (-.11, -.037, .037, .11):
        box((.022, .012, .2), (x, .2, .73), w)
    if cushion:
        f = mat("cushion", rough=.95, tex=tex_fabric("#b5542f"), scale=.1)
        box((.42, .4, .075), (0, -.01, .51), f, bevel=.035, seg=4); box((.36, .07, .32), (0, .165, .74), f, rot=(-.06, 0, 0), bevel=.033, seg=4)
        for x in (-.09, .09):
            for z in (.67, .8):
                sphere(.009, (x, .128 + (z - .67) * .06, z), BRASS(), seg=8, rings=6)


def book_stack():
    page, foil, z = mat("pages", "#e9dfc6", .9), BRASS(), 0
    for i, (c, t, a) in enumerate((("#23304f", .042, .1), ("#8a3326", .034, -.22), ("#3d6b4f", .03, .3), ("#d6a441", .026, -.05))):
        w, d = .24 - i * .012, .17 - i * .008; n = mark(); m = mat(f"stack{i}", c, .5)
        for k in (.0025, t - .0025):
            box((w, d, .005), (0, 0, k), m, bevel=.0015, seg=1)
        box((w, .006, t), (0, -d / 2, t / 2), m, bevel=.002, seg=1); box((w - .012, d - .01, t - .01), (0, .003, t / 2), page, bevel=0)
        for x in (-.35, .35):
            box((.005, .0015, t * .8), (x * w, -d / 2 - .0032, t / 2), foil, bevel=0)
        spin(a, n)
        for ob in lib._parts[n:]:
            ob.data.transform(Matrix.Translation((0, 0, z)))
        z += t


def notebook_pen():
    im = canvas(384, 288, "#fbf7ea"); im[20::22] = rgb("#a9c3dd"); im[:, 44:46] = rgb("#e08a8a"); rng = np.random.default_rng(2)
    for r in range(4, 15):
        x = 56
        while x < 190 + rng.integers(0, 60):
            w = int(rng.integers(8, 26)); im[24 + r * 22:27 + r * 22, x:x + w] = rgb("#2c3a66"); x += w + 7
    box((.152, .212, .008), (0, 0, .004), mat("cover", "#2f6f73", .55), bevel=.002, seg=1); box((.146, .206, .004), (.001, 0, .0095), mat("pages", "#f1ead8", .9), bevel=0)
    panel(.146, .206, (.001, 0, .0118), mat("notes", tex=im, rough=.9), rot=FLAT)
    for i in range(14):
        tube(arc((-.073, -.095 + i * .0146, .008), .006, 0, 330, 8), .0009, mat("wire", "#c9ccd2", .25, 1), seg=4, closed=True)
    p, n = mat("pen", "#d0432f", .3, coat=.6), mark()
    cyl(.0045, .115, (0, 0, 0), p, seg=12, rot=(0, PI / 2, 0)); cyl(.0045, .014, (0, 0, 0), BRASS(), r2=.001, seg=12, rot=(0, -PI / 2, 0)); box((.035, .002, .002), (.095, 0, .0058), BRASS(), bevel=0)
    spin(1.2, n)
    for ob in lib._parts[n:]:
        ob.data.transform(Matrix.Translation((.095, -.07, .0046)))


def fern():
    pot(.06, .1, mat("ceramic", "#d9cdb8", .4, coat=.3)); g = mat("fern", "#3f7d3f", .6)
    for i in range(15):
        a = i * 2.4; L = random.uniform(.17, .23); p0 = random.uniform(.7, 1.35); p, pts = Vector((.015 * math.cos(a), .015 * math.sin(a), .088)), []
        for k in range(8):
            pts.append(p.copy()); p = p + Vector((math.cos(a) * math.cos(p0), math.sin(a) * math.cos(p0), math.sin(p0))) * L / 7; p0 -= .26
        tube(pts, .0014, g, seg=4)
        for k in range(1, 8):
            for s in (-1, 1):
                leaf(.042 * (1.15 - k * .1), .015, pts[k], g, yaw=a + s * 1.15, pitch=.1, droop=.4, seg=2)


def bookcase():
    w = WOOD()
    for s in (-1, 1):
        box((.03, .32, 1.95), (s * .46, 0, .975), w)
    box((.9, .012, 1.9), (0, .154, .975), w, bevel=0); box((.98, .35, .04), (0, -.005, 1.96), w, bevel=.01)
    pal = ["#5a1f1f", "#1f3a2c", "#23304f", "#b5542f", "#d6a441", "#6b4a1f"]
    for r in range(5):
        z = .07 + r * .375; box((.9, .31, .025), (0, 0, z), w); x, i = -.44, r * 2; end = .43 - (r % 3) * .13
        while True:
            t, h = random.uniform(.032, .055), random.uniform(.22, .31)
            if x + t > end:
                break
            box((t - .001, .2, h), (x + t / 2, -.03, z + .0125 + h / 2), mat(f"cover{i % 6}", pal[i % 6], .55), bevel=.003, seg=1); x += t; i += 1


def e_reader():
    b = mat("er_body", "#26282d", .5); im = canvas(400, 300, "#e6e4da"); rng = np.random.default_rng(9)
    im[345:358, 60:240] = rgb("#2b2b2b")
    for r in range(19):
        x = 24
        while x < 270:
            w = int(rng.integers(8, 30)); im[30 + r * 15:34 + r * 15, x:min(x + w, 276)] = rgb("#55534c"); x += w + 6
    t = .38; n = mark()
    box((.128, .009, .175), (0, 0, .0875), b, bevel=.004, seg=3); panel(.108, .142, (0, -.0048, .096), mat("eink", tex=im, rough=.8, emit=.25))
    for ob in lib._parts[n:]:
        ob.data.transform(Matrix.Translation((0, -.03, .012)) @ Matrix.Rotation(-t, 4, "X"))
    w = WOOD(); box((.15, .12, .012), (0, .01, .006), w, bevel=.004); box((.13, .012, .022), (0, -.044, .014), w, bevel=.003); box((.05, .012, .12), (0, .045, .062), w, rot=(-t, 0, 0), bevel=.003)


def stained_glass():
    n = 512; y, x = np.mgrid[0:n, 0:n]; u, v = (x - n / 2) / (n / 2), y / n
    cx, cy = u, (v - .62) * 1.5; r, a = np.hypot(cx, cy), np.arctan2(cy, cx)
    pal = np.array([rgb(c) for c in ("#c8322b", "#2f62b8", "#e8b53a", "#2f9660", "#7c42a0", "#e67a32")])
    petal = ((a + PI) / (2 * PI) * 12).astype(int) % 12; im = pal[(np.floor(v * 7).astype(int) * 2 + np.floor((u + 1) * 3).astype(int)) % 6] * .85
    im = np.where((r < .7)[..., None], pal[petal % 6], im); im = np.where((r < .42)[..., None], pal[(petal + 2) % 6], im); im = np.where((r < .16)[..., None], rgb("#ffe08a"), im)
    f = (a + PI) / (2 * PI) * 12 % 1; lead = np.zeros((n, n), bool)
    for k in (.7, .42, .16):
        lead |= np.abs(r - k) < .012
    lead |= (r < .7) & (r > .16) & (np.minimum(f, 1 - f) * r < .022)
    lead |= (r > .7) & ((v * 7 % 1 < .06) | ((u + 1) * 3 % 1 < .045))
    im = im * (.82 + .3 * noise(n, 1.3, 6)[..., None]); im[lead] = rgb("#17171a")
    m, W = mat("glass_art", tex=np.clip(im, 0, 1), emit=1.1, rough=.2), WOOD()
    w, h, R = .8, .75, .4; bm = bmesh.new(); L = bm.loops.layers.uv.verify()          # kemerli cam
    pts = [(-w / 2, -h / 2 - .2), (w / 2, -h / 2 - .2)] + [(R * math.cos(PI * i / 20), h / 2 - .2 + R * math.sin(PI * i / 20)) for i in range(21)]
    f = bm.faces.new([bm.verts.new((px, -.012, pz)) for px, pz in pts])
    for l in f.loops:
        l[L].uv = (l.vert.co.x / w + .5, (l.vert.co.z + h / 2 + .2) / (h + R))
    from lib import _finish
    _finish(bm, m, (0, 0, 0), (0, 0, 0), uv=None)
    tube([(px, -.022, pz) for px, pz in pts], .022, W, seg=8, closed=True); box((w + .1, .06, .04), (0, -.03, -h / 2 - .2), W)


def reading_lamp():
    m, b = mat("lamp_cream", "#e9dcc0", .4, coat=.3), BRASS()
    cyl(.075, .018, (0, 0, 0), WOOD(), seg=32, bevel=.006); tube([(0, .03, .015), (0, .035, .25), (0, .02, .33), (0, -.03, .365), (0, -.075, .345)], .006, b)
    R = (-.35, 0, 0); lathe([(.07, -.07), (.04, .0), (.015, .02), (0, .022)], (0, -.085, .335), m, 28, R); sphere(.022, (0, -.1, .288), mat("bulb", "#ffe2a8", .4, emit=5), seg=12, rings=8)


def bound_books():
    """Ahşap kitap tutucular arasında ciltli takım."""
    w = WOOD()
    for s in (-1, 1):
        box((.016, .13, .15), (s * .165, 0, .075), w, bevel=.004)
    box((.33, .13, .008), (0, 0, .004), w); f, p = BRASS(), mat("pages", "#e9dfc6", .9)
    for i in range(7):
        x = -.135 + i * .045; box((.043, .15, .21), (x, 0, .113), mat(f"set{i % 2}", ("#7a2630", "#23405a")[i % 2], .45), bevel=.005); box((.035, .146, .003), (x, .003, .2175), p, bevel=0)
        for z in (.045, .06, .17, .185):
            box((.0435, .002, .003), (x, -.0755, z), f, bevel=0)


def first_editions():
    """Cam fanusta altın işlemeli ilk baskı."""
    w, g = WOOD(), GOLD(); cyl(.15, .025, (0, 0, 0), w, seg=40, bevel=.008); tube(arc((0, 0, .028), .138, 0, 345, 36, "xy"), .004, g, seg=6, closed=True)
    for i, (c, t) in enumerate((("#1f3a2c", .035), ("#23304f", .03))):
        z = .025 + i * .035; box((.17, .12, t), (0, 0, z + t / 2), mat(f"fe{i}", c, .45), bevel=.004); box((.158, .121, t - .01), (.004, .002, z + t / 2), mat("pages", "#e9dfc6", .9), bevel=0)
    n = mark(); box((.12, .028, .17), (0, 0, .085), mat("fe_red", "#7a1f28", .4, coat=.3), bevel=.004); box((.112, .022, .004), (.003, 0, .1695), mat("pages"), bevel=0)
    for s in (-1, 1):
        box((.09, .002, .003), (0, -.0148, .085 + s * .06), g, bevel=0); box((.003, .002, .122), (s * .045, -.0148, .085), g, bevel=0)
    text("1ST", .034, (0, -.0148, .1), g, depth=.002, res=1); text("EDITION", .015, (0, -.0148, .065), g, depth=.002, res=1)
    for ob in lib._parts[n:]:
        ob.data.transform(Matrix.Translation((0, .0, .092)) @ Matrix.Rotation(-.2, 4, "X"))
    lathe([(.135, .026), (.135, .25), (.12, .31), (.075, .35), (0, .365)], (0, 0, 0), mat("dome_glass", "#e4f2f5", .03, alpha=.14), 36); sphere(.013, (0, 0, .375), g, seg=12, rings=8)


def pencil_cup():
    lathe([(0, 0), (.036, 0), (.038, .004), (.038, .1), (.034, .1), (.033, .008), (0, .008)], (0, 0, 0), mat("cup", "#2f6f73", .4, coat=.4), 28)
    for i, c in enumerate(("#e2b43a", "#d0432f", "#3f6fb0", "#4f9a5b", "#e2b43a", "#8f5aa8")):
        a = i * PI / 3; b, t = Vector((.012 * math.cos(a), .012 * math.sin(a), .01)), Vector((.033 * math.cos(a), .033 * math.sin(a), .15 + .012 * (i % 3))); d = (t - b).normalized()
        tube([b, t], .0038, mat(f"pencil{i}", c, .45), seg=6); tube([t, t + d * .012], .0028, mat("wood_tip", "#e8c99a", .7), seg=6); tube([t + d * .011, t + d * .016], .0011, mat("lead", "#2b2b2b", .6), seg=5)


def succulent():
    pot(.05, .075, mat("ceramic", "#c9785a", .5)); g = mat("succ", "#7fae8e", .5)
    for ring, (k, L, p) in enumerate(((9, .07, .3), (7, .055, .75), (5, .035, 1.2))):
        for i in range(k):
            leaf(L, .03, (0, 0, .066 + ring * .004), g, yaw=2 * PI * i / k + ring * .4, pitch=p, droop=-.5)


def curtain():
    """Pencereyi çerçeveleyen dantel perde; denizlik ortasına oturur."""
    b = BRASS(); tube([(-.56, .06, 1.24), (.56, .06, 1.24)], .01, b)
    n = 256; y, x = np.mgrid[0:n, 0:n]; k = np.sin(x * PI / 16) * np.sin(y * PI / 16); im = canvas(n, n, "#f7f1e4"); im[k > .55] = rgb("#e3d8c0"); im[np.abs(k) < .06] = rgb("#ffffff"); m = mat("lace", tex=im, rough=1, scale=.22)
    for s in (-1, 1):
        sphere(.02, (s * .57, .06, 1.24), b, seg=12, rings=8); bm = bmesh.new(); rows = []
        for j in range(15):
            t = j / 14; z = 1.23 * (1 - t); pinch = 1 - .55 * math.exp(-((t - .62) / .16) ** 2); w = .36 * pinch
            rows.append([bm.verts.new((s * (.53 - w * i / 28), .06 + .016 * math.sin(i * 1.35) * (.5 + pinch / 2), z)) for i in range(29)])
        for p, q in zip(rows, rows[1:]):
            for i in range(28):
                bm.faces.new((p[i], p[i + 1], q[i + 1], q[i]))
        from lib import _finish
        _finish(bm, m, (0, 0, 0), (0, 0, 0), smooth=80); tube([(s * .55, .035, .47), (s * .46, .03, .455), (s * .36, .035, .47)], .008, b, seg=6)


def reading_rug():
    H, W = 288, 432; y, x = np.mgrid[0:H, 0:W]; im = canvas(H, W, "#6d8a7a"); im[(y // 24) % 4 == 0] = rgb("#e6d9bd"); im[(y // 24) % 4 == 2] = rgb("#4c685a"); im[:, :14] = im[:, -14:] = rgb("#e6d9bd")
    rug(2.0, 1.35, np.clip(im * (.85 + .25 * noise(432, .5, 4)[:H, :W, None]), 0, 1))


def chandelier():
    g, c, f = GOLD(), mat("crystal", "#eef7fb", .02, coat=1, emit=.25), mat("flame", "#ffd890", .4, emit=7)
    cyl(.06, .025, (0, 0, -.025), g, seg=24); tube([(0, 0, -.02), (0, 0, -.4)], .006, g, seg=6)
    lathe([(0, -.78), (.02, -.77), (.045, -.72), (.02, -.66), (.03, -.58), (.015, -.5), (.025, -.44), (0, -.4)], (0, 0, 0), g, 18); sphere(.028, (0, 0, -.81), c, scale=(1, 1, 1.3), seg=8, rings=6)
    for i in range(8):
        a = i * PI / 4; P = lambda r, z: (r * math.cos(a), r * math.sin(a), z)
        tube([P(.02, -.68), P(.12, -.74), P(.25, -.72), P(.3, -.63)], .007, g, seg=6); cyl(.03, .008, P(.3, -.635), g, seg=14); cyl(.01, .07, P(.3, -.628), mat("wax", "#f6eeda", .6), seg=10); sphere(.01, P(.3, -.54), f, scale=(1, 1, 2), seg=8, rings=6)
        for k in range(5):
            t = k / 4; sphere(.01, P(.03 + .25 * t, -.47 - .13 * t - .07 * math.sin(PI * t)), c, seg=5, rings=4)
        sphere(.013, P(.3, -.675), c, scale=(1, 1, 1.9), seg=6, rings=4); sphere(.011, P(.17, -.775), c, scale=(1, 1, 1.9), seg=6, rings=4)


export_items("library", [
    ("library-chair", "seat", "floor", library_chair), ("book-stack", "books", "floor", book_stack), ("notebook-pen", "stationery", "floor", notebook_pen),
    ("potted-fern", "plant", "floor", fern), ("reading-lamp", "lighting", "floor", reading_lamp), ("globe", "decor", "floor", globe),
    ("wall-clock", "wall-decor", "wall", library_clock), ("bookcase", "furniture", "floor", bookcase), ("library-ladder", "furniture", "floor", ladder),
    ("e-reader", "gadget", "floor", e_reader), ("leather-armchair", "seat", "floor", armchair), ("stained-glass-window", "wall-decor", "wall", stained_glass),
    ("bound-book-set", "books", "floor", bound_books), ("reading-rug", "rug", "floor", reading_rug), ("pencil-cup", "stationery", "floor", pencil_cup),
    ("windowsill-succulent", "plant", "floor", succulent), ("cushioned-reading-chair", "seat", "floor", lambda: library_chair(True)),
    ("lace-curtain", "window-decor", "floor", curtain), ("first-edition-collection", "books", "floor", first_editions),
    ("brass-banker-lamp", "lighting", "floor", banker_lamp), ("persian-rug", "rug", "floor", lambda: persian(2.4, 1.6)),
    ("crystal-chandelier", "ceiling-light", "ceiling", chandelier),
    # içerikte henüz olmayan hazır ekler
    ("classic-books", "shelf-books", "floor", lambda: books(.8, ["#5a1f1f", "#1f3a2c", "#23304f", "#6b4a1f"], .25, .33, gold=True, lean=False)),
    ("colorful-books", "shelf-books", "floor", lambda: books(.8, ["#e2603f", "#2f8f9d", "#f0b93a", "#5aa469", "#8f5aa8", "#f2ead8"], .2, .31)),
    ("open-book", "stationery", "floor", open_book), ("world-map", "wall-decor", "wall", world_map),
    ("book-cart", "furniture", "floor", book_cart)])
