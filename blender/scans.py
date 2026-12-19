"""Poly Haven (CC0) taranmış modellerinden kurulan eşyalar. (alan, id) burada varsa items/<alan>.py'deki el yapımı sürümün yerine geçer."""
from shared import *
import lib

_cache = {}


def _resize(im, res, gain):
    """Dokuyu res'e indirir (kutu ortalaması), istenirse kanal kazancı uygular; alfa korunur."""
    w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(h, w, 4); q = max(1, max(w, h) // res)
    a = a[:h // q * q, :w // q * q].reshape(h // q, q, w // q, q, 4).mean((1, 3))
    if im.colorspace_settings.name == "Non-Color" and a[..., 1].mean() < .05:      # bazı taramalarda pürüz kanalı boş
        a[..., 1], a[..., 2] = .45, 0
    if gain:
        a[..., :3] = np.clip(a[..., :3] * np.array(gain), 0, 1)
    out = bpy.data.images.new(im.name + f"_{res}", a.shape[1], a.shape[0], alpha=bool(a[..., 3].min() < .99)); out.colorspace_settings.name = im.colorspace_settings.name; out.pixels.foreach_set(a.astype(np.float32).ravel()); out.pack(); return out


def ph(slug, size=None, loc=(0, 0, 0), yaw=0., parts=None, tris=6000, res=512, at="floor", rot=(0, 0, 0), gain=None):
    """size: (eksen 'x'|'y'|'z', metre). at: floor|wall|ceiling|mid -> orijinin oturacağı yer. parts: ad parçaları. gain: albedo kanal çarpanları."""
    key = (slug, tuple(parts or ()), tris, res, gain)
    if key not in _cache or not _cache[key][0].users:
        old, om = set(bpy.data.objects), set(bpy.data.materials)
        bpy.ops.import_scene.gltf(filepath=str(lib.ROOT / f"blender/models/{slug}/{slug}.gltf")); new = [o for o in bpy.data.objects if o not in old]
        obs = [o for o in new if o.type == "MESH" and (not parts or any(p in o.name + "=" for p in parts) and "rust" not in o.name)]; assert obs, f"{slug}: parça yok"
        total = sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in obs); L = []
        for o in obs:
            o.data = o.data.copy(); o.data.transform(o.matrix_world)
            if total > tris:
                o.matrix_world = Matrix(); o.parent = None; d = o.modifiers.new("d", "DECIMATE"); d.ratio = tris / total; me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = me
            for k in [k for k, m in enumerate(o.data.materials) if m.name.endswith("_glass")]:      # tarama camı saydam gelmiyor: kaldır
                bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index == k], context="FACES"); bm.to_mesh(o.data); bm.free()
            for u in list(o.data.uv_layers)[1:]:
                o.data.uv_layers.remove(u)
            o.data.uv_layers[0].name = "UVMap"; o.data.use_fake_user = True; L.append(o.data)
        for m in set(bpy.data.materials) - om:
            if not m.node_tree:
                continue
            for n in [n for n in m.node_tree.nodes if n.type == "GROUP"]:
                m.node_tree.nodes.remove(n)
            b = m.node_tree.nodes["Principled BSDF"]; base = b.inputs["Base Color"].links[0].from_node if b.inputs["Base Color"].is_linked else None
            for n in m.node_tree.nodes:
                if n.type == "TEX_IMAGE" and n.image:
                    n.image = _resize(n.image, res, gain if n is base else None)
        for o in new:
            bpy.data.objects.remove(o)
        _cache[key] = L
    since = mark(); P = np.concatenate([np.array([v.co[:] for v in me.vertices]) for me in _cache[key]]); R = Euler(rot).to_matrix(); P = P @ np.array(R).T; lo, hi = P.min(0), P.max(0); k = size[1] / (hi - lo)["xyz".index(size[0])] if size else 1.
    c = [-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2]]
    if at == "wall":
        c[1], c[2] = -hi[1], -(lo[2] + hi[2]) / 2
    if at == "ceiling":
        c[2] = -hi[2]
    if at == "mid":
        c[2] = -(lo[2] + hi[2]) / 2
    for me in _cache[key]:
        me = me.copy(); me.use_fake_user = False; me.transform(Matrix.Translation(loc) @ Matrix.Rotation(yaw, 4, "Z") @ Matrix.Scale(k, 4) @ Matrix.Translation(c) @ R.to_4x4()); ob = bpy.data.objects.new(slug, me); bpy.context.scene.collection.objects.link(ob); lib._parts.append(ob)
    return since


G_ = (1.05, 1.5, .95)      # bitki taramaları sahne ışığında koyu kalıyor


def clay(r, h):
    pot(r, h, mat("terracotta", rough=.85, tex=lib.tex_plaster("#b5653f", 12, .1, 256), scale=.25))


def white_pot(r, h):
    pot(r, h, M("#eceae4", .3, coat=.6))


def fruit(slug, r, pts, tris=420):
    for i, (x, y, z) in enumerate(pts):
        ph(slug, ("x", 2 * r), (x, y, z), i * 1.9, tris=tris, res=256, rot=(.25 * math.sin(i * 2.1), .25 * math.cos(i * 1.7), 0))


def bowl(r, h, m):
    lathe([(0, 0), (r * .45, 0), (r * .5, h * .06), (r * .8, h * .45), (r, h), (r * .95, h), (r * .74, h * .5), (r * .42, h * .14), (0, h * .12)], (0, 0, 0), m, 40)


def crate(w, d, h):
    m = OAK()
    for k in range(3):
        for s in (-1, 1):
            box((w, .012, h * .28), (0, s * d / 2, h * (.17 + .33 * k)), m, bevel=.002, seg=1); box((.012, d - .01, h * .28), (s * w / 2, 0, h * (.17 + .33 * k)), m, bevel=.002, seg=1)
    for x in (-1, 1):
        for y in (-1, 1):
            box((.022, .022, h), (x * (w / 2 - .016), y * (d / 2 - .016), h / 2), m, bevel=.002, seg=1)
    box((w, d, .012), (0, 0, .006), m, bevel=0)


def fruit_bowl():
    bowl(.15, .085, DARK()); fruit("food_apple_01", .040, [(-.06, -.03, .035), (.0, .065, .04)], 700); fruit("lemon", .033, [(.06, -.05, .04), (.075, .03, .045)], 500); fruit("food_lime_01", .030, [(-.02, -.085, .045), (-.075, .05, .05)], 500); fruit("food_apple_01", .040, [(.0, -.005, .085)], 700); ph("bananas", ("x", .115), (.03, .035, .06), .5, ["bananas_bunch"], 1800, 256)


def apples():
    crate(.36, .26, .13); box((.33, .23, .04), (0, 0, .03), M("#3f5f33", .95), bevel=.008); fruit("food_apple_01", .038, [(-.125 + (i % 4) * .083, -.075 + (i // 4) * .075, .05 + .007 * (i * 5 % 3)) for i in range(12)], 430)


def fruit_crate():
    crate(.54, .36, .16); box((.51, .33, .05), (0, 0, .04), M("#3f5f33", .95), bevel=.008)
    for j, (s, r) in enumerate((("food_apple_01", .038), ("lemon", .034), ("food_lime_01", .034))):
        fruit(s, r, [(-.205 + j * .165 + (i % 2) * .077, -.115 + (i // 2) * .076, .07 + .006 * (i * 3 % 4)) for i in range(8)], 230)
    box((.2, .006, .09), (0, -.19, .09), M("#f6f4ec", .6), bevel=.002); text("FRESH", .045, (0, -.194, .09), M("#3f8f5a", .6), depth=.002, res=1)


def pastry():
    lathe([(0, 0), (.07, 0), (.075, .005), (.13, .018), (.128, .022), (.07, .009), (0, .009)], (0, 0, 0), M("#f4f1ea", .2, coat=.8), 40); ph("croissant", ("x", .145), (-.02, .03, .012), .35, tris=1900); ph("croissant", ("x", .14), (.02, -.045, .012), -.5, tris=1900)


def cake():
    w = M("#f4f1ea", .2, coat=.8); lathe([(0, 0), (.07, 0), (.072, .006), (.02, .03), (.018, .09), (.05, .105), (.155, .11), (.155, .118), (0, .118)], (0, 0, 0), w, 44); ph("carrot_cake", ("x", .22), (0, 0, .118), tris=5000, res=1024); g = mat("dome", "#e8f4f6", .03, alpha=.13); R = .138; lathe([(R, .119), (R, .20)] + [(R * math.cos(a * PI / 16), .20 + .085 * math.sin(a * PI / 16)) for a in range(1, 8)] + [(0, .285)], (0, 0, 0), g, 40, smooth=80); sphere(.013, (0, 0, .297), GOLD(), seg=14, rings=10)


def pots():
    ph("brass_pot_01", ("x", .24), (-.1, .03, 0), .3, tris=2600); ph("brass_pot_02", ("x", .19), (.13, .05, 0), -.4, tris=2200); ph("brass_pan_01", ("y", .34), (.05, -.14, 0), 1.9, tris=2200)


def board():
    ph("wooden_cutting_board", ("x", .36), (0, 0, 0), tris=2400, res=1024); t = .032; ph("yellow_onion", ("x", .07), (-.1, .03, t), .4, tris=1400, res=256); ph("lemon", ("x", .055), (-.06, -.05, t), 1.2, tris=900, res=256); lime = M("#f4d44a", .4)
    for i in range(4):
        cyl(.026, .005, (.03 + i * .03, -.02 + .012 * (i % 2), t + i * .0025), lime, seg=24, rot=(.06 * i, 0, 0)); cyl(.022, .0055, (.03 + i * .03, -.02 + .012 * (i % 2), t + i * .0025), M("#fbeea0", .35), seg=24, rot=(.06 * i, 0, 0))


def books(n, w):
    ph("book_encyclopedia_set_01", ("z", .24), (0, 0, 0), parts=[f"book{i:02d}" for i in range(1, n + 1)], tris=7200, res=1024)


def fern():
    clay(.09, .15); ph("fern_02", ("x", .52), (0, 0, .13), parts=["fern_02_b"], tris=3000); ph("fern_02", ("x", .40), (0, 0, .13), 1.9, parts=["fern_02_c"], tris=2600)


def leafy(slug, part, w, r, h, p=clay, tris=6000):
    p(r, h); ph(slug, ("x", w), (0, 0, h * .84), parts=[part], tris=tris, res=1024, gain=G_)


def monstera():
    white_pot(.17, .3); ph("calathea_orbifolia_01", ("x", .84), (0, 0, .26), parts=["01_a"], tris=5900, res=1024, gain=G_); ph("calathea_orbifolia_01", ("x", .55), (.03, .03, .30), 2.2, ["01_c"], 1500, 1024, gain=G_)


def tree():
    ph("potted_plant_01", ("z", 1.45), tris=7400, res=1024)


def planter():
    ph("planter_box_01", ("x", .91), tris=3200, res=1024); box((.80, .31, .02), (0, 0, .36), M("#33241a", 1), bevel=0); g = M("#3f7d3f", .6); cols = ("#e2455a", "#f2c23a", "#f4f1ea", "#b05ac0", "#ff8a4c")
    for i in range(18):
        x, y = -.35 + (i % 9) * .087, (-.08 if i < 9 else .08) + random.uniform(-.03, .03); h = random.uniform(.5, .64); tube([(x, y, .36), (x + .01, y, (h + .36) / 2), (x, y, h)], .003, g, seg=4); m = M(cols[(i * 7) % 5], .6)
        for k in range(6):
            leaf(.034, .026, (x, y, h), m, yaw=k * PI / 3, pitch=.4, droop=.5, seg=2)
        sphere(.011, (x, y, h + .006), M("#f2a52e", .7), seg=6, rings=4)
        for k in range(3):
            leaf(.12, .03, (x, y, .37), g, yaw=i + k * 2.1, pitch=1.1, droop=1., seg=3)


C1 = lambda h=.9: ph("painted_wooden_chair_01", ("z", h), res=1024)
SCANS = {
    ("room", "basic-chair"): C1, ("room", "desk-lamp"): lambda: ph("desk_lamp_arm_01", ("z", .52), tris=7800), ("room", "succulent"): lambda: ph("potted_plant_04", ("x", .14), tris=6000),
    ("room", "wall-clock"): lambda: ph("wall_clock", ("x", .32), at="wall", tris=3800), ("room", "photo-frame"): lambda: ph("standing_picture_frame_01", ("z", .2), yaw=-PI / 2, res=1024), ("room", "monstera"): monstera,
    ("pizzeria", "hanging-lamp"): lambda: ph("hanging_industrial_lamp", ("z", .95), at="ceiling", tris=7000), ("pizzeria", "olive-tree"): tree,
    ("library", "leather-armchair"): lambda: ph("mid_century_lounge_chair", ("z", .98), res=1024, tris=6200), ("library", "cushioned-reading-chair"): lambda: ph("dining_chair_02", ("z", .92), tris=7600, res=1024),
    ("library", "bound-book-set"): lambda: books(7, .35), ("library", "potted-fern"): fern, ("library", "windowsill-succulent"): lambda: ph("potted_plant_04", ("x", .13), tris=6000), ("library", "crystal-chandelier"): lambda: ph("Chandelier_03", ("z", .85), at="ceiling", tris=7900, res=1024),
    ("kitchen", "fruit-bowl"): fruit_bowl, ("kitchen", "copper-pot-set"): pots, ("kitchen", "chopping-board"): board,
    ("cafe", "cafe-chair"): lambda: ph("painted_wooden_chair_02", ("z", .9), res=1024), ("cafe", "cafe-sofa"): lambda: ph("sofa_02", ("x", 1.28), res=1024), ("cafe", "pastry-plate"): pastry, ("cafe", "cake-stand"): cake,
    ("cafe", "pendant-lamp"): lambda: ph("modern_ceiling_lamp_01", ("z", .93), at="ceiling"), ("cafe", "cafe-plant"): lambda: ph("potted_plant_02", ("z", .5), tris=7800, res=1024),
    ("school", "school-chair"): lambda: ph("SchoolChair_01", ("z", .88), tris=5200, res=1024), ("school", "student-desk"): lambda: ph("SchoolDesk_01", ("z", .75), res=1024), ("school", "microscope"): lambda: ph("industrial_microscope", ("z", .39), parts=["trial_microscope"], tris=7400, res=1024),
    ("school", "potted-plant"): lambda: leafy("calathea_orbifolia_01", "01_b", .38, .085, .14),
    ("market", "apples"): apples, ("market", "bananas"): lambda: ph("bananas", ("y", .24), parts=["bananas_bunch"], tris=6000, res=1024), ("market", "fruit-crate"): fruit_crate, ("market", "cash-register"): lambda: ph("CashRegister_01", ("x", .44), tris=7800, res=1024),
    ("transit", "flower-planter"): planter, ("transit", "street-lamp"): lambda: ph("street_lamp_01", ("z", 2.58), tris=7600, res=1024), ("transit", "trash-bin"): lambda: ph("metal_trash_can", ("z", .9), parts=["trash_can=", "can_handle", "can_lid"], tris=6000, res=1024),
}
# place_check.py bulgularına göre (ölçek, kaydırma): saksı yaprağı/merdiven duvara girmesin, uzun eşya yuvaya sığsın
ADJ = {
    ("cafe", "cafe-plant"): (1, (0, -.035, 0)), ("library", "potted-fern"): (.86, (0, -.045, 0)), ("library", "library-ladder"): (1, (0, -.10, 0)),
    ("market", "produce-stand"): (.9, (0, 0, 0)), ("market", "glass-bakery-case"): (.95, (0, -.02, 0)), ("transit", "recycling-bin"): (.8, (0, 0, 0)), ("transit", "bike-rack"): (.8, (0, 0, 0)),
}
