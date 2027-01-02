"""One Drop: what stands along the back wall of its three rooms, to both sides of the window: a draper's shelves, a map and a
cupboard with plates in a house at Delft, and the books and pictures of the Royal Society. Each goes to `by-the-window`."""
from math import cos, pi, sin
from random import Random

import kit
import measuring
from kit import Part, ball, lathe, tube
from measuring import move, turned
from onedrop import box, start

MADE = ("clothwall", "mapwall", "bookwall")
# Where the wall is as they are built, and the front of what stands there; and so many metres it is all brought back at the
# end, for the wall is a quarter of a metre from the mark at a window.
WALL, FRONT = 0.785, 0.45
BACK = 0.535


def both(x):
    """What stands to the left, and the same once more to the right. (Mirrored, it would be dark: its faces look inwards.)"""
    return [kit.Matrix.Identity(4), kit.Matrix.Translation((2*x, 0, 0))]


def begin():
    start()
    kit.STUFFS.update({key: (rgb, 0.0) for key, rgb in {
        "oak": (0.43, 0.31, 0.21), "oak-deep": (0.29, 0.20, 0.14), "gilt": (0.71, 0.56, 0.31),
        "bolt-blue": (0.30, 0.41, 0.52), "bolt-green": (0.38, 0.47, 0.36), "bolt-red": (0.55, 0.29, 0.26), "bolt-sand": (0.77, 0.67, 0.50),
        "bolt-white": (0.86, 0.83, 0.75), "bolt-ocher": (0.73, 0.55, 0.31), "bolt-plum": (0.42, 0.29, 0.35),
        "sheet": (0.85, 0.78, 0.62), "coast": (0.66, 0.57, 0.38), "sea": (0.47, 0.58, 0.60), "river": (0.38, 0.49, 0.53), "ink": (0.26, 0.21, 0.18),
        "delft": (0.27, 0.38, 0.57), "glaze": (0.91, 0.91, 0.87), "canvas": (0.22, 0.18, 0.15), "face": (0.74, 0.58, 0.47), "wig": (0.36, 0.27, 0.20),
        "wig-grey": (0.60, 0.57, 0.52), "robe": (0.34, 0.25, 0.27), "collar": (0.86, 0.84, 0.77), "globe": (0.62, 0.60, 0.46),
    }.items()})


def done(name, parts, more=()):
    for part in parts:
        for place in part.places:
            place.y -= BACK
    measuring.done(name, parts, far=0.25, more=more)


def shelves(p, x, wide, high, rows, deep=WALL-FRONT):
    y = (WALL+FRONT)/2
    for s in (-1, 1):
        box(p, (x+s*(wide/2-0.02), y, high/2), (0.04, deep, high), "oak")
    box(p, (x, WALL-0.012, high/2), (wide, 0.02, high), "oak-deep")
    box(p, (x, y-0.01, high+0.025), (wide+0.09, deep+0.04, 0.05), "oak")
    for z in rows:
        box(p, (x, y, z), (wide-0.06, deep-0.01, 0.028), "oak")


def bolt(p, x, z, r, of):
    """A roll of cloth, seen from its end."""
    p.add(*lathe([(r, -0.12), (r, 0.12)], 8, False, False), of, move(x, 0.61, z) @ turned(90, "X"))
    for k, (big, own) in enumerate(((1, of), (0.7, "oak-deep"), (0.58, of))):
        patch(p, [(x+big*r*cos(2*pi*i/8), z+big*r*sin(2*pi*i/8)) for i in range(8)], 0.49-0.001*k, own)


def folded(p, x, z, wide, many, rng, colours):
    for k in range(many):
        box(p, (x+rng.uniform(-0.012, 0.012), 0.6, z+0.026+0.05*k), (wide*rng.uniform(0.92, 1), 0.27, 0.046), colours[(k*3+int(10*wide)) % len(colours)])


def clothwall():
    begin()
    p, rng = Part("cloths-0"), Random(1654)
    colours = ["bolt-blue", "bolt-sand", "bolt-red", "bolt-green", "bolt-white", "bolt-ocher", "bolt-plum"]
    rows, x = (0.06, 0.52, 0.98, 1.44, 1.84), -1.86
    shelves(p, x, 1.62, 2.18, rows)
    for k, z in enumerate(rows):
        if k % 2:
            for i in range(7):
                r = rng.uniform(0.075, 0.095)
                bolt(p, x-0.63+0.21*i, z+0.014+r, r, colours[(i*3+k) % 7])
            for i in range(3):
                bolt(p, x-0.4+0.22*i, z+0.014+0.25, 0.078, colours[(i*2+k+1) % 7])
        else:
            for i in range(4):
                folded(p, x-0.56+i*0.37, z+0.014, 0.33, (4, 5, 3, 4)[(i+k) % 4] if k < 4 else 3, rng, colours[i:]+colours[:i])
    done("clothwall", [p], more=[("cloths", both(1.86))])


def frame(p, x, z, wide, high, of="gilt", y=WALL-0.02, thick=0.05):
    for s in (-1, 1):
        box(p, (x+s*(wide+thick)/2, y, z), (thick, 0.04, high+2*thick), of)
        box(p, (x, y, z+s*(high+thick)/2), (wide, 0.04, thick), of)


def patch(p, line, y, of):
    p.add([(x, y, z) for x, z in line], [tuple(range(len(line)))], of)


def mapwall():
    begin()
    p = Part("map")
    # A map of Holland on a roll, as hung on such walls: the sea to its left, the great rivers, towns.
    x, z, wide, high, y = -1.86, 1.72, 1.5, 1.06, WALL-0.03
    box(p, (x, y, z), (wide, 0.008, high), "sheet")
    for s in (-1, 1):
        p.add(*lathe([(0.02, -wide/2-0.05), (0.02, wide/2+0.05)], 8), "oak-deep", move(x, y-0.01, z+s*(high/2+0.01)) @ turned(90, "Y"))
        for t in (-1, 1):
            p.add(*ball(0.03, (x+t*(wide/2+0.07), y-0.01, z+s*(high/2+0.01)), n=8, m=5), "oak-deep")
    inner = lambda pts: [(x+a*(wide-0.16)/2, z+b*(high-0.16)/2) for a, b in pts]
    patch(p, inner([(-1, -1), (1, -1), (1, 1), (-1, 1)]), y-0.006, "sea")
    coast = [(-0.62, -1), (1, -1), (1, 1), (0.42, 1), (0.3, 0.72), (0.12, 0.66), (0.2, 0.38), (0.34, 0.12), (0.2, -0.02), (0.02, 0.2), (-0.04, 0.6), (-0.12, 0.58), (-0.22, 0.1), (-0.38, -0.36), (-0.56, -0.66)]
    patch(p, inner(coast), y-0.009, "coast")
    for line in ([(-0.5, -0.62), (-0.1, -0.52), (0.3, -0.6), (1, -0.44)], [(-0.44, -0.8), (0.1, -0.76), (0.5, -0.86), (1, -0.74)], [(-0.3, -0.18), (0.0, -0.22), (0.2, -0.02)]):
        p.add(*tube([(a, y-0.0105, b) for a, b in inner(line)], 0.007, 4), "river")
    for i, (a, b) in enumerate([(-0.24, -0.3), (-0.12, -0.12), (0.06, 0.06), (0.1, -0.36), (0.5, -0.2), (0.62, 0.4), (0.4, -0.7), (-0.2, -0.68), (0.8, 0.0)]):
        (u, v), = inner([(a, b)])
        box(p, (u, y-0.011, v), (0.03, 0.006, 0.03), "ink" if i else "bolt-red")
    for a, b in ((-0.72, 0.62), (-0.72, 0.5)):
        (u, v), = inner([(a, b)])
        box(p, (u, y-0.009, v), (0.24, 0.004, 0.02), "ink")
    # Under it a chest; on the chest books and a globe.
    box(p, (x, 0.6, 0.27), (1.26, 0.36, 0.46), "oak")
    box(p, (x, 0.6, 0.52), (1.32, 0.4, 0.045), "oak-deep")
    for s in (-1, 1):
        box(p, (x+s*0.31, 0.417, 0.27), (0.5, 0.012, 0.32), "oak-deep")
        box(p, (x+s*0.31, 0.409, 0.27), (0.38, 0.012, 0.2), "oak")
    for k, (of, w) in enumerate((("bolt-red", 0.3), ("bolt-sand", 0.27), ("bolt-green", 0.25))):
        box(p, (x+0.36, 0.58, 0.565+0.045*k), (w, 0.2, 0.042), of)
    p.add(*ball(0.15, (x-0.34, 0.6, 0.77), n=12, m=7), "globe")
    p.add(*tube([(x-0.34+0.172*cos(a), 0.6, 0.77+0.172*sin(a)) for a in (2*pi*i/18 for i in range(14))], 0.009, 4, True), "gilt")
    p.add(*lathe([(0.09, 0), (0.08, 0.02), (0.022, 0.035), (0.02, 0.06)], 12), "oak-deep", move(x-0.34, 0.6, 0.542))
    # On the other side a cupboard, and over it a rail with blue and white plates.
    x = 1.86
    box(p, (x, 0.6, 0.62), (1.3, 0.36, 1.16), "oak")
    box(p, (x, 0.59, 1.225), (1.4, 0.42, 0.06), "oak-deep")
    box(p, (x, 0.6, 0.05), (1.36, 0.4, 0.1), "oak-deep")
    for s in (-1, 1):
        for zz, h in ((0.36, 0.42), (0.86, 0.42)):
            box(p, (x+s*0.32, 0.417, zz), (0.52, 0.014, h), "oak-deep")
            box(p, (x+s*0.32, 0.407, zz), (0.4, 0.014, h-0.13), "oak")
        p.add(*ball(0.016, (x+s*0.045, 0.4, 0.86), n=7, m=4), "gilt")
    box(p, (x, 0.73, 1.68), (1.44, 0.11, 0.03), "oak-deep")
    for i in range(4):
        # (White, with a blue line round the rim and a flower in the middle.)
        for k, (big, of) in enumerate(((0.15, "glaze"), (0.134, "delft"), (0.118, "glaze"), (0.05, "delft"), (0.022, "glaze"))):
            patch(p, [(x-0.51+0.34*i+big*cos(2*pi*j/16), 1.845+big*sin(2*pi*j/16)) for j in range(16)], 0.7-0.004*k, of)
    for dx, r, h in ((-0.42, 0.07, 0.24), (0.1, 0.055, 0.19), (0.42, 0.075, 0.27)):
        p.add(*lathe([(0.6*r, 0), (r, 0.3*h), (r, 0.55*h), (0.45*r, 0.82*h), (0.62*r, h)], 9), "glaze", move(x+dx, 0.6, 1.255))
        p.add(*lathe([(1.02*r, 0.32*h), (1.02*r, 0.5*h)], 9, False, False), "delft", move(x+dx, 0.6, 1.255))
    done("mapwall", [p])


def portrait(p, x, z, wig, robe, turn):
    wide, high, y = 0.62, 0.8, WALL-0.03
    frame(p, x, z, wide, high)
    patch(p, [(x-wide/2, z-high/2), (x+wide/2, z-high/2), (x+wide/2, z+high/2), (x-wide/2, z+high/2)], y, "canvas")
    oval = lambda cx, cz, a, b, n=14: [(cx+a*cos(2*pi*i/n), cz+b*sin(2*pi*i/n)) for i in range(n)]
    low = z-high/2
    patch(p, [(x-0.26, low), (x+0.26, low), (x+0.22, low+0.2), (x+0.1, low+0.28), (x-0.1, low+0.28), (x-0.22, low+0.2)], y-0.002, robe)
    patch(p, oval(x, z+0.075, 0.165, 0.2), y-0.003, wig)
    patch(p, oval(x-0.12, z-0.05, 0.07, 0.15), y-0.0035, wig)
    patch(p, oval(x+0.12, z-0.05, 0.07, 0.15), y-0.0035, wig)
    patch(p, [(x-0.055, z-0.05), (x+0.055, z-0.05), (x+0.045, z-0.2), (x-0.045, z-0.2)], y-0.004, "collar")
    patch(p, oval(x+0.012*turn, z+0.055, 0.085, 0.115), y-0.005, "face")
    for s in (-1, 1):
        patch(p, oval(x+0.02*turn+s*0.033, z+0.075, 0.011, 0.007, 6), y-0.006, "ink")
        patch(p, [(x+0.02*turn+s*0.016, z+0.095), (x+0.02*turn+s*0.052, z+0.09), (x+0.02*turn+s*0.05, z+0.1), (x+0.02*turn+s*0.018, z+0.105)], y-0.006, wig)
    patch(p, [(x+0.02*turn-0.022, z+0.0), (x+0.02*turn+0.022, z+0.0), (x+0.02*turn, z-0.006)], y-0.006, "robe")
    patch(p, [(x+0.022*turn, z+0.078), (x+0.034*turn, z+0.03), (x+0.012*turn, z+0.026)], y-0.006, "collar")


def bookwall():
    begin()
    p, walls, rng = Part("books-0"), Part("walls"), Random(1660)
    backs = ("bolt-red", "bolt-sand", "bolt-green", "bolt-plum", "bolt-blue", "bolt-ocher", "oak")
    rows = (0.09, 0.52, 0.92, 1.3, 1.66)
    x = -1.76
    shelves(p, x, 1.44, 2.05, rows)
    for z in rows:
        at, end = x-0.66, x+0.62
        while at < end:
            if rng.random() < 0.08 and end-at > 0.3:
                for k in range(3):
                    box(p, (at+0.14, 0.59, z+0.034+0.04*k), (0.25, 0.2, 0.036), backs[(k+int(at*10)) % 7])
                at += 0.3
                continue
            wide, high = rng.uniform(0.062, 0.1), rng.uniform(0.21, 0.31)
            a, b, c, d = at+0.002, at+wide-0.002, z+0.014, z+0.014+high
            # (Its foot and its back are seen by nobody.)
            p.add([(a, 0.475, c), (b, 0.475, c), (b, 0.475, d), (a, 0.475, d), (a, 0.7, d), (b, 0.7, d)], [(0, 1, 2, 3), (3, 2, 5, 4)], backs[rng.randrange(7)])
            at += wide
    for side in (-1, 1):
        portrait(walls, 3.35*side, 1.72, "wig" if side < 0 else "wig-grey", "robe" if side < 0 else "bolt-green", -side)
    # Over the window, the arms of nobody: a carved garland.
    for i in range(13):
        a = pi*(i/12)
        walls.add(*ball(0.045+0.012*(i % 2), (-0.42*cos(a), WALL-0.03, 2.86-0.13*sin(a)), (1, 0.6, 1), 6, 3), "gilt")
    done("bookwall", [p, walls], more=[("books", both(1.76))])
