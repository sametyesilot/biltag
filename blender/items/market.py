import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from lib import *
from shared import *

STEEL = lambda: M("#c9ccd2", .22, 1)
GRN = lambda: M("#3f8f5a", .45, coat=.3)
WHT = lambda: M("#f6f4ec", .5)


def apple(x, y, z, r=.036, c="#d0392c"):
    sphere(r, (x, y, z), M(c, .3, coat=.5), scale=(1, 1, .92), seg=10, rings=6); tube([(x, y, z + r * .8), (x + .003, y, z + r * 1.2)], .0018, M("#5a3b20", .8), seg=4)


def crate(w, d, h, m):
    for s in (-1, 1):
        for k in range(2):
            box((w, .012, h * .42), (0, s * d / 2, h * (.25 + .5 * k)), m, bevel=.002, seg=1); box((.012, d, h * .42), (s * w / 2, 0, h * (.25 + .5 * k)), m, bevel=.002, seg=1)
    box((w, d, .012), (0, 0, .006), m, bevel=0)


def apples():
    crate(.34, .24, .1, OAK())
    for i in range(20):
        apple(-.12 + (i % 5) * .06, -.075 + (i // 5 % 4) * .05, .075 + .008 * (i % 3), .033, "#d0392c" if i % 4 else "#8fb33d")


def fruit_crate():
    crate(.52, .34, .16, OAK()); box((.48, .3, .05), (0, 0, .06), M("#4d7a3a", .9), bevel=.01)
    for i in range(12):
        apple(-.2 + (i % 4) * .052, -.1 + (i // 4) * .075, .12, .036, "#d0392c")
    for i in range(9):
        sphere(.038, (.055 + (i % 3) * .07, -.1 + (i // 3) * .08, .12), M("#f08a24", .5), seg=10, rings=6)
    for i in range(16):
        sphere(.016, (-.02 + .01 * (i % 3) + .02 * (i // 8), -.1 + (i % 8) * .028, .135 + .012 * (i % 2)), M("#6a2f7a", .3, coat=.3), seg=6, rings=5)
    box((.2, .006, .1), (0, -.18, .1), WHT(), bevel=.002); text("FRESH", .045, (0, -.184, .1), GRN(), depth=.002, res=1)


def produce_stand():
    """İki katlı eğimli manav standı (raf üstü)."""
    w = DARK()
    for s in (-1, 1):
        box((.025, .4, .4), (s * .42, 0, .2), w)
    for k, (y, z) in enumerate(((-.09, .12), (.1, .28))):
        n = mark(); box((.82, .2, .015), (0, 0, 0), w); box((.82, .012, .05), (0, -.1, .02), w)
        for j in range(3):
            x0 = -.27 + j * .27; c, r = ((("#d0392c", .031), ("#f08a24", .032), ("#8fb33d", .031)), (("#d8432c", .03), ("#f2d43a", .032), ("#6a3a7a", .03)))[k][j]; box((.008, .19, .05), (x0 + .135, 0, .02), w, bevel=0) if j < 2 else None
            for i in range(8):
                sphere(r, (x0 - .09 + (i % 4) * .06, -.05 + (i // 4) * .065, .035), M(c, .35, coat=.4), seg=8, rings=5)
        move(n, (0, y, z), 0, .25)
    box((.84, .02, .1), (0, .19, .46), GRN(), bevel=.004); text("FRUIT & VEG", .06, (0, .178, .46), WHT(), depth=.002, res=1)


def bananas():
    y, t = M("#f2cb3a", .5), M("#5a4020", .8)
    for i in range(6):
        a = -.6 + i * .24; n = mark(); P = arc((0, 0, .0), .105, 200, 300, 9, "yz"); tube([(0, p[1], p[2] + .12) for p in P], .0165, y, seg=8); sphere(.0165, (0, P[0][1], P[0][2] + .12), y, seg=8, rings=5); sphere(.0165, (0, P[-1][1], P[-1][2] + .12), t, scale=(.7, .7, .7), seg=8, rings=5); move(n, (.0, .08, 0), a)
    cyl(.018, .035, (0, -.012, .075), t, seg=10)


def bread():
    c = mat("crust", rough=.7, tex=tex_wood("#a8662c", "#dca25a", 92, n=128), scale=.2); box((.12, .28, .12), (0, 0, .062), c, bevel=.045, seg=5)
    for i in range(4):
        box((.09, .012, .008), (0, -.09 + i * .06, .121), M("#f0d3a0", .8), rot=(0, 0, .5), bevel=.003, seg=1)
    spin(1.2)


def baguettes():
    c = mat("crust", rough=.7, tex=tex_wood("#a8662c", "#dca25a", 92, n=128), scale=.2); w = mat("wicker", rough=.9, tex=tex_grid("#b98a55", "#e0bb85", "#7a5530", 16, 128), scale=.12); lathe([(0, 0), (.085, 0), (.11, .2), (.1, .2), (.08, .015), (0, .015)], (0, 0, 0), w, 24)
    for i in range(5):
        a = i * 2.4; R = .045 if i else 0; b, t = Vector((R * .6 * math.cos(a), R * .6 * math.sin(a), .03)), Vector((R * 1.7 * math.cos(a), R * 1.7 * math.sin(a), .42 + .02 * (i % 3))); tube([b, (b + t) / 2, t], .026, c, seg=10); sphere(.026, t, c, scale=(1, 1, 1.4), seg=10, rings=6)
        for k in range(3):
            p = b.lerp(t, .62 + .13 * k); box((.036, .036, .006), p, M("#f0d3a0", .8), rot=(.5, .3, a), bevel=.002, seg=1)


def loaf(x, y, z, s=1., kind=0):
    n = mark(); c = mat("crust", rough=.7, tex=tex_wood("#a8662c", "#dca25a", 92, n=128), scale=.2)
    if kind == 0:
        sphere(.06, (0, 0, .03), c, scale=(1, 1, .65), seg=14, rings=8); [box((.07, .006, .004), (0, -.015 + k * .015, .068), M("#f0d3a0", .8), rot=(0, 0, .6), bevel=0) for k in range(3)]
    elif kind == 1:
        box((.17, .065, .055), (0, 0, .028), c, bevel=.025, seg=3)
    else:
        tube(arc((0, 0, .02), .034, 0, 340, 14, "xy"), .018, M("#b5702e", .55), seg=8, closed=True)
    move(n, (x, y, z), 0, 0, s)


def bakery_rack():
    k, w = BLACK(), OAK()
    for x in (-.32, .32):
        for y in (-.13, .13):
            tube([(x, y, 0), (x, y, .5)], .008, k, seg=6)
    for r, z in enumerate((.04, .2, .36)):
        box((.66, .28, .014), (0, 0, z), w, bevel=.003)
        for i in range(4):
            loaf(-.235 + i * .157, 0, z + .007, .95 if r != 1 else .85, (0, 1, 2)[r])
    box((.5, .012, .08), (0, -.13, .48), w, bevel=.003); text("BAKERY", .055, (0, -.137, .48), M("#4a2b18", .7), depth=.002, res=1)


def bakery_case():
    g, b = mat("case_glass", "#dff1f5", .03, alpha=.12), GOLD(); box((.8, .38, .08), (0, 0, .04), DARK(), bevel=.008); box((.76, .34, .004), (0, 0, .082), WHT(), bevel=0)
    for x in (-.39, .39):
        for y in (-.18, .18):
            tube([(x, y, .08), (x, y, .48)], .007, b, seg=6)
    box((.8, .38, .02), (0, 0, .485), DARK(), bevel=.005); box((.72, .3, .008), (0, .02, .28), g, bevel=0)
    for i in range(4):
        loaf(-.27 + i * .18, -.02, .084, .9, i % 3); loaf(-.27 + i * .18, .03, .284, .85, (i + 2) % 3)
    for y in (-.181, .181):
        box((.77, .004, .39), (0, y, .28), g, bevel=0)
    box((.7, .02, .006), (0, -.12, .473), M("#ffe7b0", .5, emit=4), bevel=0)


def milk():
    w = WHT(); box((.095, .095, .19), (0, 0, .095), w, bevel=.003); b = M("#2f7fc4", .45); box((.097, .097, .05), (0, 0, .03), b, bevel=.003); bm = bmesh.new(); h = .0475; v = [bm.verts.new(p) for p in ((-h, -h, .19), (h, -h, .19), (h, h, .19), (-h, h, .19), (-h, 0, .235), (h, 0, .235))]
    for f in ((0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5)):
        bm.faces.new([v[i] for i in f])
    lib._finish(bm, b, (0, 0, 0), (0, 0, 0)); box((.095, .004, .025), (0, 0, .245), w, bevel=0); text("MILK", .032, (0, -.0485, .13), b, depth=.002, res=1); cyl(.014, .015, (.0, -.024, .208), M("#d0392c", .4), seg=16, rot=(.75, 0, 0))


def peas():
    """Küçük buz kutusunda donmuş bezelye paketi."""
    b, w = M("#3f86b4", .45, coat=.2), M("#eef3f5", .4); R = random.Random(4); box((.5, .36, .30), (0, 0, .16), b, bevel=.025, seg=3); box((.52, .38, .03), (0, 0, .025), M("#2d658a", .6), bevel=.012)
    for s in (-1, 1):                                       # beyaz ağız çerçevesi + katlanır kulp
        box((.53, .045, .035), (0, s * .172, .322), w, bevel=.012, seg=3); box((.045, .30, .035), (s * .2425, 0, .322), w, bevel=.012, seg=3); tube([(s * .256, -.09, .25), (s * .285, -.08, .235), (s * .285, .08, .235), (s * .256, .09, .25)], .008, w, seg=10)
    box((.44, .30, .01), (0, 0, .312), w, bevel=0); box((.30, .004, .11), (0, -.181, .17), w, bevel=.002); text("FROZEN", .06, (0, -.185, .17), M("#2d658a", .5), depth=.002, res=2)
    for i in range(64):
        k = R.uniform(.030, .044); box((k, k * .9, k * .8), (R.uniform(-.20, .20), R.uniform(-.13, .13), .325 + R.uniform(0, .018)), mat("ice", "#dff0f7", .06, coat=1), rot=(R.random() * 3, R.random() * 3, R.random() * 3), bevel=.007, seg=1)
    n = mark(); box((.2, .055, .26), (0, 0, .13), M("#2f8f4a", .35, coat=.6), bevel=.022, seg=3); text("PEAS", .06, (0, -.0295, .19), WHT(), depth=.002, res=1); cyl(.06, .002, (0, -.0275, .1), WHT(), seg=28, rot=(PI / 2, 0, 0), bevel=0)
    for i in range(8):
        a = i * 2.4; r = .013 * i ** .5; sphere(.012, (r * math.cos(a) * 1.1, -.032, .1 + r * math.sin(a) * 1.1), M("#7fc84a", .35, coat=.4), seg=10, rings=6)
    move(n, (0, .0, .31), .15, -.2)


def ice_freezer():
    w, b = M("#f2f6f8", .3, coat=.5), M("#e26a94", .4, coat=.4); box((1.0, .62, .78), (0, 0, .42), w, bevel=.03, seg=3); box((.96, .58, .05), (0, 0, .025), BLACK(), bevel=0); box((1.0, .012, .3), (0, -.306, .42), b, bevel=.004); text("ICE CREAM", .14, (0, -.314, .42), WHT(), depth=.006, res=1)
    for i, c in enumerate(("#f7e7c4", "#e58fa3", "#6b3a22", "#a8dcc0", "#f2c65a", "#b58fd0")):
        x, y = -.3 + (i % 3) * .3, -.12 + (i // 3) * .25; box((.26, .22, .02), (x, y, .805), STEEL(), bevel=.004); box((.23, .19, .03), (x, y, .815), M(c, .6), bevel=.014, seg=3); sphere(.05, (x, y, .83), M(c, .6), scale=(1, .9, .55), seg=12, rings=7)
    box((.98, .6, .006), (0, 0, .9), mat("fg", "#dff1f5", .03, alpha=.14), bevel=0)
    for s in (-1, 1):
        box((.02, .62, .1), (s * .49, 0, .855), STEEL()); box((1.0, .02, .1), (0, s * .3, .855), STEEL())


def fridge_display():
    k, g = M("#2b3238", .4), mat("fd_glass", "#dff1f5", .03, alpha=.1); box((.95, .06, 1.95), (0, .3, .975), k, bevel=0); box((.95, .66, .25), (0, 0, .125), k, bevel=.01); box((.95, .66, .2), (0, 0, 1.85), GRN(), bevel=.01); text("COLD DRINKS", .09, (0, -.333, 1.85), WHT(), depth=.004, res=1)
    for s in (-1, 1):
        box((.04, .64, 1.5), (s * .455, 0, 1.0), k); box((.015, .02, 1.46), (s * .425, -.28, 1.0), M("#e8f6ff", .4, emit=3.5), bevel=0)
    cols = ("#d0392c", "#f08a24", "#3f9a4b", "#2f7fc4", "#f2d43a", "#f4f1ea")
    for r in range(4):
        z = .26 + r * .37; box((.87, .56, .012), (0, 0, z), STEEL(), bevel=0)
        for i in range(8):
            c = cols[(i // 2 + r) % 6]; lathe([(0, 0), (.034, 0), (.034, .15), (.013, .2), (.013, .22), (0, .22)], (-.36 + i * .103, -.17, z + .006), M(c, .25, coat=.5), 8); cyl(.015, .015, (-.36 + i * .103, -.17, z + .226), WHT(), seg=6, bevel=0)
    for s in (-1, 1):
        box((.45, .012, 1.5), (s * .23, -.325, 1.0), g, bevel=0); tube([(s * .03, -.34, .8), (s * .03, -.34, 1.2)], .009, STEEL())


def price_sign():
    box((.56, .02, .36), (0, -.01, 0), M("#f2c23a", .5), bevel=.006); box((.5, .004, .3), (0, -.0215, 0), M("#d0392c", .5), bevel=0); text("$2.99", .15, (0, -.0245, .035), WHT(), depth=.003, res=1); text("SPECIAL PRICE", .042, (0, -.0245, -.095), M("#f2d43a", .5), depth=.002, res=1)


def neon_sale():
    box((1.1, .02, .46), (0, -.01, 0), M("#14151c", .2, coat=1), bevel=.01); r, y, c = M("#ff3b5f", .4, emit=5), M("#ffd24a", .4, emit=5), M("#4fd8ff", .4, emit=5); text("SALE", .3, (0, -.045, .03), r, depth=.018, res=1); tube([(-.51, -.04, -.19), (.51, -.04, -.19), (.51, -.04, .19), (-.51, -.04, .19)], .008, c, closed=True); tube([(-.36, -.04, -.12), (.36, -.04, -.12)], .007, y)
    for s in (-1, 1):
        tube([(s * .44 + .035 * math.cos(math.radians(a)) * (1 if i % 2 else .42), -.04, .04 + .07 * math.sin(math.radians(a)) * (1 if i % 2 else .42)) for i, a in enumerate(range(90, 450, 36))], .005, y, seg=6, closed=True)


def aisle_sign():
    for s in (-1, 1):
        tube([(s * .4, 0, 0), (s * .4, 0, -.22)], .003, STEEL(), seg=5)
    box((1.0, .03, .34), (0, 0, -.39), GRN(), bevel=.008); cyl(.11, .008, (-.34, -.014, -.39), WHT(), seg=32, rot=(PI / 2, 0, 0), bevel=0); text("3", .15, (-.34, -.0235, -.39), GRN(), depth=.003, res=1)
    for i, t in enumerate(("FRUIT", "BREAD", "MILK")):
        text(t, .07, (-.16, -.0165, -.3 - i * .09), WHT(), depth=.003, align="LEFT", res=1)


def scale_():
    b = M("#eef0f0", .35, coat=.4); box((.32, .3, .08), (0, 0, .04), b, bevel=.02, seg=3); box((.3, .24, .012), (0, .02, .095), STEEL(), bevel=.004); box((.03, .03, .22), (0, .13, .2), STEEL()); box((.26, .05, .11), (0, .12, .34), b, bevel=.012); box((.22, .004, .07), (0, .0935, .34), M("#17251c", .2), bevel=0); text("1.25 kg", .042, (0, .091, .34), M("#6fffa0", .4, emit=3), depth=.001, res=1)
    for i in range(3):
        apple(-.05 + i * .05, .02 + (i % 2) * .03, .132, .033)


def register():
    k, w = M("#2b3238", .45), M("#e9ebec", .4, coat=.3); box((.42, .4, .1), (0, 0, .05), k, bevel=.01); box((.12, .006, .02), (0, -.2, .05), STEEL(), bevel=.002); box((.3, .24, .06), (-.03, .0, .13), w, bevel=.015); n = mark()
    for r in range(4):
        for c in range(5):
            box((.034, .028, .012), (-.09 + c * .042, .05 - r * .036, 0), M(("#f6f4ec", "#f6f4ec", "#f6f4ec", "#f2b42c", "#d0392c")[c], .5), bevel=.004, seg=1)
    move(n, (-.03, -.02, .163)); n = mark(); box((.32, .02, .22), (0, 0, .11), k, bevel=.008); im = canvas(128, 192, "#12385c"); im[14:50, 12:180] = rgb("#3f9a4b"); im[64:74, 12:120] = im[84:94, 12:140] = rgb("#9fc4e0"); panel(.29, .19, (0, -.0112, .112), mat("reg_screen", tex=im, emit=1.2, rough=.2)); text("$12.40", .04, (0, -.0125, .0515), WHT(), depth=.001, res=1); move(n, (-.03, .13, .2), 0, -.15); box((.04, .04, .1), (-.03, .14, .17), k)
    box((.1, .14, .09), (.15, .05, .145), k, bevel=.012); box((.07, .002, .12), (.15, .02, .235), M("#fbf9f2", .8), rot=(-.2, 0, 0), bevel=0)


def basket():
    r = M("#d0392c", .4, coat=.3)
    for z, w, d in ((.02, .34, .22), (.08, .36, .24), (.14, .38, .26), (.2, .4, .28)):
        tube([(-w / 2, -d / 2, z), (w / 2, -d / 2, z), (w / 2, d / 2, z), (-w / 2, d / 2, z)], .008 if z < .2 else .013, r, closed=True, seg=6)
    for i in range(9):
        x = -.16 + i * .04
        for s in (-1, 1):
            tube([(x, s * .11, .02), (x * 1.17, s * .14, .2)], .004, r, seg=4)
    for i in range(6):
        y = -.1 + i * .04
        for s in (-1, 1):
            tube([(s * .17, y, .02), (s * .2, y * 1.25, .2)], .004, r, seg=4)
    box((.34, .22, .012), (0, 0, .012), r, bevel=.003); tube([(0, -.14, .2), (0, -.13, .3), (0, 0, .35), (0, .13, .3), (0, .14, .2)], .009, BLACK()); apple(-.07, 0, .055); box((.07, .07, .15), (.06, .02, .09), WHT(), bevel=.003)


def paper_bag():
    k = mat("kraft", rough=.9, tex=tex_plaster("#c69a66", 7, .1, 256), scale=.3); w, d, h = .26, .16, .34
    for s in (-1, 1):
        box((w, .003, h), (0, s * d / 2, h / 2), k, bevel=0); box((.003, d, h), (s * w / 2, 0, h / 2), k, bevel=0)
    box((w, d, .004), (0, 0, .002), k, bevel=0); c = M("#dca25a", .7)
    for x, a in ((-.07, .2), (-.03, -.1)):
        tube([(x, .02, .05), (x + a * .2, .02, .46)], .024, c, seg=10); sphere(.024, (x + a * .2, .02, .46), c, seg=10, rings=6)
    for i in range(7):
        leaf(.16, .06, (.06, 0, .3), M("#4d9a3c", .6), yaw=i * .9, pitch=1.1, droop=.6, seg=3)
    apple(.03, -.045, .33); apple(.09, -.04, .335, .034, "#f08a24"); box((.12, .002, .12), (0, -.0825, .17), GRN(), bevel=0); text("MARKET", .027, (0, -.0845, .17), WHT(), depth=.001, res=1)


def cart(m, handle, smart=False, fill=False):
    W, D, z0, z1 = .42, .66, .42, .78
    for z, k in ((z0, .82), ((z0 + z1) / 2, .91), (z1, 1.)):
        w, d = W * k, D * k; tube([(-w / 2, -d / 2, z), (w / 2, -d / 2, z), (w / 2, d / 2, z), (-w / 2, d / 2, z)], .008, m, closed=True, seg=6)
    for i in range(9):
        t = -.5 + i / 8
        for s in (-1, 1):
            tube([(s * W * .41, t * D * .82, z0), (s * W / 2, t * D, z1)], .004, m, seg=4)
            if i % 2 == 0:
                tube([(t * W * .82, s * D * .41, z0), (t * W, s * D / 2, z1)], .004, m, seg=4)
        tube([(-W * .41, t * D * .82, z0), (W * .41, t * D * .82, z0)], .003, m, seg=4)
    for s in (-1, 1):
        tube([(s * .18, -.3, .1), (s * .19, .3, .14), (s * .2, .33, .45), (s * .21, .37, .95)], .012, m)
        for y in (-.3, .28):
            cyl(.045, .025, (s * .18 - .0125, y, .045), BLACK(), seg=16, rot=(0, PI / 2, 0)); box((.03, .04, .05), (s * .18, y, .1), m)
    tube([(-.22, .37, .95), (.22, .37, .95)], .017, handle)
    if smart:
        n = mark(); box((.26, .018, .18), (0, 0, 0), BLACK(), bevel=.006); im = canvas(128, 192, "#0f4c5c"); im[20:108, 16:90] = rgb("#5fe0b0"); im[80:92, 104:176] = im[56:68, 104:160] = rgb("#e9f6f2"); panel(.235, .155, (0, -.0095, 0), mat("cart_screen", tex=im, emit=1.5, rough=.2)); move(n, (0, .34, 1.06), PI, -.5); tube([(-.21, -.33, .8), (.21, -.33, .8)], .009, M("#4fe0ff", .4, emit=4)); tube([(0, .36, .95), (0, .34, 1.0)], .012, BLACK())
    if fill:
        for i in range(8):
            apple(-.1 + (i % 4) * .07, -.18 + (i // 4) * .08, z0 + .05)
        box((.1, .1, .22), (.08, .1, z0 + .12), WHT(), bevel=.004); box((.12, .24, .11), (-.08, .12, z0 + .06), M("#dca25a", .7), bevel=.04, seg=3)


export_items("market", [
    ("shopping-basket", "basket", "floor", basket), ("apples", "produce", "floor", apples), ("loaf-of-bread", "grocery", "floor", bread), ("milk-carton", "grocery", "floor", milk),
    ("price-sign", "signage", "wall", price_sign), ("weighing-scale", "checkout", "floor", scale_), ("shopping-cart", "cart", "floor", lambda: cart(STEEL(), M("#d0392c", .4))), ("produce-stand", "produce", "floor", produce_stand),
    ("cash-register", "checkout", "floor", register), ("fridge-display", "appliance", "floor", fridge_display), ("neon-sale-sign", "signage", "wall", neon_sale), ("baguette", "bakery", "floor", baguettes),
    ("frozen-peas", "frozen", "floor", peas), ("bananas", "produce", "floor", bananas), ("paper-bag", "basket", "floor", paper_bag), ("fruit-crate", "produce", "floor", fruit_crate), ("bakery-rack", "bakery", "floor", bakery_rack),
    ("hanging-aisle-sign", "hanging-signage", "ceiling", aisle_sign), ("ice-cream-freezer", "frozen", "floor", ice_freezer), ("smart-cart", "cart", "floor", lambda: cart(M("#4d5964", .35, .7), BLACK(), smart=True)),
    ("glass-bakery-case", "bakery", "floor", bakery_case), ("golden-shopping-cart", "cart", "floor", lambda: cart(GOLD(), M("#7a1f28", .4, coat=.5), fill=True))])
