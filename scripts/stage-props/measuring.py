"""What the tale of those who measured without going there has of its own. Pictures on a board, to be looked at from straight
before them: the moon as the shadow of the Earth goes over it (`mooneclipse`), that shadow from beside (`earthshadow`), the sun
as the moon goes before it (`suneclipse`), a star that comes up out of the sea for whoever goes south (`southstar`), one's own finger before a street (`twoeyes`), angles and their lengths (`chordtable`),
the moon in the hole of a coin (`coinmoon`),
and as many moons, and as many Earths, as lie on the way to the moon (`moonrow`). And models: a piece of ground that bends (`bentground`), a sundial like a bowl
(`bowldial`), the Earth in fifty pieces (`fiftieths`), and how far away the moon is, as many Earths as lie between (`moonreach`).
src/props/modelled/sky.ts says when what goes."""
import json
import math
import os
import sys

import bpy
from mathutils import Matrix, Vector

import kit
from kit import Part, ball, block, lathe, tube
from maternity import again

# What is on a board gives its own light (`glow-picture`, white, with the colours on its corners).
OWN = {
    "glow-picture": (1.0, 1.0, 1.0),
    "night": (0.10, 0.12, 0.19),
    "star": (0.74, 0.72, 0.62),
    "moon": (0.93, 0.89, 0.76),
    "maria": (0.78, 0.74, 0.64),
    "umbra": (0.13, 0.12, 0.15),
    "umbra-in": (0.29, 0.17, 0.14),
    "umbra-dim": (0.17, 0.13, 0.145),
    "copper-moon": (0.60, 0.34, 0.25),
    "copper-maria": (0.48, 0.26, 0.20),
    "plate-shade": (0.15, 0.13, 0.15),
    "sun": (1.0, 0.90, 0.66),
    "sunlit": (0.38, 0.37, 0.38),
    "corona": (0.60, 0.62, 0.66),
    "corona-far": (0.33, 0.35, 0.41),
    "corona-end": (0.16, 0.18, 0.24),
    "sky-day": (0.36, 0.45, 0.54),
    "sky-dark": (0.07, 0.08, 0.13),
    "sea": (0.33, 0.47, 0.54),
    "sea-deep": (0.15, 0.20, 0.27),
    "land": (0.50, 0.53, 0.38),
    "land-deep": (0.22, 0.24, 0.21),
    "sheet": (0.83, 0.76, 0.60),
    "sheet-deep": (0.72, 0.62, 0.45),
    "mark": (0.27, 0.22, 0.20),
    "red": (0.63, 0.28, 0.22),
    "gold-line": (0.88, 0.70, 0.36),
    "roof": (0.17, 0.18, 0.24),
    "wall-dusk": (0.23, 0.24, 0.31),
    "leaf-dusk": (0.15, 0.20, 0.21),
    "street": (0.15, 0.16, 0.20),
    "night-sea": (0.17, 0.25, 0.36),
    "found-again": (0.36, 0.56, 0.78),
    "sea-lit": (0.50, 0.68, 0.78),
    "land-lit": (0.72, 0.76, 0.52),
    "bronze": (0.56, 0.36, 0.20),
    "night-wave": (0.30, 0.39, 0.49),
    "boat": (0.38, 0.32, 0.28),
    "window": (0.95, 0.78, 0.47),
    "lid": (0.80, 0.62, 0.51),
    "white": (0.88, 0.87, 0.82),
    "skin": (0.80, 0.61, 0.50),
    "skin-deep": (0.66, 0.46, 0.37),
    "nail": (0.87, 0.71, 0.62),
    "nail-tip": (0.94, 0.82, 0.73),
    "soil": (0.46, 0.37, 0.28),
    "grass": (0.62, 0.65, 0.46),
    "desert": (0.75, 0.65, 0.47),
    "limestone": (0.76, 0.72, 0.62),
    "limestone-deep": (0.60, 0.55, 0.46),
    "coin": (0.72, 0.58, 0.33),
    "coin-deep": (0.50, 0.39, 0.22),
}


def fresh():
    kit.fresh()
    kit.STUFFS.update({name: (rgb, 0.0) for name, rgb in OWN.items()})


def done(name, solid=(), pictures=(), far=0.08, least=0.62, more=(), angle=40, globes=None):
    """`solid`: what light falls on. `pictures`: what is flat and gives its own. `more`: places of a part that is there more than once.
    `angle`: what bends by less than so many degrees is round."""
    objects, flat = [it.built(angle) for it in solid], [it.built(100) for it in pictures]
    kit.opened(objects, far=far, least=least, steps=4)
    kit.opened(flat, far=0.001, rays=1, least=1.0)
    kit.mixed(objects + flat, apart="glow-")
    for made in flat:
        for i, of in enumerate(made.data.materials):
            if of.name == "mixed":
                made.data.materials[i] = kit.stuff("glow-picture")
    byname = {it.name: it for it in objects + flat}
    if globes:
        for body, sphere in globes.items():
            layer = byname[body].data.color_attributes["Color"].data
            for i, rgb in enumerate(sphere["colours"]):
                layer[i].color = (*rgb, 1)
    for first, places in more:
        for i, to in enumerate(places):
            if i == 0:
                byname[f"{first}-0"].matrix_world = to
            else:
                again(f"{first}-{i}", byname[f"{first}-0"], to)
    kit.told(name, objects + flat, name)


def smaller(part, by):
    """All of it so many times as large, from its foot."""
    for place in part.places:
        place *= by
    return part


def cut(part):
    """What would be under the floor is not."""
    for place in part.places:
        place.z = max(place.z, 0.0)
    return part


def move(x=0.0, y=0.0, z=0.0):
    return Matrix.Translation((x, y, z))


def turned(degrees, axis="Z"):
    return Matrix.Rotation(math.radians(degrees), 4, axis)


# --- what is drawn on a board: places are (x, z), against the clock as they are seen; `y` says what lies before what ---
WIDE, HIGH = 3.6, 2.0
MID = HIGH / 2


def flat(part, places, y, of):
    part.add([(x, y, z) for x, z in places], [tuple(range(len(places)))], of)


def arc(x, z, r, a, b, n):
    return [(x + r * math.cos(math.radians(a + (b - a) * i / n)), z + r * math.sin(math.radians(a + (b - a) * i / n))) for i in range(n + 1)]


def disc(part, x, z, r, y, of, n=40, tall=1.0):
    flat(part, [(x + r * math.cos(2 * math.pi * i / n), z + r * tall * math.sin(2 * math.pi * i / n)) for i in range(n)], y, of)


def bent(part, x, z, low, high, a, b, y, of, n=12):
    """A piece of a ring."""
    inner, outer = arc(x, z, low, a, b, n), arc(x, z, high, a, b, n)
    part.add([(px, y, pz) for px, pz in inner + outer], [(i, n + 1 + i, n + 2 + i, i + 1) for i in range(n)], of)


def bar(part, a, b, wide, y, of):
    a, b = Vector(a), Vector(b)
    side = Vector((-(b - a).y, (b - a).x)).normalized() * wide / 2
    flat(part, [a - side, b - side, b + side, a + side], y, of)


def stroke(part, line, wide, y, of):
    """A line that bends, as a pen draws it."""
    line = [Vector(it) for it in line]
    left, right = [], []
    for i, at in enumerate(line):
        way = line[min(i + 1, len(line) - 1)] - line[max(i - 1, 0)]
        side = Vector((-way.y, way.x)).normalized() * wide / 2
        left.append(tuple(at - side))
        right.append(tuple(at + side))
    n = len(line)
    part.add([(x, y, z) for x, z in left + right], [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], of)


# Each in a box that is 0.6 wide and 1 high.
FIGURES = {
    "1": [[(0.10, 0.80), (0.32, 1.0)], [(0.32, 1.0), (0.32, 0.0)]],
    "5": [[(0.56, 1.0), (0.10, 1.0)], [(0.10, 1.0), (0.06, 0.56)], arc(0.28, 0.32, 0.30, 130, -140, 6)],
    "2": [arc(0.30, 0.71, 0.29, 165, -35, 5) + [(0.0, 0.0)], [(0.0, 0.0), (0.62, 0.0)]],
    "3": [arc(0.27, 0.755, 0.245, 150, -85, 5), arc(0.27, 0.265, 0.265, 85, -150, 5)],
    "0": [[(0.30 + 0.28 * x, 0.50 + 0.50 * z) for x, z in arc(0, 0, 1, 90, 450, 12)]],
    "4": [[(0.44, 1.0), (0.0, 0.34)], [(0.0, 0.34), (0.64, 0.34)], [(0.46, 0.62), (0.46, 0.0)]],
    "7": [[(0.0, 1.0), (0.60, 1.0)], [(0.59, 1.0), (0.20, 0.0)]],
    "8": [arc(0.30, 0.755, 0.235, -90, 270, 9), arc(0.30, 0.265, 0.265, 90, 450, 9)],
    "9": [arc(0.30, 0.71, 0.27, 0, 360, 9), [(0.57, 0.71), (0.55, 0.36)] + arc(0.27, 0.28, 0.28, 0, -120, 4)],
}


def figures(part, text, x, z, high, y, of):
    for i, one in enumerate(text):
        for line in FIGURES[one]:
            stroke(part, [(x + (px + 0.82 * i) * high, z + pz * high) for px, pz in line], 0.13 * high, y - 0.0002 * i, of)


def sheet(part, y, of, x=0.0, wide=WIDE, low=0.0, high=HIGH):
    flat(part, [(x - wide / 2, low), (x + wide / 2, low), (x + wide / 2, high), (x - wide / 2, high)], y, of)


def holed(part, x, z, r, y, of, wide=WIDE, high=HIGH, n=48):
    """A board with a round hole, through which what is behind it is seen."""
    corners = [math.atan2(sz - z, sx - x) for sx in (-wide / 2, wide / 2) for sz in (0, high)]
    turns = sorted([math.atan2(math.sin(a), math.cos(a)) for a in (2 * math.pi * i / n for i in range(n))] + corners)
    places = []
    for a in turns:
        c, s = math.cos(a), math.sin(a)
        reach = min((((wide / 2 if c > 0 else -wide / 2) - x) / c) if abs(c) > 1e-9 else 1e9, (((high if s > 0 else 0) - z) / s) if abs(s) > 1e-9 else 1e9)
        places += [(x + r * c, y, z + r * s), (x + reach * c, y, z + reach * s)]
    m = len(turns)
    part.add(places, [(2 * i, 2 * i + 1, 2 * ((i + 1) % m) + 1, 2 * ((i + 1) % m)) for i in range(m)], of)


def stars(part, y, many=34, off=()):
    """Always the same ones; `off`: rounds (x, z, r) in which there are none."""
    seed = 7
    for i in range(many):
        seed = (seed * 1103 + 12345) % 65536
        x = (seed / 65536 - 0.5) * (WIDE - 0.2)
        seed = (seed * 1103 + 12345) % 65536
        z = 0.1 + seed / 65536 * (HIGH - 0.2)
        if any(math.hypot(x - a, z - b) < r for a, b, r in off):
            continue
        r = 0.006 + 0.007 * ((i * 5) % 7) / 7
        flat(part, [(x - r, z), (x, z - r), (x + r, z), (x, z + r)], y, "star")


# Dark places on the moon, as (across, up, how large), of its half width.
MARIA = [(-0.34, 0.34, 0.26), (0.10, 0.42, 0.20), (0.36, 0.20, 0.19), (0.52, -0.06, 0.14), (-0.50, -0.06, 0.24), (-0.18, -0.46, 0.15)]


def moon(part, x, z, r, y, of="moon", dark="maria", n=40, many=len(MARIA), round_=9):
    disc(part, x, z, r, y, of, n)
    for a, b, big in MARIA[:many]:
        disc(part, x + a * r, z + b * r, big * r, y - 0.0012, dark, round_, 0.86)


def framed(name="frame", wide=WIDE, high=HIGH, of="walnut"):
    part = Part(name)
    for at, size in (((0, 0.01, 0.025), (wide + 0.10, 0.07, 0.05)), ((0, 0.01, high - 0.025), (wide + 0.10, 0.07, 0.05)), ((-wide / 2 - 0.025, 0.01, high / 2), (0.05, 0.07, high)), ((wide / 2 + 0.025, 0.01, high / 2), (0.05, 0.07, high))):
        part.add(*block(size, at, 0.008), of)
    back = [(-wide / 2, 0.034, 0), (wide / 2, 0.034, 0), (wide / 2, 0.034, high), (-wide / 2, 0.034, high)]
    part.add(back, [(3, 2, 1, 0)], of)
    return part


# --- the shadow of the Earth goes over the moon ---
# Half the width of the moon, and of the shadow there, as they are; what of the shadow is made reaches so far behind its edge.
MOON, SHADE, BEHIND = 0.50, 1.30, 1.15


def mooneclipse():
    fresh()
    sky, still, red, shade, leaves, plate = (Part(it) for it in ("sky", "moon", "moon-red", "shade", "leaves", "plate"))
    holed(sky, 0, MID, MOON, 0.0, "night")
    stars(sky, -0.002, off=[(0, MID, MOON + 0.05)])
    moon(still, 0, MID, MOON + 0.01, 0.016, round_=16)
    moon(red, 0, MID, MOON + 0.01, 0.003, "copper-moon", "copper-maria", round_=16)
    # Its edge is at x = 0: it comes from the left, darker there than further in; and it goes off to the right.
    for part, s in ((shade, 1), (leaves, -1)):
        edge = [(x, z) for x, z in arc(-SHADE, MID, SHADE, -46, 46, 22)]
        inner = [(x, z) for x, z in arc(-SHADE - 0.02, MID, SHADE - 0.26, -58, 58, 18)]
        # What goes off leaves the red moon: it is still red where the shadow is, and not dark all at once.
        for places, y, of in ((edge + [(-BEHIND, edge[-1][1]), (-BEHIND, edge[0][1])], 0.009, "umbra"), (inner + [(-BEHIND, inner[-1][1]), (-BEHIND, inner[0][1])], 0.007, "umbra-dim")):
            flat(part, places if s > 0 else [(-x, z) for x, z in places[::-1]], y, of if s > 0 else "copper-moon")
    # The dark patches of the red moon there, each by itself: src/props/modelled/plans.ts takes them away as the shadow leaves them.
    patches = [Part(f"leaves-maria-{i}") for i in range(len(MARIA))]
    r = MOON + 0.01
    for part, (a, b, big) in zip(patches, MARIA):
        disc(part, a * r, MID + b * r, big * r, 0.005, "copper-maria", 16, 0.86)
    # The shadow that a plate would throw, seen on its edge: it goes over the moon slanting.
    slant = math.radians(18)
    flat(plate, [(0.15 * math.cos(a) * math.cos(slant) - 0.86 * math.sin(a) * math.sin(slant), MID + 0.15 * math.cos(a) * math.sin(slant) + 0.86 * math.sin(a) * math.cos(slant)) for a in (2 * math.pi * i / 36 for i in range(36))], 0.009, "plate-shade")
    done("mooneclipse", [framed()], [sky, still, red, shade, leaves, *patches, plate])


# --- the same from beside: the sun, the Earth, its shadow, and the moon that goes into it ---
# Half of the Earth is so wide, and it is three moons wide; its shadow is two where the moon is. Where both of them are.
EARTH, AWAY, THERE = 0.36, -0.80, 1.05


def reach(x):
    """Half the width of the shadow there."""
    return EARTH - (EARTH - EARTH * 2 / 3) * (x - AWAY) / (THERE - AWAY)


def land(part, x, z, r, y, of, many=4):
    for a, b, big, tall in ((-0.30, 0.38, 0.34, 0.7), (0.26, 0.10, 0.36, 1.2), (-0.36, -0.36, 0.24, 1.2), (0.42, -0.52, 0.16, 0.8))[:many]:
        disc(part, x + a * r, z + b * r, big * r, y, of, 9, tall)


def earthshadow():
    fresh()
    sky, beams, bright, shade, dim = Part("sky"), Part("beams"), Part("bright"), Part("shade"), Part("dim")
    sheet(sky, 0.0, "night")
    stars(sky, -0.002, 26, off=[(-1.8, MID, 0.8), (AWAY, MID, 0.5)])
    # The sun, so large that only a piece of it is on the board, and its light, that goes by the Earth.
    flat(sky, arc(-2.30, MID, 0.86, -54, 54, 20), -0.004, "sun")
    for z, far in ((0.30, 0.9), (0.55, 0.62), (1.45, 0.62), (1.70, 0.9)):
        a, b = (-1.8 + 0.30, z), (-1.8 + 0.30 + far, MID + (z - MID) * 0.90)
        bar(beams, a, b, 0.014, -0.003, "gold-line")
        flat(beams, [(b[0] + 0.07, b[1]), (b[0] - 0.02, b[1] + 0.035), (b[0] - 0.02, b[1] - 0.035)], -0.0035, "gold-line")
    # The shadow, that gets narrower; the moon goes in behind it, and is there but dimly.
    end = WIDE / 2
    flat(shade, [(AWAY, MID - EARTH), (end, MID - reach(end)), (end, MID + reach(end)), (AWAY, MID + EARTH)], -0.010, "umbra")
    for s in (-1, 1):
        bar(shade, (AWAY, MID + s * EARTH), (end, MID + s * reach(end)), 0.008, -0.011, "sunlit")
    r = EARTH / 3
    moon(bright, THERE, MID, r, -0.006, n=26, many=4)
    moon(dim, THERE, MID, r, -0.013, "copper-moon", "copper-maria", 26, 4)
    # The Earth, light to the sun and dark behind.
    earth = Part("earth")
    disc(earth, AWAY, MID, EARTH, -0.014, "sea", 40)
    land(earth, AWAY, MID, EARTH, -0.0155, "land")
    flat(earth, arc(AWAY, MID, EARTH, -90, 90, 20), -0.017, "sea-deep")
    # The moon near by and far off, and how wide the shadow is there.
    wide = []
    for name, x in (("wide-near", -0.20), ("wide-far", 1.50)):
        part, half = Part(name), reach(x)
        bar(part, (x, MID - half), (x, MID + half), 0.026, -0.0115, "red")
        for s in (-1, 1):
            bar(part, (x - 0.07, MID + s * half), (x + 0.07, MID + s * half), 0.020, -0.0115, "red")
        moon(part, x, MID, r, -0.013, "copper-moon", "copper-maria", 20, 3)
        wide.append(part)
    done("earthshadow", [framed()], [sky, beams, bright, shade, dim, earth, *wide])


# --- the moon goes before the sun ---
# Metres from the middle to each of the two that are beside each other.
ASIDE = 0.78


def suneclipse():
    fresh()
    n, big, less = 44, 0.44, 0.33
    sky, sun, shade, dark, black = (Part(it) for it in ("sky", "sun", "shade", "dark", "black"))
    sheet(sky, 0.0, "sky-day")
    disc(sun, 0, MID, big, -0.004, "sun", n)
    disc(shade, 0, MID, big + 0.006, -0.008, "sky-day", n)

    def corona(part, x, r, y):
        # Soft, and longer to both sides than up and down.
        for k, (far, of) in enumerate(((1.62, "corona-end"), (1.36, "corona-far"), (1.20, "corona"))):
            edge = []
            for i in range(44):
                a = 2 * math.pi * i / 44
                q = r * (1 + (far - 1) * (0.80 + 0.42 * math.cos(a) ** 2 + 0.10 * math.sin(5 * a + k)))
                edge.append((x + q * math.cos(a), MID + q * math.sin(a)))
            flat(part, edge, y + 0.0009 - 0.0003 * k, of)
        bent(part, x, MID, r * 0.95, r * 1.07, 0, 360, y - 0.0006, "white", n)

    sheet(dark, -0.0015, "sky-dark")
    stars(dark, -0.0025, 26, off=[(0, MID, 0.75)])
    corona(dark, 0, big, -0.0055)
    disc(black, 0, MID, big + 0.006, -0.010, "sky-dark", n)
    # Two towns beside each other: in the left one all of it is hidden, in the right one a fifth of its width is left.
    pair, suns, first, second, night, line = (Part(it) for it in ("pair", "suns", "first", "second", "night", "line"))
    sheet(pair, -0.012, "sky-day")
    for x in (-ASIDE, ASIDE):
        disc(suns, x, MID, less, -0.016, "sun", n)
    disc(first, -ASIDE, MID, less + 0.006, -0.020, "sky-day", n)
    disc(second, ASIDE, MID + 0.4 * less, less, -0.020, "sky-day", n)
    # (Its edge, that nobody would see in the sky by day.)
    bent(second, ASIDE, MID + 0.4 * less, less - 0.006, less, 0, 360, -0.021, "corona", 26)
    sheet(night, -0.0145, "sky-dark", -0.9, 1.8)
    corona(night, -ASIDE, less, -0.0175)
    disc(night, -ASIDE, MID, less + 0.006, -0.022, "sky-dark", n)
    bar(line, (0, 0), (0, HIGH), 0.05, -0.024, "wall-dusk")
    level = Part("level")
    for k in (0, 1):
        z = MID + less + (0.4 * less if k else 0)
        for i in range(12):
            x = -1.55 + i * 0.27
            bar(level, (x, z), (x + 0.15, z), 0.010, -0.026, "red" if k else "gold-line")
    done("suneclipse", [framed()], [sky, sun, shade, dark, black, pair, suns, first, second, night, line, level])


# --- what one sees to the south, by the sea at night: the further south one goes, the higher it all is ---
def southstar():
    fresh()
    sky, low, sea = Part("sky"), Part("low"), Part("sea")
    sheet(sky, 0.0, "night")
    # (All of them go up as one; so there are some that are under the sea to begin with, and more over the edge than are seen.)
    seed = 11
    for i in range(58):
        seed = (seed * 1103 + 12345) % 65536
        x = (seed / 65536 - 0.5) * (WIDE - 0.24)
        seed = (seed * 1103 + 12345) % 65536
        z = 0.06 + seed / 65536 * 1.38
        if math.hypot(x - 0.25, z - 0.42) < 0.22:
            continue
        r = 0.008 + 0.009 * ((i * 5) % 7) / 7
        flat(low, [(x - r, z), (x, z - r), (x + r, z), (x, z + r)], -0.004, "star")
    # The one that is not to be seen from the north.
    for turn, far, of in ((0, 0.105, "gold-line"), (45, 0.060, "gold-line")):
        for k in range(4):
            a = math.radians(turn + 90 * k)
            tip = (0.25 + far * math.cos(a), 0.42 + far * math.sin(a))
            side = (0.016 * math.sin(a), -0.016 * math.cos(a))
            flat(low, [(0.25 + side[0], 0.42 + side[1]), tip, (0.25 - side[0], 0.42 - side[1])], -0.005, of)
    disc(low, 0.25, 0.42, 0.036, -0.007, "sun", 14)
    # The sea before it, with a quay and a boat, by which one sees how high it is.
    flat(sea, [(-1.8, 0), (1.8, 0), (1.8, 0.62), (-1.8, 0.62)], -0.012, "night-sea")
    for i in range(14):
        x, z = -1.62 + 0.23 * i + 0.06 * (i % 3), 0.50 - 0.11 * ((i * 7) % 5)
        bar(sea, (x, z), (x + 0.20, z), 0.007, -0.014, "night-wave")
    bar(sea, (-1.8, 0.62), (1.8, 0.62), 0.008, -0.014, "night-wave")
    hull = [(-1.30, 0.66), (-1.20, 0.55), (-0.78, 0.55), (-0.66, 0.68), (-0.80, 0.63), (-1.18, 0.63)]
    flat(sea, hull, -0.016, "boat")
    bar(sea, (-0.98, 0.60), (-0.98, 1.12), 0.022, -0.016, "boat")
    bar(sea, (-1.20, 1.08), (-0.76, 1.08), 0.034, -0.0165, "boat")
    done("southstar", [framed()], [sky, low, sea])


# --- one's own finger, before a street at night: with one eye, and with the other ---
# Africa, and Europe with Asia, roughly: how far north and how far east each corner is.
COASTS = [
    [(37, 10), (31, 20), (31, 32), (12, 43), (11, 51), (-5, 39), (-15, 40), (-26, 33), (-34, 20), (-18, 12), (4, 9), (5, -5), (15, -17), (28, -12), (35, -6)],
    [(36, -6), (43, -9), (48, -4), (53, 7), (58, 6), (71, 26), (68, 45), (74, 90), (60, 112), (24, 112), (10, 106), (21, 89), (8, 77), (24, 67), (25, 57), (13, 45), (30, 34), (37, 36), (37, 28), (41, 28), (38, 23), (44, 13), (43, 5)],
]


def twoeyes():
    fresh()
    street = Part("street")
    sheet(street, 0.0, "night")
    stars(street, -0.002, 26, off=[(0, 0.2, 1.0)])
    flat(street, [(-1.8, 0), (1.8, 0), (1.8, 0.44), (-1.8, 0.44)], -0.004, "street")
    # Three houses and two trees: enough to see before which of them the finger is.
    for x, wide, high, lit in ((-1.30, 0.62, 0.52, 2), (0.0, 0.56, 0.72, 3), (1.28, 0.66, 0.46, 2)):
        flat(street, [(x - wide / 2, 0.42), (x + wide / 2, 0.42), (x + wide / 2, 0.42 + high), (x - wide / 2, 0.42 + high)], -0.008, "wall-dusk")
        flat(street, [(x - wide / 2 - 0.05, 0.42 + high), (x + wide / 2 + 0.05, 0.42 + high), (x, 0.42 + high + 0.24)], -0.009, "roof")
        for i in range(lit):
            wx, wz = x - 0.14 + 0.28 * (i % 2), 0.42 + 0.20 + 0.26 * (i // 2)
            flat(street, [(wx - 0.06, wz), (wx + 0.06, wz), (wx + 0.06, wz + 0.14), (wx - 0.06, wz + 0.14)], -0.010, "window")
    for x, big in ((-0.68, 0.25), (0.66, 0.28)):
        bar(street, (x, 0.40), (x, 0.80), 0.05, -0.007, "roof")
        for dx, dz, k in ((0, 0.86, 1), (-0.55, 0.62, 0.7), (0.55, 0.62, 0.7)):
            disc(street, x + dx * big, 0.42 + dz - 0.10, big * k, -0.0085 - 0.0005 * (dx > 0), "leaf-dusk", 13)
    # A finger that is held up, from the side of its nail; the hand is under it.
    hand = Part("hand")
    line = [(0, -0.16, -0.0), (0, -0.16, 0.40), (0, -0.155, 0.62), (0, -0.16, 0.82), (0, -0.16, 0.99), (0, -0.16, 1.07), (0, -0.16, 1.105)]
    hand.add(*tube(line, [0.115, 0.108, 0.102, 0.098, 0.088, 0.058, 0.020], 14), "skin")
    nail = [(0.050 * math.cos(a), 0.99 + 0.075 * math.sin(a)) for a in (2 * math.pi * i / 14 for i in range(14))]
    hand.add([(x, -0.252 + 1.2 * x * x + 0.10 * max(0, z - 0.99), z) for x, z in nail], [tuple(range(14))], "nail")
    for z in (0.60, 0.635):
        hand.add(*tube([(-0.055, -0.250, z), (0, -0.262, z - 0.006), (0.055, -0.250, z)], 0.0035, 4), "skin-deep")
    for i, (x, high) in enumerate(((0.19, 0.36), (0.36, 0.32), (0.50, 0.25))):
        hand.add(*tube([(x, -0.13, 0.0), (x, -0.15, high * 0.6), (x, -0.14, high), (x, -0.07, high + 0.05)], [0.095, 0.098 - 0.006 * i, 0.088 - 0.006 * i, 0.05], 12), "skin")
    hand.add(*tube([(-0.10, -0.06, 0.0), (-0.18, -0.05, 0.14), (-0.20, -0.05, 0.28), (-0.17, -0.06, 0.38)], [0.09, 0.085, 0.072, 0.035], 10), "skin")
    # Which eye is open is drawn in the corners below.
    eyes = []
    for side, x in (("left", -1.30), ("right", 1.30)):
        shut, wide = Part(f"{side}-shut"), Part(f"{side}-open")
        almond = arc(x, 0.20 - 0.16, 0.235, 42, 138, 10) + arc(x, 0.20 + 0.16, 0.235, 222, 318, 10)
        flat(wide, almond, -0.016, "white")
        disc(wide, x, 0.20, 0.062, -0.018, "mark", 16)
        disc(wide, x + 0.02, 0.222, 0.016, -0.0195, "white", 8)
        bent(wide, x, 0.04, 0.226, 0.244, 40, 140, -0.020, "lid", 10)
        bent(shut, x, 0.36, 0.226, 0.246, 220, 320, -0.020, "lid", 10)
        for a in (236, 258, 282, 304):
            p, q = arc(x, 0.36, 0.245, a, a, 1)[0], arc(x, 0.36, 0.300, a, a, 1)[0]
            bar(shut, p, q, 0.012, -0.020, "lid")
        eyes += [shut, wide]
    # Two places instead of two eyes: the Earth as the moon has it, and what lies between them.
    space, globe, between = Part("space"), Part("globe"), Part("between")
    x, r = 0.0, 0.84
    sheet(space, -0.012, "night")
    stars(space, -0.013, 14, off=[(x, MID, 1.0)])
    disc(globe, x, MID, r, -0.014, "sea", 36)
    for coast in COASTS:
        flat(globe, [(x + r * math.cos(math.radians(lat)) * math.sin(math.radians(east - 28)), MID + r * math.sin(math.radians(lat + 3))) for lat, east in reversed(coast)], -0.0150, "land")
    low, high = MID + 0.559 * r, MID + 0.695 * r
    bar(between, (x, low), (x, high), 0.11, -0.017, "red")
    for z in (low, high):
        disc(between, x, z, 0.030, -0.018, "white", 10)
    done("twoeyes", [framed(), cut(hand)], [street, *eyes, space, globe, between])


# --- how long the line across a circle is, for each angle ---
ROUND, AT = 0.62, (-0.80, MID)
ANGLES = [18, 42, 66, 90, 120]


def chordtable():
    fresh()
    paper, table, ray, row = Part("paper"), Part("table"), Part("ray"), Part("row")
    x, z = AT
    sheet(paper, 0.0, "sheet")
    for a, b in ((-1.8, -1.74), (1.74, 1.8)):
        flat(paper, [(a, 0), (b, 0), (b, HIGH), (a, HIGH)], -0.001, "sheet-deep")
    bent(table, x, z, ROUND - 0.008, ROUND + 0.008, 0, 360, -0.003, "mark", 44)
    bar(table, (x, z), (x + ROUND, z), 0.018, -0.004, "mark")
    disc(table, x, z, 0.022, -0.005, "mark", 10)
    # (It lies along the other as the file has it.)
    bar(ray, (x, z), (x + ROUND, z), 0.018, -0.006, "mark")
    chords, wedges = [], []
    top, step, left = 1.62, 0.27, 0.36
    for i, a in enumerate(ANGLES):
        line, wedge = Part(f"line-{i}"), Part(f"wedge-{i}")
        end = arc(x, z, ROUND, a, a, 1)[0]
        bar(line, (x + ROUND, z), end, 0.030, -0.008, "red")
        flat(wedge, [(x, z), *arc(x, z, 0.20, 0, a, 5)], -0.002, "gold-line")
        chords.append(line)
        wedges.append(wedge)
        # The table: an angle, and beside it how long the line is.
        rz = top - i * step
        flat(table, [(left, rz - 0.06), *arc(left, rz - 0.06, 0.15, 0, a, 4)], -0.004, "sheet-deep")
        bar(table, (left, rz - 0.06), (left + 0.17, rz - 0.06), 0.010, -0.005, "mark")
        bar(table, (left, rz - 0.06), arc(left, rz - 0.06, 0.17, a, a, 1)[0], 0.010, -0.005, "mark")
        long = 2 * ROUND * math.sin(math.radians(a / 2)) * 0.80
        bar(table, (left + 0.36, rz), (left + 0.36 + long, rz), 0.030, -0.005, "red")
    for i in range(6):
        rz = top + step / 2 - i * step
        bar(table, (left - 0.14, rz), (1.66, rz), 0.007, -0.003, "mark")
    bar(table, (left + 0.27, top + step / 2), (left + 0.27, top - 4.5 * step), 0.007, -0.0035, "mark")
    flat(row, [(left - 0.14, top - step / 2), (1.66, top - step / 2), (1.66, top + step / 2), (left - 0.14, top + step / 2)], -0.002, "gold-line")
    done("chordtable", [framed(of="walnut")], [paper, table, ray, row, *chords, *wedges])


# --- the moon in the hole of a coin ---
def pinching(coin, mm, face, thumb):
    """Relief on the board. In its plane, measure along and across each finger in millimetres from the hole."""
    angle = math.radians(35 if thumb else 26)
    c, s = math.cos(angle), math.sin(angle)
    offset = 0 if thumb else 2.7
    half = 7.6 if thumb else 6.6
    # The pads flatten against opposite faces. The back of the forefinger stays in front of the sky.
    depth = -0.234 if thumb else 0.077
    n = 24 if thumb else 16
    # The thumb lies closer to the viewer. Leave room at the frame for perspective.
    span = (0.94 if thumb else 0.99) / mm
    right, down = WIDE / 2 * span, (MID - (0.035 if thumb else 0.05)) * span
    # Distance, share of full width, share of full depth. The last section reaches the edge of the picture.
    profile = [(4.2, 0.06, 0.08), (4.6, 0.32, 0.35), (5.3, 0.54, 0.58),
               (5.9, 0.69, 0.72), (6.6, 0.78, 0.81), (8.4, 0.91, 0.92),
               (10.6, 0.97, 0.98), (12.4, 1.00, 1.00), (15.8, 1.00, 1.00),
               (None, 1.00, 1.00)]
    loops = []
    for i, (along, width, thick) in enumerate(profile):
        loop = []
        for k in range(n):
            a = 2 * math.pi * k / n
            across = offset + half * width * math.cos(a)
            # Stop at the frame, without pinching the last few sections into one.
            edge = min((right - across * s) / c, (down + across * c) / s)
            d = edge if along is None else along
            if thumb and 0 < k < n / 2:
                # Round both ends of the nail on the same surface as the skin.
                bend = min(1, ((k - n / 4) / 3) ** 2)
                if i in (3, 4):
                    d += 0.8 * bend
                if i == 8:
                    d -= 2.1 * bend
            d = min(d, edge - 0.55 * (len(profile) - 1 - i))
            out = math.sin(a) * (1 if thumb else -1)
            y = face + depth * max(0, 0.46 + 0.54 * thick * out)
            loop.append((mm * (c * d + s * across), y, MID + mm * (c * across - s * d)))
        loops.append(loop)
    # The last loop bends around the corner of the picture. Close it across the thickness at each step.
    places, faces = kit.rings(loops, high=False)
    last = len(places) - n
    for k in range(n // 2):
        faces.append(tuple(dict.fromkeys(last + j % n for j in (k, k + 1, -k - 1, -k))))
    if not thumb:
        coin.add(places, faces, "skin")
        return
    # Colour is per vertex. Give the nail and its pale free edge their own corners at the seam.
    patches = {"skin": [], "nail": [], "nail-tip": []}
    for i, f in enumerate(faces):
        row, k = divmod(i, n)
        of = "skin"
        if 3 <= row < 8 and 3 <= k < 9:
            of = "nail-tip" if row == 3 else "nail"
        patches[of].append(f)
    for of, patch in patches.items():
        ids = {}
        local = [tuple(ids.setdefault(v, len(ids)) for v in f) for f in patch]
        coin.add([places[v] for v in ids], local, of)


def coinmoon():
    fresh()
    sky, coin = Part("sky"), Part("coin")
    sheet(sky, 0.0, "night")
    stars(sky, -0.002, off=[(0, MID, 0.26)])
    # Twenty-two parts wide, with a hole of five. No signs: ears, water and teeth are enough to know it by.
    rim, y, n = 0.90, -0.16, 48
    hole = rim * 5 / 22
    scale = 0.88
    moon(sky, 0, MID, 0.19 * scale, -0.004)
    loops = [[(q * math.cos(2 * math.pi * i / n), py, MID + q * math.sin(2 * math.pi * i / n)) for i in range(n)] for q, py in ((rim, y + 0.05), (rim, y), (rim - 0.05, y - 0.008), (rim - 0.06, y), (hole + 0.05, y), (hole + 0.04, y - 0.008), (hole, y), (hole, y + 0.05))]
    places, faces = kit.rings(loops, False, False)
    coin.add(places, faces, "coin")
    for i in range(12):
        a = 30 * i
        bent(coin, 0, MID, hole + 0.055, hole + 0.115, a - 7, a + 7, y - 0.003, "coin-deep", 2)
    for k in range(4):
        z = MID - 0.47 - 0.075 * k
        half = math.sqrt((rim - 0.10) ** 2 - (z - MID) ** 2)
        bar(coin, (-half, z), (half, z), 0.016, y - 0.003, "coin-deep")
    stem = arc(-0.10, MID + 0.02, 0.62, 176, 60, 12)
    for a, b in zip(stem, stem[1:]):
        bar(coin, a, b, 0.014, y - 0.003, "coin-deep")
    for i in range(3, 12):
        px, pz = stem[i]
        for s in (-1, 1):
            a = math.radians(176 - 116 * i / 12 - 90 + s * 32)
            cx, cz = px + 0.050 * math.cos(a), pz + 0.050 * math.sin(a)
            flat(coin, [(cx + 0.042 * math.cos(t) * math.cos(a) - 0.016 * math.sin(t) * math.sin(a), cz + 0.042 * math.cos(t) * math.sin(a) + 0.016 * math.sin(t) * math.cos(a)) for t in (2 * math.pi * j / 7 for j in range(7))], y - 0.003, "coin-deep")
    for p in coin.places:
        p.x *= scale
        p.z = MID + (p.z - MID) * scale
    mm = rim * scale / 11
    pinching(coin, mm, y - 0.008, True)
    pinching(coin, mm, y + 0.05, False)
    done("coinmoon", [framed(), cut(coin)], [sky])


# --- the way to the moon, in moons and in Earths ---
# Where it begins, how long it is, and how many lie on it.
BEGINS, WAY, MOONS, EARTHS = -1.55, 2.9, 110, 30
# How large the hole of the coin is on the board, of the moon there.
NEARER = 0.34
# And a ball between the coin and the moon.
BETWEEN = 0.66


def moonrow():
    fresh()
    sky, ends = Part("sky"), Part("ends")
    sheet(sky, 0.0, "night")
    stars(sky, -0.002, 22, off=[(-1.2, MID, 0.75), (0, MID, 0.75), (1.0, MID, 0.75)])
    moon(ends, 1.57, MID, 0.15, -0.004, n=30, many=5)
    # (Both rows are as long as each other: that is to be seen.)
    for x in (BEGINS, BEGINS + WAY):
        bar(ends, (x, 0.42), (x, 1.58), 0.012, -0.004, "gold-line")
    ten, three = Part("ten-0"), Part("three-0")
    small, large = WAY / MOONS, WAY / EARTHS
    for i in range(10):
        disc(ten, (i + 0.5) * small, 0, small * 0.46, -0.006, "moon", 10)
    for i in range(3):
        disc(three, (i + 0.5) * large, 0, large * 0.47, -0.006, "sea-lit", 20)
        land(three, (i + 0.5) * large, 0, large * 0.47, -0.007, "land-lit", 3)
    # From beside: an eye, a coin that it looks through, and the moon behind it; as many holes lie on the way to the coin as moons on the way to the moon.
    beside, hole, full = Part("beside"), Part("hole-0"), Part("full-0")
    high, near, far = 1.42, WAY / 10 * NEARER, WAY / 10
    coin = BEGINS + 10 * near
    for s in (-1, 1):
        bar(beside, (BEGINS, high), (BEGINS + WAY, high + s * far / 2), 0.010, -0.004, "gold-line")
        bar(beside, (coin, high + s * near / 2), (coin, high + s * near * 2.2), 0.046, -0.008, "coin")
    moon(beside, BEGINS + WAY, high, far / 2, -0.006, n=30, many=5)
    disc(beside, BEGINS - 0.02, high, 0.075, -0.010, "white", 20)
    disc(beside, BEGINS + 0.018, high, 0.036, -0.011, "mark", 14)
    for x, low in ((BEGINS, 0.30), (coin, 0.88), (BEGINS + WAY, 0.30)):
        bar(beside, (x, low), (x, high - (0.09 if x == BEGINS else 0.30 if x == coin else 0.17)), 0.007, -0.003, "sunlit")
    bent(hole, near / 2, 0, near * 0.30, near * 0.47, 0, 360, -0.006, "coin", 16)
    # And a ball between them, that fits between the same two lines.
    ball_, each, mid = Part("ball"), Part("each-0"), WAY / 10 * BETWEEN
    disc(ball_, BEGINS + 10 * mid, high, mid / 2, -0.009, "red", 24)
    bar(ball_, (BEGINS + 10 * mid, 0.62), (BEGINS + 10 * mid, high - 0.13), 0.007, -0.003, "sunlit")
    disc(each, mid / 2, 0, mid * 0.47, -0.006, "red", 18)
    disc(full, far / 2, 0, far * 0.47, -0.006, "moon", 24)
    # One of each, beside each other: the moon is taken out of the row before the Earth comes.
    pair, one = Part("pair"), Part("one")
    disc(pair, -0.42, MID, 0.62, -0.006, "sea-lit", 36)
    land(pair, -0.42, MID, 0.62, -0.007, "land-lit", 4)
    moon(one, 0.62, MID, 0.62 * 0.273, -0.012, n=24, many=4)
    rows = [
        ("ten", [move(BEGINS + 10 * i * small, 0, 1.32) for i in range(MOONS // 10)]),
        ("three", [move(BEGINS + 3 * i * large, 0, 0.68) for i in range(EARTHS // 3)]),
        ("hole", [move(BEGINS + i * near, 0, 0.98) for i in range(10)]),
        ("each", [move(BEGINS + i * mid, 0, 0.78) for i in range(10)]),
        ("full", [move(BEGINS + i * far, 0, 0.48) for i in range(10)]),
    ]
    done("moonrow", [framed()], [sky, ends, ten, three, beside, hole, ball_, each, full, pair, one], more=rows)


# --- a piece of ground, flat, and then bent ---
# Metres that a piece is long, how many there are to each side of the middle one, and how high it lies.
LONG, SIDES, GROUND, DEEP, THICK = 0.24, 4, 1.0, 0.44, 0.05
# Where the stick of the northern town stands, and how high both of them are.
NORTH, STICK = -0.66, 0.29


def bentground():
    fresh()
    still = Part("still")
    still.add(*lathe([(0.20, 0), (0.20, 0.018), (0.05, 0.04), (0.022, 0.08), (0.022, GROUND - THICK - 0.02), (0.05, GROUND - THICK - 0.001)], 14), "walnut")
    pieces = {}
    for i in range(-SIDES, SIDES + 1):
        name = "middle" if i == 0 else f"{'north' if i < 0 else 'south'}-{abs(i)}"
        part = pieces[i] = Part(name)
        a, b = (i - 0.5) * LONG, (i + 0.5) * LONG
        # (Where they meet they go a little into each other, so that no gap opens.)
        places, faces = block((LONG + 0.004, DEEP, THICK), ((a + b) / 2, 0, GROUND - THICK / 2), 0)
        part.add(places, faces, "soil")
        of = "sea" if i == -SIDES else ("grass" if i < -1 else "desert")
        part.add([(a - 0.002, -DEEP / 2, GROUND + 0.001), (b + 0.002, -DEEP / 2, GROUND + 0.001), (b + 0.002, DEEP / 2, GROUND + 0.001), (a - 0.002, DEEP / 2, GROUND + 0.001)], [(0, 1, 2, 3)], of)
    # The sticks, before the houses of their towns; the northern one has a tall light by the sea.
    for i, x in ((0, 0.0), (-3, NORTH)):
        pieces[i].add(*lathe([(0.013, 0), (0.013, STICK - 0.014), (0.003, STICK)], 8), "red", move(x, -0.12, GROUND))
    for i, x, y, w, h in ((0, -0.066, 0.10, 0.07, 0.07), (0, 0.030, 0.13, 0.09, 0.05), (-3, -0.80, 0.12, 0.06, 0.09), (-3, -0.71, 0.14, 0.08, 0.06), (-3, -0.655, 0.09, 0.05, 0.05)):
        pieces[i].add(*block((w, 0.07, h), (x, y, GROUND + h / 2 - 0.002), 0.004), "limestone")
    pieces[-3].add(*lathe([(0.026, 0), (0.022, 0.10), (0.015, 0.104), (0.013, 0.16), (0.018, 0.166), (0.002, 0.19)], 8), "limestone", move(-0.80, 0.02, GROUND))
    trunk = [(0.085, 0.02, GROUND), (0.090, 0.02, GROUND + 0.06), (0.084, 0.02, GROUND + 0.11)]
    pieces[0].add(*tube(trunk, 0.006, 5), "walnut")
    for k in range(6):
        a = math.pi * k / 3
        tip = (0.084 + 0.05 * math.cos(a), 0.02 + 0.05 * math.sin(a), GROUND + 0.095)
        pieces[0].add([(0.084 - 0.010 * math.sin(a), 0.02 + 0.010 * math.cos(a), GROUND + 0.112), tip, (0.084 + 0.010 * math.sin(a), 0.02 - 0.010 * math.cos(a), GROUND + 0.112)], [(0, 1, 2), (2, 1, 0)], "grass")
    # What the northern stick throws once its ground slopes.
    shade = Part("shade")
    long = STICK * math.tan(math.radians(30))
    shade.add([(NORTH - long, -0.145, GROUND + 0.003), (NORTH, -0.145, GROUND + 0.003), (NORTH, -0.095, GROUND + 0.003), (NORTH - long, -0.095, GROUND + 0.003)], [(0, 1, 2, 3)], "umbra")
    # Light from straight above, everywhere the same way.
    rays = Part("rays")
    for k in range(-4, 5):
        x = 0.0 if k == 0 else (NORTH if k == -3 else 0.24 * k)
        flat(rays, [(x - 0.006, 1.66), (x + 0.006, 1.66), (x + 0.006, 1.98), (x - 0.006, 1.98)], -0.10, "sun")
        flat(rays, [(x, 1.58), (x + 0.028, 1.665), (x - 0.028, 1.665)], -0.10, "sun")
    done("bentground", [still, *pieces.values()], [shade, rays], far=0.06, least=0.7)


# --- a sundial like a bowl ---
BOWL, TOP = 0.20, 0.26
# So far over the bowl is the round in the file, to be seen; before that it is down in it.
OUT = 0.245
FIFTIETH = 7.2


def bowldial():
    fresh()
    still, lines = Part("still"), Part("lines")
    half, n, m = 0.255, 32, 8
    still.add(*kit.boxy([(0, 0.40, 0.40), (0.035, 0.42, 0.42), (0.05, 2 * half, 2 * half)], 0.012, 1, True, False), "limestone")
    # Its top, from the square to the round, and the bowl itself, seen from within.
    outer = kit.rounded(2 * half, 2 * half, 0.012, 1)
    still.add(*kit.rings([[(x, y, 0.05) for x, y in outer], [(x, y, TOP) for x, y in outer]], False, False), "limestone")
    # (The corners of the square are among these.)
    turns = [2 * math.pi * i / n for i in range(n)]
    ring = [(BOWL * math.cos(a), BOWL * math.sin(a), TOP) for a in turns]
    edge = [(half * math.cos(a) / max(abs(math.cos(a)), abs(math.sin(a))), half * math.sin(a) / max(abs(math.cos(a)), abs(math.sin(a))), TOP) for a in turns]
    still.add(*kit.rings([edge, ring], False, False), "limestone")
    loops = [[(BOWL * math.cos(b) * math.cos(a), BOWL * math.cos(b) * math.sin(a), TOP - BOWL * math.sin(b)) for a in turns] for b in (math.pi / 2 * k / m for k in range(m))]
    places, faces = kit.rings(loops, False, False)
    count = len(turns)
    places.append((0, 0, TOP - BOWL))
    faces += [((m - 1) * count + i, (m - 1) * count + (i + 1) % count, len(places) - 1) for i in range(count)]
    still.add(places, faces, "limestone-deep")

    def along(part, turn, a, b, wide, of, up, steps=10):
        """A strip on the skin of the bowl, in the upright plane that is turned so far: from its lowest place, degrees up one side."""
        r = BOWL - up
        to = move(0, 0, TOP) @ turned(turn)
        rows = [(math.sin(t) * -r, -math.cos(t) * r) for t in (math.radians(a + (b - a) * i / steps) for i in range(steps + 1))]
        spots = [(x, s * wide / 2, z) for x, z in rows for s in (-1, 1)]
        part.add(spots, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(steps)], of, to)

    for turn in (0, 30, 60, 90, 120, 150):
        along(lines, turn, -86, 86, 0.0024, "limestone", 0.0016, 18)
    # The pointer: its tip is the middle of the round.
    still.add(*lathe([(0.0055, TOP - BOWL - 0.002), (0.0045, TOP - 0.012), (0.0008, TOP)], 8), "bronze")
    # Its shadow, in pieces of a fiftieth of the round each: the later ones lie under the first by noon.
    shades = [Part(f"shade-{i}") for i in range(3)]
    for i, part in enumerate(shades):
        along(part, 0, FIFTIETH * i, FIFTIETH * (i + 1), 0.0150, "ink", 0.0032 - 0.0004 * i, 3)
    # All of the round, in fifty pieces, of which the shadow is one.
    circle, one = Part("circle"), Part("one")
    for k in range(50):
        a, b = -90 - FIFTIETH * (k + 0.94), -90 - FIFTIETH * (k + 0.06)
        low, high = BOWL - 0.024, BOWL - 0.004
        p, q = arc(0, TOP + OUT, low, a, b, 2), arc(0, TOP + OUT, high, a, b, 2)
        where = one if k == 0 else circle
        # (From before and from behind.)
        for y in (-0.004, 0.004):
            for i in range(2):
                face = [q[i], q[i + 1], p[i + 1], p[i]]
                where.add([(x, y, z) for x, z in face], [(0, 1, 2, 3) if y < 0 else (3, 2, 1, 0)], "red" if k == 0 else ("gold-line" if k % 2 else "white"))
    done("bowldial", [still], [lines, *shades, circle, one], far=0.16, least=0.6)


# --- the Earth, in fifty pieces ---
WHEEL, CENTRE = 0.84, 1.0


def slices(part, many, thick=0.05):
    """So many fiftieths beside each other, from straight up with the clock: ground at their edge."""
    for k in range(many):
        a, b = 90 - FIFTIETH * (k + 0.03), 90 - FIFTIETH * (k + 0.97)
        light = k % 2 == 0
        for low, high, of in ((0.02, WHEEL - 0.10, "sheet" if light else "sheet-deep"), (WHEEL - 0.10, WHEEL, "grass" if light else "land")):
            p, q, r, s = arc(0, CENTRE, low, a, a, 1)[0], arc(0, CENTRE, high, a, a, 1)[0], arc(0, CENTRE, high, b, b, 1)[0], arc(0, CENTRE, low, b, b, 1)[0]
            y = -thick / 2
            places = [(x, y, z) for x, z in (p, s, r, q)] + [(x, -y, z) for x, z in (p, s, r, q)]
            faces = [(0, 1, 2, 3), (7, 6, 5, 4)]
            if high == WHEEL:
                faces.append((3, 2, 6, 7))
            part.add(places, faces, of)


def fiftieths():
    fresh()
    still, one, five = Part("still"), Part("one-0"), Part("five-0")
    # What it is put into, piece by piece.
    still.add(*block((0.90, 0.34, 0.05), (0, 0.02, 0.025), 0.008), "walnut")
    still.add(*block((0.10, 0.05, 1.0), (0, 0.075, 0.52), 0.008), "walnut")
    outline = Part("outline")
    bent(outline, 0, CENTRE, WHEEL - 0.004, WHEEL + 0.006, 0, 360, 0.030, "white", 60)
    slices(one, 1)
    slices(five, 5)
    # Two sticks where the first piece begins and ends, and what lies between them.
    towns = Part("towns")
    for a in (90, 90 - FIFTIETH):
        towns.add(*lathe([(0.008, 0), (0.008, 0.10), (0.002, 0.108)], 7), "red", move(0, 0, CENTRE) @ turned(90 - a, "Y") @ move(0, 0, WHEEL - 0.002))
    span = Part("span")
    bent(span, 0, CENTRE, WHEEL + 0.045, WHEEL + 0.060, 90 - FIFTIETH, 90, -0.030, "gold-line", 3)

    # How wide it is, and the same three times round its edge, which leaves a little.
    width = Part("width")
    bar(width, (-WHEEL, CENTRE), (WHEEL, CENTRE), 0.050, -0.031, "red")
    laid = []
    for k in range(3):
        laid.append(Part(f"laid-{k}"))
        bent(laid[k], 0, CENTRE, WHEEL + 0.015, WHEEL + 0.065, 90 - math.degrees(2 * (k + 0.985)), 90 - math.degrees(2 * (k + 0.015)), -0.031, "red", 16)

    def round_(k):
        # (With the clock, as it is seen from before.)
        return move(0, 0, CENTRE) @ turned(FIFTIETH * k, "Y") @ move(0, 0, -CENTRE)

    done("fiftieths", [still, one, five, towns], [outline, span, width, *laid], far=0.05, least=0.75, more=[("one", [round_(k) for k in range(5)]), ("five", [round_(5 * k) for k in range(1, 10)])])


# --- how far away the moon is ---
# How wide the Earth is, where it is, and how high: all else is in as many Earths from it.
GLOBE, FIRST, UP = 0.20, -4.10, 1.95
# Degrees up and down from its middle at which the two lines leave the Earth: so wide that they are seen to be two.
LEAVES = 60


def moonreach():
    fresh()
    still, earth, lune, globe, foot = Part("still"), Part("earth"), Part("moon"), Part("globe-0"), Part("foot")
    ring = Part("ring")
    r = GLOBE / 2
    for z, wide in ((0, 1),):
        still.add(*lathe([(0.13, z), (0.13, z + 0.014), (0.012, z + 0.03), (0.009, UP - r)], 12), "walnut", move(FIRST))
    work = sys.argv[sys.argv.index("--") + 1]
    with open(os.path.join(work, "moonreach.json")) as file:
        globes = json.load(file)
    ratio = globes.pop("ratio")

    def sphere(part, radius, centre):
        model = globes[part.name]
        n = model["n"]
        _, faces = ball(1, n=n, m=n//2)
        part.add(model["points"], faces, "white", Matrix.Translation(centre) @ Matrix.Scale(radius, 4))

    sphere(earth, r, (FIRST, 0, UP))
    # (Where it is in the file it is thirty Earths away, as it is.)
    at = FIRST + 30 * GLOBE
    sphere(lune, r * ratio, (at, 0, UP))
    # (It is so small that a ring has to say where it is.)
    bent(ring, at, UP, 0.085, 0.105, 0, 360, 0.0, "gold-line", 24)
    foot.add(*lathe([(0.10, 0), (0.10, 0.012), (0.010, 0.024), (0.006, UP - r * ratio)], 10), "walnut", move(at))
    # From two places on the Earth to the moon.
    lines = [Part("upper"), Part("lower")]
    for part, s in zip(lines, (1, -1)):
        a = Vector((FIRST + r * math.cos(math.radians(LEAVES)), 0, UP + s * r * math.sin(math.radians(LEAVES))))
        part.add(*tube([a, Vector((at, 0, UP))], 0.018, 5), "glow-lit")
        earth.add(*ball(0.026, a, n=8, m=5), "glow-lit")
    sphere(globe, r * 0.97, (0, 0, 0))
    # Between how many Earths it was found to be, the first time and the second.
    spans = []
    for name, low, high, z, of in (("first", 35.5, 41.5, UP + 0.30, "gold-line"), ("second", 31, 36.33, UP + 0.20, "found-again")):
        part = Part(name)
        a, b = FIRST + low * GLOBE, FIRST + high * GLOBE
        flat(part, [(a, z - 0.034), (b, z - 0.034), (b, z + 0.034), (a, z + 0.034)], 0, of)
        spans.append(part)
    done("moonreach", [still, foot, *lines], [earth, lune, ring, globe, *spans], far=0.03, least=0.8, globes=globes, more=[("globe", [move(FIRST + (i + 1) * GLOBE, 0, UP) for i in range(38)])])
