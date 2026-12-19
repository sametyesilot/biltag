"""Araba alanı eşyaları -> public/models/items/car/<id>.glb
blender -b --python blender/items/car.py [-- id ...]"""
import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import lib
from lib import *
from shared import *

BLK = lambda: M("#1a1b1e", .45)
RUB = lambda: M("#202124", .85)
CHR = lambda: M("#d9dce0", .15, 1)


def suction(r=.035):
    cyl(r, .008, (0, 0, 0), M("#2a2c30", .3, alpha=.85), r2=r * .7, seg=24); cyl(.012, .03, (0, 0, .008), BLK(), seg=12)


def screen_img(kind, n=128):
    im = canvas(n, n * 2 if kind == "map" else n, "#dfe9d8")
    if kind == "map":
        y, x = np.mgrid[0:n, 0:2 * n]
        im[(np.abs(x - 2 * n * .5 - 30 * np.sin(y / 25.)) < 5)] = rgb("#f6c443"); im[np.abs(y - n * .55) < 3] = rgb("#ffffff"); im[np.abs(x - n * .5) < 3] = rgb("#ffffff")
        im[(x - n * 1.05) ** 2 + (y - n * .3) ** 2 < 36] = rgb("#2f7de1"); im[-18:] = rgb("#1d2a3a"); im[:14, :] = rgb("#2f7de1")
    else:
        im[:] = rgb("#1a2230"); im[n // 4:n - n // 4, 8:-8] = rgb("#3f6ea8")
    return im


def phone_holder():
    suction(); g = BLK()
    tube([(0, 0, .035), (0, -.01, .09), (0, -.03, .12)], .008, g, seg=8)
    n = mark(); box((.085, .012, .02), (0, 0, -.085), g, bevel=.004); [box((.012, .015, .03), (s * .046, -.006, -.07), g, bevel=.003) for s in (-1, 1)]
    box((.075, .009, .155), (0, -.012, 0), M("#111214", .2, coat=.8), bevel=.006); panel(.068, .145, (0, -.0172, 0), mat("phone_screen", tex=screen_img("map"), emit=1.2, rough=.15))
    move(n, (0, -.04, .135), tilt=.25)


def dash_cam():
    suction(.03); g = BLK()
    box((.03, .02, .04), (0, 0, .055), g, bevel=.005); box((.1, .045, .055), (0, -.005, .1), g, bevel=.012, seg=3)
    cyl(.018, .015, (0, .017, .1), M("#0d0e10", .1, coat=1), rot=(-PI / 2, 0, 0), seg=20); cyl(.011, .004, (0, .032, .1), M("#28405a", .05, coat=1), rot=(-PI / 2, 0, 0), seg=16)
    panel(.07, .038, (0, -.0281, .1), mat("cam_screen", tex=screen_img("cam"), emit=1, rough=.2)); sphere(.003, (.042, -.028, .122), M("#ff2a2a", .4, emit=4), seg=8, rings=4)


def gps():
    suction(); g = BLK(); tube([(0, 0, .035), (0, -.015, .07)], .007, g); box((.15, .02, .1), (0, -.025, .12), g, rot=(.25, 0, 0), bevel=.01, seg=3)
    panel(.13, .08, (0, -.036, .123), mat("gps_map", tex=screen_img("map"), emit=1.1, rough=.15), rot=(.25, 0, 0))


def bobblehead():
    cyl(.035, .02, (0, 0, 0), M("#1f5fa8", .4), seg=24, bevel=.004); text("TR", .014, (0, -.035, .01), M("#ffffff", .5), depth=.002, res=1)
    j = M("#d6262c", .45); sk = M("#f0c8a0", .5)
    lathe([(0, .02), (.022, .02), (.024, .06), (.016, .085), (0, .09)], (0, 0, 0), j, 16); tube([(0, 0, .088), (0, 0, .1)], .004, CHR(), seg=6)
    sphere(.036, (0, 0, .128), sk, seg=18, rings=12); sphere(.038, (0, .006, .142), M("#3a2416", .7), scale=(1, 1, .7), seg=18, rings=10)
    for s in (-1, 1):
        sphere(.006, (s * .013, -.032, .132), BLK(), seg=8, rings=5)
    tube([(-.01, -.034, .114), (0, -.036, .11), (.01, -.034, .114)], .002, M("#7a2a22", .5), seg=5)


def string(L, m=None):
    tube([(0, 0, 0), (0, 0, -L)], .0012, m or M("#e9e4d8", .8), seg=5)


def air_freshener():
    string(.08); g = M("#2f8a3a", .6); bm_pts = [(0, .0), (.045, -.035), (.02, -.035), (.05, -.07), (.022, -.07), (.055, -.11), (.008, -.11), (.008, -.13), (-.008, -.13), (-.008, -.11), (-.055, -.11), (-.022, -.07), (-.05, -.07), (-.02, -.035), (-.045, -.035)]
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, 0, z - .08)) for x, z in bm_pts]); r = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, .002, 0), verts=[v for v in r["geom"] if isinstance(v, bmesh.types.BMVert)])
    bmesh.ops.translate(bm, vec=(0, -.001, 0), verts=bm.verts); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); lib._finish(bm, g, (0, 0, 0), (0, 0, 0))
    box((.04, .0025, .012), (0, 0, -.15), M("#f4f1e6", .6), bevel=0)


def fuzzy_dice():
    string(.05); tube([(0, 0, -.05), (-.03, 0, -.06), (-.035, 0, -.09)], .0012, M("#e9e4d8", .8), seg=5); tube([(0, 0, -.05), (.03, 0, -.065), (.035, 0, -.1)], .0012, M("#e9e4d8", .8), seg=5)
    for x, z, c, a in ((-.035, -.118, "#f4f2ee", .3), (.035, -.128, "#e8559a", -.4)):
        box((.055, .055, .055), (x, 0, z), M(c, .95), rot=(.2, a, .3), bevel=.016, seg=3)
        for dx, dz in ((0, 0), (.014, .014), (-.014, -.014)):
            sphere(.0055, (x + dx, -.03, z + dz), BLK(), scale=(1, .4, 1), seg=8, rings=5)


def nazar():
    string(.05, M("#c8102e", .7))
    for i in range(3):
        sphere(.006, (0, 0, -.054 - i * .013), M("#1f5fbf", .1, coat=1), seg=10, rings=6)
    z = -.125; R = .036
    for r, c, t in ((R, "#16389a", .008), (R * .72, "#f6f6f2", .0095), (R * .5, "#5fb3e8", .011), (R * .26, "#111111", .0125)):
        cyl(r, t, (0, t / 2, z), M(c, .08, coat=1), rot=(PI / 2, 0, 0), seg=28, bevel=.002)
    cyl(.003, .003, (.006, -.008, z + .008), M("#ffffff", .1, emit=1), rot=(PI / 2, 0, 0), seg=8)
    sphere(.006, (0, 0, z - R - .007), M("#1f5fbf", .1, coat=1), seg=10, rings=6); tube([(0, 0, z - R - .012), (0, 0, z - R - .04)], .003, M("#c8102e", .8), seg=5)


def bars(L, h=.08, w=.8):
    """Tavan barına basan iki kelepçe."""
    for y in (-L * .25, L * .25):
        box((w, .05, h), (0, y, h / 2), BLK(), bevel=.01)


def roof_box():
    bars(1.4, .04, .82)
    sh = M("#1b1d21", .25, coat=.8); n = mark(); sphere(1, (0, 0, 0), sh, scale=(.4, .95, .19), seg=32, rings=16)
    for ob in lib._parts[n:]:
        for v in ob.data.vertices:
            v.co.z = max(v.co.z, -.12) if v.co.z < 0 else v.co.z * 1.25
    move(n, (0, 0, .16))
    tube([(-.395, -.85, .16), (-.4, .85, .16)], .006, M("#8b9096", .3, .8)); box((.08, .02, .03), (.0, -.93, .17), M("#c9ccd2", .3, .9), bevel=.006)
    text("XL", .06, (.3, -.6, .385), M("#c9ccd2", .4), rot=(0, 0, 0), depth=.002, res=1)


def bike_rack():
    bars(1.4, .03, .5); a = ALU(); box((.1, 1.7, .04), (0, 0, .05), a, bevel=.01); box((.04, .04, .5), (0, .15, .3), a, bevel=.005); tube([(0, .15, .52), (0, .3, .55)], .015, a)
    f = M("#d6262c", .35, coat=.6); k = BLK(); R, wb = .34, 1.05; z = .07 + R
    for y in (-wb / 2, wb / 2):
        tube([(0, y + math.cos(t) * R, z + math.sin(t) * R) for t in [i * PI / 16 for i in range(32)]], .017, RUB(), seg=8, closed=True)
        tube([(0, y + math.cos(t) * (R - .03), z + math.sin(t) * (R - .03)) for t in [i * PI / 16 for i in range(32)]], .006, a, seg=5, closed=True)
        for i in range(8):
            t = i * PI / 8; tube([(0, y, z), (0, y + math.cos(t) * (R - .03), z + math.sin(t) * (R - .03))], .0015, a, seg=4)
        cyl(.025, .1, (-.05, y, z), a, rot=(0, PI / 2, 0), seg=10)
    bb = (0, -.05, z - .02); st = (0, -.2, z + .5); hd = (0, .37, z + .52)
    tube([(0, -wb / 2, z), bb], .016, f); tube([(0, -wb / 2, z), st], .014, f); tube([bb, st], .02, f); tube([bb, hd], .022, f); tube([st, hd], .02, f); tube([hd, (0, wb / 2, z)], .015, CHR())
    tube([st, (0, -.23, z + .58)], .012, CHR()); box((.08, .24, .04), (0, -.24, z + .6), k, bevel=.015); tube([hd, (0, .34, z + .62)], .014, CHR()); tube([(-.25, .32, z + .63), (.25, .32, z + .63)], .012, k)
    cyl(.07, .015, (-.02, -.05, z - .02), CHR(), rot=(0, PI / 2, 0), seg=20); tube([(0, -.05, z - .02), (0, -wb / 2, z)], .004, M("#555555", .5), seg=4)
    for s in (-1, 1):
        box((.07, .1, .02), (s * .06, -.05 + s * .1, z - .02 + s * .08), k, bevel=.005)


def board(L, W, T, m, nose=.35, tail=.1, deck=None):
    """Sörf/kano gövdesi: yatay elips kesitli uzun gövde, y boyunca."""
    bm = bmesh.new(); n, k = 28, 16; rings = []
    for i in range(n + 1):
        t = i / n; y = -L / 2 + L * t; w = W / 2 * (max(0, math.sin(PI * t)) ** (nose if t > .5 else tail)); w = max(w, .004)
        rings.append([bm.verts.new((w * math.cos(2 * PI * j / k), y, T / 2 * math.sin(2 * PI * j / k) * (1 if math.sin(2 * PI * j / k) > 0 else (deck or 1)) * max(.25, math.sin(PI * t) ** .3))) for j in range(k)])
    for a, b in zip(rings, rings[1:]):
        for j in range(k):
            bm.faces.new((a[j], a[(j + 1) % k], b[(j + 1) % k], b[j]))
    bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return lib._finish(bm, m, (0, 0, 0), (0, 0, 0), smooth=70)


def surfboard():
    bars(1.4, .03, .7)
    for y in (-.35, .35):
        box((.62, .08, .03), (0, y, .045), M("#2a2c30", .9), bevel=.01)
    n = mark(); board(2.1, .55, .07, M("#f3efe4", .3, coat=.8)); move(n, (0, 0, .095))
    box((.06, 2.0, .002), (0, 0, .131), M("#2f8fc9", .35), bevel=0); box((.012, .14, .06), (0, -.92, .04), M("#2f8fc9", .3), bevel=.004)
    for s in (-1, 1):
        tube([(s * .3, -.35, .03), (s * .29, -.35, .13), (0, -.35, .14), (-s * .29, -.35, .13)], .008, M("#e3b23c", .6), seg=5)


def kayak():
    bars(1.4, .05, .8)
    for y in (-.4, .4):
        for s in (-1, 1):
            box((.06, .1, .12), (s * .22, y, .11), BLK(), rot=(0, s * .5, 0), bevel=.01)
    n = mark(); board(3.0, .6, .34, M("#f2a51c", .35, coat=.6), nose=.6, tail=.6, deck=.9); move(n, (0, 0, .24))
    n = mark(); sphere(1, (0, 0, 0), BLK(), scale=(.2, .38, .04), seg=20, rings=8); move(n, (0, -.1, .405)); tube([(-.2 * math.cos(t), -.1 + .38 * math.sin(t), .415) for t in [i * PI / 12 for i in range(24)]], .015, M("#222222", .6), closed=True)
    tube([(-.31, -.4, .2), (-.32, .4, .2)], .006, M("#d8d8d8", .6), seg=4)
    for s in (-1, 1):
        tube([(s * .3, -.4, .07), (s * .26, -.4, .3), (0, -.4, .43), (-s * .26, -.4, .3)], .01, M("#cf2e2e", .6), seg=5)


def suitcase():
    sh = M("#2a6f9e", .3, coat=.6); box((.45, .26, .68), (0, 0, .36), sh, bevel=.04, seg=4)
    for x in (-.12, 0, .12):
        box((.01, .262, .6), (x, 0, .36), M("#245f88", .3, coat=.6), bevel=.003)
    tube([(-.08, .02, .7), (-.08, .02, .78), (.08, .02, .78), (.08, .02, .7)], .012, BLK()); box((.18, .03, .03), (0, .02, .79), BLK(), bevel=.01)
    for x in (-.18, .18):
        for y in (-.09, .09):
            cyl(.022, .02, (x, y, .02), RUB(), rot=(0, PI / 2, 0), seg=12)
    box((.1, .005, .06), (.12, -.132, .52), M("#f2d15c", .5), bevel=.002)


def cooler():
    r = M("#c9302c", .4, coat=.4); w = M("#f4f2ec", .45)
    box((.5, .33, .27), (0, 0, .145), r, bevel=.03, seg=3); box((.52, .35, .08), (0, 0, .31), w, bevel=.03, seg=3)
    for s in (-1, 1):
        tube([(s * .26, 0, .18), (s * .3, 0, .34), (s * .2, 0, .42)], .01, BLK())
    tube([(-.2, 0, .42), (.2, 0, .42)], .016, w); box((.2, .005, .07), (0, -.166, .17), w, bevel=.002)


def guitar_case_v2():
    """Yatay: uzun eksen x, sap +x."""
    m = M("#1c1c1f", .55); n = mark()
    sphere(1, (-.3, 0, 0), m, scale=(.22, .2, .065), seg=28, rings=10); sphere(1, (-.02, 0, 0), m, scale=(.17, .16, .065), seg=24, rings=10)
    box((.6, .1, .11), (.3, 0, 0), m, bevel=.045, seg=3); box((.2, .14, .11), (.55, 0, 0), m, bevel=.045, seg=3); move(n, (0, 0, .065))
    tube([(-.12, -.165, .065), (-.08, -.19, .07), (.02, -.19, .07), (.06, -.165, .065)], .011, M("#4a4a4a", .5))
    for x in (-.32, .1, .5):
        box((.03, .02, .03), (x, -.2 if x < 0 else -.06, .07), CHR(), bevel=.005)


def neck_pillow():
    m = M("#6aa7c8", .95); n = mark()
    tube([(.13 * math.cos(t), .13 * math.sin(t), 0) for t in [PI * (-.35 + 1.7 * i / 20) for i in range(21)]], .055, m, seg=14)
    move(n, (0, 0, .055));
    for s in (-1, 1):
        sphere(.055, (.13 * math.cos(PI * (.5 + s * .85)), .13 * math.sin(PI * (.5 + s * .85)), .055), m, seg=14, rings=8)
    box((.05, .004, .02), (0, .185, .07), M("#f4f2ec", .7), bevel=.001)


def seat_cushion():
    m = mat("cushion_fabric", rough=.9, tex=tex_fabric("#5b4a7a"), scale=.3); box((.4, .4, .06), (0, 0, .03), m, bevel=.025, seg=4)
    for x in (-.1, .1):
        for y in (-.1, .1):
            cyl(.012, .006, (x, y, .058), M("#3e3254", .7), seg=10)
    tube([(-.2, .19, .03), (-.2, .25, .05)], .004, M("#3e3254", .7), seg=4); tube([(.2, .19, .03), (.2, .25, .05)], .004, M("#3e3254", .7), seg=4)


def travel_blanket():
    n_, im = 256, None; y, x = np.mgrid[0:256, 0:256]; im = canvas(256, 256, "#b33a3a"); im[(x // 32) % 2 == 0] = rgb("#8e2a2a"); im[((y // 32) % 2 == 0) & ((x // 32) % 2 == 0)] = rgb("#2b3d5a"); im[(x % 32 < 2) | (y % 32 < 2)] = rgb("#e8d9a8")
    m = mat("plaid", tex=im, rough=.95, scale=.25)
    for i in range(4):
        box((.4 - i * .004, .3, .026), (0, 0, .013 + i * .026), m, bevel=.012, seg=3)
    tube([(-.2, -.15, .02), (-.2, -.15, .09)], .004, M("#e8d9a8", .9), seg=4)
    for k in range(8):
        tube([(-.17 + k * .045, -.155, .005), (-.17 + k * .045, -.175, .0)], .002, M("#e8d9a8", .9), seg=3)


def traffic_cone():
    o = M("#f2611d", .5); w = M("#f4f4f0", .35, coat=.4); box((.34, .34, .03), (0, 0, .015), M("#1f2022", .8), bevel=.01)
    lathe([(0, .03), (.13, .03), (.025, .7), (0, .7)], (0, 0, 0), o, 28)
    for z0, z1 in ((.3, .38), (.46, .52)):
        r0, r1 = .13 - (z0 - .03) * .105 / .67, .13 - (z1 - .03) * .105 / .67
        lathe([(r0 + .002, z0), (r1 + .002, z1)], (0, 0, 0), w, 28)


def ev_charger():
    b = M("#eef0f0", .35, coat=.5); g = M("#2d9c63", .4, emit=0); box((.36, .26, .04), (0, 0, .02), M("#3a3d40", .7), bevel=.01)
    box((.3, .2, 1.3), (0, 0, .69), b, bevel=.04, seg=3); box((.3, .205, .08), (0, 0, 1.27), M("#1f7a4c", .4), bevel=.02)
    box((.2, .01, .14), (0, -.101, 1.05), M("#111317", .15, coat=1), bevel=.004); panel(.18, .12, (0, -.107, 1.05), mat("ev_screen", tex=screen_img("cam"), emit=1.2, rough=.2))
    box((.24, .01, .02), (0, -.103, 1.2), M("#4fe08a", .4, emit=3), bevel=0); text("EV", .06, (0, -.106, .88), g, depth=.002, res=1)
    box((.08, .05, .14), (.08, -.12, .7), BLK(), bevel=.015); tube([(.08, -.13, .63), (.1, -.18, .35), (.14, -.2, .12), (.18, -.1, .25), (.17, -.04, .5)], .014, BLK(), seg=8)
    sphere(.008, (-.1, -.101, 1.2), M("#4fe08a", .4, emit=4), seg=8, rings=4)


def speed_sign():
    p = M("#9aa1a8", .4, .8); cyl(.03, 2.05, (0, .02, 0), p, seg=16); cyl(.07, .03, (0, .02, 0), M("#3a3d40", .7), seg=20)
    cyl(.3, .012, (0, .0, 1.8), M("#d42027", .4), rot=(PI / 2, 0, 0), seg=40, bevel=.003); cyl(.24, .004, (0, -.008, 1.8), M("#f6f6f2", .5), rot=(PI / 2, 0, 0), seg=40, bevel=.001)
    text("50", .26, (0, -.011, 1.79), M("#151515", .6), depth=.003, res=1)
    for z in (1.65, 1.95):
        box((.1, .03, .03), (0, .02, z), p, bevel=.004)


export_items("car", [
    ("phone-holder", "dashboard", "floor", phone_holder), ("dash-cam", "dashboard", "floor", dash_cam), ("gps-navigator", "dashboard", "floor", gps), ("bobblehead", "dashboard", "floor", bobblehead),
    ("air-freshener", "hanging", "ceiling", air_freshener), ("fuzzy-dice", "hanging", "ceiling", fuzzy_dice), ("nazar-charm", "hanging", "ceiling", nazar),
    ("roof-box", "roof", "floor", roof_box), ("bike-rack", "roof", "floor", bike_rack), ("surfboard", "roof", "floor", surfboard), ("kayak", "roof", "floor", kayak),
    ("suitcase", "cargo", "floor", suitcase), ("picnic-cooler", "cargo", "floor", cooler), ("guitar-case", "cargo", "floor", guitar_case_v2),
    ("neck-pillow", "seat", "floor", neck_pillow), ("seat-cushion", "seat", "floor", seat_cushion), ("travel-blanket", "seat", "floor", travel_blanket),
    ("traffic-cone", "roadside", "floor", traffic_cone), ("ev-charger", "roadside", "floor", ev_charger), ("speed-sign", "roadside", "floor", speed_sign)])
