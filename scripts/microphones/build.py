"""Two tabletop microphones. Blender Z is up and -Y faces the speaker."""

import os
import sys
from math import cos, hypot, pi, sin, tau

import bpy
from mathutils import Matrix, Vector

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../stage-props"))
import kit
from kit import Part, block, boxy, lathe, rings, tube


for name, color, metallic in (
    ("Cast brass", "a48654", .38),
    ("Spring steel", "8f836f", .43),
    ("Nickel", "adb3b8", .43),
    ("Black enamel", "33353a", 0),
    ("Acoustic cloth", "1c1d20", 0),
    ("Braided lead", "4b332c", 0),
):
    kit.STUFFS[name] = (tuple(c / 255 for c in bytes.fromhex(color)), metallic)


def turned(part, profile, sides, material, at=(0, 0, 0), axis=None, closed=False):
    transform = Matrix.Translation(at)
    if axis:
        transform @= Matrix.Rotation(pi / 2, 4, axis)
    vertices, faces = lathe(profile, sides, not closed, not closed)
    if closed:
        last = len(vertices) - sides
        for i in range(sides):
            j = (i + 1) % sides
            faces.append((last + i, last + j, j, i))
    part.add(vertices, faces, material, transform)


def perforated_plate(part, height):
    """Square holes in a domed disk. The grid curves out to the circular rim."""
    radius, count = .143, 9
    vertices, faces, grid = [], [], {}

    def vertex(x, z):
        r = hypot(x, z)
        straight = .74 * radius
        if r > straight:
            edge = radius * r / max(abs(x), abs(z))
            curved = straight + (r - straight) * (radius - straight) / (edge - straight)
            x, z, r = x * curved / r, z * curved / r, curved
        vertices.append((x, -.113 + .039 * (r / radius) ** 2, height + z))
        return len(vertices) - 1

    def corners(x, z, span):
        return [(x - span, z - span), (x + span, z - span),
                (x + span, z + span), (x - span, z + span)]

    pitch = 2 * radius / count
    for i in range(count + 1):
        for j in range(count + 1):
            grid[i, j] = vertex(i * pitch - radius, j * pitch - radius)
    for i in range(count):
        for j in range(count):
            outer = [grid[i, j], grid[i + 1, j], grid[i + 1, j + 1], grid[i, j + 1]]
            x, z = (i + .5) * pitch - radius, (j + .5) * pitch - radius
            if not .01 < hypot(x, z) < .112:
                faces.append(outer)
                continue
            inner = [vertex(a, b) for a, b in corners(x, z, .0098)]
            for k in range(4):
                following = (k + 1) % 4
                faces.append((outer[k], outer[following], inner[following], inner[k]))
    part.add(vertices, faces, "Cast brass")


def carbon():
    height = .782
    stand, capsule, lead = (Part(name) for name in ("Pedestal and hoop", "Carbon capsule", "Braided cable"))
    turned(stand, [(.275, 0), (.297, .017), (.293, .042),
                   (.236, .065), (.168, .088), (.090, .100)], 24, "Nickel")
    turned(stand, [(.089, .089), (.089, .110), (.057, .125), (.042, .143),
                   (.032, .374), (.046, .386), (.046, .408), (.032, .417)], 12, "Cast brass")
    turned(stand, [(.347, -.012), (.363, -.012), (.368, -.004), (.368, .015),
                   (.362, .022), (.343, .022), (.343, -.007)],
           40, "Cast brass", (0, 0, height), "X", closed=True)

    turned(capsule, [(.146, -.042), (.176, -.033), (.192, -.012), (.198, .017),
                     (.195, .059), (.188, .071), (.148, .076), (.141, .067)],
           32, "Cast brass", (0, 0, height), "X")
    turned(capsule, [(.145, .068), (.145, .072)], 20, "Acoustic cloth", (0, 0, height), "X")
    perforated_plate(capsule, height)
    for a in [pi / 4 + i * pi / 2 for i in range(4)]:
        turned(capsule, [(.013, .069), (.013, .077), (.009, .081)], 6, "Cast brass",
               (.172 * cos(a), 0, height + .172 * sin(a)), "X")
    turned(capsule, [(.014, .110), (.014, .117), (.010, .121)], 10,
           "Cast brass", (0, 0, height), "X")

    # The eight tension springs share a single mesh. Each runs from an eyelet to a capsule lug.
    spring = Part("Tension spring")
    coil = [(0, 0, 0)]
    for i in range(41):
        a = i * tau / 5
        coil.append((.0085 * cos(a), .0085 * sin(a), .19 + .67 * i / 40))
    coil.append((0, 0, 1))
    # Build in metres before rescaling the axis, so that the wire stays round.
    spring.add(*tube([(x, y, z * .214) for x, y, z in coil], .003, 4), "Spring steel")
    first = spring.built(110)
    springs = []
    for side in (-1, 1):
        for up in (-1, 1):
            eye = Vector((side * .243, -.007, height + up * .243))
            loop = [(eye.x + .017 * cos(i * tau / 10), eye.y, eye.z + .017 * sin(i * tau / 10))
                    for i in range(10)]
            stand.add(*tube(loop, .005, 4, closed=True), "Cast brass")
            for x, z in [(side * .195, up * .031), (side * .031, up * .195)]:
                lug = Vector((x, -.006, height + z))
                direction = lug - eye
                start = eye + direction.normalized() * .016
                spring_object = first if not springs else first.copy()
                if springs:
                    bpy.context.scene.collection.objects.link(spring_object)
                spring_object.location = start
                spring_object.rotation_mode = "QUATERNION"
                spring_object.rotation_quaternion = direction.to_track_quat("Z", "Y")
                spring_object.scale.z = (lug - start).length / .214
                springs.append(spring_object)

    cable = [(.047, -.038, height - .185), (.086, -.055, .545),
             (.104, -.094, .481), (.071, -.133, .402), (0, -.146, .334)]
    for i in range(1, 29):
        t = i / 28
        angle = -pi / 2 - 2.35 * tau * t
        cable.append(((.146 + .023 * t) * cos(angle), (.146 + .023 * t) * sin(angle),
                      .334 - .212 * t))
    cable += [(-.205, .092, .069), (-.275, .093, .022), (-.365, .107, .012),
              (-.492, .168, .012), (-.654, .197, .012), (-.795, .178, .012)]
    lead.add(*tube(cable, .010, 6), "Braided lead")
    return [stand.built(100), capsule.built(100), lead.built(100), *springs]


def silver():
    stand, head = Part("Table stand"), Part("Slotted head")
    turned(stand, [(.269, 0), (.291, .015), (.284, .044),
                   (.232, .084), (.144, .108), (.060, .115)], 16, "Black enamel")
    turned(stand, [(.048, .111), (.044, .147), (.034, .159), (.034, .408)], 10, "Nickel")
    stand.add(*block((.122, .126, .141), (0, 0, .423)), "Nickel")
    for side in (-1, 1):
        turned(stand, [(.031, side * .056 - .011), (.031, side * .056 + .011)],
               8, "Black enamel", (0, 0, .425), "Y")

    # The screen is set in behind the widely spaced horizontal bars.
    head.add(*boxy([(.527, .419, .198), (1.020, .419, .198)], .082, 1), "Acoustic cloth")
    for cap in [[(.483, .329, .172), (.506, .446, .228), (.553, .487, .254)],
                [(.984, .487, .254), (1.033, .449, .228), (1.060, .336, .172)]]:
        head.add(*boxy(cap, .101, 2), "Nickel")
    outline = [(-.241, .043), (-.235, -.046), (-.184, -.105),
               (-.108, -.128), (.108, -.128), (.184, -.105), (.235, -.046), (.241, .043)]
    for i in range(7):
        z = .550 + i * .070
        width = .019
        vertices = [(x, y, z + dz) for dz in (0, width) for x, y in outline]
        faces = [(a, a + 1, a + 9, a + 8) for a in range(7)]
        head.add(vertices, faces, "Nickel")
    for x, y, width in [(-.156, -.113, .022), (.053, -.129, .027), (0, .103, .133)]:
        head.add(*block((width, .022, .456), (x, y, .768)), "Nickel")
    for side in (-1, 1):
        x = side * .240
        corners = [(x, .002, .544), (x, .043, .544), (x, .043, .992), (x, .002, .992)]
        head.add(corners, [(0, 1, 2, 3) if side > 0 else (3, 2, 1, 0)], "Nickel")

    stand = stand.built(95)
    head = head.built(85)
    pivot = Vector((0, 0, .457))
    tilt = Matrix.Rotation(-.10, 3, "X")
    for vertex in head.data.vertices:
        vertex.co = pivot + tilt @ (vertex.co - pivot)
    for obj in (stand, head):
        obj.scale = (.32,) * 3
    return [stand, head]


models = {"carbon-microphone": carbon, "silver-microphone": silver}
for name, build in models.items():
    kit.fresh()
    kit.told(name, build(), name)
