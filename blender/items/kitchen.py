import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from lib import *
from shared import *

STEEL = lambda: M("#c9ccd2", .22, 1)
IRON = lambda: M("#232326", .55, .6)


def pan(body, handle, r=.13, inner=None, food=None, z=0):
    lathe([(0, 0), (r * .82, 0), (r, .045), (r * .97, .046), (r * .8, .006), (0, .006)], (0, 0, z), body, 36)
    if inner:
        cyl(r * .79, .001, (0, 0, z + .0062), inner, seg=32, bevel=0)
    tube([(r * .95, 0, z + .036), (r + .05, 0, z + .052), (r + .2, 0, z + .06)], .009, handle)


def frying_pan():
    pan(M("#3c4148", .4, .5), BLACK(), inner=M("#1c1d20", .5)); cyl(.055, .004, (-.02, .01, .0075), M("#fbf7ec", .5), seg=18); sphere(.02, (-.02, .01, .012), M("#f4b22c", .3, coat=.5), scale=(1, 1, .6), seg=14, rings=6)


def skillet():
    pan(IRON(), IRON(), .14); s = M("#8a3d1e", .6)
    for i in range(3):
        box((.16, .035, .02), (0, -.045 + i * .045, .018), s, rot=(0, 0, .2), bevel=.009, seg=3)
    leaf(.07, .012, (.02, .03, .03), M("#4d8a35", .6), yaw=.5, pitch=.2, droop=.4)


def copper_pots():
    c, b = M("#c8703c", .2, 1), BRASS()
    for x, y, r, h in ((-.12, .05, .1, .13), (.13, .08, .075, .1), (.07, -.12, .06, .07)):
        lathe([(0, 0), (r, 0), (r, h), (r * 1.04, h + .003), (r * .96, h), (r * .95, .006), (0, .006)], (x, y, 0), c, 32); lathe([(r * 1.03, h), (r * .9, h + .014), (.012, h + .022), (0, h + .022)], (x, y, .003), c, 32)
        sphere(.011, (x, y, h + .035), b, seg=10, rings=6)
        for s in (-1, 1):
            tube([(x + s * r, y - .025, h * .75), (x + s * (r + .025), y - .02, h * .78), (x + s * (r + .025), y + .02, h * .78), (x + s * r, y + .025, h * .75)], .005, b, seg=6)


def wooden_spoon():
    """Seramik kapta tahta kaşıklar."""
    lathe([(0, 0), (.05, 0), (.056, .006), (.056, .13), (.05, .13), (.049, .01), (0, .01)], (0, 0, 0), M("#5f8f8a", .35, coat=.4), 28); w = OAK()
    for i, (a, L) in enumerate(((.3, .3), (2.2, .28), (4.1, .31))):
        t = Vector((.05 * math.cos(a), .05 * math.sin(a), L)); b = Vector((-.02 * math.cos(a), -.02 * math.sin(a), .015)); tube([b, t], .006, w, seg=8); sphere(.026, t, w, scale=(1, .35, 1.5), seg=14, rings=8, rot=(0, 0, a))


def knife(x=0, L=.2, h=M):
    box((L, .0025, .035), (x - L / 2, 0, 0), STEEL(), bevel=.001, seg=1); box((.12, .016, .024), (x + .06, 0, .004), BLACK(), bevel=.006)
    for k in (.025, .06, .095):
        sphere(.003, (x + k, -.008, .004), STEEL(), seg=6, rings=4)


def chef_knife():
    box((.36, .1, .018), (0, 0, .009), DARK(), bevel=.005); n = mark(); knife(); move(n, (.04, 0, .0205), 0, PI / 2)
    for i in range(4):
        cyl(.018, .003, (-.1 + i * .03, -.032, .018), M("#e8772e", .5), seg=16, bevel=.001)


def knife_block():
    n = mark(); box((.12, .16, .2), (0, 0, .1), DARK(), bevel=.008)
    for r in range(2):
        for c in range(3):
            x, y = -.035 + c * .035, -.03 + r * .06; box((.012, .022, .1), (x, y, .25), BLACK(), bevel=.004); box((.013, .023, .008), (x, y, .205), STEEL(), bevel=.001, seg=1); sphere(.004, (x, y, .3), GOLD(), seg=6, rings=4)
    move(n, (0, .0, .028), 0, .35); box((.13, .2, .012), (0, 0, .006), DARK(), bevel=.004)


def board(block=False):
    if block:
        im = tex_grid("#8a5a32", "#d2a56c", None, 8, 256); box((.44, .3, .06), (0, 0, .042), mat("endgrain", rough=.5, tex=im, scale=.28), bevel=.006)
        for x in (-.18, .18):
            for y in (-.11, .11):
                cyl(.018, .013, (x, y, 0), BLACK(), seg=12)
        n = mark(); knife(); move(n, (.1, -.08, .0745), .2, PI / 2); z = .072
    else:
        box((.34, .22, .018), (0, 0, .009), OAK(), bevel=.007, seg=3); cyl(.012, .001, (.145, 0, .0178), M("#3a2818", .9), seg=14, bevel=0); z = .018
    for i in range(5):
        cyl(.024, .005, (-.11 + i * .022, .03, z + .001 + i * .003), M("#d8392b", .35), seg=18, rot=(0, .12, 0), bevel=.002)
    for i in range(3):
        leaf(.06, .03, (.02 + i * .02, .04, z + .004), M("#4d9a3c", .5), yaw=i * 1.3 + .5, pitch=.2, droop=.5, seg=3)


def fruit(x, y, z, r, c, kind="apple"):
    sphere(r, (x, y, z), M(c, .35, coat=.4), scale=(1, 1, .92), seg=14, rings=8); tube([(x, y, z + r * .8), (x + .003, y, z + r * 1.15)], .0018, M("#5a3b20", .8), seg=5)


def fruit_bowl():
    lathe([(0, 0), (.06, 0), (.14, .06), (.15, .085), (.143, .085), (.055, .012), (0, .012)], (0, 0, 0), OAK(), 36)
    for i, c in enumerate(("#d0392c", "#e8872e", "#8fb33d", "#d0392c", "#e8872e")):
        a = i * 2 * PI / 5; fruit(.07 * math.cos(a), .07 * math.sin(a), .078, .04, c)
    fruit(0, 0, .125, .04, "#8fb33d")
    for i in range(3):
        tube([(p[0], p[1] + .02 * i - .02, p[2]) for p in arc((-.01, 0, .08), .1, 35, 120, 8)], .014, M("#f2cb3a", .5), seg=8)


def timer():
    r = M("#d0432f", .35, coat=.5); lathe([(0, 0), (.035, 0), (.045, .02), (.045, .032), (0, .032)], (0, 0, 0), M("#f4f0e6", .4), 32); sphere(.046, (0, 0, .034), r, scale=(1, 1, .85), seg=28, rings=14)
    for i in range(12):
        a = i * PI / 6; box((.002, .003, .008), (.0455 * math.cos(a), .0455 * math.sin(a), .024), BLACK(), rot=(0, 0, a), bevel=0)
    tube([(0, 0, .07), (.004, 0, .084)], .004, M("#4d8a35", .5), seg=6)
    for i in range(5):
        leaf(.028, .012, (0, 0, .073), M("#4d8a35", .5), yaw=i * 2 * PI / 5, pitch=.1, droop=.8, seg=2)


def spice_rack():
    w = OAK()
    for s in (-1, 1):
        box((.015, .1, .26), (s * .2, 0, .13), w)
    for z in (.008, .135):
        box((.4, .1, .014), (0, 0, z), w); box((.4, .008, .025), (0, -.046, z + .035), w)
        for i, c in enumerate(("#c0391f", "#d9a12a", "#5f7f35", "#7a4a28", "#e0662a", "#a52a3a")):
            x = -.155 + i * .062; cyl(.022, .065, (x, 0, z + .007), M(c, .6), seg=16); cyl(.023, .018, (x, 0, z + .072), BLACK(), seg=16); box((.026, .002, .026), (x, -.0225, z + .045), M("#f5efdf", .8), bevel=0)


def recipe_book():
    n = mark(); box((.19, .028, .25), (0, 0, .125), M("#c9503a", .55), bevel=.003); box((.18, .022, .004), (.004, 0, .2495), M("#f1ead8", .9), bevel=0)
    text("RECIPES", .03, (.005, -.0148, .2), M("#fbf1d8", .7), depth=.001, res=1); cyl(.05, .001, (.005, -.0142, .115), M("#f2c65a", .6), seg=28, rot=(PI / 2, 0, 0), bevel=0)
    lathe([(0, 0), (.026, 0), (.026, .02), (.033, .03), (.02, .045), (0, .047)], (.005, -.0155, .095), M("#fbf7ec", .7), 14); move(n, (0, -.0, .03), 0, -.25)
    w = DARK(); box((.2, .12, .014), (0, .0, .007), w); box((.2, .012, .03), (0, -.05, .02), w); box((.16, .012, .16), (0, .05, .09), w, rot=(-.25, 0, 0))


def toaster():
    c = M("#d8e4e0", .3, coat=.5); box((.28, .17, .17), (0, 0, .1), c, bevel=.035, seg=5); box((.26, .15, .02), (0, 0, .012), BLACK(), bevel=.005)
    for y in (-.032, .032):
        box((.19, .022, .002), (0, y, .1852), BLACK(), bevel=0); box((.12, .014, .05), (0, y, .195), M("#d9a35a", .8), bevel=.006)
    box((.02, .03, .015), (.146, 0, .14), BLACK()); cyl(.014, .01, (.139, 0, .06), STEEL(), seg=16, rot=(0, PI / 2, 0))


def stand_mixer():
    r, s = M("#c8372d", .25, coat=.8), STEEL(); box((.2, .34, .04), (0, 0, .02), r, bevel=.018, seg=4); box((.1, .1, .24), (0, .11, .15), r, bevel=.03, seg=4)
    box((.12, .33, .12), (0, -.01, .32), r, bevel=.05, seg=5); cyl(.03, .02, (0, -.172, .32), s, seg=20, rot=(PI / 2, 0, 0)); box((.124, .2, .012), (0, 0, .3), s, bevel=.003)
    lathe([(0, 0), (.05, 0), (.052, .012), (.09, .06), (.1, .14), (.096, .14), (.085, .06), (0, .02)], (0, -.07, .04), s, 32); tube([(0, -.07, .27), (0, -.07, .11)], .008, s); sphere(.03, (0, -.07, .12), s, scale=(1, .3, 1.3), seg=10, rings=8)
    sphere(.012, (.068, .06, .33), BLACK(), seg=10, rings=6)


def refrigerator():
    b, s = M("#e9efe9", .28, coat=.5), STEEL(); box((.7, .64, 1.78), (0, .02, .91), b, bevel=.03, seg=4); box((.66, .6, .04), (0, .02, .02), BLACK(), bevel=0)
    for z, h in ((.62, 1.1), (1.5, .58)):
        box((.69, .03, h), (0, -.312, z), b, bevel=.012, seg=3); tube([(-.28, -.33, z + (.1 if h > 1 else -.2)), (-.28, -.37, z + (.12 if h > 1 else -.18)), (-.28, -.37, z + (.42 if h > 1 else .08)), (-.28, -.33, z + (.44 if h > 1 else .1))], .01, s)
    for x, z, c in ((.1, 1.55, "#f2c65a"), (.18, 1.05, "#ff8a5c"), (.02, .98, "#8fd0c4")):
        box((.09, .002, .09), (x, -.3285, z), M(c, .8), rot=(0, x, 0), bevel=0); sphere(.008, (x, -.331, z + .035), M("#c8372d", .3), seg=8, rings=6)


def pro_range():
    """Tezgâh üstü profesyonel ocak + fırın ünitesi."""
    s, k = STEEL(), BLACK(); box((.74, .52, .3), (0, 0, .165), s, bevel=.01); box((.7, .48, .02), (0, 0, .01), k, bevel=0); box((.74, .02, .14), (0, .25, .38), s, bevel=.004); box((.5, .012, .15), (0, -.262, .12), M("#17120e", .1, coat=1), bevel=.004)
    tube([(-.25, -.262, .215), (-.25, -.3, .215), (.25, -.3, .215), (.25, -.262, .215)], .008, GOLD()); box((.44, .004, .1), (0, -.2685, .11), M("#ff8a2c", .6, emit=1.5), bevel=0)
    for i in range(6):
        cyl(.018, .025, (-.29 + i * .116, -.26, .275), M("#c8372d", .3, coat=.5), seg=18, rot=(PI / 2, 0, 0))
    for x in (-.22, 0, .22):
        for y in (-.11, .12):
            cyl(.04, .01, (x, y, .315), k, seg=18); tube(arc((x, y, .332), .034, 0, 340, 16, "xy"), .005, M("#4f8fff", .5, emit=4), seg=5, closed=True)
            for d in (0, PI / 2):
                box((.19, .01, .012), (x, y, .343), k, rot=(0, 0, d), bevel=.002, seg=1)


def plate_set():
    for i in range(4):
        n = mark(); m = M("#f4f1ea" if i % 2 else "#7fa8a0", .25, coat=.5); r = .13 - .008 * i; dish([(0, 0), (r * .6, 0), (r, .016), (r, .019), (r * .64, .005), (0, .005)], m, r); move(n, (-.05, .02, i * .009))
    for i, c in enumerate(("#f4f1ea", "#7fa8a0")):
        lathe([(0, 0), (.035, 0), (.07, .05), (.066, .05), (.032, .008), (0, .008)], (-.05, .02, .034 + i * .016), M(c, .25, coat=.5), 28)
    for x, t in ((.13, "fork"), (.165, "knife")):
        box((.01, .13, .003), (x, -.01, .0015), STEEL(), bevel=.001, seg=1); box((.02 if t == "fork" else .014, .06, .003), (x, .075, .0015), STEEL(), bevel=.001, seg=1)


def shakers():
    for x, c, h in ((-.032, "#f4f1ea", "S"), (.032, "#2f3437", "P")):
        lathe([(0, 0), (.024, 0), (.026, .01), (.018, .06), (.02, .075), (0, .075)], (x, 0, 0), M(c, .3, coat=.5), 24); lathe([(.02, 0), (.019, .012), (.008, .02), (0, .021)], (x, 0, .075), STEEL(), 20); text(h, .02, (x, -.0235, .035), M("#2f3437" if h == "S" else "#f4f1ea", .5), depth=.004, res=1)


def pendant_lights():
    w = OAK(); box((.95, .06, .03), (0, 0, -.015), w)
    for i, x in enumerate((-.36, 0, .36)):
        n = mark(); pendant("#3f6f66", L=.45 + .1 * (i == 1), r=.12); move(n, (x, 0, -.02))


def espresso():
    c, s, k = M("#2f6f66", .25, coat=.8), STEEL(), BLACK(); box((.34, .34, .05), (0, 0, .025), s, bevel=.01); box((.34, .16, .34), (0, .09, .2), c, bevel=.025, seg=4); box((.34, .32, .1), (0, 0, .33), c, bevel=.025, seg=4); box((.28, .13, .006), (0, -.09, .053), k, bevel=0)
    cyl(.035, .03, (0, -.09, .25), s, seg=24); cyl(.037, .022, (0, -.09, .23), k, seg=24); tube([(0, -.12, .241), (0, -.24, .235)], .011, DARK()); cyl(.028, .01, (-.1, -.162, .33), M("#f4f1ea", .4), seg=24, rot=(PI / 2, 0, 0))
    for x in (.04, .1):
        cyl(.012, .012, (x, -.158, .33), GOLD(), seg=16, rot=(PI / 2, 0, 0))
    tube([(.13, -.1, .29), (.14, -.13, .2), (.145, -.15, .13)], .005, s); n = mark(); cup(M("#f4f1ea", .25, coat=.5), .028, .045, saucer=False); move(n, (0, -.09, .056))
    for i in range(3):
        n = mark(); cup(M("#f4f1ea", .25, coat=.5), .028, .045, saucer=False); move(n, (-.09 + i * .09, .03, .38))


def brick_oven():
    br, st, dk = mat("brick", rough=.9, tex=tex_brick("#8f412d", "#b9623f", "#cdbba2", n=256), scale=.35, bump=3), M("#b3a795", .85), M("#120c0a", 1)
    box((.62, .5, .05), (0, 0, .025), st, bevel=.008); lathe([(.29, 0), (.285, .12), (.22, .25), (.1, .315), (0, .325)], (0, .02, .05), br, 32); tube(arc((0, -.235, .06), .125, 0, 180, 12), .03, br, seg=6); half_disc(.118, (0, -.262, .06), dk)
    box((.27, .06, .03), (0, -.22, .045), st)
    for i in range(5):
        sphere(.018, (-.06 + i * .03, -.268, .09 + .008 * (i % 2)), M("#ff7a1f" if i % 2 else "#ffc23a", .6, emit=6), scale=(.7, .4, 1.6 + .4 * (i % 2)), seg=8, rings=6)
    cyl(.04, .16, (0, .1, .34), br, seg=16); cyl(.05, .02, (0, .1, .5), st, seg=16)


export_items("kitchen", [
    ("wooden-spoon", "utensil", "floor", wooden_spoon), ("chopping-board", "prep", "floor", board), ("frying-pan", "cookware", "floor", frying_pan), ("fruit-bowl", "produce", "floor", fruit_bowl),
    ("chef-knife", "utensil", "floor", chef_knife), ("kitchen-timer", "gadget", "floor", timer), ("spice-rack", "storage", "floor", spice_rack), ("recipe-book", "book", "floor", recipe_book),
    ("copper-pot-set", "cookware", "floor", copper_pots), ("stand-mixer", "appliance", "floor", stand_mixer), ("refrigerator", "furniture", "floor", refrigerator), ("professional-range", "appliance", "floor", pro_range),
    ("toaster", "appliance", "floor", toaster), ("plate-set", "tableware", "floor", plate_set), ("basil-pot", "herb", "floor", basil), ("salt-and-pepper-shakers", "tableware", "floor", shakers),
    ("cast-iron-skillet", "cookware", "floor", skillet), ("butcher-block", "prep", "floor", lambda: board(True)), ("pendant-lights", "lighting", "ceiling", pendant_lights),
    ("knife-block-set", "utensil", "floor", knife_block), ("espresso-machine", "appliance", "floor", espresso), ("brick-pizza-oven", "appliance", "floor", brick_oven)])
