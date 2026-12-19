"""Kapıları yan yana render alır: üst sıra kapalı, alt sıra açık. blender -b --factory-startup --python blender/door/preview.py -- <cikti.png>"""
import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from lib import *
reset(); sc = bpy.context.scene; names = ["room", "kitchen", "transit", "school", "library", "cafe", "pizzeria", "market", "gym", "pharmacy"]
for j, opened in enumerate((False, True)):
    for i, a in enumerate(names):
        old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=str(MODELS / f"door/{a}.glb")); new = [o for o in bpy.data.objects if o not in old]
        e = bpy.data.objects.new("e", None); sc.collection.objects.link(e); e.location = (i * 1.45, 0, -j * 2.75)
        for o in new:
            if o.animation_data:
                clips = [t.name for t in o.animation_data.nla_tracks]
                for t in o.animation_data.nla_tracks:
                    t.mute = not (opened and t.name.startswith("open"))
                o.animation_data.action = None
                if j == 0: print("KLİP", a, o.name, clips)
                if not opened:
                    o.rotation_mode = "XYZ"; o.rotation_euler = (0, 0, 0)
            if o.parent is None: o.parent = e
sc.frame_set(18)
bpy.ops.mesh.primitive_plane_add(size=40, location=(6, 6, 0), rotation=(PI / 2, 0, 0)); bpy.context.object.data.materials.append(mat("bg", "#aeb4ba", .9, plain=True))
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.85, .9, 1, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .7
d = bpy.data.lights.new("s", "SUN"); d.energy = 2.6; d.angle = .2; s = bpy.data.objects.new("s", d); s.rotation_euler = (.9, .25, -.5); sc.collection.objects.link(s)
c = bpy.data.cameras.new("c"); c.type = "ORTHO"; c.ortho_scale = 14.8; o = bpy.data.objects.new("c", c); tgt = Vector((6.5, 0, -.3)); o.location = tgt + Vector((-2.2, -14, 1.8)); o.rotation_euler = (tgt - o.location).to_track_quat("-Z", "Y").to_euler(); sc.collection.objects.link(o); sc.camera = o
sc.render.engine = "CYCLES"; sc.cycles.samples = 48; sc.cycles.use_denoising = True; sc.render.resolution_x, sc.render.resolution_y = 2200, 850; sc.view_settings.view_transform = "AgX"
pr = bpy.context.preferences.addons["cycles"].preferences; pr.compute_device_type = "METAL"; pr.get_devices(); [setattr(x, "use", True) for x in pr.devices]; sc.cycles.device = "GPU"
sc.render.filepath = sys.argv[-1]; bpy.ops.render.render(write_still=True)
