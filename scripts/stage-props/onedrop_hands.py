"""One Drop: hands at work, close to: a phial that is dipped into the lake, a thin pipe that fills, a drop of vinegar.
src/props/modelled/one-drop-hands.ts says when what goes."""
from math import cos, pi, radians, sin

import kit
import measuring
from kit import Part, ball, tube
from measuring import move, turned
from onedrop import box, spindle, start

MADE = ("lakedip", "dropwork")


def begin():
    start()
    kit.STUFFS.update({key: (rgb, 0.0) for key, rgb in {
        "hand": (0.95, 0.79, 0.68), "hand-deep": (0.70, 0.50, 0.42), "cuff": (0.90, 0.88, 0.81), "coat": (0.50, 0.35, 0.21), "coat-deep": (0.39, 0.27, 0.17),
        "glass": (0.80, 0.86, 0.84), "glass-lit": (0.95, 0.97, 0.95), "lakewater": (0.67, 0.75, 0.54), "vinegar": (0.58, 0.36, 0.20),
        # The lake: whitish, and green where the clouds drift in it.
        "lake-0": (0.74, 0.78, 0.73), "lake-1": (0.68, 0.73, 0.66), "lake-2": (0.58, 0.66, 0.53), "lake-3": (0.45, 0.56, 0.36), "lake-4": (0.36, 0.49, 0.27),
        "foam": (0.80, 0.84, 0.81), "plank": (0.45, 0.34, 0.24), "plank-deep": (0.33, 0.25, 0.18), "seed": (0.85, 0.72, 0.44), "seed-deep": (0.70, 0.55, 0.30),
        "drop": (0.72, 0.83, 0.84), "pool": (0.64, 0.76, 0.77), "column": (0.35, 0.55, 0.61),
    }.items()})


def gripping(part, r, to, arm, reach=1, sleeves=()):
    """A hand closed round a rod of radius `r` along z, at its middle: the fingers go round before it, the thumb the other way; `arm`: where the elbow is; the sleeve goes on for `reach` times as far, so that its end is out of the picture. `sleeves`: the parts that have one, each with its colour, if not this one."""
    out = r+0.0085
    for k in range(4):
        z, long = 0.031-0.0205*k, (205, 218, 212, 190)[k]
        line = [(out*cos(radians(a)), out*sin(radians(a)), z-0.002*i) for i, a in enumerate(35-long*t/5 for t in range(6))]
        part.add(*tube(line, [0.0098, 0.0106, 0.0104, 0.0098, 0.0092, 0.0066], 6), "hand", to)
    line = [(out*cos(radians(a)), out*sin(radians(a)), z) for a, z in ((62, 0.01), (100, 0.024), (142, 0.036), (178, 0.043))]
    part.add(*tube(line, [0.0145, 0.0128, 0.0112, 0.0072], 6), "hand", to)
    part.add(*ball(0.036, (r+0.021, 0.008, 0.002), (0.62, 0.84, 1.16), 9, 5), "hand", to)
    # The wrist, a white cuff, and the sleeve.
    base, end = kit.Vector((r+0.03, 0.01, -0.004)), kit.Vector(arm)
    at = lambda t: tuple(base+(end-base)*t)
    part.add(*tube([at(0), at(0.2), at(0.34)], [0.025, 0.0225, 0.024], 9), "hand", to)
    part.add(*tube([at(0.24), at(0.27), at(0.37), at(0.4)], [0.03, 0.036, 0.037, 0.03], 10), "cuff", to)
    for one, of in sleeves or ((part, "coat"),):
        one.add(*tube([at(0.36), at(0.375), at(0.44), at(reach)], [0.036, 0.043, 0.045, 0.054], 10), of, to)


def writing(part, tip, along, elbow, up=0.075, sleeve="coat"):
    """A hand that has a pen near its nib, and comes from the lower right of the sheet: `along`: from the nib up the pen."""
    way = kit.Vector(along).normalized()
    side = kit.Vector((0.75, -0.66, 0.1))
    side = (side-way*side.dot(way)).normalized()
    to = kit.Matrix((side, way.cross(side), way)).transposed().to_4x4()
    to.translation = kit.Vector(tip)+way*up
    gripping(part, 0.0035, to, tuple(to.inverted() @ kit.Vector(elbow)), 1, ((part, sleeve),))


def phial(part, to, inside):
    """Corked or not, it stands on its foot at 0: 13 cm high."""
    part.add(*kit.lathe([(0.021, 0), (0.0255, 0.004), (0.026, 0.05), (0.026, 0.066)], 14, True, False), inside, to)
    part.add(*kit.lathe([(0.026, 0.066), (0.0262, 0.078), (0.018, 0.094), (0.0118, 0.102), (0.0118, 0.117), (0.0155, 0.119), (0.0155, 0.125), (0.0098, 0.125), (0.0098, 0.112)], 14, False, True), "glass", to)
    part.add(*ball(0.004, (-0.012, -0.0228, 0.045), (1, 0.5, 6.4), 6, 4), "glass-lit", to)


def cloudy(x, y):
    """How green the lake is there, 0 to 1."""
    much = 0.42+0.3*sin(2.1*x+0.7*sin(1.9*y+0.6))*cos(1.7*y-0.4)+0.2*sin(3.7*x-2.3*y+1)
    return min(1, max(0, much))


def lakedip():
    """Seen from in the boat: its edge is before, and the arm comes from there."""
    begin()
    wide, deep, nx, ny = 3.0, 2.2, 30, 22
    lake = Part("lake")
    at = lambda i, j: (-wide/2+wide*i/nx, -0.42+deep*j/ny)
    places = [(x, y, 0.012+0.009*sin(9*x+3*y)*cos(5*y-2*x)) for j in range(ny+1) for i in range(nx+1) for x, y in (at(i, j),)]
    faces = {k: [] for k in range(5)}
    for j in range(ny):
        for i in range(nx):
            x, y = at(i, j)
            a = j*(nx+1)+i
            faces[min(4, int(5*(cloudy(x, y)+0.09*sin(9*x+3*y)*cos(5*y-2*x))))].append((a, a+1, a+nx+2, a+nx+1))
    lake.add(places, [], "lake-0")
    for k, some in faces.items():
        lake.add([], [tuple(q-len(places) for q in it) for it in some], f"lake-{k}")
    # The light on the waves.
    glints = [Part(f"glint-{k}") for k in range(3)]
    for i in range(33):
        x, y, long = -1.3+0.255*((i*7) % 11)+0.05*(i % 3), -0.3+0.062*i, 0.035+0.014*(i % 4)
        glints[i % 3].add([(x-long, y, 0.026), (x, y-0.0075, 0.026), (x+long, y+0.004, 0.026), (x, y+0.0085, 0.026)], [(0, 1, 2, 3)], "foam")
    ring = Part("ring-0")
    n = 26
    ring.add([(r*cos(2*pi*i/n), 0.8*r*sin(2*pi*i/n), 0.028) for r in (0.985, 1) for i in range(n)], [(i, n+i, n+(i+1) % n, (i+1) % n) for i in range(n)], "foam")
    boat = Part("boat")
    box(boat, (0, -0.5, 0.075), (wide, 0.075, 0.05), "plank", 0.012)
    box(boat, (0, -0.445, 0.045), (wide, 0.03, 0.09), "plank-deep", 0.004)
    box(boat, (0, -0.56, 0.04), (wide, 0.03, 0.08), "plank-deep", 0.004)
    hold, empty, full = Part("hold"), Part("empty"), Part("full")
    # (Larger than it need be, to be seen beside the hand.)
    lift = move(0, 0, 0.12) @ kit.Matrix.Scale(1.45, 4)
    gripping(hold, 0.0178, move(0, 0, 0.12+0.112*1.45) @ turned(-70), (0.36, 0.1, 0.17), 1.8)
    phial(empty, lift, "glass")
    phial(full, lift, "lakewater")
    measuring.done("lakedip", [boat, hold, empty, full], [lake, *glints, ring], more=[("ring", [kit.Matrix.Identity(4)]*3)], angle=62)


def dropwork():
    """On his striped cloth, larger than life: a dish of water, seeds of millet, a thin pipe of glass; and vinegar over the dish."""
    begin()
    cloth = Part("cloth")
    box(cloth, (0, 0.03, 0.005), (0.72, 0.5, 0.01), "denim", 0.003)
    for i in range(7):
        box(cloth, (0, -0.18+i*0.07, 0.0105), (0.716, 0.006, 0.002), "warp")
    # The dish, white, with water in it.
    dish, x, y = Part("dish"), -0.15, 0.06
    spindle(dish, (x, y, 0.01), [(0.05, 0), (0.054, 0.004), (0.094, 0.024), (0.104, 0.035), (0.1, 0.037), (0.09, 0.027), (0.04, 0.012)], "milk", 20)
    spindle(dish, (x, y, 0.01), [(0.0905, 0.026), (0.091, 0.0275)], "pool", 20)
    # Seeds of millet, one by itself, and beside it as much water as that.
    pipe = Part("pipe")
    for i in range(7):
        a, r = i*2.4, 0.019*i**0.5
        pipe.add(*ball(0.0125, (0.23+r*cos(a), 0.12+r*sin(a), 0.021), (1.08, 1, 0.94), 7, 5), "seed" if i % 3 else "seed-deep")
    pipe.add(*ball(0.0125, (0.045, -0.075, 0.021), (1.08, 1, 0.94), 9, 5), "seed")
    lean = move(0.17, -0.02, 0.024)
    pipe.add(*tube([(-0.15, 0, 0), (0.15, 0, 0)], 0.0088, 7), "glass", lean)
    pipe.add(*tube([(-0.148, -0.0052, 0.0076), (0.148, -0.0052, 0.0076)], 0.0016, 4), "glass-lit", lean)
    for s in (-0.11, 0.12):
        pipe.add(*ball(0.013, (s, 0, -0.008), (0.8, 1.5, 0.62), 8, 4), "wine" if "wine" in kit.STUFFS else "mulberry", lean)
    bead = Part("bead")
    bead.add(*ball(0.0132, (0.0, -0.075, 0.0215), (1, 1, 0.94), 9, 5), "drop")
    bead.add(*ball(0.0035, (-0.004, -0.083, 0.029), (1.2, 0.8, 0.8), 6, 4), "glass-lit")
    rise = Part("rise")
    rise.add(*tube([(-0.15, 0, 0.0004), (0.075, 0, 0.0004)], 0.0094, 8), "column", lean)
    # The hand that has the flask; its neck is over the dish.
    hold = Part("hold")
    tilt = move(x+0.075, y+0.004, 0.2) @ kit.Matrix.Rotation(radians(-112), 4, "Y")
    # (The same as `vinegarphial`: round, with a long neck; and what is in it has run up into that.)
    hold.add(*kit.lathe([(0.03, -0.172), (0.052, -0.154), (0.06, -0.128), (0.055, -0.104), (0.036, -0.082), (0.0165, -0.064), (0.0145, -0.02)], 12, True, False), "vinegar", tilt)
    hold.add(*kit.lathe([(0.0145, -0.02), (0.0145, 0.026), (0.02, 0.029), (0.02, 0.035), (0.0095, 0.035)], 12, False, True), "glass", tilt)
    gripping(hold, 0.016, tilt @ move(0, 0, -0.03) @ turned(70), (0.3, 0.16, -0.1))
    drop = Part("drop")
    drop.add(*kit.lathe([(0.001, 0.016), (0.0042, 0.008), (0.0072, 0), (0.0062, -0.005), (0.003, -0.0078)][::-1], 8), "vinegar", move(x+0.034, y+0.004, 0.167))
    stains = []
    for k, of in enumerate(("ginger", "vinegar")):
        p = Part(f"stain-{k}")
        n = 22
        p.add([((1+0.05*sin(3*a+k)+0.05*cos(7*a))*cos(a), (1+0.05*sin(3*a+k)+0.05*cos(7*a))*sin(a), 0.0385+0.0006*k) for a in (2*pi*i/n for i in range(n))], [tuple(range(n))], of)
        p.places = [type(q)((x+0.034+0.05*(1-0.45*k)*q.x, y+0.004+0.05*(1-0.45*k)*q.y, q.z)) for q in p.places]
        stains.append(p)
    measuring.done("dropwork", [cloth, dish, pipe, bead, rise, hold, drop, *stains], angle=62)
