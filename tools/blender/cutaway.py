"""Background build from orbiter.blend. Pass a fresh output directory after --."""
import bpy
import collections
import sys
from pathlib import Path
from mathutils import Vector

out = Path(sys.argv[sys.argv.index("--") + 1])
out.mkdir(exist_ok=False)
scene = bpy.context.scene
assert Path(bpy.data.filepath).name == "orbiter.blend"
scene.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(out / "01-source.blend"))
buckets = collections.defaultdict(list)


def group(o):
    n = o.name.lower()
    side = "L" if o.location.x < 0 else "R"
    if n.startswith(("solar", "wing", "blue silicon", "photovoltaic", "cell row", "array")):
        return "array" + side
    if n.startswith(("star tracker", "tracker glass")):
        return "tracker" + side
    if n.startswith(("white bus", "captive")):
        return "module" + side
    if n.startswith("telemetry"):
        return "mast" + side
    if "reflector" in n or "feed horn" in n:
        return "dish"
    if n.startswith(("optical lens", "blue anti", "machined objective")):
        return "lens"
    if n.startswith(("front optical", "baffle", "telescope baffle")):
        return "hood"
    if n.startswith(("telescope", "optical", "black thermal")):
        return "barrel"
    if n.startswith(("forward mli", "broad forward", "radiator", "forward equipment",
                     "access plate", "bus service", "bus corner")):
        return "door"
    return "frame"


# Replace only the solid proxy in the scratch copy. Blender Z up, front along -Y.
bpy.data.objects.remove(bpy.data.objects["Primary spacecraft bus"], do_unlink=True)
for obj in scene.objects:
    if obj.type == "MESH":
        buckets[group(obj), obj.data.materials[0]].append(obj)


def material(prefix):
    return next(m for m in bpy.data.materials if m.name.startswith(prefix))


def box(part, pos, dims, mat, radius=.012):
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos)
    obj = bpy.context.object
    obj.dimensions = dims
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    if radius:
        bevel = obj.modifiers.new("Edge highlights", "BEVEL")
        bevel.width = min(radius, min(dims) * .36)
        bevel.segments = 2
    buckets[part, mat].append(obj)


white, alloy, dark, gold = map(material, ["Ceramic", "Aluminum", "Graphite", "MLI"])
pcb = bpy.data.materials.new("Teal solder mask")
pcb.use_nodes = True
pbs = pcb.node_tree.nodes.get("Principled BSDF")
pbs.inputs["Base Color"].default_value = (.012, .21, .19, 1)
pbs.inputs["Roughness"].default_value = .34

box("frame", (0,.68,0), (1.68,.12,1.42), white,.04)
box("frame", (0,.605,0), (1.45,.04,1.23), dark)
for sign in (-1,1):
    box("frame", (sign*.795,0,0), (.13,1.31,1.42), white,.04)
    box("frame", (0,0,sign*.665), (1.52,1.31,.13), white,.04)
    box("frame", (sign*.53,0,-.53), (.055,1.28,.06), alloy)
    for j in range(4):
        box("frame", (sign*.34,.54,-.43+j*.26), (.58,.11,.21), alloy)
box("door", (0,-.69,0), (1.71,.10,1.45), white,.035)
box("computer", (0,-.29,0), (1,.09,1.02), alloy)
box("computer", (0,-.35,0), (.94,.035,.96), pcb)
box("computer", (0,-.397,.035), (.38,.055,.38), dark)
box("computer", (0,-.43,.035), (.27,.016,.27), alloy)
for sign in (-1,1):
    for i in range(12):
        q = (i-5.5)*.028
        box("computer", (q,-.383,.035+sign*.214), (.011,.012,.06), gold,0)
        box("computer", (sign*.214,-.383,.035+q), (.06,.012,.011), gold,0)
    for i in range(4):
        box("computer", (sign*.335,-.397,-.265+i*.17), (.12,.055,.125), dark)
    for j in range(2):
        box("computer", (sign*.423,-.385,(-1)**j*.426), (.055,.035,.055), gold)
for i in range(24):
    box("computer", ((i-11.5)*.029,-.376,-.416), (.019,.015,.09), gold,0)
for z in (.33,-.30):
    for i in range(6):
        box("computer", ((i-2.5)*.075,-.385,z), (.053,.038,.072), dark)

# Bake modifiers before joining. Keep one primitive per moving group/material.
bpy.ops.object.select_all(action="DESELECT")
for (part,mat), pieces in buckets.items():
    for obj in pieces:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = pieces[0]
    bpy.ops.object.convert(target="MESH")
    if len(pieces)>1:
        bpy.ops.object.join()
    obj = bpy.context.object
    obj.name = part + "__" + mat.name.split()[0]
    obj["part"] = part
    bpy.ops.object.select_all(action="DESELECT")

bpy.ops.wm.save_as_mainfile(filepath=str(out / "02-assembly.blend"))
bpy.ops.export_scene.gltf(filepath=str(out / "assembly.glb"), export_format="GLB",
                          export_apply=True, export_extras=True, export_animations=False,
                          export_cameras=False, export_lights=False)


def bounds():
    return {o.name: (o["part"], o.data.materials[0].name, len(o.data.loop_triangles),
                     [o.matrix_world @ Vector(c) for c in o.bound_box])
            for o in bpy.context.scene.objects if o.type == "MESH"}


original = bounds()
cam = scene.camera
cam.animation_data_clear()
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.cycles.samples = 12
scene.cycles.use_denoising = True
def shot(name, span, target):
    cam.location = (4,-12,6)
    cam.rotation_euler = (Vector(target)-cam.location).to_track_quat("-Z","Y").to_euler()
    cam.data.ortho_scale = span
    scene.render.resolution_x, scene.render.resolution_y = 1440, 920
    scene.render.filepath = str(out / (name + ".png"))
    bpy.ops.render.render(write_still=True)


shot("closed",10.5,(0,0,0))
moves = dict(arrayL=(-1.52,0,0),arrayR=(1.52,0,0),dish=(-.32,0,1.3),
             barrel=(0,-1.5,-1),hood=(0,-2,-1.2),lens=(0,-2.4,-1.34),
             door=(1.85,-.7,0),computer=(0,-1.03,0))
for o in scene.objects:
    if o.type == "MESH":
        o.location += Vector(moves.get(o["part"],(0,0,0)))
shot("exploded",13.5,(0,0,.18))
shot("detail",5,(0,-1,0))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(out / "assembly.glb"))
result = bounds()
assert original.keys() == result.keys()
for name,(part,mat,tris,points) in original.items():
    data = result[name]
    assert data[:3] == (part,mat,tris), name
    assert max((a-b).length for a,b in zip(points,data[3])) < .001, name
axes = list(zip(*(p for data in result.values() for p in data[3])))
print("Verified",len(result),sum(x[2] for x in result.values()),[max(a)-min(a) for a in axes])
