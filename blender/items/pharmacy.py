import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from lib import *
from shared import *

STEEL = lambda: M("#c9ccd2", .22, 1)
WHT = lambda: M("#f4f5f3", .4)
GRN = lambda: M("#2f9a6a", .4, coat=.3)
RED = lambda: M("#d0392c", .4, coat=.3)


def cross(s, loc, m, d=.006, rot=0.):
    box((s, d, s / 3), loc, m, rot=(0, rot, 0), bevel=.001, seg=1); box((s / 3, d * 1.02, s), loc, m, rot=(0, rot, 0), bevel=.001, seg=1)


def pack(x, y, z, w, h, d, c, t=None, bar="#f4f5f3"):
    box((w, d, h), (x, y, z + h / 2), M(c, .5), bevel=.0015, seg=1); box((w * 1.002, .001, h * .28), (x, y - d / 2 - .0006, z + h * .62), M(bar, .6), bevel=0)
    if t:
        text(t, h * .17, (x, y - d / 2 - .0015, z + h * .62), M(c, .6), depth=.0008, res=1)


def first_aid():
    r = RED(); box((.34, .14, .22), (0, 0, .11), r, bevel=.025, seg=4); box((.342, .142, .006), (0, 0, .14), M("#8a1f18", .5), bevel=0); cyl(.065, .004, (0, -.069, .1), WHT(), seg=32, rot=(PI / 2, 0, 0), bevel=0); cross(.08, (0, -.075, .1), r); tube([(-.06, 0, .215), (-.055, 0, .25), (.055, 0, .25), (.06, 0, .215)], .009, BLACK())
    for s in (-1, 1):
        box((.03, .01, .035), (s * .11, -.073, .145), STEEL(), bevel=.003)


def thermometer():
    """Standda klasik cam termometre."""
    box((.1, .07, .015), (0, 0, .0075), OAK(), bevel=.004); n = mark(); box((.034, .008, .19), (0, .004, .1), WHT(), bevel=.003); tube([(0, -.004, .03), (0, -.004, .185)], .0042, mat("tglass", "#e8f4f6", .05, alpha=.35), seg=10); tube([(0, -.004, .03), (0, -.004, .12)], .0018, RED(), seg=6); sphere(.0065, (0, -.004, .026), RED(), seg=12, rings=8)
    for i in range(12):
        box((.008 if i % 3 else .012, .0006, .0008), (.011, -.0004, .05 + i * .011), BLACK(), bevel=0)
    move(n, (0, .01, .006), 0, -.15)


def digital_thermo():
    n = mark(); b = M("#e8f1f5", .3, coat=.4); box((.03, .016, .075), (0, 0, .0375), b, bevel=.007, seg=3); box((.018, .011, .04), (0, 0, .09), b, bevel=.005, seg=3); cyl(.0035, .022, (0, 0, .108), STEEL(), seg=12); box((.021, .002, .026), (0, -.0082, .05), M("#b9d8c0", .2), bevel=0); text("36.6", .0095, (0, -.0095, .05), BLACK(), depth=.0004, res=1); cyl(.005, .003, (0, -.0075, .02), M("#2f7fc4", .4), seg=14, rot=(PI / 2, 0, 0)); move(n, (0, .004, .012), 0, -.2, 1.35); box((.08, .06, .018), (0, 0, .009), M("#2f7fc4", .4), bevel=.005)


def infrared():
    w, k = WHT(), M("#2b3238", .45); n = mark(); box((.05, .13, .055), (0, 0, .15), w, bevel=.018, seg=4); cyl(.02, .02, (0, -.055, .155), k, seg=22, rot=(PI / 2, 0, 0)); cyl(.013, .003, (0, -.0745, .155), M("#ff4f4f", .3, emit=4), seg=18, rot=(PI / 2, 0, 0)); box((.036, .045, .11), (0, .03, .08), k, rot=(.22, 0, 0), bevel=.012, seg=3); box((.012, .012, .03), (0, -.005, .115), M("#2f9a6a", .4), bevel=.004); n2 = mark(); box((.04, .004, .036), (0, 0, 0), k, bevel=.002); box((.033, .002, .028), (0, -.0025, 0), M("#4fffa0", .3, emit=2), bevel=0); text("36.6", .0135, (0, -.004, 0), BLACK(), depth=.0004, res=1); move(n2, (0, .067, .16), PI, .3); move(n, (0, 0, .0), -1.1); box((.12, .14, .02), (0, .0, .01), w, bevel=.008); cyl(.028, .02, (.018, .028, .018), k, seg=20)


def pill_bottle():
    for x, y, s in ((-.035, .01, 1.), (.04, -.005, .8)):
        n = mark(); lathe([(0, 0), (.03, 0), (.032, .004), (.032, .075), (.027, .082), (0, .082)], (0, 0, 0), M("#e0812a", .15, coat=.8), 28); cyl(.0325, .04, (0, 0, .02), WHT(), seg=28, bevel=0); box((.02, .001, .012), (0, -.0327, .04), GRN(), bevel=0); cyl(.033, .024, (0, 0, .08), WHT(), seg=24, bevel=.003); move(n, (x, y, 0), 0, 0, s)
    for i in range(4):
        n = mark(); lathe([(0, 0), (.004, .002), (.005, .005), (.005, .009)], (0, 0, 0), WHT(), 10); lathe([(.005, .009), (.005, .013), (.004, .016), (0, .018)], (0, 0, 0), RED(), 10); move(n, (-.02 + i * .02, -.055 - .008 * (i % 2), .005), i * 1.1, PI / 2)


def bandages():
    w = mat("gauze", rough=1, tex=tex_fabric("#f4efe2"), scale=.03); pack(.0, .035, 0, .13, .09, .04, "#2f7fc4", "BANDAGES")
    for x, y, z in ((-.045, -.035, 0), (.015, -.04, 0)):
        lathe([(.008, 0), (.026, 0), (.026, .045), (.008, .045), (.008, 0)], (x, y, z), w, 24)
    n = mark(); box((.075, .022, .002), (0, 0, 0), M("#e0a87a", .8), bevel=.0008, seg=1); box((.024, .018, .001), (0, 0, .0013), M("#f4efe2", .9), bevel=0); move(n, (.07, -.05, .0015), .5)


def stethoscope():
    k, s = M("#1f5a8a", .5), STEEL(); P = [(.075 * math.cos(a), .06 * math.sin(a) + .01, .008) for a in [math.radians(t) for t in range(-60, 241, 15)]]; tube([(.1, -.1, .012), (.075, -.07, .008)] + P + [(-.07, -.07, .008), (-.02, -.1, .008), (.0, -.13, .01)], .0055, k); cyl(.026, .012, (.1, -.115, 0), s, seg=28, bevel=.003); cyl(.021, .002, (.1, -.115, .0115), WHT(), seg=24, bevel=0)
    for q in (-1, 1):
        tube([(0, .065, .012), (q * .03, .02, .016), (q * .032, -.02, .022), (q * .015, -.045, .024)], .0032, s, seg=8); sphere(.0065, (q * .013, -.049, .024), BLACK(), seg=10, rings=6)


def eye_chart():
    box((.42, .015, .64), (0, -.0075, 0), WHT(), bevel=.003); k = M("#1d2126", .7); L = M("#e6ecec", .3, 1)
    for s in (-1, 1):
        box((.46, .022, .02), (0, -.011, s * .33), L); box((.02, .022, .68), (s * .22, -.011, 0), L)
    for t, h, z in (("E", .13, .22), ("F P", .085, .1), ("T O Z", .06, .015), ("L P E D", .045, -.05), ("P E C F D", .034, -.102), ("E D F C Z P", .026, -.146)):
        text(t, h, (0, -.016, z), k, depth=.0015, res=1)
    box((.34, .0015, .006), (0, -.016, -.172), GRN(), bevel=0); text("F E L O P Z D", .02, (0, -.016, -.2), k, depth=.0015, res=1); box((.34, .0015, .006), (0, -.016, -.224), RED(), bevel=0); text("D E F P O T E C", .015, (0, -.016, -.25), k, depth=.0015, res=1)


def med_shelf():
    w = WHT(); box((1.6, .015, 2.0), (0, .19, 1.0), M("#d4e6de", .6), bevel=0); box((1.64, .42, .07), (0, 0, 2.0), GRN(), bevel=.008); box((1.6, .4, .08), (0, 0, .04), w)
    for x in (-.8, 0, .8):
        box((.025, .4, 1.95), (x, 0, 1.0), w)
    cols = ("#2f7fc4", "#d0392c", "#2f9a6a", "#e2b43a", "#7c5ab0", "#e8772e", "#3fa7a0")
    for r in range(5):
        z = .09 + r * .375; box((1.58, .38, .02), (0, 0, z), w, bevel=0); box((1.56, .006, .03), (0, -.192, z), GRN(), bevel=0)
        for q in (-1, 1):
            x = q * .4 - .37; i = r * 3 + q
            while x < q * .4 + .3:
                i += 1; c = cols[i % 7]; y = -.08
                if (i + r) % 3:
                    b, h = .07 + .012 * (i % 3), .12 + .025 * (i * 5 % 4); box((b, .1, h), (x + b / 2, y, z + .01 + h / 2), M(c, .5), bevel=0); panel(b * .9, h * .3, (x + b / 2, y - .051, z + .01 + h * .62), WHT()); x += b + .012
                else:
                    lathe([(0, 0), (.032, 0), (.032, .1), (.02, .115), (.02, .13), (0, .13)], (x + .034, y, z + .01), M("#e0812a" if i % 2 else "#f4f5f3", .25, coat=.5), 7); cyl(.033, .045, (x + .034, y, z + .03), M(c, .5), seg=7, bevel=0); x += .08
    cross(.055, (0, -.2125, 2.0), WHT(), .006)


def exam_table():
    """Ön yüzü -Y; uzunluk X boyunca."""
    w, p, s = WHT(), M("#3fa79a", .45, coat=.3), STEEL(); box((1.5, .55, .5), (0, 0, .33), w, bevel=.015)
    for i in range(3):
        box((.46, .012, .4), (-.49 + i * .49, -.277, .34), w, bevel=.006); tube([(-.57 + i * .49, -.29, .46), (-.41 + i * .49, -.29, .46)], .007, s)
    for x in (-.65, .65):
        for y in (-.22, .22):
            cyl(.025, .08, (x, y, 0), BLACK(), seg=14)
    box((1.22, .6, .1), (.18, 0, .64), p, bevel=.035, seg=4); n = mark(); box((.56, .6, .1), (-.28, 0, 0), p, bevel=.035, seg=4); box((.3, .36, .07), (-.36, 0, .08), M("#f4f5f3", .9), bevel=.03, seg=4)
    for ob in lib._parts[n:]:
        ob.data.transform(Matrix.Translation((-.44, 0, .65)) @ Matrix.Rotation(.5, 4, "Y"))
    box((.95, .44, .003), (.28, 0, .6925), M("#fbfcfb", .9), bevel=0); cyl(.04, .46, (.82, .23, .6), M("#fbfcfb", .9), seg=18, rot=(PI / 2, 0, 0))


def bp_monitor():
    w, k = WHT(), M("#2b3238", .45); n = mark(); box((.17, .13, .05), (0, 0, .025), w, bevel=.018, seg=4); box((.1, .085, .003), (-.022, .01, .0505), M("#14211c", .2), bevel=0)
    for t, z, h in (("120", .032, .03), ("80", .0, .026), ("72", -.023, .016)):
        text(t, h, (-.02, z + .002, .0528), M("#6fffa0", .4, emit=3), (0, 0, 0), .0005, res=1)
    cyl(.014, .006, (.056, -.02, .049), M("#2f7fc4", .4), seg=20); cyl(.009, .005, (.056, .025, .049), k, seg=16); move(n, (-.09, 0, .012), 0, .18)
    c = mat("cuff", rough=.95, tex=tex_fabric("#2f4f7a"), scale=.05); lathe([(.045, 0), (.055, .004), (.055, .116), (.045, .12), (.042, .06), (.045, 0)], (.09, .02, 0), c, 28); box((.03, .004, .06), (.09, -.036, .06), WHT(), bevel=0); tube([(-.01, .03, .03), (.02, .07, .02), (.06, .085, .025), (.08, .07, .05)], .004, k)


def waiting_sofa():
    f, s = M("#3fa79a", .5, coat=.2), STEEL()
    for i in range(3):
        x = -.5 + i * .5; box((.48, .5, .09), (x, -.02, .43), f, bevel=.035, seg=4); box((.48, .09, .42), (x, .24, .72), f, rot=(-.14, 0, 0), bevel=.035, seg=4)
    tube([(-.76, 0, .36), (.76, 0, .36)], .022, s)
    for q in (-1, 1):
        tube([(q * .6, -.24, .015), (q * .6, 0, .05), (q * .6, .26, .015)], .02, s); tube([(q * .6, 0, .05), (q * .6, 0, .36)], .022, s); tube([(q * .77, .18, .4), (q * .77, .16, .62), (q * .77, -.2, .62), (q * .77, -.2, .4), (q * .77, .18, .4)], .014, s); box((.05, .3, .025), (q * .77, -.03, .635), DARK(), bevel=.008)


def pharm_sign():
    box((1.1, .05, .34), (.0, -.025, 0), M("#f4f5f3", .3, coat=.5), bevel=.015); g = M("#3fff9a", .4, emit=3.5); text("PHARMACY", .14, (.13, -.053, 0), GRN(), depth=.012, res=1); cross(.2, (-.41, -.055, 0), g, .014); tube([(-.53, -.052, -.15), (.53, -.052, -.15), (.53, -.052, .15), (-.53, -.052, .15)], .005, g, closed=True, seg=6)


def masks():
    b = M("#5fa8d8", .5); box((.2, .11, .08), (0, .02, .04), b, bevel=.002, seg=1); box((.12, .05, .002), (0, .02, .0805), M("#f4f5f3", .9), bevel=0); text("MASKS", .03, (0, -.0355, .045), WHT(), depth=.001, res=1); m = mat("mask", rough=.95, tex=tex_grid("#bfe0f0", "#a9d2e8", None, 8, 64), scale=.04)
    for i, z in enumerate((.088, .1)):
        box((.15, .075, .006), (.0, .02 + i * .012, z), m, rot=(.12 * i, 0, .08 * i), bevel=.0025, seg=1)
    n = mark(); box((.15, .006, .08), (0, 0, .042), m, rot=(-.15, 0, 0), bevel=.0025, seg=1)
    for s in (-1, 1):
        tube([(s * .074, 0, .015), (s * .105, -.012, .03), (s * .105, -.012, .055), (s * .074, 0, .07)], .0014, WHT(), seg=5)
    move(n, (0, -.06, 0), .05)


def sanitizer():
    b = mat("gel", "#8fd0e8", .08, alpha=.5); lathe([(0, 0), (.034, 0), (.037, .006), (.037, .11), (.015, .135), (.015, .145), (0, .145)], (0, 0, 0), b, 28); lathe([(0, .006), (.034, .006), (.034, .09), (0, .09)], (0, 0, 0), M("#a9e0ee", .2), 24); cyl(.0374, .05, (0, 0, .035), WHT(), seg=28, bevel=0); cross(.026, (0, -.0385, .062), GRN(), .002); cyl(.017, .018, (0, 0, .143), WHT(), seg=20); cyl(.005, .03, (0, 0, .16), WHT(), seg=12); box((.022, .05, .012), (0, -.012, .193), WHT(), bevel=.005, seg=3)


def vitamins():
    lathe([(0, 0), (.04, 0), (.043, .005), (.043, .1), (.034, .112), (0, .112)], (0, 0, 0), M("#e8872e", .25, coat=.7), 32); cyl(.0434, .06, (0, 0, .025), M("#f7d03a", .5), seg=32, bevel=0); cyl(.038, .025, (0, 0, .11), WHT(), seg=28, bevel=.003); text("C", .045, (0, -.0445, .06), M("#d0562c", .5), depth=.0015, res=1); text("VITAMIN", .0125, (0, -.0442, .034), M("#d0562c", .5), depth=.001, res=1)
    for i in range(4):
        cyl(.009, .005, (-.03 + i * .02, -.065 - .006 * (i % 2), 0), M("#f2a03a", .6), seg=16, bevel=.0015)


def cough():
    g = M("#5a2410", .1, coat=1); lathe([(0, 0), (.03, 0), (.032, .005), (.032, .1), (.014, .125), (.014, .14), (0, .14)], (-.015, 0, 0), g, 28); cyl(.0324, .058, (-.015, 0, .022), WHT(), seg=28, bevel=0); text("COUGH", .0125, (-.015, -.0335, .064), RED(), depth=.001, res=1); text("SYRUP", .0125, (-.015, -.0335, .047), RED(), depth=.001, res=1); box((.03, .001, .004), (-.015, -.0328, .033), GRN(), bevel=0); cyl(.017, .02, (-.015, 0, .138), RED(), seg=22); sp = STEEL(); sphere(.014, (.045, -.02, .006), sp, scale=(1, 1.3, .4), seg=14, rings=8); box((.005, .06, .003), (.045, .025, .006), sp, bevel=.001, seg=1)


def organizer():
    b = M("#e9eef0", .4, coat=.3); box((.24, .075, .026), (0, 0, .013), b, bevel=.005); cols = ("#d0392c", "#e8772e", "#e2b43a", "#2f9a6a", "#2f7fc4", "#4a4fa8", "#7c5ab0")
    for i, c in enumerate(cols):
        x = -.099 + i * .033; n = mark(); box((.03, .065, .005), (0, 0, 0), M(c, .35, coat=.4), bevel=.0015, seg=1); text("MTWTFSS"[i], .018, (0, 0, .003), WHT(), (0, 0, 0), .0008, res=1)
        if i == 2:
            for ob in lib._parts[n:]:
                ob.data.transform(Matrix.Translation((x, .036, .058)) @ Matrix.Rotation(PI / 2, 4, "X"))
            for k in range(3):
                cyl(.0055, .004, (x - .006 + k * .006, -.012 + k * .012, .026), M(("#f4f5f3", "#e8772e", "#5fa8d8")[k], .5), seg=12, bevel=.001)
        else:
            move(n, (x, 0, .028))


def dispenser():
    """Kaide üstü hap dolabı (cam vitrin)."""
    w = WHT(); box((.56, .3, .06), (0, 0, .03), GRN(), bevel=.008); box((.56, .3, .05), (0, 0, .495), GRN(), bevel=.008); cross(.034, (0, -.153, .495), WHT(), .004); box((.54, .01, .42), (0, .14, .265), M("#d4e6de", .6), bevel=0)
    for s in (-1, 1):
        box((.016, .28, .42), (s * .27, 0, .265), w)
    cols = ("#e0812a", "#2f7fc4", "#d0392c", "#2f9a6a")
    for r, z in enumerate((.06, .2, .34)):
        box((.52, .24, .008), (0, .01, z + .004), mat("shelf_glass", "#cfe9ee", .05, alpha=.35), bevel=0)
        for i in range(5):
            x = -.2 + i * .1; c = cols[(i + r) % 4]; lathe([(0, 0), (.03, 0), (.03, .07), (.024, .078), (0, .078)], (x, -.02, z + .009), M(c, .2, coat=.6), 14); cyl(.0305, .03, (x, -.02, z + .03), w, seg=14, bevel=0); cyl(.026, .018, (x, -.02, z + .085), w, seg=12, bevel=0)
    box((.52, .004, .41), (0, -.135, .265), mat("dg", "#dff1f5", .03, alpha=.1), bevel=0); box((.5, .012, .006), (0, -.1, .466), M("#e8fff4", .4, emit=4), bevel=0); box((.008, .01, .41), (0, -.138, .265), STEEL(), bevel=0)


def mortar():
    g = GOLD(); box((.2, .2, .02), (0, 0, .01), M("#1d1511", .3, coat=.6), bevel=.005); lathe([(0, 0), (.055, 0), (.06, .012), (.035, .03), (.04, .045), (.08, .09), (.092, .15), (.097, .155), (.085, .155), (.07, .1), (0, .06)], (0, 0, .02), g, 40); tube(arc((0, 0, .148), .0885, 0, 350, 40, "xy"), .0045, g, closed=True, seg=6); a, b = Vector((-.03, 0, .1)), Vector((.1, -.02, .3)); tube([a, a.lerp(b, .3), a.lerp(b, .8), b], .011, g, seg=14); sphere(.024, a, g, seg=16, rings=10); sphere(.018, b, g, seg=14, rings=10); cross(.04, (0, -.083, .118), M("#fff3c8", .25, 1), .012)
    for i in range(5):
        leaf(.05, .022, (.01 * i - .03, .02, .13), M("#4d9a5a", .5), yaw=i * 1.4, pitch=.8, droop=.8, seg=3)


def lamp():
    w = M("#f4f5f3", .4); cyl(.05, .02, (0, 0, -.02), w, seg=24)
    for s in (-1, 1):
        tube([(0, 0, -.015), (s * .5, 0, -.45)], .0025, STEEL(), seg=5)
    box((1.2, .26, .05), (0, 0, -.475), w, bevel=.015, seg=3); box((1.14, .2, .006), (0, 0, -.502), M("#f2fbff", .5, emit=3.5), bevel=0); box((1.202, .262, .01), (0, 0, -.475), GRN(), bevel=0)


export_items("pharmacy", [
    ("first-aid-kit", "supplies", "floor", first_aid), ("thermometer", "equipment", "floor", thermometer), ("pill-bottle", "medicine", "floor", pill_bottle), ("bandages", "supplies", "floor", bandages), ("stethoscope", "equipment", "floor", stethoscope),
    ("wall-clock", "wall-decor", "wall", lambda: clock(.17, GRN())), ("medicine-shelf", "shelf", "floor", med_shelf), ("exam-table", "bed", "floor", exam_table), ("blood-pressure-monitor", "equipment", "floor", bp_monitor),
    ("waiting-sofa", "seat", "floor", waiting_sofa), ("pharmacy-sign", "wall-decor", "wall", pharm_sign), ("face-masks", "supplies", "floor", masks), ("hand-sanitizer", "supplies", "floor", sanitizer), ("vitamin-bottle", "vitamins", "floor", vitamins),
    ("cough-syrup", "medicine", "floor", cough), ("digital-thermometer", "equipment", "floor", digital_thermo), ("pill-organizer", "medicine", "floor", organizer), ("hanging-lamp", "lighting", "ceiling", lamp), ("eye-chart", "wall-decor", "wall", eye_chart),
    ("infrared-thermometer", "equipment", "floor", infrared), ("pill-dispenser-cabinet", "display", "floor", dispenser), ("golden-mortar-pestle", "equipment", "floor", mortar)])
