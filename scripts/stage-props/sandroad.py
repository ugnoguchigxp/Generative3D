"""What the tale of the water for one has of its own: the jar that each of two friends carries (`waterjar`), and how one of them
breaks (`brokenjar`); the prints of two on the sand (`footprints`); a table on which the question is played with two people of
wood (`sandroad`), and the same on a tray for a table of today (`sandtray`); the line that both teachers read (`scroll`), and the same in words of today (`lineslip`); a stone that water has hollowed (`wornstone`); a lamp of clay
(`oillamp`); two jars that wait at the road for whoever comes by (`roadjars`), one of the stones about them (`fieldstone`), a larger one to sit down on (`sitstone`), and a heap of such stones over somebody who has died (`cairn`); and the donkey that brought them (`packdonkey`).
src/props/modelled/road.ts says when what goes."""
import math
import os
import sys

import bpy
from mathutils import Matrix, Vector

import kit
from kit import Part, ball, block, lathe, tube
from maternity import again
from pendulums import done, strip

CLAY = {"clay": ((0.66, 0.47, 0.35), 0.0), "clay-deep": ((0.42, 0.29, 0.23), 0.0), "band-rust": ((0.55, 0.25, 0.19), 0.0), "band-blue": ((0.27, 0.36, 0.48), 0.0), "water": ((0.47, 0.62, 0.66), 0.0), "sky": ((0.80, 0.87, 0.86), 0.0), "rock": ((0.60, 0.54, 0.46), 0.0), "rock-deep": ((0.43, 0.39, 0.34), 0.0), "damp": ((0.54, 0.45, 0.34), 0.0), "seeped": ((0.43, 0.30, 0.22), 0.0), "wet": ((0.47, 0.39, 0.30), 0.0), "spilt": ((0.45, 0.45, 0.40), 0.0), "trodden": ((0.55, 0.47, 0.36), 0.0), "trodden-rim": ((0.70, 0.62, 0.50), 0.0)}


def fresh():
    kit.fresh()
    kit.STUFFS.update(CLAY)


def move(x=0.0, y=0.0, z=0.0):
    return Matrix.Translation((x, y, z))


def turned(degrees, axis="Z"):
    return Matrix.Rotation(math.radians(degrees), 4, axis)


# --- a jar for the road: what one person drinks from here to the town ---
# Its side, from its foot up, as (radius, height); its mouth is wide enough to see how full it is.
SKIN = [(0.050, 0.0), (0.058, 0.006), (0.088, 0.060), (0.108, 0.125), (0.106, 0.172), (0.086, 0.212), (0.060, 0.236), (0.053, 0.252), (0.058, 0.274), (0.070, 0.288), (0.070, 0.296)]
TALL = SKIN[-1][1]


def at_height(z):
    """How wide its side is there."""
    for (r, low), (q, high) in zip(SKIN, SKIN[1:]):
        if low <= z <= high:
            return r + (q - r) * (z - low) / (high - low)
    return SKIN[-1][0]


def jar(part, to=Matrix(), n=18, hollow=True, handles=True, of="clay"):
    part.add(*lathe(SKIN, n, True, not hollow), of, to)
    if hollow:
        # (Seen from above: down to where its side goes out, and its floor.)
        for rows, shade in (([(0.070, TALL), (0.060, 0.292), (0.049, 0.272), (0.045, 0.252), (0.052, 0.234)], "clay-deep"), ([(0.052, 0.234), (0.088, 0.200), (0.085, 0.060)], "hollow")):
            places, faces = lathe(rows[::-1], n, shade == "hollow", False)
            part.add(places, [f[::-1] for f in faces], shade, to)
    if handles:
        for s in (-1, 1):
            line = kit.curve([(s * 0.056, 0, 0.262), (s * 0.094, 0, 0.268), (s * 0.122, 0, 0.236), (s * 0.120, 0, 0.196), (s * 0.098, 0, 0.176)], 2)
            part.add(*tube(line, 0.0095, 5), of, to)


def band(part, of, to=Matrix(), n=18, low=0.120, high=0.150):
    """Whose it is, painted round it."""
    rows = [(at_height(z) + 0.0022, z) for z in (low, 0.125, high) if low <= z <= high]
    if rows[0][1] != low:
        rows.insert(0, (at_height(low) + 0.0022, low))
    part.add(*lathe(sorted(set(rows), key=lambda it: it[1]), n, False, False), of, to)


# How high the water stands when it is full, and how wide it is seen there.
FULL, SEEN = 0.268, 0.0475


def waterjar():
    fresh()
    still, rust, blue, water = Part("still"), Part("rust"), Part("blue"), Part("water")
    jar(still)
    band(rust, "band-rust")
    band(blue, "band-blue")
    n = 18
    water.add([(SEEN * math.cos(2 * math.pi * i / n), SEEN * math.sin(2 * math.pi * i / n), FULL) for i in range(n)], [tuple(range(n))], "water")
    # What of the sky lies in it.
    water.add([(0.036 * math.cos(a), 0.036 * math.sin(a), FULL + 0.0012) for a in (math.radians(20 + 14 * k) for k in range(8))] + [(0.024 * math.cos(a), 0.024 * math.sin(a), FULL + 0.0012) for a in (math.radians(20 + 14 * k) for k in range(7, -1, -1))], [(i, i + 1, 14 - i, 15 - i) for i in range(7)], "sky")
    # Where one of them has sprung: a crack on either side of it, and what has run down from that and dried.
    crack = Part("crack")
    for face in (-90, 90):
        def on(degrees, z, out):
            a = math.radians(face + degrees)
            q = at_height(z) + out
            return (q * math.cos(a), q * math.sin(a), z)
        # (Across it in steps: a face from one edge of it to the other would pass under the round of the jar.)
        run = [(0.154, -16, 17), (0.125, -13, 15), (0.105, -11, 14), (0.060, -15, 18), (0.038, -12, 14), (0.012, -6, 7)]
        crack.add([on(a + (b - a) * k / 4, z, 0.0022) for z, a, b in run for k in range(5)],
                  [(i * 5 + k, i * 5 + 5 + k, i * 5 + 6 + k, i * 5 + 1 + k) for i in range(len(run) - 1) for k in range(4)], "seeped")
        line = [(-7, 0.206), (3, 0.186), (-5, 0.168), (6, 0.146), (-3, 0.122), (4, 0.098)]
        wide = [1.2, 3.0, 3.6, 3.6, 2.8, 0.8]
        crack.add([on(d + s * w / 2, z, 0.0032) for (d, z), w in zip(line, wide) for s in (-1, 1)], [(2 * i + 2, 2 * i + 3, 2 * i + 1, 2 * i) for i in range(5)], "hollow")
        for (d, z), (e, y) in (((3, 0.186), (17, 0.196)), ((-5, 0.168), (-20, 0.160)), ((6, 0.146), (19, 0.134))):
            crack.add([on(d, z - 0.003, 0.003), on(d, z + 0.003, 0.003), on(e, y, 0.003)], [(0, 2, 1)], "hollow")
    kit.told("waterjar", done("waterjar", [still], [rust, blue, water, crack], far=0.05, least=0.66), "waterjar")


# --- the same, broken: its pieces lie where they came to rest ---
CUT = 8


def brokenjar():
    fresh()
    whole, water, damp = Part("whole"), Part("water"), Part("damp")
    jar(whole, n=12, hollow=False)
    band(whole, "band-blue", n=12)
    pieces = []

    def shard(name, low, high, a, wide, x, y, tilt, about):
        """A piece of its side between two heights, so many degrees about it, laid down with its hollow side up or down."""
        one = Part(name)
        levels = sorted({low, high, *(z for _, z in SKIN if low + 0.02 < z < high - 0.02)})
        steps = 3
        def side(inward):
            out = []
            for k, z in enumerate(levels):
                for i in range(steps + 1):
                    # (It broke along no straight line.)
                    ragged = 5.5 * math.sin(k * 2.3 + a) if i in (0, steps) else 0
                    b = math.radians(a - wide / 2 + wide * i / steps + ragged)
                    up = z + (0.010 * math.sin(i * 2.1 + a) if k in (0, len(levels) - 1) and 0.02 < z < TALL - 0.01 else 0)
                    r = at_height(z) - inward
                    out.append(Vector((r * math.cos(b), r * math.sin(b), up)))
            return out
        outer, inner = side(0), side(0.010)
        middle = sum(outer, Vector()) / len(outer)
        w = steps + 1
        n = len(outer)
        faces = [(k * w + i, k * w + i + 1, (k + 1) * w + i + 1, (k + 1) * w + i) for k in range(len(levels) - 1) for i in range(steps)]
        rim = [*range(w), *((k + 1) * w - 1 for k in range(1, len(levels))), *range(n - 2, n - w - 1, -1), *(k * w for k in range(len(levels) - 2, 0, -1))]
        to = turned(-a)
        lay = turned(tilt, about) @ turned(90, "Y")
        places = [lay @ (to @ (p - middle)) for p in outer + inner]
        down = min(p.z for p in places)
        spot = Vector((x, y, -down))
        spun = turned(a * 1.7)
        places = [spun @ p + spot for p in places]
        one.add(places[:n], faces, "clay")
        one.add(places[n:], [f[::-1] for f in faces], "clay-deep")
        one.add(places, [(rim[(i + 1) % len(rim)], rim[i], n + rim[i], n + rim[(i + 1) % len(rim)]) for i in range(len(rim))], "clay-deep")
        if low < 0.150 and high > 0.120:
            stripe = [z for z in (0.120, 0.125, 0.150)]
            rows = []
            for z in stripe:
                for i in range(steps + 1):
                    b = math.radians(a - wide / 2 + 3 + (wide - 6) * i / steps)
                    r = at_height(z) + 0.0024
                    rows.append(spun @ (lay @ (to @ (Vector((r * math.cos(b), r * math.sin(b), z)) - middle))) + spot)
            one.add(rows, [(k * w + i, k * w + i + 1, (k + 1) * w + i + 1, (k + 1) * w + i) for k in range(2) for i in range(steps)], "band-blue")
        pieces.append(one)

    shard("shard-0", 0.060, 0.200, 10, 96, 0.17, -0.10, 6, "X")
    shard("shard-1", 0.050, 0.190, 120, 88, -0.20, -0.05, 172, "X")
    shard("shard-2", 0.065, 0.205, 220, 80, 0.05, 0.19, 8, "X")
    shard("shard-3", 0.070, 0.190, 300, 62, -0.05, -0.23, 176, "X")
    shard("shard-4", 0.212, TALL, 60, 150, 0.29, 0.10, 10, "X")
    shard("shard-5", 0.212, TALL, 230, 130, -0.31, 0.13, 170, "X")
    # What is left of it standing: its foot, with an edge that goes up and down.
    foot = Part("shard-6")
    n = 16
    line = [0.062 + 0.024 * math.sin(i * 1.9) + 0.012 * math.sin(i * 0.8 + 1) for i in range(n)]
    ring = lambda r, z: [(r(i) * math.cos(2 * math.pi * i / n), r(i) * math.sin(2 * math.pi * i / n), z(i)) for i in range(n)]
    foot.add(*kit.rings([ring(lambda i: 0.050, lambda i: 0.0), ring(lambda i: 0.058, lambda i: 0.006), ring(lambda i: at_height(line[i]), lambda i: line[i]), ring(lambda i: at_height(line[i]) - 0.010, lambda i: line[i]), ring(lambda i: 0.046, lambda i: 0.012)]), "clay", move(-0.02, 0.01))
    pieces.append(foot)
    # The water runs out over the sand, and the sand drinks it.
    def pool(part, far, z, of, k, at=(0, 0), tongues=0.16):
        m = 56
        edge = [far * (1 + 0.10 * math.sin(2 * a + k) + tongues * math.sin(5 * a + 2 * k) + 0.6 * tongues * math.sin(8 * a + k) + 0.35 * tongues * math.sin(13 * a)) for a in (2 * math.pi * i / m for i in range(m))]
        part.add([(at[0], at[1], z), *[(at[0] + 1.18 * edge[i] * math.cos(2 * math.pi * i / m), at[1] + 0.80 * edge[i] * math.sin(2 * math.pi * i / m), z) for i in range(m)]], [(0, 1 + i, 1 + (i + 1) % m) for i in range(m)], of)

    pool(damp, 0.350, 0.003, "damp", 0.6)
    pool(damp, 0.275, 0.004, "wet", 0.9)
    pool(water, 0.150, 0.0055, "spilt", 0.6, (0.09, -0.02), 0.10)
    pool(water, 0.070, 0.0055, "spilt", 2.0, (-0.19, 0.06), 0.10)
    water.add([(0.13 + 0.070 * math.cos(a), -0.03 + 0.018 * math.sin(a), 0.0068) for a in (2 * math.pi * i / 10 for i in range(10))], [tuple(range(10))], "sky")
    kit.told("brokenjar", done("brokenjar", [whole, *pieces], [water, damp], far=0.03, least=0.7, angle=34), "brokenjar")


# --- the prints of two on the sand, from the left to the right ---
STRIDE, PRINTS, LONG = 0.46, 8, 3.9


def print_(part):
    """The sole of a sandal: a heel and the ball of the foot, a little deeper than the sand about them, with a rim."""
    def oval(x, wide, long, z, grow=0.0, n=9):
        return [(x + (long + grow) * math.cos(2 * math.pi * i / n), (wide + grow) * math.sin(2 * math.pi * i / n), z) for i in range(n)]

    for x, wide, long in ((-0.080, 0.036, 0.046), (0.048, 0.047, 0.078)):
        part.add(*kit.rings([oval(x, wide, long, 0.001, 0.014), oval(x, wide, long, 0.011, 0.004), oval(x, wide, long, 0.006, -0.004)], False, False), "trodden-rim")
        part.add(oval(x, wide, long, 0.0062, -0.003), [tuple(range(9))], "trodden")


def footprints():
    fresh()
    one, laid = Part("a-0"), []
    print_(one)
    made = one.built(50)
    kit.opened([made], far=0.001, least=1.0)
    kit.mixed([made])
    for who, y, late in (("a", -0.26, 0.0), ("b", 0.30, 0.17)):
        for i in range(PRINTS):
            # (Right and left, and no two of them quite alike.)
            side = 0.055 if i % 2 else -0.055
            to = move(-LONG / 2 + 0.16 + late + i * STRIDE, y + side + 0.018 * math.sin(i * 2.3 + y * 9), 0) @ turned(6 * math.sin(i * 1.7 + y * 5) + (5 if i % 2 else -5))
            if who == "a" and i == 0:
                made.matrix_world = to
            else:
                laid.append(again(f"{who}-{i}", made, to))
    kit.told("footprints", [made, *laid], "footprints")


# --- the table on which the question is played ---
WIDE, DEEP, TOP = 1.72, 0.56, 0.76
STAGES = 6
FROM, STAGE = -0.62, 0.192
# The middle of the road, and how far each of them walks from that.
ROAD, SIDE = -0.030, 0.043
# On the floor it is so much narrower from end to end: at `floor-middle` of a room with a table, it would otherwise go into
# the end of that, and into whoever is at `floor-middle-beside` (src/props/modelled/road.ts).
NARROW = 1.30 / WIDE


def person(name, of, hood, much=1.0):
    """Somebody of wood: no more than a coat, a head and what is on that."""
    one = Part(name)
    to = Matrix.Scale(much, 4)
    one.add(*lathe([(0.030, 0), (0.031, 0.010), (0.019, 0.066), (0.010, 0.078)], 10), of, to)
    one.add(*ball(0.0200, (0, 0, 0.096), n=9, m=6), "bone", to)
    one.add(*lathe([(0.0212, 0.098), (0.0205, 0.108), (0.012, 0.1185), (0.003, 0.121)], 9, False), hood, to)
    return one


def sandroad(tray=None):
    """`tray`: the same with no legs, so many times as large and so far forward and to the left, for a table that is there."""
    name = "sandtray" if tray else "sandroad"
    fresh()
    # (The drops give a little light: they are what is counted, and the hall is dark.)
    kit.STUFFS.update({"glow-lit": ((1.0, 0.83, 0.50), 0.0), "glow-pale": ((0.52, 0.70, 0.75), 0.0)})
    still, drawn, lit = Part("still"), Part("drawn"), Part("lit")
    still.add(*block((WIDE, DEEP, 0.05), (0, 0, TOP - 0.025), 0.006), "walnut")
    for x in () if tray else (-1, 1):
        for y in (-1, 1):
            still.add(*block((0.055, 0.055, TOP - 0.05), (x * (WIDE / 2 - 0.07), y * (DEEP / 2 - 0.06), (TOP - 0.05) / 2)), "walnut")
    # Sand: level under all that stands on it, and in low waves behind that.
    xs = [-WIDE / 2 + 0.02 + (WIDE - 0.04) * i / 14 for i in range(15)]
    ys = [-DEEP / 2 + 0.02, 0.115, 0.165, 0.215, DEEP / 2 - 0.02]
    high = [0, 0, 0.7, 1, 0.25]
    grid = [(x, y, TOP + 0.010 + 0.075 * up * (0.5 + 0.5 * math.sin(i * 1.15 + 0.4)) * (0 if i > 11 else 1)) for y, up in zip(ys, high) for i, x in enumerate(xs)]
    w = len(xs)
    still.add(grid, [(k * w + i, k * w + i + 1, (k + 1) * w + i + 1, (k + 1) * w + i) for k in range(len(ys) - 1) for i in range(w - 1)], "sand")
    # A road, and a stone at the end of each stage of it.
    strip(drawn, (-WIDE / 2 + 0.05, ROAD), (FROM + STAGES * STAGE + 0.02, ROAD), 0.155, TOP + 0.0125, "enamel-cream")
    for i in range(1, STAGES):
        still.add(*ball(0.017, (FROM + i * STAGE, 0.078, TOP + 0.017), (1, 0.9, 0.9), n=6, m=4), "rock-deep")
    # The town: a gate, and houses with flat roofs.
    town = FROM + STAGES * STAGE + 0.10
    still.add(*block((0.035, 0.050, 0.17), (town - 0.060, ROAD - 0.115, TOP + 0.085)), "enamel-cream")
    still.add(*block((0.035, 0.050, 0.17), (town - 0.060, ROAD + 0.115, TOP + 0.085)), "enamel-cream")
    still.add(*block((0.044, 0.285, 0.040), (town - 0.060, ROAD, TOP + 0.185)), "enamel-cream")
    houses = ((0.030, 0.130, 0.13, 0.13), (0.085, 0.000, 0.10, 0.21), (0.060, 0.215, 0.12, 0.19), (0.095, -0.150, 0.10, 0.12), (0.125, 0.105, 0.09, 0.27))
    for x, y, wide, high in houses:
        still.add(*block((wide, wide, high), (town + x, y, TOP + high / 2 + 0.004)), "bone")
        still.add(*block((wide + 0.012, wide + 0.012, 0.012), (town + x, y, TOP + high)), "enamel-shade")
        # (They light up as somebody comes there.)
        face = y - wide / 2 - 0.0015
        for s in ((-1, 1) if wide > 0.11 else (0,)):
            a, b = town + x + s * wide * 0.24, TOP + high * 0.62
            lit.add([(a - 0.012, face, b - 0.016), (a + 0.012, face, b - 0.016), (a + 0.012, face, b + 0.016), (a - 0.012, face, b + 0.016)], [(0, 1, 2, 3)], "glow-lit")
    # Two of them, and the jar beside the one whose it is.
    # (On a table of today they are looked at from beside it, and not over a whole hall: they, and the drops, are larger there.)
    grown = 1.5 if tray else 1.0
    aside = SIDE * (1.18 if tray else 1)
    ruben, shimon = person("ruben", "band-rust", "sand-deep", grown), person("shimon", "band-blue", "hollow", grown)
    pot = Part("pot")
    small = Matrix.Scale(0.20 * grown, 4)
    pot.add(*lathe(SKIN[1:], 10), "clay", small)
    objects = done(name, [still], [drawn], far=0.10, least=0.6, angle=32)
    lit = lit.built(100)
    kit.opened([lit], far=0.001, least=1.0)
    own = done(name, [ruben, shimon, pot], far=0.03, least=0.7)
    for it, at in zip(own, ((FROM, ROAD - aside), (FROM - (0.105 if tray else 0.050), ROAD + aside), (FROM + 0.058 * grown, ROAD - aside - 0.012))):
        it.matrix_world = move(*at, TOP + 0.0125)
    # What is in it: as many drops as there are stages, before the road.
    drop = Part("drop-0")
    drop.add([(0, 0, 0.056), *[(0.019 * math.cos(2 * math.pi * i / 9), 0.019 * math.sin(2 * math.pi * i / 9), 0.020) for i in range(9)], *[(0.012 * math.cos(2 * math.pi * i / 9), 0.012 * math.sin(2 * math.pi * i / 9), 0.004) for i in range(9)]], [f for i in range(9) for f in ((0, 1 + i, 1 + (i + 1) % 9), (1 + i, 10 + i, 10 + (i + 1) % 9, 1 + (i + 1) % 9))] + [tuple(range(18, 9, -1))], "glow-pale")
    if tray:
        drop.places = [p * 1.75 for p in drop.places]
    drops = done(name, [drop], far=0.02, least=0.8)
    drops[0].matrix_world = move(FROM + STAGE / 2, -0.205, TOP + 0.011)
    drops += [again(f"drop-{i}", drops[0], move(FROM + STAGE * (i + 0.5), -0.205, TOP + 0.011)) for i in range(1, STAGES)]
    # A well that may be there or not, a little beyond the middle.
    well = Part("well")
    well.add(*lathe([(0.040, 0), (0.042, 0.034), (0.030, 0.036), (0.028, 0.016)], 12), "rock")
    well.add([(0.028 * math.cos(2 * math.pi * i / 12), 0.028 * math.sin(2 * math.pi * i / 12), 0.026) for i in range(12)], [tuple(range(12))], "water")
    for s in (-1, 1):
        well.add(*block((0.007, 0.007, 0.085), (s * 0.036, 0, 0.042)), "walnut")
    well.add(*block((0.092, 0.009, 0.009), (0, 0, 0.088)), "walnut")
    well = done(name, [well], far=0.03, least=0.7)
    well[0].matrix_world = move(FROM + 3.5 * STAGE, 0.092, TOP + 0.010)
    objects = [*objects, lit, *own, *drops, *well]
    if tray:
        much, x, y = tray
        for it in objects:
            it.matrix_world = move(x, y) @ Matrix.Scale(much, 4) @ move(0, 0, 0.05 - TOP) @ it.matrix_world
    else:
        # (What is level or built is pressed together; they, the jar, the drops and the well only stand nearer.)
        for it in objects:
            if it.name in ("still", "drawn", "lit"):
                it.data.transform(Matrix.Scale(NARROW, 4, (1, 0, 0)))
            else:
                it.matrix_world.translation.x *= NARROW
    kit.told(name, objects, name)


def sandtray():
    sandroad((0.62, 0.17, -0.17))


# --- the line that both of them read ---
def scroll():
    fresh()
    kit.STUFFS.update({"glow-pale": ((0.72, 0.59, 0.39), 0.0)})
    still, drawn = Part("still"), Part("drawn")
    half, deep = 0.215, 0.30
    # The skin lies between two rolls, and rises to each.
    xs = [-half - 0.012, -half + 0.020, -half + 0.055, 0, half - 0.055, half - 0.020, half + 0.012]
    zs = [0.036, 0.020, 0.0085, 0.0070, 0.0085, 0.020, 0.036]
    rows = [[(x, y, z) for x, z in zip(xs, zs)] for y in (-deep / 2, deep / 2)]
    n = len(xs)
    still.add(rows[0] + rows[1] + [(x, y, max(0, z - 0.004)) for y in (-deep / 2, deep / 2) for x, z in zip(xs, zs)], [f for i in range(n - 1) for f in ((i, i + 1, n + i + 1, n + i), (2 * n + i, 3 * n + i, 3 * n + i + 1, 2 * n + i + 1), (2 * n + i, 2 * n + i + 1, i + 1, i), (n + i, n + i + 1, 3 * n + i + 1, 3 * n + i))], "paper")
    for s in (-1, 1):
        to = move(s * (half + 0.012), 0, 0.027) @ turned(90, "X")
        still.add(*lathe([(0.026, -deep / 2), (0.026, deep / 2)], 14), "paper", to)
        for e in (-1, 1):
            knob = to if e > 0 else to @ turned(180, "X")
            still.add(*lathe([(0.0268, deep / 2 - 0.001), (0.0268, deep / 2 + 0.007), (0.008, deep / 2 + 0.010), (0.007, deep / 2 + 0.034), (0.013, deep / 2 + 0.042), (0.006, deep / 2 + 0.054)], 10, False), "walnut", knob)
    # Lines that nobody can read, from the right to the left, and in the middle by itself the line that both of them read,
    # as it is written (Leviticus 25:36): its letters as strokes, from their left and from the line that they stand on,
    # in parts of their height; with each how wide it is.
    z = 0.0098
    LETTERS = {
        "vav": (0.34, [((0.04, 0.91), (0.34, 0.91)), ((0.26, 0.98), (0.26, 0.0))]),
        "yod": (0.34, [((0.04, 0.91), (0.34, 0.91)), ((0.26, 0.98), (0.26, 0.52))]),
        "het": (0.84, [((0.0, 0.91), (0.84, 0.91)), ((0.13, 0.98), (0.13, 0.0)), ((0.74, 0.98), (0.74, 0.0))]),
        "alef": (0.88, [((0.08, 1.0), (0.80, 0.0)), ((0.72, 1.0), (0.76, 0.66)), ((0.76, 0.66), (0.52, 0.42)), ((0.30, 0.68), (0.14, 0.36)), ((0.14, 0.36), (0.16, 0.0))]),
        "last-kaf": (0.72, [((0.0, 0.91), (0.72, 0.91)), ((0.62, 0.98), (0.62, -0.34))]),
        "ayin": (0.78, [((0.14, 1.0), (0.42, 0.22)), ((0.70, 1.0), (0.60, 0.40)), ((0.60, 0.40), (0.02, 0.04))]),
        "mem": (0.86, [((0.04, 1.0), (0.22, 0.70)), ((0.22, 0.70), (0.08, 0.0)), ((0.22, 0.70), (0.46, 0.92)), ((0.42, 0.91), (0.70, 0.91)), ((0.70, 0.91), (0.77, 0.74)), ((0.77, 0.78), (0.77, 0.0)), ((0.38, 0.08), (0.84, 0.08))]),
    }

    def word(part, right, foot, high, letters):
        """From the right to the left; gives where it ends."""
        x = right
        for it in letters:
            wide, strokes = LETTERS[it]
            x -= wide * high
            for (a, b), (c, d) in strokes:
                # (What lies is thicker than what stands, as a reed writes them.)
                strip(part, (x + a * high, foot + b * high), (x + c * high, foot + d * high), high * (0.18 if abs(b - d) < 0.05 else 0.145), z + 0.0012, "ink")
            x -= 0.17 * high
        return x + 0.17 * high

    for k, y in enumerate((0.118, 0.096, 0.074, -0.052, -0.074, -0.096, -0.118)):
        right = 0.140
        for i, wide in enumerate((0.052, 0.034, 0.060, 0.042, 0.046) if k % 2 else (0.036, 0.062, 0.044, 0.030, 0.058)):
            strip(drawn, (right - wide, y), (right, y), 0.0070, z, "ink")
            right -= wide + 0.012
    # And shall live, your brother, with you.
    parts, right, high, foot = [], 0.139, 0.0335, -0.004
    for name, letters in (("lives", ("vav", "het", "yod")), ("brother", ("alef", "het", "yod", "last-kaf")), ("with", ("ayin", "mem", "last-kaf"))):
        left = word(drawn, right, foot, high, letters)
        glow = Part(name)
        strip(glow, (left - 0.006, 0.0100), (right + 0.006, 0.0100), 0.060, z + 0.0004, "glow-pale")
        parts.append(glow)
        right = left - 0.0135
    kit.told("scroll", done("scroll", [still], [drawn, *parts], far=0.03, least=0.72), "scroll")


# --- the same line in words of today, as somebody has written it on a sheet of paper (./line-slip.ts) ---
SHEET = (0.42, 0.297)
# Where the two words of its second row are that get a ring, as shares of the sheet: from the left, to the right, from above, down.
YOU, TOGETHER = (0.055, 0.372, 0.375, 0.625), (0.485, 0.945, 0.375, 0.625)


def lineslip():
    fresh()
    kit.STUFFS.update({"marker-you": ((0.70, 0.36, 0.26), 0.0), "marker-together": ((0.30, 0.45, 0.58), 0.0)})
    kit.picture("print", os.path.join(sys.argv[sys.argv.index("--") + 1], "lineslip.png"))
    wide, deep = SHEET
    still, page = Part("still"), Part("page")
    still.add(*block((wide, deep, 0.0012), (0, 0, 0.0006)), "paper")
    page.add([(-wide / 2, -deep / 2, 0.0016), (wide / 2, -deep / 2, 0.0016), (wide / 2, deep / 2, 0.0016), (-wide / 2, deep / 2, 0.0016)], [(0, 1, 2, 3)], "print", uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
    # A ring round each of the two words, as somebody draws it with a pencil of colour.
    marks, n = [], 28
    for name, (left, right, low, high) in (("together", TOGETHER), ("you", YOU)):
        it = Part(name)
        x, y = ((left + right) / 2 - 0.5) * wide, (0.5 - (low + high) / 2) * deep
        a, b = (right - left) / 2 * wide, (high - low) / 2 * deep
        loops = [[(x + (a - less) * math.copysign(abs(math.cos(u)) ** 0.55, math.cos(u)), y + (b - less) * math.copysign(abs(math.sin(u)) ** 0.55, math.sin(u)), 0.0024) for u in (2 * math.pi * i / n for i in range(n))] for less in (0.0, 0.0042)]
        it.add(loops[0] + loops[1], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], "marker-" + name)
        marks.append(it)
    # (The picture stays a stuff of its own.)
    page = page.built(100)
    kit.opened([page], far=0.001, least=1.0)
    # It lies askew, for whoever sits at the end of the table: so it is read straight from there.
    objects = [page, *done("lineslip", [still], marks, far=0.01, least=0.9)]
    for it in objects:
        it.matrix_world = turned(-58) @ it.matrix_world
    kit.told("lineslip", objects, "lineslip")


# --- a stone that water has hollowed ---
def rough(part, rows, n, of, to, k, high=True):
    """Turned, and then no longer round: a boulder."""
    loops = []
    for j, (r, z) in enumerate(rows):
        loops.append([])
        for i in range(n):
            a = 2 * math.pi * i / n
            q = r * (1 + 0.10 * math.sin(2 * a + k) + 0.055 * math.sin(3 * a + 2 * k + j * 0.5))
            loops[-1].append((q * math.cos(a), q * math.sin(a), z))
    part.add(*kit.rings(loops, True, high), of, to)


def wornstone():
    fresh()
    kit.STUFFS.update({"glow-drop": ((0.66, 0.83, 0.88), 0.0)})
    still, water, ring, drop = Part("still"), Part("water"), Part("ring"), Part("drop")
    # The stone, its hollow worn round and smooth, and not quite full.
    rough(still, [(0.36, 0), (0.42, 0.08), (0.40, 0.22), (0.32, 0.300), (0.235, 0.318)], 18, "rock", move(0, -0.06), 0.7, high=False)
    n = 18
    bowl = [[(r * math.cos(2 * math.pi * i / n) * (1 + share * 0.10 * math.sin(4 * math.pi * i / n + 0.7)), r * math.sin(2 * math.pi * i / n) * (1 + share * 0.10 * math.sin(4 * math.pi * i / n + 0.7)), z) for i in range(n)] for r, z, share in ((0.275, 0.262, 1), (0.250, 0.320, 1), (0.215, 0.300, 0.5), (0.160, 0.205, 0), (0.09, 0.150, 0))]
    still.add(*kit.rings(bowl, False, True), "stone", move(0, -0.06))
    # The mouth of the well behind it.
    m = 14
    mouth = [[(r * math.cos(2 * math.pi * i / m), r * math.sin(2 * math.pi * i / m), z) for i in range(m)] for r, z in ((0.47, 0), (0.45, 0.36), (0.48, 0.37), (0.47, 0.44), (0.33, 0.44), (0.32, 0.10))]
    still.add(*kit.rings(mouth, False, False), "rock-deep", move(-0.20, 0.66))
    still.add([(0.32 * math.cos(2 * math.pi * i / m), 0.32 * math.sin(2 * math.pi * i / m), 0.12) for i in range(m)], [tuple(range(m))], "hollow", move(-0.20, 0.66))
    # A post, the beam that reaches out from it, and the bucket that hangs there.
    still.add(*tube([(0.56, 0.44, 0), (0.55, 0.43, 0.60), (0.56, 0.44, 1.24)], [0.040, 0.034, 0.030], 7), "walnut")
    still.add(*tube([(0.66, 0.53, 1.13), (0.28, 0.19, 1.17), (-0.07, -0.12, 1.19)], [0.030, 0.027, 0.022], 7), "walnut")
    still.add(*tube([(0, -0.06, 1.18), (0, -0.06, 0.93)], 0.0075, 5), "strap")
    still.add(*tube([(-0.098, -0.06, 0.81), (-0.075, -0.06, 0.90), (0, -0.06, 0.935), (0.075, -0.06, 0.90), (0.098, -0.06, 0.81)], 0.0075, 5), "strap")
    still.add(*lathe([(0.012, 0.612), (0.082, 0.640), (0.104, 0.82), (0.094, 0.82), (0.075, 0.70)], 14), "pine", move(0, -0.06))
    still.add(*lathe([(0.0895, 0.672), (0.0935, 0.706)], 14, False, False), "walnut", move(0, -0.06))
    # (Shallow at its edge, where one sees the stone through it, and deeper to its middle; and a piece of the sky lies in it.)
    kit.STUFFS.update({"shallow": ((0.52, 0.57, 0.53), 0.0), "deeper": ((0.40, 0.51, 0.52), 0.0), "deepest": ((0.29, 0.41, 0.45), 0.0)})
    for (outer, of), inner in (((0.158, "shallow"), 0.128), ((0.128, "deeper"), 0.086), ((0.086, "deepest"), 0.0)):
        loops = [[(r * math.cos(2 * math.pi * i / n), -0.06 + r * math.sin(2 * math.pi * i / n), 0.205) for i in range(n)] for r in (outer, inner) if r]
        water.add(loops[0] + (loops[1] if inner else []), [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] if inner else [tuple(range(n))], of)
    glint = [math.radians(128 + 11 * k) for k in range(8)]
    water.add([(r * math.cos(a), -0.06 + r * math.sin(a), 0.2062) for r, line in ((0.118, glint), (0.092, glint[::-1])) for a in line], [(i, i + 1, 14 - i, 15 - i) for i in range(7)], "sky")
    ring.add(*kit.rings([[(r * math.cos(2 * math.pi * i / 18), -0.06 + r * math.sin(2 * math.pi * i / 18), 0.2075) for i in range(18)] for r in (0.140, 0.124)], False, False), "sky")
    drop.add([(0, 0, 0.062), *[(0.0230 * math.cos(2 * math.pi * i / 7), 0.0230 * math.sin(2 * math.pi * i / 7), 0.0) for i in range(7)], (0, 0, -0.0220)], [f for i in range(7) for f in ((0, 1 + i, 1 + (i + 1) % 7), (8, 1 + (i + 1) % 7, 1 + i))], "glow-drop", move(0, -0.06, 0.575))
    kit.told("wornstone", done("wornstone", [still], [water, ring, drop], far=0.12, least=0.55, angle=46), "wornstone")


# --- a lamp of clay ---
def oillamp():
    fresh()
    still, fire = Part("still"), Part("fire")
    still.add(*lathe([(0.022, 0), (0.024, 0.004), (0.036, 0.016), (0.037, 0.024), (0.028, 0.033), (0.0195, 0.035), (0.0175, 0.032), (0.0100, 0.0305)], 16), "clay")
    still.add(*lathe([(0.0100, 0.0312), (0.0095, 0.0314)], 10, False), "hollow")
    # Its spout, which spreads to where the wick lies.
    loops = [[(x, wide * math.cos(2 * math.pi * i / 10), z + high * math.sin(2 * math.pi * i / 10)) for i in range(10)] for x, wide, z, high in ((0.026, 0.014, 0.018, 0.011), (0.044, 0.0115, 0.0205, 0.0095), (0.058, 0.0145, 0.0225, 0.0085), (0.066, 0.0150, 0.0240, 0.0055))]
    still.add(*kit.rings(loops), "clay")
    still.add(*lathe([(0.0068, 0.0300), (0.0062, 0.0312)], 9, False), "hollow", move(0.057, 0, 0))
    still.add(*tube([(0.050, 0, 0.0315), (0.059, 0, 0.033), (0.061, 0, 0.0375)], 0.0021, 5), "bone")
    still.add(*tube(kit.curve([(-0.030, 0, 0.028), (-0.048, 0, 0.033), (-0.054, 0, 0.021), (-0.046, 0, 0.010), (-0.032, 0, 0.012)], 2), 0.0040, 5), "clay")
    kit.STUFFS.update({"glow-lit": ((1.0, 0.83, 0.50), 0.0)})
    fire.add(*lathe([(0.0015, 0.0355), (0.0058, 0.0400), (0.0077, 0.0460), (0.0066, 0.0535), (0.0036, 0.0620), (0.0006, 0.0715)], 9), "glow-lit", move(0.061, 0, 0))
    kit.told("oillamp", done("oillamp", [still], [fire], far=0.02, least=0.65), "oillamp")


# --- two jars that wait at the road ---
def roadjars():
    fresh()
    rows, roof_, vessel, water, cover, cup = [Part(f"row-{j}") for j in range(3)], Part("roof"), Part("jar-0"), Part("water-0"), Part("cover-0"), Part("cup")
    bands = [Part("rust"), Part("blue")]
    # Stones set up as a small house: two sides, a back, and a flat one over them. (Row by row: somebody sets them up.)
    for s in (-1, 1):
        for j, (z, wide, high, k) in enumerate(((0, 0.17, 0.20, 0.3), (0.19, 0.155, 0.19, 1.4), (0.37, 0.145, 0.17, 2.2))):
            rough(rows[j], [(wide * 0.94, 0), (wide, high * 0.45), (wide * 0.78, high)], 7, "rock" if (j + s) % 2 else "rock-deep", move(s * (0.47 + 0.012 * j * -1), 0.03 * s * (j - 1), z) @ Matrix.Diagonal((0.92, 1.35, 1, 1)), k + s)
    for x, z, wide, k in ((-0.24, 0, 0.19, 0.2), (0.06, 0, 0.17, 1.2), (0.30, 0, 0.15, 2.0), (-0.10, 0.20, 0.20, 2.6), (0.22, 0.20, 0.18, 0.9)):
        rough(rows[1 if z else 0], [(wide * 0.94, 0), (wide * 0.8, 0.215)], 7, "rock-deep" if z else "rock", move(x, 0.24, z) @ Matrix.Diagonal((1, 0.6, 1, 1)), k)
    roof = [[(x * s, y * s * 0.92 + 0.02, z) for x, y in kit.rounded(1.26, 0.70, 0.13, 1)] for s, z in ((0.95, 0.530), (1.0, 0.555), (0.985, 0.600), (0.90, 0.620))]
    roof = [[(x, y, z + 0.018 * math.sin(3 * x + 1)) for x, y, z in loop] for loop in roof]
    roof_.add(*kit.rings(roof), "rock")
    # One is as it was carried; the other is of the same size, and has the band of whoever did not come this far.
    for s, of in ((-1, "band-rust"), (1, "band-blue")):
        band(bands[s > 0], of, move(s * 0.155, -0.06), n=12)
    jar(vessel, n=12)
    n = 12
    water.add([(SEEN * math.cos(2 * math.pi * i / n), SEEN * math.sin(2 * math.pi * i / n), FULL) for i in range(n)], [tuple(range(n))], "water")
    water.add([(0.008 + 0.026 * math.cos(a), -0.006 + 0.009 * math.sin(a), FULL + 0.0012) for a in (2 * math.pi * i / 8 for i in range(8))], [tuple(range(8))], "sky")
    cover.add(*lathe([(0.079, TALL + 0.001), (0.081, TALL + 0.010), (0.074, TALL + 0.016), (0.017, TALL + 0.018), (0.013, TALL + 0.028), (0.018, TALL + 0.040), (0.010, TALL + 0.046)], 12), "pine")
    # A cup to drink from, on a flat stone before them.
    rough(cup, [(0.125, 0), (0.130, 0.020), (0.110, 0.034)], 7, "rock-deep", move(0, -0.30), 0.4)
    skin = [(0.020, 0.034), (0.024, 0.038), (0.036, 0.062), (0.040, 0.084)]
    cup.add(*lathe(skin, 9, True, False), "clay", move(0, -0.30))
    places, faces = lathe([(0.018, 0.044), (0.033, 0.064), (0.040, 0.084)], 9, True, False)
    cup.add(places, [f[::-1] for f in faces], "clay-deep", move(0, -0.30))
    objects = done("roadjars", [*rows, roof_, cup], bands, far=0.12, least=0.55, angle=44)
    own = done("roadjars", [vessel, cover], [water], far=0.05, least=0.62)
    for it in own:
        name = it.name[:-1]
        it.matrix_world = move(-0.155, -0.06)
        objects += [it, again(name + "1", it, move(0.155, -0.06))]
    kit.told("roadjars", objects, "roadjars")


# --- one of the stones of it, as it is carried there ---
def fieldstone():
    fresh()
    one = Part("still")
    rough(one, [(0.085, 0), (0.125, 0.045), (0.128, 0.095), (0.095, 0.150), (0.040, 0.165)], 11, "rock", Matrix.Diagonal((1.12, 0.86, 1, 1)), 0.9)
    kit.told("fieldstone", done("fieldstone", [one], far=0.06, least=0.6, angle=36), "fieldstone")


# --- a boulder at the road, flat enough to sit down on ---
def sitstone():
    fresh()
    one = Part("still")
    # Broad below and level on top, with a worn edge.
    rough(one, [(0.36, 0), (0.40, 0.11), (0.385, 0.27), (0.33, 0.375), (0.25, 0.402)], 13, "rock", Matrix.Diagonal((1.0, 0.72, 1, 1)), 0.4)
    kit.told("sitstone", done("sitstone", [one], far=0.12, least=0.7, angle=38), "sitstone")


# --- such stones heaped up over somebody who has died there, with a piece of their jar on them ---
def cairn():
    fresh()
    heap = Part("still")
    # Each lies on what is under it: five below, three in the hollows between them, and a flat one on top.
    low, middle, top = ((0.96, 0), (1.0, 0.42), (0.70, 1.0)), ((0.90, 0), (1.0, 0.45), (0.66, 1.0)), ((0.88, 0), (1.0, 0.40), (0.86, 1.0))
    for shape, x, y, z, wide, high, k, of in (
        (low, -0.27, -0.05, 0.0, 0.165, 0.19, 0.3, "rock"),
        (low, 0.02, -0.15, 0.0, 0.175, 0.18, 1.7, "rock-deep"),
        (low, 0.29, -0.02, 0.0, 0.160, 0.20, 2.9, "rock"),
        (low, 0.14, 0.18, 0.0, 0.170, 0.19, 4.1, "rock-deep"),
        (low, -0.13, 0.19, 0.0, 0.160, 0.18, 5.2, "rock"),
        (middle, -0.13, 0.00, 0.165, 0.155, 0.17, 2.2, "rock-deep"),
        (middle, 0.14, -0.04, 0.165, 0.150, 0.17, 3.6, "rock"),
        (middle, 0.02, 0.13, 0.165, 0.130, 0.16, 0.9, "rock"),
        (top, 0.00, 0.01, 0.318, 0.180, 0.085, 1.2, "rock"),
    ):
        rough(heap, [(wide * r, high * h) for r, h in shape], 8, of, move(x, y, z), k, 0.7)
    # The piece that has the band of whoever lies there leans against them, with its hollow side to the stones.
    n, levels = 5, [0.050, 0.120, 0.125, 0.150, 0.185]
    lean = move(0.0, -0.360, 0.101) @ turned(-14, "X") @ move(0, 0.13, -0.120)
    def side(of, low=0.050, high=0.185, less=0.0, narrow=0.0):
        return [(( at_height(z) - less) * math.cos(b), (at_height(z) - less) * math.sin(b), z + (0.012 * math.sin(i * 2.1) if z in (0.050, 0.185) else 0)) for z in levels if low <= z <= high for i in range(n + 1) for b in [math.radians(-90 - of / 2 + narrow + (of - 2 * narrow) * i / n)]]
    w = n + 1
    rows = len(levels)
    faces = [(k * w + i, k * w + i + 1, (k + 1) * w + i + 1, (k + 1) * w + i) for k in range(rows - 1) for i in range(n)]
    outer, inner = side(104), side(104, less=0.010)
    m = len(outer)
    rim = [*range(w), *((k + 1) * w - 1 for k in range(1, rows)), *range(m - 2, m - w - 1, -1), *(k * w for k in range(rows - 2, 0, -1))]
    heap.add(outer, faces, "clay", lean)
    heap.add(outer + inner, [(rim[(i + 1) % len(rim)], rim[i], m + rim[i], m + rim[(i + 1) % len(rim)]) for i in range(len(rim))], "clay-deep", lean)
    heap.add(side(104, 0.120, 0.150, -0.0024, 2.0), faces[: 2 * n], "band-blue", lean)
    kit.told("cairn", done("cairn", [heap], far=0.10, least=0.55, angle=44), "cairn")


# --- a donkey with four jars: two to drink on the way there and back, and two to leave ---
def packdonkey():
    fresh()
    kit.STUFFS.update({"coat": ((0.50, 0.46, 0.42), 0.0), "coat-pale": ((0.78, 0.73, 0.65), 0.0), "coat-deep": ((0.27, 0.23, 0.21), 0.0)})
    still, tail, ear = Part("still"), Part("tail"), Part("ear-0")
    # It looks to the left; its belly hangs a little, and it is higher than it is wide.
    slim = Matrix.Diagonal((1, 0.86, 1, 1))
    still.add(*tube([(0.60, 0, 0.86), (0.54, 0, 0.84), (0.36, 0, 0.82), (0.02, 0, 0.79), (-0.30, 0, 0.82), (-0.46, 0, 0.86), (-0.54, 0, 0.90)], [0.055, 0.155, 0.212, 0.226, 0.206, 0.158, 0.09], 11), "coat", slim)
    still.add(*tube([(-0.38, 0, 0.88), (-0.55, 0, 1.03), (-0.68, 0, 1.18), (-0.72, 0, 1.26)], [0.150, 0.112, 0.088, 0.070], 9), "coat", slim)
    still.add(*tube([(-0.655, 0, 1.285), (-0.70, 0, 1.265), (-0.79, 0, 1.17), (-0.875, 0, 1.065)], [0.040, 0.086, 0.074, 0.056], 9), "coat", slim)
    still.add(*tube([(-0.868, 0, 1.074), (-0.925, 0, 1.000), (-0.942, 0, 0.974)], [0.058, 0.055, 0.026], 9), "coat-pale", slim)
    for s in (-1, 1):
        still.add(*ball(0.013, (-0.765, s * 0.066, 1.222), n=6, m=4), "coat-deep")
        # Fore legs and hind ones, a little apart: it stands as one that waits.
        for x, knee, foot in ((-0.37, -0.375, -0.36 - 0.05 * s), (0.44, 0.50, 0.455 + 0.05 * s)):
            still.add(*tube([(x, s * 0.095, 0.72), (knee, s * 0.105, 0.40), (foot, s * 0.105, 0.10)], [0.088, 0.041, 0.030], 7), "coat")
            still.add(*tube([(foot, s * 0.105, 0.105), (foot - 0.006, s * 0.105, 0.0)], [0.033, 0.045], 7), "coat-deep")
    # Its mane stands up, as that of its kind does.
    for a, b in (((-0.40, 1.02), (-0.56, 1.155)), ((-0.56, 1.155), (-0.675, 1.30))):
        still.add([(a[0], y, a[1] - 0.03) for y in (-0.016, 0.016)] + [(b[0], y, b[1] - 0.03) for y in (0.016, -0.016)] + [(a[0] + 0.03, 0, a[1] + 0.045), (b[0] + 0.03, 0, b[1] + 0.045)], [(0, 4, 5, 3), (1, 2, 5, 4), (0, 1, 4), (2, 3, 5)], "coat-deep")
    tail.add(*tube([(0.60, 0, 0.90), (0.665, 0, 0.80), (0.675, 0, 0.60)], [0.026, 0.017, 0.013], 6), "coat")
    tail.add(*tube([(0.675, 0, 0.61), (0.682, 0, 0.50), (0.672, 0, 0.38)], [0.016, 0.034, 0.008], 6), "coat-deep")
    ear.add(*tube([(0, 0, 0), (0.012, 0, 0.085), (0.030, 0, 0.175), (0.044, 0, 0.225)], [0.022, 0.040, 0.030, 0.006], 7), "coat", Matrix.Diagonal((0.55, 1, 1, 1)))
    # A cloth over its back, and what the jars hang from: two crossed sticks, twice, and a bar along each side.
    cloth = [[(x, 0.86 * r * math.sin(a), 0.80 + r * math.cos(a)) for a in (math.radians(d) for d in range(-84, 85, 24))] for x, r in ((-0.27, 0.234), (0.02, 0.252), (0.32, 0.240))]
    w = len(cloth[0])
    still.add([p for row in cloth for p in row], [(k * w + i, (k + 1) * w + i, (k + 1) * w + i + 1, k * w + i + 1) for k in range(2) for i in range(w - 1)], "damp")
    for x in (-0.16, 0.21):
        for s in (-1, 1):
            still.add(*tube([(x + s * 0.012, -s * 0.10, 1.13), (x + s * 0.012, s * 0.205, 0.93)], 0.014, 5), "walnut")
    for s in (-1, 1):
        still.add(*tube([(-0.33, s * 0.205, 0.935), (0.38, s * 0.205, 0.935)], 0.014, 5), "walnut")
    # Each jar in its ropes, with a lid on. The two before have the bands of the two friends: those are left at the road.
    vessel = Part("jar-0")
    n = 11
    jar(vessel, n=n, hollow=False, handles=False)
    vessel.add(*lathe([(0.074, TALL - 0.004), (0.076, TALL + 0.012), (0.020, TALL + 0.020), (0.016, TALL + 0.036)], n), "pine")
    vessel.add(*lathe([(at_height(z) + 0.006, z) for z in (0.176, 0.196)], n, False, False), "strap")
    for x in (-0.035, 0.035):
        vessel.add(*tube([(x, -0.100, 0.19), (x, -0.095, 0.30), (x, -0.075, 0.345)], 0.006, 4), "strap")
    seats = [(-0.165, -1), (0.215, -1), (-0.165, 1), (0.215, 1)]
    bands = [Part("rust"), Part("blue")]
    spots = [move(x, s * 0.300, 0.592) @ turned(0 if s > 0 else 180) for x, s in seats]
    band(bands[0], "band-rust", spots[0], n=n)
    band(bands[1], "band-blue", spots[2], n=n)
    objects = done("packdonkey", [still, tail], bands, far=0.14, least=0.55, angle=50)
    for made, places in ((done("packdonkey", [ear], far=0.03, least=0.7, angle=50)[0], [move(-0.672, s * 0.044, 1.318) @ turned(-s * 14, "X") for s in (-1, 1)]), (done("packdonkey", [vessel], far=0.05, least=0.62)[0], spots)):
        made.matrix_world = places[0]
        objects += [made, *[again(made.name[:-1] + str(i), made, to) for i, to in enumerate(places) if i]]
    kit.told("packdonkey", objects, "packdonkey")
