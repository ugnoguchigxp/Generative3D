"""The seated parametric dog from ./sheepdog.ts and the props used at the vet."""

import json
import os
import sys

import bpy
from mathutils import Matrix, Vector

import kit
from kit import Part, ball, block, lathe, tube

HIGH = 0.34
BACK = 0.15


def along(start, end):
    return Matrix.Translation(start) @ (end - start).to_track_quat("Z", "Y").to_matrix().to_4x4()


def bark_key(part, rows):
    """Mount a prop on the same posed bone that moves the dog."""
    part.shape_key_add(name="Basis")
    key = part.shape_key_add(name="bark")
    pose = Matrix((rows[:4], rows[4:8], rows[8:12], (0, 0, 0, 1)))
    for vertex in key.data:
        x, y, z = vertex.co
        x, y, z = pose @ Vector((x, z - HIGH, BACK - y))
        vertex.co = (x, BACK - z, HIGH + y)


def collar(neck, head, nose):
    # The base sits below the ears. The mouth of the cone clears the muzzle.
    base = neck + Vector((0, -.014, -.057))
    way = (head - neck).normalized().lerp((nose - base).normalized(), .20).normalized()
    long = (nose - base).dot(way) + .014
    fit = along(base, base + way)
    small, large = .134, .250
    clear = kit.stuff("glass").copy()
    clear.name = "glow-clear"
    surface = clear.node_tree.nodes["Principled BSDF"]
    surface.inputs["Metallic"].default_value = 0
    surface.inputs["Alpha"].default_value = .35
    part = Part("elizabethan-collar")
    wall = [(small, 0), (small + .046, .065), (large, long)]
    part.add(*lathe([(r + .002, z) for r, z in wall] + wall[::-1] +
                     [(small + .002, 0)], 40, False, False), clear.name, fit)
    for radius, z in ((small, 0), (large, long)):
        part.add(*lathe([(radius - .003, z - .005), (radius + .005, z - .005),
                         (radius + .008, z), (radius + .005, z + .005),
                         (radius - .003, z + .005), (radius - .003, z - .005)],
                        40, False, False), "enamel-teal", fit)
    return part.built()


def bandage(wrist, elbow):
    axis = (elbow - wrist).normalized()
    fit = along(wrist - axis * .03, elbow)
    part = Part("bandage")
    for i in range(4):
        z = i * .025
        radius = .048 + i * .004
        part.add(*lathe([(radius, z), (radius + .003, z + .003),
                         (radius + .005, z + .022), (radius + .004, z + .025)],
                        18, False, False), "enamel-cream" if i % 2 else "paper", fit)
    return part.built()


def table():
    part = Part("table")
    part.add(*block((.80, .94, .045), (0, .09, HIGH - .0225), .010), "steel")
    for x in (-.345, .345):
        for y in (-.315, .495):
            part.add(*tube([(x, y, 0), (x, y, HIGH - .04)], .020, 8), "enamel-grey")
    part.add(*tube([(-.345, .495, .10), (.345, .495, .10)], .012, 8), "enamel-grey")
    return part.built()


def built():
    kit.fresh()
    work = sys.argv[sys.argv.index("--") + 1]
    bpy.ops.import_scene.gltf(filepath=os.path.join(work, "sheepdog-body.glb"))
    dog = bpy.data.objects["dog"]
    mouth = bpy.data.objects["mouth"]
    for part in (dog, mouth):
        part.location += Vector((0, BACK, HIGH))
    with open(os.path.join(work, "sheepdog-fittings.json")) as file:
        fittings = json.load(file)
        # Animal coordinates use Y up and +Z forward. Blender has Z up and -Y forward.
        def joint(name):
            x, y, z = fittings[name]
            return Vector((x, BACK - z, HIGH + y))
    nose = joint("nose")
    tongue = Part("tongue")
    tongue.add(*ball(1, (0, nose.y + .012, nose.z - .043), (.021, .025, .010), 12, 8), "blush")
    cone = collar(joint("neck"), joint("head"), nose)
    tongue = tongue.built()
    bark_key(cone, fittings["barkNeck"])
    bark_key(tongue, fittings["barkJaw"])
    props = [cone, bandage(joint("wrist"), joint("elbow")), table(), tongue]
    kit.opened(props, far=.06, least=.65)
    kit.told("sheepdog", [dog, mouth, *props], "sheepdog")
