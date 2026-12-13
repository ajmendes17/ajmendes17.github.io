import math
import os

import bpy
from mathutils import Vector

OUT = os.environ["ORBITER_OUT"]
os.makedirs(OUT)
# Reproducible factory-start build
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = int(os.environ.get("ORBITER_SAMPLES", "48"))
scene.cycles.use_denoising = True
scene.render.resolution_x = 1600
scene.render.resolution_y = 1200
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.render.image_settings.color_depth = "8"
scene.view_settings.view_transform = "AgX"
scene.render.filepath = os.path.join(OUT, "orbiter-final.png")

# World remains transparent; illumination comes from shaped studio lights.
world = bpy.data.worlds.new("Black space (transparent film)")
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = (
    0.008,
    0.015,
    0.035,
    1,
)
world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.12


def mat(name, color, metallic=0, rough=0.35, emission=None):
    m = bpy.data.materials.new(name)
    m.diffuse_color = (*color, 1)
    m.use_nodes = True
    bs = m.node_tree.nodes.get("Principled BSDF")
    bs.inputs["Base Color"].default_value = (*color, 1)
    bs.inputs["Metallic"].default_value = metallic
    bs.inputs["Roughness"].default_value = rough
    if emission:
        bs.inputs["Emission Color"].default_value = (*color, 1)
        bs.inputs["Emission Strength"].default_value = emission
    return m


navy = mat("Solar cell | deep cobalt silicon", (0.012, 0.045, 0.15), 0.42, 0.29)
blue = mat("Solar cell | subtle alternating blue", (0.02, 0.085, 0.23), 0.36, 0.3)
silver = mat("Titanium | satin silver", (0.47, 0.57, 0.65), 0.82, 0.24)
bright = mat("Aluminum | machined edges", (0.78, 0.84, 0.88), 0.75, 0.2)
charcoal = mat("Graphite thermal hardware", (0.025, 0.04, 0.055), 0.7, 0.26)
gold = mat("Multilayer insulation | gold foil", (0.68, 0.31, 0.045), 0.62, 0.24)
gold2 = mat("MLI | bright crinkle facets", (1.0, 0.62, 0.13), 0.52, 0.22)
# Fine foil wrinkles catch directional highlights without external textures.
for _m in (gold, gold2):
    _nodes = _m.node_tree.nodes
    _links = _m.node_tree.links
    _bs = _nodes.get("Principled BSDF")
    _noise = _nodes.new("ShaderNodeTexNoise")
    _noise.inputs["Scale"].default_value = 22
    _noise.inputs["Detail"].default_value = 3
    _noise.inputs["Roughness"].default_value = 0.72
    _bump = _nodes.new("ShaderNodeBump")
    _bump.inputs["Strength"].default_value = 0.28
    _bump.inputs["Distance"].default_value = 0.045
    _links.new(_noise.outputs["Fac"], _bump.inputs["Height"])
    _links.new(_bump.outputs["Normal"], _bs.inputs["Normal"])
black = mat("Optical glass | near black blue", (0.004, 0.018, 0.035), 0.35, 0.08)
glass = mat("Lens coating | blue AR glass", (0.015, 0.11, 0.2), 0.55, 0.12, 0.08)
white = mat("Ceramic white thermal finish", (0.78, 0.84, 0.86), 0.26, 0.28)


def assign(obj, material):
    obj.data.materials.append(material)
    return obj


def bevel(obj, amount=0.04, seg=3):
    mod = obj.modifiers.new("Soft manufactured edges", "BEVEL")
    mod.width = amount
    mod.segments = seg
    obj.modifiers.new("Weighted corner normals", "WEIGHTED_NORMAL")
    return obj


def cube(name, loc, scale, material, bevel_amt=0.035):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.name = name
    o.dimensions = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    assign(o, material)
    if bevel_amt:
        bevel(o, bevel_amt)
    return o


def cyl(
    name, loc, radius, depth, material, direction=(0, 0, 1), verts=64, bevel_amt=0.025
):
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=verts, radius=radius, depth=depth, location=loc
    )
    o = bpy.context.object
    o.name = name
    o.rotation_mode = "QUATERNION"
    o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(
        Vector(direction).normalized()
    )
    assign(o, material)
    if bevel_amt:
        bevel(o, bevel_amt, 3)
    return o


def uv_sphere(name, loc, scale, material):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = scale
    assign(o, material)
    return o


# Two continuous solar wings with wide chord, silver framing, cell seams and bus ties.
for side in (-1, 1):
    cx = side * 2.985
    length = 3.55
    width = 1.68
    cube(
        f"Solar wing {side:+} deep-blue substrate",
        (cx, 0, 0.24),
        (length, width, 0.075),
        navy,
        0.065,
    )
    for col in range(6):
        y = -width * 0.416 + col * (width / 6)
        cube(
            f"Blue silicon cell row {side}-{col}",
            (cx, y, 0.285),
            (length - 0.12, width / 6 - 0.025, 0.014),
            blue if col % 2 == 0 else navy,
            0.012,
        )
    # hairline silver fingers and strong row seams across the array face
    for k in range(1, 19):
        xx = cx - length / 2 + k * length / 19
        cube(
            f"Photovoltaic silver finger {side}-{k}",
            (xx, 0, 0.298),
            (0.009, width - 0.05, 0.008),
            bright,
            0.002,
        )
    for k in range(1, 6):
        yy = -width / 2 + k * width / 6
        cube(
            f"Cell row busline {side}-{k}",
            (cx, yy, 0.299),
            (length - 0.06, 0.014, 0.008),
            silver,
            0.002,
        )
    for y in (-width / 2, width / 2):
        cube(
            f"Wing titanium long rail {side}",
            (cx, y, 0.27),
            (length + 0.04, 0.052, 0.075),
            silver,
            0.018,
        )
    for x in (cx - length / 2, cx + length / 2):
        cube(
            f"Wing titanium end rail {side}",
            (x, 0, 0.27),
            (0.05, width, 0.075),
            silver,
            0.018,
        )
    # articulated root hardware bridges bus edge to the flush inner array edge
    cube(
        f"Array deployment hinge {side}",
        (side * 0.99, 0, 0.16),
        (0.28, 0.66, 0.24),
        silver,
        0.045,
    )
    cyl(
        f"Array hinge shaft {side}",
        (side * 0.99, 0, 0.32),
        0.072,
        0.94,
        silver,
        (0, 1, 0),
    )
    cube(
        f"Array root bridge beam {side}",
        (side * 1.03, 0, 0.09),
        (0.52, 0.14, 0.12),
        bright,
        0.018,
    )
    cube(
        f"Array root fairing {side}",
        (side * 1.20, 0, 0.19),
        (0.16, 0.36, 0.20),
        white,
        0.025,
    )

# Central spacecraft bus, white structural core and gold MLI quilt layers.
cube("Primary spacecraft bus", (0, 0, 0.0), (1.72, 1.48, 1.46), white, 0.105)
cube("Forward avionics deck", (0, -0.02, 0.66), (1.2, 1.04, 0.18), silver, 0.07)
cube("Gold MLI blanket main", (0, 0.52, 0.66), (1.48, 0.74, 0.58), gold, 0.12)
# Large wrapped MLI faces, layered with irregular folded strips and crease highlights.
cube(
    "Broad forward gold MLI panel",
    (0.43, -0.758, 0.02),
    (0.58, 0.055, 1.16),
    gold,
    0.055,
)
cube(
    "Broad upper gold MLI panel", (-0.05, 0.18, 0.759), (1.48, 0.76, 0.055), gold, 0.055
)
for i in range(13):
    z = -0.52 + i * 0.088
    cube(
        f"Forward MLI wrinkle fold {i}",
        (0.43, -0.795, z),
        (0.54, 0.018, 0.018 if i % 3 else 0.034),
        gold2 if i % 3 == 0 else gold,
        0.008,
    ).rotation_euler[1] = (-1 if i % 2 else 1) * 0.035
for i in range(11):
    x = -0.72 + i * 0.135
    cube(
        f"Top MLI crumple ridge {i}",
        (x, 0.18, 0.796),
        (0.018, 0.70, 0.018 if i % 3 else 0.032),
        gold2 if i % 3 == 1 else gold,
        0.008,
    ).rotation_euler[0] = (-1 if i % 2 else 1) * 0.045
# overlapping folded foil strips and faceted tabs on side and top create crinkled texture
for i in range(9):
    x = -0.59 + i * 0.148
    cube(
        f"Foil pleat top {i}",
        (x, 0.50, 0.84),
        (0.055, 0.52, 0.045),
        gold2 if i % 3 == 0 else gold,
        0.018,
    ).rotation_euler[1] = (-1 if i % 2 else 1) * 0.055
for i in range(7):
    z = -0.45 + i * 0.14
    cube(
        f"Foil side quilt {i}",
        (0.77, 0.49, z),
        (0.045, 0.48, 0.075),
        gold2 if i % 2 == 0 else gold,
        0.018,
    ).rotation_euler[1] = 0.08
# White struts / corner brackets and dark radiator panel
for x in (-0.63, 0.63):
    for y in (-0.48, 0.48):
        cube("Corner load-bearing post", (x, y, 0), (0.12, 0.12, 1.18), bright, 0.025)
cube("Radiator panel", (0, -0.59, 0.12), (1.08, 0.055, 0.74), charcoal, 0.045)
for i in range(5):
    cube(
        f"Radiator fin {i}",
        (-0.42 + i * 0.21, -0.63, 0.12),
        (0.035, 0.035, 0.62),
        silver,
        0.01,
    )
# A pair of recessed service panels and cooling slots break up the bus faces.
cube(
    "Forward equipment access plate",
    (-0.43, -0.775, -0.28),
    (0.47, 0.035, 0.42),
    silver,
    0.035,
)
cube("Access plate inset", (-0.43, -0.797, -0.28), (0.39, 0.012, 0.33), charcoal, 0.018)
for i in range(6):
    cube(
        f"Bus service vent slot {i}",
        (-0.55 + i * 0.047, -0.807, -0.28),
        (0.018, 0.009, 0.24),
        silver,
        0.006,
    )
for x in (-0.66, 0.66):
    cube(
        "Bus corner diagonal gusset",
        (x, -0.69, 0.49),
        (0.12, 0.10, 0.18),
        bright,
        0.018,
    ).rotation_euler[1] = (-1 if x < 0 else 1) * 0.30
# Side-mounted white equipment boxes, latches and fasteners
for side in (-1, 1):
    cube(
        f"White bus side electronics {side}",
        (side * 0.79, -0.20, -0.10),
        (0.24, 0.42, 0.53),
        white,
        0.055,
    )
    for z in (-0.28, 0.02, 0.30):
        cyl(
            "Captive titanium fastener",
            (side * 0.925, -0.20, z),
            0.035,
            0.018,
            silver,
            (1, 0, 0),
            24,
            0.004,
        )

# Telescope points toward front/viewer and slightly down. Nested barrel, baffles, rings and lens.
dir = Vector((0, -0.86, -0.30)).normalized()
base = Vector((0.05, -0.46, 0.17))


def along(d):
    return base + dir * d


cyl("Telescope mounting yoke", along(0.06), 0.32, 0.20, white, dir)
cyl("Optical instrument shoulder", along(0.23), 0.265, 0.28, silver, dir)
cyl("Black thermal barrel", along(0.52), 0.225, 0.46, charcoal, dir)
cyl("Telescope barrel armor", along(0.53), 0.205, 0.34, silver, dir)
cyl("Front optical baffle", along(0.80), 0.28, 0.16, bright, dir)
cyl("Baffle inner shadow", along(0.892), 0.222, 0.035, black, dir, 64)
cyl("Optical lens cell", along(0.916), 0.186, 0.025, black, dir)
cyl("Blue anti-reflection objective", along(0.934), 0.156, 0.012, glass, dir, 64, 0.004)
# concentric retaining rings around aperture
for d, r in ((0.87, 0.255), (0.902, 0.215)):
    bpy.ops.mesh.primitive_torus_add(
        major_radius=r,
        minor_radius=0.018,
        major_segments=64,
        minor_segments=12,
        location=along(d),
    )
    t = bpy.context.object
    t.name = "Machined objective retaining ring"
    t.rotation_mode = "QUATERNION"
    t.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(dir)
    assign(t, silver)
# Sun hood petals around optical nose
for a in range(8):
    ang = 2 * math.pi * a / 8
    p = along(0.84) + Vector((math.cos(ang) * 0.275, math.sin(ang) * 0.275, 0))
    uv_sphere("Telescope baffle fastener", p, (0.025, 0.025, 0.025), bright)
# star tracker / small optics on bus top
for x in (-0.38, 0.38):
    cube("Star tracker pedestal", (x, -0.34, 0.84), (0.25, 0.20, 0.17), silver, 0.035)
    cyl(
        "Star tracker objective",
        (x, -0.45, 0.88),
        0.085,
        0.10,
        black,
        (0, -0.20, 1),
        40,
        0.012,
    )
    cyl(
        "Tracker glass",
        (x, -0.505, 0.89),
        0.061,
        0.008,
        glass,
        (0, -0.20, 1),
        40,
        0.003,
    )
# High-gain reflector: a true concave parabolic bowl, rim, three feed struts and feed horn.
center = Vector((-0.48, 0.39, 0.97))
normal = Vector((0.10, -0.08, 1)).normalized()
rot = Vector((0, 0, 1)).rotation_difference(normal)
verts = []
faces = []
rings = 12
segs = 48
radius = 0.34
for ri in range(rings + 1):
    r = radius * ri / rings
    for j in range(segs):
        a = 2 * math.pi * j / segs
        # dish opens along +normal; center is recessed and rim is forward
        z = -0.16 * (1 - (r / radius) ** 2)
        v = Vector((r * math.cos(a), r * math.sin(a), z))
        verts.append(center + rot @ v)
for ri in range(rings):
    for j in range(segs):
        a = ri * segs + j
        b = ri * segs + (j + 1) % segs
        faces.append((a, b, b + segs, a + segs))
mesh = bpy.data.meshes.new("Parabolic reflector mesh")
mesh.from_pydata(verts, [], faces)
mesh.update()
dish = bpy.data.objects.new("Concave high-gain antenna reflector", mesh)
scene.collection.objects.link(dish)
assign(dish, bright)
solid = dish.modifiers.new("Thin formed reflector shell", "SOLIDIFY")
solid.thickness = 0.012
# thin machined perimeter rim
bpy.ops.mesh.primitive_torus_add(
    major_radius=radius,
    minor_radius=0.018,
    major_segments=64,
    minor_segments=12,
    location=center + rot @ Vector((0, 0, 0)),
)
rim = bpy.context.object
rim.name = "Reflector rolled silver rim"
rim.rotation_mode = "QUATERNION"
rim.rotation_quaternion = rot
assign(rim, silver)
# feed struts converge at a small focal horn in front of the bowl
focal = center + rot @ Vector((0, 0, 0.43))
for a in range(3):
    angle = 2 * math.pi * a / 3
    root = center + rot @ Vector(
        (0.23 * math.cos(angle), 0.23 * math.sin(angle), -0.035)
    )
    vec = focal - root
    mid = (root + focal) / 2
    strut = cyl(
        "Reflector tripod feed strut", mid, 0.018, vec.length, bright, vec, 20, 0.005
    )
cyl("Antenna feed horn", focal, 0.065, 0.18, white, normal, 32, 0.012)
# small GPS / telemetry antenna rods
for x in (-0.54, 0.54):
    cyl(
        "Telemetry antenna mast",
        (x, 0.05, 1.24),
        0.016,
        0.68,
        silver,
        (0, 0, 1),
        20,
        0.004,
    )
    uv_sphere("Telemetry antenna cap", (x, 0.05, 1.60), (0.043, 0.043, 0.034), white)


# Lighting: hard amber low sun from right, cool large softbox from top-left, slim rim.
def area(name, loc, power, color, size, target, shape="DISK", size_y=None):
    d = bpy.data.lights.new(name, "AREA")
    d.energy = power
    d.color = color
    d.shape = shape
    d.size = size
    if size_y is not None:
        d.size_y = size_y
    o = bpy.data.objects.new(name, d)
    scene.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(target) - o.location).to_track_quat("-Z", "Y").to_euler()
    return o


area(
    "Warm sunrise hard rim from lower right",
    (6, -1, -3),
    2300,
    (1, 0.48, 0.20),
    0.8,
    (0, 0, 0),
)
area(
    "Cool silver fill from upper left", (-5, -7, 7), 1350, (0.43, 0.68, 1), 5, (0, 0, 0)
)
area("Cold edge rim behind", (1, 5, 4), 1900, (0.34, 0.62, 1), 3, (0, 0, 0.1))
area(
    "Soft frontal telescope glint", (4, -8, 2), 520, (0.85, 0.92, 1), 2, (0, -0.5, 0.1)
)
# Camera oblique 3/4; a modest camera roll sets panel wings to the requested rising diagonal.
bpy.ops.object.camera_add(location=(8, -11, 7))
cam = bpy.context.object
cam.name = "Hero camera | 3/4 oblique"
target = Vector((0, 0, 0))
cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
cam.rotation_euler.rotate_axis("Z", math.radians(-44))
cam.data.type = "ORTHO"
cam.data.ortho_scale = 8.8
scene.camera = cam
# transparent film and restrained highlight management
scene.render.image_settings.color_mode = "RGBA"
scene.render.film_transparent = True
scene.render.filepath = os.path.join(OUT, "orbiter-final.png")
# save source and render
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "orbiter-final.blend"))
bpy.ops.render.render(write_still=True)
print("ORBITER_RENDER", scene.render.filepath)
