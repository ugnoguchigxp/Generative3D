"""What the wind turns and what the water turns: a Dutch mill of a brick foot, boards and a thatched cap, and a wooden
wheel that a flume fills from above, beside its hut."""
import math

from mathutils import Quaternion, Vector

from common import Part, Thing, bar, block, boxy, curve, hollow, hoop, lathe, rings, rx, ry, rz, slab, to, tube, turns


def sail():
    """One of the four, which points up; its middle is where all of them cross. It goes to the left."""
    it = Part("sail")
    it.add(*rings([[(-w, -d, z), (w, -d, z), (w, d, z), (-w, d, z)] for z, w, d in ((-0.35, 0.17, 0.17), (3, 0.15, 0.14), (10.4, 0.07, 0.06))]), "oak-deep")
    set_ = to(0, 0.05, 0) @ rz(-14)
    for k in range(15):
        z = 1.7 + k * 0.61
        it.add(*block((2.24, 0.05, 0.06), (0.82, 0, z)), "weathered", set_)
    for x in (0.72, 1.34, 1.92):
        it.add(*block((0.06, 0.06, 8.66), (x, 0.02, 5.97)), "weathered", set_)
    it.add(*block((0.34, 0.03, 8.6), (-0.24, -0.02, 5.95)), "limewash", set_)
    # The cloth, reefed at its foot, bellies a little away from the wind.
    rows = []
    for k in range(7):
        z = 3.0 + k * 1.2
        rows.append([(x, 0.05 + 0.10 * math.sin(math.pi * (x - 0.08) / 1.86) * math.sin(math.pi * (k + 0.5) / 7), z) for x in (0.08, 0.55, 1.0, 1.5, 1.94)])
    places = [p for row in rows for p in row]
    faces = [(k * 5 + i, k * 5 + i + 1, k * 5 + i + 6, k * 5 + i + 5) for k in range(6) for i in range(4)]
    n = len(places)
    it.add(places + [(x, y + 0.012, z) for x, y, z in places], faces + [tuple(n + i for i in reversed(f)) for f in faces], "canvas", set_)
    return it


def windmill():
    mill = Thing("windmill")
    still = Part("windmill")
    flat = rz(22.5)
    still.add(*lathe([(4.05, 0), (4.0, 0.25), (3.78, 0.32), (3.56, 2.3)], 8), "brick", flat)
    still.add(*lathe([(3.72, 2.3), (3.72, 2.46), (3.4, 2.5)], 8), "ashlar", flat)
    body = [(3.34, 2.46), (3.02, 4.6), (2.72, 7.0), (2.46, 9.4), (2.3, 11.2)]
    still.add(*lathe(body, 8), "weathered-deep", flat)
    # Its corners are boarded over, and its boards lap.
    for k in range(8):
        a = math.radians(22.5 + 45 * k)
        line = [(math.cos(a) * r * 1.004, math.sin(a) * r * 1.004, z) for r, z in body]
        still.add(*tube(line, 0.10, 4), "limewash")
    for z, r in ((4.0, 3.115), (5.6, 2.9), (7.2, 2.7), (8.8, 2.53), (10.3, 2.385)):
        still.add(*hollow([(r - 0.03, z), (r + 0.045, z), (r + 0.01, z + 0.10)], 8), "weathered", flat)
    still.add(*lathe([(2.3, 11.1), (2.55, 11.2), (2.55, 11.42), (2.2, 11.5)], 16), "limewash")
    # Openings: on the flat before one, and on those beside it.
    for turn, z, r in ((0, 5.9, 2.66), (0, 9.0, 2.33), (90, 7.4, 2.49), (-90, 7.4, 2.49), (180, 5.9, 2.66)):
        lean = to(0, 0, z) @ rz(turn) @ to(0, -r, 0) @ rx(-7)
        still.add(*block((0.86, 0.14, 1.12)), "limewash", lean)
        still.add(*block((0.66, 0.05, 0.92), (0, -0.06, 0)), "pane", lean)
        still.add(*block((0.05, 0.05, 0.92), (0, -0.075, 0)), "limewash", lean)
        still.add(*block((0.66, 0.05, 0.05), (0, -0.075, 0)), "limewash", lean)
    door = to(0, -3.49, 0) @ rx(-5)
    still.add(*block((1.5, 0.3, 2.2), (0, 0, 1.1)), "ashlar", door)
    still.add(*block((1.14, 0.08, 1.96), (0, -0.14, 0.98)), "moss-paint", door)
    still.add(*block((2.0, 0.7, 0.16), (0, -0.45, 0.08), 0.02), "ashlar-deep", door)
    # The cap, a boat turned over, with its beam at the back and the poles that turn it to the wind.
    loops = []
    for z, w, front, back in ((11.42, 2.3, 2.7, 2.7), (11.75, 2.46, 2.95, 2.95), (12.5, 2.2, 2.85, 2.7), (13.25, 1.5, 2.6, 2.1), (13.75, 0.7, 2.3, 1.5), (13.92, 0.16, 2.1, 1.2)):
        loop = []
        for k in range(16):
            a = 2 * math.pi * k / 16
            c, s = math.cos(a), math.sin(a)
            loop.append((w * math.copysign(abs(c) ** 0.8, c), (back if s > 0 else front) * math.copysign(abs(s) ** 0.8, s), z))
        loops.append(loop)
    still.add(*rings(loops), "thatch")
    still.add(*block((1.5, 0.12, 1.5), (0, -2.86, 12.35)), "moss-paint")
    foot = (0, 6.3, 0.9)
    for x in (-1, 1):
        still.add(*bar((2.5 * x, 0.6, 11.45), (0.25 * x, 6.0, 1.4), 0.16, 0.16), "limewash")
        still.add(*bar((1.5 * x, 2.6, 11.5), (0.12 * x, 6.1, 1.2), 0.14, 0.14), "limewash")
    still.add(*bar((0, 2.7, 11.6), foot, 0.26, 0.26), "limewash")
    still.add(*bar((-2.7, 0.6, 11.45), (2.7, 0.6, 11.45), 0.2, 0.2), "oak-deep")
    still.add(*hoop(0.5, 0.6, -0.05, 0.05, 12), "oak", to(0, 6.32, 1.35) @ rx(90))
    for k in range(3):
        still.add(*block((1.3, 0.05, 0.06)), "oak", to(0, 6.32, 1.35) @ ry(60 * k))
    still.add(*block((0.3, 0.3, 1.0), (0, 6.3, 0.5)), "oak-deep")
    lean = Quaternion((1, 0, 0), math.radians(-8))
    hub = Vector((0, -3.72, 12.38))
    still.add(*tube([hub + lean @ Vector((0, 1.6, 0)), hub + lean @ Vector((0, 0.1, 0))], 0.24, 10), "ironwork-deep")
    mill.piece(still)
    cross = Part("sails")
    cross.add(*block((0.62, 0.66, 0.62), (0, 0, 0), 0.06), "ironwork-deep")
    cross.add(*lathe([(0.2, 0), (0.17, 0.14), (0.05, 0.2)], 8), "ironwork", to(0, -0.32, 0) @ rx(90))
    mill.piece(cross, hub, lean)
    mill.piece(sail(), inside="sails", copies=[Quaternion((0, 1, 0), math.pi / 2 * k) for k in (1, 2, 3)])
    mill.clip("turn", 8, [("sails", "rotation", turns((0, -1, 0), lean))])
    mill.write(far=0.9)


def waterwheel():
    mill = Thing("waterwheel")
    middle = Vector((0, 0, 2.25))
    out, inside, half = 2.0, 1.62, 0.42
    wheel = Part("wheel")
    lying = rx(90)
    for y in (-half, half):
        wheel.add(*hoop(inside, out, -0.035, 0.035, 24), "oak", to(0, y, 0) @ lying)
        for k in range(4):
            wheel.add(*block((2 * inside + 0.1, 0.07, 0.13)), "oak-deep", to(0, y * 0.98, 0) @ ry(45 * k + (3 if y > 0 else 0)))
    wheel.add(*hollow([(inside + 0.02, half), (inside + 0.02, -half)], 24), "weathered", lying)
    wheel.add(*hollow([(inside + 0.05, -half), (inside + 0.05, half)], 24), "weathered-deep", lying)
    # It is filled just past its top and goes down on the right: the buckets are open to where they come from.
    for k in range(20):
        a = 2 * math.pi * k / 20
        c, s = math.cos(a), math.sin(a)
        c2, s2 = math.cos(a + 0.2), math.sin(a + 0.2)
        low, high = Vector((c * (inside + 0.04), 0, s * (inside + 0.04))), Vector((c2 * (out - 0.03), 0, s2 * (out - 0.03)))
        wheel.add(*bar(low, high, 2 * half - 0.05, 0.035, up=(-s, 0, c)), "weathered")
    wheel.add(*lathe([(0.15, -1.15), (0.17, -1.1), (0.17, 1.1), (0.15, 1.15)], 10), "oak-deep", lying)
    for y in (-0.62, -0.3, 0.3, 0.62):
        wheel.add(*hollow([(0.165, y - 0.05), (0.19, y - 0.05), (0.19, y + 0.05), (0.165, y + 0.05)], 10), "ironwork", lying)
    mill.piece(wheel, middle)
    still = Part("waterwheel")
    # What carries it before, a trestle on two stones; behind, the wall of the hut.
    for x in (-0.55, 0.55):
        still.add(*bar((x * 1.5, -0.98, 0.3), (x * 0.36, -0.98, 2.1), 0.17, 0.17, (0, 1, 0)), "oak-deep")
        still.add(*block((0.5, 0.5, 0.34), (x * 1.55, -0.98, 0.17), 0.05), "ashlar")
    still.add(*block((0.95, 0.24, 0.2), (0, -0.98, 2.0), 0.02), "oak-deep")
    still.add(*block((1.1, 0.11, 0.11), (0, -0.98, 1.0)), "oak")
    for y in (-0.62, 0.62):
        for k in range(6):
            still.add(*block((0.92, 0.26, 0.24 + 0.05 * (k % 2)), (-2.4 + k * 0.96, y, 0.13), 0.04), "ashlar" if k % 2 else "ashlar-deep")
    # The flume comes in on the left over the top, on its two posts.
    for y in (-0.36, 0.36):
        still.add(*block((3.5, 0.06, 0.34), (-1.72, y, 4.62)), "weathered")
    still.add(*block((3.5, 0.72, 0.06), (-1.72, 0, 4.46)), "weathered-deep")
    for x in (-3.2, -2.3):
        still.add(*block((0.16, 1.1, 0.13), (x, 0, 4.37)), "oak-deep")
        for y in (-0.46, 0.46):
            still.add(*block((0.15, 0.15, 4.34), (x, y, 2.17)), "oak-deep")
    still.add(*bar((-3.2, -0.46, 0.9), (-2.3, -0.46, 3.6), 0.09, 0.09, (0, 1, 0)), "oak")
    mill.piece(still)
    hut = Part("hut")
    x0, x1, y0, y1, wall = -1.15, 3.75, 0.95, 4.15, 2.75
    cx, cy, w, d = (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0
    hut.add(*block((w + 0.16, d + 0.16, 0.5), (cx, cy, 0.25), 0.04), "ashlar-deep")
    hut.add(*block((w, d, wall - 0.5), (cx, cy, 0.5 + (wall - 0.5) / 2)), "weathered")
    peak = wall + 1.75
    for x, out_ in ((x0, -1), (x1, 1)):
        hut.add([(x, y0, wall), (x, y1, wall), (x, cy, peak + 0.2)], [(0, 1, 2) if out_ > 0 else (2, 1, 0)], "weathered-deep")
    for k in range(11):
        x = x0 + w * k / 10
        hut.add(*block((0.07, 0.04, wall - 0.5), (x, y0 - 0.02, 0.5 + (wall - 0.5) / 2)), "oak-deep")
    for y in (y0 + 0.02, cy, y1 - 0.02):
        for x in (x0 - 0.02, x1 + 0.02):
            hut.add(*block((0.05, 0.12, wall - 0.5), (x, y, 0.5 + (wall - 0.5) / 2)), "oak-deep")
    hut.add(*block((0.98, 0.10, 1.86), (2.95, y0 - 0.05, 1.43)), "oak-deep")
    hut.add(*block((0.8, 0.10, 1.72), (2.95, y0 - 0.08, 1.38)), "oak")
    hut.add(*block((0.9, 0.4, 0.2), (2.95, y0 - 0.3, 0.4), 0.03), "ashlar")
    # Thatch: thick, and rounded where it ends.
    for side in (-1, 1):
        eave, top = Vector((0, cy + side * (d / 2 + 0.5), wall - 0.32)), Vector((0, cy, peak + 0.28))
        way = (top - eave).normalized()
        over = Vector((0, side * way.z, abs(way.y)))
        loops = []
        for x in (x0 - 0.45, x0 - 0.38, x1 + 0.38, x1 + 0.45):
            thin = 0.07 if x in (x0 - 0.45, x1 + 0.45) else 0.0
            loop = [eave + over * thin, eave + over * (0.3 - thin) - way * 0.02, eave + over * (0.34 - thin) + way * 0.12, top + over * (0.22 - thin), top - over * (0.12 - thin)]
            loops.append([(x, p.y, p.z) for p in (loop if side < 0 else loop[::-1])])
        hut.add(*rings(loops), "thatch")
    hut.add(*boxy([(peak + 0.16, w + 0.8, 0.62), (peak + 0.42, w + 0.84, 0.5), (peak + 0.52, w + 0.7, 0.2)], 0.1, 2), "thatch-deep", to(cx, cy, 0))
    for k in range(5):
        hut.add(*block((0.09, 0.78, 0.09), (x0 + 0.1 + k * (w - 0.2) / 4, cy, peak + 0.5), 0.02), "oak-deep")
    mill.piece(hut)
    water = Part("water")
    water.add([(-3.45, -0.33, 4.68), (0.03, -0.33, 4.66), (0.03, 0.33, 4.66), (-3.45, 0.33, 4.68)], [(0, 1, 2, 3)], "water")
    fall = curve([Vector((0.03, 0, 4.66)), Vector((0.26, 0, 4.6)), Vector((0.44, 0, 4.36)), Vector((0.5, 0, 4.08))], 3)
    places = [(p.x, y, p.z) for p in fall for y in (-0.33, 0.33)]
    strip = [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(len(fall) - 1)]
    n = len(places)
    water.add(places + [(x - 0.05, y, z - 0.03) for x, y, z in places], strip + [tuple(n + i for i in reversed(f)) for f in strip], "water")
    water.add([(-2.88, -0.52, 0.12), (2.88, -0.52, 0.12), (2.88, 0.52, 0.12), (-2.88, 0.52, 0.12)], [(0, 1, 2, 3)], "water")
    mill.piece(water)
    mill.clip("turn", 9, [("wheel", "rotation", turns((0, 1, 0)))])
    mill.write(far=0.5)
