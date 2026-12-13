"""Render a seamless tracking shot from the Blender scene built by orbiter.py."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

out = Path(sys.argv[sys.argv.index("--") + 1])
out.mkdir(exist_ok=False)
scene = bpy.context.scene
camera = scene.camera
camera.data.ortho_scale = 9.85
scene.view_settings.look = "AgX - Medium High Contrast"
# Cool Earth bounce on the arrays and a warm grazing highlight from the sun.
for light in bpy.data.lights:
    if "Warm" in light.name:
        light.energy *= 1.9
    elif "Cold" in light.name:
        light.energy *= 0.48
    else:
        light.energy *= 0.21

scene.cycles.samples = 24
scene.cycles.max_bounces = 1
scene.cycles.use_denoising = False
scene.cycles.use_adaptive_sampling = False
scene.cycles.use_animated_seed = False
scene.render.use_persistent_data = True
scene.render.image_settings.compression = 15
scene.render.resolution_x = 960
scene.render.resolution_y = 624
scene.render.fps = 24
frames = 192
scene.frame_end = frames

# Track the bus along a gently inclined ellipse. Exclude the duplicate endpoint.
for n in range(frames):
    phase = math.tau * n / frames
    camera.location = Vector(
        (7.1 + 1.65 * math.sin(phase), -11, 8.4 + 1.45 * math.cos(phase))
    )
    camera.rotation_euler = (-camera.location).to_track_quat("-Z", "Y").to_euler()
    camera.rotation_euler.rotate_axis("Z", math.radians(-43 + 2 * math.sin(phase)))
    camera.keyframe_insert(data_path="location", frame=n + 1)
    camera.keyframe_insert(data_path="rotation_euler", frame=n + 1)

scene.frame_set(1)
scene.render.filepath = str(out / "orbit-")
bpy.ops.wm.save_as_mainfile(filepath=str(out / "tracking-shot.blend"))
if "--preview" in sys.argv:
    for frame in (1, 49, 97, 145):
        scene.frame_set(frame)
        scene.render.filepath = str(out / f"pose-{frame}.png")
        bpy.ops.render.render(write_still=True)
else:
    bpy.ops.render.render(animation=True)
