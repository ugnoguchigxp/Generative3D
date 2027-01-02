"""The seven crossings, as a relief map seen from above, mounted like a picture.
Centimetres on the map, east and north. The paths are also the guide for the bead in bridges.ts."""
import math

import bpy
from mathutils import Matrix, Vector

import kit
from kit import Part, block, lathe
from maternity import again
from pendulums import done, strip

# Left island, upper bank, lower bank, right island.
A, C, B, D = (-32, 0), (0, 28), (0, -28), (34, 0)
CROSSINGS = [(-46, 16), (-18, 16), (-46, -16), (-18, -16), (1, 0), (34, 16), (34, -16)]
# The two banks have a different profile. The river forks on the left.
LAND = [
    [(-55, 0), (-49, -9), (-33, -10), (-17, -9), (-8, -5), (-7, 4), (-14, 9), (-34, 10), (-48, 9)],
    [(9, -4), (16, -9), (32, -10), (50, -8), (65, -9), (65, 9), (46, 7), (28, 10), (14, 8), (9, 4)],
    [(-65, 8), (-53, 21), (-42, 23), (-27, 21), (-14, 23), (3, 19), (20, 20), (34, 23), (55, 19), (65, 21), (65, 36), (-65, 36)],
    [(-65, -36), (65, -36), (65, -19), (52, -18), (37, -22), (22, -21), (4, -17), (-17, -22), (-38, -23), (-51, -21), (-65, -9)],
]


def place(x, y, z):
    return Matrix.Translation((x, y, z))


def tile(part, x, y, z, w, d, h, colour):
    part.add(*block((w, d, h), (x, y, z)), colour)


def paint(part, x, y, z, w, d, of, to=None):
    part.add([(x + w * i / 2, y + d * j / 2, z) for i, j in [(-1, -1), (1, -1), (1, 1), (-1, 1)]],
             [(0, 1, 2, 3)], of, to)


def circle(part, p, r, z, of):
    n = 20 if r > 2 else 8
    part.add([(p[0] + r * math.cos(i * math.tau / n), p[1] + r * math.sin(i * math.tau / n), z)
              for i in range(n)], [tuple(range(n))], of)


def path(i):
    x, y = CROSSINGS[i]
    if not y:
        return [A, D]
    return [A if i < 4 else D, (x, y), C if y > 0 else B]


def trace(part, i, wide, z, colour):
    points = path(i)
    for a, b in zip(points, points[1:]):
        strip(part, a, b, wide, z, colour)
    for p in points[1:-1]:
        circle(part, p, wide / 2, z, colour)


def frame(part):
    tile(part, 0, 0, -3, 136, 78, 4, "walnut")
    paint(part, 0, 0, -0.8, 133, 75, "pine")
    paint(part, 0, 0, -0.35, 131, 73, "slate")
    for s in [-1, 1]:
        tile(part, s * 53, -39.5, 0, 14, 1, 20, "walnut")
        for y in [-37.6, 37.6]:
            circle(part, (s * 66.5, y), 0.85, 0.1, "lamp-pale")


def town(land, streets, roofs):
    tile(land, 0, 0, 0.2, 130, 72, 0.4, "river-blue")
    for i, shore in enumerate(LAND):
        levels = [[(x, y, h) for x, y in shore] for h in [0.4, 1.35]]
        land.add(*kit.rings(levels, False), "meadow" if i == 1 else "parchment")
    for s in [-1, 1]:
        for x, y, length in [(-61, 5, 5), (-54, 13, 6), (-36, 16, 8), (-34, 13, 4), (-9, 14, 6), (11, 14, 7), (24, 16, 5), (45, 14, 6), (55, 12, 3), (58, 15, 7)]:
            strip(land, (x - length / 2, y * s), (x + length / 2, y * s), 0.55, 0.5, "foam")
        for x in [-46, -18, 34]:
            strip(streets, (x, s * 4), (x, s * 9), 2.2, 1.43, "road")
            strip(streets, (x, s * 22), (x, s * 35), 2.2, 1.43, "road")
        strip(streets, (-60, s * 26), (61, s * 26), 2.2, 1.44, "road")
    strip(streets, (-51, 0), (57, 0), 2.4, 1.45, "road")
    for x in [-46, -18, 34]:
        strip(streets, (x, -6), (x, 6), 2.2, 1.44, "road")

    def house(x, y, w, d, high, roof):
        h, a, b = 1.36, w / 2, d / 2
        roofs.add([(-a, -b, h), (a, -b, h), (a, b, h), (-a, b, h), (-a, 0, h + high), (a, 0, h + high)],
                  [(0, 1, 5, 4), (4, 5, 2, 3), (0, 4, 3), (1, 2, 5)], roof, place(x, y, 0))

    for s in [-1, 1]:
        for k, x in enumerate([-57, -40, -32, -25, -11, 10, 21, 42, 51, 59]):
            house(x, s * (31 + k % 2), 5 + k % 3, 4.5, 1.8 + k % 2, ["brick", "clay-red", "slate"][k % 3])
    for x, y in [(-39, -5), (-31, -5), (-24, -5), (-38, 5), (19, -5), (26, -5), (46, 4), (53, 4)]:
        house(x, y, 5.5, 4.5, 2, "clay-red")
    house(-27, 5, 12, 4.5, 3, "slate")
    tile(roofs, -32, 5, 4, 3.5, 3.5, 5.5, "paper")
    roofs.add(*lathe([(2.8, 6.75), (0.2, 10)], 4), "tower", place(-32, 5, 0) @ Matrix.Rotation(math.pi / 4, 4, "Z"))
    for x, y in [(14, 3), (21, 5), (27, 4), (43, -4), (50, -5), (58, -4), (-59, 24), (54, -23)]:
        roofs.add(*lathe([(1.4, 1.4), (2.1, 3), (0.6, 5)], 6), "trees", place(x, y, 0))


def deck(part, i):
    x, y = CROSSINGS[i]
    to = place(x, y, 0) @ Matrix.Rotation(0 if y else math.pi / 2, 4, "Z")
    part.add(*block((6.5, 18, 0.75), (0, 0, 1.9)), "planks", to)
    for j in range(-7, 8, 3):
        paint(part, 0, j, 2.35, 6, 0.3, "walnut", to)
    for side in [-2.95, 2.95]:
        paint(part, side, 0, 2.4, 0.75, 18, "ink", to)


def digit(part, p, number):
    for i, on in enumerate({3: "1111100", 5: "1011101"}[number]):
        if on == "0":
            continue
        x, y = [(0, 3.2), (2, 1.6), (0, 0), (2, -1.6), (0, -3.2), (-2, -1.6), (-2, 1.6)][i]
        w, h = (5.3, 1.35) if x == 0 else (1.35, 3.4)
        paint(part, p[0] + x, p[1] + y, 5.7, w, h, "ink")


def built(kind):
    kit.fresh()
    kit.STUFFS.update({name: (colour, 0.0) for name, colour in {
        "river-blue": (0.27, 0.53, 0.62), "foam": (0.63, 0.80, 0.80), "road": (0.92, 0.82, 0.64),
        "meadow": (0.58, 0.67, 0.47), "tower": (0.22, 0.44, 0.44), "trees": (0.30, 0.44, 0.31),
        "parchment": (0.79, 0.68, 0.50), "clay-red": (0.73, 0.39, 0.28), "brick": (0.55, 0.26, 0.22),
        "slate": (0.16, 0.25, 0.31), "planks": (0.85, 0.54, 0.30), "chalk": (0.64, 0.82, 0.80)
    }.items()})
    still = Part("frame")
    frame(still)
    parts, flat = [still], []
    if kind != "lines":
        land, streets, roofs, decks = [Part(n) for n in ["land", "streets", "roofs", "decks"]]
        town(land, streets, roofs)
        if kind == "walk":
            for piece in [land, streets]:
                for face, of in zip(piece.faces, piece.stuffs):
                    still.add([piece.places[i] for i in face], [tuple(range(len(face)))], of)
            parts.extend([roofs, decks])
        else:
            parts.extend([land, streets, roofs, decks])
        if kind == "walk":
            extra, viaduct = Part("extra"), Part("viaduct")
            parts.extend([extra, viaduct])
            tile(viaduct, -46, 0, 3.3, 7.5, 56, 0.6, "stone")
            for x in [-49.4, -42.6]:
                paint(viaduct, x, 0, 3.8, 0.7, 56, "ink")
            for j in range(5):
                tile(viaduct, -42 + j * 1.5, 0, 3.2 - j * 0.4, 1.5, 6.5, 0.5, "paper" if j % 2 == 0 else "slate")
        for i in range(7):
            deck(extra if kind == "walk" and i in (1, 3) else decks, i)
    if kind != "walk":
        dots, lines = Part("dots"), Part("lines")
        flat.extend([dots, lines])
        for p in [A, B, C, D]:
            circle(dots, p, 6.5, 5.0, "slate")
            circle(dots, p, 5.6, 5.4, "lamp-pale")
        last = lines
        if kind == "lines":
            last = Part("seventh")
            flat.append(last)
        for i in range(7):
            trace(lines if i < 6 else last, i, 1.75, 3.4, "chalk")
    if kind == "lines":
        for i in range(7):
            light = Part(f"lit{i}")
            trace(light, i, 2.9, 4.3, "clay-red")
            flat.append(light)
        for p, n, name in [(A, 5, "five"), (C, 3, "north"), (B, 3, "south"), (D, 3, "east")]:
            count = Part(name)
            digit(count, p, n)
            flat.append(count)
    if kind != "town":
        bead = Part("bead")
        circle(bead, (0, 0), 4.25, 7.4, "ink")
        circle(bead, (0, 0), 3.55, 7.7, "ribbon")
        circle(bead, (0, 0), 1.85, 8, "paper")
        flat.append(bead)
    name = f"bridges-{kind}"
    # A relief seen square on. Its floor is the bottom of the two feet.
    stand = place(0, 0, 0.4) @ Matrix.Rotation(math.pi / 2, 4, "X") @ Matrix.Scale(0.01, 4)
    for part in parts + flat:
        part.places = [stand @ v for v in part.places]
    objects = done(name, parts, flat, far=0.035, least=0.75)
    if kind == "walk":
        lit = Part("light")
        paint(lit, 0, 0, 4.2, 5.2, 17.8, "glow-lit")
        lamp = lit.built()
        kit.opened([lamp], least=1.0)
        bpy.context.scene.collection.objects.unlink(lamp)
        for i, (x, y) in enumerate(CROSSINGS):
            to = stand @ place(x, y, 0) @ Matrix.Rotation(0 if y else math.pi / 2, 4, "Z")
            objects.append(again(f"lit{i}", lamp, to))
    kit.told(name, objects, name)
