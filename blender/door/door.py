"""Alan kapıları -> public/models/door/<areaId>.glb  (blender -b --factory-startup --python blender/door/door.py -- [areaId ...])
Node'lar: frame, leaf (orijini menteşede; pharmacy'de ayrıca leaf_r). Klipler: open, close, knock."""
import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from lib import *
from lib import _finish
from shared import M, GLASS

W, H, T, FPS = .8, 2.03, .045, 30                  # kanat ölçüsü; menteşe x = -.4
OPEN = -PI * .46                                   # doorUtils.computeDoorSwingAngle ile aynı


def prism(pts, t, m, y=0., bevel=0.):
    """xz düzleminde kapalı çokgeni y boyunca t kalınlığa uzatır."""
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, y - t / 2, z)) for x, z in pts])
    r = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, t, 0), verts=[v for v in r["geom"] if isinstance(v, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _finish(bm, m, (0, 0, 0), (0, 0, 0))


def b(x0, x1, z0, z1, m, t=T, y=0., bevel=.004, seg=2):
    return box((x1 - x0, t, z1 - z0), ((x0 + x1) / 2, y, (z0 + z1) / 2), m, bevel=bevel, seg=seg)


def half(a):
    """Dokuyu (normal ve pürüzüyle) yarı çözünürlüğe indirir: uzaktan görünen çerçeveye 512 px yeter."""
    d = lambda x: x.reshape(x.shape[0] // 2, 2, x.shape[1] // 2, 2, *x.shape[2:]).mean((1, 3))
    return tex(d(np.asarray(a)), d(np.asarray(a.nor)), d(np.asarray(a.rgh)), (*a.key, "half"))


def frame(m, w=.07, d=.11, top=.07, sill=None):
    b(-.48, -.48 + w, 0, H + .02 + top, m, d); b(.48 - w, .48, 0, H + .02 + top, m, d); b(-.48 + w, .48 - w, H + .02, H + .02 + top, m, d, bevel=0)
    if sill:
        b(-.41, .41, 0, .01, sill, d, bevel=0)


def rails(m, st=.1, top=.1, bot=.2, mids=(), t=T):
    """Dikme ve kayıtlar; ortası boş kalır. mids: (z0, z1)"""
    b(.005, st, .01, H, m, t); b(W - st, W - .005, .01, H, m, t)
    for z0, z1 in ((.01, .01 + bot), (H - top, H), *mids):
        b(st, W - st, z0, z1, m, t, bevel=0)


def glass(x0, x1, z0, z1):
    b(x0, x1, z0, z1, GLASS(), .008, bevel=0)


def raised(x0, x1, z0, z1, m, t=T):
    """Göbekli ahşap pano, iki yüzlü."""
    b(x0, x1, z0, z1, m, t * .45, bevel=0); b(x0 + .035, x1 - .035, z0 + .035, z1 - .035, m, t * .85, bevel=.012, seg=1)


def both(f):
    for s in (-1, 1):
        f(s)


def lever(m, x=.735, z=1.0):
    def one(s):
        cyl(.024, .008, (x, s * T / 2, z), m, rot=(-s * PI / 2, 0, 0), seg=14); cyl(.009, .04, (x, s * T / 2, z), m, rot=(-s * PI / 2, 0, 0), seg=8)
        tube([(x, s * (T / 2 + .04), z), (x - .11, s * (T / 2 + .042), z)], .009, m, seg=6)
    both(one)


def knob(m, x=.735, z=1.0, plate=False):
    def one(s):
        if plate:
            b(x - .025, x + .025, z - .12, z + .12, m, .006, s * (T / 2 + .003), bevel=.002)
        cyl(.011, .035, (x, s * T / 2, z), m, rot=(-s * PI / 2, 0, 0), seg=8); sphere(.03, (x, s * (T / 2 + .048), z), m, seg=14, rings=8)
    both(one)


def pull(m, x, z0, z1, r=.013, off=.05):
    def one(s):
        y = s * (T / 2 + off); tube([(x, y, z0), (x, y, z1)], r, m, seg=10)
        for z in (z0 + .07, z1 - .07):
            tube([(x, s * T / 2, z), (x, y, z)], r * .7, m, seg=6)
    both(one)


def label(s, size, z, m, x=W / 2, y=T / 2 + .002):
    """İki yüzden de okunan yazı."""
    both(lambda k: text(s, size, (x, k * y, z), m, rot=(PI / 2, 0, 0 if k < 0 else PI), depth=.002, res=1))


def hinges(m, zs=(.25, 1.05, 1.8)):
    for z in zs:
        cyl(.011, .09, (0, -T / 2 - .006, z), m, seg=8)


# ---------- alanlar: her biri (kanat, çerçeve) ----------
def room():
    w = mat("white_paint", "#eeece6", .5); k = mat("black_steel", "#22242a", .45, .8)
    rails(w, mids=((1.0, 1.1),)); raised(.1, .7, .21, 1.0, w); raised(.1, .7, 1.1, 1.93, w); lever(k); hinges(k)
    yield
    frame(w, sill=mat("oak", rough=.5, tex=tex_wood("#a87848", "#dcb483", 21, n=128), scale=.9))


def kitchen():
    c = mat("cabinet", "#4f7a72", .5); g = mat("brass", "#c79a4b", .28, 1); w = mat("white_paint", "#f1eee6", .5)
    rails(c, mids=((.86, .96),)); raised(.1, .7, .21, .86, c); glass(.1, .7, .96, 1.93)
    for x in (.3, .5):
        b(x - .011, x + .011, .96, 1.93, c, .03, bevel=0)
    for z in (1.28, 1.61):
        b(.1, .7, z - .011, z + .011, c, .03, bevel=0)
    knob(g); hinges(g)
    yield
    frame(w, sill=w)


def transit():
    p = mat("tram_blue", "#2f6f66", .4); s = mat("steel", "#aab2b8", .35, .9); k = mat("rubber", "#1b1d20", .8); y = mat("grab_yellow", "#f2b92c", .45)
    rails(p, .12, .16, .5, ((1.02, 1.1),)); glass(.12, .68, .51, 1.02); glass(.12, .68, 1.1, 1.87)
    for x0, x1, z0, z1 in ((.12, .68, .51, .53), (.12, .68, 1.0, 1.02), (.12, .68, 1.1, 1.12), (.12, .68, 1.85, 1.87), (.12, .14, .53, 1.0), (.66, .68, .53, 1.0), (.12, .14, 1.12, 1.85), (.66, .68, 1.12, 1.85)):
        b(x0, x1, z0, z1, k, .05, bevel=0)
    b(.785, W, .01, H, k, .035, bevel=0); pull(y, .72, .75, 1.6, .016); b(.06, .74, .06, .3, s, T + .006, bevel=.002)
    for i in range(6):
        both(lambda q: prism([(.1 + i * .105, .36), (.15 + i * .105, .36), (.19 + i * .105, .44), (.14 + i * .105, .44)], .003, y, q * (T / 2 + .0015)))
    yield
    frame(s, sill=y); b(-.2, .2, H + .032, H + .08, k, .125, bevel=.004)
    both(lambda q: text("TRAM 5", .04, (0, q * .0635, H + .042), mat("led", "#ffb52e", emit=1.4), rot=(PI / 2, 0, 0 if q < 0 else PI), depth=.001, res=1))


def school():
    o = mat("oak", rough=.5, tex=tex_wood("#a87848", "#dcb483", 21, n=256), scale=.9); s = mat("steel", "#8f959c", .4, .8); u = mat("chair_blue", "#3f6f9f", .5)
    b(.005, .5, .01, H, o); b(.66, W - .005, .01, H, o); b(.5, .66, .01, .95, o, bevel=0); b(.5, .66, 1.8, H, o, bevel=0); glass(.5, .66, .95, 1.8)
    b(.03, .77, .04, .28, s, T + .006, bevel=.002); lever(s, .735, .92); hinges(s)
    b(.12, .4, 1.45, 1.6, u, T + .014, bevel=.004); label("CLASS 3A", .048, 1.508, M("#f4f1e8", .6), .26, T / 2 + .0085)
    yield
    frame(u, sill=s)


def library():
    m = mat("mahogany", rough=.38, tex=tex_wood("#45210f", "#7e4526", 43, n=256), scale=.9); g = mat("brass", "#c79a4b", .28, 1)
    rails(m, .09, .1, .18, ((.68, .77), (1.36, 1.45))); b(.36, .44, .19, 1.93, m, T * .98, bevel=0)
    for z0, z1 in ((.19, .68), (.77, 1.36), (1.45, 1.93)):
        raised(.09, .36, z0, z1, m); raised(.44, .71, z0, z1, m)
    knob(g, .755, 1.0, True); hinges(g); b(.09, .71, .05, .16, g, T + .006, bevel=.002)
    yield
    frame(m, .08, .13, .06, g); b(-.52, .52, H + .075, H + .12, m, .17, bevel=.01)
    label("LIBRARY", .045, H + .028, M("#f0d9a0", .5), 0, .067)


def cafe():
    k = mat("black_frame", "#1d1d1f", .5, .5); w = mat("walnut", rough=.42, tex=tex_wood("#4a2b18", "#8a5a36", 31, n=256), scale=.8); g = mat("brass", "#c79a4b", .28, 1)
    rails(k, .065, .065, .1, ((.5, .55), (1.52, 1.55))); raised(.065, .735, .11, .5, w); glass(.065, .735, .55, 1.52); glass(.065, .735, 1.55, 1.965)
    pull(g, .705, .8, 1.3); hinges(k)
    c = M("#f3ead8", .7); both(lambda s: (b(.25, .55, 1.14, 1.32, w, .012, s * .03, bevel=.003), text("OPEN", .07, (.4, s * .0365, 1.205), c, rot=(PI / 2, 0, 0 if s < 0 else PI), depth=.002, res=1), tube([(.28, s * .03, 1.32), (.4, s * .02, 1.45), (.52, s * .03, 1.32)], .003, g, seg=5)))
    yield
    frame(k, .05, .1, .06, g)


def pizzeria():
    v = mat("green_wood", rough=.55, tex=tex_wood("#24483a", "#3d7357", 33, n=256), scale=.7); i = mat("cast_iron", "#1d1d1f", .55, .85); br = mat("brick", rough=.9, tex=half(tex_brick("#8f412d", "#b9623f", "#cdbba2")), scale=.8)
    R = .395; zc = H - R; top = lambda x: zc + math.sqrt(max(0, R * R - (x - .4) ** 2))
    for k in range(6):                                        # düşey tahtalar kemere göre kesilir
        x0, x1 = .005 + k * .1317, .005 + (k + 1) * .1317 - .004; n = [x1 + (x0 - x1) * q / 5 for q in range(6)]
        if k in (2, 3):                                       # yuvarlak pencere boşluğu
            hit = [(x, 1.5 - math.sqrt(max(0, .13 ** 2 - (x - .4) ** 2))) for x in n]; up = [(x, 3.0 - z) for x, z in hit]
            prism([(x0, .01), (x1, .01)] + hit, T, v); prism(up[::-1] + [(x, top(x)) for x in n], T, v)
        else:
            prism([(x0, .01), (x1, .01)] + [(x, top(x)) for x in n], T, v)
    both(lambda s: tube([(.4 + .135 * math.cos(a * PI / 10), s * T / 2, 1.5 + .135 * math.sin(a * PI / 10)) for a in range(20)], .014, i, seg=5, closed=True))
    cyl(.13, .008, (.4, .004, 1.5), GLASS(), rot=(PI / 2, 0, 0), seg=24, bevel=0)
    for z in (.35, 1.12):
        both(lambda s: (b(.0, .62, z - .025, z + .025, i, .008, s * (T / 2 + .004), bevel=.002), [sphere(.011, (x, s * (T / 2 + .008), z), i, seg=6, rings=4) for x in (.06, .25, .44, .58)]))
    both(lambda s: tube([(.71 + .045 * math.cos(a * PI / 8), s * (T / 2 + .02), .95 + .045 * math.sin(a * PI / 8)) for a in range(16)], .008, i, seg=6, closed=True)); both(lambda s: b(.69, .73, .985, 1.03, i, .03, s * (T / 2 + .012), bevel=.003))
    yield
    Ro, zf, N = .5, zc, 14
    arch = lambda r: [(r * math.cos(PI * q / N), zf + r * math.sin(PI * q / N)) for q in range(N + 1)]
    prism([(.4, 0), (Ro, 0)] + arch(Ro) + [(-Ro, 0), (-.4, 0)] + arch(.4)[::-1], .13, br)
    prism([(-.05, zf + .39), (.05, zf + .39), (.065, zf + .53), (-.065, zf + .53)], .15, M("#d9cdb4", .8)); b(-.4, .4, 0, .01, M("#d9cdb4", .8), .12, bevel=0)


def market():
    g = mat("market_green", "#3f8f5a", .5); s = mat("steel", "#9aa0a6", .4, .8); w = M("#f4f6f2", .5)
    rails(s, .05, .05, .12, ((.95, 1.05),)); glass(.05, .75, .13, .95); glass(.05, .75, 1.05, 1.98); b(.05, .75, .13, .34, g, .02, bevel=0)
    both(lambda q: b(.1, .7, .97, 1.03, g, .03, q * (T / 2 + .015), bevel=.01)); hinges(s)
    both(lambda q: cyl(.12, .003, (.4, q * .0055, 1.55), g, rot=(-q * PI / 2, 0, 0), seg=28, bevel=0)); label("PUSH", .07, 1.53, w, y=.009)
    yield
    frame(s, .06, .1, .05, s); b(-.46, .46, H + .03, H + .09, g, .12, bevel=.004); label("MARKET", .045, H + .042, w, 0, .061)


def gym():
    k = mat("steel_dark", "#2a2e34", .45, .6); l = mat("lime", "#c6e03a", .5); s = mat("steel", "#b9bec4", .3, .95)
    rails(k, .045, .045, .09); glass(.045, .755, .1, 1.985); b(.045, .755, .95, 1.0, l, .012, bevel=0); b(.045, .755, 1.02, 1.035, l, .012, bevel=0)
    pull(s, .69, .55, 1.65, .016, .055); hinges(k)
    both(lambda q: (tube([(.28, q * .012, 1.42), (.52, q * .012, 1.42)], .009, l, seg=6), [cyl(r, .022, (x - .011, q * .012, 1.42), l, rot=(0, PI / 2, 0), seg=14, bevel=0) for x, r in ((.3, .055), (.33, .04), (.5, .055), (.47, .04))]))
    yield
    frame(k, .05, .11, .06, l)


def pharmacy():
    """İki yana açılan otomatik cam kapı."""
    a = mat("steel", "#aab2b6", .3, .9); g = mat("pharma_green", "#2f9a6a", .45); w = M("#f6f8f7", .35)
    def half(x0, x1, inner):
        for p in ((x0, x0 + .03, .01, H), (x1 - .03, x1, .01, H), (x0 + .03, x1 - .03, .01, .11), (x0 + .03, x1 - .03, H - .05, H)):
            b(*p, a, .035, bevel=.003)
        b(x0 + .03, x1 - .03, .11, H - .05, GLASS(), .008, bevel=0); b(x0 + .03, x1 - .03, .98, 1.02, g, .012, bevel=0)
        x = x1 - .07 if inner else x0 + .07; pull(a, x, .85, 1.15, .009, .035)
        c = (x0 + x1) / 2
        both(lambda q: (b(c - .025, c + .025, 1.4, 1.55, g, .003, q * .0055, bevel=0), b(c - .075, c + .075, 1.45, 1.5, g, .0032, q * .0056, bevel=0)))
    half(.005, .398, True); yield "leaf_r"; half(.002, .395, False)
    yield
    frame(w, .05, .11, .05, a); b(-.46, .46, H + .02, H + .13, w, .16, bevel=.008); label("PHARMACY", .05, H + .055, g, 0, .081)
    both(lambda q: cyl(.014, .004, (.4, q * .08, H + .075), M("#101214", .2), rot=(-q * PI / 2, 0, 0), seg=10, bevel=0))


# ---------- klip ve dışa aktarım ----------
ease = lambda t: t * t * (3 - 2 * t)
def swing(nm, t, last):
    """Açıklık 0..1 ya da tıklatma titreşimi (radyan)."""
    u = t / last
    return ease(u) if nm == "open" else 1 - ease(u) if nm == "close" else -.028 * sum(math.exp(-((u - c) / .05) ** 2) * math.sin((u - c) * 60 + 1.2) for c in (.15, .42, .69)) * (0 < t < last)


def animate(leaves, slide):
    for nm, last in (("open", 18), ("close", 18), ("knock", 24)):
        for i, ob in enumerate(leaves):
            act = bpy.data.actions.new(f"{nm}_{ob.name}"); ob.animation_data_create(); ob.animation_data.action = act; base = ob.location.copy()
            for f in range(last + 1):
                v = swing(nm, f, last)
                if slide and nm != "knock":
                    ob.location = base + Vector(((-.37, .37)[i] * v, 0, 0)); ob.keyframe_insert("location", frame=f)
                elif slide:
                    ob.location = base + Vector((0, v * .25, 0)); ob.keyframe_insert("location", frame=f)
                else:
                    ob.rotation_euler = (0, 0, v if nm == "knock" else OPEN * v); ob.keyframe_insert("rotation_euler", frame=f)
            ob.location = base; ob.rotation_euler = (0, 0, 0); ob.animation_data.action = None
            tr = ob.animation_data.nla_tracks.new(); tr.name = nm; st = tr.strips.new(nm, 0, act); st.name = nm; tr.mute = True


def car():
    """Garaj kapısı: yatay oluklu metal kanat, çelik kasa, sarı-siyah eşik."""
    p = mat("garage_grey", "#a9b0b6", .45, .6); d = mat("garage_dark", "#3a3f45", .5, .6); y = mat("hazard_yellow", "#f2b92c", .5)
    b(.005, W - .005, .01, H, d, T * .6, bevel=0)
    for i in range(14):
        z = .03 + i * (H - .06) / 14; b(.01, W - .01, z, z + (H - .06) / 14 - .012, p, T, bevel=.006)
    b(.08, .72, 1.55, 1.85, GLASS(), T + .004, bevel=0); b(.33, .47, .9, .96, d, T + .016, bevel=.005); hinges(d)
    yield
    frame(d, sill=y)
    for i in range(5):
        b(-.4 + i * .17, -.33 + i * .17, H + .03, H + .08, y if i % 2 else d, .12, bevel=0)


ALL = dict(room=room, kitchen=kitchen, transit=transit, school=school, library=library, cafe=cafe, pizzeria=pizzeria, market=market, gym=gym, pharmacy=pharmacy, car=car)
for area in (sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []) or ALL:
    reset(); bpy.context.scene.render.fps = FPS; leaves, name = [], "leaf"
    for nxt in ALL[area]():
        ob = merge(name); ob.location = (-.4 if name == "leaf" else 0, 0, 0); leaves.append(ob); name = nxt
    fr = merge("frame"); obs = [fr, *leaves]; tris = sum(len(p.vertices) - 2 for o in obs for p in o.data.polygons)
    bpy.context.view_layer.update(); bake_ao(obs, 128); animate(leaves, len(leaves) > 1)
    out = MODELS / f"door/{area}.glb"; out.parent.mkdir(exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=str(out), export_format="GLB", export_yup=True, export_animations=True, export_animation_mode="NLA_TRACKS", export_force_sampling=True, export_optimize_animation_size=True, export_tangents=False,
                              export_image_format="WEBP", export_image_quality=75, export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6)
    print("KAPI", area, tris, "üçgen", out.stat().st_size // 1024, "KB")
