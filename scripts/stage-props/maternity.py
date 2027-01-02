"""What the tale of the two wards has of its own: a hundred candles on ten steps, one for each mother, some of which go out
(`candles`); a rail on a wall and the beds of a whole ward, on which marks of a hand come to be seen (`handrail`, `wardrows`); and the bell
that goes before a priest (`handbell`). At its end, two flowers in pots to be compared (`twopots`). src/props/modelled/wards.ts says when what
goes."""
import math

import bpy
from mathutils import Matrix, Vector

import kit
from kit import Part, block, lathe

# --- the candles: ten to a step, and ten steps up ---
# (Two of them stand side by side a metre apart, one for each ward, and one sees where the one ends.)
ACROSS, STEPS, APART = 10, 10, 0.076
DEEP, RISE, FOOT = 0.062, 0.055, 0.20
TALL, THICK = 0.066, 0.011
# Which of them go out, one after the other, as (from the left, from the front); they lie apart, and the first few in the middle.
OUT = [(4, 3), (6, 6), (2, 5), (7, 2), (3, 8), (8, 7), (1, 1), (5, 0), (0, 7), (9, 4), (5, 9), (6, 4), (1, 9), (3, 2), (8, 0), (4, 6), (9, 8), (0, 3)]
# So many go at once: 1, 2, 3, 5, 11 and 18 are out then.
TOGETHER = [1, 1, 1, 2, 6, 7]


def again(name, made, to, under=None):
    """The same shape once more, at another place: a file has it but once."""
    one = bpy.data.objects.new(name, made.data)
    one.matrix_world = to
    one.parent = under
    bpy.context.scene.collection.objects.link(one)
    return one


def foot_of(i, k):
    # (Every other step is half a place aside: from the front nobody hides the one behind.)
    return ((i - (ACROSS - 1) / 2) * APART + (APART / 4 if k % 2 else -APART / 4), -DEEP * (STEPS - 1) / 2 + k * DEEP, FOOT + k * RISE)


def flame(n=5):
    """It swells low down and ends in a point; its foot is where the wax ends."""
    waist = [(0.0165 * math.cos(2 * math.pi * i / n), 0.0165 * math.sin(2 * math.pi * i / n), 0.028) for i in range(n)]
    return [(0, 0, 0.005), *waist, (0, 0, 0.080)], [f for i in range(n) for f in ((0, 1 + (i + 1) % n, 1 + i), (n + 1, 1 + i, 1 + (i + 1) % n))]


def candles():
    kit.fresh()
    kit.STUFFS.update({"glow-lit": ((1.0, 0.83, 0.50), 0.0)})
    still = Part("still")
    half = ACROSS * APART / 2 + 0.018
    # The steps, as one outline from the side, drawn out from left to right.
    line = [(-DEEP * STEPS / 2 - 0.012, 0.0)]
    for k in range(STEPS):
        y, z = -DEEP * STEPS / 2 + k * DEEP - (0.012 if k == 0 else 0), FOOT + k * RISE
        line += [(y, z), (-DEEP * STEPS / 2 + (k + 1) * DEEP, z)]
    line.append((line[-1][0], 0.0))
    n = len(line)
    places = [(x, y, z) for x in (-half, half) for y, z in line]
    still.add(places, [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1)), *((i + 1, i, n + i, n + i + 1) for i in range(n - 1))], "walnut")
    # One step of candles, which stands on every step, turned round on every other. (Those beside each other have not burned
    # down as far. A hundred of them are to weigh next to nothing: each has few corners, and looks round for its smooth sides.)
    row, fire = Part("row-0"), Part("fire")
    high = [TALL * (0.86 + 0.07 * (i * 3 % 5)) for i in range(ACROSS)]
    for i in range(ACROSS):
        to = Matrix.Translation(((i - (ACROSS - 1) / 2) * APART, 0, 0))
        row.add(*lathe([(THICK, 0), (THICK, high[i])], 6, False, True), "enamel-cream", to)
        row.add([(-0.0025, 0, high[i]), (0.0025, 0, high[i]), (0, 0, high[i] + 0.017)], [(0, 1, 2)], "ink", to)
    fire.add(*flame(), "glow-lit")
    lit = Part("lit")
    still, row, fire = still.built(40), row.built(75), fire.built(100)
    of = [j for j, many in enumerate(TOGETHER) for _ in range(many)]
    lots = [bpy.data.objects.new(f"out-{j}", None) for j in range(len(TOGETHER))]
    for it in lots:
        bpy.context.scene.collection.objects.link(it)
    for k in range(STEPS):
        for i in range(ACROSS):
            x, y, z = foot_of(i, k)
            at = Matrix.Translation((x, y, z + high[i if k % 2 == 0 else ACROSS - 1 - i]))
            if (i, k) in OUT:
                n = OUT.index((i, k))
                again(f"flame-{n}", fire, at, lots[of[n]])
            else:
                lit.add(*flame(), "glow-lit", at)
    lit = lit.built(100)
    kit.opened([still], far=0.12, least=0.62, steps=4)
    kit.opened([row], far=0.05, least=0.7, steps=3)
    kit.opened([lit, fire], far=0.001, least=1.0)
    kit.mixed([still, row])
    bpy.context.scene.collection.objects.unlink(fire)
    rows = [row]
    for k in range(STEPS):
        x, y, z = foot_of(0, k)
        to = Matrix.Translation((x + (ACROSS - 1) / 2 * APART, y, z)) @ Matrix.Rotation(math.pi * (k % 2), 4, "Z")
        if k == 0:
            row.matrix_world = to
        else:
            rows.append(again(f"row-{k}", row, to))
    kit.told("candles", [still, lit, *rows], "candles")


# --- the marks of a hand ---
HALL, BED, LONG = 4.8, 1.0, 2.0
# From what is put at `by-the-window` of a room to its wall (src/stages/rooms/places.ts).
WALL = 0.27
# Metres from one mark to the next along the wall, and from the middle of the rail to the last of them: a hand goes along there
# from `by-the-window` to the door.
STRIDE, FARTHEST = 0.25, 2.08


def mark(part):
    """A right hand laid flat, its fingers up, as seen by those who look at the wall: larger than life by a fifth."""
    big = Matrix.Scale(1.2, 4)

    def oval(x, z, wide, long, lean, n=8):
        turn = Matrix.Translation((x, 0, z)) @ Matrix.Rotation(math.radians(lean), 4, "Y")
        loop = [turn @ kit.Vector((wide * math.cos(2 * math.pi * i / n), 0, long * math.sin(2 * math.pi * i / n))) for i in range(n)]
        part.add(loop, [tuple(range(n))], "glow-pale", big)

    oval(0, 0.040, 0.036, 0.040, 0, 10)
    for x, z, long, lean in ((-0.034, 0.098, 0.026, -11), (-0.012, 0.112, 0.031, -4), (0.011, 0.109, 0.029, 4), (0.031, 0.094, 0.024, 12)):
        oval(x, z, 0.0085, long, lean, 6)
    oval(-0.050, 0.052, 0.0095, 0.024, -52, 6)


def rail():
    """It lies along the wall that whoever is at `by-the-window` looks at, and is seen from the room."""
    kit.fresh()
    kit.STUFFS.update({"glow-pale": ((0.62, 0.80, 0.70), 0.0)})
    still = Part("still")
    # Boards up to the hip, and over them a broad rail that stands out as far as a hand goes for it (`trail-hand`).
    still.add(*block((HALL, 0.165, 0.82), (0, -0.0275, 0.41)), "enamel-cream")
    still.add(*block((HALL, 0.175, 0.11), (0, -0.0375, 0.055)), "walnut")
    for i in range(9):
        still.add(*block((0.035, 0.014, 0.66), ((i - 4) * 0.585, -0.114, 0.45)), "enamel-shade")
    still.add(*block((HALL, 0.239, 0.26), (0, -0.0645, 0.93), 0.012), "walnut")
    spots = [(-FARTHEST + i * STRIDE, 0.85 + 0.014 * math.sin(i * 2.4)) for i in range(7)]
    marked("handrail", still, -0.184, spots, Matrix.Translation((0, 0.056 - WALL, 0)) @ Matrix.Rotation(math.pi, 4, "Z"))


def made_bed():
    kit.fresh()
    kit.STUFFS.update({"glow-pale": ((0.62, 0.80, 0.70), 0.0), "blanket": ((0.52, 0.56, 0.60), 0.0)})
    still = Part("still")
    for y, top in ((-LONG / 2 + 0.03, 0.80), (LONG / 2 - 0.03, 1.02)):
        for s in (-1, 1):
            still.add(*lathe([(0.030, 0), (0.024, 0.05), (0.024, top), (0.034, top + 0.03), (0.034, top + 0.07), (0.012, top + 0.10)], 8, False, True), "walnut", Matrix.Translation((s * (BED / 2 - 0.034), y, 0)))
        still.add(*block((BED - 0.10, 0.036, top - 0.34), (0, y, 0.30 + (top - 0.34) / 2), 0.008), "pine")
    for s in (-1, 1):
        still.add(*block((0.030, LONG - 0.10, 0.12), (s * (BED / 2 - 0.050), 0, 0.36)), "pine")
    still.add(*block((BED - 0.14, LONG - 0.12, 0.20), (0, 0, 0.47), 0.03), "enamel-cream")
    # A blanket as far as the pillow, turned over there, and hanging down at both sides.
    still.add(*block((BED - 0.03, LONG * 0.66, 0.17), (0, -LONG * 0.135, 0.525), 0.035), "blanket")
    still.add(*block((BED - 0.02, 0.24, 0.175), (0, LONG * 0.235, 0.528), 0.035), "enamel-cream")
    still.add(*block((BED * 0.62, 0.34, 0.13), (0, LONG / 2 - 0.27, 0.62), 0.05), "enamel-cream")
    return still


# Beds in a row, metres from the middle of one to the next; and where the middles of the two rows are, from what is put at
# `floor-middle` of a room 11 metres wide and 8.4 deep.
MANY, PITCH = 6, 1.5
ASIDE, FAR, NEAR = -1.80, 3.60, -2.60


def rows():
    """The beds of a whole ward: two rows, their feet to the aisle between them, in which the marks of that room are."""
    still = made_bed().built(40)
    hand = Part("mark-0")
    mark(hand)
    hand = hand.built(40)
    kit.opened([still], far=0.08, least=0.66, steps=4)
    kit.opened([hand], far=0.001, least=1.0)
    kit.mixed([still])
    middles = [ASIDE + (i - (MANY - 1) / 2) * PITCH for i in range(MANY)]
    beds = [Matrix.Translation((x, FAR, 0)) for x in middles] + [Matrix.Translation((x, NEAR, 0)) @ Matrix.Rotation(math.pi, 4, "Z") for x in middles]
    still.matrix_world = beds[0]
    for i, at in enumerate(beds[1:]):
        again(f"bed-{i + 1}", still, at)
    # One hand on the foot of each bed of the far row, larger than life: it is seen from across the room.
    for i, x in enumerate(middles):
        at = Matrix.Translation((x + 0.10 * math.sin(i * 2.1), FAR - LONG / 2 + 0.008, 0.58)) @ Matrix.Rotation(math.radians(9 * math.sin(i * 1.7)), 4, "Y") @ Matrix.Scale(1.7, 4)
        if i == 0:
            hand.matrix_world = at
        else:
            again(f"mark-{i}", hand, at)
    kit.told("wardrows", [still, hand], "wardrows")


def marked(name, part, face, spots, to):
    still, hand = part.built(40), Part("mark-0")
    mark(hand)
    hand = hand.built(40)
    still.matrix_world = to @ still.matrix_world
    kit.opened([still], far=0.08, least=0.66, steps=4)
    kit.opened([hand], far=0.001, least=1.0)
    kit.mixed([still])
    for i, (x, z) in enumerate(spots):
        at = to @ Matrix.Translation((x, face - 0.002, z)) @ Matrix.Rotation(math.radians(7 * math.sin(i * 1.7)), 4, "Y")
        if i == 0:
            hand.matrix_world = at
        else:
            again(f"mark-{i}", hand, at)
    kit.told(name, [still, hand], name)


# --- the bell ---
def bell():
    kit.fresh()
    still = Part("still")
    skin = [(0.044, 0.000), (0.046, 0.004), (0.040, 0.016), (0.033, 0.034), (0.029, 0.052), (0.023, 0.064), (0.012, 0.071)]
    still.add(*lathe(skin, 18, False, True), "brass")
    within = lathe([(0.043, 0.000), (0.034, 0.018), (0.026, 0.050)], 18, False, True)
    still.add(within[0], [f[::-1] for f in within[1]], "gold-deep")
    still.add(*kit.ball(0.0085, (0.006, 0, 0.010), n=8, m=5), "iron")
    still.add(*lathe([(0.0125, 0.069), (0.0125, 0.078), (0.0085, 0.084), (0.0125, 0.104), (0.0135, 0.126), (0.0105, 0.148), (0.0140, 0.158), (0.0090, 0.168)], 12, False, True), "walnut")
    objects = [still.built(42)]
    kit.opened(objects, far=0.03, least=0.6, steps=6)
    kit.mixed(objects)
    kit.told("handbell", objects, "handbell")


# --- two flowers in pots, planted on one day ---
def leaf_at(part, foot, along, wide, of, sag=0.0, over=(0, 0, 1)):
    """A leaf or a petal: a kite from `foot`, folded a little along its middle, seen from both sides. `sag`: its end hangs
    so far; `over`: what its upper side looks to."""
    foot, along = Vector(foot), Vector(along)
    side = along.cross(Vector(over)).normalized() * wide
    up = side.cross(along).normalized() * wide * 0.35
    middle = foot + along * 0.55
    places = [foot, middle + side + up, foot + along - Vector((0, 0, sag)), middle - side + up]
    faces = [(0, 1, 2), (0, 2, 3)]
    part.add(places, faces, of)
    # (Its back apart from its front: corners that both had would look nowhere, and be black.)
    under = up.normalized() * 0.0012
    part.add([it - under for it in places], [f[::-1] for f in faces], of)


def flower(part, at, face, petals, of, heart, open_=1.0):
    """A flower that looks along `face`; `open_`: 1 spread out, 0 hanging together."""
    face = Vector(face).normalized()
    a = face.cross(Vector((0, 0, 1))).normalized()
    b = a.cross(face)
    for i in range(petals):
        t = 2 * math.pi * i / petals
        out = a * math.cos(t) + b * math.sin(t)
        leaf_at(part, Vector(at) + out * 0.006, out * 0.034 * (0.35 + 0.65 * open_) + face * 0.030 * (1 - open_), 0.0105, of, over=face)
    part.add(*kit.ball(0.0105, Vector(at) + face * 0.004, n=7, m=4), heart)


def twopots():
    """The one stands up in dark wet earth, and the other hangs over the edge of its pot in earth that is pale, dry and cracked: whoever looks sees what differs."""
    kit.fresh()
    kit.STUFFS.update({"petal": ((0.85, 0.72, 0.45), 0.0), "petal-dry": ((0.60, 0.48, 0.33), 0.0), "leaf-dry": ((0.56, 0.49, 0.32), 0.0), "earth-wet": ((0.24, 0.17, 0.13), 0.0), "earth-dry": ((0.72, 0.62, 0.49), 0.0)})
    still = Part("still")
    still.add(*block((0.50, 0.21, 0.018), (0, 0, 0.009), 0.005), "pine")
    pot = lathe([(0.052, 0.026), (0.070, 0.118), (0.079, 0.118), (0.081, 0.146), (0.069, 0.146), (0.067, 0.130)], 12, True, False)
    dish = lathe([(0.066, 0.018), (0.078, 0.032), (0.070, 0.032), (0.062, 0.026)], 12, True, False)
    for x, wet in ((-0.125, True), (0.125, False)):
        to = Matrix.Translation((x, 0, 0))
        still.add(*dish, "enamel-rust", to)
        still.add(*pot, "enamel-rust", to)
        ring = [(0.068 * math.cos(2 * math.pi * i / 16), 0.068 * math.sin(2 * math.pi * i / 16), 0.131) for i in range(16)]
        still.add([(0, 0, 0.138 if wet else 0.131), *ring], [(0, 1 + i, 1 + (i + 1) % 16) for i in range(16)], "earth-wet" if wet else "earth-dry", to)
        if wet:
            for foot, top, face in (((0, 0.008), (0.004, 0.0, 0.345), (0.10, -1, 0.35)), ((-0.018, -0.006), (-0.062, -0.012, 0.290), (-0.35, -1, 0.30)), ((0.018, -0.008), (0.060, -0.020, 0.268), (0.40, -1, 0.35))):
                start, end = Vector((*foot, 0.130)), Vector(top)
                line = kit.curve([start, start.lerp(end, 0.5) + Vector((0, 0, 0.022)), end], 3)
                still.add(*kit.tube(line, 0.0036, 5), "leaf", to)
                flower(still, to @ end, face, 9, "petal", "roast")
            for turn, long, rise in ((20, 0.085, 0.030), (95, 0.070, 0.045), (165, 0.088, 0.028), (235, 0.080, 0.020), (305, 0.080, 0.024)):
                t = math.radians(turn)
                leaf_at(still, (x + 0.012 * math.cos(t), 0.012 * math.sin(t), 0.150), (long * math.cos(t), long * math.sin(t), rise), 0.021, "leaf")
        else:
            # Cracks in the earth, from near the middle out to the pot.
            for turn in (25, 100, 160, 215, 262, 325):
                t, u = math.radians(turn), math.radians(turn + 14)
                p, q, r = (0.014 * math.cos(t), 0.014 * math.sin(t), 0.1322), (0.040 * math.cos(u), 0.040 * math.sin(u), 0.1322), (0.065 * math.cos(t), 0.065 * math.sin(t), 0.1322)
                off = Vector((-math.sin(t), math.cos(t), 0)) * 0.0022
                still.add([p, Vector(q) - off, r, Vector(q) + off], [(0, 1, 2), (0, 2, 3)], "roast-deep", to)
            for foot, bow, end, face in (((0, 0.006), (0.030, -0.028, 0.236), (0.074, -0.066, 0.150), (0.35, -0.45, -1)), ((-0.016, -0.004), (-0.044, -0.026, 0.212), (-0.082, -0.052, 0.128), (-0.40, -0.35, -1)), ((0.006, -0.012), (0.004, -0.058, 0.200), (0.006, -0.096, 0.116), (0.0, -0.45, -1))):
                line = kit.curve([Vector((*foot, 0.130)), Vector((foot[0] * 1.2, foot[1], 0.196)), Vector(bow), Vector(end)], 3)
                still.add(*kit.tube(line, 0.0030, 5), "leaf-dry", to)
                flower(still, to @ Vector(end), face, 7, "petal-dry", "roast-deep", 0.25)
            for turn, long in ((40, 0.070), (140, 0.066), (200, 0.074), (290, 0.068)):
                t = math.radians(turn)
                leaf_at(still, (x + 0.014 * math.cos(t), 0.014 * math.sin(t), 0.146), (long * math.cos(t), long * math.sin(t), -0.004), 0.013, "leaf-dry", 0.030)
    objects = [still.built(40)]
    kit.opened(objects, far=0.04, least=0.62, steps=5)
    kit.mixed(objects)
    kit.told("twopots", objects, "twopots")
