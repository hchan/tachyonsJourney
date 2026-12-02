"""Blender 5.2 script (bpy exists only inside Blender). Never import this on the Mac.
Run: blender -b -P blender_sprites.py -- <in.glb> <frames-dir> <angles> <frame-px>
Writes yaw-000.png, yaw-045.png, ... with a transparent background.
"""
import math
import os
import sys

import bpy


def main():
    src, out_dir, angles, px = sys.argv[sys.argv.index("--") + 1:][:4]
    angles, px = int(angles), int(px)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=src)
    meshes = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    if not meshes:
        raise SystemExit("no mesh in " + src)
    pivot = bpy.data.objects.new("pivot", None)
    bpy.context.scene.collection.objects.link(pivot)
    for o in meshes:
        o.parent = pivot

    scn = bpy.context.scene
    scn.render.engine = "CYCLES"
    scn.cycles.samples = 32
    scn.cycles.device = "GPU"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for kind in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = kind
            break
        except TypeError:
            continue
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type != "CPU"
    scn.render.film_transparent = True
    scn.render.resolution_x = scn.render.resolution_y = px
    scn.render.image_settings.file_format = "PNG"
    scn.render.image_settings.color_mode = "RGBA"

    cam_data = bpy.data.cameras.new("cam")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = 1.4
    cam = bpy.data.objects.new("cam", cam_data)
    scn.collection.objects.link(cam)
    cam.location = (0, -4, 0.5)
    cam.rotation_euler = (math.pi / 2, 0, 0)
    scn.camera = cam
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    sun.data.energy = 3.0
    sun.rotation_euler = (math.radians(50), 0, math.radians(-30))
    scn.collection.objects.link(sun)
    world = bpy.data.worlds.new("w")
    world.color = (0.6, 0.6, 0.6)
    scn.world = world

    for i in range(angles):
        deg = i * 360 // angles
        pivot.rotation_euler = (0, 0, math.radians(deg))
        scn.render.filepath = os.path.join(out_dir, "yaw-%03d.png" % deg)
        bpy.ops.render.render(write_still=True)


main()
