import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from lib import *

from shared import *
import lib

WOOD = lambda: mat("walnut", rough=.42, tex=tex_wood("#4a2b18", "#8a5a36", 31, n=256), scale=.6)
GOLD = lambda: mat("gold", "#e2ad45", .22, 1)


def cloth():
    im = tex_grid("#f5efe3", "#c93a2e", None, 12, n=504)
    y, x = np.mgrid[0:504, 0:504] // 42
    im[(x + y) % 2 == 1] = im[(x + y) % 2 == 1]
    half = ((x % 2) != (y % 2)) & (y % 2 == 0); im[half] = im[half] * .55 + rgb("#f5efe3") * .45
    m = mat("gingham", tex=np.clip(im, 0, 1), rough=.95, scale=.8)
    n, HX, HY, bm = 40, .68, .48, bmesh.new(); D = .16; g = {}
    L = bm.loops.layers.uv.verify(); uv = {}
    for i in range(n + 1):
        for j in range(n + 1):
            u, v = (i - n / 2) * (HX + D) / (n / 2), (j - n / 2) * (HY + D) / (n / 2)
            ox, oy = max(0, abs(u) - HX), max(0, abs(v) - HY)
            wave = .012 * math.sin(v * 34) * min(1, ox * 10), .012 * math.sin(u * 34) * min(1, oy * 10)
            flare = .006 + .1 * max(ox, oy)
            x = math.copysign(min(abs(u), HX + (flare + wave[0] if ox else 0)), u)
            y = math.copysign(min(abs(v), HY + (flare + wave[1] if oy else 0)), v)
            g[i, j] = bm.verts.new((x, y, .004 - max(ox, oy))); uv[g[i, j]] = (u / .8, v / .8)
    for i in range(n):
        for j in range(n):
            f = bm.faces.new((g[i, j], g[i + 1, j], g[i + 1, j + 1], g[i, j + 1]))
            for l in f.loops:
                l[L].uv = uv[l.vert]
    from lib import _finish
    _finish(bm, m, (0, 0, 0), (0, 0, 0), uv=None, smooth=60)


def pizza(kind):
    n = 512; y, x = np.mgrid[0:n, 0:n]; r = np.hypot(x - n / 2, y - n / 2) / (n / 2)
    nz, n2 = noise(n, 1.5, 12), noise(n, 1.1, 14)
    im = mix("#c8371d", "#f6cf72", np.clip((nz - .38) * 5, 0, 1)); im = im * (.86 + .28 * n2[..., None])
    crust = mix("#b9702f", "#edbd74", n2); t = np.clip((r - .84) * 20, 0, 1)[..., None]; im = im * (1 - t) + crust * t
    lathe([(0, 0), (.17, 0), (.185, .004), (.19, .008), (.175, .006), (0, .005)], (0, 0, 0), mat("plate", "#f3efe6", .25, coat=.5), 40)
    bm = bmesh.new(); L = bm.loops.layers.uv.verify(); rings = []
    for R, z in ((.001, .02), (.06, .0205), (.12, .02), (.138, .021), (.148, .033), (.158, .033), (.165, .02), (.16, .006)):
        rings.append([bm.verts.new((R * math.cos(2 * PI * i / 48), R * math.sin(2 * PI * i / 48), z + (.003 * math.sin(i * 1.7) if z > .03 else 0))) for i in range(48)])
    for a, b in zip(rings, rings[1:]):
        for i in range(48):
            f = bm.faces.new((a[i], b[i], b[(i + 1) % 48], a[(i + 1) % 48]))
            for l in f.loops:
                l[L].uv = (l.vert.co.x / .332 + .5, l.vert.co.y / .332 + .5)
    from lib import _finish
    _finish(bm, mat("pizza", tex=np.clip(im, 0, 1), rough=.55), (0, 0, 0), (0, 0, 0), uv=None, smooth=70)
    spots = [(0, 0)] + [(.062, i * PI / 3) for i in range(6)] + [(.112, i * PI / 5 + .2) for i in range(10)]
    for k, (R, a) in enumerate(spots):
        p = (R * math.cos(a), R * math.sin(a), .0205)
        if kind == "pepperoni":
            cyl(.017, .004, p, mat("pepperoni", "#a5281c", .4), seg=18, bevel=.0015)
        elif k % 2:
            sphere(.017, p, mat("mozzarella", "#fbf3df", .45), scale=(1, .9, .3), seg=12, rings=6)
        elif k % 4 == 0:
            for j in (0, 2.1, 4.2):
                leaf(.034, .02, (p[0], p[1], .023), mat("basil", "#3f8a35", .5), yaw=a + j, pitch=.35, droop=.6, seg=3)
        else:
            cyl(.017, .004, p, mat("tomato", "#dd3b22", .3), seg=16, bevel=.0015)


def candle():
    lathe([(0, 0), (.036, 0), (.038, .01), (.038, .13), (.015, .185), (.014, .22), (.017, .225), (0, .225)], (0, 0, 0), mat("bottle", "#1e4a2c", .12, coat=1), 24)
    wax = mat("wax", "#f2e6cc", .6)
    cyl(.011, .1, (0, 0, .222), wax, seg=16)
    for i in range(7):
        a = i * .9; d = random.uniform(.03, .08)
        tube([(.014 * math.cos(a), .014 * math.sin(a), .228), (.019 * math.cos(a), .019 * math.sin(a), .222), (.021 * math.cos(a), .021 * math.sin(a), .222 - d)], .004, wax, seg=6)
    sphere(.007, (0, 0, .34), mat("flame", "#ffb240", .5, emit=8), scale=(1, 1, 2.3), seg=12, rings=8)


def poster():
    im = canvas(640, 448, "#2f6b52"); im[:210] = rgb("#e8d7b0"); im[206:214] = rgb("#c93a2e")
    disc(im, .5, .85, .37, "#d99a4e"); disc(im, .5, .85, .33, "#e9b94f"); disc(im, .5, .85, .315, "#f3cf6c")
    for i in range(9):
        a = i * 2.4; R = .07 + .02 * i; disc(im, .5 + R * math.cos(a), .85 + R * math.sin(a), .042, "#c0341f")
    framed(.5, .7, im, WOOD())
    text("PIZZA", .13, (0, -.015, -.2), mat("print", "#c93a2e", .7), depth=.001)
    text("NAPOLI 1889", .045, (0, -.015, -.285), mat("print2", "#2f6b52", .7), depth=.001)


def menu_board():
    W = WOOD(); box((.6, .02, .85), (0, -.01, 0), mat("slate", rough=.95, tex=tex_plaster("#25302c", 8, .2, 256)), bevel=0)
    for s in (-1, 1):
        box((.66, .035, .04), (0, -.0175, s * .43), W); box((.04, .035, .86), (s * .31, -.0175, 0), W)
    c, y = mat("chalk", "#f0ede2", 1), mat("chalk_y", "#f2c65a", 1)
    text("MENU", .11, (0, -.021, .32), y, depth=.001)
    for i, (a, b) in enumerate((("Margherita", "$9"), ("Pepperoni", "$11"), ("Veggie", "$10"), ("Salad", "$6"), ("Soda", "$3"), ("Tiramisu", "$5"))):
        text(a, .056, res=1, loc= (-.26, -.021, .18 - i * .095), m=c, depth=.001, align="LEFT"); text(b, .056, res=1, loc= (.26, -.021, .18 - i * .095), m=y, depth=.001, align="RIGHT")


def sign():
    box((1.1, .04, .27), (0, -.02, 0), mat("sign_green", "#173a2a", .35, coat=.5), bevel=.015)
    g = GOLD()
    for s in (-1, 1):
        box((1.12, .05, .018), (0, -.025, s * .132), g); box((.018, .05, .28), (s * .555, -.025, 0), g)
    text("PIZZERIA", .17, (.06, -.05, -.004), g, depth=.02)
    bm = bmesh.new()                                        # dilim simgesi
    v = [bm.verts.new(p) for p in ((-.49, 0, .07), (-.4, 0, .07), (-.445, 0, -.085))]
    f = bm.faces.new(v); e = bmesh.ops.extrude_face_region(bm, geom=[f])
    bmesh.ops.translate(bm, vec=(0, -.02, 0), verts=[q for q in e["geom"] if isinstance(q, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    from lib import _finish
    _finish(bm, g, (0, -.04, 0), (0, 0, 0))
    for x, z in ((-.455, .045), (-.435, .02), (-.448, -.02)):
        sphere(.009, (x, -.06, z), mat("gem", "#c0341f", .2, coat=1), seg=10, rings=6)


def olive():
    pot(.18, .32, mat("terracotta", "#b8674a", .8)); b = mat("bark", "#6b5a45", .95)
    tube([(0, 0, .25), (.03, .01, .55), (-.02, .02, .85), (.02, 0, 1.1)], .024, b)
    g, o = mat("olive_leaf", "#71875a", .6), mat("olive", "#39402a", .3)
    for i in range(16):
        a = i * 2.4; h = 1.0 + .5 * (i / 16); R = .34 * math.sin(PI * (.25 + .7 * i / 16))
        tip = Vector((R * math.cos(a), R * math.sin(a), h)); st = Vector((.01, 0, .9 + .012 * i))
        tube([st, (st + tip) / 2 + Vector((0, 0, .03)), tip], .005, b, seg=5)
        for k in range(13):
            leaf(.085, .022, st.lerp(tip, .35 + .65 * k / 12) + Vector((0, 0, .01)), g, yaw=a + k * 2.1, pitch=random.uniform(-.2, 1.), droop=.4, seg=2)
        if i % 2:
            sphere(.011, tip - Vector((0, 0, .02)), o, seg=8, rings=6)


def wine_rack():
    w = WOOD()
    for s in (-1, 1):
        box((.03, .3, 1.2), (s * .42, 0, .6), w)
    for i in range(5):
        box((.82, .3, .025), (0, 0, .06 + i * .28), w)
    for i in range(4):
        for j in range(4):
            if (i, j) in ((1, 2), (3, 0)):
                continue
            c = ("#1b3a25", "#401014", "#20262b")[(i + j) % 3]
            lathe([(0, 0), (.036, 0), (.038, .01), (.038, .17), (.014, .215), (.014, .27), (0, .27)], (-.3 + j * .2, .12, .112 + i * .28), mat("b" + c, c, .12, coat=1), 14, (PI / 2, 0, 0))
            cyl(.0155, .05, (-.3 + j * .2, -.105, .112 + i * .28), mat("foil", "#a8342c", .35, .6), seg=12, rot=(PI / 2, 0, 0))


def pendant():
    iron = mat("iron", "#1f1f22", .5, .7)
    cyl(.06, .025, (0, 0, -.025), iron, seg=24); tube([(0, 0, -.02), (0, 0, -.72)], .004, iron, seg=6)
    lathe([(.19, -.93), (.185, -.91), (.1, -.79), (.04, -.75), (.025, -.7), (0, -.7)], (0, 0, 0), mat("enamel", "#b5301f", .3, coat=.7), 36)
    lathe([(.188, -.929), (.18, -.91), (.096, -.793), (0, -.76)], (0, 0, 0), mat("enamel_in", "#fff1d6", .5), 36)
    tube(arc((0, 0, -.93), .189, 0, 345, 36, "xy"), .004, GOLD(), seg=6, closed=True)
    sphere(.04, (0, 0, -.85), mat("bulb", "#ffd890", .4, emit=6), seg=16, rings=10)


def bread():
    b = mat("board", rough=.6, tex=tex_wood("#a8794a", "#d9b27c", 61, n=256), scale=.3)
    box((.3, .17, .016), (0, 0, .008), b, bevel=.006, seg=3)
    crust, crumb, herb = mat("crust", "#b8742f", .7), mat("crumb", "#f3d58c", .75), mat("herb", "#4d8a35", .7)
    for i in range(5):
        x = -.11 + i * .05; R = (0, .5, 0)
        lathe([(0, -.011), (.05, -.011), (.054, 0), (.05, .011), (0, .011)], (x, 0, .062), crust, 18, (0, PI / 2 - .45, 0))
        n = Vector((math.cos(.45), 0, math.sin(.45)))
        cyl(.045, .002, Vector((x, 0, .062)) + n * .0105, crumb, seg=18, rot=(0, PI / 2 - .45, 0), bevel=0)
        for k in range(7):
            a, r = k * 2.4, .012 + .004 * k
            p = Vector((x, 0, .062)) + n * .0135 + Vector((-math.sin(.45), 0, math.cos(.45))) * r * math.cos(a) + Vector((0, 1, 0)) * r * math.sin(a)
            box((.005, .004, .002), p, herb, rot=(a, .4, a), bevel=0)


def pizza_board():
    """Uzun saplı tahtada yarım yarım pizza."""
    m = mark(); pizza("pepperoni"); 
    for ob in lib._parts[m:]:
        ob.data.transform(Matrix.Translation((0, 0, .012)) @ Matrix.Diagonal((.82, .82, 1, 1)))
    b = mat("board", rough=.55, tex=tex_wood("#7a4d2a", "#b98552", 62, n=256), scale=.4)
    cyl(.18, .016, (0, 0, 0), b, seg=40, bevel=.005); box((.06, .16, .016), (0, -.235, .008), b, bevel=.006, seg=3)
    cyl(.012, .002, (0, -.29, .0155), mat("hole", "#2a1a10", .9), seg=14, bevel=0)
    tube([(.15, -.16, .022), (.2, -.26, .022)], .009, mat("cutter", "#b5301f", .4)); cyl(.035, .003, (.14, -.14, .03), mat("steel", "#c9ccd2", .25, 1), seg=22, rot=(PI / 2, 0, .5), bevel=0)


def menu_card():
    """Masada ayakta duran katlı menü."""
    red, cream = mat("menu_red", "#9c2a22", .5), mat("menu_cream", "#f5ecd6", .8)
    t = .28; h = .24
    for s in (-1, 1):
        box((.17, .004, h), (0, s * math.sin(t) * h / 2, math.cos(t) * h / 2 + .001), red, rot=(s * t, 0, 0), bevel=.0015, seg=1)
    f = lambda v, d=.0035: (0, -math.sin(t) * (h - v) - d * math.cos(t), math.cos(t) * v - d * math.sin(t) + .001)
    box((.15, .001, .21), f(.12, .0025), cream, rot=(-t, 0, 0), bevel=0)
    R = (PI / 2 - t, 0, 0)
    text("MENU", .042, f(.195), red, R, .001, res=1); dark = mat("ink", "#3a2c22", .8)
    for i, w in enumerate(("PIZZA", "PASTA", "SALAD", "DRINKS")):
        text(w, .021, f(.15 - i * .031), dark, R, .001, res=1)


def olive_oil():
    g = mat("oil_glass", "#8f9a1e", .08, coat=1)
    lathe([(0, 0), (.03, 0), (.032, .006), (.032, .13), (.013, .17), (.012, .2), (.015, .203), (0, .203)], (0, 0, 0), g, 24)
    cyl(.0325, .06, (0, 0, .045), mat("label", "#f3ead2", .8), seg=24, bevel=0)
    text("OLIVE OIL", .0115, (0, -.0335, .085), mat("ink", "#2f5a41", .8), depth=.001, res=1); sphere(.006, (0, -.032, .065), mat("olive", "#4d6b2a", .4), scale=(1, .3, 1.4), seg=10, rings=6)
    cyl(.009, .018, (0, 0, .2), mat("cork", "#b98d5c", .9), seg=14); tube([(0, 0, .215), (0, 0, .23), (.018, 0, .243)], .003, mat("spout", "#c9ccd2", .25, 1), seg=8)


def pizzeria_chair():
    """Bentwood bistro sandalyesi, önü -Y."""
    w = mat("bentwood", "#6b2f1c", .35, coat=.4)
    cyl(.205, .03, (0, 0, .44), w, seg=32, bevel=.01); cyl(.17, .006, (0, 0, .467), mat("cane", rough=.9, tex=tex_fabric("#d9b67c"), scale=.06), seg=32)
    tube(arc((0, 0, .25), .165, 0, 345, 24, "xy"), .008, w, closed=True, seg=6)
    for sx in (-1, 1):
        tube([(sx * .18, -.17, 0), (sx * .14, -.13, .44)], .014, w)
    for r, top, k in ((.17, .9, .014), (.1, .78, .009)):
        pts = [(-r, .15, .44), (-r, .19, .6)] + [(-r * math.cos(PI * i / 12), .2 + .03 * math.sin(PI * i / 12), .68 + (top - .68) * math.sin(PI * i / 12)) for i in range(13)] + [(r, .19, .6), (r, .15, .44)]
        tube(pts, k, w)
    for sx in (-1, 1):
        tube([(sx * .17, .2, 0), (sx * .17, .15, .44)], .014, w)


def red_booth():
    r, c = mat("booth_red", "#b3261e", .32, coat=.5), mat("chrome", "#d5d8dd", .15, 1)
    box((1.1, .5, .33), (0, 0, .165), mat("booth_base", "#231a18", .6), bevel=.01)
    box((1.12, .012, .03), (0, -.252, .3), c); box((1.12, .5, .13), (0, -.01, .385), r, bevel=.05, seg=4)
    box((1.12, .12, .62), (0, .235, .72), r, bevel=.045, seg=4)
    for i in range(7):
        box((.135, .07, .5), (-.48 + i * .16, .175, .72), r, rot=(-.06, 0, 0), bevel=.033, seg=3)
    tube([(-.56, .235, 1.035), (.56, .235, 1.035)], .012, c)


def neon():
    box((.86, .012, .46), (0, -.006, 0), mat("acrylic", "#1a1414", .15, coat=1), bevel=.005)
    r, g, y = mat("neon_red", "#ff3b3b", .4, emit=5), mat("neon_green", "#4dff9a", .4, emit=5), mat("neon_yellow", "#ffd24a", .4, emit=5)
    text("PIZZA", .2, (.08, -.03, -.02), r, depth=.012, res=1)
    tube([(-.38, -.03, .1), (-.24, -.03, .1), (-.31, -.03, -.12)], .007, y, closed=True)
    for x, z in ((-.335, .06), (-.29, .05), (-.312, .0)):
        sphere(.012, (x, -.03, z), r, seg=10, rings=6)
    tube([(-.39, -.03, -.17), (.39, -.03, -.17)], .006, g); tube([(-.39, -.03, .18), (.39, -.03, .18)], .006, g)


def jukebox():
    body, c = mat("juke_wood", rough=.35, tex=tex_wood("#5a2413", "#93452a", 63, n=256), scale=.8), mat("chrome", "#d5d8dd", .15, 1)
    glow = [mat(f"glow{i}", k, .4, emit=2.5) for i, k in enumerate(("#ff8a3c", "#ff4f6d", "#ffd24a"))]
    box((.76, .46, .95), (0, 0, .475), body, bevel=.03, seg=3)
    lathe([(0, 0), (.38, 0), (.38, .46), (0, .46)], (0, .23, .95), body, 40, (PI / 2, 0, 0))
    for i, r in enumerate((.35, .31, .27)):
        tube([(-r, -.235, .12)] + [(r * math.cos(PI - PI * k / 18), -.235, .95 + r * math.sin(PI * k / 18)) for k in range(19)] + [(r, -.235, .12)], .015, glow[i], seg=6)
    n = 256; y, x = np.mgrid[0:n, 0:n]; im = mix("#3a1420", "#f0a060", y / n); rr = np.hypot(x - 128, y - 120)
    im[rr < 88] = rgb("#141416"); im[(rr < 88) & (rr.astype(int) % 9 < 1)] = rgb("#34343a"); im[rr < 30] = rgb("#d8392b"); im[rr < 5] = rgb("#eeeeee")
    panel(.46, .34, (0, -.236, .93), mat("juke_window", tex=im, emit=.8, rough=.15)); box((.5, .02, .02), (0, -.24, .75), c); box((.5, .02, .02), (0, -.24, 1.11), c)
    for r in range(2):
        for k in range(8):
            box((.045, .02, .022), (-.196 + k * .056, -.242, .7 - r * .034), mat("key", "#f5ecd6", .4), bevel=.003, seg=1)
    for k in range(9):
        box((.02, .02, .4), (-.2 + k * .05, -.238, .38), c, bevel=.006)
    box((.46, .01, .42), (0, -.232, .38), mat("grille", "#3a1a12", .8), bevel=0)
    box((.8, .5, .07), (0, 0, .035), c, bevel=.015)


GLASS = lambda: mat("glass", "#cfe6ea", .04, alpha=.16)


def soda():
    lathe([(0, 0), (.028, 0), (.03, .004), (.037, .135)], (0, 0, 0), GLASS(), 28)
    lathe([(0, .011), (.0275, .011), (.0333, .112), (0, .112)], (0, 0, 0), mat("cola", "#3a140a", .15), 28)
    for p, r in (((.008, .006, .112), .3), ((-.012, -.008, .113), 1.)):
        box((.02, .02, .02), p, mat("ice", "#dff0f6", .1), rot=(r, r, .4), bevel=.003)
    tube([(-.008, 0, .1), (.018, .006, .15), (.026, .008, .19), (.05, .01, .205)], .0032, mat("straw", "#d8392b", .4)); cyl(.02, .004, (.037, 0, .128), mat("lemon", "#f2cf3d", .5), seg=20, rot=(0, PI / 2, .3))


def wine_glass():
    g = GLASS()
    lathe([(0, 0), (.034, 0), (.034, .002), (.006, .006), (.004, .02), (.004, .085), (.012, .095), (.034, .12), (.039, .15), (.031, .205)], (0, 0, 0), g, 28)
    lathe([(0, .098), (.012, .0985), (.032, .12), (.0365, .142), (0, .142)], (0, 0, 0), mat("red_wine", "#5c0f1e", .1, coat=1), 28)


def decanter():
    g = mat("crystal", "#dfeef2", .03, alpha=.1)
    lathe([(0, 0), (.075, 0), (.085, .012), (.08, .04), (.03, .1), (.017, .14), (.017, .2), (.032, .235)], (0, 0, 0), g, 32)
    lathe([(0, .004), (.074, .004), (.0815, .014), (.077, .038), (.05, .07), (0, .07)], (0, 0, 0), mat("red_wine", "#5c0f1e", .1, coat=1), 32)
    tube(arc((0, 0, .145), .018, 0, 345, 18, "xy"), .003, GOLD(), seg=6, closed=True); sphere(.02, (0, 0, .252), g, seg=12, rings=8); cyl(.014, .02, (0, 0, .222), GOLD(), seg=14)


def pasta_plate():
    n = 384; y, x = np.mgrid[0:n, 0:n]; r = np.hypot(x - n / 2, y - n / 2) / (n / 2); im = canvas(n, n, "#f6f1e4"); im[(r > .8) & (r < .9)] = rgb("#b5301f"); im[(r > .93) & (r < .96)] = rgb("#2f6b52")
    plate(im, .135); p, sc = mat("pasta", "#efc766", .5), mat("sauce", "#b5301f", .35)
    for i in range(16):
        R = random.uniform(.02, .058); a0 = random.uniform(0, 360); c = (random.uniform(-.012, .012), random.uniform(-.012, .012), .012 + i * .0016)
        tube([(q[0], q[1], q[2] + .004 * math.sin(k * 1.1 + i)) for k, q in enumerate(arc(c, R, a0, a0 + 290, 14, "xy"))], .0032, p, seg=5)
    sphere(.036, (0, 0, .034), sc, scale=(1, 1, .42), seg=18, rings=8)
    for a in (0, 2.1, 4.2):
        leaf(.032, .018, (0, 0, .049), mat("basil", "#3f8a35", .5), yaw=a, pitch=.3, droop=.6, seg=3)


def painted_plate():
    n = 512; y, x = np.mgrid[0:n, 0:n]; u, v = (x - n / 2) / (n / 2), (y - n / 2) / (n / 2); r, a = np.hypot(u, v), np.arctan2(v, u); im = canvas(n, n, "#fbf6e8")
    def ring(lo, hi, c): im[(r > lo) & (r < hi)] = rgb(c)
    ring(.95, 1.5, "#e0a92f"); ring(.62, .93, "#1f4f9c")
    f = (r - .775) ** 2 / .0135 + (np.abs((a / (2 * PI) * 12) % 1 - .5) * 2) ** 2 / .42; im[f < 1] = rgb("#f2c23a"); im[f < .45] = rgb("#e2662c")
    ring(.58, .62, "#e0a92f"); pet = .36 * np.abs(np.cos(a * 4)) ** .6 + .12; im[r < pet] = rgb("#1f4f9c"); im[r < pet * .72] = rgb("#3fa7a0"); im[r < .13] = rgb("#f2c23a")
    plate(im, .135)


def basil():
    pot(.06, .1, mat("terracotta", "#b8674a", .8)); g = mat("basil", "#3f8a35", .5)
    for i in range(9):
        a = i * 2.4; R = .01 + .032 * (i / 9) ** .5; h = random.uniform(.15, .22); top = (R * 1.5 * math.cos(a), R * 1.5 * math.sin(a), h); tube([(R * math.cos(a) * .6, R * math.sin(a) * .6, .085), top], .0018, g, seg=4)
        for z, L in ((h, .05), (h - .035, .055)):
            for k in range(4):
                leaf(L, .036, (top[0], top[1], z), g, yaw=a + k * PI / 2 + z * 30, pitch=.35, droop=1., seg=3)


def string_lights():
    wire, cap, bulb = mat("wire", "#1f1f22", .6), mat("cap", "#2b2b2e", .5), mat("bulb", "#ffcf7a", .4, emit=5)
    for k in range(3):
        x0 = -1.8 + k * 1.2; pts = [(x0 + 1.2 * i / 12, 0, -.004 - .26 * (1 - (i / 6 - 1) ** 2)) for i in range(13)]; tube(pts, .004, wire, seg=5)
        for i in (1, 3, 5, 7, 9, 11):
            p = pts[i]; cyl(.011, .03, (p[0], 0, p[2] - .032), cap, seg=10); sphere(.024, (p[0], 0, p[2] - .055), bulb, scale=(1, 1, 1.2), seg=12, rings=8)


def padded_bench():
    w, f = WOOD(), mat("bench_green", "#2f5a41", .45, coat=.2)
    for x in (-.48, .48):
        box((.05, .05, .42), (x, -.18, .21), w); box((.05, .05, .88), (x, .2, .44), w); box((.04, .34, .04), (x, .01, .12), w)
    box((1.06, .44, .035), (0, 0, .4175), w); box((1.02, .4, .06), (0, -.01, .46), f, bevel=.027, seg=4); box((.92, .05, .26), (0, .175, .74), f, bevel=.023, seg=4); box((1.01, .03, .05), (0, .2, .885), w, bevel=.01)
    for x in (-.3, 0, .3):
        sphere(.009, (x, .148, .74), GOLD(), seg=8, rings=6)


def oven():
    """Odun ateşli mini fırın."""
    br = mat("brick", rough=.9, tex=tex_brick("#8f412d", "#b9623f", "#cdbba2"), scale=.6, bump=3); st = mat("stone", rough=.85, tex=tex_plaster("#a59a8a", 9, .16, 256), scale=.6); pl = mat("dome", rough=.9, tex=tex_plaster("#efe2c8", 3, .12, 256), scale=.8); dk = mat("soot", "#120c0a", 1)
    box((.9, .75, .72), (0, 0, .36), br, bevel=.006, seg=1); box((.98, .83, .06), (0, 0, .75), st, bevel=.012); box((.46, .02, .4), (0, -.372, .3), dk, bevel=0)
    for i in range(7):
        cyl(.048, .06, (-.15 + (i % 4) * .1 + (.05 if i > 3 else 0), -.345, .155 + (.085 if i > 3 else 0)), mat("log", rough=.9, tex=tex_wood("#5a4028", "#a88558", 66, n=256), scale=.2), seg=12, rot=(PI / 2, 0, 0))
    sphere(.4, (0, .02, .78), pl, scale=(1, .9, 1.02), seg=32, rings=18); tube(arc((0, -.36, .8), .2, 0, 180, 14), .042, br, seg=6)
    lathe([(0, 0), (.185, 0), (.185, .02), (0, .02)], (0, -.352, .8), dk, 28, (PI / 2, 0, 0)); box((.5, .1, .04), (0, -.37, .78), st)
    for i in range(6):
        x = -.1 + i * .04; sphere(.028, (x, -.385, .835 + .012 * (i % 3)), mat("fire", "#ff7a1f" if i % 2 else "#ffc23a", .6, emit=6) if i == 0 else mat(f"fire{i % 2}", "#ff7a1f" if i % 2 else "#ffc23a", .6, emit=6), scale=(.7, .5, 1.5 + .4 * (i % 3)), seg=10, rings=6)
    cyl(.07, .42, (0, .1, 1.1), mat("pipe", "#2b2b2e", .5, .8), seg=20); lathe([(.11, 1.5), (.0, 1.58)], (0, .1, 0), mat("pipe"), 20); text("FORNO", .07, (0, -.335, 1.06), GOLD(), depth=.012, res=1)


export_items("pizzeria", [
    ("pizzeria-chair", "seat", "floor", pizzeria_chair), ("pizza-menu", "menu", "floor", menu_card), ("checkered-tablecloth", "table-linen", "cloth", cloth),
    ("olive-oil", "condiment", "floor", olive_oil), ("margherita-pizza", "food", "floor", lambda: pizza("margherita")), ("garlic-bread", "food", "floor", bread),
    ("hanging-lamp", "lighting", "ceiling", pendant), ("italy-poster", "wall-decor", "wall", poster), ("red-booth", "seat", "floor", red_booth),
    ("neon-sign", "wall-decor", "wall", neon), ("pizza-board", "food", "floor", pizza_board), ("jukebox", "gadget", "floor", jukebox),
    ("plain-plate", "tableware", "floor", lambda: plate()), ("soda-glass", "drink", "floor", soda), ("basil-pot", "window-decor", "floor", basil),
    ("string-lights", "lighting", "ceiling", string_lights), ("trattoria-plate", "tableware", "floor", pasta_plate), ("wine-glass", "drink", "floor", wine_glass),
    ("padded-bench", "seat", "floor", padded_bench), ("hand-painted-plate", "tableware", "floor", painted_plate), ("wine-decanter", "drink", "floor", decanter),
    ("wood-fired-oven-mini", "gadget", "floor", oven),
    # içerikte henüz olmayan hazır ekler
    ("candle-bottle", "condiment", "floor", candle), ("menu-board", "wall-decor", "wall", menu_board), ("golden-oven-sign", "wall-decor", "wall", sign),
    ("olive-tree", "plant", "floor", olive), ("wine-rack", "furniture", "floor", wine_rack)])
