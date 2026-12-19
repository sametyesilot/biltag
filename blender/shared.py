"""Birden çok alanda kullanılan eşya parçaları."""
from lib import *
import lib

GOLD = lambda: mat("gold", "#e2ad45", .22, 1)
BRASS = lambda: mat("brass", "#c79a4b", .28, 1)
BLACK = lambda: mat("black_plastic", "#17181b", .45)
ALU = lambda: mat("aluminium", "#b9bdc4", .32, .9)
GLASS = lambda: mat("glass", "#cfe6ea", .04, alpha=.16)
OAK = lambda: mat("oak", rough=.5, tex=tex_wood("#a87848", "#dcb483", 21, n=256), scale=.6)
DARK = lambda: mat("dark_wood", rough=.42, tex=tex_wood("#4a2b18", "#8a5a36", 31, n=256), scale=.6)


def M(c, rough=.5, metal=0., **k):
    """Renge göre adlandırılmış hızlı materyal."""
    return mat(f"{c}_{rough}_{metal}_{sorted(k.items())}", c, rough, metal, **k)


def move(since, loc=(0, 0, 0), yaw=0., tilt=0., scale=1.):
    T = Matrix.Translation(loc) @ Matrix.Rotation(yaw, 4, "Z") @ Matrix.Rotation(tilt, 4, "X") @ Matrix.Scale(scale, 4)
    for ob in lib._parts[since:]:
        ob.data.transform(T)


def plant_leaves(n, z0, length, width, m, spread=.03, pitch=(.5, 1.3), droop=1.1):
    for i in range(n):
        a = i * 2.4
        leaf(length * random.uniform(.75, 1.1), width, (spread * math.cos(a), spread * math.sin(a), z0 + random.uniform(0, .02)),
             m, yaw=a, pitch=random.uniform(*pitch), droop=droop * random.uniform(.7, 1.2))


def pot(r, h, m, z=0.):
    lathe([(0, z), (r * .72, z), (r * .78, z + .01), (r, z + h), (r * .9, z + h), (r * .86, z + h * .86), (0, z + h * .86)], (0, 0, 0), m, 28)
    cyl(r * .86, .01, (0, 0, z + h * .85), mat("soil", "#33241a", 1))


def clock(r, rim, face="#f4f0e6"):
    """Duvar saati; arkası y=0."""
    R = (PI / 2, 0, 0); dark = mat("clock_ink", "#1c1c20", .5)
    cyl(r, .035, (0, 0, 0), rim, seg=40, rot=R, bevel=.008)
    cyl(r * .88, .003, (0, -.0345, 0), mat("clock_face", face, .6), seg=40, rot=R, bevel=0)
    for i in range(12):
        a = i * PI / 6; L = .028 if i % 3 == 0 else .014
        box((.006, .003, L), (math.sin(a) * r * .77, -.039, math.cos(a) * r * .77), dark, rot=(0, a, 0), bevel=0)
    for a, L, w, k in ((math.radians(305), r * .45, .011, .0405), (math.radians(60), r * .66, .007, .0425)):
        box((w, .002, L), (math.sin(a) * L / 2, -k, math.cos(a) * L / 2), dark, rot=(0, a, 0), bevel=0)
    cyl(.009, .012, (0, -.036, 0), rim, seg=12, rot=R)


def books(width, palette, hmin, hmax, depth=.2, gold=False, lean=True):
    """Raf dolusu kitap; taban ortası orijin, sırtlar -Y."""
    page = mat("pages", "#e9dfc6", .9); foil = mat("gilding", "#cfa550", .3, 1)
    x, i = -width / 2, 0
    while True:
        t = random.uniform(.024, .05); h = random.uniform(hmin, hmax); d = depth * random.uniform(.82, 1)
        if x + t > width / 2 - (.07 if lean else 0):
            break
        c = mat(f"cover{i % len(palette)}", palette[i % len(palette)], .55)
        y = -depth / 2 + d / 2
        box((t - .001, d, h), (x + t / 2, y, h / 2), c, bevel=.003, seg=1)
        box((t - .008, d - .004, .002), (x + t / 2, y + .003, h), page, bevel=0)
        if gold or i % 3 == 0:
            for z in (.14, .2, .8):
                box((t * .98, .002, .006), (x + t / 2, y - d / 2 - .0005, h * z), foil, bevel=0)
        x += t; i += 1
    if lean:
        h, a = hmin, .2
        box((.03, depth * .85, h), (x + .03 + math.sin(a) * h / 2 - .012, 0, math.cos(a) * h / 2 + .004), mat("cover0"), rot=(0, -a, 0), bevel=.003, seg=1)


def rug(w, d, img, name="rug"):
    box((w, d, .012), (0, 0, .006), mat("rug_edge", "#3b2a26", 1), bevel=.005)
    panel(w - .03, d - .03, (0, 0, .0128), mat(name, tex=img, rough=1), rot=FLAT)


def framed(w, h, img, frame, name="art", t=.03):
    """Çerçeveli resim; arkası y=0."""
    box((w, .012, h), (0, -.006, 0), mat("backing", "#d8cfbd", .9), bevel=0)
    panel(w - .02, h - .02, (0, -.0135, 0), mat(name, tex=img, rough=.5))
    for s in (-1, 1):
        box((w + t, .026, t), (0, -.013, s * h / 2), frame); box((t, .026, h + t), (s * w / 2, -.013, 0), frame)


def canvas(h, w, bg):
    return np.ones((h, w, 3)) * rgb(bg)


def disc(img, cx, cy, r, color):
    """cx, cy, r genişliğe oranla; cy alttan."""
    H, W = img.shape[:2]; y, x = np.mgrid[0:H, 0:W]
    img[(x - cx * W) ** 2 + (y - cy * W) ** 2 < (r * W) ** 2] = rgb(color)


# Kabaca gerçek kıta dış hatları (boylam, enlem)
LAND = [
    [(-168, 66), (-156, 71), (-125, 70), (-95, 72), (-82, 68), (-94, 59), (-80, 52), (-78, 62), (-65, 59), (-56, 52), (-66, 45), (-71, 41),
     (-76, 35), (-81, 30), (-80, 25), (-84, 30), (-97, 27), (-97, 20), (-87, 21), (-84, 11), (-78, 8), (-95, 15), (-106, 22), (-114, 31),
     (-123, 39), (-124, 48), (-135, 58), (-152, 59), (-165, 55)],
    [(-73, 78), (-30, 83), (-18, 76), (-24, 69), (-43, 60), (-53, 67)],
    [(-78, 8), (-62, 11), (-50, 1), (-35, -6), (-39, -17), (-48, -27), (-58, -38), (-66, -46), (-69, -55), (-75, -48), (-71, -18), (-81, -5)],
    [(-17, 15), (-6, 36), (10, 37), (20, 31), (33, 31), (43, 12), (51, 11), (40, -4), (40, -16), (33, -27), (26, -34), (18, -34), (12, -17),
     (9, 3), (-8, 4)],
    [(-9, 37), (-9, 43), (-1, 44), (-4, 48), (8, 54), (12, 55), (21, 55), (29, 60), (22, 60), (25, 65), (16, 57), (11, 59), (5, 60), (14, 68),
     (28, 71), (44, 67), (68, 69), (80, 73), (104, 77), (140, 73), (180, 69), (178, 63), (162, 59), (156, 51), (155, 59), (140, 54),
     (130, 43), (128, 35), (121, 39), (122, 31), (110, 21), (107, 11), (104, 1), (98, 9), (94, 17), (88, 22), (80, 14), (77, 8), (72, 20), (66, 25),
     (57, 26), (50, 30), (59, 22), (44, 13), (35, 29), (36, 36), (27, 37), (23, 37), (19, 42), (13, 45), (18, 40), (16, 38), (9, 44), (3, 42), (-2, 37)],
    [(114, -22), (122, -17), (131, -12), (137, -16), (142, -11), (146, -19), (153, -27), (150, -37), (140, -38), (131, -32), (116, -35)],
    [(-5, 50), (1, 51), (-2, 57), (-5, 58), (-4, 54)], [(-10, 52), (-6, 52), (-6, 55), (-10, 54)], [(-24, 64), (-14, 64), (-16, 66), (-23, 66)],
    [(131, 31), (140, 35), (145, 43), (141, 45), (139, 38), (131, 34)], [(44, -25), (50, -15), (47, -25)], [(109, 1), (117, 7), (116, -4)],
    [(95, 5), (106, -5), (102, -4)], [(131, -1), (141, -3), (150, -10), (138, -8)], [(167, -46), (174, -41), (178, -38), (173, -35), (174, -39)],
    [(106, -7), (114, -8), (106, -6)], [(120, 18), (126, 7), (122, 10)], [(-85, 22), (-75, 20), (-78, 22)]]


def earth(h, sea, land, coast, antarctica=True):
    """Eşdikdörtgen dünya dokusu (h, 2h)."""
    w = 2 * h; lat, lon = np.mgrid[0:h, 0:w]; lat = lat / h * 180 - 90; lon = lon / w * 360 - 180
    jit = noise(w, 1.2, 5); lon = lon + (jit[:h] - .5) * 7; lat2 = lat + (jit[h:] - .5) * 7
    m = np.zeros((h, w), bool)
    for poly in LAND:
        inside = np.zeros((h, w), bool)
        for (x0, y0), (x1, y1) in zip(poly, poly[1:] + poly[:1]):
            if y0 != y1:
                inside ^= ((y0 > lat2) != (y1 > lat2)) & (lon < (x1 - x0) * (lat2 - y0) / (y1 - y0) + x0)
        m |= inside
    if antarctica:
        m |= lat2 < -71
    n1 = noise(w, 1.4, 8)[:h]
    img = np.where(m[..., None], mix(*land, n1), mix(*sea, n1))
    edge = (m != np.roll(m, 1, 0)) | (m != np.roll(m, 1, 1)); img[edge] = rgb(coast)
    img[::h // 6] *= .88; img[:, ::w // 12] *= .88
    return np.clip(img, 0, 1)


def dish(profile, m, R, loc=(0, 0, 0), seg=40, smooth=60):
    """Üstten düz UV'li döner gövde (desenli tabak vb.); R: dokunun yarıçapı."""
    ob = lathe(profile, loc, m, seg, smooth=smooth); L = ob.data.uv_layers.active.data
    for l in ob.data.loops:
        c = ob.data.vertices[l.vertex_index].co; L[l.index].uv = ((c.x - loc[0]) / R / 2 + .5, (c.y - loc[1]) / R / 2 + .5)
    return ob


def plate(tex=None, r=.12):
    m = mat("plate_art", tex=tex, rough=.2, coat=.6) if tex is not None else mat("porcelain", "#f4f1ea", .25, coat=.5)
    dish([(0, 0), (r * .6, 0), (r, .016), (r, .019), (r * .64, .005), (0, .005)], m, r)


def persian(w, d, field="#7c2327", band="#27365a", gold="#d9b36a"):
    H, W = 384, 576; y, x = np.mgrid[0:H, 0:W]; e = np.minimum(np.minimum(x, W - 1 - x), np.minimum(y, H - 1 - y)); im = canvas(H, W, field)
    for a, b, c in ((0, 10, "#1f2a44"), (10, 14, gold), (14, 50, band), (50, 55, gold)):
        im[(e >= a) & (e < b)] = rgb(c)
    k = np.sin(x * .26) * np.sin(y * .26); im[(k > .62) & (e > 18) & (e < 46)] = rgb("#e0c58d"); im[(k > .86) & (e >= 60)] = rgb("#c98a4b")
    q = np.abs(x - W / 2) / 170 + np.abs(y - H / 2) / 110
    for k, c in ((1, gold), (.95, band), (.62, gold), (.57, field), (.25, "#e0c58d")):
        im[q < k] = rgb(c)
    rug(w, d, np.clip(im * (.85 + .25 * noise(576, .5, 4)[:H, :W, None]), 0, 1)); n = int(d / .04)
    for s in (-1, 1):
        for i in range(n):
            box((.05, .006, .004), (s * (w / 2 + .022), -d / 2 + .02 + i * .04, .003), mat("fringe", "#e5d6b4", 1), bevel=0)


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


def pendant(color, L=.72, r=.19, inner="#fff1d6"):
    iron = M("#1f1f22", .5, .7); k = r / .19
    cyl(.06, .025, (0, 0, -.025), iron, seg=24); tube([(0, 0, -.02), (0, 0, -L)], .004, iron, seg=6)
    P = lambda q: [(a * k, -L + (b + .72) * k) for a, b in q]
    lathe(P([(.19, -.93), (.185, -.91), (.1, -.79), (.04, -.75), (.025, -.7), (0, -.7)]), (0, 0, 0), M(color, .3, coat=.7), 32)
    lathe(P([(.188, -.929), (.18, -.91), (.096, -.793), (0, -.76)]), (0, 0, 0), M(inner, .5), 32); sphere(.04 * k, (0, 0, -L - .13 * k), mat("bulb", "#ffd890", .4, emit=6), seg=14, rings=8)


def cup(body, r=.039, h=.07, drink="#4a2a16", saucer=True, trim=None, foam=False):
    """Kulplu fincan."""
    if saucer:
        dish([(0, 0), (r * 1.1, 0), (r * 1.9, .01), (r * 1.9, .013), (r * 1.1, .005), (0, .005)], body, r * 2, seg=32)
    z = .005 if saucer else 0
    lathe([(0, 0), (r * .6, 0), (r * .9, h * .35), (r, h), (r * .95, h), (r * .85, h * .4), (0, h * .4)], (0, 0, z), body, 28); cyl(r * .93, .002, (0, 0, z + h * .84), M(drink, .25), seg=28, bevel=0)
    tube([(r * .95, 0, z + h * .85), (r * 1.6, 0, z + h * .8), (r * 1.65, 0, z + h * .5), (r * .9, 0, z + h * .35)], .004, body)
    if foam:
        for i in range(3):
            leaf(r * 1.0, r * 1.1 * (1 - i * .25), (-r * .5 + i * r * .28, 0, z + h * .84 + .003 + i * .0006), M("#f3e3c8", .7), pitch=0, droop=0, seg=3)
    if trim:
        tube(arc((0, 0, z + h), r * .97, 0, 345, 28, "xy"), .0018, trim, seg=5, closed=True)
        if saucer:
            tube(arc((0, 0, .0115), r * 1.9, 0, 345, 32, "xy"), .0018, trim, seg=5, closed=True)


def bottle(body, profile, cap=None, cap_h=.02, cap_r=.012, seg=24):
    lathe(profile, (0, 0, 0), body, seg)
    if cap:
        cyl(cap_r, cap_h, (0, 0, profile[-1][1]), cap, seg=18)


def chair(w, seat, back="slat", h=.45, tall=.88, W=.42):
    """Dört ayaklı sandalye, önü -Y."""
    box((W, W - .01, .035), (0, 0, h - .018), seat, bevel=.014, seg=3)
    for s in (-1, 1):
        box((.035, .035, h - .03), (s * (W / 2 - .025), -W / 2 + .03, (h - .03) / 2), w); box((.035, .035, tall), (s * (W / 2 - .025), W / 2 - .02, tall / 2), w); box((.02, W - .06, .02), (s * (W / 2 - .025), 0, .2), w)
    for z in ((tall - .05, tall - .16, tall - .27) if back == "slat" else (tall - .1,)):
        box((W - .06, .02, .07 if back == "slat" else .2), (0, W / 2 - .02, z), w if back == "slat" else seat, bevel=.008)


def sofa(f, w, W=1.25, cushions=2, cush=None):
    for x in (-W / 2 + .08, W / 2 - .08):
        for y in (-.28, .28):
            cyl(.02, .13, (x, y, 0), w, r2=.026, seg=12)
    box((W, .7, .16), (0, 0, .2), f, bevel=.04, seg=4); box((W, .18, .62), (0, .28, .52), f, bevel=.065, seg=4); iw = (W - .28) / cushions
    for i in range(cushions):
        x = -W / 2 + .14 + iw * (i + .5); box((iw - .008, .54, .15), (x, -.07, .35), f, bevel=.05, seg=4); box((iw - .02, .13, .36), (x, .17, .59), f, rot=(-.14, 0, 0), bevel=.055, seg=4)
    for s in (-1, 1):
        box((.15, .68, .42), (s * (W / 2 - .075), 0, .38), f, bevel=.06, seg=4)
    if cush:
        box((.34, .12, .3), (-W / 2 + .34, .06, .57), cush, rot=(-.3, 0, .15), bevel=.055, seg=4)


def text_tex(w, h, bg, rows, color, n=256, seed=3):
    """Uzaktan yazı gibi görünen satırlar: rows = [(y0, yükseklik, x0, x1)] oransal."""
    im = canvas(int(n * h / w), n, bg); H = im.shape[0]
    for y0, hh, x0, x1 in rows:
        im[int(y0 * H):int((y0 + hh) * H), int(x0 * n):int(x1 * n)] = rgb(color)
    return im


def half_disc(r, loc, m, n=16):
    """Ocak/fırın ağzı: önü -Y, düz kenarı altta."""
    bm = bmesh.new(); bm.faces.new([bm.verts.new((-r * math.cos(PI * i / n), 0, r * math.sin(PI * i / n))) for i in range(n + 1)][::-1]); return lib._finish(bm, m, loc, (0, 0, 0))
