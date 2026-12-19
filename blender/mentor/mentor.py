"""Mentor baykuş (özgün tasarım) -> public/models/mentor.glb, çocuk modu -> mentor-cute.glb
Yolları src/three/MentorCharacter.tsx belirler. Ön yüz -Y (glTF +Z), taban z = 0. Klipler: idle, talk, point.
Çalıştır: blender -b --factory-startup --python blender/mentor/mentor.py [-- --renders]"""
import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from lib import *
import lib
from mathutils import Quaternion

V, sin, cos = Vector, math.sin, math.cos
ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
LOOK = {
    "mentor": dict(back=("#5b3d28", "#6d4a31", "#7d5839"), belly=("#ead9b8", "#dcc49a"), disc="#f3e7cf", rim="#4a2f1f", iris="#e79a1c", beak="#d98a2b", foot="#c98336",
                   cap="#1f2a44", tassel="#d9a93c", bow="#8f2f2c", books=("#27463a", "#7a2c27", "#2c3f63"), head=1., eye=.047, body=1.),
    "mentor-cute": dict(back=("#e77fb0", "#f093bd", "#f5a9ca"), belly=("#fff3dc", "#ffe6c2"), disc="#fffaf0", rim="#c95f95", iris="#39a7d8", beak="#ffb32e", foot="#ffa53a",
                        cap="#5b4bc4", tassel="#ffd447", bow="#37b79a", books=("#37b79a", "#ffbf3f", "#6c63d9"), head=1.17, eye=.062, body=.9),
}


def feather_tex(color, seed):
    """u enine, v boyuna: orta sap + çapraz tüy telleri."""
    n = 128; y, x = np.mgrid[0:n, 0:n] / n; d = np.abs(x - .5); w = np.sin((y * 1.0 + d * 1.3) * 2 * PI * 15); r = noise(n, 1.4, seed)
    h = .5 + .28 * w + .22 * (r - .5); shaft = np.exp(-(d / .025) ** 2); h = h + shaft * .5
    k = .86 + .12 * h + .14 * (y - .5) + .1 * (r - .5)
    a = rgb(color) * k[..., None]; a = a + (shaft * .12)[..., None]
    return tex(np.clip(a, 0, 1), nor_from(h, 1.2), np.clip(.8 - .12 * h, .4, 1), (f"tuy{color[1:]}",))


def feather(p, n, down, l, w, m, lift=.22, curl=.25):
    """p: kök, n: yüzey normali, down: uç yönü. 3 sütun x 4 satır, hafif kavisli."""
    n = V(n).normalized(); down = V(down); down = (down - n * down.dot(n)).normalized(); s = n.cross(down); bm = bmesh.new(); uv = bm.loops.layers.uv.verify(); R = []; U = {}
    for t, k in ((0, .55), (.4, 1), (.75, .86), (1, .0)):
        c = V(p) + down * l * t + n * l * (lift * t - curl * t * t)
        row = [(-1, 0), (0, .10), (1, 0)] if k else [(0, 0)]; vs = []
        for a, b in row:
            v = bm.verts.new(c + s * a * w / 2 * k + n * b * w); vs.append(v); U[v] = (.5 + a * .5 * k, t)
        R.append(vs)
    for a, b in zip(R, R[1:]):
        for i in range(2):
            f = (a[i], a[i + 1], b[i + 1], b[i]) if len(b) == 3 else (a[i], a[i + 1], b[0]); F = bm.faces.new(f)
            F.normal_update()
            if F.normal.dot(n) < 0:
                F.normal_flip()
            for q in F.loops:
                q[uv].uv = U[q.vert]
    return lib._finish(bm, m, (0, 0, 0), (0, 0, 0), uv=None, smooth=80)


def egg(c, r, z):
    """Elipsoit: yükseklik oranı z(-1..1) için halka yarıçapları."""
    k = math.sqrt(max(0, 1 - z * z)); return r[0] * k, r[1] * k, c[2] + r[2] * z


def coat(c, r, rows, l, w, pick, zlo=-.92, zhi=.93, skip=None):
    """Elipsoidi alttan üste bindirmeli tüyle kaplar."""
    rnd = random.Random(7)
    for i in range(rows):
        z = zlo + (zhi - zlo) * i / (rows - 1); a, b, zz = egg(c, r, z); cnt = max(5, int(2 * PI * (a + b) / 2 / (w * .68)))
        for j in range(cnt):
            t = 2 * PI * (j + .5 * (i % 2)) / cnt + rnd.uniform(-.04, .04); p = V((c[0] + a * sin(t), c[1] - b * cos(t), zz))
            if skip and skip(p, t):
                continue
            q = p - V(c); n = V((q.x / r[0] ** 2, q.y / r[1] ** 2, q.z / r[2] ** 2)).normalized()
            feather(p, n, (0, 0, -1), l * rnd.uniform(.9, 1.1), w, pick(t, z, rnd))


def build(name):
    reset(); L = LOOK[name]; cute = name != "mentor"; bone = {}
    back = [mat(f"back{i}", tex=feather_tex(c, i + 1)) for i, c in enumerate(L["back"])]; belly = [mat(f"belly{i}", tex=feather_tex(c, i + 5)) for i, c in enumerate(L["belly"])]
    disc, rim = mat("disc", tex=feather_tex(L["disc"], 9)), mat("rim", tex=feather_tex(L["rim"], 10)); under = mat("under", L["back"][0], .9)
    beak, foot, claw = mat("beak", L["beak"], .35, coat=.4), mat("foot", L["foot"], .6), mat("claw", "#2b2320", .35)
    white, iris, black = mat("eyew", "#fdfaf2", .15, coat=1), mat("iris", L["iris"], .12, coat=1), mat("pupil", "#0d0a09", .05, coat=1, plain=True); spark = mat("spark", "#ffffff", .2, emit=1.)
    brass = mat("brass", "#c99a45", .25, 1); cap, gold = mat("cap", tex=tex_fabric(L["cap"], 4), rough=.85, scale=.12), mat("tassel", L["tassel"], .6); bow = mat("bow", tex=tex_fabric(L["bow"], 6), rough=.7, scale=.1); page = mat("page", "#efe5cc", .85)

    def to(b, since):
        for o in lib._parts[since:]:
            g = o.vertex_groups.new(name=b); g.add(range(len(o.data.vertices)), 1., "REPLACE")

    # kitap yığını: kaide
    n = mark(); z = 0
    for i, (c, (w, d, h), a) in enumerate(zip(L["books"], ((.44, .34, .075), (.40, .31, .06), (.36, .28, .055)), (.12, -.16, .07))):
        m = mat(f"book{i}", tex=tex_leather(c), rough=.5, scale=.3); k = mark()
        box((w - .012, d - .012, h - .014), (.004, .0, h / 2), page, bevel=.002)
        for zz in (.005, h - .005):
            box((w, d, .010), (0, 0, zz), m, bevel=.003)
        box((.012, d, h), (-w / 2 + .004, 0, h / 2), m, bevel=.005)
        for yy in (-.36, .36):
            box((.004, .010, h * .96), (-w / 2 - .002, yy * d, h / 2), brass, bevel=.001)
        for ob in lib._parts[k:]:
            ob.data.transform(Matrix.Translation((0, 0, z)) @ Matrix.Rotation(a, 4, "Z"))
        z += h
    top = z
    for s in (-1, 1):                                       # ayak
        for a in (-.5, 0, .5):
            x, y = s * .075, -.045; e = V((x + sin(a) * .07, y - cos(a) * .075, top + .011)); tube([(x, y, top + .03), ((x + e.x) / 2, (y + e.y) / 2, top + .026), e], .0125, foot, seg=8); sphere(.013, e, foot, seg=10, rings=6)
            f = V((sin(a), -cos(a), 0)); tube([e + f * .006, e + f * .02 + V((0, 0, .001)), e + f * .03 - V((0, 0, .008))], .005, claw, seg=6)
    to("root", n)

    # gövde
    k = L["body"]; R = (.172 * k, .155 * k, .235 * k); C = (0, 0, top + .012 + R[2]); n = mark()
    sphere(1, C, under, (R[0] * .97, R[1] * .97, R[2] * .98), 28, 18)
    front = lambda t: abs((t + PI) % (2 * PI) - PI)
    coat(C, R, 13, .078, .056, lambda t, zz, r: (belly[1] if r.random() < .28 else belly[0]) if front(t) < .95 - .25 * max(0, zz) else r.choice(back), skip=lambda p, t: p.z > C[2] + R[2] * .86)
    for i in range(5):                                      # kuyruk
        a = (i - 2) * .2; feather((sin(a) * .06, R[1] * .72, C[2] - R[2] * .5), (sin(a), 1, .35), (sin(a) * .9, .35, -1), .20, .07, back[i % 3], .05, .1)
    to("body", n)

    # kafa
    h = L["head"]; HR = (.168 * h, .145 * h, .138 * h); HC = V((0, -.008, C[2] + R[2] * .80 + HR[2] * .62)); n = mark()
    sphere(1, HC, under, (HR[0] * .97, HR[1] * .97, HR[2] * .97), 28, 18)
    ex, er = .068 * h, L["eye"]; EZ = HC.z + .012 * h
    fy = lambda x, z: HC.y - HR[1] * math.sqrt(max(0, 1 - (x / HR[0]) ** 2 - ((z - HC.z) / HR[2]) ** 2))
    ed = lambda p: min(math.hypot(p.x - s * ex, p.z - EZ) for s in (-1, 1)) if p.y < HC.y else 9
    coat(HC, HR, 11, .058, .044, lambda t, zz, r: r.choice(back), zlo=-.8, zhi=.97, skip=lambda p, t: ed(p) < er * 1.45)
    E = {}
    for s, tag in ((1, "L"), (-1, "R")):
        c = V((s * ex, fy(s * ex, EZ) + er * .42, EZ)); E[tag] = c; fn = V((s * .34, -1, .04)).normalized(); sx = fn.cross(V((0, 0, 1))).normalized(); up = sx.cross(fn)
        for ring, (r0, l, w, m, cnt) in enumerate(((er * 1.62, .030 * h, .026 * h, rim, 26), (er * 1.28, .042 * h, .026 * h, disc, 24), (er * .95, .036 * h, .022 * h, disc, 20))):      # yüz diski
            for i in range(cnt):
                a = 2 * PI * i / cnt; d = sx * cos(a) + up * sin(a); p = c + d * r0; p.y = fy(p.x, p.z) - .006 - .005 * ring
                if abs(p.x) > HR[0] * .93 or p.x * s < -.012:
                    continue
                feather(p, (fn + d * .25), d, l, w, m, .12, .2)
        sphere(er, c, white, (1, .8, 1), 24, 16)
        g = c + fn * er * .30; q = Quaternion(fn.cross(V((0, 0, 1))).normalized(), 0); rot = fn.to_track_quat("-Y", "Z").to_euler()
        sphere(er * .80, g, iris, (1, .72, 1), 24, 14, rot); sphere(er * .52, c + fn * er * .58, black, (1, .72, 1), 20, 12, rot)
        sphere(er * .13, c + fn * er * .96 + sx * -er * .0 + V((er * .2, 0, er * .24)), spark, (1, .5, 1), 10, 8); sphere(er * .06, c + fn * er * .97 + V((-er * .16, 0, -er * .16)), spark, (1, .5, 1), 8, 6)
        if not cute:                                        # yuvarlak gözlük
            gc = c + fn * er * 1.02; tube([gc + (sx * cos(2 * PI * i / 28) + up * sin(2 * PI * i / 28)) * er * 1.18 for i in range(28)], .0036, brass, seg=8, closed=True)
            tube([gc + V((s * er * 1.12, .004, er * .2)), gc + V((s * er * 1.5, .05, er * .3)), V((s * HR[0] * 1.02, HC.y + .02, EZ + er * .35))], .003, brass, seg=6)
        for i in range(7):                                  # kaş / kulak tüyü
            t = i / 6; p = V((s * (.030 + .085 * t) * h, 0, EZ + er * (1.15 + .35 * t))); p.y = fy(p.x, p.z) - .006; feather(p, (s * .2, -1, .5), (s * (.75 + .2 * t), -.1, .55 + .65 * t), (.045 + .042 * t) * h, .026 * h, back[0] if i % 2 else rim, .25, .15)
    if not cute:
        a, b = E["L"], E["R"]; y = min(a.y, b.y) - er * 1.0; tube([(ex - er * 1.12, y - .002, EZ + er * .25), (0, y - .012, EZ + er * .5), (-ex + er * 1.12, y - .002, EZ + er * .25)], .0036, brass, seg=8)
    else:                                                   # yanak
        blush = mat("blush", "#ff9db0", .9)
        for s in (-1, 1):
            p = V((s * .098 * h, 0, EZ - er * 1.35)); p.y = fy(p.x, p.z) - .014; sphere(.019, p, blush, (1.2, .35, .8), 14, 8)
    bz = EZ - er * .62; by = fy(0, bz) - .004
    lathe([(0, -.052), (.008, -.044), (.017, -.026), (.021, -.006), (.015, .012), (0, .022)], (0, by - .012, bz), beak, 16, (.30, 0, 0))
    # kep
    cz = HC.z + HR[2] * .80; lathe([(0, 0), (.088 * h, 0), (.092 * h, .006), (.086 * h, .045), (0, .05)], (0, HC.y + .006, cz), cap, 28); k = mark()
    box((.235 * h, .235 * h, .011), (0, 0, 0), cap, bevel=.003); cyl(.011, .008, (0, 0, .005), gold, seg=14)
    for ob in lib._parts[k:]:
        ob.data.transform(Matrix.Translation((0, HC.y + .006, cz + .053)) @ Matrix.Rotation(-.07, 4, "X") @ Matrix.Rotation(PI / 4, 4, "Z"))
    TA = V((.105 * h, HC.y - .065 * h, cz + .060)); tube([(0, HC.y + .006, cz + .068), (.05 * h, HC.y - .03 * h, cz + .066), TA], .0028, gold, seg=6); to("head", n)
    n = mark(); tube([TA, TA + V((.012, -.008, -.012)), TA + V((.014, -.010, -.055))], .0028, gold, seg=6); lathe([(0, 0), (.012, .001), (.008, .038), (.009, .046), (0, .052)], TA + V((.014, -.010, -.10)), gold, 12); to("tassel", n)
    n = mark(); lathe([(0, -.026), (.009, -.018), (.014, 0), (0, .006)], (0, by - .004, bz - .022), beak, 14, (.2, 0, 0)); to("jaw", n)
    for tag, c in E.items():                                # göz kapağı: yarım küre, dinlenirken üst-arkada
        n = mark(); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=22, v_segments=14, radius=er * 1.07); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -.0005], context="VERTS"); bmesh.ops.scale(bm, vec=(1, .9, 1), verts=bm.verts)
        lib._finish(bm, mat("lid", L["back"][1], .75), c, (-1.12 if cute else -.8, 0, 0), smooth=80); to("lid_" + tag, n)
    # papyon
    n = mark(); bp = V((0, C[1] - R[1] * .80 - .022, HC.z - HR[2] * .98)); sphere(.016, bp, bow, (1, .8, 1.1), 14, 10)
    for s in (-1, 1):
        bm = bmesh.new(); pts = [(0, -.008), (.030, -.026), (.056, -.030), (.060, 0), (.056, .030), (.030, .026), (0, .008)]; fr, bk = ([bm.verts.new((s * x, y + (.006 if x > .05 else 0), z)) for x, z in pts] for y in (-.011, .011))
        bm.faces.new(fr if s < 0 else fr[::-1]); bm.faces.new(bk[::-1] if s < 0 else bk)
        for i in range(7):
            j = (i + 1) % 7; bm.faces.new((fr[i], bk[i], bk[j], fr[j]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.004, segments=2, affect="EDGES", clamp_overlap=True); lib._finish(bm, bow, bp, (0, 0, 0))
    to("body", n)

    # kanat
    B = {"root": (None, (0, 0, 0), (0, 0, .1)), "body": ("root", (0, 0, top), (0, 0, C[2])), "head": ("body", (0, 0, HC.z - HR[2] * .75), HC), "jaw": ("head", (0, by + .012, bz - .016), (0, by - .03, bz - .03)), "tassel": ("head", TA, TA - V((0, 0, .08)))}
    for s, tag in ((1, "L"), (-1, "R")):
        sh = V((s * R[0] * .90, .0, C[2] + R[2] * .52)); wl = .30 * L["body"]; out_ = lambda t: V((sh.x + s * (.030 * sin(PI * min(1, t * 1.1)) + .012), sh.y + .02 * t, sh.z - wl * t)); n = mark()
        sphere(1, out_(.27), under, (.021, .064, wl * .34), 16, 12)
        rnd = random.Random(3)
        for t, l, cnt, w in ((.50, .13, 5, .046), (.34, .10, 6, .042), (.18, .09, 5, .042), (.03, .08, 4, .042)):
            for sd in (1, -1):
                for i in range(cnt):
                    f = (i / (cnt - 1) - .5) * 2; p = out_(t) + V((s * sd * .016 * (1 - .5 * f * f), f * .055, 0)); feather(p, (s * sd, f * .5, .1), (0, f * .18 + .1, -1), l, w, rnd.choice(back), .10, .12)
        to("wing_" + tag, n); n = mark()
        for i in range(6):                                  # telek: uçta açılır
            f = (i / 5 - .5) * 2; p = out_(.60) + V((s * .003 * i, f * .042, 0)); feather(p, (s, f * .3, 0), (0, f * .16 + .08, -1), wl * (.50 - .05 * abs(f)), .044, back[i % 3] if i % 2 else rim, .04, .06)
        to("tip_" + tag, n); B |= {f"wing_{tag}": ("body", sh, out_(.58)), f"tip_{tag}": (f"wing_{tag}", out_(.58), out_(1.05)), f"lid_{tag}": ("head", E[tag], E[tag] + V((0, -.05, 0)))}

    ob = merge(name); tris = sum(len(p.vertices) - 2 for p in ob.data.polygons); lib.bake_ao([ob], 512, dist=.25)
    ad = bpy.data.armatures.new("rig"); rig = bpy.data.objects.new("mentor", ad); sc = bpy.context.scene; sc.collection.objects.link(rig); bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode="EDIT")
    for b, (pa, h0, t0) in B.items():
        e = ad.edit_bones.new(b); e.head, e.tail = h0, t0
        if pa:
            e.parent = ad.edit_bones[pa]
    bpy.ops.object.mode_set(mode="OBJECT"); assert {g.name for g in ob.vertex_groups} == set(B), [g.name for g in ob.vertex_groups]
    ob.name = "owl"; ob.parent = rig; ob.modifiers.new("a", "ARMATURE").object = rig; sc.render.fps = 24
    for pb in rig.pose.bones:
        pb.rotation_mode = "QUATERNION"

    def clip(nm, last, pose, step=2):
        act = bpy.data.actions.new(nm); rig.animation_data_create(); rig.animation_data.action = act; prev = {}
        for f in range(0, last + 1, step):
            P = pose(f / last)
            for b in B:
                q = Quaternion()
                for ax, deg in P.get(b, ()):
                    q = Quaternion({"x": (1, 0, 0), "y": (0, 1, 0), "z": (0, 0, 1)}[ax], math.radians(deg)) @ q
                M = ad.bones[b].matrix_local.to_quaternion(); q = M.inverted() @ q @ M
                if b in prev and prev[b].dot(q) < 0:
                    q.negate()
                prev[b] = q; pb = rig.pose.bones[b]; pb.rotation_quaternion = q; pb.keyframe_insert("rotation_quaternion", frame=f)
        rig.animation_data.action = None; tr = rig.animation_data.nla_tracks.new(); tr.name = nm; st = tr.strips.new(nm, 0, act); st.name = nm; tr.mute = True

    T = 2 * PI; live = 1.5 if cute else 1.
    blink = lambda t, *at: max(max(0, 1 - abs(t - a) / .022) for a in at)
    ease = lambda x: (lambda x: x * x * (3 - 2 * x))(min(1, max(0, x)))
    def base(t, bl=0., w=0.):
        lid = (116 if cute else 98) * bl; P = {"lid_L": [("x", lid)], "lid_R": [("x", lid)]}
        for s, g in ((1, "L"), (-1, "R")):
            P["wing_" + g] = [("y", -s * (3 + w))]; P["tip_" + g] = [("y", s * 1.5)]
        return P

    def idle(t):
        b = sin(3 * T * t); P = base(t, blink(t, .18, .55, .60, .86), 1.6 * b * live); P["body"] = [("x", .7 * b), ("y", .9 * live * sin(T * t))]
        P["head"] = [("z", 16 * sin(T * t) ** 3), ("y", 5 * live * sin(T * t + .9)), ("x", 1.2 * sin(2 * T * t))]; P["tassel"] = [("y", 5 * sin(3 * T * t + 1)), ("x", 4 * sin(2 * T * t))]; return P

    def talk(t):
        o = abs(sin(5 * T * t)) * (.55 + .45 * sin(2 * T * t + .6) ** 2); P = base(t, blink(t, .45)); P["jaw"] = [("x", 24 * o)]; P["body"] = [("x", 1.5 * sin(2 * T * t)), ("y", 1.4 * live * sin(T * t))]
        P["head"] = [("x", 4 * sin(2 * T * t + .5) + 2 * o), ("z", 6 * sin(T * t)), ("y", 4 * live * sin(T * t + 1))]; P["tassel"] = [("y", 9 * sin(2 * T * t + 2)), ("x", 7 * sin(2 * T * t))]
        a = 17 + 13 * sin(2 * T * t); c = 10 + 8 * sin(T * t + 1); P["wing_L"] = [("y", -a), ("z", -18)]; P["wing_R"] = [("y", c), ("z", 10)]; P["tip_L"] = [("y", -10 - 9 * sin(2 * T * t - .7))]; P["tip_R"] = [("y", 6)]; return P

    def point(t):
        u = ease(t / .14) * (1 - ease((t - .84) / .15)); tap = sin(T * 4 * t) * u; P = base(t, blink(t, .10, .62)); P["wing_L"] = [("y", -(3 + (83 + 4 * tap) * u)), ("z", -38 * u)]; P["tip_L"] = [("y", 1.5 - 8 * u - 5 * tap)]
        P["body"] = [("y", 4 * u), ("z", 6 * u)]; P["head"] = [("z", 26 * u), ("y", -6 * u), ("x", 2 * tap)]; P["jaw"] = [("x", 14 * abs(sin(T * 3.5 * t)) * u)]; P["wing_R"] = [("y", 3 + 5 * u)]; P["tassel"] = [("y", -8 * u + 5 * tap)]; return P

    clips = {"idle": (144, idle), "talk": (48, talk), "point": (76, point)}
    for nm, (last, fn) in clips.items():
        clip(nm, last, fn)
    for pb in rig.pose.bones:
        pb.rotation_quaternion = Quaternion()
    out = MODELS / f"{name}.glb"
    bpy.ops.export_scene.gltf(filepath=str(out), export_format="GLB", export_yup=True, export_apply=False, export_skins=True, export_animations=True, export_animation_mode="NLA_TRACKS", export_force_sampling=True, export_frame_step=2, export_optimize_animation_size=True,
                              export_image_format="WEBP", export_image_quality=80, export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6)
    print("MENTOR", name, out.stat().st_size // 1024, "KB", tris, "üçgen", "boy", round(max(v.co.z for v in ob.data.vertices), 3))


for nm in LOOK:
    build(nm)
