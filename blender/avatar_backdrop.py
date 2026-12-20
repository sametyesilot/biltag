"""Akıllı tahtadaki görüntülü sohbet için Mia'nın arkasındaki oda: public/models/avatar/mia-room.jpg
Çalıştır: blender -b -P blender/avatar_backdrop.py
Hafif bulanık (alan derinliği) bir ev ofisi: duvar, kitaplık, bitki, lamba, pencere ışığı."""
import math
from pathlib import Path

import bpy

OUT = Path(__file__).resolve().parent.parent / "public/models/avatar/mia-room.jpg"
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene


def mat(name, rgb, rough=0.7, emit=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*[(c / 255) ** 2.2 for c in rgb], 1)
    p.inputs["Roughness"].default_value = rough
    if emit:
        p.inputs["Emission Color"].default_value = (*[(c / 255) ** 2.2 for c in rgb], 1)
        p.inputs["Emission Strength"].default_value = emit
    return m


def box(loc, size, m, rot=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=(0, 0, rot))
    o = bpy.context.object
    o.scale = size
    o.data.materials.append(m)
    return o


WALL = mat("wall", (226, 214, 196))
WOOD = mat("wood", (150, 104, 66), 0.6)
FLOOR = mat("floor", (120, 86, 60))
POT = mat("pot", (210, 200, 188), 0.5)
LEAF = mat("leaf", (70, 120, 70), 0.6)
SHADE = mat("shade", (250, 236, 210), 0.5, emit=3.0)
SKY = mat("sky", (210, 228, 245), 0.5, emit=2.5)
BOOKS = [mat(f"book{i}", c, 0.6) for i, c in enumerate(
    [(170, 62, 54), (56, 92, 140), (218, 170, 70), (70, 120, 100), (120, 80, 120), (230, 220, 200)])]

box((0, 2.0, 1.5), (8, 0.1, 4), WALL)            # arka duvar
box((0, 0, -0.05), (8, 6, 0.1), FLOOR)           # zemin
box((-4.0, 0, 1.5), (0.1, 6, 4), WALL)           # sol duvar
# pencere (sağda, ışık veren)
box((2.4, 1.94, 1.9), (1.4, 0.02, 1.5), SKY)
box((2.4, 1.92, 1.9), (0.05, 0.02, 1.5), WOOD)
box((2.4, 1.92, 1.9), (1.4, 0.02, 0.05), WOOD)
# kitaplık (solda)
for z in (0.4, 1.0, 1.6, 2.2):
    box((-2.1, 1.75, z), (1.6, 0.4, 0.05), WOOD)
box((-2.9, 1.75, 1.3), (0.05, 0.4, 2.0), WOOD)
box((-1.3, 1.75, 1.3), (0.05, 0.4, 2.0), WOOD)
i = 0
for z in (0.43, 1.03, 1.63):
    x = -2.8
    while x < -1.45:
        w = 0.06 + 0.04 * ((i * 7) % 3)
        h = 0.32 + 0.08 * ((i * 5) % 3)
        box((x + w / 2, 1.72, z + h / 2), (w, 0.28, h), BOOKS[i % len(BOOKS)])
        x += w + 0.01
        i += 1
# bitki
bpy.ops.mesh.primitive_cylinder_add(radius=0.22, depth=0.45, location=(1.2, 1.5, 0.22))
bpy.context.object.data.materials.append(POT)
for k in range(9):
    a = k * 2.4
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.28, location=(1.2 + 0.25 * math.cos(a), 1.5 + 0.15 * math.sin(a), 0.75 + 0.12 * k))
    bpy.context.object.scale = (1, 0.6, 1.3)
    bpy.context.object.data.materials.append(LEAF)
# lamba
bpy.ops.mesh.primitive_cone_add(radius1=0.3, radius2=0.18, depth=0.35, location=(-0.9, 1.6, 1.55))
bpy.context.object.data.materials.append(SHADE)
box((-0.9, 1.6, 0.9), (0.04, 0.04, 1.0), WOOD)

# ışık ve kamera (Mia'nın göğsü yüksekliğinden, hafif bulanık)
sun = bpy.data.lights.new("sun", "AREA")
sun.energy, sun.size, sun.color = 600, 3, (1.0, 0.95, 0.88)
so = bpy.data.objects.new("sun", sun)
so.location = (2.4, 0.5, 2.6)
so.rotation_euler = (math.radians(60), 0, math.radians(200))
sc.collection.objects.link(so)
w = bpy.data.worlds.new("w")
w.color = (0.35, 0.33, 0.3)
sc.world = w
cam = bpy.data.cameras.new("c")
cam.lens = 32
cam.dof.use_dof = True
cam.dof.focus_distance = 1.0
cam.dof.aperture_fstop = 1.4
co = bpy.data.objects.new("c", cam)
co.location = (0, -2.2, 1.35)
co.rotation_euler = (math.radians(88), 0, 0)
sc.collection.objects.link(co)
sc.camera = co

sc.render.engine = "CYCLES"
sc.cycles.samples = 48
sc.render.resolution_x, sc.render.resolution_y = 1280, 748
sc.render.image_settings.file_format = "JPEG"
sc.render.image_settings.quality = 82
sc.render.filepath = str(OUT)
OUT.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.render.render(write_still=True)
print("WROTE", OUT)
