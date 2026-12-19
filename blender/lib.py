"""Ortak Blender araçları. Yazım ekseni Blender'dır: +Z yukarı, arka duvar +Y, eşyanın önü -Y.
Dışa aktarımda glTF'e döner: (x, y, z) -> (x, z, -y)."""
import bpy, bmesh, json, math, random, sys
import numpy as np
from mathutils import Matrix, Vector, Euler
from pathlib import Path
from functools import lru_cache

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


class Tex(np.ndarray):
    """sRGB albedo dizisi + normal ve pürüzlülük (0..1, ortalaması ~.8) haritaları. Aritmetik işlemde haritalar taşınır."""
    nor = rgh = key = None

    def __array_finalize__(self, o):
        if o is not None:
            self.nor, self.rgh, self.key = getattr(o, "nor", None), getattr(o, "rgh", None), getattr(o, "key", None)


def tex(rgb_, nor=None, rgh=None, key=None):
    t = np.clip(np.asarray(rgb_), 0, 1).view(Tex); t.nor, t.rgh, t.key = nor, rgh, key
    return t


_scans = {}


def scan(slug, n=1024, rot=False):
    """Poly Haven taraması: (albedo, normal, pürüz) n x n. rot: 90° döndürür (damarı u eksenine alır)."""
    k = (slug, n, rot)
    if k not in _scans:
        out = []
        for m in ("diff", "nor", "rough"):
            f = ROOT / "blender/textures" / f"{slug}_{m}.jpg"
            assert f.exists(), f"{f.name} yok: önce python3 blender/fetch.py"
            im = bpy.data.images.load(str(f)); w, h = im.size
            a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(h, w, 4)[..., :3]; bpy.data.images.remove(im)
            q = max(1, h // n); a = a[:h // q * q, :w // q * q].reshape(h // q, q, w // q, q, 3).mean((1, 3))
            a = a[np.arange(n) * a.shape[0] // n][:, np.arange(n) * a.shape[1] // n]         # kare olmayan taramalar
            if rot:
                a = np.rot90(a)
                if m == "nor":          # vektör de döner: (x, y) -> (-y, x)
                    a = np.dstack([1 - a[..., 1], a[..., 0], a[..., 2]])
            out.append(a)
        g = out[2].mean(2); out[2] = np.clip(.8 + (g - g.mean()) * 1.3, .3, 1)
        if n >= 1024:
            out[2] = out[2].reshape(n // 2, 2, n // 2, 2).mean((1, 3))
        _scans[k] = tuple(out)
    return _scans[k]


def lum(a, lo=3, hi=97):
    """Aydınlanma eğimi giderilmiş 0..1 parlaklık."""
    g = np.asarray(a).mean(2); p, q = np.percentile(g, (lo, hi)); return np.clip((g - p) / (q - p), 0, 1)


def tint(a, color, keep=.75):
    """Taramanın doğal renk oynamasını koruyup ortalamasını verilen renge taşır."""
    a = np.asarray(a); m = a.mean((0, 1)); return np.clip(rgb(color) * (1 - keep + keep * a / m), 0, 1)


def nor_from(h, k=2.):
    dx, dy = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k, (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k
    v = np.dstack([-dx, -dy, np.ones_like(h)]); return v / np.linalg.norm(v, axis=2, keepdims=True) * .5 + .5


def blend_nor(a, b):
    v = np.dstack([a[..., 0] + b[..., 0] - 1, a[..., 1] + b[..., 1] - 1, (a[..., 2] * 2 - 1) * (b[..., 2] * 2 - 1)]); return v / np.linalg.norm(v, axis=2, keepdims=True) * .5 + .5


def tex_wood(dark, light, seed=1, planks=0, n=512):
    """Damar u ekseni boyunca. planks: parke (gerçek zemin taraması)."""
    n = min(1024, n * 2); deep = rgb(dark).mean() < .3
    slug = "wood_floor" if planks else "walnut_veneer" if deep else "oak_veneer_01"
    a, nn, r = scan(slug, n, True); t = lum(a)
    if not planks:                                      # her eşyada damarın başka yeri + yavaş ton dalgası
        o = np.random.default_rng(seed).integers(0, n, 2); a, nn, r, t = (np.roll(x, o * len(x) // n, (0, 1)) for x in (a, nn, r, t)); t = np.clip(.8 * t + .35 * (noise(n, 1.8, seed, (3, 1)) - .28), 0, 1)
    img = .72 * mix(dark, light, t) + .28 * tint(a, "#%02x%02x%02x" % tuple(int(255 * v) for v in (rgb(dark) + rgb(light)) / 2))
    return tex(img, nn, r, (slug, n))


def tex_plaster(color, seed=3, amount=.07, n=512):
    n = min(1024, n * 2) if n >= 256 else n
    if rgb(color).max() < .4 and amount > .2:           # asfalt
        a, nn, r = scan("clean_asphalt", n); return tex(tint(a, color, 1.1), nn, r, ("asphalt", n))
    a, nn, r = scan("beige_wall_001" if n < 1024 else "painted_plaster_wall", n)
    wash = 1 + (noise(n, 1.8, seed) - .5)[..., None] * amount * 1.6
    return tex(tint(a, color, .55) * wash, nn, r, ("plaster", n))


def tex_fabric(color, seed=5, n=256):
    n = min(512, n * 2); slug = ("rough_linen", "poly_wool_herringbone")[seed % 2]; a, nn, r = scan(slug, n)
    g = np.asarray(a).mean(2); g = g / g.mean()
    return tex(rgb(color) * (.35 + .65 * g[..., None]) * (.93 + .14 * noise(n, 1.6, seed)[..., None]), nn, r, (slug, n))


def tex_grid(c1, c2, grout=None, cells=2, n=512, seed=2):
    """Satranç/karo deseni; grout verilirse derz çizer: her karo kendi tonunda, derz çukur ve mat."""
    n = min(1024, n * 2) if grout else n; y, x = np.mgrid[0:n, 0:n]; s = n / cells; rng = np.random.default_rng(seed)
    ix, iy = np.minimum((x // s).astype(int), cells - 1), np.minimum((y // s).astype(int), cells - 1)
    img = mix(c1, c2, ((ix + iy) % 2).astype(float))
    if not grout:
        return np.clip(img * (.94 + .12 * noise(n, 1.3, seed)[..., None]), 0, 1)
    tone = rng.uniform(.93, 1.04, (cells, cells)); vein = noise(n, 1.5, seed); fine = noise(n, .7, seed + 1)
    img = img * (tone[iy, ix] * (.92 + .10 * vein + .06 * fine))[..., None]
    d = np.minimum.reduce([x % s, y % s, s - 1 - x % s, s - 1 - y % s]); g = max(2.5, n / 340); k = np.clip((d - g) / (g * .9), 0, 1)
    img = img * k[..., None] + (rgb(grout) * (.8 + .3 * fine[..., None])) * (1 - k[..., None])
    tilt = nor_from(noise(n, 2.2, seed + 2) * 1.5, 2); h = k * 1.2 + fine * .05
    return tex(img, blend_nor(nor_from(h, 1.2), tilt), np.clip(1 - k * (.42 + .25 * (1 - vein)), .25, 1), ("grid", cells, seed, n))


def tex_brick(c1, c2, grout, rows=8, cols=4, n=512, seed=4):
    a, nn, r = scan("red_brick_03", 1024); m = "#%02x%02x%02x" % tuple(int(255 * v) for v in (rgb(c1) * .45 + rgb(c2) * .55))
    g = np.asarray(a); sat = np.clip((g[..., 0] - g[..., 2] - .02) * 11, 0, 1)                 # tuğla kırmızı, harç gri
    img = tint(a, m, 1.) * sat[..., None] + rgb(grout) * np.clip(.25 + .5 * g.mean(2) / g.mean(), 0, 1)[..., None] * (1 - sat[..., None])
    return tex(img * (.94 + .12 * noise(1024, 1.7, seed)[..., None]), nn, r, ("brick", 1024))


def tex_leather(color, n=512):
    a, nn, r = scan("leather_white", n); return tex(tint(a, color, 1.3) * (.9 + .2 * noise(n, 1.7, 6)[..., None]), nn, r, ("leather", n))


@lru_cache(None)
def _detail(kind, n=256):
    """Düz renkli malzemelere yüzey kusuru: (gri çarpan, normal, pürüz)."""
    if kind == "metal":          # fırça izi + parmak izi bulanıklığı
        b = noise(n, .55, 41, (14, 1)); c = noise(n, 1.7, 42); return .93 + .07 * c, nor_from(b, .1), np.clip(.68 + .24 * b + .22 * (c - .5), .35, 1)
    if kind == "gloss":          # sır/cila: silik leke, çok hafif dalga
        c, f = noise(n, 1.6, 43), noise(n, 2.4, 44); return .95 + .05 * c, nor_from(f, .9), np.clip(.7 + .5 * (c - .5), .4, 1)
    if kind == "satin":          # plastik/boya: ince tane
        f, c = noise(n, .5, 45), noise(n, 1.6, 46); return .955 + .025 * c + .02 * f, nor_from(f, .22), np.clip(.8 + .22 * (c - .5) + .12 * (f - .5), .45, 1)
    a, nn, r = scan("beige_wall_001", n); c = noise(n, 1.5, 47); g = a.mean(2) / a.mean(); return np.clip(.9 * (.5 + .5 * g) + .08 * c, 0, 1), nn, r


def image(name, arr, data=False):
    if name in bpy.data.images:
        return bpy.data.images[name]
    arr = np.asarray(arr); arr = np.dstack([arr] * 3) if arr.ndim == 2 else arr; h, w = arr.shape[:2]
    im = bpy.data.images.new(name, w, h)
    if data:
        im.colorspace_settings.name = "Non-Color"
    im.pixels.foreach_set(np.dstack([arr, np.ones((h, w))]).astype(np.float32).ravel())
    im.pack()
    return im


# ---------- materyal ----------
def mat(name, color="#ffffff", rough=.6, metal=0., tex=None, scale=1., emit=0., alpha=1., coat=0., bump=0., plain=False):
    """tex: (h,w,3) sRGB dizi ya da Tex (normal+pürüz taşır). scale: dokunun kapladığı metre. emit: ışıma gücü.
    Doku verilmeyen malzemeye metal/parlak/saten/mat ayrıntı haritası bağlanır (plain=True kapatır)."""
    if name in _mats:
        return _mats[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt, b = m.node_tree, m.node_tree.nodes["Principled BSDF"]; link = nt.links.new
    b.inputs["Base Color"].default_value = linear(color)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat

    def node(key, arr, data=True):
        t = nt.nodes.new("ShaderNodeTexImage"); t.image = image(key, arr, data); return t

    def maps(key, nor, rgh, k=1.):
        g = nt.nodes.new("ShaderNodeSeparateColor"); link(node(key + "_r", np.dstack([np.ones_like(rgh), rgh, np.ones_like(rgh)])).outputs[0], g.inputs[0])
        x = nt.nodes.new("ShaderNodeMath"); x.operation = "MULTIPLY"; x.inputs[1].default_value = min(1, rough / float(rgh.mean())); link(g.outputs["Green"], x.inputs[0]); link(x.outputs[0], b.inputs["Roughness"])
        nm = nt.nodes.new("ShaderNodeNormalMap"); nm.inputs["Strength"].default_value = k; link(node(key + "_n", nor).outputs[0], nm.inputs["Color"]); link(nm.outputs[0], b.inputs["Normal"])
    if tex is not None:
        t = node(name, tex, False)
        link(t.outputs[0], b.inputs["Base Color"])
        if emit:
            link(t.outputs[0], b.inputs["Emission Color"])
        nor, rgh = getattr(tex, "nor", None), getattr(tex, "rgh", None)
        if nor is not None:
            maps("_".join(map(str, tex.key)), nor, rgh, .6 + .3 * min(bump, 2) if bump else .8)
        elif not emit:                  # basılı desen/poster: hafif kâğıt-boya parlaklığı
            _, nn, r = _detail("gloss"); maps("d_gloss", nn, r, .5)
    elif emit:
        b.inputs["Emission Color"].default_value = linear(color)
    elif alpha == 1 and not plain:
        kind = "metal" if metal >= .6 else "gloss" if rough < .36 else "satin" if rough < .8 else "matte"
        g, nn, r = _detail(kind); maps("d_" + kind, nn, r)
        mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.inputs[0].default_value = 1
        link(node("d_" + kind + "_c", g, False).outputs[0], mx.inputs[6]); mx.inputs[7].default_value = linear(color); link(mx.outputs[2], b.inputs["Base Color"])
        scale = .25 if kind in ("metal", "matte") else .6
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
    for o in obs:                   # aynı ad şart: yoksa birleşince UV'ler ayrı katmana düşer
        o.data.uv_layers[0].name = "UVMap"
    with bpy.context.temp_override(active_object=obs[0], object=obs[0], selected_objects=obs, selected_editable_objects=obs):
        if len(obs) > 1:
            bpy.ops.object.join()
    ob = obs[0]; w = ob.modifiers.new("wn", "WEIGHTED_NORMAL"); w.keep_sharp = True
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get())); ob.modifiers.clear(); ob.data = me
    ob.name = me.name = name
    return ob


def bake_ao(obs, size=256, hide=(), dist=.6):
    """Temas/köşe gölgesi: her node için ikinci UV'de küçük AO haritası -> glTF occlusionTexture."""
    sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.samples = 48; sc.cycles.use_denoising = False; sc.render.bake.margin = 6; sc.render.bake.use_clear = True
    if sc.world is None:
        sc.world = bpy.data.worlds.new("w")
    sc.world.light_settings.distance = dist
    pr = bpy.context.preferences.addons["cycles"].preferences
    try:
        pr.compute_device_type = "METAL"; pr.get_devices(); [setattr(d, "use", True) for d in pr.devices]; sc.cycles.device = "GPU"
    except Exception:
        sc.cycles.device = "CPU"
    grp = bpy.data.node_groups.get("glTF Material Output")
    if not grp:
        grp = bpy.data.node_groups.new("glTF Material Output", "ShaderNodeTree"); grp.interface.new_socket("Occlusion", in_out="INPUT", socket_type="NodeSocketFloat"); grp.nodes.new("NodeGroupInput")
    for ob in obs:
        clear = [i for i, m in enumerate(ob.data.materials) if m.node_tree.nodes["Principled BSDF"].inputs["Alpha"].default_value < 1 or m.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value > 0]
        uv = ob.data.uv_layers; first = uv[0].name; uv.new(name="ao"); uv.active = uv["ao"]
        for o in bpy.context.scene.objects:
            o.hide_render = o.name in hide and o is not ob; o.select_set(o is ob)
        bpy.context.view_layer.objects.active = ob; bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.004, scale_to_bounds=False); bpy.ops.object.mode_set(mode="OBJECT")
        im = bpy.data.images.new("ao_" + ob.name, size, size); im.colorspace_settings.name = "Non-Color"; tmp = []
        for k, m in enumerate(list(ob.data.materials)):         # malzeme node'lar arasında paylaşılıyorsa kopyala
            if m.users > 1 and len(obs) > 1:
                m = ob.data.materials[k] = m.copy()
            t = m.node_tree.nodes.new("ShaderNodeTexImage"); t.image = im; m.node_tree.nodes.active = t; tmp.append((m, t))
        bpy.ops.object.bake(type="AO"); a = np.empty(size * size * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(size, size, 4); g = a[..., 0]; g[:] = np.clip(g, 0, 1) ** .9; a[..., 1] = a[..., 2] = g; a[..., 3] = 1; im.pixels.foreach_set(a.ravel()); im.pack()
        for k, (m, t) in enumerate(tmp):
            if k in clear:
                m.node_tree.nodes.remove(t); continue
            u = m.node_tree.nodes.new("ShaderNodeUVMap"); u.uv_map = "ao"; m.node_tree.links.new(u.outputs[0], t.inputs[0])
            q = m.node_tree.nodes.new("ShaderNodeSeparateColor"); m.node_tree.links.new(t.outputs[0], q.inputs[0])
            o = m.node_tree.nodes.new("ShaderNodeGroup"); o.node_tree = grp; m.node_tree.links.new(q.outputs["Red"], o.inputs["Occlusion"])
            for x in [x for x in m.node_tree.nodes if x.type == "TEX_IMAGE" and x is not t and not x.inputs[0].is_linked]:
                v = m.node_tree.nodes.new("ShaderNodeUVMap"); v.uv_map = first; m.node_tree.links.new(v.outputs[0], x.inputs[0])
        uv.active = uv[first]; uv[first].active_render = True
    for o in bpy.context.scene.objects:
        o.hide_render = False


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
                              export_image_format="WEBP", export_image_quality=80, export_tangents=False,
                              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6)


def _write(area, **kw):
    f = SLOTS / f"{area}.json"; SLOTS.mkdir(exist_ok=True)
    d = json.loads(f.read_text()) if f.exists() else {"areaId": area}
    d.update(kw)
    f.write_text(json.dumps(d, indent=2, ensure_ascii=False) + "\n")


def export_area(area):
    if _parts:
        merge("shell")
    hide = {s.get("replaces") for s in _slots}
    bake_ao([o for o in bpy.context.scene.objects if o.type == "MESH"], 512, hide)
    _export(MODELS / f"areas/{area}/base.glb")
    _write(area, slots=list(_slots), markers=dict(_markers))


def export_items(area, items):
    """items: [(id, kategori, anchor, fonksiyon)] anchor: floor | wall | ceiling"""
    from scans import SCANS, ADJ; meta = []; only = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []       # -- id ...: yalnız bunları yeniden üret
    for id, cat, anchor, fn in items:
        if only and id not in only:
            meta.append(next(i for i in json.loads((SLOTS / f"{area}.json").read_text())["items"] if i["id"] == id)); continue
        reset(); SCANS.get((area, id), fn)()
        if (area, id) in ADJ:
            k, loc = ADJ[area, id]
            for o in _parts:
                o.data.transform(Matrix.Translation(loc) @ Matrix.Scale(k, 4))
        ob = merge(id); bake_ao([ob], 256, dist=max(.04, min(.5, max(ob.dimensions) * .5)))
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
    for rot, loc in ((0, (1.55, 2, .28)), (PI / 2, (-2, -1.7, .28))):        # priz + elektrik süpürgeliği ayrıntısı
        n = mark(); pl, dk = mat("outlet", "#efede6", .35), mat("outlet_hole", "#26262a", .6); box((.085, .008, .085), (0, -.004, 0), pl, bevel=.003); cyl(.021, .003, (0, -.0075, 0), mat("outlet_in", "#dcd9d0", .4), seg=20, rot=(PI / 2, 0, 0), bevel=0)
        for s in (-1, 1):
            cyl(.0028, .001, (s * .0095, -.0105, 0), dk, seg=8, rot=(PI / 2, 0, 0), bevel=0)
        for ob in _parts[n:]:
            ob.data.transform(Matrix.Translation(loc) @ Matrix.Rotation(rot, 4, "Z"))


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
