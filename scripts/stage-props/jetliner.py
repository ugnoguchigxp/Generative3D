"""An airliner (./jumbo.py) that comes towards whoever watches, over a piece of its runway: with its nose up and its wheels
out (`flies`), or with all of them on the ground, its brakes up, and smoke where they touched it (`lands`). Or alone and
straight ahead (`air`), with what goes by itself in parts of their own: src/props/modelled/flights.ts moves them."""
import math

from mathutils import Matrix, Vector

import jumbo
import kit
from kit import Part, ball, block, lathe, tube

# How far it is turned aside, so that its wings and its tail are seen, and how long it is on a stage.
WAY = 38
LONG = 4.75
SCALE = LONG / jumbo.LONG
# Where the middle of its wheels is, from its nose: there it is lifted, and turned with its nose up.
WHEELS = 1312
# From there: s goes away from whoever watches, y to their left, z up.
LAID = Matrix(((0, -1, 0, 0), (1, 0, 0, 0), (0, 0, 1, 0), (0, 0, 0, 1)))


def built(how):
    if how == "air":
        alone()
        return
    kit.fresh()
    flies = how == "flies"
    # All of it lies along the way the airliner goes, and is turned at the last: numbers that lie in rows take less room.
    way = Matrix.Rotation(math.radians(WAY), 4, "Z")
    over = Matrix.Translation((0, 0.10, 0.62 if flies else 0.036)) @ Matrix.Rotation(math.radians(-5 if flies else 0), 4, "X")
    ground = over.inverted()
    # (Two things in the file: whoever wants the airliner alone takes that.)
    plane, runway = Part("airliner"), Part("runway")
    runway.add(*block((2.70, 5.00, 0.030), (0, 0, 0.015)), "asphalt", ground)
    for s in (-1, 1):
        runway.add(*block((0.07, 4.90, 0.006), (s * 1.24, 0, 0.033)), "enamel-white", ground)
    for i in range(5):
        runway.add(*block((0.09, 0.56, 0.006), (0, -2.05 + i * 1.02, 0.033)), "enamel-white", ground)
    # A sock that shows the wind.
    stands = (way @ over).inverted()
    runway.add(*tube([(1.90, 1.95, 0), (1.90, 1.95, 2.40)], 0.022, 6), "enamel-white", stands)
    for i, of in enumerate(("lantern", "enamel-white", "lantern", "enamel-white")):
        r = lambda k: 0.105 - k * 0.014
        runway.add(*lathe([(r(i), i * 0.11), (r(i + 1), (i + 1) * 0.11)], 10, i == 0, i == 3), of, stands @ Matrix.Translation((1.88, 1.95, 2.28)) @ Matrix.Rotation(math.radians(-99), 4, "Y"))
    to = Matrix.Scale(SCALE, 4) @ LAID @ Matrix.Translation((-WHEELS, 0, 0))
    jumbo.built(plane, to, flies)
    if not flies:
        for side in (-1, 1):
            for s, z, r in ((1480, 34, 32), (1580, 60, 52), (1730, 88, 60)):
                runway.add(*ball(r, (s, side * (150 + (s - 1470) * 0.06), z), (1.25, 1, 0.8), 8, 4), "enamel-white", to)
    objects = [plane.built(46), runway.built(46)]
    kit.opened(objects, far=0.16, steps=8, off=2 * jumbo.OUT * SCALE)
    kit.mixed(objects)
    for made in objects:
        made.matrix_world = way @ over
    kit.told(f"jetliner-{how}", objects, f"jetliner-{how}")


def alone():
    kit.fresh()
    # (An evening's light makes all that is grey brown.)
    kit.STUFFS["smoke"] = ((0.74, 0.87, 1.0), 0.0)
    plane, gear, flaps, shade = Part("airliner"), Part("gear"), Part("flaps"), Part("shade")
    # It stands on its hind wheels, its nose a little up.
    to = Matrix.Rotation(math.radians(-3), 4, "X") @ Matrix.Scale(SCALE, 4) @ LAID @ Matrix.Translation((-WHEELS, 0, 0))
    jumbo.built(plane, to, True, gear, flaps)
    # What it throws on the ground under it.
    flat = Matrix.Scale(SCALE, 4) @ LAID @ Matrix.Translation((-WHEELS, 0, 0))
    half = [(0, 0), (60, 60), (260, 118), (800, 128), (1480, 1180), (1810, 1250), (1950, 1250), (1660, 640), (1500, 128), (2100, 100), (2480, 430), (2660, 430), (2560, 60), (2702, 0)]
    around = [*half, *((s, -y) for s, y in reversed(half[1:-1]))]
    shade.add([(s, y, 0.1) for s, y in around], [tuple(range(len(around)))[::-1]], "cloth-dark", flat)
    puffs = []
    for name, side in (("puff-left", 1), ("puff-right", -1)):
        puff = Part(name)
        for i in range(13):
            # (Lower and smaller where the wheels are, and strewn a little to each side.)
            t = i / 12
            r = 20 + 34 * math.sin(math.pi * min(1, 0.18 + t * 0.9)) + 5 * math.sin(i * 2.4)
            puff.add(*ball(r, (1290 + 330 * t, side * (150 + 34 * math.sin(i * 1.9)), r * 0.82 + 16 * t), (1.3, 1, 0.8), 9, 6), "smoke", flat)
        puffs.append(puff)
    objects = [it.built(46) for it in (plane, gear, flaps, shade, *puffs)]
    # (Its wheels hang down under where it is said to stand: all of it is lifted.)
    low = min(v.co.z for made in objects[:3] for v in made.data.vertices)
    for made in objects[:3]:
        for v in made.data.vertices:
            v.co.z -= low
    kit.opened(objects[:3], far=0.16, steps=8, off=2 * jumbo.OUT * SCALE)
    kit.opened(objects[3:], far=0.05, least=0.8, steps=4)
    kit.mixed(objects, ("paint-", "smoke"))
    kit.told("airliner", objects, "airliner")
