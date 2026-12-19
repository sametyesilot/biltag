import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from lib import *
from shared import *

STEEL = lambda: M("#c9ccd2", .22, 1)
DKS = lambda: M("#3a424b", .45, .6)
BLUE = lambda: M("#1f5fa8", .4, coat=.3)
WHT = lambda: M("#f6f6f2", .5)


def pole(h, r=.022, y=0):
    cyl(r, h, (0, y, 0), DKS(), seg=16); cyl(.09, .03, (0, 0, 0), DKS(), seg=24, bevel=.01)


def wheel(x, y, z, r, w=.06, hub="#c9ccd2"):
    cyl(r, w, (x, y + w / 2, z), M("#1b1c1f", .85), seg=18, rot=(PI / 2, 0, 0), bevel=.008); cyl(r * .55, w + .006, (x, y + w / 2 + .003, z), M(hub, .3, .9), seg=12, rot=(PI / 2, 0, 0))


def bus_icon(x, z, k, y, m, hole):
    box((.2 * k, .004, .15 * k), (x, y, z), m, bevel=.0015, seg=1)
    for i in (-1, 0, 1):
        box((.05 * k, .003, .05 * k), (x + i * .061 * k, y - .002, z + .025 * k), hole, bevel=0)
    for i in (-1, 1):
        cyl(.02 * k, .006, (x + i * .055 * k, y + .001, z - .075 * k), m, seg=14, rot=(PI / 2, 0, 0), bevel=0)


def stop_sign():
    pole(2.2, y=.035); box((.42, .03, .52), (0, 0, 1.94), BLUE(), bevel=.012); text("BUS", .13, (0, -.0165, 2.08), WHT(), depth=.004, res=1); bus_icon(0, 1.88, 1.4, -.017, WHT(), BLUE())
    box((.26, .02, .34), (0, -.02, 1.3), WHT(), bevel=.005); box((.22, .002, .05), (0, -.031, 1.43), BLUE(), bevel=0)
    for i in range(7):
        box((.2, .001, .008), (0, -.0305, 1.37 - i * .03), M("#9aa4ae", .7), bevel=0)


def route_sign():
    pole(1.9, y=.034); box((.34, .028, .34), (0, 0, 1.72), M("#f2b42c", .4, coat=.3), bevel=.1 * .12); text("42", .2, (0, -.0155, 1.72), M("#1d2126", .6), depth=.004, res=1); box((.34, .024, .1), (0, 0, 1.48), BLUE(), bevel=.006); text("CENTER", .06, (0, -.0135, 1.48), WHT(), depth=.003, res=1)


def digital_timetable():
    pole(1.5, .035); box((.72, .08, .46), (0, 0, 1.72), BLACK(), bevel=.012); box((.68, .004, .42), (0, -.0405, 1.72), M("#0b0d10", .15, coat=1), bevel=0); a, g = M("#ffb52e", .5, emit=3), M("#5fe08a", .5, emit=3)
    for i, (r, d, t) in enumerate((("12", "PARK", "3"), ("42", "CENTER", "7"), ("8", "SCHOOL", "11"))):
        z = 1.84 - i * .12; text(r, .075, (-.31, -.044, z), a, depth=.002, align="LEFT", res=1); text(d, .065, (-.17, -.044, z), a, depth=.002, align="LEFT", res=1); text(t, .075, (.31, -.044, z), g, depth=.002, align="RIGHT", res=1)


def totem():
    b = M("#14181f", .25, .3, coat=.6); box((.56, .16, .06), (0, 0, .03), DKS(), bevel=.01); box((.5, .12, 2.0), (0, 0, 1.05), b, bevel=.025, seg=3); n, w = 512, 256; y, x = np.mgrid[0:n, 0:w]; im = mix("#0b2f55", "#1f8fb5", y / n)
    for k in range(5):
        im[300 - k * 48:334 - k * 48, 20:236] = rgb("#134a75")
    r = np.abs(x - 128 - 50 * np.sin(y / 30.)); im[(r < 3) & (y > 360) & (y < 470)] = rgb("#ffd45f"); im[40:60, 20:236] = rgb("#ffd45f")
    panel(.42, 1.25, (0, -.0615, 1.3), mat("totem_screen", tex=im, emit=1.3, rough=.15)); w_ = M("#ffffff", .5, emit=2); text("CITY LINE", .07, (0, -.063, 1.87), w_, depth=.001, res=1)
    for i, (a, t) in enumerate((("42", "2 MIN"), ("12", "5 MIN"), ("T1", "8 MIN"))):
        z = 1.45 - i * .118; text(a, .06, (-.17, -.063, z), w_, depth=.001, align="LEFT", res=1); text(t, .05, (.17, -.063, z), M("#8effb0", .5, emit=2), depth=.001, align="RIGHT", res=1)
    for s in (-1, 1):
        box((.008, .125, 1.9), (s * .247, 0, 1.06), M("#4fe0ff", .4, emit=4), bevel=0)


def bench(kind):
    if kind == "smart":
        w = M("#eef0f0", .3, coat=.6); box((1.5, .46, .07), (0, 0, .42), w, bevel=.03, seg=4)
        for s in (-1, 1):
            box((.16, .42, .4), (s * .6, 0, .2), w, bevel=.03, seg=3)
        box((1.45, .02, .02), (0, -.2, .372), M("#4fe0ff", .4, emit=4), bevel=0); box((.5, .3, .004), (0, .02, .4565), mat("solar", rough=.15, tex=tex_grid("#15305c", "#1c3d73", "#8fa6c4", 4, 128), scale=.25, coat=1), bevel=0)
        box((.14, .1, .012), (.48, -.05, .458), BLACK(), bevel=.005); text("USB", .035, (.48, -.05, .465), M("#4fe0ff", .4, emit=3), (0, 0, 0), .001, res=1)
        tube([(-.7, .2, .42), (-.7, .26, .84), (.7, .26, .84), (.7, .2, .42)], .018, ALU()); box((1.3, .02, .16), (0, .255, .74), w, bevel=.009, seg=3); return
    w, k = (OAK() if kind == "wood" else DARK()), DKS()
    for i in range(4):
        box((1.45, .085, .028), (0, -.15 + i * .1, .44), w, bevel=.008)
    for i in range(3):
        box((1.45, .026, .085), (0, .215 + i * .018, .58 + i * .11), w, rot=(-.16, 0, 0), bevel=.008)
    for s in (-1, 1):
        x = s * .58; tube([(x, -.18, 0), (x, -.16, .41), (x, .17, .41), (x, .28, .86)], .02, k); tube([(x, .2, 0), (x, .15, .41)], .02, k); tube([(x, -.17, .42), (x, -.18, .62), (x, .2, .64)], .014, k)
    if kind == "heated":
        for i in range(3):
            tube([(-.66, -.1 + i * .1, .452), (.66, -.1 + i * .1, .452)], .007, M("#ff6a2c", .4, emit=4), seg=6)
        box((.16, .1, .12), (.5, -.02, .35), k); sphere(.01, (.5, -.072, .35), M("#ff6a2c", .4, emit=4), seg=8, rings=6)


def bin_(x=0, c="#4a565f", lid=None, r=.17, word=None):
    lathe([(0, .02), (r * .85, .02), (r, .72), (r * 1.05, .74), (r * 1.05, .78), (r * .9, .78), (r * .85, .1), (0, .1)], (x, 0, 0), M(c, .5, .2), 28); cyl(r * .9, .02, (x, 0, 0), BLACK(), seg=24); L = M(lid or "#2b3238", .45)
    lathe([(r * 1.04, .78), (r * .95, .86), (r * .55, .92)], (x, 0, 0), L, 28); cyl(r * .6, .01, (x, 0, .86), M("#101214", .9), seg=24)
    if word:
        box((.15, .006, .1), (x, -r * .97, .48), WHT(), rot=(-.04, 0, 0), bevel=.002); text(word, .042, (x, -r * .97 - .005, .48), M(c, .6), depth=.002, res=1)


def recycling():
    for x, c, w in ((-.36, "#2f6fb0", "PAPER"), (0, "#e2b43a", "CANS"), (.36, "#3f9a4b", "GLASS")):
        bin_(x, c, c, .155, w)
    box((1.12, .36, .02), (0, 0, .01), DKS(), bevel=.004)


def bike_rack():
    s = STEEL(); box((1.1, .06, .02), (0, 0, .01), s, bevel=.004)
    for i in range(4):
        x = -.42 + i * .28; tube([(x, -.2, .01), (x, -.2, .5)] + arc((x, 0, .5), .2, 180, 0, 10, "yz") + [(x, .2, .01)], .018, s)


def transit_map():
    n, W = 384, 576; im = canvas(n, W, "#f7f5ec"); y, x = np.mgrid[0:n, 0:W]; R = np.abs(y - 90 - 40 * np.sin(x / 90.)) < 16; im[R] = rgb("#bfe0ea")
    framed(.96, .64, im, DKS(), t=.03); L = (("#d0392c", [(-.4, .2), (-.15, .2), (.1, -.05), (.4, -.05)]), ("#2f6fb0", [(-.4, -.12), (-.1, -.12), (.15, .13), (.4, .13)]), ("#3f9a4b", [(-.28, .25), (-.28, -.05), (-.1, -.22), (.3, -.22)]), ("#e2a52e", [(.25, .25), (.25, -.15), (.1, -.22)]))
    for c, P in L:
        m = M(c, .5); tube([(a, -.017, b) for a, b in P], .0085, m, seg=6)
        for (a, b), (d, e) in zip(P, P[1:]):
            for t in (0, .5, 1):
                cyl(.015, .004, (a + (d - a) * t, -.024, b + (e - b) * t), WHT(), seg=12, rot=(PI / 2, 0, 0), bevel=0)
    text("CITY TRANSIT MAP", .045, (0, -.015, .285), M("#24303c", .6), depth=.001, res=1)


def ticket_machine():
    b, k = M("#d9a12a", .4, coat=.5), BLACK(); box((.62, .46, 1.65), (0, 0, .865), b, bevel=.025, seg=3); box((.6, .44, .06), (0, 0, .03), k); box((.54, .02, 1.0), (0, -.228, 1.05), M("#2b3238", .4), bevel=.006)
    im = canvas(192, 256, "#1f5fa8"); im[20:80, 16:120] = rgb("#5fc08a"); im[20:80, 136:240] = rgb("#f2b42c"); im[100:140, 16:240] = rgb("#e9f2fa"); panel(.36, .27, (-.05, -.2395, 1.32), mat("tm_screen", tex=im, emit=1.2, rough=.2)); text("TICKETS", .085, (0, -.2305, 1.62), M("#2b3238", .6), depth=.004, res=1)
    for r in range(4):
        for c in range(3):
            box((.028, .01, .022), (-.17 + c * .036, -.241, 1.08 - r * .03), STEEL(), bevel=.003, seg=1)
    box((.1, .012, .012), (.1, -.242, 1.07), M("#5fe08a", .4, emit=3), bevel=0); box((.06, .014, .03), (.1, -.242, .99), k, bevel=.003); box((.3, .02, .12), (0, -.238, .72), k, bevel=.006); box((.1, .002, .05), (.02, -.252, .72), M("#fbf3dc", .8), rot=(.3, .1, 0), bevel=0); text("$", .08, (.2, -.241, 1.0), M("#f2c65a", .5), depth=.003, res=1)


def street_lamp():
    k = M("#1f2a2c", .5, .5); lathe([(0, 0), (.13, 0), (.13, .05), (.08, .1), (.06, .3), (.035, .36), (.03, 2.05), (.05, 2.08), (.03, 2.12), (0, 2.12)], (0, 0, 0), k, 20); cyl(.09, .02, (0, 0, 2.12), k, seg=8); lathe([(.085, 2.14), (.12, 2.4)], (0, 0, 0), mat("lamp_glass", "#ffe9b8", .3, emit=2.2), 8, smooth=10)
    lathe([(.15, 2.4), (.13, 2.43), (.04, 2.52), (.02, 2.56), (0, 2.58)], (0, 0, 0), k, 8, smooth=10)
    for s in (-1, 1):
        tube([(0, 0, 1.75), (s * .18, 0, 1.82), (s * .28, 0, 1.75), (s * .24, 0, 1.69)], .012, k, seg=6)


def shelter():
    w, g, k = M("#eef0f0", .35, coat=.4), mat("sg", "#cfe6ea", .05, alpha=.16), DKS(); L = M("#fff0c8", .4, emit=3)
    for s in (-1, 1):
        box((.09, .09, 2.3), (s * 1.12, -.48, 1.15), w, bevel=.02, seg=3); box((.09, 1.2, .07), (s * 1.12, .02, 2.32), w, bevel=.015); box((.012, .8, 1.5), (s * 1.12, -.06, 1.15), g, bevel=0); box((.03, .8, .03), (s * 1.12, -.06, .4), k)
    box((2.45, 1.4, .06), (0, 0, 2.39), w, bevel=.025, seg=3); box((2.1, .03, .012), (0, .2, 2.355), L, bevel=0); box((2.1, .03, .012), (0, -.2, 2.355), L, bevel=0); box((2.15, .014, 1.5), (0, -.48, 1.15), g, bevel=0); box((2.15, .04, .04), (0, -.48, .4), k); box((2.3, .05, .17), (0, .715, 2.4), BLUE(), bevel=.01)
    n = mark(); text("BUS STOP", .12, (0, 0, 0), WHT(), depth=.006, res=1); move(n, (0, .742, 2.4), PI); text("BUS STOP", .12, (0, -.742, 2.4), WHT(), depth=.006, res=1); box((2.3, .05, .17), (0, -.715, 2.4), BLUE(), bevel=.01)


def scooter():
    k, g = M("#23262b", .5), M("#4fd08a", .35, coat=.6); box((.72, .15, .04), (-.02, 0, .13), k, bevel=.015, seg=3); box((.6, .13, .006), (-.02, 0, .153), g, bevel=0); wheel(-.44, 0, .1, .1, .05); wheel(.46, 0, .1, .1, .05); tube([(.33, 0, .14), (.43, 0, .2), (.37, 0, 1.05)], .024, g, seg=12); tube([(.37, -.23, 1.05), (.36, 0, 1.07), (.37, .23, 1.05)], .013, k)
    for s in (-1, 1):
        tube([(.37, s * .14, 1.053), (.37, s * .24, 1.05)], .02, k)
    sphere(.028, (.42, 0, .97), M("#fff3c8", .3, emit=5), seg=12, rings=8); box((.14, .07, .012), (-.45, 0, .215), k, rot=(0, -.2, 0)); box((.012, .05, .02), (-.52, 0, .2), M("#ff3b3b", .4, emit=4)); tube([(-.15, .06, .12), (-.2, .17, .01)], .008, STEEL())


def city_bike():
    c, k = M("#d9473f", .3, coat=.6), M("#23262b", .6); r = .33; F, R_ = (.53, 0, r), (-.5, 0, r)
    for p in (F, R_):
        tube(arc(p, r - .015, 0, 350, 36), .017, M("#1b1c1f", .85), seg=8, closed=True); tube(arc(p, r - .04, 0, 350, 30), .007, STEEL(), seg=5, closed=True); cyl(.02, .07, (p[0], .035, p[2]), STEEL(), seg=12, rot=(PI / 2, 0, 0))
        for i in range(10):
            a = i * PI / 5; tube([p, (p[0] + (r - .04) * math.cos(a), 0, p[2] + (r - .04) * math.sin(a))], .0016, STEEL(), seg=3)
        tube(arc(p, r + .025, 20 if p is R_ else 40, 170 if p is R_ else 150, 14), .011, c, seg=6)
    B, St, Hd = (-.07, 0, .28), (-.2, 0, .78), (.4, 0, .82)
    for a, b in ((B, St), (B, (.42, 0, .7)), (R_, B), (R_, St), (F, Hd), ((-.14, 0, .5), (.41, 0, .77))):
        tube([a, b], .015, c)
    tube([St, (-.22, 0, .88)], .012, STEEL()); sphere(.09, (-.24, 0, .91), DARK(), scale=(1.5, .9, .4), seg=16, rings=8); tube([Hd, (.38, 0, .98)], .012, STEEL()); tube([(.24, -.26, 1.0), (.36, -.2, 1.02), (.4, 0, .98), (.36, .2, 1.02), (.24, .26, 1.0)], .011, STEEL())
    for s in (-1, 1):
        tube([(.22, s * .262, .998), (.32, s * .23, 1.012)], .017, DARK()); box((.08, .05, .015), (-.07 + s * .13, s * .09, .28 - s * .09), k); tube([(-.07, s * .05, .28), (-.07 + s * .13, s * .06, .28 - s * .09)], .009, STEEL())
    cyl(.075, .008, (-.07, -.03, .28), STEEL(), seg=24, rot=(PI / 2, 0, 0)); w = mat("wicker", rough=.9, tex=tex_grid("#b98a55", "#e0bb85", "#7a5530", 16, 128), scale=.12); box((.2, .28, .19), (.58, 0, .88), w, bevel=.02); box((.17, .25, .01), (.58, 0, .977), M("#3a2a1a", .9), bevel=0)


def big_bus():
    """Yan durak için kompakt ölçekli çift katlı otobüs."""
    r, g, k = M("#c4201f", .25, coat=1), M("#17232e", .08, coat=1), BLACK(); L, W, H = 1.85, .78, 1.5; box((L, W, H - .12), (0, 0, .12 + (H - .12) / 2), r, bevel=.07, seg=4); box((L - .04, W - .03, .1), (0, 0, .13), k, bevel=.01)
    for s in (-1, 1):
        y = s * (W / 2 - .004)
        for z, x0, x1 in ((.68, -.55, .86), (1.2, -.86, .86)):
            c = 5 if z < 1 else 6; w = (x1 - x0) / c
            for i in range(c):
                box((w - .03, .014, .27), (x0 + w * (i + .5), y, z), g, bevel=.005, seg=1)
        box((L - .16, .012, .025), (0, y, .94), M("#f2d9a0", .4), bevel=0); wheel(-.55, s * .33, .13, .13, .1); wheel(.58, s * .33, .13, .13, .1)
    box((.24, .014, .56), (-.735, -W / 2 + .004, .5), g, bevel=.005); box((.008, .016, .56), (-.735, -W / 2 + .003, .5), r, bevel=0); text("CITY BUS", .11, (.2, -W / 2 - .003, .4), M("#f6f6f2", .5), depth=.006, res=1)
    for x, s in ((-L / 2, -1), (L / 2, 1)):
        for z in (.68, 1.2):
            box((.014, W - .14, .3), (x + -s * .004, 0, z), g, bevel=.005)
        for y in (-.28, .28):
            cyl(.04, .012, (x - s * .006, y, .34), M("#fff3c8" if s < 0 else "#ff3b3b", .3, emit=3), seg=16, rot=(0, s * PI / 2, 0))
    box((.5, .012, .1), (-.2, -W / 2 + .002, .94), k, bevel=.003); text("42 CENTER", .065, (-.2, -W / 2 - .006, .94), M("#ffb52e", .5, emit=4), depth=.002, res=1)


def tram():
    w, g, b, k = M("#f2f3ef", .25, coat=.8), M("#17232e", .08, coat=1), M("#1f9a8a", .3, coat=.6), BLACK(); L, W, H = 1.9, .74, 1.2; box((L, W, H - .1), (0, 0, .1 + (H - .1) / 2), w, bevel=.1, seg=5); box((L - .08, W - .06, .1), (0, 0, .09), k, bevel=.01)
    for s in (-1, 1):
        y = s * (W / 2 - .004); box((L - .2, .014, .34), (0, y, .84), g, bevel=.006); box((L - .2, .013, .16), (0, y, .34), b, bevel=.004); box((L - .2, .016, .016), (0, y, .46), M("#4fffe0", .4, emit=4), bevel=0)
        for x in (-.45, .45):
            box((.26, .018, .78), (x, y, .62), g, bevel=.005); box((.01, .02, .78), (x, y, .62), w, bevel=0)
        for x in (-.6, .6):
            wheel(x, s * .3, .08, .08, .05)
        box((.014, W - .16, .42), (s * (L / 2 - .004), 0, .82), g, bevel=.006)
        for yy in (-.25, .25):
            box((.012, .12, .03), (s * (L / 2 - .003), yy, .42), M("#fff3c8" if s < 0 else "#ff3b3b", .3, emit=4), bevel=.004)
    text("TRAM T1", .1, (0, -W / 2 - .004, .34), M("#f6f6f2", .5), depth=.006, res=1); box((.7, .4, .07), (0, 0, H + .02), M("#c5cac8", .5), bevel=.02); tube([(-.1, 0, H + .05), (.14, 0, H + .17), (-.06, 0, H + .29)], .012, k); box((.04, .5, .015), (-.06, 0, H + .3), k)


def planter():
    w = DARK()
    for i in range(3):
        box((.9, .36, .11), (0, 0, .06 + i * .12), w, bevel=.01)
    box((.84, .3, .02), (0, 0, .345), M("#33241a", 1), bevel=0); g = M("#3f7d3f", .6); cols = ("#e2455a", "#f2c23a", "#f4f1ea", "#b05ac0", "#ff8a4c")
    for i in range(20):
        x, y = -.38 + (i % 10) * .085, (-.08 if i < 10 else .08) + random.uniform(-.03, .03); h = random.uniform(.48, .62); tube([(x, y, .34), (x, y, h)], .003, g, seg=4); m = M(cols[(i * 7) % 5], .6)
        for k in range(5):
            leaf(.034, .03, (x, y, h), m, yaw=k * 2 * PI / 5, pitch=.35, droop=.3, seg=2)
        sphere(.011, (x, y, h + .006), M("#f2a52e", .7), seg=6, rings=4)
        for k in range(2):
            leaf(.1, .03, (x, y, .36), g, yaw=i + k * PI, pitch=1., droop=.9, seg=3)


def newspaper_box():
    r = M("#c8322b", .35, coat=.6)
    for x in (-.15, .15):
        for y in (-.12, .12):
            box((.03, .03, .3), (x, y, .15), DKS())
    box((.42, .36, .6), (0, 0, .6), r, bevel=.02, seg=3); im = text_tex(.3, .26, "#f4f1e6", [(.7 - i * .09, .035, .52, .94) for i in range(7)] + [(.1, .42, .06, .46)], "#8a8a86"); panel(.3, .28, (0, -.172, .68), mat("news", tex=im, rough=.8)); text("DAILY NEWS", .04, (0, -.174, .79), M("#1d2126", .7), depth=.001, res=1)
    box((.34, .006, .34), (0, -.181, .68), mat("ng", "#dff1f5", .05, alpha=.15), bevel=0)
    for s in (-1, 1):
        box((.02, .016, .36), (s * .175, -.183, .68), r); box((.36, .016, .02), (0, -.183, .68 + s * .18), r)
    tube([(-.06, -.185, .46), (-.06, -.21, .46), (.06, -.21, .46), (.06, -.185, .46)], .007, STEEL()); text("NEWS", .1, (0, -.181, .385), M("#f6f6f2", .6), depth=.004, res=1)


def coffee_kiosk():
    w, g, c = DARK(), M("#2f6f66", .4, coat=.3), M("#f4ead6", .6); box((1.1, .7, .95), (0, .05, .475), g, bevel=.01)
    for i in range(12):
        box((.07, .02, .8), (-.49 + i * .089, -.305, .47), w, bevel=.005)
    box((1.2, .85, .05), (0, 0, .975), OAK(), bevel=.01); box((1.1, .04, .95), (0, .38, 1.45), g, bevel=0)
    for s in (-1, 1):
        box((.05, .05, .95), (s * .525, -.27, 1.45), g); box((.04, .65, .95), (s * .53, .07, 1.45), g, bevel=0)
        for i in range(8):                                  # yan yüz: ahşap çıta, pirinç çerçeveli afiş, raf ve tabela
            box((.02, .075, .86), (s * .557, -.255 + i * .087, .47), w, bevel=.005)
        k = mark(); box((.46, .02, .62), (0, 0, 1.46), OAK(), bevel=.006); box((.41, .006, .57), (0, -.012, 1.46), c, bevel=0); text("HOT", .13, (0, -.017, 1.65), M("#c9503a", .7), depth=.003, res=1); text("COFFEE", .09, (0, -.017, 1.54), w, depth=.003, res=1)
        lathe([(0, 0), (.045, 0), (.062, .12), (0, .12)], (-.01, -.03, 1.26), M("#c9503a", .5, coat=.3), 18); tube([(.048, -.03, 1.35), (.085, -.03, 1.335), (.08, -.03, 1.295), (.043, -.03, 1.285)], .007, M("#c9503a", .5, coat=.3))
        for i in (-1, 0, 1):
            tube([(i * .028 - .01, -.02, 1.40 + t * .02 ) if t % 2 else (i * .028 + .002, -.02, 1.40 + t * .02) for t in range(5)], .004, w, seg=5)
        for ob in lib._parts[k:]:
            ob.data.transform(Matrix.Translation((s * .558, .07, 0)) @ Matrix.Rotation(s * PI / 2, 4, "Z"))
    box((1.16, .78, .06), (0, .03, 1.95), g, bevel=.01)
    for i in range(8):
        box((.146, .4, .012), (-.511 + i * .146, -.5, 1.86), M("#c9503a", .7) if i % 2 else c, rot=(.35, 0, 0), bevel=0); cyl(.073, .012, (-.511 + i * .146, -.69, 1.775), M("#c9503a", .7) if i % 2 else c, seg=14, rot=(PI / 2, 0, 0), bevel=0)
    box((.8, .04, .2), (0, -.36, 2.06), w, bevel=.01); text("COFFEE", .14, (0, -.385, 2.06), M("#ffd98a", .4, emit=2), depth=.01, res=1); n = mark(); box((.34, .26, .3), (0, 0, .15), STEEL(), bevel=.02); box((.3, .02, .08), (0, -.135, .22), BLACK()); move(n, (-.25, .12, 1.0))
    for i in range(3):
        lathe([(0, 0), (.026, 0), (.036, .09), (0, .09)], (.12 + i * .11, -.2, 1.0), c, 16); cyl(.038, .01, (.12 + i * .11, -.2, 1.09), BLACK(), seg=16)


def banner():
    k = DKS(); tube([(-.95, 0, -.03), (.95, 0, -.03)], .012, k)
    for s in (-1, 1):
        tube([(s * .8, 0, -.03), (s * .8, 0, 0)], .006, k, seg=5)
    bm = bmesh.new(); L = bm.loops.layers.uv.verify(); n = 24; n_, W = 128, 512; im = canvas(n_, W, "#1f5fa8"); im[:14] = rgb("#f2b42c"); im[-10:] = rgb("#f2b42c"); V = [[bm.verts.new((-.9 + 1.8 * i / n, .018 * math.sin(i * .9) * (1 if z < -.1 else .15), z)) for i in range(n + 1)] for z in (-.42, -.035)]
    for i in range(n):
        f = bm.faces.new((V[0][i], V[0][i + 1], V[1][i + 1], V[1][i]))
        for l, uv in zip(f.loops, ((i / n, 0), ((i + 1) / n, 0), ((i + 1) / n, 1), (i / n, 1))):
            l[L].uv = uv
    lib._finish(bm, mat("banner", tex=im, rough=.9), (0, 0, 0), (0, 0, 0), uv=None, smooth=80); text("RIDE THE BUS!", .17, (0, -.024, -.225), M("#f6f6f2", .7), depth=.002, res=1)


export_items("transit", [
    ("bus-stop-sign", "signage", "floor", stop_sign), ("bench", "seating", "floor", lambda: bench("wood")), ("trash-bin", "utility", "floor", lambda: bin_()), ("bike-rack", "utility", "floor", bike_rack),
    ("transit-map", "wall-decor", "wall", transit_map), ("ticket-machine", "machine", "floor", ticket_machine), ("digital-timetable", "signage", "floor", digital_timetable), ("street-lamp", "lighting", "floor", street_lamp),
    ("bus-shelter", "structure", "floor", shelter), ("electric-scooter", "vehicle", "floor", scooter), ("city-bike", "vehicle", "floor", city_bike), ("double-decker-bus", "vehicle", "floor", big_bus),
    ("recycling-bin", "utility", "floor", recycling), ("flower-planter", "greenery", "floor", planter), ("newspaper-box", "kiosk", "floor", newspaper_box), ("route-number-sign", "signage", "floor", route_sign),
    ("heated-bench", "seating", "floor", lambda: bench("heated")), ("coffee-kiosk", "kiosk", "floor", coffee_kiosk), ("bus-stop-banner", "banner", "ceiling", banner), ("smart-bench", "seating", "floor", lambda: bench("smart")),
    ("led-info-totem", "signage", "floor", totem), ("electric-tram", "vehicle", "floor", tram)])
