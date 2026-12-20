import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from lib import *
from shared import *

STEEL = lambda: M("#c9ccd2", .22, 1)


def student_desk():
    w, b = OAK(), M("#2f6f9f", .4); box((1.0, .55, .032), (0, 0, .734), w, bevel=.01, seg=3); box((.9, .42, .012), (0, .02, .6), b, bevel=.004); box((.9, .012, .13), (0, .225, .66), b, bevel=.004)
    for s in (-1, 1):
        tube([(s * .45, -.24, .02), (s * .45, .24, .02)], .018, b); tube([(s * .45, .05, .03), (s * .44, .02, .72)], .02, b); box((.014, .4, .13), (s * .445, .02, .66), b, bevel=.004); tube([(s * .5, -.12, .62), (s * .525, -.12, .6), (s * .5, -.12, .58)], .004, STEEL(), seg=6)


def school_chair(pad=False):
    c, s = M("#d9673f" if not pad else "#2f6f73", .45), STEEL(); box((.42, .4, .022), (0, 0, .45), c, bevel=.01, seg=3); box((.4, .022, .24), (0, .2, .75), c, rot=(-.1, 0, 0), bevel=.01, seg=3)
    for x in (-1, 1):
        tube([(x * .2, -.2, 0), (x * .18, -.17, .44), (x * .18, .15, .44), (x * .17, .2, .82)], .012, s); tube([(x * .2, .22, 0), (x * .18, .13, .43)], .012, s)
    if pad:
        f = mat("pad", rough=.95, tex=tex_fabric("#e2b43a"), scale=.1); box((.39, .37, .05), (0, -.005, .483), f, bevel=.024, seg=4); box((.35, .045, .2), (0, .172, .755), f, rot=(-.1, 0, 0), bevel=.021, seg=4)


def pencil(p, q, c, r=.0036):
    p, q = Vector(p), Vector(q); d = (q - p).normalized(); tube([p, q], r, M(c, .45), seg=6); tube([q, q + d * .011], r * .7, M("#e8c99a", .7), seg=6); tube([q + d * .01, q + d * .015], .001, M(c, .5), seg=5)


def pencil_case():
    c = mat("case", rough=.85, tex=tex_fabric("#3f6fb0"), scale=.06); box((.21, .08, .05), (0, 0, .026), c, bevel=.022, seg=4); box((.19, .004, .003), (0, 0, .0515), STEEL(), bevel=0); box((.016, .006, .004), (.08, .0, .054), GOLD(), bevel=.001, seg=1)
    for i, k in enumerate(("#e2b43a", "#d0432f", "#4f9a5b")):
        pencil((-.08, -.06 - i * .014, .004), (.07, -.065 - i * .014 + .01 * i, .004), k)


def color_pencils():
    """Metal kutuda 12 renk."""
    box((.23, .19, .012), (0, 0, .006), STEEL(), bevel=.004); box((.215, .175, .004), (0, 0, .011), M("#f1ead8", .8), bevel=0)
    for i, c in enumerate(("#d0392c", "#e8662c", "#f0a52e", "#f2d43a", "#9cc43d", "#3f9a4b", "#2f9f9a", "#3f8fd0", "#3a55b0", "#6f45a8", "#c0509a", "#7a4a2a")):
        pencil((-.0965 + i * .0175, -.078, .0165), (-.0965 + i * .0175, .062, .0165), c, .005)


def art_set():
    w = DARK(); box((.4, .28, .05), (0, 0, .025), w, bevel=.006); box((.37, .25, .004), (0, 0, .0495), M("#e9dfc6", .9), bevel=0); box((.4, .012, .27), (0, .16, .17), w, rot=(-.3, 0, 0), bevel=.004); cols = ("#d0392c", "#e8872e", "#f2d43a", "#4f9a5b", "#3f8fd0", "#6f45a8", "#f4f1ea", "#2b2b2b")
    for i, c in enumerate(cols):
        cyl(.016, .006, (-.16 + (i % 4) * .04, .085 - (i // 4) * .04, .051), M(c, .4, coat=.5), seg=16)
    for i, c in enumerate(cols[:6]):
        cyl(.01, .075, (.03 + i * .026, .03, .062), M(c, .4), seg=12, rot=(-PI / 2, 0, 0)); cyl(.005, .014, (.03 + i * .026, .105, .062), M("#f4f1ea", .5), seg=10, rot=(-PI / 2, 0, 0))
    for i in range(3):
        y = -.03 - i * .03; tube([(-.16, y, .057), (.08, y, .057)], .0035, M("#c9503a", .4), seg=6); tube([(.08, y, .057), (.1, y, .057)], .004, GOLD(), seg=6); sphere(.005, (.11, y, .057), M("#3a2a1c", .9), scale=(2.4, 1, .7), seg=8, rings=6)


def backpack():
    c, d = mat("pack", rough=.9, tex=tex_fabric("#c9503a"), scale=.08), mat("pack2", rough=.9, tex=tex_fabric("#2c3a55"), scale=.08); box((.32, .18, .42), (0, 0, .21), c, bevel=.075, seg=5); box((.26, .08, .2), (0, -.105, .13), d, bevel=.035, seg=4); box((.2, .004, .006), (0, -.147, .19), STEEL(), bevel=0)
    tube([(-.13, -.06, .36), (-.1, -.085, .41), (0, -.07, .425), (.1, -.085, .41), (.13, -.06, .36)], .005, d); tube([(-.04, .06, .415), (-.03, .06, .46), (.03, .06, .46), (.04, .06, .415)], .01, d)
    for s in (-1, 1):
        tube([(s * .08, .08, .39), (s * .1, .13, .32), (s * .1, .13, .15), (s * .12, .08, .06)], .016, d); box((.04, .1, .14), (s * .165, 0, .13), d, bevel=.018, seg=3)


def globe():
    im = earth(384, ("#2c6f94", "#4fa0b8"), ("#6f9a4f", "#d8bd7c"), "#e9dcae"); s = STEEL(); cyl(.09, .015, (0, 0, 0), BLACK(), seg=32, bevel=.005); cyl(.012, .08, (0, 0, .01), s, seg=14)
    bm = bmesh.new(); bm.loops.layers.uv.verify(); bmesh.ops.create_uvsphere(bm, u_segments=36, v_segments=20, radius=.12, calc_uvs=True); lib._finish(bm, mat("earth", tex=im, rough=.35), (0, 0, .225), (0, .41, 0), uv=None, smooth=80); tube(arc((0, 0, .225), .134, -113, 67, 22), .005, s)


def world_map():
    framed(.82, .4, earth(384, ("#8fc3de", "#a9d4e6"), ("#e6c27a", "#8fb36a"), "#5a4a35")[30:368], OAK(), t=.03); text("WORLD MAP", .03, (0, -.016, -.178), M("#24405a", .7), depth=.001, res=1)


def locker():
    for i, c in enumerate(("#3f6f9f", "#d9a43a")):
        x = -.2 + i * .4; m = M(c, .4, .2); box((.39, .42, 1.75), (x, 0, .915), m, bevel=.006); box((.36, .012, 1.66), (x, -.212, .92), m, bevel=.004)
        for k in range(5):
            for z in (1.58, .36):
                box((.2, .004, .01), (x, -.2195, z + k * .028), M("#1d2126", .8), bevel=0)
        box((.02, .02, .09), (x + .13, -.222, .98), STEEL(), bevel=.005); text(str(21 + i), .05, (x, -.2185, 1.42), M("#f4f1ea", .6), depth=.002, res=1)
    box((.78, .38, .04), (0, 0, .02), BLACK(), bevel=0)


def whiteboard():
    a = ALU(); box((1.75, .02, .95), (0, -.01, 0), M("#f8f9f7", .15, coat=.6), bevel=0)
    for s in (-1, 1):
        box((1.79, .03, .03), (0, -.015, s * .48), a); box((.03, .03, .99), (s * .88, -.015, 0), a)
    box((.9, .07, .015), (0, -.045, -.5), a); b, r = M("#2f5fb0", .6), M("#d0392c", .6); text("HELLO CLASS", .13, (-.1, -.021, .26), b, depth=.001, res=1); text("I am   You are", .085, (-.25, -.021, .05), r, depth=.001, res=1); text("He / She is", .085, (-.25, -.021, -.1), r, depth=.001, res=1); tube([(-.6, -.021, .17), (.42, -.021, .17)], .003, b, seg=5)
    disc_ = arc((.55, -.021, -.05), .12, 0, 345, 28); tube(disc_, .004, b, seg=5, closed=True); tube(arc((.55, -.021, -.05), .07, 200, 340, 10), .004, b, seg=5)
    for s in (-1, 1):
        sphere(.011, (.55 + s * .04, -.021, -.01), b, scale=(1, .2, 1), seg=8, rings=6)
    for i, c in enumerate((b, r, M("#2f9a5b", .6))):
        cyl(.008, .12, (-.2 + i * .14, -.06, -.484), c, seg=12, rot=(0, PI / 2, 0))
    box((.12, .04, .03), (.3, -.05, -.477), M("#3a4048", .9), bevel=.005)


def smartboard():
    n, W = 432, 768; y, x = np.mgrid[0:n, 0:W]; im = mix("#123a6b", "#2fa3c4", (x + y) / (n + W)); im[:44] = rgb("#0c2444"); im[60:330, 40:400] = rgb("#f4f8fb"); im[60:330, 430:728] = rgb("#ffd45f"); im[210:314, 446:712] = rgb("#ffffff")
    for i in range(6):
        im[270 - i * 34:282 - i * 34, 66:370 - (i % 3) * 60] = rgb("#9fb3c6")
    for i, c in enumerate(("#ff6b5f", "#4fd08a", "#5f9bff")):
        im[84:190, 452 + i * 90:530 + i * 90] = rgb(c)
    box((1.8, .05, 1.06), (0, -.025, 0), BLACK(), bevel=.012); panel(1.74, .98, (0, -.0512, .015), mat("smart_screen", tex=im, emit=1.1, rough=.15)); text("ENGLISH IS FUN!", .1, (0, -.0525, .39), M("#ffffff", .5, emit=1.5), depth=.001, res=1); text("A B C", .12, (.52, -.0525, .1), M("#123a6b", .6), depth=.001, res=1)
    tube([(-.88, -.052, -.525), (.88, -.052, -.525)], .005, M("#4fe0ff", .4, emit=4), seg=6)
    for s in (-1, 1):
        box((.06, .05, .7), (s * .94, -.03, 0), M("#2b2d31", .5), bevel=.012)


def basic_smartboard():
    """Ucuz akıllı tahta: küçük ekran, düz gri çerçeve, ışık şeridi yok."""
    n, W = 320, 544; y, x = np.mgrid[0:n, 0:W]; im = mix("#1d2c44", "#2b4f7a", (x + y) / (n + W)); im[:30] = rgb("#16223a"); im[52:250, 30:300] = rgb("#eef2f6"); im[52:250, 320:514] = rgb("#9fd3c7")
    for i in range(5):
        im[210 - i * 30:220 - i * 30, 50:270 - (i % 2) * 70] = rgb("#a9b7c6")
    box((1.36, .04, .82), (0, -.02, 0), M("#5d6470", .6), bevel=.01); panel(1.3, .76, (0, -.0412, .01), mat("basic_screen", tex=im, emit=.9, rough=.25)); text("HELLO!", .08, (0, -.0425, .3), M("#ffffff", .5, emit=1.2), depth=.001, res=1)


def projector():
    w = M("#eef0f0", .4); cyl(.06, .02, (0, 0, -.02), w, seg=24); cyl(.018, .26, (0, 0, -.28), w, seg=14); box((.34, .27, .11), (0, 0, -.335), w, bevel=.025, seg=4); cyl(.045, .03, (.07, .13, -.335), BLACK(), seg=28, rot=(-PI / 2, 0, 0)); cyl(.034, .006, (.07, .157, -.335), M("#bfe4ff", .1, emit=5), seg=24, rot=(-PI / 2, 0, 0))
    for i in range(6):
        box((.002, .12, .006), (.1705, 0, -.36 + i * .011), BLACK(), bevel=0)
    sphere(.005, (-.1, -.136, -.32), M("#4fe08a", .4, emit=5), seg=8, rings=6)


def microscope():
    w, k, s = M("#eef0f0", .35, coat=.4), M("#24272c", .5), STEEL(); box((.15, .2, .03), (0, 0, .015), k, bevel=.01, seg=3); tube([(0, .075, .02), (0, .095, .14), (0, .075, .25), (0, .03, .3)], .022, w, seg=12); box((.11, .11, .012), (0, -.025, .12), k, bevel=.003); cyl(.016, .012, (0, -.025, .028), M("#fff3c8", .4, emit=3), seg=18)
    n = mark(); cyl(.02, .15, (0, 0, 0), w, seg=20); cyl(.013, .05, (0, 0, .15), k, seg=18); cyl(.026, .02, (0, 0, -.02), k, seg=20)
    for a in (-.5, .5):
        cyl(.008, .045, (math.sin(a) * .01, 0, -.022), s, seg=12, rot=(0, PI - a, 0))
    move(n, (0, -.02, .2), 0, -.3)
    for x in (-1, 1):
        cyl(.022, .018, (x * .022, .09, .1), k, seg=20, rot=(0, x * PI / 2, 0))
    box((.06, .02, .002), (0, -.025, .127), M("#bfe0ea", .1), bevel=0)


def trophy(loc, k=1.):
    n = mark(); g = GOLD(); cyl(.04, .03, (0, 0, 0), M("#2b1a10", .4), seg=12); lathe([(.026, .03), (.01, .045), (.009, .075), (.03, .1), (.042, .16), (.046, .19), (.04, .19), (0, .12)], (0, 0, 0), g, 14)
    for s in (-1, 1):
        tube(arc((s * .046, 0, .15), .025, -90 if s > 0 else 90, 90 if s > 0 else 270, 6), .004, g, seg=5)
    move(n, loc, 0, 0, k)


def trophy_cabinet():
    w = DARK(); box((.95, .4, .5), (0, 0, .25), w, bevel=.008); box((.95, .4, .05), (0, 0, 1.8), w, bevel=.008); box((.93, .012, 1.28), (0, .19, 1.14), M("#173a52", .7), bevel=0); g = GOLD()
    for s in (-1, 1):
        box((.03, .4, 1.28), (s * .46, 0, 1.14), w); box((.43, .014, .38), (s * .225, -.203, .25), w, bevel=.006); sphere(.012, (s * .04, -.217, .28), g, seg=10, rings=6); box((.008, .36, 1.26), (s * .44, 0, 1.14), g, bevel=0)
    for z in (.91, 1.34):
        box((.9, .34, .012), (0, .01, z), mat("shelf_glass", "#cfe9ee", .05, alpha=.3), bevel=0)
    for x, z, k in ((0, .5, 1.5), (-.28, .5, 1.05), (.28, .5, 1.05), (-.22, .917, 1.2), (.22, .917, 1.2), (0, 1.347, 1.7), (-.28, 1.347, 1.), (.28, 1.347, 1.)):
        trophy((x, .02, z), k)
    box((.7, .06, .012), (0, -.05, 1.768), M("#ffe7b0", .5, emit=4), bevel=0); text("CHAMPIONS", .05, (0, -.201, 1.8), g, depth=.004, res=1); box((.86, .006, 1.24), (0, -.19, 1.14), mat("glass_door", "#dff1f5", .03, alpha=.1), bevel=0)


def textbook():
    n = mark()
    for i, (c, t, r) in enumerate((("#2f6fb0", .03, .06), ("#d9673f", .028, -.15))):
        k = mark(); m = M(c, .45, coat=.3); box((.2, .26, t), (0, 0, t / 2), m, bevel=.003); box((.19, .252, t - .008), (.0065, -.0045, t / 2), M("#f1ead8", .9), bevel=0); move(k, (0, 0, i * .031), r)
    k = mark(); text("ENGLISH", .034, (0, 0, 0), M("#fff6e0", .6), (0, 0, 0), .001, res=1); move(k, (.005, .06, .0597), -.15); k = mark(); cyl(.045, .001, (0, 0, 0), M("#f2c65a", .6), seg=26, bevel=0); text("A", .06, (0, 0, .001), M("#d9673f", .6), (0, 0, 0), .001, res=1); move(k, (0, -.03, .0592), -.15)


def potted_plant():
    pot(.065, .11, M("#e2b43a", .45, coat=.3)); g = M("#3f8f55", .5)
    for i in range(13):
        a = i * 2.4; leaf(.2 * (1 - .02 * i), .035, (.02 * math.cos(a), .02 * math.sin(a), .095), g, yaw=a, pitch=.6 + .06 * i, droop=1.1, seg=5)


def football():
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1)          # kesik ikosahedron
    P = [v.co.copy() for v in bm.verts]; bm.free(); ico = sorted(P, key=lambda v: v.z); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=4, radius=.11); pent = []
    b2 = bmesh.new(); bmesh.ops.create_icosphere(b2, subdivisions=0 + 1, radius=1); b0 = [v.co.normalized() for v in b2.verts if len(v.link_edges) == 5]; b2.free(); wm, km = M("#f6f5f0", .4, coat=.4), M("#1c1d20", .45)
    ob = lib._finish(bm, wm, (0, 0, .11), (0, 0, 0), smooth=80); ob.data.materials.append(km)
    for p in ob.data.polygons:
        p.material_index = int(max((p.center - Vector((0, 0, .11))).normalized().dot(q) for q in b0) > .935)


def calculator():
    n = mark(); box((.085, .155, .014), (0, 0, .007), M("#2b2f38", .5), bevel=.005); box((.068, .03, .002), (0, .05, .0145), M("#b9cfa8", .3), bevel=0); text("12.5", .02, (.014, .05, .016), M("#1d2418", .7), (0, 0, 0), .0005, res=1)
    for r in range(5):
        for c in range(4):
            box((.0135, .0125, .005), (-.0265 + c * .0177, .021 - r * .0185, .016), M("#e8872e" if c == 3 else "#e9eaec" if r else "#8a919c", .5), bevel=.002, seg=1)


def periodic():
    W, H = 720, 400; im = canvas(H, W, "#f7f3e6"); cols = [rgb(c) for c in ("#ef7f6b", "#f2b25a", "#8fc9e0", "#9fd09a", "#c8a5dc", "#f2d66a")]; w, h = 36, 36
    for r in range(9):
        for c in range(18):
            ok = (r == 0 and c in (0, 17)) or (r in (1, 2) and (c < 2 or c > 11)) or 3 <= r < 7 or (r > 6 and 3 <= c < 17)
            if ok:
                k = 0 if c == 0 else 1 if c == 1 else 4 if c == 17 else 2 if c < 12 else 3 if c < 16 else 5; k = 5 if r > 6 else k; y0 = H - 66 - r * 36 - (6 if r > 6 else 0); x0 = 36 + c * w; im[y0:y0 + h - 4, x0:x0 + w - 4] = cols[k]; im[y0 + 10:y0 + 20, x0 + 9:x0 + 22] = cols[k] * .45
    framed(.84, .47, im, M("#2c3a55", .5), t=.02); text("PERIODIC TABLE", .028, (0, -.015, .213), M("#2c3a55", .7), depth=.001, res=1)


def telescope():
    b, w, k = BRASS(), DARK(), M("#1f3a5a", .3, coat=.6)
    for i in range(3):
        a = i * 2 * PI / 3 + PI / 2; tube([(.17 * math.cos(a), .17 * math.sin(a), .008), (.02 * math.cos(a), .02 * math.sin(a), .3)], .008, w)
    cyl(.028, .05, (0, 0, .29), b, seg=20); n = mark(); cyl(.036, .3, (0, 0, -.1), k, seg=28); cyl(.041, .05, (0, 0, .19), b, seg=28); cyl(.033, .002, (0, 0, .2405), M("#9fd0ff", .05, coat=1), seg=24, bevel=0); cyl(.024, .1, (0, 0, -.19), b, seg=22); cyl(.016, .04, (0, 0, -.23), BLACK(), seg=18); cyl(.0375, .012, (0, 0, -.1), b, seg=28); tube([(.048, 0, -.06), (.048, 0, .08)], .008, b)
    move(n, (0, 0, .37), .5, -1.0)


def clock_():
    clock(.17, M("#3f6f9f", .4, coat=.4))


export_items("school", [
    ("student-desk", "desk", "floor", student_desk), ("school-chair", "seat", "floor", school_chair), ("pencil-case", "stationery", "floor", pencil_case), ("backpack", "bag", "floor", backpack),
    ("globe", "teaching", "floor", globe), ("world-map", "wall-decor", "wall", world_map), ("classroom-clock", "wall-decor", "wall", clock_), ("locker", "furniture", "floor", locker),
    ("whiteboard", "board", "wall", whiteboard), ("projector", "gadget", "ceiling", projector), ("microscope", "teaching", "floor", microscope), ("trophy-cabinet", "furniture", "floor", trophy_cabinet),
    ("textbook", "book", "floor", textbook), ("potted-plant", "plant", "floor", potted_plant), ("football", "sports", "floor", football), ("calculator", "stationery", "floor", calculator),
    ("colored-pencil-set", "stationery", "floor", color_pencils), ("padded-chair", "seat", "floor", lambda: school_chair(True)), ("periodic-table-poster", "wall-decor", "wall", periodic),
    ("art-supply-set", "stationery", "floor", art_set), ("telescope", "teaching", "floor", telescope), ("interactive-smartboard", "board", "wall", smartboard), ("basic-smartboard", "board", "wall", basic_smartboard)])
