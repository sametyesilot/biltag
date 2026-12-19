import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from lib import *

from shared import *

WOOD = lambda: mat("walnut", rough=.42, tex=tex_wood("#4a2b18", "#8a5a36", 31, n=256), scale=.6)
GOLD = lambda: mat("gold", "#e2ad45", .22, 1)


def cloth():
    im = tex_grid("#f5efe3", "#c93a2e", None, 12, n=504)
    y, x = np.mgrid[0:504, 0:504] // 42
    im[(x + y) % 2 == 1] = im[(x + y) % 2 == 1]
    half = ((x % 2) != (y % 2)) & (y % 2 == 0); im[half] = im[half] * .55 + rgb("#f5efe3") * .45
    m = mat("gingham", tex=np.clip(im, 0, 1), rough=.95, scale=.8)
    n, half_w, bm = 32, .48, bmesh.new(); S = .64; g = {}  # .04 m adım, kat çizgisi ızgarada
    L = bm.loops.layers.uv.verify(); uv = {}
    for i in range(n + 1):
        for j in range(n + 1):
            u, v = (i / n * 2 - 1) * S, (j / n * 2 - 1) * S
            ox, oy = max(0, abs(u) - half_w), max(0, abs(v) - half_w)
            wave = .012 * math.sin(v * 34) * min(1, ox * 10), .012 * math.sin(u * 34) * min(1, oy * 10)
            flare = .006 + .1 * max(ox, oy)
            x = math.copysign(min(abs(u), half_w + (flare + wave[0] if ox else 0)), u)
            y = math.copysign(min(abs(v), half_w + (flare + wave[1] if oy else 0)), v)
            g[i, j] = bm.verts.new((x, y, .004 - max(ox, oy))); uv[g[i, j]] = (u / .8, v / .8)
    for i in range(n):
        for j in range(n):
            f = bm.faces.new((g[i, j], g[i + 1, j], g[i + 1, j + 1], g[i, j + 1]))
            for l in f.loops:
                l[L].uv = uv[l.vert]
    from lib import _finish
    _finish(bm, m, (0, 0, 0), (0, 0, 0), uv=None, smooth=60)


def pizza(kind):
    n = 512; y, x = np.mgrid[0:n, 0:n]; r = np.hypot(x - n / 2, y - n / 2) / (n / 2)
    nz, n2 = noise(n, 1.5, 12), noise(n, 1.1, 14)
    im = mix("#c8371d", "#f6cf72", np.clip((nz - .38) * 5, 0, 1)); im = im * (.86 + .28 * n2[..., None])
    crust = mix("#b9702f", "#edbd74", n2); t = np.clip((r - .84) * 20, 0, 1)[..., None]; im = im * (1 - t) + crust * t
    lathe([(0, 0), (.17, 0), (.185, .004), (.19, .008), (.175, .006), (0, .005)], (0, 0, 0), mat("plate", "#f3efe6", .25, coat=.5), 40)
    bm = bmesh.new(); L = bm.loops.layers.uv.verify(); rings = []
    for R, z in ((.001, .02), (.06, .0205), (.12, .02), (.138, .021), (.148, .033), (.158, .033), (.165, .02), (.16, .006)):
        rings.append([bm.verts.new((R * math.cos(2 * PI * i / 48), R * math.sin(2 * PI * i / 48), z + (.003 * math.sin(i * 1.7) if z > .03 else 0))) for i in range(48)])
    for a, b in zip(rings, rings[1:]):
        for i in range(48):
            f = bm.faces.new((a[i], b[i], b[(i + 1) % 48], a[(i + 1) % 48]))
            for l in f.loops:
                l[L].uv = (l.vert.co.x / .332 + .5, l.vert.co.y / .332 + .5)
    from lib import _finish
    _finish(bm, mat("pizza", tex=np.clip(im, 0, 1), rough=.55), (0, 0, 0), (0, 0, 0), uv=None, smooth=70)
    spots = [(0, 0)] + [(.062, i * PI / 3) for i in range(6)] + [(.112, i * PI / 5 + .2) for i in range(10)]
    for k, (R, a) in enumerate(spots):
        p = (R * math.cos(a), R * math.sin(a), .0205)
        if kind == "pepperoni":
            cyl(.017, .004, p, mat("pepperoni", "#a5281c", .4), seg=18, bevel=.0015)
        elif k % 2:
            sphere(.017, p, mat("mozzarella", "#fbf3df", .45), scale=(1, .9, .3), seg=12, rings=6)
        elif k % 4 == 0:
            for j in (0, 2.1, 4.2):
                leaf(.034, .02, (p[0], p[1], .023), mat("basil", "#3f8a35", .5), yaw=a + j, pitch=.35, droop=.6, seg=3)
        else:
            cyl(.017, .004, p, mat("tomato", "#dd3b22", .3), seg=16, bevel=.0015)


def soda():
    glass, cola = mat("glass", "#cfe6ea", .04, alpha=.16), mat("cola", "#3a140a", .15)
    lathe([(0, 0), (.028, 0), (.03, .004), (.037, .135)], (0, 0, 0), glass, 28)
    lathe([(0, .011), (.0275, .011), (.0333, .112), (0, .112)], (0, 0, 0), cola, 28)
    for p, r in (((.008, .006, .108), .3), ((-.012, -.008, .11), 1.)):
        box((.02, .02, .02), p, mat("ice", "#dff0f6", .1, alpha=.55), rot=(r, r, .4), bevel=.003)
    tube([(-.008, 0, .02), (.018, .006, .15), (.026, .008, .19), (.05, .01, .205)], .0032, mat("straw", "#d8392b", .4))
    cyl(.02, .004, (.037, 0, .128), mat("lemon", "#f2cf3d", .5), seg=20, rot=(0, PI / 2, .3))


def oil():
    box((.15, .075, .012), (0, 0, .006), WOOD()); tube(arc((0, 0, .07), .05, 0, 180, 12), .004, mat("wire", "#2b2b2e", .5, .8))
    for s in (-1, 1):
        tube([(s * .05, 0, .01), (s * .05, 0, .07)], .004, mat("wire"))
    for x, c in ((-.04, "#b9a024"), (.04, "#4b1713")):
        lathe([(0, .0), (.026, 0), (.027, .07), (.012, .1), (.011, .125), (0, .125)], (x, 0, .012), mat("liq" + c, c, .08, coat=1), 20)
        cyl(.009, .022, (x, 0, .137), mat("cork", "#b98d5c", .9), seg=14)


def candle():
    lathe([(0, 0), (.036, 0), (.038, .01), (.038, .13), (.015, .185), (.014, .22), (.017, .225), (0, .225)], (0, 0, 0), mat("bottle", "#1e4a2c", .12, coat=1), 24)
    wax = mat("wax", "#f2e6cc", .6)
    cyl(.011, .1, (0, 0, .222), wax, seg=16)
    for i in range(7):
        a = i * .9; d = random.uniform(.03, .08)
        tube([(.014 * math.cos(a), .014 * math.sin(a), .228), (.019 * math.cos(a), .019 * math.sin(a), .222), (.021 * math.cos(a), .021 * math.sin(a), .222 - d)], .004, wax, seg=6)
    sphere(.007, (0, 0, .34), mat("flame", "#ffb240", .5, emit=8), scale=(1, 1, 2.3), seg=12, rings=8)


def poster():
    im = canvas(640, 448, "#2f6b52"); im[:210] = rgb("#e8d7b0"); im[206:214] = rgb("#c93a2e")
    disc(im, .5, .85, .37, "#d99a4e"); disc(im, .5, .85, .33, "#e9b94f"); disc(im, .5, .85, .315, "#f3cf6c")
    for i in range(9):
        a = i * 2.4; R = .07 + .02 * i; disc(im, .5 + R * math.cos(a), .85 + R * math.sin(a), .042, "#c0341f")
    framed(.5, .7, im, WOOD())
    text("PIZZA", .13, (0, -.015, -.2), mat("print", "#c93a2e", .7), depth=.001)
    text("NAPOLI 1889", .045, (0, -.015, -.285), mat("print2", "#2f6b52", .7), depth=.001)


def menu_board():
    W = WOOD(); box((.6, .02, .85), (0, -.01, 0), mat("slate", rough=.95, tex=tex_plaster("#25302c", 8, .2, 256)), bevel=0)
    for s in (-1, 1):
        box((.66, .035, .04), (0, -.0175, s * .43), W); box((.04, .035, .86), (s * .31, -.0175, 0), W)
    c, y = mat("chalk", "#f0ede2", 1), mat("chalk_y", "#f2c65a", 1)
    text("MENU", .11, (0, -.021, .32), y, depth=.001)
    for i, (a, b) in enumerate((("Margherita", "$9"), ("Pepperoni", "$11"), ("Veggie", "$10"), ("Salad", "$6"), ("Soda", "$3"), ("Tiramisu", "$5"))):
        text(a, .056, res=1, loc= (-.26, -.021, .18 - i * .095), m=c, depth=.001, align="LEFT"); text(b, .056, res=1, loc= (.26, -.021, .18 - i * .095), m=y, depth=.001, align="RIGHT")


def sign():
    box((1.1, .04, .27), (0, -.02, 0), mat("sign_green", "#173a2a", .35, coat=.5), bevel=.015)
    g = GOLD()
    for s in (-1, 1):
        box((1.12, .05, .018), (0, -.025, s * .132), g); box((.018, .05, .28), (s * .555, -.025, 0), g)
    text("PIZZERIA", .17, (.06, -.05, -.004), g, depth=.02)
    bm = bmesh.new()                                        # dilim simgesi
    v = [bm.verts.new(p) for p in ((-.49, 0, .07), (-.4, 0, .07), (-.445, 0, -.085))]
    f = bm.faces.new(v); e = bmesh.ops.extrude_face_region(bm, geom=[f])
    bmesh.ops.translate(bm, vec=(0, -.02, 0), verts=[q for q in e["geom"] if isinstance(q, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    from lib import _finish
    _finish(bm, g, (0, -.04, 0), (0, 0, 0))
    for x, z in ((-.455, .045), (-.435, .02), (-.448, -.02)):
        sphere(.009, (x, -.06, z), mat("gem", "#c0341f", .2, coat=1), seg=10, rings=6)


def olive():
    pot(.18, .32, mat("terracotta", "#b8674a", .8)); b = mat("bark", "#6b5a45", .95)
    tube([(0, 0, .25), (.03, .01, .55), (-.02, .02, .85), (.02, 0, 1.1)], .024, b)
    g, o = mat("olive_leaf", "#71875a", .6), mat("olive", "#39402a", .3)
    for i in range(16):
        a = i * 2.4; h = 1.0 + .5 * (i / 16); R = .34 * math.sin(PI * (.25 + .7 * i / 16))
        tip = Vector((R * math.cos(a), R * math.sin(a), h)); st = Vector((.01, 0, .9 + .012 * i))
        tube([st, (st + tip) / 2 + Vector((0, 0, .03)), tip], .005, b, seg=5)
        for k in range(13):
            leaf(.085, .022, st.lerp(tip, .35 + .65 * k / 12) + Vector((0, 0, .01)), g, yaw=a + k * 2.1, pitch=random.uniform(-.2, 1.), droop=.4, seg=2)
        if i % 2:
            sphere(.011, tip - Vector((0, 0, .02)), o, seg=8, rings=6)


def wine_rack():
    w = WOOD()
    for s in (-1, 1):
        box((.03, .3, 1.2), (s * .42, 0, .6), w)
    for i in range(5):
        box((.82, .3, .025), (0, 0, .06 + i * .28), w)
    for i in range(4):
        for j in range(4):
            if (i, j) in ((1, 2), (3, 0)):
                continue
            c = ("#1b3a25", "#401014", "#20262b")[(i + j) % 3]
            lathe([(0, 0), (.036, 0), (.038, .01), (.038, .17), (.014, .215), (.014, .27), (0, .27)], (-.3 + j * .2, .12, .112 + i * .28), mat("b" + c, c, .12, coat=1), 14, (PI / 2, 0, 0))
            cyl(.0155, .05, (-.3 + j * .2, -.105, .112 + i * .28), mat("foil", "#a8342c", .35, .6), seg=12, rot=(PI / 2, 0, 0))


def pendant():
    iron = mat("iron", "#1f1f22", .5, .7)
    cyl(.06, .025, (0, 0, -.025), iron, seg=24); tube([(0, 0, -.02), (0, 0, -.72)], .004, iron, seg=6)
    lathe([(.19, -.93), (.185, -.91), (.1, -.79), (.04, -.75), (.025, -.7), (0, -.7)], (0, 0, 0), mat("enamel", "#b5301f", .3, coat=.7), 36)
    lathe([(.188, -.929), (.18, -.91), (.096, -.793), (0, -.76)], (0, 0, 0), mat("enamel_in", "#fff1d6", .5), 36)
    tube(arc((0, 0, -.93), .189, 0, 345, 36, "xy"), .004, GOLD(), seg=6, closed=True)
    sphere(.04, (0, 0, -.85), mat("bulb", "#ffd890", .4, emit=6), seg=16, rings=10)


export_items("pizzeria", [
    ("checkered-cloth", "tableware", "cloth", cloth), ("margherita-pizza", "food", "floor", lambda: pizza("margherita")),
    ("pepperoni-pizza", "food", "floor", lambda: pizza("pepperoni")), ("soda-glass", "drink", "floor", soda),
    ("candle-bottle", "condiment", "floor", candle), ("oil-and-vinegar", "condiment", "floor", oil),
    ("italian-poster", "wall-decor", "wall", poster), ("menu-board", "wall-decor", "wall", menu_board),
    ("golden-oven-sign", "sign", "wall", sign), ("olive-tree", "plant", "floor", olive),
    ("wine-rack", "furniture", "floor", wine_rack), ("pendant-lamp", "lighting", "ceiling", pendant)])
