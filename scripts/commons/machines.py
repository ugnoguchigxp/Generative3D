"""Simple machines, to be looked at from before them: a pulley that lifts a weight, and a crank that makes a turn into a
to and fro."""
import math

from mathutils import Quaternion, Vector

from common import Part, Thing, bar, block, curve, hollow, hoop, lathe, rings, rx, ry, rz, to, tube


def spoked(it, inner, outer, half, many, stuff, wide):
    """Spokes about the y axis."""
    for k in range(many):
        a = 2 * math.pi * k / many + 0.2
        c, s = math.cos(a), math.sin(a)
        it.add(*bar((c * inner, 0, s * inner), (c * outer, 0, s * outer), 2 * half, wide, (0, 1, 0)), stuff)


def pulley():
    made = Thing("pulley")
    axle, groove = Vector((0, 0, 0.56)), 0.10
    lying = rx(90)
    sheave = Part("sheave")
    sheave.add(*hollow([(0.082, -0.017), (0.112, -0.017), (0.114, -0.013), (groove, -0.004), (groove, 0.004), (0.114, 0.013), (0.112, 0.017), (0.082, 0.017), (0.082, -0.017)], 28), "oak", lying)
    spoked(sheave, 0.02, 0.085, 0.010, 5, "oak-deep", 0.022)
    sheave.add(*lathe([(0.026, -0.021), (0.028, -0.018), (0.028, 0.018), (0.026, 0.021)], 14), "brassy", lying)
    made.piece(sheave, axle)
    still = Part("pulley")
    # A strap of iron goes over the wheel and holds its pin on both sides.
    line = [(-0.031, -0.045), (-0.031, 0.10), (-0.028, 0.135), (-0.014, 0.150), (0.014, 0.150), (0.028, 0.135), (0.031, 0.10), (0.031, -0.045)]
    loops = []
    for i, (y, z) in enumerate(line):
        a, b = Vector(line[max(i - 1, 0)]), Vector(line[min(i + 1, len(line) - 1)])
        way = (b - a).normalized()
        off = Vector((-way.y, way.x)) * 0.0035
        wide = 0.017 if i in (0, 7) else 0.021
        loops.append([(x, y + k * off.x, axle.z + z + k * off.y) for x, k in ((-wide, -1), (-wide, 1), (wide, 1), (wide, -1))])
    still.add(*rings(loops), "ironwork")
    still.add(*lathe([(0.009, -0.046), (0.011, -0.044), (0.011, 0.044), (0.009, 0.046)], 10), "steely", to(*axle) @ lying)
    for y in (-0.040, 0.040):
        still.add(*lathe([(0.018, -0.005), (0.018, 0.005)], 6), "ironwork-deep", to(0, y, axle.z) @ lying)
    top = axle.z + 0.150
    still.add(*lathe([(0.013, 0), (0.016, 0.006), (0.016, 0.018), (0.010, 0.026)], 10), "ironwork-deep", to(0, 0, top))
    hook = curve([Vector(p) for p in ((0, 0, top + 0.02), (0, 0, top + 0.05), (0.030, 0, top + 0.075), (0.034, 0, top + 0.112), (0.004, 0, top + 0.138), (-0.028, 0, top + 0.118), (-0.036, 0, top + 0.092))], 3)
    still.add(*tube(hook, [0.0085] * (len(hook) - 3) + [0.0075, 0.006, 0.003], 7), "ironwork")
    # The rope where it lies on the wheel: it stays, whatever goes over it.
    r = groove + 0.0065
    still.add(*tube([(r * math.cos(math.pi * k / 14), 0, axle.z + r * math.sin(math.pi * k / 14)) for k in range(15)], 0.0075, 6), "cord")
    made.piece(still)
    # Its two ends hang from there, each about its upper end; to go up is to be shorter.
    down = {"rope-load": (-r, 0.30), "rope-pull": (r, 0.36)}
    for name, (x, long) in down.items():
        rope = Part(name)
        rope.add(*tube([(0, 0, 0.002), (0, 0, -long)], 0.0075, 6), "cord")
        made.piece(rope, (x, 0, axle.z))
    load = Part("load")
    load.add(*tube(curve([Vector(p) for p in ((0, 0, 0.004), (0.004, 0, -0.012), (0.018, 0, -0.026), (0.010, 0, -0.045), (-0.010, 0, -0.045), (-0.018, 0, -0.026), (-0.004, 0, -0.012), (0, 0, 0.004))], 2), 0.0045, 6), "ironwork")
    load.add(*lathe([(0.046, -0.190), (0.052, -0.184), (0.052, -0.092), (0.046, -0.082), (0.016, -0.074), (0.012, -0.050), (0.006, -0.044)], 16), "ironwork-deep")
    load.add(*hollow([(0.0525, -0.150), (0.0535, -0.150), (0.0535, -0.128), (0.0525, -0.128)], 16), "brassy-deep")
    made.piece(load, (-r, 0, axle.z - 0.30))
    pull = Part("pull")
    pull.add(*ball_knot(), "cord")
    made.piece(pull, (r, 0, axle.z - 0.36))
    steps = 16
    rise = [0.14 * (0.5 - 0.5 * math.cos(2 * math.pi * k / steps)) for k in range(steps + 1)]
    made.clip("haul", 5, [
        ("sheave", "rotation", [Quaternion((0, 1, 0), h / groove) for h in rise]),
        ("load", "translation", [(-r, 0, axle.z - 0.30 + h) for h in rise]),
        ("rope-load", "scale", [(1, 1, (0.30 - h) / 0.30) for h in rise]),
        ("pull", "translation", [(r, 0, axle.z - 0.36 - h) for h in rise]),
        ("rope-pull", "scale", [(1, 1, (0.36 + h) / 0.36) for h in rise]),
    ])
    made.write(far=0.03)


def ball_knot():
    return lathe([(0.008, 0.006), (0.016, -0.002), (0.017, -0.014), (0.010, -0.024), (0.013, -0.050), (0.004, -0.054)], 8)


def crank():
    made = Thing("crank")
    middle, throw, long = Vector((-0.17, 0, 0.215)), 0.062, 0.235
    lying = rx(90)
    still = Part("crank")
    still.add(*block((0.66, 0.24, 0.036), (0.02, 0, 0.018), 0.006), "oak")
    for x in (-0.27, 0.31):
        still.add(*block((0.05, 0.25, 0.012), (x, 0, 0.040), 0.003), "oak-deep")
    # Two bearings carry the shaft.
    for y in (0.028, 0.088):
        loop = [(-0.052, 0.036), (0.052, 0.036), (0.030, 0.205), (0.022, 0.236), (0, 0.247), (-0.022, 0.236), (-0.030, 0.205)]
        still.add(*rings([[(middle.x + x, y + dy, z) for x, z in loop] for dy in (0.009, -0.009)]), "moss-paint")
        still.add(*lathe([(0.017, -0.012), (0.017, 0.012)], 12), "brassy", to(middle.x, y, middle.z) @ lying)
    # The cylinder is cut open towards those who watch: red where it is cut, bright inside.
    bore, thick, x0, x1 = 0.036, 0.007, 0.088, 0.31
    turn = [math.radians(-38 + 256 * k / 14) for k in range(15)]
    arc = lambda r, x: [(x, r * math.sin(a), middle.z + r * math.cos(a)) for a in turn]
    for r, stuff, back in ((bore + thick, "ironwork", False), (bore, "steely", True)):
        places = arc(r, x0) + arc(r, x1)
        faces = [(k, k + 15, k + 16, k + 1) for k in range(14)]
        still.add(places, [f[::-1] for f in faces] if back else faces, stuff)
    for k in (0, 14):
        four = [arc(r, x)[k] for r, x in ((bore, x0), (bore + thick, x0), (bore + thick, x1), (bore, x1))]
        still.add(four, [(0, 1, 2, 3) if k else (3, 2, 1, 0)], "oxblood")
    ring = arc(bore, x0) + arc(bore + thick, x0)
    still.add(ring, [(k, k + 15, k + 16, k + 1) for k in range(14)], "oxblood")
    still.add(*lathe([(bore + thick, 0), (bore + thick, 0.008)], 20), "ironwork-deep", to(x1, 0, middle.z) @ ry(90))
    for x in (0.145, 0.285):
        still.add(*block((0.022, 0.07, middle.z - bore - 0.036), (x, 0.004, (middle.z - bore + 0.036) / 2 - 0.002), 0.003), "moss-paint")
    made.piece(still)
    wheel = Part("wheel")
    wheel.add(*hoop(0.098, 0.118, -0.009, 0.009, 32), "ironwork", lying)
    spoked(wheel, 0.015, 0.102, 0.006, 6, "ironwork", 0.013)
    wheel.add(*lathe([(0.024, -0.012), (0.026, -0.009), (0.026, 0.009), (0.024, 0.012)], 14), "ironwork-deep", lying)
    wheel.add(*lathe([(0.0085, -0.130), (0.0085, 0.016)], 10), "steely", lying)
    # The pin stands out before it, on a cheek of its own.
    loop = [(-0.020, -0.022), (0.020, -0.022), (0.017, throw + 0.008), (0, throw + 0.018), (-0.017, throw + 0.008)]
    wheel.add(*rings([[(z, y, -x) for x, z in loop] for y in (-0.009, -0.018)]), "brassy")
    wheel.add(*lathe([(0.0075, 0), (0.0075, 0.030), (0.0115, 0.031), (0.0115, 0.036)], 10), "steely", to(throw, -0.017, 0) @ lying)
    # A handle behind, to turn it by hand.
    wheel.add(*bar((0, 0.126, 0), (-0.075, 0.126, 0), 0.010, 0.018, (0, 1, 0)), "ironwork-deep")
    wheel.add(*lathe([(0.008, 0), (0.012, 0.006), (0.014, 0.030), (0.011, 0.056), (0.006, 0.060)], 10), "beech", to(-0.075, 0.130, 0) @ rx(-90))
    start = math.radians(52)
    spin = lambda a: Quaternion((0, 1, 0), -a)
    made.piece(wheel, middle, spin(start))
    y = -0.034
    rod = Part("rod")
    rod.add(*rings([[(x, dy, z) for x, z in ((0.012, -0.0075), (long - 0.010, -0.0055), (long - 0.010, 0.0055), (0.012, 0.0075))] for dy in (0.004, -0.004)]), "steely")
    for x, r in ((0, 0.0165), (long, 0.0125)):
        rod.add(*hoop(0.0076, r, -0.0065, 0.0065, 14), "steely", to(x, 0, 0) @ lying)
    piston = Part("piston")
    side = ry(90)
    piston.add(*lathe([(bore - 0.004, 0.096), (bore - 0.0015, 0.099), (bore - 0.0015, 0.152), (bore - 0.004, 0.155)], 18), "brassy", side)
    piston.add(*lathe([(0.008, -0.010), (0.008, 0.098)], 10), "steely", side)
    for x in (0.112, 0.138):
        piston.add(*hollow([(bore - 0.002, x - 0.003), (bore - 0.0006, x - 0.003), (bore - 0.0006, x + 0.003), (bore - 0.002, x + 0.003)], 18), "ironwork-deep", side)
    # A block at its end reaches out to the other rod, which goes before its middle.
    piston.add(*block((0.030, 0.034, 0.024), (0.0, y / 2 + 0.006, 0), 0.003), "brassy-deep")
    piston.add(*lathe([(0.0072, -0.008), (0.0072, 0.022)], 10), "ironwork-deep", to(0, y, 0) @ lying)

    def at(a):
        pin = Vector((middle.x + throw * math.cos(a), y, middle.z + throw * math.sin(a)))
        fall = math.asin((pin.z - middle.z) / long)
        return pin, Quaternion((0, 1, 0), fall), Vector((pin.x + long * math.cos(fall), 0, middle.z))

    pin, lean, head = at(start)
    made.piece(rod, pin, lean)
    made.piece(piston, head)
    steps = 24
    ways = [at(start + 2 * math.pi * k / steps) for k in range(steps + 1)]
    made.clip("turn", 3, [
        ("wheel", "rotation", [spin(start + 2 * math.pi * k / 3) for k in range(4)]),
        ("rod", "translation", [it[0] for it in ways]),
        ("rod", "rotation", [it[1] for it in ways]),
        ("piston", "translation", [it[2] for it in ways]),
    ])
    made.write(far=0.04)
