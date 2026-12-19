"""Dışa aktarılan mentor GLB'lerinin klip kontrolü -> blender/renders/<ad>_<klip>.png
blender -b --factory-startup --python blender/mentor/preview.py"""
import sys; from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import bpy
from mathutils import Vector as V
from lib import MODELS, ROOT, reset

for name in ("mentor", "mentor-cute"):
    reset(); sc = bpy.context.scene; bpy.ops.import_scene.gltf(filepath=str(MODELS / f"{name}.glb"))
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; nt = w.node_tree; e = nt.nodes.new("ShaderNodeTexEnvironment"); e.image = bpy.data.images.load(str(ROOT / "blender/hdri/lebombo.hdr")); nt.links.new(e.outputs[0], nt.nodes["Background"].inputs[0])
    d = bpy.data.lights.new("s", "SUN"); d.energy = 2.2; d.angle = .06; s = bpy.data.objects.new("s", d); s.rotation_euler = V((-4, 5, -7)).to_track_quat("-Z", "Y").to_euler(); sc.collection.objects.link(s)
    c = bpy.data.objects.new("c", bpy.data.cameras.new("c")); c.data.lens = 60; sc.collection.objects.link(c); sc.camera = c; sc.render.engine = "BLENDER_EEVEE"; sc.eevee.use_raytracing = True; sc.render.resolution_x = sc.render.resolution_y = 800; sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"
    rig = next(o for o in bpy.data.objects if o.type == "ARMATURE"); rig.animation_data.action = None; acts = {t.name: t.strips[0] for t in rig.animation_data.nla_tracks}; print("KLİP", name, {k: round(s.frame_end / sc.render.fps, 2) for k, s in acts.items()})
    for clip, f, loc in (("idle", 0, (.5, -2.0, .85)), ("talk", .45, (.5, -2.0, .85)), ("point", .5, (.5, -2.0, .85)), ("back", 0, (-1.3, 1.5, 1.0))):
        for t in rig.animation_data.nla_tracks:
            t.mute = t.name != ("idle" if clip == "back" else clip)
        sc.frame_set(round(acts.get(clip, acts["idle"]).frame_end * f)); m = V((.06 if clip == "point" else 0, 0, .46)); c.location = loc; c.rotation_euler = (m - V(loc)).to_track_quat("-Z", "Y").to_euler()
        sc.render.filepath = str(ROOT / f"blender/renders/{name}_{clip}.png"); bpy.ops.render.render(write_still=True)
