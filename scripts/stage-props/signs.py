"""The writing of old Egypt, as large as those who watch can read it, for the tale of the letters that nobody could read: two
rings with a name in each, side by side on a board (`namerings`); the ring of a king of far older days (`kingring`); an
obelisk that has the two names on it (`obelisk`); the wall of a temple with the older king's name all over (`templewall`);
and a name of today in a ring of its own, on a card (`nametag`). The signs are in signs.json, drawn after the figures of
E. A. Wallis Budge, The Rosetta Stone (British Museum, 1913), pages 4 to 6. src/props/modelled/signs.ts says when what is seen."""
import json
import math
import os

import bpy
from mathutils import Matrix, Vector

import kit
from kit import Part, ball, block, boxy, lathe, tube
from maternity import again
from pendulums import done

with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "signs.json")) as file:
    KNOWN = json.load(file)
SIGNS, WRITING = KNOWN["signs"], KNOWN["writing"]
kit.STUFFS.update({
    # What lies behind a sign that has been read, and its letter: one colour for each sound that is found first.
    "found-p": ((0.90, 0.74, 0.44), 0.0), "found-o": ((0.62, 0.77, 0.76), 0.0), "found-l": ((0.88, 0.64, 0.57), 0.0),
    "found-t": ((0.76, 0.70, 0.84), 0.0), "said-t": ((0.40, 0.30, 0.52), 0.0),
    "said-p": ((0.62, 0.42, 0.16), 0.0), "said-o": ((0.20, 0.42, 0.45), 0.0), "said-l": ((0.60, 0.25, 0.24), 0.0),
    # A light that is seen to be yellow by day, too.
    "glow-ring": ((0.95, 0.70, 0.26), 0.0),
    "found": ((0.82, 0.80, 0.62), 0.0),
    "granite-rose": ((0.66, 0.53, 0.48), 0.0), "granite-deep": ((0.36, 0.26, 0.25), 0.0),
    "rock": ((0.66, 0.55, 0.42), 0.0), "rock-deep": ((0.37, 0.28, 0.21), 0.0), "rock-pale": ((0.75, 0.65, 0.51), 0.0),
})
# Lines of a letter, in a square of 1 by 1.
LETTERS = {
    "P": [[(0.1, 0), (0.1, 0.94), (0.5, 0.94), (0.68, 0.84), (0.68, 0.58), (0.5, 0.47), (0.1, 0.47)]],
    "T": [[(0, 0.94), (0.74, 0.94)], [(0.37, 0.9), (0.37, 0)]],
    "O": [[(0.4, 0.94), (0.14, 0.82), (0.06, 0.5), (0.14, 0.18), (0.4, 0.06), (0.66, 0.18), (0.74, 0.5), (0.66, 0.82), (0.4, 0.94), (0.2, 0.87)]],
    "L": [[(0.1, 1), (0.1, 0.06), (0.62, 0.06)]],
    "M": [[(0.08, 0), (0.08, 0.9), (0.42, 0.34), (0.76, 0.9), (0.76, 0)]],
    "I": [[(0.12, 0), (0.12, 1)]],
    "S": [[(0.64, 0.82), (0.36, 0.94), (0.1, 0.8), (0.14, 0.6), (0.56, 0.42), (0.64, 0.2), (0.36, 0.06), (0.06, 0.18)]],
    "C": [[(0.66, 0.8), (0.4, 0.94), (0.14, 0.82), (0.06, 0.5), (0.14, 0.18), (0.4, 0.06), (0.66, 0.2)]],
    "K": [[(0.1, 0), (0.1, 1)], [(0.64, 0.97), (0.14, 0.44)], [(0.26, 0.56), (0.68, 0.03)]],
    "E": [[(0.6, 0.94), (0.1, 0.94), (0.1, 0.06), (0.62, 0.06)], [(0.14, 0.5), (0.52, 0.5)]],
    "A": [[(0.03, 0), (0.38, 0.94), (0.73, 0)], [(0.17, 0.32), (0.59, 0.32)]],
    "R": [[(0.1, 0), (0.1, 0.94), (0.48, 0.94), (0.64, 0.84), (0.64, 0.6), (0.48, 0.5), (0.1, 0.5)], [(0.4, 0.48), (0.68, 0)]],
    "1": [[(0.06, 0.76), (0.28, 0.94), (0.28, 0)]],
    "2": [[(0.08, 0.76), (0.32, 0.94), (0.58, 0.78), (0.56, 0.56), (0.08, 0.06), (0.62, 0.06)]],
    "3": [[(0.08, 0.86), (0.36, 0.94), (0.58, 0.76), (0.28, 0.52), (0.60, 0.26), (0.36, 0.06), (0.06, 0.16)]],
    "4": [[(0.46, 0), (0.46, 0.94), (0.06, 0.28), (0.66, 0.28)]],
    "5": [[(0.56, 0.94), (0.14, 0.94), (0.12, 0.54), (0.40, 0.58), (0.60, 0.32), (0.38, 0.06), (0.06, 0.14)]],
    "6": [[(0.52, 0.94), (0.14, 0.46), (0.12, 0.20), (0.34, 0.06), (0.58, 0.24), (0.36, 0.48), (0.16, 0.34)]],
    "7": [[(0.06, 0.94), (0.62, 0.94), (0.24, 0)]],
    "8": [[(0.34, 0.52), (0.12, 0.74), (0.34, 0.94), (0.56, 0.74), (0.34, 0.52), (0.08, 0.26), (0.34, 0.06), (0.60, 0.26), (0.34, 0.52)]],
    "9": [[(0.54, 0.62), (0.32, 0.48), (0.10, 0.70), (0.32, 0.94), (0.54, 0.78), (0.50, 0.40), (0.18, 0)]],
}


# --- all of it lies flat, looks at those who watch (-y), and goes from the left to the right ---


def flat(part, places, of, at, size, y, to=None):
    """A piece with an edge of straight lines; `places` within a sign, whose foot on the left is at `at`."""
    area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(places, places[1:] + places[:1]))
    own = [(at[0] + x * size, y, at[1] + z * size) for x, z in (places if area > 0 else places[::-1])]
    part.add(own, [tuple(range(len(own)))], of, to)


def ribbon(part, path, thick, of, at, size, y, to=None, closed=False):
    path = [Vector(p) for p in path]
    n = len(path)
    sides = []
    for i, p in enumerate(path):
        before = path[(i - 1) % n] if closed or i else None
        after = path[(i + 1) % n] if closed or i < n - 1 else None
        ways = [(b - a).normalized() for a, b in ((before, p), (p, after)) if a is not None and b is not None]
        way = sum(ways, Vector((0, 0)))
        way = way.normalized() if way.length > 0.2 else ways[0]
        # (At a corner it is as wide as elsewhere, but does not reach out far.)
        out = thick / 2 / max(0.62, way.dot(ways[0]))
        sides.append((p - Vector((-way.y, way.x)) * out, p + Vector((-way.y, way.x)) * out))
    places = [(at[0] + q.x * size, y, at[1] + q.y * size) for pair in sides for q in pair]
    faces = [(2 * i, 2 * j, 2 * j + 1, 2 * i + 1) for i in range(n if closed else n - 1) for j in ((i + 1) % n,)]
    part.add(places, faces, of, to)


def high_of(name):
    own = SIGNS[name]
    return max(p[1] for of in [*own.get("fills", []), *(it["path"] for it in own.get("lines", []))] for p in of)


def sign(part, name, at, size, of, y, marks=None, to=None):
    """`at`: its foot on the left. `marks`: of what the few lines are that are drawn on it, if they are."""
    own = SIGNS[name]
    for places in own.get("fills", []):
        flat(part, places, of, at, size, y, to)
    for it in own.get("lines", []):
        ribbon(part, it["path"], it["thick"], of, at, size, y, to, it.get("closed", False))
    for it in own.get("marks", []) if marks else []:
        ribbon(part, it["path"], it["thick"], marks, at, size, y - 0.003, to)


def letter(part, name, middle, foot, high, of, y, heavy=0.19, to=None):
    wide = max(p[0] for it in LETTERS[name] for p in it) + 0.08
    for it in LETTERS[name]:
        ribbon(part, it, heavy, of, (middle - wide * high / 2, foot), high, y, to)


def oval(x, z, w, h, seg=4):
    """The line of a ring round what is so wide and high, from its foot on the left."""
    r = h * 0.46
    return [(x + w / 2 + a, z + h / 2 + b) for a, b in kit.rounded(w, h, r, seg)]


def ring(part, x, z, w, h, thick, of, y, upright=False, to=None):
    """What a king's name stands in: a rope round it, and a bar across its end."""
    ribbon(part, oval(x, z, w, h, 4) if not upright else [(x + w / 2 + a, z + h / 2 + b) for a, b in kit.rounded(w, h, w * 0.46, 4)], thick, of, (0, 0), 1, y, to, closed=True)
    if upright:
        ribbon(part, [(x, z - thick * 0.4), (x + w, z - thick * 0.4)], thick, of, (0, 0), 1, y, to)
    else:
        ribbon(part, [(x + w + thick * 0.4, z), (x + w + thick * 0.4, z + h)], thick, of, (0, 0), 1, y, to)


def board(part, wide, high, low):
    """A pale board in a frame, on two feet: its face is at y = 0. Whatever is drawn on it is a little before that."""
    part.add(*block((wide, 0.03, high), (0, 0.015, low + high / 2)), "enamel-cream")
    for s in (-1, 1):
        part.add(*block((0.055, 0.06, high + 0.11), (s * (wide / 2 + 0.0275), 0.012, low + high / 2)), "walnut")
        part.add(*block((wide, 0.055, 0.055), (0, 0.012, low + high / 2 + s * (high / 2 + 0.0275)), 0.008), "walnut")
        x = s * (wide / 2 - 0.16)
        part.add(*block((0.06, 0.05, low - 0.05), (x, 0.03, (low - 0.05) / 2 + 0.02)), "walnut")
        part.add(*block((0.07, 0.46, 0.05), (x, 0.03, 0.025)), "walnut")


INK, ON = "ink", -0.006


def placed(names, x, size, gap, scale={}):
    """Signs one after the other: of each its name, where its left is, its size and its width; and where the last ends."""
    out = []
    for name in names:
        own = size * scale.get(name, 1)
        wide = SIGNS[name]["wide"] * own
        out.append((name, x, own, wide))
        x += wide + gap
    return out, x - gap


def joined(one, other):
    """Two that stay where they are become one: a file has less to tell of it."""
    with bpy.context.temp_override(active_object=one, selected_editable_objects=[one, other]):
        bpy.ops.object.join()
    return one


def told(name, parts, plain, far, least=0.62):
    """The first of each stay where they are, and are one."""
    built = done(name, parts, plain, far=far, least=least)
    joined(built[0], built.pop(len(parts)))
    kit.told(name, built, name)


# --- two names side by side ---
U, GAP = 0.170, 0.034
LESS = {"l": 0.82, "d": 0.76, "r": 0.78, "m": 0.80}
#   what is in the rings, and what each is read as (nothing: the mark of a queen)
KINGS = (("ptolemy", 1.540, "ptolmis", "PTOLMIS"), ("cleopatra", 1.055, "kleopadra", "KLEOPATRA"))


def namerings():
    kit.fresh()
    still, one, second = Part("still"), Part("first"), Part("second")
    wide, high, low = 2.10, 1.16, 0.72
    board(still, wide, high, low)
    # The first name, sign by sign; what both have, in a colour of its own; and what is left of the second.
    # (Some come to be seen together: the more parts there are, the more a file has to tell.)
    said, more = ({them: Part(f"{name}-{them}") for them in own} for name, own in (("said", ("pt", "o", "l", "mi", "s")), ("more", ("ke", "a", "r"))))
    # (Of one sound the two have a picture each: a loaf and a hand.)
    pairs, same = {it: Part(f"pair-{it}") for it in "polt"}, {"d": "t"}
    of_them = lambda parts, name: next(part for them, part in parts.items() if name in them)
    count = Part("count")
    for who, z, names, read in KINGS:
        first = who == "ptolemy"
        own = one if first else second
        signs, end = placed(names, 0, U, GAP, LESS)
        if not first:
            end += GAP + 0.76 * U * 0.72
        # (Both rings begin at the same place on the left, as lines of a text do.)
        x0 = -0.905
        ring(own, x0 - 0.055, z - 0.034, end + 0.110, U + 0.068, 0.013, INK, ON)
        for i, ((name, x, size, w), what) in enumerate(zip(signs, read)):
            x += x0
            sign(own, name, (x, z + (U - high_of(name) * size) / 2), size, INK, ON, "enamel-cream")
            pair = same.get(name, name)
            shown = [(pairs[pair], f"found-{pair}", f"said-{pair}", 0.0010)] if pair in pairs else []
            if first or not shown:
                shown.append((of_them(said if first else more, name), "found", INK, 0))
            for part, of, ink, before in shown:
                flat(part, [(-0.012, -0.022), (w + 0.012, -0.022), (w + 0.012, U + 0.022), (-0.012, U + 0.022)], of, (x, z), 1, -0.003 - before)
                letter(part, what, x + w / 2, z - 0.150, 0.092, ink, ON - before)
            # The pictures of the second are counted, over its ring.
            if not first:
                letter(count, str(i + 1), x + w / 2, z + U + 0.054, 0.076, "said-l", ON, 0.17)
        if not first:
            x = x0 + end - 0.76 * U * 0.72
            sign(second, "t", (x, z + U * 0.60), U * 0.72, INK, ON)
            sign(second, "egg", (x + 0.022, z + 0.004), U * 0.86, INK, ON)
    # What goes from picture to picture, when they are taken for what they show.
    points = Part("points")
    flat(points, [(0, 0), (0.030, 0.046), (-0.030, 0.046)], "lacquer-red", (0, KINGS[1][1] + U + 0.046), 1, ON - 0.003)
    # (Either ring may be there without the other.)
    kit.told("namerings", done("namerings", [still], [one, second, *said.values(), *pairs.values(), *more.values(), count, points], far=0.05), "namerings")


# --- a king of old ---


def rays(part, x, z, r, of, y, n=12):
    for i in range(n):
        a = 2 * math.pi * i / n
        flat(part, [(r * math.cos(a + d) * far, r * math.sin(a + d) * far) for d, far in ((-0.11, 1.0), (0.11, 1.0), (0, 1.32))], of, (x, z), 1, y)


def kingring():
    kit.fresh()
    still, drawn, ends, sun, middle, whole = (Part(it) for it in ("still", "drawn", "ends", "sun", "middle", "whole"))
    board(still, 1.62, 0.96, 0.84)
    size, z = 0.34, 1.265
    signs, end = placed(["sun", "ms", "s", "s"], 0, size, 0.095)
    x0 = -end / 2
    line = (x0 - 0.13, z - 0.062, end + 0.24, size + 0.124)
    ring(drawn, *line, 0.022, INK, ON)
    ring(whole, *line, 0.036, "glow-ring", ON - 0.003)
    for (name, x, _, w), said, part, of in zip(signs, ("RA", "M", "S", "S"), (sun, middle, ends, ends), ("found-p", "found-l", "found-o", "found-o")):
        x += x0
        up = z + (size - high_of(name) * size) / 2
        sign(drawn, name, (x, up), size, INK, ON)
        if name == "sun":
            rays(part, x + w / 2, z + size / 2, w / 2 + 0.012, "said-p", -0.003)
            flat(part, [(w * 0.46 * math.cos(a), w * 0.46 * math.sin(a)) for a in (2 * math.pi * i / 16 for i in range(16))], of, (x + w / 2, z + size / 2), 1, -0.003)
        else:
            flat(part, [(-0.02, -0.03), (w + 0.02, -0.03), (w + 0.02, size + 0.03), (-0.02, size + 0.03)], of, (x, z), 1, -0.003)
        for i, one in enumerate(said):
            letter(part, one, x + w / 2 + (i - (len(said) - 1) / 2) * 0.150, z - 0.285, 0.165, of.replace("found", "said"), ON)
    told("kingring", [still], [drawn, ends, sun, middle, whole], 0.05)


# --- a name of today ---


def nametag():
    kit.fresh()
    still, drawn = Part("still"), Part("drawn")
    wide, high = 0.60, 0.268
    still.add(*block((wide, 0.005, high), (0, 0.0025, high / 2)), "paper")
    # It is folded, and stands so.
    still.add(*boxy([(0, wide * 0.5, 0.004), (high * 0.8, wide * 0.5, 0.004)], 0.0001, 0), "paper", Matrix.Translation((0, 0.075, 0.001)) @ Matrix.Rotation(math.atan2(0.068, high * 0.8), 4, "X"))
    size, z = 0.086, 0.120
    signs, end = placed("misaki", 0, size, 0.020, {"m": 0.80})
    x0 = -end / 2 - 0.004
    ring(drawn, x0 - 0.030, z - 0.020, end + 0.058, size + 0.040, 0.0065, INK, -0.002)
    said = []
    for i, ((name, x, own, w), one) in enumerate(zip(signs, "MISAKI")):
        x += x0
        sign(drawn, name, (x, z + (size - high_of(name) * own) / 2), own, INK, -0.002)
        part = Part(f"said-{i}")
        letter(part, one, x + w / 2, 0.034, 0.044, "said-l", -0.002)
        said.append(part)
    told("nametag", [still], [drawn, *said], 0.01, 1.0)


# --- the stone that has both names on it ---


def stacked(part, rows, x, z, size, of, y, gap=0.26, to=None):
    """Signs under each other, a few of them beside each other in a row, from `z` down; where it ends."""
    for row in rows:
        high = max(high_of(it) for it in row)
        wide = sum(SIGNS[it]["wide"] for it in row) + 0.24 * (len(row) - 1)
        # (No row is wider than the ring is.)
        less = min(1, 1.36 / wide)
        at = x - wide * less * size / 2
        z -= high * less * size
        for it in row:
            sign(part, it, (at, z + (high - high_of(it)) * less * size / 2), size * less, of, y, None, to)
            at += (SIGNS[it]["wide"] + 0.24) * less * size
        z -= gap * size
    return z + gap * size


PTOLEMY = ["pt", "o", "l", "m", "is"]
CLEOPATRA = ["k", "l", "eo", "pa", "d", "r", "a", ["t", "egg"]]


def obelisk():
    kit.fresh()
    still, drawn, one, two, marks = (Part(it) for it in ("still", "drawn", "ring-0", "ring-1", "marks"))
    low, foot, high = 1.72, 2.02, 8.10
    still.add(*block((2.10, 2.10, 0.16), (0, 0, 0.08), 0.02), "enamel-shade")
    still.add(*block((1.72, 1.72, 0.16), (0, 0, 0.24), 0.02), "enamel-shade")
    still.add(*boxy([(0.32, 1.34, 1.34), (low, 1.30, 1.30), (low + 0.06, 1.44, 1.44), (low + 0.16, 1.44, 1.44), (foot, 1.02, 1.02)], 0.0001, 0), "granite-rose")
    still.add(*boxy([(foot, 0.94, 0.94), (high, 0.66, 0.66), (high + 0.72, 0.02, 0.02)], 0.0001, 0), "granite-rose")
    # Its face leans back a little: what is on it lies on that.
    lean = math.atan2(0.14, high - foot)
    to = Matrix.Translation((0, -0.47, foot)) @ Matrix.Rotation(-lean, 4, "X") @ Matrix.Translation((0, 0, -foot))
    size, of, y = 0.335, "granite-deep", -0.006
    z = stacked(drawn, [["sun"], "sn"], 0, high - 0.16, size * 0.8, of, y, to=to)
    for part, rows in ((one, PTOLEMY), (two, CLEOPATRA)):
        top = z - 0.16
        end = stacked(drawn, rows, 0, top - 0.10, size * (1 if part is one else 0.86), of, y, 0.17, to)
        ring(drawn, -0.285, end - 0.09, 0.57, top - end + 0.09, 0.026, of, y, True, to)
        ring(part, -0.285, end - 0.09, 0.57, top - end + 0.09, 0.046, "glow-ring", y - 0.006, True, to)
        z = end - 0.12
    # The two small signs at the end of the second, which say that it is a queen's.
    wide = [SIGNS[it]["wide"] for it in CLEOPATRA[-1]]
    less = min(1, 1.36 / (sum(wide) + 0.24)) * size * 0.86
    flat(marks, [(-0.05, -0.05), (0.05 + (sum(wide) + 0.24) * less, -0.05), (0.05 + (sum(wide) + 0.24) * less, 0.03 + 0.62 * less), (-0.05, 0.03 + 0.62 * less)], "glow-ring", (-(sum(wide) + 0.24) * less / 2, end), 1, -0.003, to)
    # The other writing, on its foot: lines that are too far away to be read.
    for i in range(9):
        z = low - 0.17 - i * 0.135
        x = -0.54
        for k in range(7):
            w = 0.09 + 0.055 * ((i * 5 + k * 3) % 4)
            if x + w > 0.56:
                break
            flat(drawn, [(0, 0), (w, 0), (w, 0.058), (0, 0.058)], of, (x, z), 1, -0.678)
            x += w + 0.05
    told("obelisk", [still], [drawn, one, two, marks], 0.4)


# --- what was sent to him of it ---


def columncopy():
    """The two rings of the obelisk as a traveller drew them on a sheet, which lies: what is up on it is away from who reads."""
    kit.fresh()
    still, drawn = Part("still"), Part("drawn")
    wide, high = 0.34, 0.46
    to = Matrix.Translation((0, -high / 2, 0.004)) @ Matrix.Rotation(-math.pi / 2, 4, "X")
    still.add(*block((wide, high, 0.004), (0, 0, 0.002)), "paper")
    for x, rows, size in ((-0.085, PTOLEMY, 0.062), (0.070, CLEOPATRA, 0.050)):
        top = high - 0.040
        end = stacked(drawn, rows, x, top - 0.020, size, INK, -0.001, 0.17, to)
        ring(drawn, x - 0.052, end - 0.018, 0.104, top - end + 0.018, 0.0050, INK, -0.001, True, to)
    # He wrote beside the second whose it would be.
    for i, it in enumerate("CLEOPATRA"):
        letter(drawn, it, 0.148, high - 0.075 - i * 0.034, 0.024, "said-l", -0.001, 0.15, to)
    told("columncopy", [still], [drawn], 0.01, 1.0)


# --- in the temple of the older king ---
WALL, TALL = 6.3, 3.36


def king(part, to):
    """He stands before a pillar as the god does, his arms crossed, with the tall crown."""
    part.add(*block((0.94, 0.42, TALL), (0, 0.27, TALL / 2)), "rock", to)
    part.add(*block((0.80, 0.52, 0.20), (0, -0.06, 0.10)), "rock-pale", to)
    part.add(*boxy([(0.20, 0.44, 0.34), (0.42, 0.36, 0.26), (1.05, 0.42, 0.30), (1.30, 0.54, 0.34), (1.62, 0.46, 0.30), (1.98, 0.66, 0.34), (2.12, 0.60, 0.26), (2.17, 0.24, 0.20)], 0.12, 2), "rock-pale", to @ Matrix.Translation((0, -0.06, 0)))
    for s in (-1, 1):
        part.add(*tube([(s * 0.32, -0.08, 2.02), (s * 0.36, -0.16, 1.70), (s * 0.02, -0.285, 1.74), (-s * 0.13, -0.27, 1.88)], [0.075, 0.066, 0.056, 0.060], 6), "rock-pale", to)
        # The cloth on his head falls to his shoulders.
        part.add(*tube([(s * 0.15, -0.13, 2.50), (s * 0.20, -0.17, 2.26), (s * 0.17, -0.24, 2.02)], [0.07, 0.085, 0.055], 6), "rock", to)
        part.add(*tube([(-s * 0.13, -0.33, 1.80), (-s * 0.17, -0.31, 2.16)], 0.020, 5), "rock", to)
    part.add(*ball(0.165, (0, -0.10, 2.38), (0.92, 0.98, 1.16), n=10, m=7), "rock-pale", to)
    part.add(*lathe([(0.030, 2.02), (0.036, 2.20)], 6), "rock", to @ Matrix.Translation((0, -0.235, 0)))
    part.add(*lathe([(0.190, 2.46), (0.205, 2.54), (0.215, 2.72)], 10, False), "rock", to @ Matrix.Translation((0, -0.07, 0)))
    part.add(*lathe([(0.150, 2.70), (0.125, 2.92), (0.070, 3.08), (0.085, 3.14), (0.03, 3.19)], 9, False), "rock-pale", to @ Matrix.Translation((0, -0.07, 0)))
    for x, z in ((-0.062, 2.405), (0.062, 2.405)):
        flat(part, [(-0.036, 0), (0, -0.012), (0.036, 0), (0, 0.016)], "rock-deep", (x, z), 1, -0.272, to)


def templewall():
    kit.fresh()
    # Its back is a quarter of a metre behind its mark, where the wall of a room is.
    back = -0.26
    still, drawn, him, name, lit = (Part(it) for it in ("still", "drawn", "king-0", "name", "lit-0"))
    still.add(*block((WALL - 1.0, 0.16, TALL), (0, 0.40 + back, TALL / 2)), "rock")
    still.add(*block((WALL - 1.6, 0.06, 0.16), (0, 0.30 + back, TALL - 0.30)), "rock-pale")
    king(him, Matrix())
    # Sand has come in at the foot of the wall.
    still.add(*lathe([(1.0, 0), (0.72, 0.10), (0.34, 0.19), (0.03, 0.23)], 11, False), "sand", Matrix.Translation((0.95, 0.10 + back, 0)) @ Matrix.Diagonal((1.25, 0.40, 1, 1)))
    face = 0.312 + back
    # His name in its ring, nine times.
    size = 0.255
    signs, end = placed(["sun", "ms", "s", "s"], 0, size, 0.066)
    x0 = -end / 2
    line = (x0 - 0.10, 0.0, end + 0.19, size + 0.11)
    for part, of, thick, y in ((name, "rock-deep", 0.022, 0), (lit, "glow-ring", 0.044, -0.006)):
        for who, x, _, w in signs:
            sign(part, who, (x0 + x, 0.055 + (size - high_of(who) * size) / 2), size, of, y)
        ring(part, *line, thick, of, y)
    # Rows of other signs between them, the same twice in each, and lines that part those.
    rows = [Part(f"row-{k}") for k in range(3)]
    for part, row in zip(rows, ("tnsemia", "aemrtsi", "rnaistm")):
        many, over = placed(row, 0, 0.215, 0.085, {"n": 0.72, "m": 0.72, "r": 0.72, "i": 0.9})
        for who, x, own, _ in many:
            sign(part, who, ((x - over / 2) * 2.0 / over, (0.215 - high_of(who) * own) / 2), own, "rock-deep", 0)
        for up in (-0.075, 0.285):
            flat(part, [(-1.06, 0), (1.06, 0), (1.06, 0.014), (-1.06, 0.014)], "rock-deep", (0, up), 1, 0)
    built = done("templewall", [still, him], [*rows, name, lit], far=0.5)
    def put(one, name, at):
        one.name, one.matrix_world = name, at[0]
        return [again(f"{name[:-1]}{i}", one, it) for i, it in enumerate(at) if i]
    more = put(built[1], "king-0", [Matrix.Translation((s * (WALL / 2 - 0.47), back, 0)) for s in (-1, 1)])
    for k in range(3):
        more += put(built[2 + k], f"row-{k}-0", [Matrix.Translation((s * 1.06, face, 2.50 - k * 0.80)) for s in (-1, 1)])
    at = [Matrix.Translation(((i % 3 - 1) * 1.40, face, 2.03 - (i // 3) * 0.80)) for i in range(9)]
    more += put(built[5], "name-0", at) + put(built[6], "lit-0", at)
    kit.told("templewall", built + more, "templewall")
