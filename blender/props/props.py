"""Düello ödül nesneleri. blender -b --factory-startup --python blender/props/props.py
trophy.glb     node'lar: trophy-bronze, trophy-silver, trophy-gold (aynı yerde; yalnız biri görünür yapılır), tabanı y=0, boy .34 m
vs-marker.glb  node'lar: ring (zemin halkası, y=0), vs (havada duran yazı, iki yüzlü)
badge-{5,25,100}.png  galibiyet rozetleri, 256 px, saydam"""
import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from lib import *
from lib import _export, _finish
from shared import M

OUT = MODELS / "props"; OUT.mkdir(exist_ok=True)
METAL = dict(bronze=("#b0703c", .34), silver=("#c9ced6", .24), gold=("#e8b53c", .22))


def star(r, t, m, loc=(0, 0, 0), k=.45):
    bm = bmesh.new(); ring = [((r if i % 2 == 0 else r * k) * math.sin(i * PI / 5), (r if i % 2 == 0 else r * k) * math.cos(i * PI / 5)) for i in range(10)]
    o = [bm.verts.new((x, 0, z)) for x, z in ring]; f, b = bm.verts.new((0, -t, 0)), bm.verts.new((0, t, 0))
    for i in range(10):
        bm.faces.new((o[i], o[(i + 1) % 10], f)); bm.faces.new((o[(i + 1) % 10], o[i], b))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _finish(bm, m, loc, (0, 0, 0))


def trophy(kind):
    n = mark(); c, r = METAL[kind]; g = mat(kind, c, r, 1); d = mat("plinth", "#1c1a1e", .3, coat=.5); e = mat("enamel", "#8a2b3c", .3, coat=.6)
    cyl(.06, .012, (0, 0, 0), g, seg=32); box((.1, .1, .05), (0, 0, .037), d, bevel=.005); box((.07, .002, .024), (0, -.051, .037), g, bevel=0)
    lathe([(0, .062), (.042, .062), (.042, .07), (.02, .08), (.012, .1), (.02, .112), (.012, .124), (.016, .142), (.045, .165), (.072, .205), (.082, .255), (.084, .3), (.09, .306), (.09, .312), (.082, .312), (.076, .3), (.074, .255), (.062, .21), (.03, .175), (0, .17)], (0, 0, 0), g, seg=40)
    for s in (-1, 1):
        tube([(s * x, 0, z) for x, z in ((.08, .284), (.098, .294), (.115, .293), (.128, .284), (.134, .268), (.132, .25), (.124, .235), (.11, .22), (.094, .208), (.078, .198), (.062, .192))], .0065, g, seg=8)
    lathe([(.0762, .222), (.0815, .242), (.0832, .262)], (0, 0, 0), e, seg=40); star(.03, .012, g, (0, -.084, .262))
    return merge("trophy-" + kind, n)


def badge(kind, number, dark):
    """Madalya: önü -Y, çapı ~1."""
    c, r = METAL[kind]; g = mat(kind, c, r + .06, 1); e = mat("enamel_" + kind, dark, .35, coat=.5); w = M("#fff4d8", .4)
    for s in (-1, 1):                                              # kurdele
        bm = bmesh.new(); v = [bm.verts.new((s * x, .09, z)) for x, z in ((.04, -.25), (.3, -.18), (.42, -.78), (.27, -.68), (.17, -.82))]; bm.faces.new(v); _finish(bm, e, (0, 0, 0), (0, 0, 0))
    for i in range(16):                                            # dişli kenar
        a = i * PI / 8; sphere(.085, (.43 * math.cos(a), .03, .43 * math.sin(a)), g, scale=(1, .5, 1), seg=14, rings=8)
    rot = (PI / 2, 0, 0); cyl(.45, .1, (0, .07, 0), g, rot=rot, seg=64, bevel=.02); cyl(.37, .03, (0, -.02, 0), e, rot=rot, seg=64, bevel=.004)
    tube([(.37 * math.cos(i * PI / 32), -.05, .37 * math.sin(i * PI / 32)) for i in range(64)], .016, g, closed=True)
    text(str(number), .42 if number < 100 else .33, (0, -.055, -.2 if number < 100 else -.17), w, depth=.03, res=4)
    for x, z, q in ((-.13, .2, .055), (0, .25, .07), (.13, .2, .055)):
        star(q, .02, w, (x, -.06, z))


if "--badges" not in sys.argv:
    reset(); obs = [trophy(k) for k in METAL]
    for o in obs:                                                  # üst üste duranlar birbirini karartmasın
        o.location.x = {"trophy-bronze": -3, "trophy-silver": 0, "trophy-gold": 3}[o.name]
    bpy.context.view_layer.update(); bake_ao(obs, 128)
    for o in obs:
        o.location.x = 0
    _export(OUT / "trophy.glb"); print("KUPA", [len(o.data.loop_triangles) or sum(len(p.vertices) - 2 for p in o.data.polygons) for o in obs], (OUT / "trophy.glb").stat().st_size // 1024, "KB")
    reset(); glow = mat("glow", "#ffb52e", .5, emit=2.2, plain=True); k = mat("base", "#16181f", .5, .4); red, blue = mat("host", "#f0524a", .35, emit=.7, plain=True), mat("guest", "#3f8ef0", .35, emit=.7, plain=True)
    n = mark(); cyl(.5, .02, (0, 0, 0), k, seg=56, bevel=.006)
    tube([(.47 * math.cos(i * PI / 28), .47 * math.sin(i * PI / 28), .02) for i in range(56)], .011, glow, seg=6, closed=True)
    for s, m in ((-1, red), (1, blue)):                            # iki tarafın rengi: yarım halkalar
        tube([(s * .4 * math.sin(a), .4 * math.cos(a), .02) for a in np.linspace(.18, PI - .18, 20)], .02, m, seg=6)
    for a in range(8):
        box((.07, .012, .006), (.28 * math.cos(a * PI / 4), .28 * math.sin(a * PI / 4), .021), glow, rot=(0, 0, a * PI / 4), bevel=0)
    merge("ring", n); n = mark()
    cyl(.3, .04, (0, .02, 1.12), k, rot=(PI / 2, 0, 0), seg=48, bevel=.008); tube([(.3 * math.cos(i * PI / 24), 0, 1.12 + .3 * math.sin(i * PI / 24)) for i in range(48)], .014, glow, seg=6, closed=True)
    for yaw in (0, PI):                                            # iki yönden de "VS" okunur; host hep solda
        q = mark(); text("V", .3, (-.135, -.022, 1.01), red, depth=.03, res=2); text("S", .3, (.135, -.022, 1.01), blue, depth=.03, res=2)
        prism = [(.03, .34), (-.04, .1), (-.004, .1), (-.03, -.1), (.04, .15), (.004, .15)]
        bm = bmesh.new(); bm.faces.new([bm.verts.new((x, -.05, 1.0 + z)) for x, z in prism]); ret = bmesh.ops.extrude_face_region(bm, geom=list(bm.faces)); bmesh.ops.translate(bm, vec=(0, .03, 0), verts=[v for v in ret["geom"] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); _finish(bm, glow, (0, 0, 0), (0, 0, 0))
        spin(yaw, q)
    merge("vs", n); _export(OUT / "vs-marker.glb"); print("VS", (OUT / "vs-marker.glb").stat().st_size // 1024, "KB", sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == "MESH" for p in o.data.polygons), "üçgen")


def scene(res, scale, center=(0, 0, 0), dist=6, tilt=0.):
    sc = bpy.context.scene; w = sc.world or bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; nt = w.node_tree
    h = next((ROOT / "blender/hdri").glob("*.[he]*[rx]"), None); bg = nt.nodes["Background"]; bg.inputs[1].default_value = 1
    if h:
        t = nt.nodes.new("ShaderNodeTexEnvironment"); t.image = bpy.data.images.load(str(h)); nt.links.new(t.outputs[0], bg.inputs[0])
    d = bpy.data.lights.new("k", "AREA"); d.energy = 700; d.size = 2; o = bpy.data.objects.new("k", d); o.location = (-2, -4, 3); o.rotation_euler = (Vector(center) - o.location).to_track_quat("-Z", "Y").to_euler(); sc.collection.objects.link(o)
    c = bpy.data.cameras.new("c"); c.type = "ORTHO"; c.ortho_scale = scale; o = bpy.data.objects.new("c", c); o.location = Vector(center) + Vector((0, -dist, dist * tilt)); o.rotation_euler = (Vector(center) - o.location).to_track_quat("-Z", "Y").to_euler(); sc.collection.objects.link(o); sc.camera = o
    sc.render.engine = "CYCLES"; sc.cycles.samples = 96; sc.cycles.use_denoising = True; sc.render.film_transparent = True; sc.render.resolution_x, sc.render.resolution_y = res; sc.render.image_settings.color_mode = "RGBA"; sc.view_settings.view_transform = "Standard"
    return sc


for kind, number, dark in (("bronze", 5, "#5b2b1c"), ("silver", 25, "#27406b"), ("gold", 100, "#7a1f33")):
    reset(); badge(kind, number, dark); sc = scene((256, 256), 1.42, (0, 0, -.14)); sc.render.filepath = str(OUT / f"badge-{number}.png"); bpy.ops.render.render(write_still=True)
# kontrol görüntüsü
reset()
for f, x, sc_ in (("trophy", 0, 2.6), ("vs-marker", 1.9, .75)):
    old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=str(OUT / f"{f}.glb"))
    for i, o in enumerate(sorted((o for o in bpy.data.objects if o not in old), key=lambda o: o.name)):
        o.location = (x + (i * .85 - 1.2 if f == "trophy" else 0), 0, 0); o.scale = [sc_] * 3
sc = scene((1200, 480), 3.7, (.55, 0, .45), tilt=.3); sc.render.filepath = sys.argv[-1] if sys.argv[-1].endswith(".png") else "/tmp/props.png"; bpy.ops.render.render(write_still=True)
