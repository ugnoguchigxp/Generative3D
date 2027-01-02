"""What the tale of the two ounces has of its own: a scale with a dial, for a chair, its ashes and a plant (`dialscale`); a hearth
in which that chair burns (`burningchair`); a tree over a hole as heavy as itself (`treehole`); a balance as high as a room
(`greatscales`); a furnace for charcoal beside a window (`coalfurnace`); mint
and candles under glass (`mintglasses`); leaves under water, in the sun and out of it (`leafwater`); plants shut in with air
that was measured (`periwinkles`); and three jars, one of which looks empty (`threejars`).
What came out of the air is drawn as grains of one colour in all of them, and what came out of water as grains of another.
src/props/modelled/weighed.ts and breathed.ts say when what goes."""
import math

from mathutils import Matrix, Vector

import kit
from kit import Part, ball, block, lathe, tube
from maternity import again, flame, leaf_at
from pendulums import done

OWN = {
    "soil": ((0.44, 0.34, 0.25), 0.0),
    "soil-deep": ((0.32, 0.25, 0.19), 0.0),
    "soil-pale": ((0.58, 0.48, 0.36), 0.0),
    "turf": ((0.50, 0.54, 0.38), 0.0),
    "bark": ((0.49, 0.41, 0.33), 0.0),
    "bark-deep": ((0.36, 0.30, 0.25), 0.0),
    "leaf-new": ((0.60, 0.65, 0.45), 0.0),
    "dish-pale": ((0.90, 0.88, 0.82), 0.0),
    "leaf-mid": ((0.48, 0.55, 0.39), 0.0),
    "leaf-old": ((0.39, 0.46, 0.34), 0.0),
    "brick": ((0.58, 0.40, 0.33), 0.0),
    "brick-deep": ((0.47, 0.32, 0.27), 0.0),
    "soot": ((0.20, 0.18, 0.17), 0.0),
    "plaster": ((0.80, 0.75, 0.65), 0.0),
    # (No metals: of two stuffs a part takes more to be told of.)
    "iron-dull": ((0.36, 0.36, 0.38), 0.0),
    "brass-dull": ((0.68, 0.56, 0.36), 0.0),
    "char": ((0.21, 0.20, 0.21), 0.0),
    "ash": ((0.72, 0.70, 0.67), 0.0),
    "char-pale": ((0.52, 0.51, 0.50), 0.0),
    "wood-new": ((0.74, 0.60, 0.43), 0.0),
    "wood-line": ((0.55, 0.42, 0.29), 0.0),
    # A glass is but its far side, seen from within, and its rims.
    "pane": ((0.74, 0.79, 0.78), 0.0),
    "pane-dim": ((0.45, 0.50, 0.52), 0.0),
    "rim": ((0.86, 0.90, 0.89), 0.0),
    "water": ((0.52, 0.65, 0.68), 0.0),
    "water-dim": ((0.33, 0.42, 0.46), 0.0),
    "water-top": ((0.70, 0.80, 0.81), 0.0),
    "clay-pot": ((0.64, 0.43, 0.33), 0.0),
    "egg": ((0.91, 0.84, 0.73), 0.0),
    "dial": ((0.91, 0.88, 0.80), 0.0),
    "petal": ((0.55, 0.52, 0.72), 0.0),
    "sky": ((0.76, 0.83, 0.84), 0.0),
    "glow-air": ((0.86, 0.64, 0.30), 0.0),
    "glow-water": ((0.38, 0.58, 0.72), 0.0),
    "glow-fire": ((0.92, 0.60, 0.30), 0.0),
    "glow-ember": ((0.72, 0.33, 0.20), 0.0),
    "glow-sun": ((0.96, 0.88, 0.64), 0.0),
}


def fresh():
    kit.fresh()
    kit.STUFFS.update(OWN)


def move(x=0.0, y=0.0, z=0.0):
    return Matrix.Translation((x, y, z))


def turned(degrees, axis="Z"):
    return Matrix.Rotation(math.radians(degrees), 4, axis)


def seeded(seed):
    """Numbers from 0 to 1, always the same ones."""
    while True:
        seed = (seed * 1103 + 12345) % 65536
        yield seed / 65536


def finished(name, solid, plain=(), more=(), far=0.08, least=0.62, angle=40, times=1.0):
    """`plain`: what is not darker anywhere. `more`: of a part that is there more than once, where each of them is. `times`:
    all of it is made so many times as large as it is written; what says how it goes has to say the same (`sized` in weighed.ts)."""
    if times != 1.0:
        to, back = Matrix.Scale(times, 4), Matrix.Scale(1 / times, 4)
        for it in (*solid, *plain):
            it.places = [to @ Vector(at) for at in it.places]
        more = [(first, [to @ at @ back for at in places]) for first, places in more]
        far *= times
    made = done(name, solid, plain, far=far, least=least, angle=angle)
    by = {it.name: it for it in made}
    for first, places in more:
        one = by[f"{first}-0"]
        for i, to in enumerate(places):
            if i:
                again(f"{first}-{i}", one, to)
        one.matrix_world = places[0]
    kit.told(name, made, name)


# --- what is in more than one of them ---
def grain(part, at, r, of):
    x, y, z = at
    part.add([(x + r, y, z), (x, y + r, z), (x - r, y, z), (x, y - r, z), (x, y, z + r), (x, y, z - r)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (1, 0, 5), (2, 1, 5), (3, 2, 5), (0, 3, 5)], of)


def swarm(name, many, wide, r, of, seed=5, high=0.0):
    """Grains about a place so high, in a round so wide."""
    part, luck = Part(name), seeded(seed)
    for i in range(many):
        a, up, out = 2 * math.pi * (i * 0.618 + next(luck) * 0.2), next(luck) * 2 - 1, wide * (0.35 + 0.65 * next(luck))
        flat = math.sqrt(1 - up * up)
        grain(part, (out * flat * math.cos(a), out * flat * math.sin(a), high + out * up), r * (0.8 + 0.4 * next(luck)), of)
    return part


def box(part, size, at, of):
    part.add(*block(size, at), of)


def quad(part, corners, of):
    part.add(corners, [(0, 1, 2, 3)], of)


def mound(part, r, high, at, of, n=9):
    part.add(*lathe([(r, 0), (r * 0.72, high * 0.62), (r * 0.30, high * 0.94), (0.002, high)], n, False, False), of, move(*at))


def small_chair(part, at=(0, 0, 0), of="wood-new", line="wood-line", big=1.0):
    """For a child: half a metre high, looking a little aside."""
    to = move(*at) @ turned(-24) @ Matrix.Scale(big, 4)
    for x in (-0.115, 0.115):
        part.add(*block((0.028, 0.028, 0.235), (x, -0.105, 0.1175)), of, to)
        part.add(*block((0.028, 0.028, 0.50), (x, 0.105, 0.25)), of, to)
        part.add(*block((0.016, 0.19, 0.018), (x, 0, 0.10)), of, to)
    part.add(*block((0.29, 0.27, 0.022), (0, 0, 0.246)), of, to)
    for z in (0.375, 0.465):
        part.add(*block((0.205, 0.016, 0.046), (0, 0.105, z)), of, to)
    # It has come apart along its seat: that is why it goes to the fire.
    if line:
        crack = [(-0.145, -0.052), (-0.05, -0.030), (0.03, -0.058), (0.145, -0.024)]
        part.add([(x, y - 0.004, 0.2582) for x, y in crack] + [(x, y + 0.004, 0.2582) for x, y in reversed(crack)], [(0, 1, 6, 7), (1, 2, 5, 6), (2, 3, 4, 5)], line, to)


def half(rows, n=9, spread=92):
    """The far side of what is round, seen from within: rows of (radius, z)."""
    places, faces = [], []
    for r, z in rows:
        for i in range(n + 1):
            a = math.radians(90 - spread + 2 * spread * i / n)
            places.append((r * math.cos(a), r * math.sin(a), z))
    w = n + 1
    for k in range(len(rows) - 1):
        for i in range(n):
            faces.append((k * w + i + 1, k * w + i, (k + 1) * w + i, (k + 1) * w + i + 1))
    return places, faces


def behind(r, high, n=6):
    """The same far side from without, for whoever stands behind it."""
    places, faces = half([(r, 0), (r, high * 0.80), (r * 0.80, high * 0.95), (r * 0.30, high)], n)
    return [(x * 1.04, y * 1.04, z) for x, y, z in places], [tuple(reversed(it)) for it in faces]


def bell(part, r, high, at, of="pane", knob=True):
    """A glass turned over: its far side, its edge, a shine down its near side, and a knob."""
    to = move(*at)
    part.add(*behind(r, high), "pane", to)
    part.add(*half([(r, 0), (r, high * 0.80), (r * 0.80, high * 0.95), (r * 0.30, high)]), of, to)
    ring = [(r * math.cos(2 * math.pi * i / 14), r * math.sin(2 * math.pi * i / 14), 0.004) for i in range(14)]
    part.add(*tube(ring, 0.0045, 3, closed=True), "rim", to)
    side = [(r, 0.004), (r, high * 0.80), (r * 0.80, high * 0.95), (r * 0.30, high)]
    for s in (-1, 1):
        part.add(*tube([(s * x, 0, z) for x, z in side], 0.0035, 3), "rim", to)
    a = math.radians(-128)
    c, s = math.cos(a), math.sin(a)
    shine = [(r * c - 0.012, r * s, high * 0.22), (r * c + 0.004, r * s, high * 0.22), (r * c + 0.004, r * s, high * 0.72), (r * c - 0.012, r * s, high * 0.72)]
    quad(part, [to @ Vector(p) for p in shine], "rim")
    if knob:
        part.add(*lathe([(r * 0.30, high), (0.014, high + 0.012), (0.024, high + 0.032), (0.012, high + 0.048)], 6, False, True), "rim", to)


# --- a scale with a dial ---
STAND, PLATE = 0.42, 0.535
DIAL = (0.0, 0.125, 1.215)
SIX = [
    [[(0.10, 0.80), (0.32, 1.0), (0.32, 0.0)]],
    [[(0.03, 0.78), (0.14, 0.97), (0.40, 0.98), (0.55, 0.76), (0.46, 0.52), (0.0, 0.0), (0.60, 0.0)]],
    [[(0.04, 0.92), (0.34, 1.0), (0.53, 0.78), (0.24, 0.53), (0.56, 0.28), (0.34, 0.0), (0.02, 0.08)]],
    [[(0.42, 0.0), (0.42, 1.0), (0.0, 0.32), (0.62, 0.32)]],
    [[(0.56, 1.0), (0.12, 1.0), (0.07, 0.56), (0.40, 0.60), (0.56, 0.32), (0.36, 0.02), (0.02, 0.07)]],
]


def drawn(part, line, wide, y, of):
    """A line that bends, on what stands upright and looks at those who watch."""
    line = [Vector(it) for it in line]
    left, right = [], []
    for i, at in enumerate(line):
        way = line[min(i + 1, len(line) - 1)] - line[max(i - 1, 0)]
        side = Vector((-way.y, way.x)).normalized() * wide / 2
        left.append(at - side)
        right.append(at + side)
    n = len(line)
    part.add([(x, y, z) for x, z in left + right], [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], of)


def dialscale():
    fresh()
    still, chair, dish, pot, needle = (Part(it) for it in ("still", "chair", "dish", "pot", "needle"))
    # A bench that it stands on, its foot, its plate, and the dial behind that.
    still.add(*block((0.62, 0.46, 0.035), (0, 0, STAND - 0.0175), 0.006), "pine")
    for x in (-0.26, 0.26):
        for y in (-0.18, 0.18):
            box(still, (0.045, 0.045, STAND - 0.035), (x, y, (STAND - 0.035) / 2), "pine")
    box(still, (0.50, 0.035, 0.045), (0, -0.18, 0.13), "pine")
    still.add(*kit.boxy([(STAND, 0.42, 0.36), (STAND + 0.075, 0.38, 0.32)], 0.02, 1), "enamel-green")
    box(still, (0.10, 0.08, 0.02), (0, 0, STAND + 0.085), "iron")
    still.add(*block((0.44, 0.34, 0.020), (0, 0, PLATE - 0.010), 0.004), "steel")
    box(still, (0.07, 0.045, 0.58), (0, 0.185, 0.785), "enamel-green")
    x, y, z = DIAL
    to = move(x, y, z) @ turned(90, "X")
    still.add(*lathe([(0.165, -0.060), (0.178, -0.050), (0.178, 0.006), (0.164, 0.008)], 24, True, False), "enamel-green", to)
    still.add([(0.166 * math.cos(2 * math.pi * i / 24), 0.166 * math.sin(2 * math.pi * i / 24), 0.004) for i in range(24)], [tuple(range(24))], "dial", to)
    marks = Part("marks")
    front = y - 0.0062
    for i in range(30):
        a = math.radians(90 - 12 * i)
        big = i % 5 == 0
        low = 0.132 if big else 0.143
        c, s = math.cos(a), math.sin(a)
        drawn(marks, [(low * c, z + low * s), (0.156 * c, z + 0.156 * s)], 0.0075 if big else 0.0035, front, "ink")
    for i, lines in enumerate(SIX):
        a = math.radians(90 - 60 * (i + 1))
        cx, cz = 0.103 * math.cos(a) - 0.0125, z + 0.103 * math.sin(a) - 0.0205
        for line in lines:
            drawn(marks, [(cx + p * 0.041, cz + q * 0.041) for p, q in line], 0.0062, front, "ink")
    needle.add([(x - 0.007, front - 0.004, z - 0.040), (x + 0.007, front - 0.004, z - 0.040), (x + 0.0055, front - 0.004, z), (x, front - 0.004, z + 0.128), (x - 0.0055, front - 0.004, z)], [(0, 1, 2, 3, 4)], "enamel-rust")
    needle.add(*lathe([(0.013, 0), (0.013, 0.010)], 10, False, True), "iron", move(x, front, z) @ turned(90, "X"))
    # What is weighed on it: the chair, what is left of that, and a plant with its pot.
    small_chair(chair, (0, -0.02, PLATE))
    dish.add(*lathe([(0.055, 0), (0.105, 0.022), (0.110, 0.030), (0.100, 0.028), (0.050, 0.010)], 14, True, True), "enamel-cream", move(0, -0.03, PLATE))
    mound(dish, 0.074, 0.040, (0, -0.03, PLATE + 0.010), "char-pale")
    pot.add(*lathe([(0.066, 0), (0.090, 0.128), (0.100, 0.128), (0.102, 0.158), (0.088, 0.158), (0.086, 0.142)], 12, True, False), "clay-pot", move(0, -0.03, PLATE))
    pot.add(*lathe([(0.087, 0.142), (0.040, 0.150), (0.002, 0.152)], 12, False, False), "soil-deep", move(0, -0.03, PLATE))
    finished("dialscale", [still, chair, dish, pot], [marks, needle], far=0.10, least=0.66)


# --- a hearth, whose chimney can be looked into ---
def burningchair():
    fresh()
    still, cover, chair, burnt, ash, ember = (Part(it) for it in ("still", "cover", "chair", "burnt", "ash", "ember"))
    box(still, (1.56, 0.66, 0.09), (0, -0.02, 0.045), "stone")
    for s in (-1, 1):
        box(still, (0.30, 0.50, 0.93), (s * 0.60, 0, 0.555), "brick")
        box(still, (0.14, 0.46, 1.23), (s * 0.40, 0.02, 1.725), "brick")
    box(still, (0.92, 0.05, 1.03), (0, 0.225, 0.605), "soot")
    box(still, (0.70, 0.05, 1.23), (0, 0.225, 1.725), "soot")
    # What it is walled over with is open to the chimney behind it.
    box(still, (1.62, 0.12, 0.10), (0, -0.24, 1.065), "walnut")
    for s in (-1, 1):
        box(still, (0.48, 0.46, 0.10), (s * 0.57, 0.02, 1.065), "brick")
    box(cover, (0.94, 0.05, 1.225), (0, -0.215, 1.725), "brick")
    # Here and there a stone of its wall is darker.
    for x, z in ((-0.68, 0.30), (-0.54, 0.52), (-0.66, 0.74), (0.55, 0.36), (0.67, 0.58), (0.53, 0.82)):
        quad(still, [(x - 0.055, -0.2515, z - 0.024), (x + 0.055, -0.2515, z - 0.024), (x + 0.055, -0.2515, z + 0.024), (x - 0.055, -0.2515, z + 0.024)], "brick-deep")
    for x, z in ((-0.26, 1.34), (0.14, 1.46), (-0.06, 1.72), (0.30, 1.86), (-0.32, 2.02), (0.06, 2.18)):
        quad(cover, [(x - 0.055, -0.2415, z - 0.024), (x + 0.055, -0.2415, z - 0.024), (x + 0.055, -0.2415, z + 0.024), (x - 0.055, -0.2415, z + 0.024)], "brick-deep")
    for x, y, a in ((-0.02, -0.06, 8), (0.03, 0.09, -10)):
        still.add(*lathe([(0.042, -0.30), (0.042, 0.30)], 7), "bark-deep", move(x, y, 0.132) @ turned(a) @ turned(90, "Y"))
    small_chair(chair, (0, 0.0, 0.170))
    small_chair(burnt, (0, 0.0, 0.170), "char", None)
    mound(ash, 0.17, 0.050, (0, -0.02, 0.158), "ash", 11)
    for x, y in ((-0.13, -0.09), (0.02, -0.12), (0.15, -0.06), (-0.05, 0.04), (0.10, 0.06)):
        ember.add(*block((0.050, 0.036, 0.022), (x, y, 0.182)), "glow-ember")
    fire = Part("fire-0")
    # (A flame of a candle, as large as those of logs are.)
    fire.add(*flame(6), "glow-fire")
    heart = Part("heart-0")
    heart.add(*flame(5), "glow-sun")
    air, steam = swarm("air-0", 8, 0.13, 0.023, "glow-air"), swarm("steam-0", 5, 0.12, 0.023, "glow-water", 11)
    where = [(-0.17, -0.06, 4.2), (-0.03, -0.12, 4.0), (0.14, -0.08, 4.6), (0.08, 0.10, 7.4), (-0.10, 0.10, 6.6)]
    up = [move(x, y, 0.165) @ Matrix.Diagonal((big * 1.15, big * 1.15, big, 1)) for x, y, big in where]
    small = [move(x, y - 0.03, 0.165) @ Matrix.Diagonal((big * 0.62, big * 0.62, big * 0.62, 1)) for x, y, big in where[:3]]
    finished("burningchair", [still, cover, chair, burnt, ash], [ember, fire, heart, air, steam], [("fire", up), ("heart", small), ("air", [move(0, -0.04, 0.42)] * 8), ("steam", [move(0, -0.04, 0.42)] * 4)], far=0.16, least=0.6, angle=80)


# --- a tree over a hole that is as heavy as itself, a tenth as large as they are ---
def treehole():
    fresh()
    still, fill, doll = Part("still"), Part("fill"), Part("doll")
    wide, deep, foot, top = 1.5, 0.86, 0.07, 0.40
    pit, back, floor = 0.20, -0.10, top - 0.12
    still.add(*block((wide + 0.08, deep + 0.08, foot), (0, 0, foot / 2), 0.012), "walnut")
    front = -deep / 2
    # The ground, cut through before those who watch: all of it but where the hole is.
    box(still, (wide, deep, floor - foot), (0, 0, (floor + foot) / 2), "soil")
    for s in (-1, 1):
        w = wide / 2 - pit
        box(still, (w, deep, top - floor), (s * (pit + w / 2), 0, (top + floor) / 2), "soil")
    box(still, (2 * pit, deep / 2 - back, top - floor), (0, (back + deep / 2) / 2, (top + floor) / 2), "soil")
    for low, high, of in ((foot, 0.15, "soil-deep"),):
        quad(still, [(-wide / 2, front - 0.0015, low), (wide / 2, front - 0.0015, low), (wide / 2, front - 0.0015, high), (-wide / 2, front - 0.0015, high)], of)
    for x, z, r in ((-0.60, 0.22, 0.022), (-0.42, 0.29, 0.016), (-0.30, 0.19, 0.020), (0.36, 0.24, 0.024), (0.52, 0.31, 0.015), (0.64, 0.20, 0.019), (0.06, 0.20, 0.018)):
        still.add([(x + r * 1.4 * math.cos(math.radians(60 * i)), front - 0.002, z + r * math.sin(math.radians(60 * i))) for i in range(6)], [tuple(range(6))], "soil-pale")
    # Turf on it, and on the ground that goes down.
    t = 0.018
    for s in (-1, 1):
        w = wide / 2 - pit
        box(still, (w, deep, t), (s * (pit + w / 2), 0, top + t / 2), "turf")
    box(still, (2 * pit, deep / 2 - back, t), (0, (back + deep / 2) / 2, top + t / 2), "turf")
    d = back - front
    box(fill, (2 * pit - 0.002, d - 0.001, top - floor - 0.002), (0, front + d / 2, (top + floor) / 2), "soil")
    box(fill, (2 * pit - 0.002, d - 0.001, t), (0, front + d / 2, top + t / 2 - 0.0015), "turf")
    # The tree stands on its roots, which reach over the edge of the hole.
    at = Vector((0, -0.24, 0))
    for a, long in ((178, 0.31), (150, 0.30), (118, 0.26), (62, 0.26), (30, 0.30), (2, 0.31), (205, 0.27), (335, 0.27)):
        c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
        still.add(*tube([at + Vector((0.030 * c, 0.030 * s, top + 0.075)), at + Vector((long * 0.45 * c, long * 0.45 * s, top + 0.050)), at + Vector((long * 0.85 * c, long * 0.60 * s, top + 0.024)), at + Vector((long * 1.05 * c, long * 0.70 * s, top + 0.002))], [0.024, 0.018, 0.012, 0.006], 5), "bark")
    # And those that hung in the ground hang there now.
    for x, y, long in ((-0.05, -0.02, 0.085), (0.045, 0.01, 0.095), (0.0, 0.05, 0.075), (0.09, -0.03, 0.055), (-0.10, 0.02, 0.060)):
        still.add(*tube([at + Vector((x * 0.4, y, top + 0.040)), at + Vector((x, y, top - 0.01)), at + Vector((x * 1.25, y, top - long))], [0.010, 0.007, 0.002], 5), "bark-deep")
    # Somebody of wood, as large as people are beside it.
    doll.add(*lathe([(0.026, 0), (0.030, 0.040), (0.018, 0.100), (0.010, 0.112)], 7, True, True), "ribbon", move(-0.34, -0.30, top + t))
    doll.add(*ball(0.021, (-0.34, -0.30, top + t + 0.130), n=7, m=4), "pine")
    finished("treehole", [still, fill, doll], [], far=0.14, least=0.6, angle=80)


# --- a balance as high as a room ---
ARM, PIVOT, HANGS = 1.20, 2.56, 0.40


def greatscales():
    from table_food import egg as eggshell

    fresh()
    still, beam, left, right, tub, tree = (Part(it) for it in ("still", "beam", "pan-left", "pan-right", "tub", "tree"))
    for x, y, w, d in ((0, 0, 1.10, 0.16), (0, 0, 0.16, 0.80)):
        box(still, (w, d, 0.09), (x, y, 0.045 + (0.002 if w < 1 else 0)), "walnut")
    still.add(*kit.boxy([(0.09, 0.15, 0.15), (PIVOT + 0.05, 0.11, 0.11)], 0.001, 0), "walnut")
    # (Its props are before it and behind it: beside it hangs what is weighed.)
    for s in (-1, 1):
        still.add(*tube([(0, s * 0.32, 0.09), (0, s * 0.05, 0.62)], 0.028, 5), "walnut")
    still.add(*block((0.16, 0.20, 0.10), (0, 0, PIVOT + 0.08)), "iron-dull")
    still.add(*lathe([(0.052, -0.13), (0.052, 0.13)], 10), "brass-dull", move(0, 0, PIVOT) @ turned(90, "X"))
    for s in (-1, 1):
        # Higher in its middle than at its ends; it goes by before the post.
        beam.add(*kit.rings([[(s * x, y * w - 0.115, PIVOT + z * h) for y, z in ((-0.5, -0.5), (0.5, -0.5), (0.5, 0.5), (-0.5, 0.5))][:: 1 if s > 0 else -1] for x, w, h in ((0.0, 0.06, 0.17), (ARM * 0.5, 0.055, 0.12), (ARM + 0.04, 0.05, 0.06))][::1]), "pine")
        beam.add(*lathe([(0.030, -0.035), (0.030, 0.035)], 8), "iron-dull", move(s * ARM, -0.115, PIVOT) @ turned(90, "X"))
    beam.add([(-0.018, -0.150, PIVOT + 0.05), (0.018, -0.150, PIVOT + 0.05), (0, -0.150, PIVOT + 0.36)], [(0, 1, 2)], "brass-dull")
    beam.add([(-0.018, -0.147, PIVOT + 0.05), (0, -0.147, PIVOT + 0.36), (0.018, -0.147, PIVOT + 0.05)], [(0, 1, 2)], "brass-dull")
    for s, pan in ((-1, left), (1, right)):
        x = s * ARM
        pan.add(*block((0.92, 0.72, 0.045), (x, 0, HANGS)), "pine")
        for a in (-1, 1):
            box(pan, (0.92, 0.030, 0.065), (x, a * 0.355, HANGS), "iron-dull")
        ring = Vector((x, -0.115, PIVOT - 0.10))
        pan.add(*tube([(x, -0.115, PIVOT - 0.02), ring], 0.012, 4), "iron-dull")
        for a in (-1, 1):
            for b in (-1, 1):
                pan.add(*tube([ring, (x + a * 0.42, b * 0.33, HANGS + 0.02)], 0.0085, 3), "iron-dull")
    top = HANGS + 0.0225
    tub.add(*lathe([(0.250, 0), (0.285, 0.30), (0.262, 0.30), (0.258, 0.27)], 14, True, False), "walnut", move(ARM, 0, top))
    for z in (0.05, 0.22):
        r = 0.250 + 0.035 * z / 0.30 + 0.003
        tub.add(*lathe([(r, z), (r + 0.004, z + 0.030)], 14, False, False), "iron-dull", move(ARM, 0, top))
    tub.add(*lathe([(0.262, 0.27), (0.190, 0.335), (0.090, 0.372), (0.002, 0.380)], 14, False, False), "soil", move(ARM, 0, top))
    # The tree, dug out, without its leaves: it lies across, its roots to the left, its limbs tied together.
    lie = move(0.47, -0.02, top + 0.135) @ turned(90, "Y") @ Matrix.Scale(0.72, 4)
    # The branches are drawn from the skeleton in the garden. Keep the roots here.
    base = 0.10
    for i in range(8):
        a = i * 2.4
        c, s = math.cos(a), math.sin(a)
        long = 0.30 + 0.05 * (i % 3)
        tree.add(*tube([(0.03 * c, 0.03 * s, base + 0.06), (long * 0.5 * c, long * 0.5 * s, base - 0.10), (long * 0.72 * c, long * 0.62 * s, base - 0.34 - 0.05 * (i % 4))], [0.040, 0.022, 0.006], 5), "bark-deep", lie)
    iron, small = Part("iron-0"), Part("small")
    iron.add(*lathe([(0.122, 0), (0.124, 0.120), (0.110, 0.137)], 10, False, True), "iron-dull")
    iron.add(*tube([(-0.030, 0, 0.134), (-0.030, 0, 0.170), (0.030, 0, 0.170), (0.030, 0, 0.134)], 0.009, 3), "iron-dull")
    small.add(*lathe([(0.044, 0), (0.046, 0.055), (0.018, 0.062), (0.024, 0.082)], 9, True, True), "brass-dull", move(-ARM + 0.36, -0.24, top))
    egg = eggshell(sides=10, rows=7)
    to = move(ARM - 0.36, -0.26, top) @ Matrix.Scale(1.88, 4)
    egg.places = [to @ point for point in egg.places]
    spots = [(-0.22, 0.12, 0), (0.06, 0.14, 0), (-0.10, -0.13, 0), (0.18, -0.12, 0), (-0.07, 0.02, 0.138), (0.12, 0.03, 0.138)]
    finished("greatscales", [still, beam, left, right, tub, tree, small, egg, iron], [], [("iron", [move(-ARM + x, y, top + z) for x, y, z in spots])], far=0.10, least=0.64, angle=80)


# --- a furnace for charcoal, and a window beside it ---
def coalfurnace():
    fresh()
    still, wall, ash, ember = (Part(it) for it in ("still", "wall", "ash", "ember"))
    coals = [Part(f"coal-{i}") for i in range(3)]
    # The wall, and in it the window with a twig of the willow before the sky.
    y, thick = 0.26, 0.07
    x0, x1, z0, z1 = 0.32, 1.12, 0.92, 1.76
    for w, h, x, z in ((1.25 + x0, 2.10, (x0 - 1.25) / 2, 1.05), (1.25 - x1, 2.10, (1.25 + x1) / 2, 1.05), (x1 - x0, z0, (x0 + x1) / 2, z0 / 2), (x1 - x0, 2.10 - z1, (x0 + x1) / 2, (2.10 + z1) / 2)):
        quad(wall, [(x - w / 2, y - thick / 2, z - h / 2), (x + w / 2, y - thick / 2, z - h / 2), (x + w / 2, y - thick / 2, z + h / 2), (x - w / 2, y - thick / 2, z + h / 2)], "plaster")
    quad(wall, [(1.25, y - 0.015, 0), (-1.25, y - 0.015, 0), (-1.25, y - 0.015, 2.10), (1.25, y - 0.015, 2.10)], "plaster")
    # (Close behind it, for a wall of the room may be there; and so the twig comes in.)
    quad(wall, [(x0 - 0.05, y - 0.022, z0 - 0.05), (x1 + 0.05, y - 0.022, z0 - 0.05), (x1 + 0.05, y - 0.022, z1 + 0.05), (x0 - 0.05, y - 0.022, z1 + 0.05)], "sky")
    for w, h, x, z in ((x1 - x0 + 0.14, 0.05, (x0 + x1) / 2, z0 - 0.02), (x1 - x0 + 0.10, 0.045, (x0 + x1) / 2, z1 + 0.02), (0.045, z1 - z0, x0 - 0.02, (z0 + z1) / 2), (0.045, z1 - z0, x1 + 0.02, (z0 + z1) / 2)):
        box(still, (w, 0.12, h), (x, y - 0.03, z), "walnut")
    twig = kit.curve([(1.10, y - 0.030, 1.00), (0.98, y - 0.075, 1.20), (0.78, y - 0.105, 1.44), (0.56, y - 0.130, 1.58)], 2)
    still.add(*tube(twig, [0.022, 0.020, 0.017, 0.014, 0.011, 0.008, 0.005], 5), "bark")
    for i in range(15):
        at = twig[1 + i % 6]
        a = 0.9 + i * 1.9
        leaf_at(still, at, (0.15 * math.cos(a), -0.03 - 0.02 * (i % 3), 0.13 * math.sin(a) + 0.03), 0.021, ("leaf-mid", "leaf-new", "leaf-old")[i % 3], 0.012, over=(0, -1, 0.3))
    # The furnace, open above, where the coal lies.
    fx = -0.55
    still.add(*kit.boxy([(0, 0.86, 0.50), (0.10, 0.86, 0.50), (0.10, 0.80, 0.44), (0.66, 0.80, 0.44), (0.66, 0.90, 0.52), (0.74, 0.90, 0.52)], 0.012, 0, True, True), "brick", move(fx, -0.02, 0))
    still.add([(fx + 0.33 * p, -0.02 + 0.18 * q, 0.7415) for p, q in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 1, 2, 3)], "soot")
    still.add([(fx + p, -0.2415, q) for p, q in ((-0.16, 0.12), (0.16, 0.12), (0.16, 0.34), (0.10, 0.42), (-0.10, 0.42), (-0.16, 0.34))], [(0, 1, 2, 3, 4, 5)], "soot")
    for x, z in ((-0.30, 0.22), (0.28, 0.30), (-0.24, 0.52), (0.06, 0.56), (0.30, 0.50)):
        quad(still, [(fx + x - 0.05, -0.2420, z - 0.022), (fx + x + 0.05, -0.2420, z - 0.022), (fx + x + 0.05, -0.2420, z + 0.022), (fx + x - 0.05, -0.2420, z + 0.022)], "brick-deep")
    luck = seeded(3)
    for i in range(20):
        ring = i % 10 if i < 14 else i
        a = 2.4 * i
        far = 0.24 * math.sqrt((ring + 0.5) / 10) if i < 14 else 0.11 * math.sqrt((i - 13.5) / 6)
        z = 0.775 + (0.0 if i < 10 else 0.060 if i < 14 else 0.085)
        part = coals[2 if i in (0, 1, 2, 3, 4) else 1 if i < 12 else 0]
        part.add(*block((0.125, 0.062, 0.056), (0, 0, 0)), "char", move(fx + far * 1.15 * math.cos(a), -0.02 + far * 0.55 * math.sin(a), z) @ turned(next(luck) * 180) @ turned(next(luck) * 30 - 15, "Y"))
    for i in range(6):
        a = 1.05 * i
        ember.add(*block((0.075, 0.045, 0.030), (fx + 0.17 * math.cos(a), -0.02 + 0.10 * math.sin(a), 0.757)), "glow-ember")
    mound(ash, 0.115, 0.036, (fx, -0.04, 0.742), "ash", 10)
    fire = Part("fire-0")
    fire.add(*flame(6), "glow-fire")
    up = [move(fx + x, -0.02 + d, 0.76) @ Matrix.Diagonal((big, big, big, 1)) for x, d, big in ((-0.17, -0.02, 2.6), (0.0, -0.08, 3.0), (0.17, 0.0, 2.6), (0.05, 0.06, 3.4))]
    air = swarm("air-0", 8, 0.11, 0.021, "glow-air")
    finished("coalfurnace", [still, *coals, ash], [wall, ember, fire, air], [("fire", up), ("air", [move(fx, -0.06, 0.95)] * 8)], far=0.10, least=0.62, angle=80)


# --- under glass ---
def candle(part, at, high=0.12):
    to = move(*at)
    part.add(*lathe([(0.040, 0), (0.044, 0.010), (0.022, 0.012)], 8, False, False), "brass-dull", to)
    part.add(*lathe([(0.016, 0.010), (0.016, high)], 6, False, True), "enamel-cream", to)
    part.add(*tube([(0, 0, high), (0, 0, high + 0.012)], 0.0025, 3), "soot", to)


def sprig(part, foot, high, many, of=("leaf-mid", "leaf-new"), lean=0.0, long=0.055):
    foot = Vector(foot)
    end = foot + Vector((lean, 0, high))
    part.add(*tube([foot, foot.lerp(end, 0.5) + Vector((lean * 0.2, 0, 0)), end], [0.005, 0.004, 0.0025], 3), "leaf-old")
    for i in range(many):
        t = 0.22 + 0.76 * i / max(1, many - 1)
        for s in (0, 1):
            a = i * 1.57 + s * math.pi + 0.5
            size = long * (1.1 - 0.5 * t)
            leaf_at(part, foot.lerp(end, t), (size * math.cos(a), size * math.sin(a) * 0.8, size * 0.38), size * 0.32, of[i % len(of)], size * 0.2)


def tray(part, wide, deep, legs=False):
    """A shallow trough with water in it, in which glasses stand turned over."""
    box(part, (wide, deep, 0.020), (0, 0, 0.010), "walnut")
    for s in (-1, 1):
        box(part, (wide, 0.018, 0.052), (0, s * (deep / 2 - 0.009), 0.026), "walnut")
        box(part, (0.018, deep - 0.036, 0.052), (s * (wide / 2 - 0.009), 0, 0.026), "walnut")
    quad(part, [(-wide / 2 + 0.018, -deep / 2 + 0.018, 0.040), (wide / 2 - 0.018, -deep / 2 + 0.018, 0.040), (wide / 2 - 0.018, deep / 2 - 0.018, 0.040), (-wide / 2 + 0.018, deep / 2 - 0.018, 0.040)], "water")


def mintglasses():
    fresh()
    still, mint = Part("still"), Part("mint")
    tray(still, 0.92, 0.40)
    for x in (-0.22, 0.22):
        still.add(*lathe([(0.115, 0.020), (0.115, 0.060)], 12, False, True), "stone", move(x, 0, 0))
    glass = Part("bell-0")
    bell(glass, 0.155, 0.42, (0, 0, 0))
    candle(glass, (0.055, -0.045, 0.019))
    mint.add(*lathe([(0.026, 0), (0.030, 0.050), (0.026, 0.052)], 9, False, True), "clay-pot", move(-0.285, -0.01, 0.060))
    sprig(mint, (-0.285, -0.01, 0.108), 0.22, 6, lean=0.012, long=0.062)
    sprig(mint, (-0.300, 0.01, 0.108), 0.15, 4, lean=-0.022)
    fire = Part("fire-0")
    fire.add(*flame(6), "glow-fire")
    smoke = Part("smoke-0")
    smoke.add(*tube([(0, 0, 0), (0.007, 0, 0.030), (-0.006, 0, 0.062), (0.004, 0, 0.095)], [0.003, 0.005, 0.005, 0.002], 5), "smoke")
    at = [move(x + 0.055, -0.045, 0.186) for x in (-0.22, 0.22)]
    finished("mintglasses", [still, glass, mint, smoke], [fire], [("bell", [move(x, 0, 0.041) for x in (-0.22, 0.22)]), ("fire", at), ("smoke", at)], far=0.06, least=0.66, angle=80, times=0.66)


def leafwater():
    fresh()
    still, bright, dim, twig, screen, air = (Part(it) for it in ("still", "bright", "dim", "twig", "screen", "gathered"))
    still.add(*lathe([(0.205, 0), (0.230, 0.110), (0.216, 0.110), (0.212, 0.086)], 18, True, False), "clay-pot")
    still.add(*lathe([(0.213, 0.086), (0.002, 0.086)], 18, False, False), "water")
    r, high, z = 0.150, 0.46, 0.060
    # The water in it, with the sun behind it or not: the same glass twice.
    for part, of, up in ((bright, "water-top", "pane"), (dim, "water-dim", "pane-dim")):
        part.add(*half([(r - 0.002, 0.026), (r - 0.002, high * 0.80)]), of, move(0, 0, z))
        part.add(*half([(r - 0.002, high * 0.80), (r * 0.80, high * 0.95), (r * 0.30, high)]), up, move(0, 0, z))
    frame = Part("glass")
    bell(frame, r, high, (0, 0, z), knob=False)
    # (Of the glass there is only what is not its far side: that is of the two above.)
    keep = [i for i, it in enumerate(frame.stuffs) if it == "rim"]
    still.add(frame.places, [frame.faces[i] for i in keep], "rim")
    still.add(*behind(r, high), "pane", move(0, 0, z))
    # A twig of a willow.
    line = [(-0.05, 0.0, 0.090), (-0.020, -0.01, 0.20), (0.022, 0.0, 0.31), (0.010, 0.0, 0.40)]
    twig.add(*tube(line, [0.007, 0.006, 0.005, 0.003], 5), "bark")
    line = [Vector(it) for it in line]
    for i in range(11):
        t = 0.25 + 2.7 * i / 10
        k = min(2, int(t))
        at = line[k].lerp(line[k + 1], t - k)
        s = 1 if i % 2 else -1
        leaf_at(twig, at, (s * (0.095 - 0.003 * i), -0.030 + 0.012 * (i % 4), 0.040), 0.0135, ("leaf-mid", "leaf-old", "leaf-new")[i % 3], 0.012, over=(0, -0.5, 1))
    # What rises is air, and lies over the water in the end.
    air.add(*lathe([(r * 0.93, high * 0.835), (r * 0.80, high * 0.94), (r * 0.30, high * 0.99)], 14, True, True), "rim", move(0, 0, z))
    # A board that is put between it and the sun.
    screen.add(*block((0.030, 0.52, 0.60), (-0.34, 0, 0.32), 0.006), "walnut")
    for s in (-1, 1):
        box(screen, (0.16, 0.030, 0.030), (-0.34, s * 0.20, 0.015), "walnut")
    sun = Part("sun")
    # Where the sun gets to: on the table, and down its near side.
    sun.add([(x, y, 0.003) for x, y in ((-0.52, -0.24), (0.30, -0.24), (0.42, -0.10), (0.42, 0.24), (-0.52, 0.24))], [(0, 1, 2, 3, 4)], "glow-sun")
    luck = seeded(21)
    bubbles = Part("bubble-0")
    for i in range(7):
        a, far = 2.4 * i, 0.03 + 0.075 * next(luck)
        bubbles.add(*ball(0.0085 + 0.004 * next(luck), (far * math.cos(a), far * math.sin(a) * 0.6 - 0.03, (next(luck) - 0.5) * 0.06), n=6, m=4), "rim")
    # It stands out in a garden, on a table of its own.
    up = 0.72
    for part in (still, bright, dim, twig, screen, air, sun):
        part.places = [(x, y, z + up) for x, y, z in part.places]
    box(still, (1.16, 0.62, 0.034), (0, 0, up - 0.017), "wood-new")
    box(still, (1.02, 0.48, 0.075), (0, 0, up - 0.0715), "wood-line")
    for x in (-0.50, 0.50):
        for y in (-0.23, 0.23):
            box(still, (0.052, 0.052, up - 0.034), (x, y, (up - 0.034) / 2), "wood-line")
    finished("leafwater", [still, bright, dim, twig, screen, air, bubbles], [sun], [("bubble", [move(0, 0, 0.14 + up)] * 7)], far=0.05, least=0.72, angle=80)


def periwinkles():
    fresh()
    still, new, new_too = Part("still"), Part("plants-0"), Part("more")
    tray(still, 1.10, 0.44)
    spots = [(-0.075, 0.045), (0.0, 0.060), (0.075, 0.045), (-0.040, -0.010), (0.040, -0.010), (-0.075, -0.050), (0.070, -0.055)]
    glass = Part("bell-0")
    glass.add(*lathe([(0.140, -0.021), (0.140, 0.015)], 12, False, False), "clay-pot")
    # (Their roots are in water of their own, not in soil: Saussure, p. 41.)
    glass.add(*lathe([(0.140, 0.012), (0.004, 0.012)], 12, False, False), "water-top")
    bell(glass, 0.200, 0.46, (0, 0, 0))
    # Seven plants, as high as a hand is long, with the flower of a periwinkle on some of them.
    for i, (x, y) in enumerate(spots):
        sprig(new, (x, y, 0), 0.155 + 0.012 * (i % 3), 3 - i % 2, ("leaf-old", "leaf-mid"), lean=x * 0.30, long=0.052)
        if i % 3 == 0:
            at = Vector((x * 1.30, y, 0.168 + 0.012 * (i % 3)))
            new.add([at + Vector(((0.022 if k % 2 else 0.009) * math.cos(0.2 * math.pi * k), -0.006, (0.022 if k % 2 else 0.009) * math.sin(0.2 * math.pi * k))) for k in range(10)], [tuple(range(10))], "petal")
    for x, y in spots[:3]:
        sprig(new_too, (x * 1.15 - 0.27, y - 0.012, 0.060), 0.285, 2, ("leaf-new", "leaf-mid"), lean=x * 0.45, long=0.056)
    air = swarm("air-0", 8, 0.085, 0.0115, "glow-air")
    day = Part("day")
    day.add(*ball(0.036, (0, 0, 0.62), n=8, m=4), "glow-sun")
    # What comes at the end, with the glasses put away: a balance, on each of its dishes the coal of the plants from one of them.
    post, arm, dish = Part("post"), Part("arm"), Part("dish-0")
    post.add(*lathe([(0.110, 0.041), (0.020, 0.070), (0.014, 0.340)], 5, False, False), "brass-dull")
    quad(arm, [(-0.32, -0.016, 0.326), (0.32, -0.016, 0.326), (0.32, -0.016, 0.358), (-0.32, -0.016, 0.358)], "brass-dull")
    dish.add(*lathe([(0.080, -0.004), (0.128, 0.056)], 7, False, False), "dish-pale")
    dish.add(*lathe([(0.120, 0.046), (0.002, 0.122)], 7, False, False), "char")
    finished("periwinkles", [still, glass, new, new_too], [air, day, post, arm, dish], [("bell", [move(x, 0, 0.041) for x in (-0.27, 0.27)]), ("plants", [move(x, 0, 0.060) for x in (-0.27, 0.27)]), ("air", [move(-0.27, -0.03, 0.27)] * 6), ("dish", [move(x, 0, 0.350) for x in (-0.32, 0.32)])], far=0.05, least=0.68, angle=80, times=0.62)


# --- three jars ---
def threejars():
    fresh()
    still, air = Part("still"), Part("air")
    still.add(*block((0.56, 0.20, 0.020), (0, 0, 0.010), 0.005), "pine")
    r, high = 0.066, 0.150
    for k, x in enumerate((-0.18, 0.0, 0.18)):
        to = move(x, 0, 0.020)
        still.add(*half([(r, 0.004), (r, high * 0.80), (r * 0.74, high)], 8), "pane", to)
        for z, wide in ((0.005, r), (high, r * 0.74)):
            still.add(*tube([(wide * math.cos(2 * math.pi * i / 14), wide * math.sin(2 * math.pi * i / 14), z) for i in range(14)], 0.0032, 4, closed=True), "rim", to)
        for s in (-1, 1):
            still.add(*tube([(s * r, 0, 0.004), (s * r, 0, high * 0.80), (s * r * 0.74, 0, high)], 0.0028, 4), "rim", to)
        a = math.radians(-125)
        c, s = r * 1.01 * math.cos(a), r * 1.01 * math.sin(a)
        quad(still, [to @ Vector(p) for p in ((c - 0.004, s, 0.035), (c + 0.004, s, 0.035), (c + 0.004, s, 0.105), (c - 0.004, s, 0.105))], "rim")
        still.add(*lathe([(r * 0.70, high - 0.012), (r * 0.76, high + 0.020)], 12, False, True), "strap", to)
        if k == 0:
            still.add(*lathe([(r * 0.95, 0.004), (r * 0.95, 0.040), (r * 0.5, 0.050), (0.002, 0.053)], 12, False, False), "soil", to)
        if k == 1:
            still.add(*lathe([(r * 0.95, 0.004), (r * 0.95, 0.092)], 12, False, False), "water", to)
            still.add(*lathe([(r * 0.95, 0.092), (0.002, 0.092)], 12, False, False), "water-top", to)
    luck = seeded(17)
    for i in range(15):
        a, far = 2.4 * i, 0.048 * math.sqrt(next(luck))
        grain(air, (0.18 + far * math.cos(a), far * math.sin(a) - 0.008, 0.036 + 0.112 * (i + 0.5) / 15), 0.0098, "glow-air")
    finished("threejars", [still], [air], far=0.03, least=0.72, angle=80)
