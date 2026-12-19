"""Ortak Blender araçları. Yazım ekseni Blender'dır: +Z yukarı, arka duvar +Y, eşyanın önü -Y.
Dışa aktarımda glTF'e döner: (x, y, z) -> (x, z, -y)."""
import bpy, bmesh, json, math, random
import numpy as np
from mathutils import Matrix, Vector, Euler
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MODELS = ROOT / "public/models"
SLOTS = ROOT / "blender/slots"
PI = math.pi
_parts, _mats, _slots, _markers = [], {}, [], {}


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _parts.clear(); _mats.clear(); _slots.clear(); _markers.clear()
    random.seed(7)


# ---------- dokular (numpy, kenarları tekrarlanabilir) ----------
def rgb(h):
    h = h.lstrip("#")
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])


def linear(h):
    c = rgb(h)
    return tuple(np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)) + (1,)


def noise(n=512, power=1.6, seed=1, stretch=(1, 1)):
    f = np.fft.fft2(np.random.default_rng(seed).standard_normal((n, n)))
    y, x = np.meshgrid(np.fft.fftfreq(n) * n * stretch[1], np.fft.fftfreq(n) * n * stretch[0], indexing="ij")
    r = np.hypot(x, y); r[0, 0] = 1
    s = np.fft.ifft2(f / r ** power).real
    return (s - s.min()) / (s.max() - s.min())


def mix(a, b, t):
    return rgb(a) * (1 - t[..., None]) + rgb(b) * t[..., None]


def tex_wood(dark, light, seed=1, planks=0, n=512):
    """Damar u ekseni boyunca."""
    t = .55 * noise(n, 1.5, seed, (9, 1)) + .45 * noise(n, 1.0, seed + 1, (22, 1))
    t = np.clip((t - .5) * 2.1 + .5, 0, 1)
    if planks:
        rng, h = np.random.default_rng(seed), n // planks
        for i in range(planks):
            row = np.roll(t[i * h:(i + 1) * h], rng.integers(n), 1) * .75 + rng.uniform(0, .25)
            cut = rng.integers(n)
            row[:, cut:cut + 2] *= .25; row[:2] *= .25
            t[i * h:(i + 1) * h] = row
    return mix(dark, light, t)


def tex_plaster(color, seed=3, amount=.07, n=512):
    return np.clip(rgb(color) * (1 + (noise(n, 1.2, seed) - .5)[..., None] * amount * 2), 0, 1)


def tex_fabric(color, seed=5, n=256):
    y, x = np.mgrid[0:n, 0:n]
    w = .5 + .25 * np.sin(x * PI / 2) * np.cos(y * PI / 2) + (noise(n, .6, seed) - .5) * .5
    return np.clip(rgb(color) * (.82 + .3 * w[..., None]), 0, 1)


def tex_grid(c1, c2, grout=None, cells=2, n=512, seed=2):
    """Satranç/karo deseni; grout verilirse derz çizer."""
    y, x = np.mgrid[0:n, 0:n]; s = n // cells
    img = mix(c1, c2, (((x // s) + (y // s)) % 2).astype(float)) * (.94 + .12 * noise(n, 1.3, seed)[..., None])
    if grout:
        img[((x % s) < 4) | ((y % s) < 4)] = rgb(grout)
    return np.clip(img, 0, 1)


def tex_brick(c1, c2, grout, rows=8, cols=4, n=512, seed=4):
    rng, img = np.random.default_rng(seed), np.ones((n, n, 3)) * rgb(grout)
    h, w, nz = n // rows, n // cols, noise(n, 1.1, seed)
    for r in range(rows):
        for c in range(cols):
            ys = np.arange(r * h + 3, (r + 1) * h - 3)
            xs = (np.arange(c * w + 3, (c + 1) * w - 3) + (r % 2) * w // 2) % n
            base = mix(c1, c2, np.array(rng.random()))
            img[np.ix_(ys, xs)] = base * (.8 + .4 * nz[np.ix_(ys, xs)][..., None])
    return np.clip(img, 0, 1)


def image(name, arr):
    h, w = arr.shape[:2]
    im = bpy.data.images.new(name, w, h)
    im.pixels.foreach_set(np.dstack([arr, np.ones((h, w))]).astype(np.float32).ravel())
    im.pack()
    return im


# ---------- materyal ----------
def mat(name, color="#ffffff", rough=.6, metal=0., tex=None, scale=1., emit=0., alpha=1., coat=0., bump=0.):
    """tex: (h,w,3) sRGB dizi. scale: dokunun kapladığı metre. emit: ışıma gücü."""
    if name in _mats:
        return _mats[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt, b = m.node_tree, m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = linear(color)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    if tex is not None:
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = image(name, tex)
        nt.links.new(t.outputs[0], b.inputs["Base Color"])
        if emit:
            nt.links.new(t.outputs[0], b.inputs["Emission Color"])
        if bump:
            g = tex.mean(2)
            dx = (np.roll(g, -1, 1) - np.roll(g, 1, 1)) * bump
            dy = (np.roll(g, -1, 0) - np.roll(g, 1, 0)) * bump
            v = np.dstack([-dx, -dy, np.ones_like(g)])
            v /= np.linalg.norm(v, axis=2, keepdims=True)
            ni = nt.nodes.new("ShaderNodeTexImage"); ni.image = image(name + "_n", v * .5 + .5)
            ni.image.colorspace_settings.name = "Non-Color"
            nm = nt.nodes.new("ShaderNodeNormalMap")
            nt.links.new(ni.outputs[0], nm.inputs["Color"]); nt.links.new(nm.outputs[0], b.inputs["Normal"])
    elif emit:
        b.inputs["Emission Color"].default_value = linear(color)
    b.inputs["Emission Strength"].default_value = emit
    if alpha < 1:
        b.inputs["Alpha"].default_value = alpha
        m.surface_render_method = "BLENDED"
    m["uv"] = scale
    _mats[name] = m
    return m


# ---------- geometri ----------
def _finish(bm, material, loc, rot, uv="box", smooth=35):
    me = bpy.data.meshes.new("part")
    bm.normal_update()
    layer = bm.loops.layers.uv.verify()
    if uv == "box":
        s = material.get("uv", 1.)
        co = np.array([v.co[:] for v in bm.verts]); ext = np.ptp(co, axis=0)
        for f in bm.faces:
            k = max(range(3), key=lambda i: abs(f.normal[i]))
            a, b = sorted((i for i in range(3) if i != k), key=lambda i: -ext[i])
            for l in f.loops:
                l[layer].uv = (l.vert.co[a] / s, l.vert.co[b] / s)
    bm.to_mesh(me); bm.free()
    me.materials.append(material)
    me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(smooth))
    me.transform(Matrix.LocRotScale(Vector(loc), Euler(rot), None))
    ob = bpy.data.objects.new("part", me)
    bpy.context.scene.collection.objects.link(ob)
    _parts.append(ob)
    return ob


def box(size, loc, m, rot=(0, 0, 0), bevel=.004, seg=2):
    """loc kutunun merkezidir."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if bevel:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bevel, min(size) * .45), segments=seg,
                        profile=.5, affect="EDGES", clamp_overlap=True)
    return _finish(bm, m, loc, rot)


def lathe(profile, loc, m, seg=24, rot=(0, 0, 0), smooth=40):
    """profile: [(r, z)] alttan üste. r=0 uçlar kapanır."""
    bm, rings = bmesh.new(), []
    for r, z in profile:
        rings.append([bm.verts.new((0, 0, z))] if r < 1e-6 else
                     [bm.verts.new((r * math.cos(2 * PI * i / seg), r * math.sin(2 * PI * i / seg), z)) for i in range(seg)])
    for a, b in zip(rings, rings[1:]):
        for i in range(seg):
            j = (i + 1) % seg
            if len(a) == 1 and len(b) == 1:
                break
            bm.faces.new((a[0], b[j], b[i]) if len(a) == 1 else (a[i], a[j], b[0]) if len(b) == 1
                         else (a[i], a[j], b[j], b[i]))
    return _finish(bm, m, loc, rot, smooth=smooth)


def cyl(r, h, loc, m, r2=None, seg=24, rot=(0, 0, 0), bevel=.002):
    """loc tabanın ortasıdır; rot taban etrafında döner."""
    r2 = r if r2 is None else r2
    b = min(bevel, r * .4, r2 * .4, h * .4)
    return lathe([(0, 0), (r - b, 0), (r, b), (r2, h - b), (r2 - b, h), (0, h)], loc, m, seg, rot)


def sphere(r, loc, m, scale=(1, 1, 1), seg=16, rings=10, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=r)
    bmesh.ops.scale(bm, vec=scale, verts=bm.verts)
    return _finish(bm, m, loc, rot, smooth=80)


def tube(points, r, m, seg=8, closed=False):
    """Noktalardan geçen boru."""
    P = [Vector(p) for p in points]; n = len(P); bm = bmesh.new(); rings = []; up = None
    for i, p in enumerate(P):
        t = ((P[(i + 1) % n] - P[i - 1]) if closed or 0 < i < n - 1 else (P[1] - P[0] if i == 0 else P[-1] - P[-2])).normalized()
        if up is None:
            up = Vector((0, 0, 1)) if abs(t.z) < .9 else Vector((1, 0, 0))
        s = t.cross(up).normalized(); up = s.cross(t)
        rings.append([bm.verts.new(p + r * (math.cos(2 * PI * k / seg) * s + math.sin(2 * PI * k / seg) * up)) for k in range(seg)])
    for a, b in zip(rings, rings[1:] + ([rings[0]] if closed else [])):
        for k in range(seg):
            bm.faces.new((a[k], b[k], b[(k + 1) % seg], a[(k + 1) % seg]))
    if not closed:
        bm.faces.new(rings[0]); bm.faces.new(rings[-1][::-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _finish(bm, m, (0, 0, 0), (0, 0, 0), smooth=60)


def arc(c, r, a0, a1, n=12, plane="xz"):
    out = []
    for i in range(n + 1):
        a = math.radians(a0 + (a1 - a0) * i / n); u, v = r * math.cos(a), r * math.sin(a)
        out.append({"xz": (c[0] + u, c[1], c[2] + v), "yz": (c[0], c[1] + u, c[2] + v), "xy": (c[0] + u, c[1] + v, c[2])}[plane])
    return out


def panel(w, h, loc, m, rot=(0, 0, 0)):
    """Resim taşıyan düz yüzey, önü -Y (rot=(-90°,0,0) ile yukarı bakar). UV 0..1."""
    bm = bmesh.new(); layer = bm.loops.layers.uv.verify()
    vs = [bm.verts.new((x * w / 2, 0, z * h / 2)) for x, z in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    f = bm.faces.new(vs)
    for l, uv in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
        l[layer].uv = uv
    return _finish(bm, m, loc, rot, uv=None)


FLAT = (-PI / 2, 0, 0)


def leaf(length, width, loc, m, yaw=0., pitch=.6, droop=.9, seg=4):
    """Kavisli yaprak; loc sap dibi."""
    bm, p, a, rows = bmesh.new(), Vector((0, 0, 0)), pitch, []
    for i in range(seg + 1):
        t = i / seg; w = width / 2 * math.sin(PI * min(.97, .08 + t * .92)) ** .7
        c = bm.verts.new(p)
        rows.append([bm.verts.new(p + Vector((0, -w, w * .25))), c, bm.verts.new(p + Vector((0, w, w * .25)))])
        p = p + Vector((math.cos(a), 0, math.sin(a))) * length / seg
        a -= droop / seg
    for r, s in zip(rows, rows[1:]):
        bm.faces.new((r[0], s[0], s[1], r[1])); bm.faces.new((r[1], s[1], s[2], r[2]))
    return _finish(bm, m, loc, (0, 0, yaw), smooth=80)


def text(s, size, loc, m, rot=(PI / 2, 0, 0), depth=.004, align="CENTER", res=2):
    cu = bpy.data.curves.new("t", "FONT")
    cu.body, cu.size, cu.extrude, cu.resolution_u = s, size, depth / 2, res
    cu.align_x, cu.align_y = align, "CENTER"
    tmp = bpy.data.objects.new("t", cu); bpy.context.scene.collection.objects.link(tmp)
    bpy.context.view_layer.update()
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(tmp)
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    return _finish(bm, m, loc, rot)


def merge(name, since=0):
    """since'ten sonra eklenen parçaları tek isimli node yapar."""
    obs = _parts[since:]; del _parts[since:]
    with bpy.context.temp_override(active_object=obs[0], object=obs[0], selected_objects=obs, selected_editable_objects=obs):
        if len(obs) > 1:
            bpy.ops.object.join()
    obs[0].name = obs[0].data.name = name
    return obs[0]


def spin(yaw, since=0):
    for ob in _parts[since:]:
        ob.data.transform(Matrix.Rotation(yaw, 4, "Z"))


def mark():
    return len(_parts)


# ---------- slot ve dışa aktarım ----------
def gl(p):
    return [round(p[0], 4) + 0., round(p[2], 4) + 0., round(-p[1], 4) + 0.]


def slot(id, pos, accepts, yaw=0., replaces=None):
    """pos Blender ekseninde; yaw dikey eksende radyan."""
    s = {"id": id, "position": gl(pos)}
    if yaw:
        s["rotation"] = [0, round(yaw, 4), 0]
    s["accepts"] = accepts
    if replaces:
        s["replaces"] = replaces
    _slots.append(s)


def marker(name, pos):
    _markers[name] = gl(pos)


def _export(path):
    path.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=str(path), export_format="GLB", export_yup=True, export_animations=False,
                              export_image_format="JPEG", export_image_quality=82,
                              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6)


def _write(area, **kw):
    f = SLOTS / f"{area}.json"; SLOTS.mkdir(exist_ok=True)
    d = json.loads(f.read_text()) if f.exists() else {"areaId": area}
    d.update(kw)
    f.write_text(json.dumps(d, indent=2, ensure_ascii=False) + "\n")


def export_area(area):
    if _parts:
        merge("shell")
    _export(MODELS / f"areas/{area}/base.glb")
    _write(area, slots=list(_slots), markers=dict(_markers))


def export_items(area, items):
    """items: [(id, kategori, anchor, fonksiyon)] anchor: floor | wall | ceiling"""
    meta = []
    for id, cat, anchor, fn in items:
        reset(); fn()
        ob = merge(id)
        _export(MODELS / f"items/{area}/{id}.glb")
        co = np.array([v.co[:] for v in ob.data.vertices]); e = np.ptp(co, axis=0)
        meta.append({"id": id, "category": cat, "anchor": anchor, "model": f"/models/items/{area}/{id}.glb",
                     "size": [round(float(v), 3) for v in (e[0], e[2], e[1])]})
    _write(area, items=meta)


# ---------- alan kabuğu ----------
def shell(floor, wall, side=None, trim=None, h=2.8, hole=None):
    """4x4 m zemin + arka duvar + sol duvar. hole: arka duvarda pencere (x0, x1, z0, z1)."""
    box((4, 4, .1), (0, 0, -.05), floor, bevel=0)
    if hole:
        x0, x1, z0, z1 = hole
        for a, b, c, d in ((-2, x0, 0, h), (x1, 2, 0, h), (x0, x1, 0, z0), (x0, x1, z1, h)):
            box((b - a, .1, d - c), ((a + b) / 2, 2.05, (c + d) / 2), wall, bevel=0)
    else:
        box((4, .1, h), (0, 2.05, h / 2), wall, bevel=0)
    box((.1, 4.1, h), (-2.05, .05, h / 2), side or wall, bevel=0)
    if trim:
        box((4, .018, .09), (0, 1.991, .045), trim); box((.018, 4, .09), (-1.991, 0, .045), trim)


def window(x0, x1, z0, z1, frame, view, bars=1):
    """Arka duvar penceresi: çerçeve + ışıyan manzara."""
    w, h, cx, cz = x1 - x0, z1 - z0, (x0 + x1) / 2, (z0 + z1) / 2
    panel(w, h, (cx, 2.07, cz), view)
    for z in (z0, z1):
        box((w + .12, .12, .06), (cx, 2.02, z), frame)
    for x in (x0, x1):
        box((.06, .12, h), (x, 2.02, cz), frame)
    for i in range(1, bars + 1):
        box((.035, .05, h), (x0 + w * i / (bars + 1), 2.03, cz), frame)
    box((w, .05, .035), (cx, 2.03, cz), frame)
    box((w + .2, .3, .03), (cx, 1.89, z0 - .03), frame)     # denizlik: üst yüzey z0 - .015


def tex_sky(top, bottom, ground=None, seed=6, n=512):
    y = np.linspace(0, 1, n)[:, None] * np.ones((1, n))
    img = mix(bottom, top, y); c = np.clip((noise(n, 1.9, seed, (2.8, 1)) - .55) * 2.5, 0, .55)
    img = img * (1 - c[..., None]) + c[..., None] * .98
    if ground:
        rng, x = np.random.default_rng(seed), 0
        while x < n:
            w = int(rng.integers(34, 80)); t = int(n * rng.uniform(.18, .46)); k = rng.uniform(.75, 1.15)
            img[:t, x:x + w] = np.clip(rgb(ground) * k, 0, 1)
            for wy in range(14, t - 14, 24):
                for wx in range(x + 8, min(x + w, n) - 10, 16):
                    if rng.random() < .45:
                        img[wy:wy + 11, wx:wx + 7] = rgb("#ffd98a")
            x += w
    return img
