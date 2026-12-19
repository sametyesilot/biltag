import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from lib import *
from shared import *

STEEL = lambda: M("#c9ccd2", .22, 1)
WHITE = lambda: M("#f4f1ea", .25, coat=.5)


def cafe_chair():
    n = mark(); chair(M("#2f5f5a", .4), M("#2f5f5a", .4), W=.42)


def wicker_chair():
    w = mat("wicker", rough=.9, tex=tex_grid("#b98a55", "#e0bb85", "#7a5530", 16, 256), scale=.16); f = M("#8a5a32", .6)
    cyl(.24, .05, (0, 0, .4), w, seg=36, bevel=.02); cyl(.21, .05, (0, -.01, .44), mat("pad", rough=.95, tex=tex_fabric("#e9dcc4"), scale=.1), seg=32, bevel=.022)
    for a in range(4):
        c, s = math.cos(a * PI / 2 + PI / 4), math.sin(a * PI / 2 + PI / 4); tube([(c * .25, s * .25, 0), (c * .19, s * .19, .41)], .014, f)
    bm = bmesh.new(); L = []                                # saran sırtlık
    for i in range(25):
        a = math.radians(-15 + 210 * i / 24); h = .62 + .26 * max(0, math.sin(a)) ** 1.2; L.append([bm.verts.new((r * math.cos(a), r * math.sin(a), z)) for r, z in ((.235, .42), (.27, h), (.25, h), (.215, .42))])
    for p, q in zip(L, L[1:]):
        for k in range(4):
            bm.faces.new((p[k], q[k], q[(k + 1) % 4], p[(k + 1) % 4]))
    bm.faces.new(L[0]); bm.faces.new(L[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); lib._finish(bm, w, (0, 0, 0), (0, 0, 0), smooth=50)
    tube([(.262 * math.cos(math.radians(-15 + 210 * i / 24)), .262 * math.sin(math.radians(-15 + 210 * i / 24)), .62 + .26 * max(0, math.sin(math.radians(-15 + 210 * i / 24))) ** 1.2) for i in range(25)], .015, f, seg=6)


def cafe_sofa():
    sofa(mat("velvet", rough=.85, tex=tex_fabric("#2f6258"), scale=.12), DARK(), 1.25, 2, mat("cush", rough=.9, tex=tex_fabric("#d8a24a"), scale=.1))


def latte_glass():
    g = GLASS(); lathe([(0, 0), (.028, 0), (.036, .12)], (0, 0, 0), g, 28)
    for z0, z1, c in ((.004, .045, "#f3e6cf"), (.045, .085, "#c08a55"), (.085, .104, "#8a5430"), (.104, .115, "#fbf4e6")):
        r = lambda z: .0268 + .0078 * z / .12; lathe([(0, z0), (r(z0), z0), (r(z1), z1), (0, z1)], (0, 0, 0), M(c, .4), 28)
    tube([(.034, 0, .1), (.058, 0, .095), (.06, 0, .05), (.031, 0, .035)], .004, g); tube([(.01, .0, .1), (-.02, .01, .17)], .0025, STEEL(), seg=6)


def menu(x=0):
    n = mark(); box((.15, .005, .21), (0, 0, .105), DARK(), bevel=.002, seg=1); box((.13, .002, .19), (0, -.0032, .105), M("#f6eed9", .8), bevel=0); t = M("#4a2b18", .8)
    text("CAFE", .034, (0, -.0045, .172), M("#a5553c", .7), depth=.001, res=1)
    for i, w in enumerate(("COFFEE", "TEA", "CAKE", "JUICE")):
        text(w, .018, (0, -.0045, .132 - i * .027), t, depth=.001, res=1)
    move(n, (0, 0, .01), 0, -.2); box((.17, .06, .018), (0, 0, .009), DARK(), bevel=.005)


def cafe_plant():
    pot(.085, .15, M("#e9e2d4", .4, coat=.3)); g = M("#3a7a4a", .5)
    for i in range(14):
        a = i * 2.4; h = .2 + .22 * i / 14; R = .03 + .05 * random.random(); p = (R * math.cos(a), R * math.sin(a), h); tube([(.01 * math.cos(a), .01 * math.sin(a), .12), p], .003, g, seg=5); leaf(.17, .085, p, g, yaw=a, pitch=.7, droop=1.2, seg=5)


def croissant(loc, yaw):
    n = mark(); c = mat("pastry", rough=.6, tex=tex_wood("#b06a28", "#e9b566", 91, n=128), scale=.05)
    for i in range(7):
        t = (i - 3) / 3; a = t * 1.15; sphere(.021 * (1 - .55 * abs(t) ** 1.5), (.048 * math.sin(a), .045 * (1 - math.cos(a)), .019 * (1 - .4 * abs(t))), c, scale=(.75, 1, .9), seg=12, rings=7, rot=(0, 0, a))
    move(n, loc, yaw)


def pastry_plate():
    plate(r=.13); croissant((-.04, -.02, .006), .3); croissant((.035, .035, .006), 2.4); d = M("#d98fa0", .4, coat=.3)
    tube(arc((.045, -.045, .02), .022, 0, 340, 16, "xy"), .0125, M("#d9a35a", .7), seg=10, closed=True); tube(arc((.045, -.045, .025), .022, 0, 340, 16, "xy"), .0115, d, seg=10, closed=True)


def chalkboard():
    box((.95, .02, .6), (0, -.01, 0), mat("slate", rough=.95, tex=tex_plaster("#2a2f2e", 8, .2, 256)), bevel=0); w = OAK(); c, y = M("#f0ede2", 1), M("#f2c65a", 1)
    for s in (-1, 1):
        box((1.01, .035, .04), (0, -.0175, s * .31), w); box((.04, .035, .62), (s * .485, -.0175, 0), w)
    text("COFFEE TIME", .085, (0, -.021, .2), y, depth=.001, res=1)
    for i, (a, b) in enumerate((("Latte", "$4"), ("Mocha", "$5"), ("Tea", "$3"))):
        text(a, .065, (-.4, -.021, .06 - i * .105), c, depth=.001, align="LEFT", res=1); text(b, .065, (.06, -.021, .06 - i * .105), y, depth=.001, align="RIGHT", res=1)
    tube([(.17, -.021, .02), (.18, -.021, -.14), (.22, -.021, -.17), (.32, -.021, -.17), (.36, -.021, -.14), (.37, -.021, .02), (.17, -.021, .02)], .004, c, seg=5); tube(arc((.375, -.021, -.06), .04, -80, 80, 8), .004, c, seg=5)
    for x in (.23, .27, .31):
        tube([(x, -.021, .05), (x + .012, -.021, .08), (x - .006, -.021, .105)], .003, c, seg=5)


def french_press():
    s = STEEL(); lathe([(0, 0), (.045, 0), (.045, .155), (.05, .16)], (0, 0, .012), GLASS(), 28); cyl(.0435, .095, (0, 0, .014), M("#2b160c", .2), seg=28); cyl(.05, .012, (0, 0, 0), s, seg=28); cyl(.048, .012, (0, 0, .168), s, seg=28)
    tube([(0, 0, .18), (0, 0, .23)], .003, s, seg=6); sphere(.011, (0, 0, .235), BLACK(), seg=12, rings=8); tube([(.046, 0, .15), (.085, 0, .145), (.09, 0, .06), (.046, 0, .04)], .007, BLACK())
    for a in range(4):
        box((.004, .004, .16), (.0475 * math.cos(a * PI / 2 + PI / 4), .0475 * math.sin(a * PI / 2 + PI / 4), .09), s, bevel=0)


def grinder():
    k, s = M("#2b2d31", .4, coat=.4), STEEL(); box((.17, .24, .03), (0, 0, .015), s, bevel=.008); box((.13, .15, .26), (0, .035, .16), k, bevel=.025, seg=4); box((.1, .1, .06), (0, -.05, .26), k, bevel=.02, seg=3); tube([(-.03, -.05, .17), (-.03, -.1, .17), (.03, -.1, .17), (.03, -.05, .17)], .005, s)
    lathe([(.035, 0), (.075, .08), (.08, .19)], (0, .03, .29), GLASS(), 24); lathe([(0, .005), (.033, .005), (.07, .078), (.072, .12), (0, .13)], (0, .03, .29), mat("beans", rough=.5, tex=tex_grid("#2b160c", "#5a3420", "#1a0d06", 16, 128), scale=.12), 24); cyl(.083, .012, (0, .03, .48), k, seg=24)
    cyl(.012, .006, (0, -.04, .12), M("#ff8a3c", .4, emit=3), seg=14, rot=(PI / 2, 0, 0)); cyl(.02, .02, (.066, .03, .22), GOLD(), seg=18, rot=(0, PI / 2, 0))


def record_player():
    w = DARK()
    for x in (-.3, .3):
        for y in (-.14, .14):
            tube([(x * 1.05, y * 1.1, 0), (x, y, .3)], .014, w)
    box((.74, .4, .34), (0, 0, .46), w, bevel=.008)
    for i in range(14):
        box((.016, .3, .26), (-.3 + i * .022, -.03, .46), M(("#c9503a", "#2f6f73", "#e2b43a", "#f1ead8", "#57406e")[i % 5], .7), bevel=0)
    box((.36, .012, .28), (.17, -.2, .46), mat("grille", rough=1, tex=tex_fabric("#cdb892"), scale=.06), bevel=.004)
    z = .64; box((.46, .36, .05), (-.08, 0, z + .025), OAK(), bevel=.008); cyl(.145, .008, (-.13, 0, z + .05), STEEL(), seg=40)
    n = 256; y, x = np.mgrid[0:n, 0:n]; r = np.hypot(x - 128, y - 128); im = canvas(n, n, "#141416"); im[r.astype(int) % 7 < 1] = rgb("#303036"); im[r < 42] = rgb("#e07a3c"); im[r < 4] = rgb("#f4f1ea"); dish([(0, 0), (.14, 0), (.14, .003), (0, .003)], mat("vinyl", tex=im, rough=.2, coat=.6), .14, (-.13, 0, z + .058), 48)
    tube([(.09, .11, z + .075), (.085, -.02, z + .078), (.02, -.08, z + .068)], .004, STEEL(), seg=6); cyl(.02, .03, (.09, .11, z + .05), STEEL(), seg=18)
    for k in range(2):
        cyl(.012, .012, (.1, -.1 - k * .035 + .02, z + .05), GOLD(), seg=14)


def vintage_espresso():
    g, r = GOLD(), M("#8a1f1f", .2, coat=1); box((.5, .36, .06), (0, 0, .03), g, bevel=.015); cyl(.15, .34, (0, .03, .06), r, seg=32, bevel=.01); lathe([(.16, 0), (.16, .02), (.14, .05), (.09, .12), (.03, .15), (0, .155)], (0, .03, .4), g, 28)
    for z in (.07, .22, .385):
        cyl(.156, .014, (0, .03, z), g, seg=28)
    sphere(.014, (0, .03, .565), g, seg=12, rings=8); box((.05, .006, .05), (0, .03, .6), g, rot=(0, PI / 4, 0), bevel=.002)
    for s in (-1, 1):
        tube([(s * .1, -.09, .28), (s * .1, -.16, .28)], .016, g); cyl(.032, .04, (s * .1, -.17, .225), g, seg=22); tube([(s * .1, -.19, .235), (s * .1, -.27, .225)], .01, DARK()); tube([(s * .1, -.16, .29), (s * .1, -.17, .4)], .006, g); sphere(.014, (s * .1, -.17, .41), DARK(), seg=12, rings=8)
        n = mark(); cup(WHITE(), .026, .04, saucer=False, trim=g); move(n, (s * .1, -.165, .062))
    cyl(.034, .012, (0, -.12, .31), M("#f6eed9", .4), seg=26, rot=(PI / 2, 0, 0)); tube(arc((0, -.132, .31), .034, 0, 345, 24), .003, g, seg=5, closed=True); box((.002, .002, .024), (.006, -.1335, .318), BLACK(), rot=(0, .5, 0), bevel=0)


def ceramic_mug():
    lathe([(0, 0), (.036, 0), (.042, .01), (.042, .045), (.04, .088), (.037, .088), (.037, .012), (0, .012)], (0, 0, 0), M("#d8c3a0", .6), 28); lathe([(.0425, .04), (.0405, .0885), (.037, .0885)], (0, 0, .0002), M("#3f6f7f", .25, coat=.6), 28); cyl(.0372, .003, (0, 0, .07), M("#3b2012", .25), seg=28, bevel=0); tube([(.04, 0, .07), (.066, 0, .064), (.066, 0, .034), (.04, 0, .025)], .0055, M("#d8c3a0", .6))


def herb_pot():
    pot(.05, .085, M("#7f9a94", .4, coat=.3)); g = M("#7d9a6a", .6)
    for i in range(12):
        a = i * 2.4; R = .035 * (i / 12) ** .5; t = (R * 2 * math.cos(a), R * 2 * math.sin(a), .13 + .07 * random.random()); b = (R * math.cos(a), R * math.sin(a), .07); tube([b, t], .0013, g, seg=4)
        for k in range(6):
            q = Vector(b).lerp(Vector(t), .35 + .13 * k); leaf(.026, .006, q, g, yaw=a + k * 2.4, pitch=.6, droop=.2, seg=2)


def cafe_rug():
    H, W = 288, 432; y, x = np.mgrid[0:H, 0:W]; im = canvas(H, W, "#ead9bd"); z = (y + np.abs((x % 48) - 24)) % 72; im[z < 16] = rgb("#a5553c"); im[(z >= 30) & (z < 38)] = rgb("#2f5f5a"); e = np.minimum(np.minimum(x, W - 1 - x), np.minimum(y, H - 1 - y)); im[e < 12] = rgb("#4a2b18")
    rug(2.3, 1.7, np.clip(im * (.85 + .25 * noise(432, .5, 4)[:H, :W, None]), 0, 1))


def cake_stand():
    w = WHITE(); lathe([(0, 0), (.07, 0), (.065, .01), (.015, .025), (.013, .09), (.03, .1), (.15, .105), (.155, .115), (0, .115)], (0, 0, 0), w, 40); ck = M("#6b3a22", .7); cr = M("#f7e9dc", .5)
    n = 14; a = [math.radians(50 + 310 * i / n) for i in range(n + 1)]; bz = .116
    for z0, z1, c, r in ((0, .028, ck, .1), (.028, .036, cr, .1), (.036, .064, ck, .1), (.064, .074, M("#e58fa3", .4, coat=.4), .104)):
        bm = bmesh.new(); V = [[bm.verts.new((r * math.cos(t), r * math.sin(t), bz + z)) for t in a] for z in (z0, z1)]; C = [bm.verts.new((0, 0, bz + z)) for z in (z0, z1)]
        for i in range(n):
            bm.faces.new((V[0][i], V[0][i + 1], V[1][i + 1], V[1][i])); bm.faces.new((C[1], V[1][i], V[1][i + 1]))
        bm.faces.new((C[0], V[0][0], V[1][0], C[1])); bm.faces.new((C[0], C[1], V[1][n], V[0][n])); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); lib._finish(bm, c, (0, 0, 0), (0, 0, 0))
    for i in range(8):
        t = math.radians(65 + 38 * i); sphere(.012, (.082 * math.cos(t), .082 * math.sin(t), bz + .08), cr, seg=10, rings=6); sphere(.009, (.082 * math.cos(t), .082 * math.sin(t), bz + .093), M("#c8202f", .25, coat=.6), seg=10, rings=6)
    lathe([(.135, 0), (.135, .11), (.1, .16), (0, .185)], (0, 0, .116), mat("dome", "#e4f2f5", .03, alpha=.1), 32); sphere(.012, (0, 0, .31), GOLD(), seg=10, rings=6)


def roaster():
    c, b = M("#c8703c", .2, 1), BRASS(); k = M("#232326", .5, .6); box((.5, .36, .03), (0, 0, .015), k, bevel=.008)
    for x in (-.17, .17):
        box((.03, .26, .16), (x, 0, .1), k)
    cyl(.13, .34, (-.17, 0, .27), c, seg=36, rot=(0, PI / 2, 0), bevel=.01)
    for x in (-.17, -.0, .155):
        cyl(.134, .015, (x, 0, .27), b, seg=36, rot=(0, PI / 2, 0))
    lathe([(.02, 0), (.09, .1), (.095, .12), (.088, .12), (.018, .0)], (.0, 0, .39), c, 28); cyl(.03, .02, (0, 0, .385), b, seg=20); tube([(.17, 0, .27), (.22, 0, .27), (.22, 0, .34)], .008, b); sphere(.018, (.22, 0, .35), DARK(), seg=12, rings=8)
    cyl(.06, .012, (0, -.131, .27), b, seg=28, rot=(PI / 2, 0, 0)); cyl(.045, .014, (0, -.132, .27), M("#ff8a2c", .5, emit=2), seg=28, rot=(PI / 2, 0, 0)); lathe([(0, 0), (.1, 0), (.11, .03), (.103, .03), (.09, .008), (0, .008)], (-.02, -.16, .03), c, 28); cyl(.09, .012, (-.02, -.16, .037), mat("beans", rough=.5, tex=tex_grid("#2b160c", "#5a3420", "#1a0d06", 16, 128), scale=.1), seg=24)
    tube([(-.1, .1, .36), (-.1, .13, .5), (-.1, .13, .62)], .022, b); lathe([(.04, 0), (0, .03)], (-.1, .13, .63), b, 16)


export_items("cafe", [
    ("cafe-chair", "seat", "floor", cafe_chair), ("coffee-cup", "tableware", "floor", lambda: cup(WHITE())), ("cafe-menu", "menu", "floor", menu), ("cafe-plant", "plant", "floor", cafe_plant),
    ("pastry-plate", "food", "floor", pastry_plate), ("pendant-lamp", "lighting", "ceiling", lambda: pendant("#2f5f5a")), ("chalkboard-menu", "wall-decor", "wall", chalkboard), ("french-press", "tableware", "floor", french_press),
    ("cafe-sofa", "seat", "floor", cafe_sofa), ("coffee-grinder", "appliance", "floor", grinder), ("record-player", "gadget", "floor", record_player), ("vintage-espresso-machine", "appliance", "floor", vintage_espresso),
    ("ceramic-mug", "tableware", "floor", ceramic_mug), ("string-lights", "lighting", "ceiling", string_lights), ("herb-pot", "plant", "floor", herb_pot), ("cafe-rug", "rug", "floor", cafe_rug),
    ("glass-latte-cup", "tableware", "floor", latte_glass), ("wicker-chair", "seat", "floor", wicker_chair), ("sheer-curtain", "window-decor", "floor", lambda: (curtain(), move(0, (0, 0, 0)), [ob.data.transform(Matrix.Diagonal((1.4, 1, 1, 1))) for ob in lib._parts])),
    ("gold-rim-cup", "tableware", "floor", lambda: cup(M("#1f3f5a", .2, coat=.8), trim=GOLD(), foam=True)), ("cake-stand", "counter-item", "floor", cake_stand), ("copper-coffee-roaster", "appliance", "floor", roaster)])
