"""What the tale of the ring with a cross in it has: a book that nobody could read, and what those who read it wrote and
saw before them. How the parts go is told in src/props/modelled/kaitai.ts. The strokes of the Japanese signs are those of
the hand that writes on the stage (src/parts/writing), as ./kaitai.json has them."""
import json
import math
import os
from random import Random

import kit
import signs
from kit import Matrix, Part, ball, block, curve, lathe, tube
from maternity import again
from pendulums import done
from signs import flat, letter, ribbon

with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "kaitai.json")) as file:
    STROKES = json.load(file)
signs.LETTERS.update({
    "B": [[(0.1, 0.5), (0.46, 0.5), (0.6, 0.62), (0.6, 0.82), (0.46, 0.94), (0.1, 0.94), (0.1, 0.06), (0.48, 0.06), (0.66, 0.18), (0.66, 0.38), (0.46, 0.5)]],
    "D": [[(0.1, 0.06), (0.1, 0.94), (0.42, 0.94), (0.68, 0.74), (0.68, 0.26), (0.42, 0.06), (0.1, 0.06), (0.1, 0.2)]],
    "N": [[(0.1, 0), (0.1, 0.92), (0.64, 0.08), (0.64, 1)]],
    "Z": [[(0.06, 0.94), (0.62, 0.94), (0.06, 0.06), (0.66, 0.06)]],
    "U": [[(0.1, 1), (0.1, 0.26), (0.24, 0.06), (0.5, 0.06), (0.64, 0.26), (0.64, 1)]],
    "F": [[(0.62, 0.94), (0.1, 0.94), (0.1, 0)], [(0.1, 0.52), (0.5, 0.52)]],
    "G": [[(0.64, 0.80), (0.46, 0.95), (0.24, 0.92), (0.08, 0.70), (0.08, 0.30), (0.24, 0.07), (0.48, 0.06), (0.66, 0.20), (0.66, 0.44), (0.42, 0.44)]],
    "H": [[(0.1, 0), (0.1, 1)], [(0.64, 0), (0.64, 1)], [(0.1, 0.52), (0.64, 0.52)]],
    "W": [[(0.02, 1), (0.22, 0.06), (0.44, 0.76), (0.66, 0.06), (0.86, 1)]],
})
# What lies on something drawn is a little before it.
ON, OVER = -0.006, -0.010


def start():
    kit.fresh()
    kit.STUFFS.update({name: (rgb, 0.0) for name, rgb in {
        "vermilion": (0.66, 0.27, 0.19), "washi": (0.86, 0.81, 0.69), "faded": (0.52, 0.49, 0.44),
        "lit-word": (0.92, 0.76, 0.43), "lung": (0.76, 0.52, 0.49), "liver": (0.56, 0.36, 0.29),
        "stomach": (0.74, 0.62, 0.43), "sea-0": (0.24, 0.37, 0.44), "sea-1": (0.30, 0.45, 0.51),
        "sea-2": (0.38, 0.54, 0.58), "sea-3": (0.50, 0.65, 0.66), "foam": (0.80, 0.85, 0.82),
        "sheet": (0.86, 0.85, 0.80), "cover": (0.30, 0.38, 0.46), "pond": (0.20, 0.29, 0.28),
        "oil": (0.76, 0.64, 0.41), "oil-skin": (0.38, 0.43, 0.37), "oil-faint": (0.50, 0.50, 0.41), "oil-rose": (0.67, 0.51, 0.46), "oil-violet": (0.53, 0.46, 0.54),
        "oil-blue": (0.41, 0.49, 0.54), "ripple": (0.62, 0.68, 0.64), "wet-stone": (0.44, 0.44, 0.40), "fur": (0.50, 0.46, 0.42), "wood-cut": (0.80, 0.66, 0.47),
        "dust": (0.56, 0.48, 0.37),
    }.items()})


def lies(x, y, z):
    """What is drawn upright lies on a leaf: its foot towards those who watch."""
    return Matrix.Translation((x, y, z)) @ Matrix.Rotation(-math.pi / 2, 4, "X")


def written(part, sign, at, size, of, y, only=None, to=None, heavy=1.0):
    """A Japanese sign, its foot on the left at `at`. `only`: which of its strokes."""
    for i, it in enumerate(STROKES[sign]):
        if only is None or i in only:
            ribbon(part, it["path"], it["thick"] * heavy, of, at, size, y, to)


def word(part, letters, x, foot, high, of, y, heavy=0.15, to=None):
    """Latin letters beside each other from `x`; where they end."""
    for sign in letters:
        wide = max(p[0] for it in signs.LETTERS[sign] for p in it) + 0.08
        letter(part, sign, x + wide * high / 2, foot, high, of, y, heavy, to)
        x += (wide + 0.16) * high
    return x


def round_(r, n=20, x=0.0, z=0.0, tall=1.0):
    return [(x + r * math.cos(2 * math.pi * i / n), z + r * tall * math.sin(2 * math.pi * i / n)) for i in range(n)]


def leaf_of(x, z, long, wide, degrees, n=4):
    """A leaf from its foot at (x, z), outwards, so many degrees from straight up, to the right."""
    a = math.radians(degrees)
    up, side = (math.sin(a), math.cos(a)), (math.cos(a), -math.sin(a))
    half = [(t, wide / 2 * math.sin(math.pi * t**0.8)) for t in (i / n for i in range(1, n))]
    own = [(0, 0), *[(t, w) for t, w in half], (1, 0), *[(t, -w) for t, w in reversed(half)]]
    return [(x + up[0] * t * long + side[0] * w, z + up[1] * t * long + side[1] * w) for t, w in own]


def screen(part, wide, high, low, of="washi"):
    """A screen of paper with a foot at each side: its face is at y = 0."""
    part.add(*block((wide, 0.024, high), (0, 0.012, low + high / 2)), of)
    for s in (-1, 1):
        part.add(*block((0.045, 0.05, low + high + 0.045), (s * (wide / 2 + 0.0225), 0.012, (low + high + 0.045) / 2)), "roast-deep")
        part.add(*block((wide, 0.045, 0.045), (0, 0.012, low + high / 2 + s * (high / 2 + 0.0225)), 0.006), "roast-deep")
        part.add(*block((0.085, 0.42, 0.075), (s * (wide / 2 + 0.0225), 0.012, 0.0375), 0.02), "roast-deep")
    part.add(*block((wide, 0.03, low - 0.13), (0, 0.012, low / 2 + 0.02)), "walnut")


# --- the open book, for a table ---
HALF, DEEP = 0.235, 0.33


def rise(x):
    """How high the leaves lie so far from the middle."""
    t = abs(x) / HALF
    return 0.012 + 0.026 * (1 - math.exp(-9 * t)) - 0.007 * t * t


LEVEL = 0.0375
STEPS = [0, 0.012, 0.030, 0.060, 0.120, 0.185, HALF]


def ruled(part, a, b, y, of="ink", wide=0.0036, over=0.0012):
    """A line of writing that nobody can read, on the leaf, which is not level: in words."""
    s = 1 if a > 0 else -1
    cuts = sorted({a, b, *(s * x for x in STEPS if min(a, b) < s * x < max(a, b))})
    places = [(x, y + d, rise(x) + over) for x in cuts for d in (-wide / 2, wide / 2)]
    part.add(places, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(len(cuts) - 1)], of)


def words(part, a, b, y, rng, of="ink"):
    while a < b - 0.012:
        end = min(b, a + rng.uniform(0.014, 0.042))
        ruled(part, a, end, y, of)
        a = end + 0.007


BODY = [(0, 1.0), (0.045, 0.99), (0.065, 0.95), (0.06, 0.905), (0.035, 0.875), (0.035, 0.85), (0.11, 0.825), (0.145, 0.78), (0.165, 0.66), (0.19, 0.52), (0.205, 0.47), (0.185, 0.455), (0.165, 0.50), (0.135, 0.64), (0.115, 0.73), (0.10, 0.60), (0.115, 0.52), (0.105, 0.30), (0.085, 0.06), (0.11, 0.015), (0.06, 0.01), (0.05, 0.08), (0.045, 0.30), (0.01, 0.50)]
TRUNK = [(0.05, 1.0), (0.07, 0.93), (0.20, 0.88), (0.25, 0.79), (0.235, 0.60), (0.20, 0.42), (0.22, 0.20), (0.24, 0.0)]


def softly(points, steps, closed=False):
    """As a hand draws it: no corners, whether it goes round or not."""
    many = [(x, z, 0) for x, z in ([points[-1], *points, points[0], points[1]] if closed else points)]
    line = [(q[0], q[1]) for q in curve(many, steps)]
    return line[steps:-steps - 1] if closed else line


def trunk(part, at, size, y, of="ink", thick=0.012, to=None):
    for s in (-1, 1):
        ribbon(part, softly([(s * x, z) for x, z in TRUNK], 3), thick, of, at, size, y, to)


def true_organs(at, size, y, to=None):
    """As they are: the two lungs, the heart, the liver, the stomach, each a part of its own, and their lines."""
    out = []
    lung = [(0.022, 0.74), (0.045, 0.85), (0.095, 0.875), (0.15, 0.78), (0.178, 0.62), (0.155, 0.545), (0.085, 0.585), (0.045, 0.64)]
    heart = [(-0.040, 0.685), (0.005, 0.735), (0.055, 0.685), (0.062, 0.60), (0.030, 0.555), (-0.020, 0.60)]
    liver = [(-0.175, 0.50), (-0.09, 0.545), (0.03, 0.525), (0.085, 0.495), (0.0, 0.455), (-0.09, 0.41), (-0.165, 0.405)]
    stomach = [(0.035, 0.51), (0.105, 0.505), (0.160, 0.455), (0.130, 0.375), (0.045, 0.345), (-0.025, 0.375), (0.035, 0.405), (0.080, 0.435)]
    lung, heart, liver, stomach = (softly(it, 3, True) for it in (lung, heart, liver, stomach))
    for i, (of, shapes) in enumerate((("lung", [lung, [(-x, z) for x, z in lung]]), ("lacquer-red", [heart]), ("liver", [liver]), ("stomach", [stomach]))):
        part = Part(f"organ-{i}")
        for shape in shapes:
            flat(part, shape, of, at, size, y - i * 0.0006, to)
        out.append(part)
    lines = Part("lines")
    for shape in (lung, [(-x, z) for x, z in lung], heart, liver, stomach):
        ribbon(lines, shape, 0.008, "ink", at, size, y - 0.003, to, closed=True)
    # The windpipe, and what lies under them.
    ribbon(lines, [(0, 0.98), (0, 0.84), (-0.03, 0.80)], 0.014, "ink", at, size, y - 0.003, to)
    ribbon(lines, [(0, 0.84), (0.03, 0.80)], 0.014, "ink", at, size, y - 0.003, to)
    ribbon(lines, softly([(-0.13, 0.29), (0.0, 0.315), (0.13, 0.30), (0.145, 0.255), (0.0, 0.25), (-0.13, 0.24), (-0.145, 0.195), (0.0, 0.19), (0.125, 0.18), (0.135, 0.135), (0.0, 0.13), (-0.10, 0.115), (-0.085, 0.075), (0.05, 0.07)], 2), 0.009, "ink", at, size, y - 0.003, to)
    return out, lines


def bookpage():
    start()
    rng = Random(5)
    still, right, left = Part("still"), Part("right"), Part("left")
    still.add(*block((2 * HALF + 0.024, DEEP + 0.022, 0.010), (0, 0, 0.005), 0.003), "roast-deep")
    n = len(STEPS)
    for s in (-1, 1):
        rows = [[(s * x, y, rise(x)) for x in STEPS] for y in (-DEEP / 2, DEEP / 2)]
        places = rows[0] + rows[1] + [(s * x, y, 0.009) for y in (-DEEP / 2, DEEP / 2) for x in (0, HALF)]
        faces = [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)]
        faces += [(2 * n, 2 * n + 1, *range(n - 1, -1, -1)), (2 * n + 3, 2 * n + 2, *range(n, 2 * n)), (2 * n + 1, 2 * n + 3, 2 * n - 1, n - 1)]
        still.add(places, faces if s > 0 else [f[::-1] for f in faces], "paper")
    # The one line of the right page, that they look at for a day, stands a little by itself.
    ONE = 0.026
    for i in range(12):
        y = 0.128 - i * 0.0225
        if abs(y - ONE) > 0.018:
            words(right, 0.036, 0.212 - (0.06 if i in (4, 11) else 0), y, rng)
    line, light = Part("line"), Part("line-lit")
    words(line, 0.036, 0.206, ONE, rng)
    ruled(light, 0.030, 0.212, ONE, "glow-ring", 0.021, 0.0006)
    # The left page is one of three: writing, what is in a body, or a body from outside.
    for i in range(13):
        words(left, -0.212, -0.036 - (0.07 if i in (6, 12) else 0), 0.132 - i * 0.0215, rng)
    to = lies(-0.124, -0.142, LEVEL)
    organs, lines = true_organs((0, 0), 0.285, 0, to)
    trunk(lines, (0, 0), 0.285, 0, to=to)
    # Ink lies over the colours: those are at the height of the leaf, the lines a little over that.
    figure = Part("figure")
    ribbon(figure, softly(BODY + [(-x, z) for x, z in BODY[:0:-1]], 2, True), 0.011, "ink", (0, 0), 0.285, -0.0012, to, closed=True)
    ribbon(figure, [(-0.028, 0.952), (-0.010, 0.956)], 0.008, "ink", (0, 0), 0.285, -0.0012, to)
    ribbon(figure, [(0.010, 0.956), (0.028, 0.952)], 0.008, "ink", (0, 0), 0.285, -0.0012, to)
    pairs = []
    spots = [((0.115, 0.95), 0.090), ((0.215, 0.70), -0.021), ((0.185, 0.24), -0.111)]
    for i, ((x, z), y) in enumerate(spots):
        both = Part(f"pair-{i}")
        a, b = (-0.124 + x * 0.285, -0.142 + z * 0.285), (0.048, y)
        for cx, cy in (a, b):
            flat(both, round_(0.0145, 16), "glow-ring", (0, 0), 1, -0.0004, lies(cx, cy, LEVEL if cx < 0 else rise(cx) + 0.001))
            letter(figure, "ABC"[i], 0, -0.0095, 0.019, "ink", -0.0016, 0.17, lies(cx, cy, LEVEL if cx < 0 else rise(cx) + 0.001))
        # From the letter to what it is the letter of.
        ribbon(figure, [(x - 0.05, z), ((0.06, 0.095, 0.10)[i], (0.945, 0.70, 0.25)[i])], 0.006, "ink", (0, 0), 0.285, -0.0012, to)
        pairs.append(both)
    kit.told("bookpage", done("bookpage", [still], [right, line, light, left, lines, *organs, figure, *pairs], far=0.03, least=0.72), "bookpage")


def dutchbook():
    """Shut, and upright: whoever has it in both hands shows its cover."""
    start()
    book = Part("book")
    w, d, h = 0.165, 0.032, 0.21
    for s in (-1, 1):
        book.add(*block((w, 0.004, h), (0, s * (d / 2 - 0.002), h / 2), 0.0012), "roast-deep")
    book.add(*tube([(-w / 2 + 0.004, 0, 0.0005), (-w / 2 + 0.004, 0, h - 0.0005)], d / 2, 10), "roast-deep")
    book.add(*block((w - 0.012, d - 0.009, h - 0.010), (0.001, 0, h / 2)), "paper")
    face = -d / 2 - 0.0008
    for grow in (0.0, 0.007):
        ribbon(book, [(-0.062 + grow, 0.016 + grow), (0.068 - grow, 0.016 + grow), (0.068 - grow, 0.194 - grow), (-0.062 + grow, 0.194 - grow)], 0.0022, "amber", (0, 0), 1, face, closed=True)
    long = word(Part("none"), "ANATOMIA", 0, 0, 0.0125, "amber", 0)
    word(book, "ANATOMIA", 0.003 - long / 2, 0.150, 0.0125, "amber", face, 0.15)
    ribbon(book, [(x * 0.62, z * 0.62) for x, z in BODY] + [(-x * 0.62, z * 0.62) for x, z in BODY[:0:-1]], 0.014, "amber", (0.003, 0.040), 0.155, face, closed=True)
    for z in (0.045, 0.105, 0.165):
        book.add(*lathe([(d / 2 + 0.0015, z - 0.003), (d / 2 + 0.0015, z + 0.003)], 10), "walnut", Matrix.Translation((-w / 2 + 0.004, 0, 0)))
    kit.told("dutchbook", done("dutchbook", [book], far=0.02, least=0.75, angle=30), "dutchbook")


def twocharts():
    """Two hanging pictures on one stand: how it was taught since old times, and how the book from Holland has it."""
    start()
    still, drawn = Part("still"), Part("drawn")
    for x in (-1.27, 0, 1.27):
        still.add(*block((0.05, 0.05, 1.98), (x, 0.04, 0.99)), "roast-deep")
        still.add(*block((0.08, 0.44, 0.06), (x, 0.03, 0.03), 0.015), "roast-deep")
    still.add(*block((2.66, 0.05, 0.05), (0, 0.04, 1.98), 0.012), "roast-deep")
    for x, back in ((-0.635, "enamel-green"), (0.635, "enamel-rust")):
        still.add(*block((1.06, 0.010, 1.66), (x, 0.010, 1.06)), back)
        still.add(*block((0.90, 0.006, 1.30), (x, 0.003, 1.04)), "washi")
        for z in (0.23, 1.89):
            still.add(*tube([(x - 0.57, 0.010, z), (x + 0.57, 0.010, z)], 0.020, 6), "walnut")
    size, foot = 1.12, 0.46
    old, new = (-0.635, foot), (0.635, foot)
    trunk(drawn, old, size, ON, thick=0.010)
    trunk(drawn, new, size, ON, thick=0.010)
    # Six leaves of the lungs with two small ears over them; of the liver three on the left and four on the right.
    ribbon(drawn, [(0, 0.98), (0, 0.86)], 0.022, "ink", old, size, ON)
    leaves = [Part("leaf-0"), Part("lobe-0")]
    flat(leaves[0], leaf_of(0, 0, 0.22, 0.105, 0), "glow-ring", (0, 0), size, ON - 0.002)
    flat(leaves[1], leaf_of(0, 0, 0.155, 0.066, 0), "glow-ring", (0, 0), size, ON - 0.002)
    shone = []
    for i, turn in enumerate((-142, -166, 170, 146, -112, 112)):
        shape = leaf_of(0, 0.85, 0.22, 0.105, turn)
        flat(drawn, shape, "lung", old, size, ON)
        ribbon(drawn, shape, 0.007, "ink", old, size, OVER, closed=True)
        shone.append((f"leaf-{i}", Matrix.Translation((old[0], 0, old[1] + 0.85 * size)) @ Matrix.Rotation(math.radians(turn), 4, "Y")))
    for s in (-1, 1):
        flat(drawn, leaf_of(0, 0.86, 0.075, 0.04, s * 62), "lung", old, size, ON)
        ribbon(drawn, leaf_of(0, 0.86, 0.075, 0.04, s * 62), 0.006, "ink", old, size, OVER, closed=True)
    for i in range(7):
        side = -1 if i < 3 else 1
        turn = side * (52 + 34 * (i if i < 3 else i - 3))
        shape = leaf_of(side * 0.012, 0.44, 0.155, 0.066, turn)
        flat(drawn, shape, "liver", old, size, ON)
        ribbon(drawn, shape, 0.007, "ink", old, size, OVER, closed=True)
        shone.append((f"lobe-{i}", Matrix.Translation((old[0] + side * 0.012 * size, 0, old[1] + 0.44 * size)) @ Matrix.Rotation(math.radians(turn), 4, "Y")))
    flat(drawn, leaf_of(0, 0.62, 0.10, 0.075, 180), "lacquer-red", old, size, ON - 0.0025)
    # Beside it as it is.
    organs, lines = true_organs(new, size, ON)
    frame = Part("frame")
    ribbon(frame, [(0.165, 0.37), (1.105, 0.37), (1.105, 1.71), (0.165, 1.71)], 0.030, "glow-ring", (0, 0), 1, -0.012, closed=True)
    crossed = Part("crossed")
    for a, b in (((-1.0, 0.50), (-0.27, 1.58)), ((-1.0, 1.58), (-0.27, 0.50))):
        ribbon(crossed, [a, b], 0.045, "vermilion", (0, 0), 1, -0.018)
    built = done("twocharts", [still], [drawn, lines, *organs, *leaves, frame, crossed], far=0.1, least=0.75)
    byname = {it.name: it for it in built}
    more = []
    for name, to in shone:
        if name in byname:
            byname[name].matrix_world = to
        else:
            more.append(again(name, byname[f"{name[:4]}-0"], to))
    kit.told("twocharts", built + more, "twocharts")


# --- the paper on which there are marks: where its words are, of which some nobody knows ---
WIDE, HIGH, LOW = 2.3, 1.3, 0.42
ROWS, MANY = 5, 24


def marksheet():
    start()
    rng = Random(11)
    still, text = Part("still"), Part("text")
    screen(still, WIDE, HIGH, LOW)
    spots = []
    for k in range(ROWS):
        z = LOW + HIGH - 0.20 - k * 0.235
        x, i = -WIDE / 2 + 0.12, 0
        while x < WIDE / 2 - 0.24:
            wide = min(rng.uniform(0.14, 0.27), WIDE / 2 - 0.11 - x)
            # A word that nobody can read: a line that goes up and down.
            many = max(3, round(wide / 0.034))
            ribbon(text, [(x + wide * t / many, z + (0.026 if t % 2 else -0.012) * rng.uniform(0.5, 1.2)) for t in range(many + 1)], 0.011, "ink", (0, 0), 1, ON)
            spots.append((x + wide / 2, z + 0.004, wide))
            x += wide + 0.062
            i += 1
    # The one in the middle is marked first, and is left to the last.
    first = min(range(len(spots)), key=lambda i: math.hypot(spots[i][0], (spots[i][1] - LOW - HIGH / 2) * 1.5))
    others = [i for i in range(len(spots)) if i != first]
    rng.shuffle(others)
    marked = [first, *others[: MANY - 1]]
    r = 0.074
    def ringed(part, y=OVER, size=1.0):
        ribbon(part, round_(r, 18), 0.016, "vermilion", (0, 0), size, y, closed=True)
    def crossed(part, y=OVER, size=1.0):
        ribbon(part, [(-r, 0), (r, 0)], 0.016, "vermilion", (0, 0), size, y)
        ribbon(part, [(0, -r), (0, r)], 0.016, "vermilion", (0, 0), size, y - 0.0008)
    ring, cross, mark, found = Part("first-ring"), Part("first-cross"), Part("mark-1"), Part("found")
    ringed(ring)
    crossed(cross)
    ringed(mark)
    crossed(mark)
    for i in marked[1:]:
        x, z, wide = spots[i]
        flat(found, [(x - wide / 2 - 0.018, z - 0.04), (x + wide / 2 + 0.018, z - 0.04), (x + wide / 2 + 0.018, z + 0.055), (x - wide / 2 - 0.018, z + 0.055)], "lit-word", (0, 0), 1, -0.003)
    # The sign that was made for the last of them, on a sheet of its own: the half that means a body, and a spring.
    slip, moon, spring = Part("slip"), Part("moon"), Part("spring")
    x, z, _ = spots[first]
    size = 0.62
    at = (x - size / 2, z - size / 2)
    flat(slip, [(x - 0.40, z - 0.37), (x + 0.40, z - 0.37), (x + 0.40, z + 0.37), (x - 0.40, z + 0.37)], "enamel-white", (0, 0), 1, -0.014)
    ribbon(slip, [(x - 0.40, z - 0.37), (x + 0.40, z - 0.37), (x + 0.40, z + 0.37), (x - 0.40, z + 0.37)], 0.012, "glow-ring", (0, 0), 1, -0.016, closed=True)
    half = [i for i, it in enumerate(STROKES["腺"]) if max(p[0] for p in it["path"]) < 0.42]
    written(moon, "腺", at, size, "ink", -0.018, half)
    written(spring, "腺", at, size, "ink", -0.018, [i for i in range(len(STROKES["腺"])) if i not in half])
    built = done("marksheet", [still], [text, ring, cross, mark, found, slip, moon, spring], far=0.1, least=0.78)
    byname = {it.name: it for it in built}
    for name in ("first-ring", "first-cross"):
        byname[name].matrix_world = Matrix.Translation((x, 0, z))
    places = [Matrix.Translation((spots[i][0], 0, spots[i][1])) for i in marked[1:]]
    byname["mark-1"].matrix_world = places[0]
    more = [again(f"mark-{i + 2}", byname["mark-1"], to) for i, to in enumerate(places[1:])]
    print("[marksheet] the first is at", (round(x, 3), round(z, 3)), "of", len(spots), "words")
    kit.told("marksheet", built + more, "marksheet")


def seaboat():
    """The sea in boards one behind the other, as on a stage of old, and a boat among them with neither rudder nor oar."""
    start()
    layers = []
    for k, (of, y, top, high, steps) in enumerate((("sea-3", 0.30, 0.72, 0.070, 5), ("sea-2", 0.12, 0.56, 0.085, 4), ("sea-1", -0.10, 0.42, 0.095, 4), ("sea-0", -0.28, 0.26, 0.085, 3))):
        wave = Part(f"wave-{k}")
        wide, n = 2.5, steps * 8
        line = [(-wide / 2 + wide * i / n, top + high * (abs(math.sin(math.pi * steps * i / n + k * 0.9)) ** 0.7 * 2 - 1) * -1) for i in range(n + 1)]
        loops = [[(x, y + d, z) for x, z in [(-wide / 2, 0.03), *line, (wide / 2, 0.03)]] for d in (0.0, 0.03)]
        m = len(loops[0])
        wave.add(loops[0] + loops[1], [tuple(reversed(range(m))), tuple(range(m, 2 * m)), *[(i, (i + 1) % m, m + (i + 1) % m, m + i) for i in range(m)]], of)
        ribbon(wave, [(x, z - 0.016) for x, z in line], 0.024, "foam", (0, 0), 1, y - 0.003)
        layers.append(wave)
    still = Part("still")
    still.add(*block((2.62, 0.86, 0.05), (0, 0, 0.025), 0.01), "roast-deep")
    # A sky behind, with a few clouds: nothing else to go by.
    still.add(*block((2.62, 0.03, 1.62), (0, 0.41, 0.86)), "scales")
    for x, z, long in ((-0.72, 1.44, 0.52), (-0.50, 1.36, 0.60), (0.62, 1.26, 0.66), (0.86, 1.18, 0.40), (0.10, 1.52, 0.34)):
        ribbon(still, [(x - long / 2, z), (x + long / 2, z)], 0.052, "smoke", (0, 0), 1, 0.392)
    boat = Part("boat")
    rows = []
    for t in (-1, -0.8, -0.45, 0, 0.45, 0.8, 1):
        w, low, high = 0.105 * (1 - abs(t) ** 2.4) + 0.004, 0.045 * t * t, 0.15 + 0.075 * t * t
        rows.append([(t * 0.42, -w, high), (t * 0.42, -w * 0.55, low), (t * 0.42, w * 0.55, low), (t * 0.42, w, high), (t * 0.40, w * 0.80, high - 0.004), (t * 0.40, w * 0.4, low + 0.05), (t * 0.40, -w * 0.4, low + 0.05), (t * 0.40, -w * 0.80, high - 0.004)])
    boat.add(*kit.rings(rows), "pine", Matrix.Translation((0, 0, 0)))
    for i, of in enumerate(("walnut", "enamel-navy", "olive", "enamel-rust")):
        x = -0.21 + i * 0.14
        boat.add(*lathe([(0.044, 0.06), (0.040, 0.14), (0.022, 0.225)], 9), of, Matrix.Translation((x, 0, 0)))
        boat.add(*ball(0.034, (x, 0, 0.255), n=9, m=6), "bone")
    built = done("seaboat", [still, *layers, boat], far=0.12, least=0.66)
    built[-1].matrix_world = Matrix.Translation((0.05, 0.02, 0.44))
    kit.told("seaboat", built, "seaboat")


# Where each leaf lies before it is swept to the others, and how it is turned: src/props/modelled/kaitai.ts has the places too.
BITS = [(-0.40, -0.20, 20), (-0.16, -0.23, 200), (0.04, -0.10, 300), (0.20, -0.22, 60), (0.36, -0.06, 160), (0.46, -0.21, 250)]


def heapclue():
    """Three things on a low bench that have one thing in common: a tree where a branch was cut off, what was swept together, and a nose."""
    start()
    rng = Random(3)
    still, lits = Part("still"), [Part(f"lit-{i}") for i in range(3)]
    branch, lip, mound, bit, broom = Part("branch"), Part("lip"), Part("mound"), Part("bit-0"), Part("broom")
    still.add(*block((2.3, 0.56, 0.06), (0, 0, 0.45), 0.012), "walnut")
    for s in (-1, 1):
        still.add(*block((0.06, 0.48, 0.42), (s * 0.98, 0, 0.21)), "walnut")
    top = 0.48
    # The tree, and the scar with its lip on it.
    x = -0.76
    still.add(*lathe([(0.17, top), (0.135, top + 0.10), (0.125, top + 0.45), (0.135, top + 0.86)], 11), "roast", Matrix.Translation((x, 0.06, 0)))
    for i in range(3):
        a = math.radians(-140 + i * 50 + (8 if i % 2 else 0))
        still.add(*tube([(x + 0.133 * math.cos(a), 0.06 + 0.133 * math.sin(a), top + 0.06), (x + 0.128 * math.cos(a + 0.08), 0.06 + 0.128 * math.sin(a + 0.08), top + 0.42), (x + 0.133 * math.cos(a), 0.06 + 0.133 * math.sin(a), top + 0.84)], 0.013, 3), "roast-deep")
    front = Matrix.Translation((x, -0.055, top + 0.47)) @ Matrix.Rotation(math.pi / 2, 4, "X")
    # (The bark grows over the edge of the cut, and stands out.)
    lip.add(*lathe([(0.108, 0), (0.108, 0.030), (0.086, 0.062), (0.060, 0.058)], 12, False), "roast", front)
    still.add(*lathe([(0.002, 0.043), (0.055, 0.043), (0.058, 0)], 11, False), "wood-cut", front)
    limb = [(x, -0.045, top + 0.47), (x - 0.06, -0.15, top + 0.55), (x - 0.18, -0.215, top + 0.68), (x - 0.30, -0.235, top + 0.88)]
    branch.add(*tube(curve(limb, 2), [0.092 - 0.0105 * i for i in range(7)], 6), "roast")
    for (a, b, c), of in (((-0.95, -0.21, 1.17), "leaf"), ((-1.02, -0.225, 1.27), "olive"), ((-0.88, -0.20, 1.09), "leaf")):
        for turn in (-10,):
            flat(branch, leaf_of(0, 0, 0.13, 0.06, turn, 3), of, (0, 0), 1, 0, Matrix.Translation((a, b - 0.03, c)))
    lits[0].add(*lathe([(0.112, 0.012), (0.111, 0.034), (0.087, 0.067), (0.059, 0.062)], 12, False, False), "glow-ring", front)
    # What was swept together, and the broom.
    heap = [(0.30, top), (0.24, top + 0.06), (0.15, top + 0.16), (0.06, top + 0.235), (0.012, top + 0.25)]
    places, faces = lathe(heap, 10)
    mound.add([(x * rng.uniform(0.93, 1.06), y * 0.72 * rng.uniform(0.93, 1.06), z) for x, y, z in places], faces, "dust")
    for i in range(8):
        a, k = rng.uniform(math.pi, 2 * math.pi), rng.uniform(0.15, 0.95)
        r = 0.29 * k
        z = top + 0.25 * (1 - k) + 0.018
        to = Matrix.Translation((r * math.cos(a), 0.72 * r * math.sin(a) - 0.015, z)) @ Matrix.Rotation(rng.uniform(0, 6), 4, "Z") @ Matrix.Rotation(rng.uniform(0.2, 0.9), 4, "X")
        flat(mound, leaf_of(0, -0.03, 0.065, 0.034, 0, 3), ("leaf", "roast", "amber")[i % 3], (0, 0), 1, 0, to)
    lits[1].add([(x * 1.02, y * 0.735, z + 0.006) for x, y, z in places], [f for f in faces if len(f) == 4], "glow-ring")
    flat(bit, leaf_of(0, -0.045, 0.10, 0.052, 0, 3), "amber", (0, 0), 1, 0, lies(0, 0, 0.004))
    broom.add(*tube([(0.16, 0.20, top + 0.02), (0.30, 0.24, top + 1.02)], 0.013, 5), "bamboo")
    for i in range(5):
        s = (i - 2) / 2
        broom.add(*tube([(0.190, 0.207, top + 0.24), (0.158 + s * 0.12, 0.195 - 0.02 * abs(s), top + 0.012)], 0.010, 3), "strap")
    # A head of wood, turned a little to the side: its nose is seen to stand out.
    to = Matrix.Translation((0.78, 0.04, top)) @ Matrix.Rotation(math.radians(-38), 4, "Z")
    still.add(*lathe([(0.15, 0), (0.12, 0.05), (0.085, 0.10), (0.085, 0.20)], 11), "pine", to)
    still.add(*ball(0.21, (0, 0, 0.42), (0.86, 0.98, 1.22), n=12, m=7), "pine", to)
    nose = lambda grow: [(0, -0.196 - grow, 0.50), (-0.022 - grow, -0.200, 0.485), (0.022 + grow, -0.200, 0.485), (-0.046 - grow, -0.198, 0.375), (0.046 + grow, -0.198, 0.375), (0, -0.292 - grow, 0.385), (0, -0.205, 0.355 - grow)]
    parts = [(0, 1, 5), (0, 5, 2), (1, 3, 5), (2, 5, 4), (3, 6, 5), (5, 6, 4)]
    still.add(nose(0), parts, "pine", to)
    lits[2].add(nose(0.007), parts, "glow-ring", to)
    def skin(x, z):
        return (x, -0.208 * math.sqrt(1 - (x / 0.181) ** 2 - ((z - 0.42) / 0.256) ** 2), z)
    for s in (-1, 1):
        still.add(*tube([skin(s * x, z) for x, z in ((0.050, 0.468), (0.082, 0.460), (0.112, 0.466))], 0.006, 4), "ink", to)
        still.add(*tube([skin(s * x, z) for x, z in ((0.036, 0.515), (0.080, 0.530), (0.120, 0.515))], 0.009, 5), "ink", to)
        still.add(*ball(0.045, (s * 0.182, 0.01, 0.43), (0.4, 0.8, 1.3), n=7, m=4), "pine", to)
    still.add(*tube([(-0.05, -0.196, 0.305), (0, -0.203, 0.298), (0.05, -0.196, 0.305)], 0.007, 4), "lacquer-red", to)
    built = done("heapclue", [still, branch, lip, mound, broom, *lits], [bit], far=0.1, least=0.66)
    # The leaves as they lay before that.
    spots = [Matrix.Translation((px, py, top)) @ Matrix.Rotation(math.radians(turn), 4, "Z") for px, py, turn in BITS]
    built[-1].matrix_world = spots[0]
    kit.told("heapclue", built + [again(f"bit-{i + 1}", built[-1], to) for i, to in enumerate(spots[1:])], "heapclue")


def gnawmouse():
    """A mouse at the edge of a wooden bowl."""
    start()
    still, mouse, head = Part("still"), Part("mouse"), Part("head")
    bowl = [(0.040, 0), (0.044, 0.012), (0.082, 0.030), (0.108, 0.070), (0.114, 0.098), (0.108, 0.098), (0.100, 0.070), (0.070, 0.036), (0.020, 0.030)]
    still.add(*lathe(bowl, 24), "lacquer-red", Matrix.Translation((-0.085, 0, 0)))
    # Where it has been already.
    for i in range(4):
        a = math.radians(-88 + i * 17)
        still.add(*ball(0.010, (-0.085 + 0.112 * math.cos(a), 0.112 * math.sin(a), 0.094), (1, 1, 0.7), n=6, m=4), "wood-cut")
    rng = Random(2)
    for _ in range(9):
        still.add(*block((0.007, 0.005, 0.004), (0.045 + rng.uniform(-0.02, 0.05), rng.uniform(-0.07, -0.03), 0.002)), "wood-cut")
    mouse.add(*ball(0.052, (0.118, 0, 0.056), (1.25, 0.86, 1.02), n=14, m=8), "fur")
    for y in (-0.030, 0.030):
        mouse.add(*ball(0.014, (0.082, y, 0.010), (1.7, 0.8, 0.7), n=7, m=4), "blush")
        mouse.add(*tube([(0.075, y * 0.7, 0.072), (0.046, y * 0.75, 0.080), (0.030, y * 0.6, 0.092)], [0.010, 0.007, 0.006], 6), "fur")
    mouse.add(*tube(kit.curve([(0.178, 0, 0.034), (0.215, 0.020, 0.012), (0.245, -0.020, 0.008), (0.285, 0.010, 0.030)], 4), [0.007 - i * 0.0004 for i in range(13)], 6), "blush")
    head.add(*lathe([(0.004, 0), (0.014, 0.010), (0.026, 0.032), (0.031, 0.055), (0.022, 0.078)], 12), "fur", Matrix.Translation((0.034, 0, 0.106)) @ Matrix.Rotation(math.radians(84), 4, "Y"))
    head.add(*ball(0.006, (0.032, 0, 0.106), n=7, m=5), "blush")
    for s in (-1, 1):
        head.add(*lathe([(0.021, 0), (0.021, 0.005)], 12), "blush", Matrix.Translation((0.092, s * 0.024, 0.142)) @ Matrix.Rotation(math.radians(90), 4, "X") @ Matrix.Rotation(math.radians(90 + s * 34), 4, "Y"))
        head.add(*ball(0.0052, (0.062, s * 0.0235, 0.117), n=7, m=5), "ink")
        for k in (-1, 1):
            head.add(*tube([(0.040, s * 0.010, 0.106), (0.050, s * 0.044, 0.108 + k * 0.010)], 0.0008, 3), "ink")
        head.add(*block((0.003, 0.004, 0.010), (0.031, s * 0.0024, 0.098)), "teeth")
    kit.told("gnawmouse", done("gnawmouse", [still, mouse, head], far=0.05, least=0.66), "gnawmouse")


def wordstrips():
    """Four words of the book, and what each became."""
    start()
    still = Part("still")
    wide, high, low = 2.3, 1.42, 0.36
    screen(still, wide, high, low)
    rows, became = [], []
    label = lambda long: [(0, 0), (long, 0), (long, 0.255), (0, 0.255)]
    for i, (says, signs_) in enumerate((("BEENDEREN", "骨"), ("KRAAKBEEN", "軟骨"), ("ZENUW", "神経"), ("KLIER", "キリイル"))):
        z = low + high - 0.30 - i * 0.335
        row, now = Part(f"word-{i}"), Part(f"became-{i}")
        flat(row, label(1.10), "enamel-white", (-1.08, z - 0.0425), 1, -0.008)
        long = word(Part("none"), says, 0, 0, 0.115, "ink", 0)
        word(row, says, -0.53 - long / 2, z + 0.030, 0.115, "ink", -0.011, 0.16)
        ribbon(row, [(0.10, z + 0.085), (0.24, z + 0.085)], 0.016, "faded", (0, 0), 1, ON)
        ribbon(row, [(0.195, z + 0.125), (0.245, z + 0.085), (0.195, z + 0.045)], 0.016, "faded", (0, 0), 1, ON)
        flat(now, label(0.78), "lit-word" if i < 3 else "enamel-shade", (0.30, z - 0.0425), 1, -0.008)
        size = 0.225 if i < 3 else 0.165
        x = 0.69 - len(signs_) * size / 2
        for sign in signs_:
            written(now, sign, (x, z + 0.085 - size / 2), size, "ink", -0.011, heavy=1.1)
            x += size
        rows.append(row)
        became.append(now)
    kit.told("wordstrips", done("wordstrips", [still], [*rows, *became], far=0.1, least=0.8), "wordstrips")


def draftpile():
    """What was written, and written again: one bundle on the other."""
    start()
    rng = Random(8)
    sheaf = Part("sheaf-0")
    sheaf.add(*block((0.27, 0.19, 0.0165), (0, 0, 0.0085), 0.002), "washi")
    # Lines from above to below on it, and some of them struck out.
    for i in range(9):
        x = 0.112 - i * 0.028
        low = -0.075 + (0.05 if i in (3, 8) else 0)
        ribbon(sheaf, [(x, low), (x, 0.078)], 0.0085, "ink", (0, 0), 1, 0, lies(0, 0, 0.0178))
        if i in (2, 5, 6):
            ribbon(sheaf, [(x - 0.004, low + 0.02), (x + 0.004, 0.05)], 0.005, "vermilion", (0, 0), 1, 0, lies(0, 0, 0.0184))
    built = done("draftpile", [], [sheaf], far=0.02, least=0.8)
    places = [Matrix.Translation((rng.uniform(-0.010, 0.010), rng.uniform(-0.007, 0.007), 0.0175 * i)) @ Matrix.Rotation(math.radians(rng.uniform(-6, 6)), 4, "Z") for i in range(11)]
    built[0].matrix_world = places[0]
    kit.told("draftpile", built + [again(f"sheaf-{i}", built[0], places[i]) for i in range(1, 11)], "draftpile")


def kaitaibooks():
    """The five books that came of it: four lie on each other, and one leans on them so that its name is read."""
    start()
    book = Part("book-0")
    w, d, h = 0.185, 0.265, 0.020
    book.add(*block((w, d, h), (0, 0, h / 2), 0.002), "cover")
    book.add(*block((w + 0.0006, d - 0.006, h - 0.007), (-0.0012, 0, h / 2)), "washi")
    for i in range(4):
        book.add(*tube([(w / 2 - 0.013, -0.105 + i * 0.07, h + 0.0006), (w / 2 + 0.0004, -0.105 + i * 0.07, h + 0.0006)], 0.0010, 3), "washi")
    ribbon(book, [(w / 2 - 0.013, -d / 2 + 0.002), (w / 2 - 0.013, d / 2 - 0.002)], 0.0020, "washi", (0, 0), 1, 0, lies(0, 0, h + 0.0008))
    # The slip with its name: from above to below.
    to = lies(-0.050, 0, h + 0.0008)
    flat(book, [(-0.025, -0.095), (0.025, -0.095), (0.025, 0.112), (-0.025, 0.112)], "washi", (0, 0), 1, 0, to)
    for i, sign in enumerate("解體新書"):
        written(book, sign, (-0.022, 0.060 - i * 0.048), 0.044, "ink", -0.0010, to=to, heavy=0.95)
    built = done("kaitaibooks", [], [book], far=0.02, least=0.8)
    places = [Matrix.Translation((0.02 + 0.006 * (i % 2), 0.055, i * 0.0205)) @ Matrix.Rotation(math.radians((-4, 3, -2, 5)[i]), 4, "Z") for i in range(4)]
    places.append(Matrix.Translation((-0.005, -0.148, 0.0025)) @ Matrix.Rotation(math.radians(52), 4, "X") @ Matrix.Translation((0, d / 2, 0)))
    built[0].matrix_world = places[0]
    kit.told("kaitaibooks", built + [again(f"book-{i}", built[0], places[i]) for i in range(1, 5)], "kaitaibooks")


def shore(a, k=0.0):
    """How far out the edge of the pond is there: it is no circle. `k`: what is on it goes its own way."""
    return 1 + 0.050 * math.sin(2 * a + 0.7 + k) + 0.034 * math.sin(3 * a + 2.1 - k) + 0.016 * math.sin(5 * a + 1.3 * k)


def oilpond():
    """A pond a tenth as large as one is, and a drop of oil over it: the oil shines in the colours of so thin a skin."""
    start()
    rng = Random(4)
    still, water, drop, film = Part("still"), Part("water"), Part("drop"), Part("film-0")
    r, n = 0.93, 40
    round_about = [2 * math.pi * i / n for i in range(n)]
    edge = lambda far, k=0.0: [(far * shore(a, k) * math.cos(a), far * shore(a, k) * math.sin(a)) for a in round_about]
    water.add([(x, y, 0.070) for x, y in edge(r + 0.03)] + [(0, 0, 0.070)], [(i, (i + 1) % n, n) for i in range(n)], "pond")
    # (Stones as they lie: large and small, each against the one before it.)
    a = 0.0
    sizes = [rng.choice((0.062, 0.078, 0.098, 0.125)) * rng.uniform(0.92, 1.1) for _ in range(27)]
    whole = sum(sizes) * 2
    for i, big in enumerate(sizes):
        a += 2 * math.pi * big / whole
        out = (r + 0.05 + rng.uniform(-0.012, 0.02)) * shore(a)
        turn, long = a + math.pi / 2 + rng.uniform(-0.4, 0.4), rng.uniform(1.0, 1.28)
        places, faces = ball(big, n=7, m=5)
        keep = [f for f in faces if max(places[k][2] for k in f) > 0]
        used = sorted({k for f in keep for k in f})
        lumps = []
        for k in used:
            x, y, z = (c * rng.uniform(0.90, 1.08) for c in places[k])
            x, y = x * long, y * 0.92
            lumps.append((out * math.cos(a) + x * math.cos(turn) - y * math.sin(turn), out * math.sin(a) + x * math.sin(turn) + y * math.cos(turn), max(0.0, 0.030 + z * 0.62)))
        still.add(lumps, [tuple(used.index(k) for k in f) for f in keep], ("rock", "stone", "wet-stone", "rock", "stone")[i % 5])
        a += 2 * math.pi * big / whole
    bands = [(0.915, 0.0, "oil-blue"), (0.888, 0.1, "oil-violet"), (0.856, 0.2, "oil-rose"), (0.822, 0.3, "oil"), (0.772, 0.5, "oil-skin"), (0.540, 1.4, "oil-faint"), (0.500, 1.5, "oil-skin"), (0.270, 2.6, "oil-faint"), (0.235, 2.7, "oil-skin")]
    for (far, k, of), inner in zip(bands, [*bands[1:], None], strict=True):
        outer = [(x, y, 0) for x, y in edge(far, k)]
        if inner:
            film.add(outer + [(x, y, 0) for x, y in edge(inner[0], inner[1])], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], of)
        else:
            film.add(outer + [(0, 0, 0)], [(i, (i + 1) % n, n) for i in range(n)], of)
    rings = Part("ring-0")
    ribbon(rings, edge(0.90), 0.012, "ripple", (0, 0), 1, 0, lies(0, 0, 0.003), closed=True)
    drop.add(*lathe([(0.004, -0.030), (0.024, -0.012), (0.028, 0.004), (0.018, 0.026), (0.003, 0.055)], 12), "oil")
    built = done("oilpond", [still], [water, film, rings, drop], far=0.08, least=0.72)
    byname = {it.name: it for it in built}
    byname["film-0"].matrix_world = Matrix.Translation((0, 0, 0.078))
    byname["ring-0"].matrix_world = Matrix.Translation((0, 0, 0.080))
    byname["drop"].matrix_world = Matrix.Translation((0, 0, 0.80))
    more = [again(f"ring-{i}", byname["ring-0"], Matrix.Translation((0, 0, 0.080 + i * 0.001))) for i in range(1, 4)]
    kit.told("oilpond", built + more, "oilpond")


def clothscreen():
    """White cloth between poles: behind it one sees nothing."""
    start()
    still, cloth = Part("still"), Part("cloth")
    wide, high = 4.2, 2.05
    # The poles stand behind all the folds of the cloth, so that none of them shows through it.
    back = 0.048
    for i in range(4):
        x = -wide / 2 + wide * i / 3
        still.add(*tube([(x, back, 0), (x, back, high + 0.16)], 0.028, 7), "bamboo")
    still.add(*tube([(-wide / 2 - 0.12, back, high + 0.02), (wide / 2 + 0.12, back, high + 0.02)], 0.022, 7), "bamboo")
    n, m = 48, 4
    fold = lambda i, k: -0.034 + 0.032 * math.sin(i * 0.95) * (0.35 + 0.65 * (1 - k / m)) + 0.011 * math.sin(i * 0.37 + 1)
    places = [(-wide / 2 + wide * i / n, fold(i, k), 0.10 + (high - 0.10) * k / m) for k in range(m + 1) for i in range(n + 1)]
    faces = [(k * (n + 1) + i, k * (n + 1) + i + 1, (k + 1) * (n + 1) + i + 1, (k + 1) * (n + 1) + i) for k in range(m) for i in range(n)]
    cloth.add(places, faces, "sheet")
    cloth.add([(x, y + 0.004, z) for x, y, z in places], [f[::-1] for f in faces], "sheet")
    for i in range(13):
        x = -wide / 2 + wide * i / 12
        still.add(*tube([(x, fold(i * n / 12, m) + 0.012, high - 0.03), (x, back - 0.012, high + 0.048), (x, back + 0.022, high + 0.015)], 0.008, 4), "strap")
    kit.told("clothscreen", done("clothscreen", [still, cloth], far=0.1, least=0.7, angle=70), "clothscreen")


def abcsheet():
    """A sheet for a table, on which the first letters come to be written, one after the other, for whoever sits behind it."""
    start()
    turned = Matrix.Rotation(math.pi, 4, "Z")
    sheet = Part("still")
    sheet.add(*block((0.42, 0.28, 0.003), (0, 0, 0.0015)), "washi")
    signs_ = []
    for i, sign in enumerate("ABCDEFGH"):
        own = Part(f"abc-{i}")
        letter(own, sign, -0.135 + (i % 4) * 0.09, 0.028 if i < 4 else -0.092, 0.066, "ink", 0, 0.17, turned @ lies(0, 0, 0.0042))
        signs_.append(own)
    kit.told("abcsheet", done("abcsheet", [sheet], signs_, far=0.02, least=0.85), "abcsheet")


def hiddenline():
    """The line on the eyebrow as it reads in Japanese; all but two signs of it are covered, till that goes."""
    start()
    still, text = Part("still"), Part("text")
    screen(still, 2.3, 1.42, 0.36)
    hides, lit = [], []
    size = 0.292
    for row, (seen, hidden) in enumerate((("", "まゆ毛とは、"), ("目", "の上に生えた"), ("毛", "である。"))):
        x, z = -1.03, 1.375 - row * 0.44
        for i, sign in enumerate(seen + hidden):
            written(text, sign, (x + i * size, z), size, "ink", -0.009, heavy=1.12)
        a, b = x + len(seen) * size + (0.012 if seen else -0.012), x + len(seen + hidden) * size + 0.004
        patch = [(a, z - 0.034), (b, z - 0.034), (b, z + size + 0.022), (a, z + size + 0.022)]
        for into, name, of, y in ((hides, "hide", "cover", -0.020), (lit, "lit", "lit-word", ON)):
            own = Part(f"{name}-{row}")
            flat(own, patch, of, (0, 0), 1, y)
            into.append(own)
    kit.told("hiddenline", done("hiddenline", [still], [text, *hides, *lit], far=0.1, least=0.8), "hiddenline")
