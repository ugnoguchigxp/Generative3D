"""A Pisan campanile with a suspended stone for the tale of the turning Earth.

Blender Z is up, and the entrance faces -Y. The masonry leans to +X and
straightens slightly at the bell chamber. The footing stays level, and the
stone's origin and clearance match its vertical drop in modelled/earth.ts.
"""
import math

import bpy
from mathutils import Matrix

import kit
from kit import Part, ball, block, lathe, tube
from pendulums import done


IVORY = "pisa-marble"
MOULDING = "pisa-moulding"
ASHLAR = "pisa-ashlar"
REVEAL = "pisa-reveal"
BRONZE = "pisa-bronze"

FRONT = -math.pi / 2
GALLERY = 1.63
STOREY = 0.965
BELFRY = GALLERY + 6 * STOREY
# The suspension sits on the leaning side. Its depth clears the plinth even
# when the tower moves sideways and returns past the stationary stone.
STONE = (0.74, 1.74, 8.43)
SLOPE = math.tan(math.radians(4.8))


def polar(radius, angle, height):
    return radius * math.cos(angle), radius * math.sin(angle), height


def strip(part, lower, upper, material, inward=False):
    """A surface between two rows running counterclockwise around the tower."""
    count = len(lower)
    faces = [(i, i + 1, count + i + 1, count + i) for i in range(count - 1)]
    part.add(lower + upper, [face[::-1] for face in faces] if inward else faces, material)


def column(part, angle, radius, foot, spring, scale=1.0, sides=8):
    # The carved base, tapered shaft, and flared capital share a single profile.
    profile = [
        (0.049, foot),
        (0.031, foot + 0.054),
        (0.026, spring - 0.070),
        (0.046, spring - 0.028),
        (0.051, spring + 0.006),
    ]
    part.add(
        *lathe([(r * scale, z) for r, z in profile], sides, False, False),
        IVORY,
        Matrix.Translation(polar(radius, angle, 0)),
    )


def arch(part, center, outer, back, spring, top, half, rise, segments=8, blind=False):
    """A radial arch with a projecting archivolt and a solid soffit."""
    def curve(radius, width, height):
        return [
            polar(
                radius,
                center - width * math.cos(math.pi * i / segments),
                spring + height * math.sin(math.pi * i / segments),
            )
            for i in range(segments + 1)
        ]

    opening = half - 0.023
    front = curve(outer, opening, rise)
    rear = curve(back, opening, rise)
    trim = curve(outer, half, rise + 0.034)
    ceiling = [(x, y, top) for x, y, _ in curve(outer - 0.013, half, rise)]
    inner_top = [(x, y, top) for x, y, _ in curve(back, half, rise)]
    strip(part, rear, front, REVEAL)
    strip(part, front, trim, MOULDING)
    strip(part, trim, ceiling, IVORY)
    if not blind:
        strip(part, rear, inner_top, IVORY, inward=True)


def cornice(part, z, radius):
    """Projecting circular floor slab, with a recessed band under the lip."""
    rows = [
        (radius - 0.063, z - 0.080),
        (radius - 0.034, z - 0.060),
        (radius - 0.034, z - 0.030),
        (radius, z - 0.019),
        (radius, z + 0.017),
        (radius - 0.021, z + 0.028),
    ]
    part.add(*lathe(rows, 36, False), MOULDING)


def lower_storey(part):
    bays = 12
    radius = 1.225
    half = math.pi / bays
    portal_spring = 0.97

    # The doorway has a real reveal and a recessed door. The other eleven
    # arches are blind, with diamonds and slate bands set into the masonry.
    for i in range(bays):
        angle = FRONT + math.tau * i / bays
        door = i == 0
        arch(
            part, angle, radius + 0.056, radius - (0.16 if door else 0.014),
            portal_spring if door else 1.05, GALLERY - 0.04, half,
            0.28 if door else 0.29, blind=not door,
        )
        if door:
            reveal = radius - 0.16
            span = half - 0.023
            for side in (-1, 1):
                a = angle + side * span
                edge = [polar(r, a, 0.26) for r in (reveal, radius + 0.056)]
                strip(part, edge, [(x, y, portal_spring) for x, y, _ in edge], REVEAL, inward=side < 0)
            door_edge = [
                polar(reveal - 0.004, angle - span * math.cos(math.pi * k / 8),
                      portal_spring + 0.28 * math.sin(math.pi * k / 8))
                for k in range(9)
            ]
            strip(part, [(x, y, 0.26) for x, y, _ in door_edge], door_edge, "back")
        else:
            angles = [angle + half * (j / 2 - 1) for j in range(5)]
            courses = (
                (0.25, 0.48, IVORY), (0.48, 0.505, ASHLAR),
                (0.505, 0.72, IVORY), (0.72, 0.745, ASHLAR),
                (0.745, 1.44, IVORY),
            )
            for low, high, material in courses:
                strip(
                    part, [polar(radius, a, low) for a in angles],
                    [polar(radius, a, high) for a in angles], material,
                )
            diamond = [(-0.052, 1.08), (0, 1.005), (0.052, 1.08), (0, 1.155)]
            part.add([polar(radius + 0.004, angle + u, z) for u, z in diamond], [(0, 1, 2, 3)], ASHLAR)
        column(part, angle + half, radius + 0.018, 0.31, 1.05, 1.12)


def gallery(part):
    bays = 18
    half = math.pi / bays
    radius = 1.192
    cornice(part, 0, radius + 0.081)
    part.add(*lathe([(0.793, 0), (0.793, STOREY)], 36, False, False), ASHLAR)
    for i in range(bays):
        angle = FRONT + math.tau * i / bays
        column(part, angle + half, radius - 0.024, 0.033, 0.635, sides=6)
        arch(part, angle, radius, radius - 0.086, 0.635,
             STOREY - 0.047, half, 0.176, 6)
    part.places = [(x + SLOPE * z, y, z - SLOPE * x) for x, y, z in part.places]


def bell_chamber(part, bells):
    cornice(part, BELFRY, 1.275)
    bays = 6
    half = math.pi / bays
    for i in range(bays):
        angle = FRONT + math.tau * i / bays
        column(part, angle + half, 0.878, BELFRY + 0.041, 8.205, 1.76)
        arch(part, angle, 0.924, 0.762, 8.205, 8.627, half, 0.352)

    # Open stone parapet above the bells.
    part.add(*lathe([
        (0.928, 8.618), (0.979, 8.649), (0.979, 8.693),
        (0.929, 8.706), (0.927, 8.785), (0.957, 8.798),
        (0.957, 8.830), (0.785, 8.830), (0.785, 8.650),
    ], 36, False, False), MOULDING)
    for angle, offset, bottom, size in (
        (FRONT, 0.14, 7.73, 1.0),
        (FRONT + 2.1, 0.49, 7.86, 0.70),
        (FRONT - 2.0, 0.43, 7.92, 0.65),
    ):
        x, y, _ = polar(offset, angle, 0)
        profile = [(0.135, 0.02), (0.227, 0), (0.236, 0.032), (0.192, 0.064),
                   (0.146, 0.165), (0.133, 0.270), (0.097, 0.320), (0.045, 0.332)]
        bells.add(*lathe([(r * size, z * size + bottom) for r, z in profile], 12, False),
                  BRONZE, Matrix.Translation((x, y, 0)))
        bells.add(*ball(0.043 * size, (x, y, bottom - 0.015), n=6, m=3), BRONZE)
        beam_z = bottom + 0.356 * size
        part.add(*block((1.47, 0.069, 0.046), (0, y, beam_z)), "walnut")
        bells.add(*tube([(x, y, bottom + 0.327 * size), (x, y, beam_z)], 0.023, 6), "iron")


def lean(point):
    x, y, z = point
    # The early courses ease into the inclined shaft. The last storey corrects
    # part of the lean, as in the original campanile.
    correction = 0.029
    shift = SLOPE * max(0, z - 0.25) - correction * max(0, z - BELFRY)
    pitch = SLOPE * min(1, max(0, (z - 0.25) / 0.29))
    if z >= BELFRY:
        pitch -= correction * min(1, (z - BELFRY) / 0.37)
    return x + shift, y, z - pitch * x


def drop_rig(part):
    x, y, z = STONE
    # The outrigged timber rests across the parapet, and a diagonal brace
    # carries its overhang down to the rim of the bell chamber.
    tip = (x, y, 8.865)
    rest = (0.69, -0.90, 8.865)
    part.add(*tube([tip, rest], 0.081, 4), "walnut")
    brace = lean(polar(0.91, math.pi / 3, 8.36))
    part.add(*tube([brace, (0.73, 1.38, 8.845)], 0.055, 4), "walnut")
    part.add(*tube([(x, y, 8.856), (x, y, z + 0.176)], 0.017, 6), "strap")


def built():
    kit.fresh()
    kit.STUFFS.update({
        IVORY: ((0.86, 0.82, 0.74), 0.0),
        MOULDING: ((0.92, 0.88, 0.79), 0.0),
        ASHLAR: ((0.72, 0.71, 0.66), 0.0),
        REVEAL: ((0.75, 0.72, 0.65), 0.0),
        BRONZE: ((0.43, 0.35, 0.24), 0.45),
    })
    masonry, bells, level = Part("masonry"), Part("bells"), Part("gallery")
    lower_storey(masonry)
    bell_chamber(masonry, bells)
    for part in (masonry, bells):
        part.places = [lean(p) for p in part.places]
    gallery(level)
    masonry.add(*lathe([
        (1.53, 0), (1.53, 0.122), (1.434, 0.133),
        (1.434, 0.171), (1.366, 0.187), (1.366, 0.237),
        (1.293, 0.257), (1.293, 0.295), (1.201, 0.314),
    ], 48, False), MOULDING)

    objects = done("stonetower", [masonry, bells, level], far=0.36, angle=33)
    # Each gallery is a linked mesh; the complete building is one moving part
    # for the player, independent of the falling stone and the ground beneath it.
    collection = bpy.context.scene.collection
    tower = bpy.data.objects.new("tower", None)
    collection.objects.link(tower)
    body, chimes, first = objects
    body.parent = chimes.parent = tower
    for floor in range(6):
        item = first if floor == 0 else first.copy()
        if floor:
            collection.objects.link(item)
        item.parent = tower
        item.location = lean((0, 0, GALLERY + floor * STOREY))
    kit.told("stonetower", objects, "stonetower")


def drop():
    """The prop for the thought experiment, in the tower's frame of reference."""
    kit.fresh()
    still, tower, stone = Part("still"), Part("tower"), Part("stone")
    still.add(*lathe([(1.94, 0), (1.90, 0.012)], 48, False), "sand")
    tower.add(*lathe([(1.96, 0.004), (1.98, 0.05), (1.90, 0.09)], 48, False), "leaf")
    drop_rig(tower)
    stone.add(*ball(0.22, STONE, (1, 0.92, 0.86), n=8, m=6), "iron")
    objects = done("stonetower-drop", [still, tower, stone], far=0.36, angle=33)
    kit.told("stonetower-drop", objects, "stonetower-drop")
