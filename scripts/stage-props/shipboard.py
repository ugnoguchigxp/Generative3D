"""What is in a ship's cabin in the tale of the Earth that turns: a piece of its side with a window that has shutters, and the
shore behind it (`cabinwindow`); a bottle from which drops fall into another with a narrow neck (`dripper`); and a tub with
fishes (`fishtub`). src/props/modelled/earth.ts says when what goes."""
import math

from mathutils import Matrix

import kit
from kit import Part, ball, block, lathe, tube
from maternity import again
from pendulums import done

# --- the window: how wide and high the piece of the ship's side is, and the hole in it, with its middle ---
SIDE, TALL = 2.40, 2.10
OPEN, HIGH, MID = 1.24, 0.72, 1.28
LAND = MID - 0.13


def shore(name, kind):
    """What stands on the shore, on x = 0: it goes by behind the ship's side."""
    part = Part(name)
    at = Matrix.Translation((0, 0.066, LAND))

    def flat(corners, of, out=0.0):
        # (Against the clock from the front, whichever way they were told.)
        around = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(corners, corners[1:] + corners[:1]))
        part.add([(x, -out, z) for x, z in (corners if around > 0 else corners[::-1])], [tuple(range(len(corners)))], of, at)

    def house(x, wide, high, of, roof="enamel-rust"):
        flat([(x - wide / 2, 0), (x + wide / 2, 0), (x + wide / 2, high), (x - wide / 2, high)], of)
        flat([(x - wide / 2 - 0.012, high), (x + wide / 2 + 0.012, high), (x + wide * 0.30, high + 0.045), (x - wide * 0.30, high + 0.045)], roof, 0.001)
        for k in (-1, 1):
            flat([(x + k * wide / 4 - 0.010, high * 0.45), (x + k * wide / 4 + 0.010, high * 0.45), (x + k * wide / 4 + 0.010, high * 0.75), (x + k * wide / 4 - 0.010, high * 0.75)], "hollow", 0.002)

    def tree(x, wide, high):
        flat([(x - 0.006, 0), (x + 0.006, 0), (x + 0.006, high * 0.3), (x - 0.006, high * 0.3)], "walnut")
        flat([(x + wide / 2 * math.cos(2 * math.pi * i / 10), high * 0.60 + high * 0.40 * math.sin(2 * math.pi * i / 10)) for i in range(10)], "leaf", 0.001)

    if kind == "houses":
        house(-0.09, 0.15, 0.10, "enamel-cream")
        house(0.07, 0.12, 0.14, "stone")
    elif kind == "church":
        house(0.05, 0.16, 0.11, "stone")
        flat([(-0.09, 0), (-0.02, 0), (-0.02, 0.23), (-0.09, 0.23)], "stone", 0.001)
        flat([(-0.10, 0.23), (-0.01, 0.23), (-0.055, 0.32)], "enamel-rust", 0.002)
        flat([(-0.065, 0.16), (-0.045, 0.16), (-0.045, 0.20), (-0.065, 0.20)], "hollow", 0.002)
    elif kind == "trees":
        tree(-0.06, 0.055, 0.17)
        tree(0.0, 0.050, 0.21)
        tree(0.07, 0.10, 0.12)
    else:
        # A boat that lies before the shore.
        flat([(-0.10, -0.050), (0.09, -0.050), (0.12, -0.015), (-0.12, -0.015)], "walnut", 0.006)
        flat([(-0.004, -0.02), (0.004, -0.02), (0.004, 0.20), (-0.004, 0.20)], "walnut", 0.007)
        flat([(0.010, 0.0), (0.085, 0.0), (0.010, 0.18)], "enamel-white", 0.006)
    return part


def cabinwindow():
    kit.fresh()
    kit.STUFFS.update({"sky": ((0.66, 0.74, 0.76), 0.0), "sea": ((0.35, 0.47, 0.50), 0.0), "far": ((0.53, 0.60, 0.56), 0.0), "glow-day": ((1.0, 1.0, 1.0), 0.0)})
    still, beyond, left, right = Part("still"), Part("beyond"), Part("shutter-l"), Part("shutter-r")
    x, low, top = OPEN / 2, MID - HIGH / 2, MID + HIGH / 2
    # Its boards, over and under the hole and to both sides of it.
    def boards(from_, to, a, b, many):
        for i in range(many):
            z, up = a + (b - a) * i / many, (b - a) / many
            still.add(*block((to - from_, 0.050, up - 0.008), ((from_ + to) / 2, 0.012 * (i % 2) * 0.4, z + up / 2)), "walnut")

    boards(-SIDE / 2, SIDE / 2, 0, low, 4)
    boards(-SIDE / 2, SIDE / 2, top, TALL, 2)
    for s in (-1, 1):
        boards(*sorted((s * x, s * SIDE / 2)), low, top, 3)
        # The ribs of the ship, and what frames the hole.
        still.add(*block((0.11, 0.10, TALL), (s * (SIDE / 2 - 0.055), -0.045, TALL / 2), 0.012), "roast-deep")
        still.add(*block((0.07, 0.09, HIGH + 0.14), (s * (x + 0.030), -0.022, MID), 0.010), "pine")
        # (It reaches back to the wall that it stands before.)
        still.add(*block((0.036, 0.23, TALL), (s * (SIDE / 2 - 0.018), 0.140, TALL / 2)), "roast-deep")
    still.add(*block((SIDE, 0.23, 0.03), (0, 0.140, TALL - 0.015)), "roast-deep")
    for z in (low - 0.030, top + 0.030):
        still.add(*block((OPEN + 0.13, 0.09, 0.07), (0, -0.022, z), 0.010), "pine")
    # Its two shutters, each on its hinge.
    for s, leaf in ((-1, left), (1, right)):
        for i in range(3):
            leaf.add(*block((x / 3 - 0.004, 0.022, HIGH - 0.012), (s * x * (2 * i + 1) / 6, -0.034, MID)), "strap")
        for z in (-0.24, 0.24):
            leaf.add(*block((x - 0.05, 0.016, 0.060), (s * x / 2, -0.052, MID + z)), "walnut")
        leaf.add(*ball(0.016, (s * 0.05, -0.066, MID), n=7, m=5), "ink")
    # The sky, the water, and hills far off.
    w, y = OPEN / 2 + 0.16, 0.086
    beyond.add([(-w, y, low - 0.05), (w, y, low - 0.05), (w, y, top + 0.05), (-w, y, top + 0.05)], [(0, 1, 2, 3)], "sky")
    beyond.add([(-w, y - 0.004, low - 0.05), (w, y - 0.004, low - 0.05), (w, y - 0.004, LAND + 0.012), (-w, y - 0.004, LAND + 0.012)], [(0, 1, 2, 3)], "leaf")
    beyond.add([(-w, y - 0.006, low - 0.05), (w, y - 0.006, low - 0.05), (w, y - 0.006, LAND - 0.022), (-w, y - 0.006, LAND - 0.022)], [(0, 1, 2, 3)], "sea")
    hill = Part("hill-0")
    hill.add([(0.30 * math.cos(math.pi * i / 9), 0.079, LAND + 0.13 * math.sin(math.pi * i / 9)) for i in range(10)], [tuple(range(10))], "far")
    ripple = Part("ripple-0")
    ripple.add([(-0.07, 0.074, LAND - 0.10), (0, 0.074, LAND - 0.107), (0.07, 0.074, LAND - 0.10), (0, 0.074, LAND - 0.096)], [(0, 1, 2, 3)], "enamel-white")
    shores = [shore(f"shore-{i}", kind) for i, kind in enumerate(("houses", "church", "trees", "boat"))]
    made = done("cabinwindow", [still, left, right], [beyond, hill, ripple, *shores], far=0.10)
    by = {it.name: it for it in made}
    # (It is day out there, whatever light there is in the cabin.)
    day = kit.stuff("glow-day")
    for name in ("beyond", "hill-0", "ripple-0", *(f"shore-{i}" for i in range(4))):
        by[name].data.materials[0] = day
    # (The same four go by twice: ./earth.ts says where each of them is.)
    for i in range(4):
        again(f"shore-{i + 4}", by[f"shore-{i}"], Matrix())
    for i in range(1, 3):
        again(f"hill-{i}", by["hill-0"], Matrix())
    for i in range(1, 5):
        again(f"ripple-{i}", by["ripple-0"], Matrix.Translation((0, 0, -0.045 if i % 2 else 0.018)))
    kit.told("cabinwindow", made, "cabinwindow")


# --- the bottles: from where a drop falls, and the neck that it falls into ---
FROM, INTO = 0.300, 0.150


def dripper():
    kit.fresh()
    still, drop = Part("still"), Part("drop")
    still.add(*block((0.24, 0.16, 0.022), (0, 0, 0.011), 0.005), "walnut")
    still.add(*block((0.024, 0.024, 0.47), (0.095, 0.045, 0.255), 0.004), "walnut")
    still.add(*block((0.130, 0.020, 0.020), (0.042, 0.045, 0.400), 0.003), "walnut")
    still.add(*tube([(0, 0.045, 0.400), (0, 0.030, 0.400)], 0.006, 6), "iron")
    around = [(0.034 * math.cos(2 * math.pi * i / 14), 0.034 * math.sin(2 * math.pi * i / 14), 0.400) for i in range(14)]
    still.add(*tube(around, 0.0035, 5, closed=True), "iron")
    # One hangs head down, and one stands under it.
    still.add(*lathe([(0.0045, FROM + 0.010), (0.0075, FROM + 0.014), (0.0085, FROM + 0.045), (0.030, FROM + 0.075), (0.033, FROM + 0.095), (0.033, FROM + 0.170), (0.024, FROM + 0.185)], 14), "glass")
    still.add(*lathe([(0.0336, FROM + 0.080), (0.0336, FROM + 0.140)], 14, False, False), "scales")
    still.add(*lathe([(0.040, 0.022), (0.044, 0.030), (0.044, 0.080), (0.034, 0.104), (0.0115, 0.120), (0.0105, INTO - 0.006), (0.0145, INTO)], 16, True, False), "glass")
    still.add(*lathe([(0.0446, 0.032), (0.0446, 0.062)], 16, False, False), "scales")
    drop.add(*lathe([(0.0015, FROM - 0.010), (0.0068, FROM - 0.003), (0.0058, FROM + 0.004), (0.0010, FROM + 0.013)], 8), "enamel-teal")
    kit.told("dripper", done("dripper", [still, drop], far=0.04, least=0.7), "dripper")


# --- the tub ---
def fishtub():
    kit.fresh()
    kit.STUFFS.update({"water": ((0.38, 0.50, 0.52), 0.0)})
    still, one, two, three = Part("still"), Part("fish-0"), Part("fish-1"), Part("fish-2")
    r, high, water = 0.33, 0.34, 0.285
    n = 18
    still.add(*lathe([(r * 0.90, 0), (r, high), (r - 0.022, high), (r - 0.030, water)], n, True, False), "pine")
    still.add(*lathe([(r - 0.026, water), (0.004, water)], n, False, False), "water")
    for z in (0.06, 0.25):
        out = r * (0.90 + 0.10 * z / high) + 0.004
        still.add(*lathe([(out, z), (out + 0.002, z + 0.028)], n, False, False), "iron")

    def fish(part, far, of, back, big=1.0):
        """It swims round against the clock, as seen from above, a little over the water, or nobody would see it."""
        spine = [(0.075, 0.004), (0.058, 0.017), (0.025, 0.024), (-0.015, 0.019), (-0.045, 0.007)]
        rim = [(x, y) for x, y in spine] + [(-0.082, 0.024), (-0.070, 0.0), (-0.082, -0.024)] + [(x, -y) for x, y in reversed(spine)]
        # (Bent as the round is on which it goes.)
        bent = [(far * math.cos(x / far * big) + y * big, far * math.sin(x / far * big)) for x, y in rim]
        part.add([(x, y, water + 0.004) for x, y in bent], [tuple(range(len(bent)))[::-1]], of)
        line = [(far * math.cos(x / far * big), far * math.sin(x / far * big), water + 0.006) for x in (0.055, 0.02, -0.02, -0.05)]
        part.add([(p[0] + d, p[1], p[2]) for p in line for d in (-0.005, 0.005)], [(2 * i + 1, 2 * i, 2 * i + 2, 2 * i + 3) for i in range(3)], back)

    fish(one, 0.20, "salmon", "enamel-rust")
    fish(two, 0.13, "amber", "roast", 0.85)
    fish(three, 0.235, "enamel-white", "salmon", 0.9)
    for part, a in ((two, 130), (three, 215)):
        part.places = [Matrix.Rotation(math.radians(a), 4, "Z") @ p for p in part.places]
    kit.told("fishtub", done("fishtub", [still], [one, two, three], far=0.12), "fishtub")
