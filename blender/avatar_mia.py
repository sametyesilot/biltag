"""Akıllı tahtanın önünde duran, belden yukarısı görünen konuşan öğretmen Mia: public/models/avatar/mia.glb
Çalıştır: blender -b -P blender/avatar_mia.py
Birim: kafa merkezi z=0, 1 birim ~ 0.105 m, bel z=-5.75.
Yüz şekilleri (morph): jawOpen, mouthWide, mouthRound. Göz kapakları ayrı nesne (lid_L, lid_R): kodda ölçeklenir."""
import math
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

OUT = Path(__file__).resolve().parent.parent / "public/models/avatar/mia.glb"
MOUTH_Z = -0.42

bpy.ops.wm.read_factory_settings(use_empty=True)


def mat(name, color, rough=0.6, sss=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*[(c / 255) ** 2.2 for c in color], 1)
    p.inputs["Roughness"].default_value = rough
    if sss:
        p.inputs["Subsurface Weight"].default_value = sss
    return m


SKIN = mat("skin", (226, 172, 140), 0.55, 0.15)
LIP = mat("lip", (184, 98, 92), 0.45)
WHITE = mat("eye_white", (240, 238, 234), 0.25)
IRIS = mat("iris", (74, 52, 36), 0.2)
PUPIL = mat("pupil", (12, 10, 10), 0.1)
HAIR = mat("hair", (58, 36, 24), 0.7)
BROW = mat("brow", (52, 32, 22), 0.8)
CAVITY = mat("mouth", (70, 20, 24), 0.8)
TEETH = mat("teeth", (238, 234, 224), 0.3)
SHIRT = mat("shirt", (232, 228, 220), 0.75)
JACKET = mat("sweater", (64, 118, 128), 0.85)
NECKLACE = mat("necklace", (205, 170, 96), 0.3)


def sphere(name, r, loc, scale=(1, 1, 1), seg=48, rings=32, m=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=rings, radius=r, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    if m:
        o.data.materials.append(m)
    bpy.ops.object.shade_smooth()
    return o


def smooth(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


# ---- kafa ----
head = sphere("head", 1, (0, 0, 0), (0.80, 0.90, 1.04), seg=72, rings=64, m=SKIN)
for v in head.data.vertices:
    x, y, z = v.co
    if z < -0.25:                                   # çeneye doğru daralma
        k = 1 - 0.28 * smooth((-0.25 - z) / 0.8)
        v.co.x *= k
        v.co.y *= 1 - 0.12 * smooth((-0.25 - z) / 0.8)
    if y < -0.5 and -0.15 < z < 0.3:                # elmacık kemikleri biraz öne
        v.co.y -= 0.03 * smooth(1 - abs(x) / 0.6)

# ağız yarığı
bm = bmesh.new()
bm.from_mesh(head.data)
gone = [f for f in bm.faces if f.calc_center_median().y < -0.5 and abs(f.calc_center_median().x) < 0.17
        and abs(f.calc_center_median().z - MOUTH_Z) < 0.018]
bmesh.ops.delete(bm, geom=gone, context="FACES")
bm.to_mesh(head.data)
bm.free()

front_y = min(v.co.y for v in head.data.vertices if abs(v.co.x) < 0.05 and abs(v.co.z - MOUTH_Z) < 0.06)

# dudaklar: üst ve alt dudak, kapalıyken birbirine değer
upper = sphere("lip_u", 1, (0, front_y + 0.008, MOUTH_Z + 0.02), (0.17, 0.05, 0.03), m=LIP)
lower = sphere("lip_l", 1, (0, front_y + 0.008, MOUTH_Z - 0.024), (0.155, 0.055, 0.036), m=LIP)
for lp in (upper, lower):
    for v in lp.data.vertices:                         # yüz eğrisine uydur
        v.co.y += 1.1 * (v.co.x ** 2)
lips = upper

# burun
nose = sphere("nose", 0.13, (0, front_y - 0.02, -0.12), (0.75, 0.9, 1.25), m=SKIN)
for v in nose.data.vertices:
    if v.co.z - (-0.12) > 0.05:
        v.co.y += 0.06

bpy.ops.object.select_all(action="DESELECT")
for o in (head, upper, lower, nose):
    o.select_set(True)
bpy.context.view_layer.objects.active = head
bpy.ops.object.join()
head.name = "face"

# ---- yüz şekilleri ----
head.shape_key_add(name="Basis")
jaw = head.shape_key_add(name="jawOpen", from_mix=False)
wide = head.shape_key_add(name="mouthWide", from_mix=False)
rnd = head.shape_key_add(name="mouthRound", from_mix=False)
for i, v in enumerate(head.data.vertices):
    x, y, z = v.co
    front = smooth((-y - 0.2) / 0.5)
    near = smooth(1 - abs(x) / 0.55)
    if z < MOUTH_Z + 0.005:                             # alt dudak ve çene aşağı, hafif geri
        d = smooth(1 - (MOUTH_Z - z) / 0.9) * front * near
        jaw.data[i].co = Vector((x, y + 0.05 * d, z - 0.16 * d))
    lipzone = smooth(1 - math.hypot(x / 0.34, (z - MOUTH_Z) / 0.14)) * front
    wide.data[i].co = Vector((x * (1 + 0.22 * lipzone), y + 0.01 * lipzone, z))
    rnd.data[i].co = Vector((x * (1 - 0.32 * lipzone), y - 0.07 * lipzone, z + (MOUTH_Z - z) * 0.25 * lipzone))

# ağız içi ve dişler (yarığın arkasında, sabit)
sphere("mouth_inner", 0.16, (0, front_y + 0.24, MOUTH_Z - 0.02), (1.1, 0.8, 0.8), m=CAVITY)
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, front_y + 0.07, MOUTH_Z + 0.035))
t = bpy.context.object
t.name = "teeth"
t.scale = (0.3, 0.05, 0.045)
bpy.ops.object.transform_apply(scale=True)
t.data.materials.append(TEETH)

# ---- gözler ----
def surface_y(x, z):
    return min(v.co.y for v in head.data.vertices if abs(v.co.x - x) < 0.06 and abs(v.co.z - z) < 0.06)


for s, side in ((-1, "L"), (1, "R")):
    ex, ez = s * 0.25, 0.1
    ey = surface_y(ex, ez) + 0.085
    sphere(f"eye_{side}", 0.125, (ex, ey, ez), m=WHITE)
    sphere(f"iris_{side}", 0.07, (ex, ey - 0.097, ez), (1, 0.45, 1), m=IRIS)
    sphere(f"pupil_{side}", 0.033, (ex, ey - 0.122, ez), (1, 0.4, 1), m=PUPIL)
    lid = sphere(f"lid_{side}", 0.135, (ex, ey, ez), seg=32, rings=16, m=SKIN)
    bm = bmesh.new()                                   # yalnız üst yarı: göz kapağı
    bm.from_mesh(lid.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().z < ez + 0.06], context="FACES")
    bm.to_mesh(lid.data)
    bm.free()
    # kaş
    bpy.ops.mesh.primitive_cube_add(size=1, location=(ex, ey - 0.05, ez + 0.2), rotation=(0, -s * 0.12, 0))
    b = bpy.context.object
    b.name = f"brow_{side}"
    b.scale = (0.2, 0.04, 0.035)
    bpy.ops.object.transform_apply(scale=True, rotation=True)
    b.data.materials.append(BROW)
    bpy.ops.object.modifier_add(type="BEVEL")
    b.modifiers[-1].width = 0.012

# kulaklar
for s in (-1, 1):
    sphere("ear", 0.14, (s * 0.8, 0.05, -0.02), (0.35, 0.7, 1), m=SKIN)

# saç: kafadan biraz büyük, önde alnı açık bırakan kubbe
hair = sphere("hair", 1.05, (0, 0.03, 0.04), (0.84, 0.94, 1.04), seg=96, rings=72, m=HAIR)
for v in hair.data.vertices:                         # alnı ve yüzü açık bırak: o bölgeyi kafanın içine çek
    c = v.co
    cut = max(smooth((-0.05 - c.z) / 0.12), smooth((-c.y - 0.3) / 0.15) * smooth((0.5 - 0.25 * abs(c.x) - c.z) / 0.1))
    v.co = c * (1 - 0.2 * cut)
bpy.ops.object.modifier_add(type="SOLIDIFY")
hair.modifiers[-1].thickness = 0.05

# ---- boyun ----
bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=0.34, depth=1.0, location=(0, 0.08, -1.25))
neck = bpy.context.object
neck.name = "neck"
neck.data.materials.append(SKIN)
bpy.ops.object.shade_smooth()


def loft(name, rings, m, n=56, cap=True):
    """rings: (cx, cy, cz, rx, ry, power) kesitler; power>2 köşeli elips."""
    bm = bmesh.new()
    loops = []
    for cx, cy, cz, rx, ry, pw in rings:
        loop = []
        for k in range(n):
            a = 2 * math.pi * k / n
            c, s_ = math.cos(a), math.sin(a)
            e = 2 / pw
            x = rx * math.copysign(abs(c) ** e, c)
            y = ry * math.copysign(abs(s_) ** e, s_)
            loop.append(bm.verts.new((cx + x, cy + y, cz)))
        loops.append(loop)
    for a, b in zip(loops, loops[1:]):
        for k in range(n):
            bm.faces.new((a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]))
    if cap:
        bm.faces.new(list(reversed(loops[-1])))
        bm.faces.new(loops[0])
    me = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(m)
    for poly in me.polygons:
        poly.use_smooth = True
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    o.select_set(False)
    sub = o.modifiers.new("sub", "SUBSURF")
    sub.levels = 1
    return o


# kazak: boyun dibinden bele kesitler (önden arkaya ince, omuzlar yuvarlak)
loft("sweater", [
    (0, 0.1, -1.5, 0.4, 0.36, 2), (0, 0.1, -1.66, 0.62, 0.46, 2),
    (0, 0.1, -1.8, 1.25, 0.6, 2.2), (0, 0.1, -2.0, 1.66, 0.68, 2.4),
    (0, 0.1, -2.35, 1.74, 0.72, 2.4), (0, 0.06, -3.0, 1.62, 0.76, 2.3),
    (0, 0.06, -3.8, 1.42, 0.7, 2.2), (0, 0.06, -4.6, 1.3, 0.66, 2.2),
    (0, 0.06, -5.4, 1.4, 0.7, 2.2), (0, 0.06, -6.1, 1.48, 0.72, 2.2),
], JACKET)
# kolye
bpy.ops.mesh.primitive_torus_add(major_radius=0.5, minor_radius=0.02, location=(0, -0.12, -1.85), rotation=(0.45, 0, 0))
bpy.context.object.data.materials.append(NECKLACE)

# kollar: omuzdan aşağı, dirsekten sonra öne ve içe (eller bel önünde birleşir)
for s in (-1, 1):
    pts = [
        (s * 1.6, 0.12, -2.1, 0.4, 0.4), (s * 1.86, 0.14, -2.9, 0.37, 0.36),
        (s * 1.92, 0.14, -3.8, 0.33, 0.32), (s * 1.84, -0.15, -4.55, 0.3, 0.29),
        (s * 1.35, -0.75, -5.05, 0.27, 0.26), (s * 0.65, -1.0, -5.2, 0.24, 0.23),
    ]
    loft(f"arm_{s}", [(x, y, z, rx, ry, 2) for x, y, z, rx, ry in pts], JACKET, n=32)
    # el
    sphere(f"hand_{s}", 0.26, (s * 0.36, -1.05, -5.22), (0.95, 0.65, 1.1), m=SKIN)

# saçı arkada omuza kadar uzat
sphere("hair_back", 1, (0, 0.42, -0.85), (0.84, 0.45, 1.05), seg=64, rings=48, m=HAIR)

# gövdeyi biraz yukarı al: boyun kısalsın (bel z=-5.75)
for o in bpy.data.objects:
    if o.name.startswith(("sweater", "arm_", "hand_", "Torus")):
        o.location.z += 0.35

bpy.ops.object.select_all(action="SELECT")
OUT.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(OUT), export_format="GLB", export_apply=True, export_morph=True,
                          export_yup=True)
print("WROTE", OUT)
