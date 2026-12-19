import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from lib import *

from shared import *
import lib



def monitor():
    n = 360; y, x = np.mgrid[0:n, 0:640]
    s = mix("#151a33", "#3b2a6b", (x + y) / (n + 640))
    for i, (w, c) in enumerate(zip((210, 330, 270, 150, 300, 240, 360, 180), ("#ff7a90", "#7fd6ff", "#ffd479", "#8ef0b0") * 2)):
        s[300 - i * 32:310 - i * 32, 60 + (i % 3) * 30:60 + (i % 3) * 30 + w] = rgb(c)
    s[330:] = rgb("#0e1124"); s[40:310, 480:610] = rgb("#222a52"); s[180:290, 495:595] = rgb("#46c2b3")
    box((.62, .022, .365), (0, -.02, .36), BLACK(), bevel=.008)
    box((.34, .03, .2), (0, 0, .35), BLACK(), bevel=.012)
    panel(.602, .339, (0, -.0318, .364), mat("screen", tex=s, emit=1.2, rough=.2))
    box((.05, .018, .3), (0, .03, .16), ALU(), bevel=.006); box((.05, .04, .04), (0, .018, .34), ALU())
    box((.25, .19, .012), (0, .01, .006), ALU(), bevel=.005)


def _keys(color, accents=(), emit=0., z=.0225, case=None, edge=0.):
    box((.44 + edge, .145 + edge, .018), (0, 0, .009), case or ALU(), bevel=.006)
    rows = [[1] * 15, [1.5] + [1] * 12 + [1.5], [1.8] + [1] * 11 + [2.2], [2.3] + [1] * 10 + [2.7], [1.3, 1.3, 1.3, 6.2, 1.3, 1.2, 1.2, 1.2]]
    key = mat("keycap", color, .6)
    for r, row in enumerate(rows):
        x = -.21
        for i, u in enumerate(row):
            w = u * .028
            if emit:
                m = mat(f"rgb{int((x + .21) / .07)}", accents[int((x + .21) / .07) % len(accents)], .5, emit=emit)
            else:
                m = mat("keycap_accent", accents[0], .55) if accents and (r, i) in ((0, 0), (2, 12), (4, 3)) else key
            box((w - .003, .0225, .011), (x + w / 2, .052 - r * .026, z), m, bevel=.0025, seg=1)
            x += w


def _set(fn, pad="#2b3245", shell="#eceef2"):
    fn()
    for ob in lib._parts:
        ob.data.transform(Matrix.Translation((-.11, 0, 0)))
    mat("mousepad", pad, .95); mat("mouse_shell", shell, .35, coat=.4); _mouse(.23)


def mouse_keyboard():
    _set(lambda: _keys("#e9eaee"))


def mechanical_keyboard():
    """Yüksek tuşlu, iki renkli ahşap kasalı."""
    _set(lambda: _keys("#f1e9d8", ("#d9673f",), z=.026, case=mat("kb_wood", rough=.45, tex=tex_wood("#5a3620", "#94623c", 22, n=256), scale=.4), edge=.014), "#4a3a30", "#f1e9d8")


def rgb_keyboard():
    def f():
        _keys("#17181b", ("#ff4f6d", "#ff9a3c", "#ffe14f", "#4fe08a", "#4fb8ff", "#a06bff"), emit=1.6, case=BLACK(), edge=.016)
        tube([(-.232, -.084, .004), (.232, -.084, .004), (.232, .084, .004), (-.232, .084, .004)], .0035, mat("underglow", "#b06bff", .5, emit=4), closed=True, seg=6)
    _set(f, "#15161c", "#1d1e24"); tube(arc((.23, 0, .004), .034, 0, 345, 20, "xy"), .0025, mat("underglow"), closed=True, seg=6)


def _mouse(x):
    box((.2, .18, .003), (x, 0, .0015), mat("mousepad", "#2b3245", .95), bevel=.001, seg=1)
    R, w = 18, [(.0, .03), (.4, .031), (.75, .025), (.93, .014), (1., .003)]          # yarım elipsoid kabuk
    lathe([(r * .03, z) for r, z in reversed(w)], (0, 0, 0), mat("mouse_shell", "#eceef2", .35, coat=.4), R, smooth=80).data.transform(
        Matrix.Translation((x, 0, 0)) @ Matrix.Diagonal((1, 1.75, 1, 1)))
    cyl(.007, .006, (x - .003, -.026, .0285), mat("wheel", "#ff8a5c", .5), rot=(0, PI / 2, 0), seg=14)


def laptop():
    n = 320; y, x = np.mgrid[0:n, 0:512]; im = mix("#ffb88a", "#6a5acd", y / n)
    im[60:250, 70:330] = rgb("#f6f4f0"); im[226:250, 70:330] = rgb("#e07a4f")
    for i in range(6):
        im[200 - i * 22:207 - i * 22, 90:300 - (i % 3) * 45] = rgb("#9aa0ac")
    disc(im, .8, .36, .07, "#ffe9c9")
    a = ALU(); box((.33, .225, .014), (0, 0, .007), a, bevel=.005)
    box((.29, .1, .001), (0, .035, .0143), BLACK(), bevel=0)
    for r in range(5):
        for c in range(13):
            box((.0195, .0165, .002), (-.132 + c * .022, .073 - r * .0192, .0155), mat("lkey", "#2e3036", .6), bevel=0)
    box((.1, .06, .0008), (0, -.068, .0143), mat("trackpad", "#a5a9b1", .3, .7), bevel=0)
    t = -.32; c, sn = math.cos(t), math.sin(t)
    P = lambda v, d: (0, .108 - sn * v + d * c, .014 + c * v + d * sn)
    box((.33, .007, .222), P(.113, 0), a, rot=(t, 0, 0), bevel=.003)
    panel(.312, .2, P(.115, -.0042), mat("screen", tex=im, emit=1.1, rough=.2), rot=(t, 0, 0))


def basic_chair():
    w, c = mat("beech", rough=.5, tex=tex_wood("#b98a58", "#e6c79a", 51, n=256), scale=.5), mat("seat_pad", rough=.95, tex=tex_fabric("#3f8f8a"), scale=.1)
    box((.43, .42, .03), (0, 0, .44), w, bevel=.012, seg=3); box((.39, .37, .035), (0, 0, .47), c, bevel=.016, seg=3)
    for s in (-1, 1):
        tube([(s * .2, .2, 0), (s * .165, .165, .43)], .016, w); tube([(s * .2, -.22, 0), (s * .165, -.175, .43), (s * .17, -.25, .86)], .016, w)
        tube([(s * .19, .19, .2), (s * .19, -.205, .2)], .009, w)
    for z, y in ((.62, -.208), (.73, -.228), (.83, -.246)):
        box((.34, .018, .07), (0, y, z), w, rot=(.17, 0, 0), bevel=.008)
    spin(PI)


def neon_sign():
    box((.8, .012, .42), (0, -.006, 0), mat("acrylic", "#191525", .15, coat=1), bevel=.005)
    pink, blue = mat("neon_pink", "#ff4fa3", .4, emit=5), mat("neon_blue", "#4fd8ff", .4, emit=5)
    text("HELLO", .21, (0, -.03, .035), pink, depth=.012)
    tube([(-.3, -.03, -.1), (-.1, -.03, -.13), (.1, -.03, -.1), (.3, -.03, -.13)], .006, blue)
    tube([(-.37, -.022, -.18), (.37, -.022, -.18), (.37, -.022, .18), (-.37, -.022, .18)], .005, blue, closed=True)
    for x in (-.35, .35):
        for z in (-.16, .16):
            cyl(.008, .02, (x, -.01, z), ALU(), seg=12, rot=(PI / 2, 0, 0))


def led_strip():
    """Duvarda altıgen LED paneller (arkası y=0)."""
    cols = ["#ff5f8f", "#b06bff", "#5f8bff", "#4fe0d0", "#ffb35f"]
    for i, (x, z) in enumerate(((-.36, 0), (-.18, .104), (0, 0), (.18, .104), (.36, 0))):
        R = (PI / 2, 0, 0)
        cyl(.115, .016, (x, 0, z), mat("led_body", "#f2f2f4", .5), seg=6, rot=R)
        cyl(.104, .006, (x, -.0145, z), mat(f"led{i}", cols[i], .5, emit=2.2), seg=6, rot=R)


def desk_lamp():
    m = mat("lamp_enamel", "#e8a13a", .35, .1, coat=.5); s = ALU()
    cyl(.085, .02, (0, 0, 0), m, seg=32, bevel=.008)
    a, b, c = (0, 0, .02), (-.06, .05, .24), (.07, -.03, .42)
    for p, q in ((a, b), (b, c)):
        tube([(p[0], p[1] - .008, p[2]), (q[0], q[1] - .008, q[2])], .0045, s); tube([(p[0], p[1] + .008, p[2]), (q[0], q[1] + .008, q[2])], .0045, s)
    for p in (b, c):
        sphere(.014, p, m, seg=14, rings=8)
    R = (.3, -.35, 0)
    lathe([(.075, -.1), (.07, -.085), (.035, -.01), (.018, .025), (0, .028)], (.1, -.045, .425), m, 28, R)
    lathe([(.073, -.099), (.067, -.085), (.032, -.012), (0, -.01)], (.1, -.045, .425), mat("lamp_inner", "#fff3d8", .6), 28, R)
    sphere(.026, (.118, -.062, .365), mat("bulb", "#ffe2a8", .4, emit=5), seg=14, rings=8)


def succulent():
    pot(.055, .085, mat("ceramic", "#f0ece4", .35, coat=.4))
    g = mat("succulent", "#6fa287", .55)
    for ring, (k, L, p) in enumerate(((9, .075, .35), (7, .06, .8), (5, .04, 1.2))):
        for i in range(k):
            leaf(L, .032, (0, 0, .076 + ring * .004), g, yaw=2 * PI * i / k + ring * .4, pitch=p, droop=-.5)


def headphones():
    b, p = mat("hp_body", "#2c2f3a", .4), mat("hp_pad", "#4a4350", .85)
    cyl(.05, .01, (0, 0, 0), ALU(), seg=28); tube([(0, .03, .008), (0, .03, .24), (0, 0, .262)], .006, ALU())
    tube(arc((0, 0, .17), .088, -8, 188, 20), .009, b, seg=8)
    tube(arc((0, 0, .172), .08, 40, 140, 10), .009, p, seg=8)
    for s in (-1, 1):
        cyl(.04, .022, (s * .08, 0, .155), b, seg=24, rot=(0, s * PI / 2, 0), bevel=.006)
        cyl(.038, .02, (s * .08, 0, .155), p, seg=24, rot=(0, -s * PI / 2, 0), bevel=.008)
        cyl(.02, .003, (s * .102, 0, .155), mat("hp_accent", "#ff8a5c", .4), seg=20, rot=(0, s * PI / 2, 0), bevel=.001)


def poster():
    im = canvas(640, 448, "#f4d9a8")
    disc(im, .5, .82, .27, "#ef6a4c"); H, W = im.shape[:2]; x = np.arange(W)
    for base, amp, f, c in ((300, 70, .011, "#8a5a7d"), (215, 55, .017, "#57406e"), (125, 40, .023, "#2c2a4d")):
        top = base + amp * np.sin(x * f + base) + amp * .4 * np.sin(x * f * 2.7)
        im[np.arange(H)[:, None] < top[None]] = rgb(c)
    framed(.5, .7, im, mat("frame_black", "#1d1d20", .4))
    text("DREAM BIG", .058, (0, -.015, -.27), mat("print", "#f7e6c4", .7), depth=.001)


def wall_clock():
    clock(.16, mat("clock_rim", "#e07a4f", .4, coat=.4))


def gaming_chair():
    f, a = mat("gc_fabric", rough=.85, tex=tex_fabric("#23262f"), scale=.1), mat("gc_accent", "#ff6b4a", .55); b = BLACK()
    for i in range(5):
        t = 2 * PI * i / 5 + PI / 2; c, s = math.cos(t), math.sin(t)
        box((.29, .045, .03), (c * .155, s * .155, .085), b, rot=(0, .08, t), bevel=.01)
        cyl(.028, .04, (c * .29 - s * .02, s * .29 + c * .02, .028), b, seg=14, rot=(PI / 2, 0, t))
    cyl(.03, .3, (0, 0, .08), ALU(), seg=18); box((.24, .24, .03), (0, 0, .385), b)
    box((.46, .46, .09), (0, .01, .445), f, bevel=.035, seg=3)
    for s in (-1, 1):
        box((.08, .42, .1), (s * .225, .01, .47), a, rot=(0, -s * .3, 0), bevel=.03, seg=3)
        box((.075, .08, .5), (s * .2, -.255, .84), a, rot=(.14, 0, 0), bevel=.03, seg=3)
        box((.03, .05, .2), (s * .3, -.02, .52), b); box((.075, .26, .03), (s * .3, .01, .63), b, bevel=.012)
    box((.36, .07, .74), (0, -.265, .87), f, rot=(.14, 0, 0), bevel=.03, seg=3)
    box((.24, .06, .13), (0, -.25, 1.13), a, rot=(.14, 0, 0), bevel=.028, seg=3)
    box((.28, .06, .15), (0, -.2, .64), a, rot=(.14, 0, 0), bevel=.028, seg=3)
    spin(PI)


def bookshelf():
    w = mat("shelf_oak", rough=.5, tex=tex_wood("#a87848", "#dcb483", 21, n=256), scale=.9)
    for s in (-1, 1):
        box((.025, .3, 1.5), (s * .35, 0, .75), w)
    box((.69, .012, 1.46), (0, .143, .75), w, bevel=0)
    for z in (.06, .42, .78, 1.14, 1.487):
        box((.69, .29, .025), (0, 0, z), w)
    pal = ["#c6553e", "#2f5d73", "#e3b04b", "#4f7a5b", "#7a4b6d", "#e8e0d0"]
    for z, (a, b) in zip((.4325, .7925, 1.1525), ((-.32, .12), (-.1, .32), (-.32, .0))):
        x, i = a, int(z * 10)
        while x < b - .04:
            t, h = random.uniform(.025, .045), random.uniform(.2, .28)
            box((t - .001, .19, h), (x + t / 2, -.02, z + h / 2), mat(f"cover{i % 6}", pal[i % 6], .6), bevel=.003, seg=1); x += t; i += 1
    sphere(.07, (.2, -.02, .502), mat("vase", "#e9ddc9", .35, coat=.4), seg=18, rings=12)
    box((.28, .22, .17), (-.14, -.02, .16), mat("basket", rough=1, tex=tex_fabric("#b08a5a"), scale=.15), bevel=.02)
    cyl(.05, .12, (.2, -.02, 1.153), mat("candle", "#d98d6c", .6), seg=20)


def round_rug():
    n = 512; y, x = np.mgrid[0:n, 0:n]; r = np.hypot(x - n / 2, y - n / 2) / (n / 2)
    im = canvas(n, n, "#e9dfce")
    for a, b, c in ((.86, .93, "#d97b53"), (.66, .72, "#5f8f8a"), (.4, .6, "#e3b98c"), (0, .2, "#d97b53")):
        im[(r >= a) & (r < b)] = rgb(c)
    im *= (.88 + .2 * noise(n, .5, 9))[..., None]
    dish([(0, 0), (.79, 0), (.8, .006), (.79, .012), (0, .013)], mat("rug", tex=np.clip(im, 0, 1), rough=1), .8, seg=64)


def coffee_mug():
    c, clay_ = mat("mug", "#d9673f", .22, coat=.8), mat("mug_clay", "#c9a77e", .85)          # sırlı gövde, sırsız taban, kıvrık kulp
    lathe([(0, .002), (.029, .002), (.030, 0), (.034, 0), (.037, .004), (.0395, .014), (.0400, .022)], (0, 0, 0), clay_, 48)
    lathe([(.0400, .0215), (.0412, .0235), (.0415, .030), (.0408, .060), (.0400, .088), (.0396, .0935), (.0385, .0955), (.0370, .0945), (.0360, .090), (.0355, .030), (.030, .012), (0, .010)], (0, 0, 0), c, 48, smooth=70)
    for z in (.034, .0375):
        tube([(.0418 * math.cos(2 * PI * i / 40), .0418 * math.sin(2 * PI * i / 40), z) for i in range(40)], .0007, mat("mug_line", "#f4ead8", .4), seg=5, closed=True)
    cyl(.0348, .004, (0, 0, .076), mat("coffee", "#3b2012", .2), seg=28, bevel=0)
    tube([(.037 + .031 * math.sin(PI * i / 20) ** .8, 0, .056 + .025 * math.cos(PI * i / 20)) for i in range(21)], .0052, c, seg=12)


def desk_calendar():
    """Duvara asılan aylık takvim."""
    H, W = 560, 400; im = canvas(H, W, "#fbf8f0"); y = np.arange(H)[:, None]; x = np.arange(W)
    im[330:] = mix("#f7c59f", "#5f8fb5", np.repeat((np.arange(330, H)[:, None] - 330) / 230., W, 1)); disc(im, .7, 1.15, .07, "#fff0c9")
    for b, a, f, c in ((390, 34, .02, "#4f7f86"), (360, 22, .035, "#2d5560")):
        im[(y >= 330) & (y < b + a * np.sin(x * f)[None])] = rgb(c)
    im[285:330] = rgb("#c9503a"); text_c = rgb("#59606b")
    for r in range(5):
        for c in range(7):
            x0, y0 = 26 + c * 51, 226 - r * 50
            im[y0:y0 + 34, x0:x0 + 40] = rgb("#f2dcd2" if c > 4 else "#ebe9e2")
            if (r, c) == (2, 3):
                im[y0:y0 + 34, x0:x0 + 40] = rgb("#f0b93a")
    panel(.3, .42, (0, -.005, 0), mat("calendar", tex=im, rough=.8)); box((.3, .004, .42), (0, -.002, 0), mat("paper", "#eeeae0", .9), bevel=0)
    d = mat("ink", "#59606b", .8); n = 1
    for r in range(5):
        for c in range(7):
            if n <= 31:
                text(str(n), .016, (-.15 + (46 + c * 51) * .3 / 400, -.0055, -.21 + (243 - r * 50) * .42 / 560), d, depth=.0006, res=1); n += 1
    text("MAY", .028, (0, -.0055, .021), mat("white", "#fff8ea", .8), depth=.0006, res=1)
    for i in range(12):
        tube(arc((-.13 + i * .0236, -.004, .21), .007, 0, 330, 6, "yz"), .0011, ALU(), seg=4, closed=True)


def photo_frame():
    im = canvas(300, 400, "#8fc3de"); im[:110] = rgb("#6f9f5c"); disc(im, .82, .62, .07, "#ffe7a3")
    for cx, h, s, c in ((.38, .36, "#f0c8a0", "#d9573f"), (.6, .32, "#c98f68", "#3f6fb0")):
        H, W = im.shape[:2]; y, x = np.mgrid[0:H, 0:W]; im[((x / W - cx) / .1) ** 2 + ((y / W - .05) / .2) ** 2 < 1] = rgb(c); disc(im, cx, h - .04, .066, "#3a2618"); disc(im, cx, h - .06, .058, s)
    n = mark(); framed(.19, .14, im, mat("frame_oak", rough=.4, tex=tex_wood("#8a5a32", "#c08e5a", 71, n=256), scale=.3), t=.016)
    t = .22
    for ob in lib._parts[n:]:
        ob.data.transform(Matrix.Translation((0, -.02, .079 * math.cos(t) + .0055)) @ Matrix.Rotation(-t, 4, "X"))
    box((.04, .006, .13), (0, .045, .0645), mat("backing"), rot=(t * 1.4, 0, 0), bevel=.001, seg=1)


def monitor_24():
    n = 320; y, x = np.mgrid[0:n, 0:568]; s = mix("#1f6f8b", "#f2b27a", (x * .4 + y) / (n + 568 * .4)); s[:26] = rgb("#18323d"); s[70:260, 60:350] = rgb("#f4f2ec"); s[236:260, 60:350] = rgb("#2f8f9d")
    for i in range(7):
        s[214 - i * 20:221 - i * 20, 80:320 - (i % 3) * 50] = rgb("#a3aab2")
    b = mat("mon_grey", "#3a3d44", .5); box((.545, .03, .325), (0, -.01, .31), b, bevel=.006); panel(.525, .295, (0, -.0258, .315), mat("screen", tex=s, emit=1.1, rough=.25))
    box((.045, .025, .2), (0, .015, .13), b); cyl(.1, .012, (0, .01, 0), b, seg=32, bevel=.004)


def ultrawide():
    n = 300; W = 800; y, x = np.mgrid[0:n, 0:W]; s = mix("#2a0f4a", "#ff5f7a", np.clip(y / n * 1.1 - .1, 0, 1)); r = np.hypot(x - 400, y - 140); s[(r < 78) & (y > 110) & ((y // 7 % 3 > 0) | (y > 160))] = rgb("#ffd45f")
    s[:110] = rgb("#160a2c"); s[:110][((np.abs((x[:110] - 400) / (130 - y[:110])) * 6) % 1 < .06) | (y[:110] % 22 < 2)] = rgb("#4fe8ff")
    R, hw, h, z = 1.5, .45, .36, .37; k = 24; from lib import _finish
    F = lambda i, d: (math.sin(hw / R * (2 * i / k - 1)) * (R - d), -.02 - (R - R * math.cos(hw / R * (2 * i / k - 1))) + d)      # kenarlar öne kıvrık
    bm = bmesh.new(); L = bm.loops.layers.uv.verify(); g = [[bm.verts.new((*F(i, 0), zz)) for i in range(k + 1)] for zz in (z - h / 2 + .012, z + h / 2 - .008)]
    for i in range(k):
        f = bm.faces.new((g[0][i], g[0][i + 1], g[1][i + 1], g[1][i]))
        for l, uv in zip(f.loops, ((i / k, 0), ((i + 1) / k, 0), ((i + 1) / k, 1), (i / k, 1))):
            l[L].uv = uv
    _finish(bm, mat("screen", tex=s, emit=1.4, rough=.15), (0, -.002, 0), (0, 0, 0), uv=None, smooth=80)
    bm = bmesh.new(); V = [[bm.verts.new((*F(i, d), zz)) for i in range(k + 1)] for d, zz in ((0, z - h / 2), (0, z + h / 2), (.03, z + h / 2), (.03, z - h / 2))]
    for a in range(4):
        for i in range(k):
            bm.faces.new((V[a][i], V[a][i + 1], V[(a + 1) % 4][i + 1], V[(a + 1) % 4][i]))
    for i in (0, k):
        bm.faces.new([V[a][i] for a in range(4)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); _finish(bm, BLACK(), (0, 0, 0), (0, 0, 0))
    tube([(-.16, .016, z), (.16, .016, z)], .006, mat("underglow", "#b06bff", .5, emit=4)); box((.05, .03, .3), (0, .04, .2), ALU(), bevel=.008); box((.05, .05, .05), (0, .025, z), ALU())
    for sx in (-1, 1):
        box((.3, .035, .014), (sx * .13, -.02, .007), ALU(), rot=(0, 0, sx * .45), bevel=.005)


def office_chair():
    f, b = mat("oc_fabric", rough=.95, tex=tex_fabric("#4a6a8a"), scale=.1), mat("oc_grey", "#3a3d44", .5)
    for i in range(5):
        t = 2 * PI * i / 5 + PI / 2; c, s = math.cos(t), math.sin(t)
        box((.27, .04, .028), (c * .145, s * .145, .08), b, rot=(0, .08, t), bevel=.01); cyl(.026, .036, (c * .27 - s * .018, s * .27 + c * .018, .026), b, seg=14, rot=(PI / 2, 0, t))
    cyl(.025, .31, (0, 0, .08), ALU(), seg=16); box((.2, .2, .025), (0, 0, .4), b)
    box((.47, .45, .075), (0, 0, .45), f, bevel=.033, seg=4); box((.42, .055, .46), (0, .22, .82), f, rot=(-.1, 0, 0), bevel=.026, seg=4); box((.06, .03, .3), (0, .235, .56), b, rot=(-.06, 0, 0))
    for s in (-1, 1):
        box((.025, .04, .2), (s * .265, .03, .53), b); box((.055, .24, .025), (s * .265, 0, .64), b, bevel=.01); box((.1, .03, .02), (s * .22, .03, .43), b)


def ceiling_lamp():
    """Kâğıt küre sarkıt."""
    cyl(.05, .02, (0, 0, -.02), mat("white", "#f2efe8", .5), seg=24); tube([(0, 0, -.015), (0, 0, -.36)], .003, BLACK(), seg=6)
    lathe([(.02, -.36)] + [(.2 * math.sin(PI * i / 24) * (1 + .018 * (i % 2)), -.55 + .19 * math.cos(PI * i / 24)) for i in range(2, 23)] + [(.02, -.74)], (0, 0, 0), mat("paper_lamp", "#ffedcc", .9, emit=1.1), 28, smooth=10)


def monstera():
    pot(.17, .3, mat("terracotta", "#b8674a", .8))
    g, st = mat("leaf_green", "#2f6b40", .5), mat("stem", "#5d7a3c", .7)
    for i in range(13):
        a = i * 2.4; h = .55 + .6 * (i / 13); R = .1 + .2 * random.random()
        p = (R * math.cos(a), R * math.sin(a), h)
        tube([(.02 * math.cos(a), .02 * math.sin(a), .25), (p[0] * .5, p[1] * .5, h * .7), p], .006, st, seg=6)
        leaf(.34, .25, p, g, yaw=a, pitch=.5, droop=1.5, seg=6)


export_items("room", [
    ("basic-chair", "seat", "floor", basic_chair), ("laptop", "screen", "floor", laptop), ("mouse-keyboard", "input", "floor", mouse_keyboard),
    ("succulent", "plant", "floor", succulent), ("desk-lamp", "lighting", "floor", desk_lamp), ("headphones", "gadget", "floor", headphones),
    ("wall-clock", "wall-decor", "wall", wall_clock), ("monitor-27", "screen", "floor", monitor), ("gaming-chair", "seat", "floor", gaming_chair),
    ("bookshelf", "furniture", "floor", bookshelf), ("led-strip", "wall-light", "wall", led_strip), ("neon-sign", "wall-decor", "wall", neon_sign),
    ("coffee-mug", "decor", "floor", coffee_mug), ("desk-calendar", "wall-decor", "wall", desk_calendar), ("photo-frame", "decor", "floor", photo_frame),
    ("round-rug", "rug", "floor", round_rug), ("monitor-24", "screen", "floor", monitor_24), ("office-chair", "seat", "floor", office_chair),
    ("mechanical-keyboard", "input", "floor", mechanical_keyboard), ("rgb-gaming-keyboard", "input", "floor", rgb_keyboard),
    ("persian-rug", "rug", "floor", lambda: persian(2.1, 1.4)), ("ultrawide-curved-monitor", "screen", "floor", ultrawide),
    # içerikte henüz olmayan hazır ekler
    ("poster", "wall-decor", "wall", poster), ("monstera", "big-plant", "floor", monstera), ("paper-lantern", "ceiling-light", "ceiling", ceiling_lamp)])
