import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from lib import *
from shared import *

STEEL = lambda: M("#c9ccd2", .22, 1)
WHT = lambda: M("#f4f5f3", .4)
RUB = lambda: M("#1d1f23", .8)


def mat_(thick):
    c = "#2f8f8a" if not thick else "#2c3f5c"; t = .008 if not thick else .045
    if thick:
        for i in range(3):
            box((.595, .66, t), (-.6 + i * .6, 0, t / 2), M(c if i % 2 else "#c8452f", .75), bevel=.012, seg=3)
        for i in range(3):
            for s in (-1, 1):
                box((.1, .012, .02), (-.6 + i * .6, s * .333, t / 2), BLACK(), bevel=.003)
    else:
        box((1.5, .61, t), (.1, 0, t / 2), mat("yoga", rough=.95, tex=tex_fabric(c), scale=.1), bevel=.003, seg=1); lathe([(0, 0), (.045, 0), (.045, .61), (0, .61)], (-.69, .305, .045), mat("yoga"), 24, (PI / 2, 0, 0)); box((1.2, .006, .001), (.1, 0, t + .0005), M("#bfe3dc", .9), bevel=0)


def dumbbell(L=.3, r=.05, c="#1d1f23", loc=(0, 0, 0), yaw=0., seg=6):
    n = mark(); cyl(.014, L, (-L / 2, 0, r * .87), STEEL(), seg=12, rot=(0, PI / 2, 0))
    for s in (-1, 1):
        x = s * L * .35 - L * .15; lathe([(0, 0), (r * .85, 0), (r, .008), (r, L * .3 - .008), (r * .85, L * .3), (0, L * .3)], (x, 0, r * .87), M(c, .6), seg, (PI / 6 * 0, PI / 2, 0), smooth=20)
    move(n, loc, yaw)


def dumbbells():
    dumbbell(.3, .055, "#c8452f", (0, -.08, 0), .12); dumbbell(.3, .055, "#c8452f", (0, .08, 0), -.1)


def dumbbell_set():
    k = M("#2a2e34", .45, .6)
    for s in (-1, 1):
        tube([(s * .5, -.24, .02), (s * .5, .2, .02), (s * .5, .16, .82)], .025, k)
    for r, (y, z) in enumerate(((-.12, .22), (0, .5), (.1, .78))):
        n = mark(); box((1.04, .07, .012), (0, -.07, 0), k, bevel=.003); box((1.04, .07, .012), (0, .07, 0), k, bevel=.003)
        for i in range(5):
            dumbbell(.24, .045 + .006 * (2 - r), ("#c8452f", "#e2b43a", "#2f6fb0")[r], (-.4 + i * .2, 0, .006), PI / 2)
        move(n, (0, y, z), 0, .2); box((1.0, .04, .04), (0, y + .06, z - .04), k)


def smart_rack():
    k, w = M("#14181f", .3, .3, coat=.6), M("#eef0f0", .3, coat=.6); box((1.1, .5, .06), (0, 0, .03), k, bevel=.015); L = M("#4fe0ff", .4, emit=4)
    for s in (-1, 1):
        box((.07, .42, 1.15), (s * .52, .02, .62), w, bevel=.03, seg=3); box((.006, .02, 1.0), (s * .482, -.18, .62), L, bevel=0)
    for r, (y, z) in enumerate(((-.06, .22), (.02, .5), (.08, .78))):
        box((.97, .3, .03), (0, y, z - .015), k, bevel=.006); box((.95, .006, .012), (0, y - .152, z - .015), L, bevel=0)
        for i in range(4):
            dumbbell(.24, .05, "#2f343c", (-.345 + i * .23, y, z), PI / 2, 8)
    n = mark(); box((.5, .03, .3), (0, 0, 0), k, bevel=.01); im = canvas(192, 320, "#0c1a2b"); x = np.arange(320); y = np.arange(192)[:, None]; im[np.abs(y - 110 - 34 * np.sin(x / 22.)[None] * np.exp(-((x - 160) / 110.) ** 2)[None]) < 4] = rgb("#4fffa0"); im[20:44, 20:300] = rgb("#1f4f7a"); im[20:44, 20:210] = rgb("#4fe0ff"); panel(.46, .265, (0, -.0155, 0), mat("sr_screen", tex=im, emit=1.5, rough=.2)); move(n, (0, .16, 1.2), 0, -.15); box((.05, .05, .25), (0, .19, 1.0), k)


def kettlebell():
    for x, r, c in ((-.13, .1, "#2f6fb0"), (.12, .085, "#c8452f")):
        m = M("#202328", .5, .4); sphere(r, (x, 0, r * .93), m, seg=24, rings=14); cyl(r * .62, .01, (x, 0, 0), m, seg=24); tube([(x - r * .55, 0, r * 1.6), (x - r * .68, 0, r * 2.2), (x - r * .4, 0, r * 2.62), (x + r * .4, 0, r * 2.62), (x + r * .68, 0, r * 2.2), (x + r * .55, 0, r * 1.6)], .016, m, seg=10); cyl(r * .5, .004, (x, -r * .93, r * .95), M(c, .4, coat=.4), seg=24, rot=(PI / 2, 0, 0)); text("16" if x < 0 else "12", r * .5, (x, -r * .93 - .006, r * .95), WHT(), depth=.003, res=1)


def water_bottle():
    b = M("#3f9fd8", .15, coat=.8); lathe([(0, 0), (.034, 0), (.037, .01), (.037, .07), (.031, .09), (.031, .11), (.037, .13), (.037, .17), (.02, .2), (0, .2)], (0, 0, 0), b, 28); cyl(.022, .028, (0, 0, .198), M("#1f5fa8", .4), seg=20); cyl(.01, .018, (0, 0, .226), WHT(), seg=14); cyl(.0374, .035, (0, 0, .03), WHT(), seg=28, bevel=0); text("H2O", .02, (0, -.0385, .047), M("#1f5fa8", .5), depth=.001, res=1)


def insulated():
    s, g = STEEL(), M("#1f5a52", .4, .2, coat=.3); lathe([(0, 0), (.036, 0), (.038, .006), (.038, .03)], (0, 0, 0), s, 32); lathe([(.0385, .03), (.0385, .2), (.026, .235)], (0, 0, 0), g, 32); lathe([(.026, .235), (.026, .25), (0, .25)], (0, 0, 0), s, 28); cyl(.029, .045, (0, 0, .248), BLACK(), seg=28, bevel=.006); tube(arc((0, 0, .293), .02, 0, 180, 10), .005, BLACK()); box((.02, .002, .07), (0, -.0388, .12), s, bevel=0)


def shaker():
    c = mat("shaker", "#d8e4e8", .2, alpha=.45); lathe([(0, 0), (.036, 0), (.045, .16)], (0, 0, 0), c, 28); lathe([(0, .004), (.035, .004), (.0415, .1), (0, .1)], (0, 0, 0), M("#c99a72", .5), 28); r = M("#c8452f", .45); cyl(.048, .035, (0, 0, .16), r, seg=32, bevel=.005); cyl(.016, .025, (.02, 0, .195), BLACK(), seg=18); tube([(-.035, 0, .19), (-.03, 0, .225), (.0, 0, .225)], .005, r)
    for i in range(5):
        box((.012, .001, .002), (0, -.0395 - i * .0014, .04 + i * .022), BLACK(), bevel=0)


def towel():
    f, g = mat("towel", rough=1, tex=tex_fabric("#f1efe8"), scale=.05), M("#2f8f8a", .95)
    for i in range(3):
        box((.3 - i * .01, .2 - i * .008, .042), (0, 0, .022 + i * .042), f, bevel=.019, seg=4); box((.025, .203 - i * .008, .044), (.1, 0, .022 + i * .042), g, bevel=.019, seg=4)


def jump_rope():
    h, r = M("#c8452f", .5), RUB()
    for s in (-1, 1):
        n = mark(); cyl(.014, .13, (0, 0, 0), h, r2=.011, seg=16, rot=(PI / 2, 0, 0)); cyl(.015, .02, (0, .0, 0), BLACK(), seg=16, rot=(PI / 2, 0, 0)); move(n, (s * .05, -.06, .016), s * .2)
    tube([(-.05, -.06, .016)] + [(.11 * math.cos(a * .35 + 2.6) * (1 + .004 * a), .05 + .085 * math.sin(a * .35 + 2.6), .006 + .0006 * a) for a in range(60)] + [(.05, -.06, .016)], .0045, r, seg=6)


def stopwatch():
    s = STEEL(); n = mark(); R = (PI / 2, 0, 0); cyl(.04, .016, (0, .008, 0), M("#e2b43a", .35, .3, coat=.5), seg=36, rot=R, bevel=.004); cyl(.034, .002, (0, -.0078, 0), WHT(), seg=32, rot=R, bevel=0)
    for i in range(12):
        a = i * PI / 6; box((.0015, .001, .005), (math.sin(a) * .029, -.0103, math.cos(a) * .029), BLACK(), rot=(0, a, 0), bevel=0)
    box((.0015, .001, .026), (.006, -.0108, .011), M("#d0392c", .5), rot=(0, .5, 0), bevel=0); cyl(.006, .012, (0, 0, .04), s, seg=14); cyl(.009, .006, (0, 0, .051), s, seg=14)
    for t in (-.6, .6):
        cyl(.004, .01, (math.sin(t) * .04, 0, math.cos(t) * .04), s, seg=10, rot=(0, t, 0))
    tube(arc((0, 0, .066), .011, -60, 240, 12), .0018, s, seg=6); move(n, (0, 0, .058), 0, -.2); box((.07, .05, .02), (0, .005, .01), OAK(), bevel=.004)


def treadmill():
    k, g = M("#24272c", .45, .3), M("#8a929a", .35, .7); box((.72, 1.5, .12), (0, 0, .11), k, bevel=.03, seg=3); box((.5, 1.36, .012), (0, -.04, .172), RUB(), bevel=.004)
    for s in (-1, 1):
        box((.08, 1.4, .02), (s * .3, -.03, .177), g, bevel=.005); tube([(s * .33, .55, .12), (s * .33, .62, .7), (s * .33, .56, 1.2)], .03, g, seg=12); tube([(s * .33, .57, 1.02), (s * .33, .2, .98)], .022, k, seg=10); cyl(.04, .06, (s * .3 - .03, -.68, .04), k, seg=14, rot=(0, PI / 2, 0))
    box((.5, .3, .14), (0, .6, .2), k, bevel=.04, seg=3); box((.74, .08, .1), (0, .56, 1.18), k, bevel=.02); n = mark(); box((.66, .05, .36), (0, 0, 0), k, bevel=.02, seg=3); im = canvas(192, 352, "#0c1a2b"); y, x = np.mgrid[0:192, 0:352]; im[(y < 60 + 24 * np.sin(x / 34.)) & (y > 16)] = rgb("#1f6f5a"); im[130:176, 16:110] = rgb("#1f4f7a"); im[130:176, 128:222] = rgb("#7a3f1f"); im[130:176, 240:336] = rgb("#5a1f4a"); panel(.56, .28, (0, -.0255, .01), mat("tm2", tex=im, emit=1.4, rough=.2))
    for i, t in enumerate(("5.2", "8:30", "120")):
        text(t, .045, (-.18 + i * .18, -.0265, .1), WHT(), depth=.001, res=1)
    move(n, (0, .55, 1.38), 0, -.25); box((.12, .03, .03), (0, .5, 1.17), M("#d0392c", .4, emit=1), bevel=.006)


def weight_bench():
    """Ön yüzü -Y; uzunluk X boyunca."""
    k, p, s = M("#2a2e34", .45, .6), M("#c8452f", .5, coat=.2), STEEL(); box((.82, .28, .07), (.12, 0, .44), p, bevel=.028, seg=4); n = mark(); box((.42, .28, .07), (.21, 0, 0), p, bevel=.028, seg=4); move(n, (0, 0, 0)); 
    for ob in lib._parts[n:]:
        ob.data.transform(Matrix.Translation((-.3, 0, .45)) @ Matrix.Rotation(PI + .5, 4, "Y") @ Matrix.Diagonal((1, 1, -1, 1)))
        ob.data.flip_normals()
    for x in (-.28, .46):
        box((.05, .5, .04), (x, 0, .02), k); box((.05, .05, .38), (x, 0, .21), k)
    box((.78, .05, .05), (.09, 0, .16), k)
    for y in (-.36, .36):
        box((.05, .05, .95), (-.5, y, .475), k); box((.36, .06, .03), (-.5, y, .015), k); box((.1, .05, .03), (-.47, y, .94), k, rot=(0, -.4, 0))
    box((.04, .74, .05), (-.5, 0, .25), k); cyl(.013, 1.5, (-.46, .75, .985), s, seg=14, rot=(PI / 2, 0, 0))
    for q in (-1, 1):
        for i, (r, c) in enumerate(((.18, "#1d1f23"), (.15, "#2f6fb0"))):
            cyl(r, .03, (-.46, q * (.52 + i * .035) + .015, .985), M(c, .6), seg=28, rot=(PI / 2, 0, 0), bevel=.006)


def mirror():
    box((1.5, .02, 1.5), (0, -.01, 0), M("#e8eef2", .04, 1), bevel=0); k = M("#2a2e34", .45, .6)
    for s in (-1, 1):
        box((1.56, .035, .04), (0, -.0175, s * .76), k); box((.04, .035, 1.56), (s * .76, -.0175, 0), k)
    box((.008, .006, 1.48), (0, -.021, 0), k, bevel=0); box((1.4, .008, .012), (0, -.04, .735), M("#fff3d8", .4, emit=3.5), bevel=0)


def gold_trophy():
    g = GOLD(); box((.15, .15, .05), (0, 0, .025), M("#1d1511", .3, coat=.6), bevel=.005); box((.11, .11, .035), (0, 0, .067), M("#1d1511", .3, coat=.6), bevel=.005); box((.07, .004, .025), (0, -.0765, .025), g, bevel=.001, seg=1); lathe([(.045, .085), (.03, .095), (.012, .12), (.012, .15), (.025, .165), (.06, .2), (.078, .27), (.084, .33), (.077, .33), (.05, .21), (0, .18)], (0, 0, 0), g, 32)
    for s in (-1, 1):
        tube([(s * .08, 0, .31), (s * .12, 0, .32), (s * .13, 0, .27), (s * .1, 0, .22), (s * .062, 0, .205)], .007, g)
    P = [(.024 * math.sin(i * PI / 5) * (1 if i % 2 == 0 else .42), .024 * math.cos(i * PI / 5) * (1 if i % 2 == 0 else .42)) for i in range(10)]; bm = bmesh.new(); f = bm.faces.new([bm.verts.new((a, 0, b)) for a, b in P]); e = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, -.006, 0), verts=[q for q in e["geom"] if isinstance(q, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); lib._finish(bm, M("#fff3c8", .2, 1), (0, -.077, .275), (0, 0, 0))


def band():
    for i, (c, r) in enumerate((("#c6e03a", .1), ("#e26a94", .085), ("#3f9fd8", .07))):
        bm = bmesh.new(); n = 40; V = [[bm.verts.new(((r + d) * math.cos(2 * PI * k / n) * 1.25, (r + d) * math.sin(2 * PI * k / n) * (.8 + .08 * math.sin(4 * PI * k / n)), z)) for k in range(n)] for d, z in ((0, 0), (0, .05 - i * .004), (.003, .05 - i * .004), (.003, 0))]
        for a in range(4):
            for k in range(n):
                bm.faces.new((V[a][k], V[a][(k + 1) % n], V[(a + 1) % 4][(k + 1) % n], V[(a + 1) % 4][k]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); lib._finish(bm, M(c, .55), (0, 0, 0), (0, 0, 0))


def gloves():
    k, r = M("#23262b", .75), M("#c8452f", .65)
    for s in (-1, 1):
        n = mark(); box((.085, .1, .035), (0, 0, .02), k, bevel=.015, seg=3); box((.09, .05, .04), (0, -.07, .021), r, bevel=.014, seg=3); box((.06, .05, .004), (0, .0, .0385), r, bevel=.0015, seg=1)
        for i in range(4):
            cyl(.011, .045, (-.031 + i * .0205, .04, .021), k, seg=12, rot=(-PI / 2, 0, 0), bevel=.004)
        cyl(.012, .04, (s * .036, -.01, .02), k, seg=12, rot=(-PI / 2, 0, -s * .9), bevel=.004); move(n, (s * .065, 0, 0), s * -.15)


def gym_bag():
    c, d = mat("bag", rough=.9, tex=tex_fabric("#2c3f5c"), scale=.08), M("#c6e03a", .7); lathe([(0, 0), (.1, 0), (.125, .02), (.13, .06), (.13, .44), (.125, .48), (.1, .5), (0, .5)], (-.25, 0, .128), c, 24, (0, PI / 2, 0))
    for x in (-.12, .12):
        tube(arc((x, 0, .128), .131, -80, 260, 24, "yz"), .009, d, seg=6); tube([(x, -.1, .21), (x * .9, -.06, .33), (x * .5, 0, .36), (0, 0, .365)] if x < 0 else [(0, 0, .365), (x * .5, 0, .36), (x * .9, -.06, .33), (x, -.1, .21)], .009, d, seg=6)
    box((.4, .006, .006), (0, 0, .2585), STEEL(), bevel=0); text("GYM", .08, (0, -.1335, .13), d, depth=.004, res=1)


def roller():
    m = M("#c8452f", .75); L = .45; n = mark(); lathe([(.045, 0), (.07, 0), (.07, L), (.045, L), (.045, 0)], (0, 0, 0), m, 28, smooth=50)
    for r in range(6):
        for i in range(10):
            a = 2 * PI * (i + .5 * (r % 2)) / 10; box((.03, .028, .05), (.072 * math.cos(a), .072 * math.sin(a), .05 + r * .07), m, rot=(0, 0, a), bevel=.008, seg=1)
    lathe([(.045, 0), (.04, .0), (.04, L), (.045, L)], (0, 0, 0), BLACK(), 24)
    for ob in lib._parts[n:]:
        ob.data.transform(Matrix.Translation((-L / 2, 0, .087)) @ Matrix.Rotation(PI / 2, 4, "Y"))


def punching_bag():
    s, r, k = STEEL(), M("#a8281f", .4, coat=.4), BLACK(); cyl(.04, .02, (0, 0, -.02), s, seg=20); tube([(0, 0, -.02), (0, 0, -.25)], .008, s); tube(arc((0, 0, -.27), .02, 0, 345, 14), .006, s, closed=True, seg=6)
    for i in range(4):
        a = i * PI / 2 + PI / 4; tube([(0, 0, -.28), (.14 * math.cos(a), .14 * math.sin(a), -.52)], .006, s, seg=6)
    lathe([(0, -1.55), (.14, -1.55), (.165, -1.52), (.17, -1.48), (.17, -.56), (.16, -.52), (0, -.52)], (0, 0, 0), r, 36)
    for z in (-.64, -1.42):
        cyl(.1715, .07, (0, 0, z), k, seg=36, bevel=.001)
    text("BOX", .14, (0, -.172, -1.02), WHT(), depth=.02, res=1)


def neon():
    box((1.15, .02, .5), (0, -.01, 0), M("#12141a", .2, coat=1), bevel=.01); g, p = M("#c8ff3a", .4, emit=5), M("#4fd8ff", .4, emit=5); text("STRONG", .21, (0, -.045, .1), g, depth=.016, res=1); z = -.11; tube([(-.2, -.042, z), (.2, -.042, z)], .009, p)
    for s in (-1, 1):
        for x, h in ((.21, .09), (.26, .065)):
            tube([(s * x, -.042, z - h), (s * (x + .03), -.042, z - h), (s * (x + .03), -.042, z + h), (s * x, -.042, z + h)], .008, p, closed=True, seg=6)
        tube([(s * .37, -.042, z), (s * .52, -.042, z)], .006, g)


export_items("gym", [
    ("yoga-mat", "mat", "floor", lambda: mat_(False)), ("dumbbells", "weights", "floor", dumbbells), ("water-bottle", "accessory", "floor", water_bottle), ("towel", "accessory", "floor", towel), ("jump-rope", "accessory", "floor", jump_rope),
    ("stopwatch", "accessory", "floor", stopwatch), ("kettlebell", "weights", "floor", kettlebell), ("treadmill", "cardio", "floor", treadmill), ("weight-bench", "bench", "floor", weight_bench), ("wall-mirror", "wall-decor", "wall", mirror),
    ("gold-trophy", "accessory", "floor", gold_trophy), ("resistance-band", "accessory", "floor", band), ("lifting-gloves", "accessory", "floor", gloves), ("gym-bag", "storage", "floor", gym_bag), ("protein-shaker", "accessory", "floor", shaker),
    ("insulated-bottle", "accessory", "floor", insulated), ("thick-exercise-mat", "mat", "floor", lambda: mat_(True)), ("foam-roller", "recovery", "floor", roller), ("punching-bag", "hanging", "ceiling", punching_bag),
    ("dumbbell-set", "weights", "floor", dumbbell_set), ("smart-rack", "weights", "floor", smart_rack), ("neon-fitness-sign", "wall-decor", "wall", neon)])
