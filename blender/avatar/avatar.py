"""Rig'li, oturan avatar + kıyafetler -> public/models/avatar/avatar.glb
Yüz glTF -Z (Blender +Y) yönünde, oturma yüzeyi z = .48. Node adları content/wardrobe.json id'leriyle aynı;
uygulama seçili olmayanları gizler. Klipler: idle (eller dizde), typing (eller klavyede), sit (sabit).
Çalıştır: blender -b --python blender/avatar/avatar.py"""
import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from lib import *
import lib
from mathutils import Quaternion
from mathutils.bvhtree import BVHTree

reset()
V = Vector
# ---------- iskelet: ad -> (üst kemik, baş, uç, gövde yarıçapı) ----------
BONES = {"hips": (None, (0, -.01, .50), (0, -.01, .62), .12), "spine": ("hips", (0, -.01, .62), (0, -.005, .76), .10), "chest": ("spine", (0, -.005, .76), (0, 0, .95), .11),
         "neck": ("chest", (0, 0, .95), (0, .005, 1.03), .045), "head": ("neck", (0, .005, 1.03), (0, .005, 1.27), .12)}
for s, n in ((-1, "L"), (1, "R")):      # +Y'ye bakan kişinin solu -X
    BONES |= {f"upperarm_{n}": ("chest", (s * .148, 0, .905), (s * .212, -.02, .71), .04), f"forearm_{n}": (f"upperarm_{n}", (s * .212, -.02, .71), (s * .165, .19, .755), .035),
              f"hand_{n}": (f"forearm_{n}", (s * .165, .19, .755), (s * .145, .28, .755), .03), f"thigh_{n}": ("hips", (s * .085, .02, .55), (s * .105, .38, .535), .07),
              f"shin_{n}": (f"thigh_{n}", (s * .105, .38, .535), (s * .105, .41, .10), .05), f"foot_{n}": (f"shin_{n}", (s * .105, .41, .10), (s * .11, .53, .03), .04)}
ARMS = [b for b in BONES if "arm" in b or "hand" in b]; LEGS = [b for b in BONES if b.split("_")[0] in ("thigh", "shin", "foot")]
TORSO = ["hips", "spine", "chest", "neck"]; HEAD = ["neck", "head"]


# ---------- organik biçim: elipsoid çiftlerinin dışbükey zarfı -> voxel birleşim -> yumuşatma ----------
def ell(c, r, seg=16):
    r = (r,) * 3 if isinstance(r, (int, float)) else r; bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2 + 1, radius=1); out = [V((v.co.x * r[0] + c[0], v.co.y * r[1] + c[1], v.co.z * r[2] + c[2])) for v in bm.verts]; bm.free(); return out


def chain(*nodes):
    """nodes: (merkez, yarıçap | (rx, ry, rz)); ardışık çiftler birleştirilir."""
    E = [ell(*n) for n in nodes]; return [a + b for a, b in zip(E, E[1:])] if len(E) > 1 else E


def mirror(nodes):
    return [((-c[0], c[1], c[2]), r) for c, r in nodes]


def both(*nodes):
    return chain(*nodes) + chain(*mirror(nodes))


def blob(hulls, m, tris=1200, voxel=.008, smooth=6, cut=()):
    """cut: [(nokta, normal)] düzlemin normal tarafını keser (etek, paça, yaka ağzı)."""
    bm = bmesh.new()
    for P in hulls:
        vs = [bm.verts.new(p) for p in P]; g = bmesh.ops.convex_hull(bm, input=vs); bmesh.ops.delete(bm, geom=list({v for v in g["geom_interior"] + g["geom_unused"] if isinstance(v, bmesh.types.BMVert)}), context="VERTS")
    me = bpy.data.meshes.new("b"); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new("b", me); bpy.context.scene.collection.objects.link(ob)
    a = ob.modifiers.new("r", "REMESH"); a.mode = "VOXEL"; a.voxel_size = voxel; b = ob.modifiers.new("s", "SMOOTH"); b.iterations = smooth; b.factor = .5
    def bake():
        n = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); ob.modifiers.clear(); ob.data = n
    bake(); bm = bmesh.new(); bm.from_mesh(ob.data)
    for p, n in cut:
        r = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=p, plane_no=n, clear_outer=True); ed = [e for e in r["geom_cut"] if isinstance(e, bmesh.types.BMEdge)]; bmesh.ops.holes_fill(bm, edges=ed)
    bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(ob.data); n = len(bm.faces); bm.free()
    if n > tris:
        d = ob.modifiers.new("d", "DECIMATE"); d.ratio = tris / n; bake()
    bm = bmesh.new(); bm.from_mesh(ob.data); bpy.data.objects.remove(ob); BVH.append(BVHTree.FromBMesh(bm)); return lib._finish(bm, m, (0, 0, 0), (0, 0, 0), smooth=50)


BVH = []


def on(x, z, t=None, back=False, eps=0.):
    """Son (ya da verilen) yüzeyin önündeki/arkasındaki nokta."""
    h = (t or BVH[-1]).ray_cast(V((x, -1 if back else 1, z)), V((0, 1 if back else -1, 0)))[0]; return V((x, h.y + (-eps if back else eps), z))


def dot(p, r, m, n=(0, 1, 0), d=.004, seg=14):
    e = V(n).to_track_quat("Z", "Y").to_euler(); cyl(r, d, V(p), m, seg=seg, rot=tuple(e), bevel=min(d, r) * .3)


def top_on(x, y, z=2.):
    return BVH[-1].ray_cast(V((x, y, z)), V((0, 0, -1)))[0]


def patch(poly, eps, m, t, thick=0., cuts=3):
    """(x, z) çokgenini yüzeye yapıştırır."""
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, 0, z)) for x, z in poly]); bmesh.ops.triangulate(bm, faces=[f]); bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=cuts, use_grid_fill=True)
    for v in bm.verts:
        v.co = on(v.co.x, v.co.z, t, eps=eps)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.normal_update()
    if sum(f.normal.y * f.calc_area() for f in bm.faces) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    if thick:
        bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=thick)
    return lib._finish(bm, m, (0, 0, 0), (0, 0, 0))


PARTS = {}      # ad -> [(birleşik nesne, izinli kemikler)]


def piece(name, since, bones):
    ob = merge(f"{name}__{len(PARTS.get(name, []))}", since); PARTS.setdefault(name, []).append((ob, bones))


# ---------- malzemeler ----------
skin, lip, dark = mat("skin", "#cb8e69", .6), mat("lip", "#a85a4c", .5), mat("eye", "#1d120d", .08, coat=1); eyew = mat("eye_white", "#fbf8f2", .2, coat=.6); iris = mat("iris", "#5a3a1e", .15, coat=1); hair = mat("hair", "#2e1f17", .55); under = mat("underlayer", "#8b939e", .95); gold = mat("gold", "#e2ad45", .22, 1); black = mat("black", "#17181b", .45); white = mat("white", "#f5f4f0", .6)
HC = V((0, .005, 1.145)); HR = (.104, .118, .132)

# ---------- beden ----------
n = mark(); H = chain((HC + V((0, -.006, .022)), (.104, .114, .112)), (HC + V((0, .018, -.07)), (.072, .078, .058))) + chain((HC + V((0, .108, .0)), (.012, .012, .016)), (HC + V((0, .122, -.022)), (.016, .015, .013))) + chain(((0, 0, .95), (.05, .05, .03)), ((0, .003, 1.06), (.046, .048, .03))) + both((HC + V((.104, -.008, -.01)), (.012, .02, .03)))
blob(H, skin, 2600, .0065, 5); face = BVH[-1]; n2 = mark()
for s in (-1, 1):
    ex, ez = s * .041, HC.z + .006; p = on(ex, ez, face); sphere(.0185, p + V((0, -.0085, 0)), eyew, (1.08, .8, 1.0), 18, 12); q = p + V((s * -.001, .0035, 0)); sphere(.0135, q + V((0, -.002, 0)), iris, (1, .5, 1.1), 16, 10); sphere(.0085, q + V((0, .0025, 0)), dark, (1, .35, 1.1), 14, 8); sphere(.0026, q + V((.004, .0058, .005)), white, (1, .5, 1), 8, 6)
    tube([on(ex + s * a, ez + b, face, eps=c) for a, b, c in ((-.021, .007, .003), (-.011, .0155, .006), (0, .0175, .007), (.011, .0155, .006), (.022, .008, .002))], .0036, dark, seg=6)        # üst kirpik çizgisi
    tube([on(ex + s * a, ez + b, face, eps=.001) for a, b in ((-.021, .0395), (-.007, .0425), (.009, .0405), (.024, .032))], .0038, hair, seg=6)
tube([on(x, HC.z - .062 + 9 * x * x, face, eps=-.0005) for x in (-.027, -.018, -.009, 0, .009, .018, .027)], .0034, lip, seg=6)
for ob in lib._parts[n2:]:                      # göz, kaş, ağız: yalnız öne bakan yüzler kalır (1P'de içeriden görünmez)
    bm = bmesh.new(); bm.from_mesh(ob.data); bm.normal_update(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.y < .45], context="FACES"); bm.to_mesh(ob.data); bm.free()
piece("body", n, HEAD)
n = mark()
blob(chain(((0, -.012, .565), (.135, .095, .078)), ((0, -.012, .70), (.112, .076, .07)), ((0, -.003, .86), (.135, .085, .08)), ((0, 0, .95), (.05, .046, .02))) + both(((.080, 0, .85), (.055, .062, .06)), ((.125, 0, .885), .030)), under, 900, .011); piece("body", n, TORSO)
n = mark(); A = [((.146, 0, .902), .038), ((.212, -.018, .712), .034), ((.168, .185, .754), (.024, .026, .021))]; blob(both(*A), skin, 1300, .0075); piece("body", n, ARMS)
n = mark(); h = []                                             # el: avuç aşağı, dört parmak + başparmak
W = V((.166, .188, .754)); D = V((-.02, .09, 0)).normalized(); X = V((D.y, -D.x, 0))
h += both((W, (.021, .02, .017)), (W + D * .045, (.032, .026, .014)))
for i in range(4):
    b = W + D * .058 + X * ((i - 1.5) * .0155); L = (.034, .042, .04, .031)[3 - i]; h += both((b, .0092), (b + D * L * .6 + V((0, 0, -.001)), .0084), (b + D * L + V((0, 0, -.010)), .0072))
h += both((W + D * .018 - X * .022, .0105), (W + D * .05 - X * .044 + V((0, 0, -.006)), .0085)); blob(h, skin, 2200, .0038, 3); piece("body", n, ARMS)
n = mark(); G = [((.094, .20, .544), (.056, .057, .053)), ((.105, .375, .535), (.052, .054, .052)), ((.105, .385, .33), (.047, .05, .05)), ((.105, .41, .10), (.031, .034, .03))]; blob(both(*G), skin, 1300, .010); piece("body", n, LEGS + ["hips"])
n = mark(); blob(chain(((-.06, -.012, .55), (.080, .090, .060)), ((.06, -.012, .55), (.080, .090, .060))) + both(((.08, .01, .55), (.072, .073, .062)), ((.098, .255, .541), (.063, .062, .059))), under, 700, .011); piece("body", n, LEGS + ["hips"])
n = mark(); blob(both(((.105, .41, .17), (.036, .039, .02)), ((.105, .41, .07), (.035, .04, .03))) + both(((.105, .40, .045), (.036, .04, .03)), ((.11, .52, .03), (.036, .045, .02))), white, 700, .009); piece("body", n, LEGS)

# ---------- saç ----------
def scalp(k=1., drop=0.):
    return chain((HC + V((0, -.020, .030)), (.114 * k, .118 * k, .116 * k)), (HC + V((0, -.034, -.02 - drop)), (.110 * k, .092 * k, .085)))


def lock(a, b, c, r0, r1):
    return chain((a, r0), (b, (r0[0] * .9, r0[1], r0[2] * .9)), (c, r1))


def fringe(side=1):
    F = []
    for x0, x1, z1 in ((-.062, -.088, .048), (-.03, -.058, .058), (.008, -.022, .062), (.045, .022, .064), (.072, .07, .055), (.09, .096, .035)):
        a, c = HC + V((x0 * side, .054, .112 - abs(x0) * .35)), V((x1 * side, 0, HC.z + z1)); y = on(max(-.085, min(.085, c.x)), c.z, face).y; c.y = y + .002 if abs(c.x) < .09 else y - .012; F += lock(a, (a + c) / 2 + V((0, .012, .006)), c, (.026, .020, .020), (.010, .008, .012))
    return F


SIDE = both((HC + V((.098, .018, .03)), (.016, .024, .03)), (HC + V((.103, .022, -.018)), (.007, .012, .012)))
n = mark(); blob(scalp() + fringe() + SIDE, hair, 2600, .0065, 3); piece("hair-short", n, HEAD)
n = mark(); blob(scalp(1.02) + fringe(-1) + chain((HC + V((-.05, -.065, .02)), (.06, .055, .07)), (V((-.06, -.085, 1.03)), (.06, .045, .06)), (V((-.055, -.112, .90)), (.052, .026, .04))) + chain((HC + V((.05, -.065, .02)), (.06, .055, .07)), (V((.06, -.085, 1.03)), (.06, .045, .06)), (V((.055, -.112, .90)), (.052, .026, .04))) + chain((HC + V((0, -.075, .0)), (.08, .05, .07)), (V((0, -.115, .885)), (.07, .024, .04)))
               + both((HC + V((.098, -.02, .04)), (.02, .055, .04)), (HC + V((.106, -.022, -.06)), (.018, .055, .04)), (V((.104, -.028, 1.0)), (.020, .050, .03)), (V((.098, -.018, .93)), (.014, .034, .02))), hair, 3000, .0075, 4); piece("hair-long", n, HEAD)
n = mark(); C = scalp(.98); R = random.Random(4); k = 0
for i in range(150):
    z = 1 - 2 * (i + .5) / 150; a = i * 2.39996; r = math.sqrt(1 - z * z); d = V((r * math.cos(a), r * math.sin(a), z)); p = HC + V((0, -.016, .026)) + V((d.x * .112, d.y * .114, d.z * .118))
    if p.z < HC.z - .075 or (p.y > .055 and p.z < HC.z + .075) or (p.y > .015 and p.z < HC.z - .0):
        continue
    C += [ell(p, .0245 + R.random() * .007, 10)]
blob(C, hair, 3600, .0065, 1); piece("hair-curly", n, HEAD)
n = mark(); bz = HC + V((0, -.138, .062)); blob(chain((HC + V((0, -.018, .026)), (.111, .116, .113)), (HC + V((0, -.034, -.015)), (.107, .09, .078))) + chain(*[(HC + V((x, .088 - 4.2 * x * x, .078 - 2.2 * x * x)), (.022, .020, .026)) for x in (-.075, -.05, -.025, 0, .025, .05, .075)]) + chain(*[(HC + V((x, .050 - 2 * x * x, .106 - 3.2 * x * x)), (.024, .040, .026)) for x in (-.07, -.035, 0, .035, .07)]) + both((HC + V((.092, .03, .045)), (.016, .024, .034)), (HC + V((.104, .022, .0)), (.006, .012, .018))), hair, 1900, .007, 4); cap_ = BVH[-1]
blob(chain((bz + V((-.018, 0, 0)), .04), (bz + V((.018, 0, .004)), .04)) + [ell(bz + V((.0, -.012, .016)), .043)], hair, 700, .007, 2); tube([bz + V((0, .030, -.004)) + V((.034 * math.cos(a * PI / 8), 0, .034 * math.sin(a * PI / 8))) for a in range(16)], .006, mat("band", "#e26a5a", .7), seg=6, closed=True)
for i in range(7):
    x = -.06 + i * .02; tube([cap_.ray_cast(V((x * (1 + .35 * k), .085 - k * .16, 2)), V((0, 0, -1)))[0] for k in (0, .25, .5, .75, 1)], .0022, hair, seg=5)
piece("hair-bun", n, HEAD)

# ---------- üst giysiler ----------
TB = lambda g, hem=.0: chain(((0, -.012, .575 - hem), (.158 + g, .120 + g, .07)), ((0, -.012, .70), (.130 + g, .093 + g, .07)), ((0, -.003, .86), (.146 + g, .096 + g, .08)), ((0, 0, .94), (.07, .055, .03))) + both(((.085, 0, .86), (.068 + g, .078 + g, .07)), ((.138, 0, .900), .046 + g)) + both(((.03, -.004, .948), (.045, .050, .024)), ((.130, -.002, .914), (.034, .040, .026 + g)))
SLV = lambda g, w: both(((.146, 0, .900), .046 + g), ((.211, -.018, .712), .041 + g), ((.172, .168, .752), w))
CUT = [((0, 0, .972), (0, 0, 1))]; HEM = [((0, 0, .535), (0, 0, -1))]
def collar(r, m, z=.972, rx=.062, ry=.058, tilt=.16):
    tube([(rx * math.cos(a * PI / 14), ry * math.sin(a * PI / 14) + .002, z - tilt * ry * math.sin(a * PI / 14)) for a in range(28)], r, m, seg=8, closed=True)


n = mark(); blue = mat("tee", rough=.95, color="#3b82f6"); D0 = V((.065, -.018, -.19)).normalized(); e = V((.146, 0, .900)) + D0 * .115
blob(TB(0), blue, 1900, .0085, 5, CUT + HEM); chest = BVH[-1]; blob(both(((.140, 0, .898), .047), ((.192, -.012, .765), .049)), blue, 800, .0085, 5, [(e, D0), (V((-e.x, e.y, e.z)), V((-D0.x, D0.y, D0.z)))]); collar(.0075, mat("tee_rib", "#2f6fd8", .95), .962, .064, .056)
w_ = mat("print", "#f7f4ea", .8); st = [(.030 * math.sin(i * PI / 5) * (1 if i % 2 == 0 else .45), .030 * math.cos(i * PI / 5) * (1 if i % 2 == 0 else .45)) for i in range(10)]
patch([(a, .84 + b) for a, b in st], .0025, w_, chest, cuts=1); piece("top-tshirt", n, TORSO + ARMS)

n = mark(); ind, ind2 = mat("hoodie", "#6366f1", .95), mat("hoodie_rib", "#4d50d0", .95); blob(TB(.010, .01) + SLV(.010, .037), ind, 2600, .009, 6, CUT + HEM); body_ = BVH[-1]
blob([a for a in chain(*[((.075 * math.cos(t), .062 * math.sin(t) - .012, .978 - .035 * max(0, math.sin(t)) + .012 * max(0, -math.sin(t))), (.026, .026, .024)) for t in [i * PI / 8 for i in range(17)]])] + chain(((-.045, -.085, .965), (.04, .03, .04)), ((0, -.105, .925), (.05, .028, .05)), ((.045, -.085, .965), (.04, .03, .04))), ind, 1200, .008, 4)
blob(chain(((-.06, on(-.06, .63, body_).y, .625), (.028, .012, .035)), ((.06, on(.06, .63, body_).y, .625), (.028, .012, .035))) + chain(((-.04, on(-.04, .67, body_).y, .672), (.02, .011, .02)), ((.04, on(.04, .67, body_).y, .672), (.02, .011, .02))), ind2, 400, .008, 3)
for s in (-1, 1):
    tube([on(s * .026, z, body_, eps=.007) for z in (.925, .90, .87, .845)], .0032, white, seg=6); sphere(.005, on(s * .026, .842, body_, eps=.007), white, (1, 1, 1.5), 8, 6)
for s in (-1, 1):
    w0 = V((s * .171, .172, .752)); blob(chain((w0 - V((s * -.006, .014, .002)), (.043, .014, .040)), (w0 + V((s * -.004, .014, .002)), (.037, .010, .034))), ind2, 260, .007, 2)
piece("top-hoodie", n, TORSO + ARMS)

n = mark(); sh = mat("shirt", "#e2e8f0", .8); sh2 = mat("shirt_trim", "#cbd5e1", .8); blob(TB(.003, .005) + SLV(.003, .033), sh, 2600, .0085, 5, CUT + HEM); t = BVH[-1]
tube([on(0, z, t, eps=-.001) for z in [.93 - i * .04 for i in range(10)]], .006, sh2, seg=6)
for i in range(6):
    dot(on(0, .905 - i * .062, t, eps=.004), .0052, mat("button", "#64748b", .4))
for s in (-1, 1):
    P = [(0, .060, .955), (s * .035, .052, .975), (s * .06, .015, .99), (s * .045, -.035, 1.0), (0, -.055, 1.0)]; Q = [(s * .030, .098, .915), (s * .068, .078, .935), (s * .084, .018, .965), (s * .062, -.055, .98), (0, -.078, .982)]
    bm = bmesh.new(); a, b = [bm.verts.new(p) for p in P], [bm.verts.new(p) for p in Q]; [bm.faces.new((a[i], a[i + 1], b[i + 1], b[i])) for i in range(4)]; bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=.005); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); lib._finish(bm, sh, (0, 0, 0), (0, 0, 0))
    w0 = V((s * .170, .172, .752)); blob(chain((w0 + V((s * .004, -.016, -.002)), (.035, .011, .032)), (w0 + V((s * -.004, .012, .002)), (.033, .010, .030))), sh2, 240, .007, 1)
p = on(.065, .845, t, eps=0); box((.052, .006, .055), (p.x, p.y, p.z), sh2, rot=(0, 0, -.45), bevel=.002, seg=1); piece("top-shirt", n, TORSO + ARMS)

n = mark(); le = mat("leather", "#20242b", .32, coat=.5); zipm = mat("zip", "#c9ccd2", .25, 1); blob(TB(.013, -.012) + SLV(.011, .037), le, 2800, .009, 5, CUT + [((0, 0, .555), (0, 0, -1))]); t = BVH[-1]
patch([(-.004, .76), (.004, .76), (.030, .84), (.044, .90), (.048, .945), (-.048, .945), (-.044, .90), (-.030, .84)], .009, white, t)
for s in (-1, 1):
    patch([(s * x, z) for x, z in ((.040, .945), (.034, .895), (.008, .775), (.030, .800), (.072, .868), (.056, .888), (.074, .910), (.066, .938))], .012, mat("leather_lapel", "#31363f", .3, coat=.5), t)
    tube([on(s * .05, .70, t, eps=.001), on(s * .085, .645, t, eps=.001)], .0032, zipm, seg=6); w0 = V((s * .171, .165, .752)); tube([w0 + V((.036 * math.cos(a * PI / 8), 0, .034 * math.sin(a * PI / 8))) for a in range(16)], .003, zipm, seg=5, closed=True)
tube([on(0, z, t, eps=.001) for z in (.765, .72, .68, .64, .60, .57)], .0036, zipm, seg=6); collar(.013, le, .966, .068, .060, .30); piece("top-leather-jacket", n, TORSO + ARMS)

# ---------- alt giysiler ----------
HP = lambda g: chain(((-.06, -.012, .552), (.092 + g, .106 + g, .070 + g * .5)), ((.06, -.012, .552), (.092 + g, .106 + g, .070 + g * .5))) + chain(((0, -.012, .555), (.135 + g, .100 + g, .05)), ((0, -.012, .60), (.128 + g, .092 + g, .03)))
LG = lambda g, w: both(((.08, .012, .552), (.079 + g, .078, .070 + g)), ((.105, .378, .537), (.060 + g, .062 + g, .060 + g)), ((.105, .392, .33), (.054 + g, .058 + g, .05)), ((.105, .408, .13), w))
def cuff(m, z, r, ry, k=.006):
    for s in (-1, 1):
        tube([(s * .105 + r * math.cos(a * PI / 9), .408 + ry * math.sin(a * PI / 9), z) for a in range(18)], k, m, seg=6, closed=True)


n = mark(); de, de2, thr = mat("denim", "#27488c", .9), mat("denim_cuff", "#5a7ab8", .9), mat("stitch", "#d99a4a", .8); blob(HP(0) + LG(0, (.048, .053, .03)), de, 2600, .009, 5, [((0, 0, .108), (0, 0, -1))])
cuff(de2, .118, .0465, .0515, .009); tube([(.131 * math.cos(a * PI / 14), .094 * math.sin(a * PI / 14) - .012, .606) for a in range(28)], .010, mat("belt", "#5a3a22", .5), seg=8, closed=True); box((.036, .010, .026), (0, .086, .606), zipm, bevel=.004)
for s in (-1, 1):
    tube([BVH[-1].ray_cast(V((s * .6, y, z)), V((-s, 0, 0)))[0] for y, z in ((.06, .55), (.14, .548), (.22, .545), (.30, .541), (.36, .537))], .0016, thr, seg=5)
piece("bottom-jeans", n, LEGS + ["hips"])
n = mark(); so, so2 = mat("shorts", "#64748b", .95), mat("shorts_stripe", "#f1f5f9", .9); blob(HP(.002) + both(((.08, .012, .552), (.083, .08, .072)), ((.100, .30, .541), (.072, .07, .068))), so, 1700, .009, 5, [((0, .318, 0), (0, 1, 0))])
for s in (-1, 1):
    for d in (.0, .013):
        tube([BVH[-1].ray_cast(V((s * .6, y, .552 - d)), V((-s, 0, 0)))[0] for y in (.06, .12, .18, .24, .30)], .003, so2, seg=5)
piece("bottom-shorts", n, LEGS + ["hips"])
n = mark(); ca, ca2 = mat("cargo", "#4d6b24", .95), mat("cargo_flap", "#3d561b", .95); blob(HP(.004) + LG(.006, (.052, .056, .03)), ca, 2600, .009, 5, [((0, 0, .115), (0, 0, -1))]); cuff(ca2, .125, .047, .051, .010); tube([(.137 * math.cos(a * PI / 14), .101 * math.sin(a * PI / 14) - .012, .606) for a in range(28)], .010, ca2, seg=8, closed=True)
for s in (-1, 1):
    x = BVH[-1].ray_cast(V((s * .6, .22, .545)), V((-s, 0, 0)))[0].x; box((.024, .105, .075), (x, .22, .540), ca, bevel=.008, seg=2); box((.030, .110, .026), (x, .22, .570), ca2, bevel=.006, seg=2); dot((x + s * .015, .22, .565), .005, gold, (s, 0, 0))
piece("bottom-cargo", n, LEGS + ["hips"])


# ---------- ayakkabılar ----------
def sneakers(up, sole, acc, lace):
    blob(both(((.105, .385, .062), (.043, .045, .045)), ((.108, .46, .05), (.045, .05, .038)), ((.112, .54, .036), (.044, .042, .026))) + both(((.105, .392, .10), (.043, .046, .02)), ((.105, .392, .07), (.043, .046, .03))), up, 1300, .0075, 3, [((0, 0, .018), (0, 0, -1)), ((0, 0, .113), (0, 0, 1))]); t = BVH[-1]
    blob(both(((.105, .385, .016), (.049, .051, .015)), ((.108, .46, .016), (.050, .05, .015)), ((.112, .545, .017), (.048, .047, .014))), sole, 700, .0075, 2, [((0, 0, .003), (0, 0, -1))])
    for s in (-1, 1):
        for i in range(4):
            y = .445 + i * .018; P = [t.ray_cast(V((s * .109 + dx, y, .4)), V((0, 0, -1)))[0] + V((0, 0, .002)) for dx in (-.02, -.01, 0, .01, .02)]; tube(P, .0026, lace, seg=5)
        P = [t.ray_cast(V((s * .4, y, z)), V((-s, 0, 0)))[0] for y, z in ((.40, .055), (.435, .045), (.47, .052), (.49, .06))]; tube(P, .004, acc, seg=6)
        tube([(s * .105 + .042 * math.cos(a * PI / 8), .392 + .045 * math.sin(a * PI / 8), .111) for a in range(16)], .006, acc, seg=6, closed=True)


n = mark(); sneakers(mat("sneaker", "#f8fafc", .6), white, mat("sneaker_accent", "#3b82f6", .6), mat("lace", "#dbe2ea", .9)); piece("shoes-sneakers", n, LEGS)
n = mark(); sneakers(gold, mat("glow_sole", "#fff0c2", .4, emit=1.6), mat("gold2", "#fff1c9", .2, 1), white); piece("shoes-gold-sneakers", n, LEGS)
n = mark(); bo = mat("boot", "#78420f", .55, coat=.2); blob(both(((.105, .388, .07), (.047, .049, .05)), ((.108, .46, .055), (.048, .052, .042)), ((.112, .54, .042), (.048, .045, .031))) + both(((.105, .402, .18), (.067, .070, .03)), ((.105, .400, .115), (.068, .070, .034)), ((.105, .392, .07), (.048, .052, .04))), bo, 1400, .008, 3, [((0, 0, .02), (0, 0, -1)), ((0, 0, .195), (0, 0, 1))]); t = BVH[-1]
blob(both(((.105, .385, .017), (.053, .055, .017)), ((.108, .46, .016), (.053, .05, .016)), ((.112, .547, .017), (.051, .05, .016))), black, 700, .008, 2, [((0, 0, .003), (0, 0, -1))])
for s in (-1, 1):
    tube([(s * .105 + .064 * math.cos(a * PI / 9), .402 + .067 * math.sin(a * PI / 9), .192) for a in range(18)], .009, mat("boot_lining", "#e6cda0", 1), seg=6, closed=True)
    for i in range(4):
        z = .115 + i * .02; tube([on(s * .105 + dx, z, t, eps=.001) for dx in (-.02, -.01, 0, .01, .02)], .0028, mat("boot_lace", "#f0c65a", .8), seg=5)
piece("shoes-boots", n, LEGS)

# ---------- aksesuar ----------
n = mark(); fr = mat("frame", "#14161a", .25, coat=.8); zg = HC.z + .004; yg = on(.041, zg, face).y + .016
for s in (-1, 1):
    tube([(s * .043 + .029 * math.copysign(abs(math.cos(a)) ** .75, math.cos(a)), yg - .25 * abs(.029 * math.cos(a) * s + .0) * .0 - (.006 if s * math.cos(a) > .5 else 0), zg + .0255 * math.copysign(abs(math.sin(a)) ** .75, math.sin(a))) for a in [i * PI / 12 for i in range(24)]], .0032, fr, seg=8, closed=True)
    cyl(.026, .001, (s * .043, yg - .001, zg), mat("lens", "#dff1fa", .05, alpha=.12), seg=24, rot=(PI / 2, 0, 0), bevel=0); tube([(s * .073, yg - .007, zg + .008), (s * .1, yg - .03, zg + .010), (s * .116, .02, zg + .010), (s * .117, -.01, zg + .006)], .0028, fr, seg=6)
tube([(-.014, yg, zg + .004), (0, yg + .004, zg + .009), (.014, yg, zg + .004)], .003, fr, seg=6); piece("acc-glasses", n, HEAD)
n = mark(); red, red2 = mat("cap", "#ef4444", .9), mat("cap2", "#c92f2f", .9); cc = HC + V((0, -.008, .052)); blob(chain((cc, (.138, .146, .122)), (cc + V((0, 0, -.004)), (.138, .146, .11))), red, 1300, .008, 3, [((0, 0, HC.z + .058), (0, -.10, -1))]); t = BVH[-1]
blob(chain((HC + V((-.05, .112, .064)), (.04, .02, .006)), (HC + V((-.04, .185, .048)), (.04, .028, .005))) + chain((HC + V((.05, .112, .064)), (.04, .02, .006)), (HC + V((.04, .185, .048)), (.04, .028, .005))) + chain((HC + V((-.045, .118, .064)), (.04, .02, .006)), (HC + V((.045, .118, .064)), (.04, .02, .006))) + chain((HC + V((-.04, .185, .048)), (.04, .028, .005)), (HC + V((.04, .185, .048)), (.04, .028, .005))) + chain((HC + V((-.045, .148, .056)), (.04, .03, .0055)), (HC + V((.045, .148, .056)), (.04, .03, .0055))), red2, 700, .0055, 1)
sphere(.010, t.ray_cast(V((0, cc.y, 2)), V((0, 0, -1)))[0], red2, (1, 1, .6), 12, 8)
for i in range(3):
    a0 = i * PI / 3 + PI / 6; tube([t.ray_cast(cc + V((math.cos(a0) * math.cos(b), math.sin(a0) * math.cos(b), math.sin(b))) * .5, -V((math.cos(a0) * math.cos(b), math.sin(a0) * math.cos(b), math.sin(b))))[0] for b in [.25 + j * (PI - .5) / 14 for j in range(15)]], .0016, red2, seg=5)
p = on(0, HC.z + .105, t, eps=.0); n2 = mark(); text("E", .04, (0, 0, 0), white, depth=.005, res=2)
for ob in lib._parts[n2:]:
    ob.data.transform(Matrix.Translation(p + V((0, .001, 0))) @ Matrix.Rotation(-.38, 4, "X").inverted() @ Matrix.Rotation(PI, 4, "Z"))
piece("acc-cap", n, HEAD)
n = mark(); sky, navy = mat("hp", "#38bdf8", .35, .3, coat=.5), mat("hp_pad", "#0f172a", .7); o = HC + V((0, -.012, .0))
tube([o + V((.132 * math.cos(a), 0, .160 * math.sin(a) + .010)) for a in [i * PI / 18 for i in range(19)]], .009, sky, seg=10); tube([o + V((.124 * math.cos(a), 0, .150 * math.sin(a) + .010)) for a in [.6 + i * (PI - 1.2) / 12 for i in range(13)]], .010, navy, seg=8)
for s in (-1, 1):
    q = o + V((s * .112, 0, -.002)); r = (0, s * PI / 2, 0); lathe([(0, 0), (.036, 0), (.042, .006), (.042, .016), (.036, .022), (0, .022)], q, navy, 24, r); lathe([(.037, .020), (.039, .026), (.034, .038), (0, .041)], q, sky, 24, r); lathe([(.016, .040), (.016, .0425), (0, .0425)], q, white, 18, r)
piece("acc-headphones", n, HEAD)
n = mark(); wc = V((-.178, .155, .749)); ax = V((-.05, .21, .045)).normalized() * 1; ax = V((.05, .21, .045)).normalized(); Q = ax.to_track_quat("Z", "Y"); M_ = Matrix.Translation(wc) @ Q.to_matrix().to_4x4(); up = (Q.inverted() @ V((0, 0, 1))); th = math.atan2(up.y, up.x)
for r, m, k in ((.0375, mat("strap", "#5a3a22", .6), .009),):
    tube([M_ @ V((r * 1.06 * math.cos(a), r * math.sin(a), dz)) for dz in (0,) for a in [i * PI / 12 for i in range(24)]], k, m, seg=8, closed=True)
n2 = mark(); cyl(.0185, .009, (0, 0, 0), gold, seg=28, bevel=.002); cyl(.0155, .0015, (0, 0, .0085), mat("dial", "#f7f4ea", .3, coat=.8), seg=24, bevel=0); box((.0016, .011, .001), (0, .004, .0105), black, bevel=0); box((.008, .0016, .001), (.003, 0, .0105), black, bevel=0)
for ob in lib._parts[n2:]:
    d = M_.to_3x3() @ V((math.cos(th), math.sin(th), 0)); ob.data.transform(Matrix.Translation(wc + d * .044) @ d.to_track_quat("Z", "Y").to_matrix().to_4x4())
piece("acc-watch", n, ["forearm_L"])
n = mark(); cz = HC.z + .106; N = 40; bm = bmesh.new(); ring = [[], []]
for i in range(N):
    a = 2 * PI * i / N; w = abs(((i / N * 8) % 1) - .5) * 2; z1 = .032 + .042 * w ** 1.4; c, s_ = math.cos(a), math.sin(a); ring[0].append(bm.verts.new((.083 * c, .087 * s_ - .014, cz))); ring[1].append(bm.verts.new((.094 * c, .098 * s_ - .014, cz + z1)))
for i in range(N):
    j = (i + 1) % N; bm.faces.new((ring[0][i], ring[0][j], ring[1][j], ring[1][i]))
bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=.005); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); lib._finish(bm, gold, (0, 0, 0), (0, 0, 0), smooth=40)
for z, r in ((.004, .0), (.020, .003)):
    tube([((.0845 + r) * math.cos(a * PI / 16), (.0885 + r) * math.sin(a * PI / 16) - .014, cz + z) for a in range(32)], .004, gold, seg=6, closed=True)
for i in range(8):
    a = 2 * PI * i / 8; c, s_ = math.cos(a), math.sin(a); sphere(.0062, (.0945 * c, .0985 * s_ - .014, cz + .078), gold, seg=10, rings=6); b = a + PI / 8; sphere(.0065, (.0885 * math.cos(b), .0925 * math.sin(b) - .014, cz + .012), mat(("ruby", "sapphire")[i % 2], ("#d0203a", "#2a6fe0")[i % 2], .1, coat=1), seg=10, rings=6)
piece("acc-crown", n, HEAD)

for m_ in lib._mats.values():      # tek yüzlü: 1P kamera kafanın içindeyken yüz ve saç görüşü kapatmaz
    m_.use_backface_culling = True

# ---------- iskelet + ağırlıklar ----------
ad = bpy.data.armatures.new("rig"); rig = bpy.data.objects.new("avatar", ad); sc = bpy.context.scene; sc.collection.objects.link(rig); bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode="EDIT")
for b, (pa, h0, t0, _) in BONES.items():
    e = ad.edit_bones.new(b); e.head, e.tail = h0, t0
    if pa:
        e.parent = ad.edit_bones[pa]
bpy.ops.object.mode_set(mode="OBJECT")
REP = {}
for name, L in PARTS.items():
    for ob, bones in L:
        co = np.array([v.co[:] for v in ob.data.vertices]); W = np.zeros((len(co), len(bones)))
        for j, b in enumerate(bones):
            _, a, c, r = BONES[b]; a, c = np.array(a), np.array(c); t = np.clip(((co - a) @ (c - a)) / ((c - a) @ (c - a)), 0, 1); d = np.linalg.norm(co - a - t[:, None] * (c - a), axis=1); W[:, j] = 1 / (np.maximum(0, d - r) + .012) ** 4
            if b[-2:] in ("_L", "_R"):
                W[:, j] *= np.where((co[:, 0] < 0) == (b[-1] == "L"), 1, 0)
        if bones == HEAD:                        # yüz ve saç tek parça döner; yalnız boyun yumuşak geçer
            k = np.clip((co[:, 2] - .985) / .05, 0, 1); k = np.where(np.hypot(co[:, 0], co[:, 1]) > .06, 1, k); W = np.stack([1 - k, k], 1)
        W[W < np.sort(W, 1)[:, -min(4, W.shape[1])][:, None]] = 0; W /= W.sum(1, keepdims=True)
        for j, b in enumerate(bones):
            g = ob.vertex_groups.new(name=b)
            for i in np.nonzero(W[:, j] > .004)[0]:
                g.add([int(i)], float(W[i, j]), "REPLACE")
    obs = [o for o, _ in L]
    with bpy.context.temp_override(active_object=obs[0], selected_editable_objects=obs, selected_objects=obs):
        bpy.ops.object.join()
    ob = obs[0]; ob.name = name; ob.data.name = "mesh-" + name;      # three çok malzemeli mesh'i <mesh>_1.. diye böler: önek kıyafet öneki olmamalı
    ob.parent = rig; ob.modifiers.new("a", "ARMATURE").object = rig; REP[name] = sum(len(p.vertices) - 2 for p in ob.data.polygons)

# ---------- animasyon (armatür uzayında eksen-açı, derece) ----------
sc.render.fps = 24
for pb in rig.pose.bones:
    pb.rotation_mode = "QUATERNION"


def clip(name, frames, pose):
    act = bpy.data.actions.new(name); rig.animation_data_create(); rig.animation_data.action = act; prev = {}
    for f in frames:
        P = pose(2 * PI * f / frames[-1])
        for b in BONES:
            q = Quaternion()
            for ax, deg in P.get(b, ()):
                q = Quaternion({"x": (1, 0, 0), "y": (0, 1, 0), "z": (0, 0, 1)}[ax], math.radians(deg)) @ q
            R = ad.bones[b].matrix_local.to_quaternion(); q = R.inverted() @ q @ R; pb = rig.pose.bones[b]
            if b in prev and prev[b].dot(q) < 0:
                q.negate()
            prev[b] = q; pb.rotation_quaternion = q; pb.keyframe_insert("rotation_quaternion", frame=f)
    rig.animation_data.action = None; tr = rig.animation_data.nla_tracks.new(); tr.name = name; st = tr.strips.new(name, 0, act); st.name = name; tr.mute = True


sin = math.sin
def rest(b=0., h=0.):
    P = {"spine": [("x", -1 - b)], "chest": [("x", -1.2 - 1.3 * b)], "neck": [("x", 1 + b)], "head": [("x", .8 + b + h)]}
    for s, n in ((1, "L"), (-1, "R")):
        P |= {f"upperarm_{n}": [("x", -2 + 1.5 * b)], f"forearm_{n}": [("x", -36 + 1.2 * b), ("z", s * -3)], f"hand_{n}": [("x", 30)]}
    return P


def idle(t):
    P = rest(sin(2 * t)); P["head"] += [("z", 7 * sin(t)), ("y", 1.8 * sin(t + .8)), ("x", 1.5 * sin(2 * t + 1))]; P["hips"] = [("y", .7 * sin(t))]; P["spine"] += [("y", -.6 * sin(t))]; return P


def typing(t):
    P = {"spine": [("x", -3)], "chest": [("x", -4 - .5 * sin(t))], "neck": [("x", -4)], "head": [("x", -7 + 1.5 * sin(2 * t)), ("z", 3 * sin(t))]}
    for s, n, o in ((1, "L", 0), (-1, "R", 1.9)):
        k = .6 * sin(4 * t + o) + .4 * sin(7 * t + 2 * o); P |= {f"upperarm_{n}": [("x", 9 + .8 * k)], f"forearm_{n}": [("x", 3 + 2.2 * k), ("z", s * -(5 + 2.5 * sin(2 * t + o)))], f"hand_{n}": [("x", -5 + 8 * k), ("z", s * 3 * sin(3 * t + o))]}
    return P


clip("idle", range(0, 145, 8), idle); clip("typing", range(0, 73, 2), typing); clip("sit", (0, 24), lambda t: rest())
for pb in rig.pose.bones:
    pb.rotation_quaternion = Quaternion()
out = MODELS / "avatar/avatar.glb"; out.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(out), export_format="GLB", export_yup=True, export_apply=False, export_skins=True, export_animations=True, export_animation_mode="NLA_TRACKS", export_force_sampling=True, export_frame_step=2, export_optimize_animation_size=True, export_def_bones=False, export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6)
print("AVATAR", out.stat().st_size // 1024, "KB", REP, sum(REP.values()))
