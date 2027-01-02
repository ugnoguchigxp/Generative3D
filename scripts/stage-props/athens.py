"""The colonnade and its distant temple, painted pots and the ring on the ground.
The people are added by src/crowd. The audience is on -Y."""
import os
import sys
from math import cos, pi, sin
from random import Random

from mathutils import Matrix, Vector

import kit
from kit import Part, lathe, tube
from measuring import done, move, turned


def begin(own):
    kit.fresh()
    kit.STUFFS.update({name: (rgb, 0.0) for name, rgb in own.items()})


def boxed(p, x, y, z, of):
    """From x to x, from y to y, from z to z; its edges are sharp."""
    (a, b), (c, d), (e, f) = x, y, z
    p.add([(a, c, e), (b, c, e), (b, d, e), (a, d, e), (a, c, f), (b, c, f), (b, d, f), (a, d, f)],
          [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], of)


# --- the place to train in ---

# The rectangle of the columns, as the stage lies: x to both sides, and how far back and before. (`square` in src/algorithms/grounds/layouts.)
SIDE, BACK, FRONT = 11.2, -12.2, 14.6
# Where its mark is there: `bench-beside`, whose bench stays free for people.
AT = (3.61, -4.16)
FLOOR, TOP = 0.45, 3.4


def on(x, z, high=0.0):
    # (Three millimetres up: over so wide a place the places of what is packed are eleven apart.)
    return (x - AT[0], -(z - AT[1]), high + .003)


def round_(p, rows, of, bays=False):
    """All round, a skin through rows of (how far out from the columns, how high): what is to be seen is on its left as it goes on."""
    for (a, low), (b, high) in zip(rows, rows[1:]):
        def corners(d, h):
            return [on(-SIDE - d, FRONT + d, h), on(-SIDE - d, BACK - d, h), on(SIDE + d, BACK - d, h), on(SIDE + d, FRONT + d, h)]
        one, two = corners(a, low), corners(b, high)
        for i in range(4):
            j = (i + 1) % 4
            p.add([one[i], one[j], two[j], two[i]], [(0, 1, 2, 3)], of)


def places(n, a, b):
    return [a + (b - a) * i / n for i in range(n + 1)]


def column():
    p = Part("column-0")
    n = 12
    p.add(*lathe([(.27, FLOOR), (.262, 1.6), (.215, TOP - .27)], n, False, False), "marble")
    p.add(*lathe([(.215, TOP - .27), (.225, TOP - .25), (.31, TOP - .14)], n, False, True), "marble-warm")
    boxed(p, (-.33, .33), (-.33, .33), (TOP - .14, TOP), "marble")
    return p


def hall():
    p = Part("hall")
    # Steps, floor, wall; the beam on the columns with its painted row, and the roof up to the wall.
    round_(p, [(-1.14, 0), (-1.14, .15), (-.82, .15), (-.82, .3), (-.5, .3), (-.5, FLOOR), (3.8, FLOOR)], "marble")
    round_(p, [(3.8, FLOOR), (3.8, 1.4)], "dado")
    round_(p, [(3.79, 1.4), (3.79, 1.48)], "marble")
    round_(p, [(3.8, 1.48), (3.8, 5.0)], "plaster")
    round_(p, [(.24, TOP), (-.24, TOP), (-.24, TOP + .3), (-.28, TOP + .3), (-.28, TOP + .36), (-.24, TOP + .36)], "marble")
    round_(p, [(-.24, TOP + .36), (-.24, TOP + .72)], "frieze")
    round_(p, [(-.24, TOP + .72), (-.55, TOP + .74), (-.55, TOP + .86)], "marble-warm")
    round_(p, [(-.57, TOP + .86), (-.57, TOP + .92), (3.9, 5.5)], "tile")
    round_(p, [(3.9, 5.5), (4.0, 5.6), (4.3, 5.5)], "tile-deep")
    # (Its underside.)
    round_(p, [(3.8, 5.0), (.24, TOP + .74), (.24, TOP)], "beam")
    def rib(ax, az, bx, bz):
        # (A ridge of two sides: from below nobody sees more of it.)
        a, b = Vector(on(ax, az, TOP + .92)), Vector(on(bx, bz, 5.5))
        aside = (b - a).cross(Vector((0, 0, 1))).normalized() * .06
        up = Vector((0, 0, .07))
        p.add([a - aside, a + up, a + aside, b - aside, b + up, b + aside], [(0, 1, 4, 3), (1, 2, 5, 4), (0, 2, 1)], "tile-deep")
    for x in places(26, -SIDE + .35, SIDE - .35):
        for z, g in ((BACK, -1), (FRONT, 1)):
            rib(x, z - g * .57, x, z + g * 3.9)
    for z in places(32, BACK + .35, FRONT - .35):
        for g in (-1, 1):
            rib(g * (SIDE - .57), z, g * (SIDE + 3.9), z)
    # The hips where two of the roofs meet.
    for g in (-1, 1):
        for z, s in ((BACK, -1), (FRONT, 1)):
            p.add(*tube([on(g * (SIDE - .57), z - s * .57, TOP + .95), on(g * (SIDE + 3.9), z + s * 3.9, 5.53)], .09, 5), "tile-deep")
    # Three bars on each block of the painted row, seen as one.
    def bars(x, z, along):
        w, out = .17, .035
        if along == "x":
            g = 1 if z < 0 else -1
            y = z + g * .24
            c = on(x, y)
            y = c[1] - g * out
            p.add([(c[0] - w, y, TOP + .37), (c[0] + w, y, TOP + .37), (c[0] + w, y, TOP + .71), (c[0] - w, y, TOP + .71)], [(0, 1, 2, 3)[::g]], "blue")
        else:
            g = -1 if x > 0 else 1
            c = on(x + g * .24, z)
            x = c[0] + g * out
            p.add([(x, c[1] - w, TOP + .37), (x, c[1] + w, TOP + .37), (x, c[1] + w, TOP + .71), (x, c[1] - w, TOP + .71)], [(0, 1, 2, 3)[::g]], "blue")
    for x in places(20, -SIDE, SIDE)[1:-1]:
        for z in (BACK, FRONT):
            bars(x, z, "x")
    for z in places(24, BACK, FRONT)[1:-1]:
        for x in (-SIDE, SIDE):
            bars(x, z, "z")
    # Doors in the walls, and shields hung up between them.
    for x in (-7.2, 0.6, 7.6):
        a, b = on(x - .62, BACK - 3.78), on(x + .62, BACK - 3.78)
        boxed(p, (a[0] - .13, b[0] + .13), (a[1] - .03, a[1] + .04), (FLOOR, 2.95), "marble-warm")
        boxed(p, (a[0], b[0]), (a[1] - .045, a[1]), (FLOOR, 2.8), "door")
    return p


def hung():
    """Shields on the walls."""
    p = Part("hung-0")
    shield(p, Matrix(), "bronze", "marble-warm")
    return p, [move(*on(x, BACK - 3.76, 2.45)) for x in (-10, -4.6, -2.2, 3.2, 5.2, 10.2)] + [move(*on(g * (SIDE + 3.76), z, 2.45)) @ turned(-90 * g) for z in (-8, -3.5, 1, 5.5, 10) for g in (-1, 1)]


def shield(p, to, face, rim, r=.42, n=12):
    """Round, a bowl toward -Y."""
    round_y = Matrix.Rotation(pi / 2, 4, "X")
    p.add(*lathe([(r, 0), (r, .02), (r - .05, .035)], n, True, False), rim, to @ round_y)
    p.add(*lathe([(r - .05, .035), (.6 * r, .085), (.02, .11)], n, False, True), face, to @ round_y)


def rock():
    """The rock over the town with its temple, as large as it looks from so far."""
    p = Part("rock")
    rng = Random(438)
    n = 17
    loops = []
    for r, h in ((1.32, 0), (1.12, 7), (1.03, 13), (1.0, 19.5), (.9, 21.5)):
        loops.append([(33 * r * cos(2 * pi * i / n) * (1 + .07 * rng.uniform(-1, 1)), 13 * r * sin(2 * pi * i / n) * (1 + .1 * rng.uniform(-1, 1)), h + (rng.uniform(-.7, .7) if h > 1 else 0)) for i in range(n)])
    at = move(*on(-17, -84))
    p.add(*kit.rings(loops, False, True), "rock", at)
    turn = at @ move(4, -1, 21.2) @ turned(-24)
    def b(x, y, z, of):
        a = [Vector((q, w, e)) for q in x for w in y for e in z]
        # (Nobody sees it from behind, nor from below.)
        p.add([a[0], a[4], a[6], a[2], a[1], a[5], a[7], a[3]], [(0, 1, 5, 4), (1, 2, 6, 5), (3, 0, 4, 7), *([(4, 5, 6, 7)] if of != "far-stone" or z[1] < 5 else [])], of, turn)
    b((-12, 12), (-5.4, 5.4), (0, .9), "far-stone")
    b((-9.4, 9.4), (-3.1, 3.1), (.9, 6), "far-shade")
    b((-11.3, 11.3), (-4.8, 4.8), (6, 7.4), "far-stone")
    for x in places(11, -10.7, 10.7):
        b((x - .5, x + .5), (-4.7, -3.7), (.9, 6), "far-stone")
    for y in places(5, -4.2, 4.2)[1:]:
        for g in (-1, 1):
            b((g * 10.7 - .5, g * 10.7 + .5), (y - .5, y + .5), (.9, 6), "far-stone")
    roof = [(-11.8, -5.2, 7.4), (-11.8, 5.2, 7.4), (-11.8, 0, 9.9), (11.8, -5.2, 7.4), (11.8, 5.2, 7.4), (11.8, 0, 9.9)]
    p.add(roof, [(0, 2, 1), (3, 4, 5)], "far-stone", turn)
    p.add(roof, [(0, 3, 5, 2), (1, 2, 5, 4)], "far-roof", turn)
    # A smaller one beside it, and walls along the edge.
    b((-25, -19), (-3, 1.4), (0, 4.4), "far-stone")
    b((-25.4, -18.6), (-3.3, 1.7), (4.4, 5.2), "far-roof")
    for i in range(8, 17):
        a, c = loops[-1][i % n], loops[-1][(i + 1) % n]
        p.add([(*a[:2], 21), (*c[:2], 21), (*c[:2], 22.6), (*a[:2], 22.6)], [(0, 1, 2, 3)], "far-shade", at)
    # Dark trees and white houses over the roofs, nearer.
    for x, z, h in ((-19, -27, 8.6), (-17.2, -29, 10.2), (-6.5, -31, 9.8), (9, -28, 9.2), (10.6, -29, 11), (12.4, -27.6, 8.8), (21, -14, 9), (22.4, -11, 10.4), (-21, -9, 9.6), (-22.6, 3, 8.8), (22, 5, 9.4), (-8, 27, 9.6), (6, 28, 10.4), (8, 27, 8.8)):
        p.add(*lathe([(.3, 0), (1.0, 2.0), (1.12, 4.2), (.75, .8 * h), (.04, h)], 6, False, False), "cypress", move(*on(x, z)))
    for x, z, w, h in ((-11, -26, 5, 6.4), (2.5, -27, 6, 6.1), (16, -25, 5, 6.7), (22.5, -4, 5, 6.3), (-22.5, -2, 5, 6.4), (0, 27, 7, 6.2), (-15, 25, 6, 6.6), (15, 26, 6, 6.5)):
        c = on(x, z)
        boxed(p, (c[0] - w / 2, c[0] + w / 2), (c[1] - 2.2, c[1] + 2.2), (0, h), "house")
        boxed(p, (c[0] - w / 2 - .25, c[0] + w / 2 + .25), (c[1] - 2.45, c[1] + 2.45), (h, h + .3), "tile")
    return p


def stoa():
    begin({
        "marble": (.80, .76, .67), "marble-warm": (.74, .67, .54), "plaster": (.80, .69, .53), "dado": (.55, .33, .28), "frieze": (.76, .69, .56),
        "blue": (.32, .41, .49), "tile": (.67, .44, .33), "tile-deep": (.56, .35, .27), "beam": (.44, .33, .25), "door": (.34, .27, .22),
        "bronze": (.64, .51, .31), "rock": (.66, .64, .59), "far-stone": (.85, .82, .75), "far-shade": (.68, .66, .63),
        "far-roof": (.70, .55, .46), "cypress": (.33, .41, .33), "house": (.82, .76, .65),
    })
    stands = [on(x, z) for z in (BACK, FRONT) for x in places(10, -SIDE, SIDE)] + [on(x, z) for x in (-SIDE, SIDE) for z in places(12, BACK, FRONT)[1:-1]]
    one, hangs = hung()
    done("stoa", [hall(), column(), one, rock()], far=.35, least=.66,
         more=[("column", [move(*it) for it in stands]), ("hung", hangs)])


# --- pictures ---


def pictured(name):
    kit.picture("print", os.path.join(sys.argv[sys.argv.index("--") + 1], f"{name}.png"))


# Where the picture is on the pot, and how far round it goes to each side.
LOW, HIGH, ROUND = .92, 1.46, 60


def paintedpot(what):
    name = f"paintedpot-{what}"
    begin({"clay": (.70, .45, .33), "glaze": (.17, .14, .14), "wine": (.45, .24, .21), "stone": (.76, .72, .63), "stone-deep": (.64, .59, .50)})
    pictured(name)
    p = Part("pot")
    boxed(p, (-.42, .42), (-.42, .42), (0, .1), "stone-deep")
    boxed(p, (-.36, .36), (-.36, .36), (.1, .52), "stone")
    boxed(p, (-.4, .4), (-.4, .4), (.52, .58), "stone-deep")
    rows = [(.2, .58, "glaze"), (.2, .63, "glaze"), (.12, .67, "glaze"), (.13, .7, "clay"), (.27, .8, "clay"), (.37, .9, "glaze"), (.402, LOW, "clay"), (.44, 1.1, "clay"), (.45, 1.24, "clay"), (.432, HIGH, "clay"),
            (.40, 1.5, "glaze"), (.33, 1.58, "clay"), (.27, 1.64, "clay"), (.255, 1.72, "glaze"), (.29, 1.8, "glaze"), (.33, 1.83, "glaze"), (.33, 1.85, "glaze"), (.28, 1.84, "glaze"), (.2, 1.66, "glaze")]
    n = 40
    for (r, z, _), (q, w, of) in zip(rows, rows[1:]):
        # (Its middle is the picture itself.)
        if LOW <= z < HIGH:
            continue
        p.add(*lathe([(r, z), (q, w)], n, False, False), of)
    for g in (-1, 1):
        p.add(*tube([(g * .27, .02, 1.74), (g * .4, .02, 1.8), (g * .47, .02, 1.68), (g * .41, .02, 1.5)], [.026, .03, .03, .026], 7), "glaze")
    # The picture is painted on it, from its lower line to its upper one; there is nothing but clay behind.
    def out(z):
        for (r, a, _), (q, b, _) in zip(rows[6:10], rows[7:10]):
            if a <= z <= b + 1e-6:
                return r + (q - r) * (z - a) / (b - a)
    page = Part("page")
    m, k = 48, 5
    zs = [LOW, 1.01, 1.1, 1.24, 1.35, HIGH]
    def spot(i, j):
        a = 2 * pi * (i / m - .5)
        r = out(zs[j])
        return (r * sin(a), -r * cos(a), zs[j])
    # (From behind round to behind; what is not of the picture is as its edge.)
    grid = [(i, j) for i in range(m + 1) for j in range(k + 1)]
    uv = [(min(.996, max(.004, ((i / m - .5) * 360 + ROUND) / (2 * ROUND))), (zs[j] - LOW) / (HIGH - LOW)) for i, j in grid]
    page.add([spot(*it) for it in grid], [(i * (k + 1) + j, (i + 1) * (k + 1) + j, (i + 1) * (k + 1) + j + 1, i * (k + 1) + j + 1) for i in range(m) for j in range(k)], "print", uv=uv)
    told_with(name, [p], page, 30)


def told_with(name, solid, page, angle, more=()):
    """`page` keeps its picture; the rest has its colours on its corners."""
    lit = [it.built(angle) for it in solid]
    kit.opened(lit, far=.12, least=.66, steps=4)
    kit.mixed(lit)
    flat = [it.built(100) for it in (page if isinstance(page, list) else [page])]
    kit.opened(flat, far=.001, rays=1, least=1.0)
    kit.told(name, lit + flat, name)


def goodring():
    """Flat on the ground: what is good in somebody, in four. On the left of its picture it is as drawn, on the right each of them is filled."""
    begin({"earth": (.55, .47, .37)})
    pictured("goodring")
    r = 1.3
    def wedge(name, a, b, high, right, n):
        p = Part(name)
        ring = [(r * cos(t), r * sin(t)) for t in [(a + (b - a) * i / n) * pi / 180 for i in range(n + 1)]]
        line = [(0, 0), *ring]
        uv = [((.5 if right else 0) + .25 * (1 + .98 * x / r), .5 * (1 + .98 * y / r)) for x, y in line]
        for i in range(n):
            p.add([(*line[0], high), (*line[i + 1], high), (*line[i + 2], high)], [(0, 1, 2)], "print", uv=[uv[0], uv[i + 1], uv[i + 2]])
        return p
    page = [wedge("drawn", 0, 360, .008, False, 40)]
    page += [wedge(name, 45 + 90 * i, 135 + 90 * i, .013, True, 12) for i, name in enumerate(("justice", "others", "courage", "measure"))]
    edge = Part("edge")
    m = 40
    loop = lambda q, h: [(q * cos(2 * pi * i / m), q * sin(2 * pi * i / m), h) for i in range(m)]
    edge.add(*kit.rings([loop(r + .16, 0), loop(r + .07, .02), loop(r - .005, .006)], False, False), "earth")
    told_with("goodring", [edge], page, 40)
