"""The sea fight that Laches tells of: the deck that one stands on, the water beside it, a transport that goes by close at hand,
and a spear with a sickle at its end that has caught in the ropes of that (`seafight`). The audience is on -Y; the foot of the
model is at the mark, and whoever stands there is ROW behind that. See src/props/modelled/laches.ts for how the ship and the spear go."""
from math import cos, pi, sin

from mathutils import Matrix, Vector

import kit
from kit import Part, block, lathe, swept, tube
from measuring import done
from whichlight import box, rod

# Where the spear hangs in the ropes, and how long it is from there to its end. (The same are in laches.ts.)
ROW = 0.60
HOOK = (12.6, ROW + 0.68, 1.42)
LONG = 3.0
# The near side of the ship, and that of the deck.
SHIP, EDGE = ROW + 0.62, ROW + 0.50
# How far the deck is in front of the mark, and from where to where it goes along; how high the water is beside it; the middle of the ship.
FRONT, ENDS, WATER, ALONG = 2.3, (-1.5, 18.0), 0.24, 10.2


def begin():
    kit.fresh()
    kit.STUFFS.update({name: (rgb, 0.0) for name, rgb in {
        "deck": (.66, .55, .41), "seam": (.47, .38, .29), "beam": (.50, .37, .27), "water": (.27, .41, .47),
        "crest": (.60, .71, .70), "hull": (.44, .33, .25), "strake": (.62, .47, .31), "inside": (.57, .46, .34),
        "rope": (.72, .64, .48), "cloth": (.83, .77, .64), "shaft": (.62, .47, .30), "rock": (.45, .44, .42),
    }.items()})


def deck(p):
    (x0, x1), wide = ENDS, FRONT + EDGE
    middle, long = (x0 + x1) / 2, x1 - x0
    # (It hides the water that is under it; the feet of whoever stands on it go in no deeper than their soles.)
    box(p, (middle, EDGE - wide / 2, .006), (long, wide, .012), "deck")
    for k in range(1, 6):
        box(p, (middle, EDGE - wide * k / 6, .0125), (long, .016, .003), "seam")
    for i in range(13):
        for k in range(2):
            j = (2 * i + 3 * k) % 6
            box(p, (x0 + .7 + 1.45 * i + .7 * k, EDGE - wide * (j + .5) / 6, .0125), (.016, wide / 6, .003), "seam")
    # The low rail along the water, on all sides.
    for y in (EDGE, -FRONT):
        box(p, (middle, y, .13), (long + .1, .11, .25), "beam", .02)
        box(p, (middle, y, .27), (long + .16, .17, .045), "strake", .012)
    for x in ENDS:
        box(p, (x, EDGE - wide / 2, .13), (.11, wide, .25), "beam", .02)
        box(p, (x, EDGE - wide / 2, .27), (.17, wide, .045), "strake", .012)


def stern(p):
    """What tells the deck from a landing stage: at its end the sides sweep up, and boards rise from there in a fan that is
    bent in over the deck, as on the warships of Athens; and one of the two oars that it is steered with."""
    end, middle = ENDS[1], (EDGE - FRONT) / 2
    # So far along, and how high its side is there.
    sweep = [(-3.6, .27), (-2.6, .33), (-1.7, .46), (-.9, .68), (-.3, .95), (.12, 1.22)]
    for y in (EDGE, -FRONT):
        for (a, low), (b, high) in zip(sweep, sweep[1:]):
            p.add(*block((b - a + .02, .07, .02), ((end + (a + b) / 2), y, .26)), "beam")
            for side in (-.035, .035):
                quad = [(end + a, y + side, .2), (end + b, y + side, .2), (end + b, y + side, high), (end + a, y + side, low)]
                p.add(quad, [(0, 1, 2, 3) if side < 0 else (3, 2, 1, 0)], "beam")
        p.add(*tube([(end + a, y, up) for a, up in sweep], .055, 6), "strake")
    # From one side to the other, and what the fan stands on.
    wide = EDGE + FRONT
    p.add(*block((.09, wide, .95), (end + .06, middle, .68), .02), "beam")
    p.add(*tube([(end + .10, y, 1.22 - .16 * (1 - (2 * (y - middle) / wide) ** 2)) for y in (EDGE, .45, middle, -1.65, -FRONT)], .055, 6), "strake")
    fan = [(.10, .30), (.34, .95), (.42, 1.60), (.24, 2.25), (-.18, 2.72), (-.74, 2.92)]
    for i in range(5):
        k = i - 2
        line = []
        for j, (out, up) in enumerate(fan):
            t = j / (len(fan) - 1)
            # (They part as they go up, the outer ones the furthest.)
            line.append((end + out + .11 * i * t - .10 * t, middle + .10 * k * (1 + .5 * t), up + .13 * i * t * t))
        p.add(*tube(line, [.055, .055, .05, .045, .036, .018], 5), "strake" if i % 2 else "beam")
    p.add(*tube([(end + .36, middle - .34, 1.52), (end + .36, middle + .34, 1.52)], .045, 6), "beam")
    # The oar.
    y = -FRONT - .12
    rod(p, (end - 1.9, y + .1, 1.35), (end + .1, y - .22, .30), .035, "strake", 6)
    rod(p, (end - 1.95, y + .1, 1.33), (end - 1.75, y + .42, 1.42), .02, "beam", 5)
    p.add(*block((.75, .03, .24), (end + .28, y - .26, .22), .01), "strake")


def sea(p, holes):
    """The water all round, over the sand that the stage has there; none within what floats on it: from y to y, from x to x."""
    far = (-60, 75, -45, 60)
    def flat(x0, x1, y0, y1):
        p.add([(x0, y0, WATER), (x1, y0, WATER), (x1, y1, WATER), (x0, y1, WATER)], [(0, 1, 2, 3)], "water")
    at = far[2]
    for x0, x1, y0, y1 in sorted(holes, key=lambda h: h[2]):
        flat(far[0], far[1], at, y0)
        flat(far[0], x0, y0, y1)
        flat(x1, far[1], y0, y1)
        at = y1
    flat(far[0], far[1], at, far[3])
    for i in range(110):
        x, y = -14 + (i * 7.3) % 44, 24 - (i * 2.77) % 42
        if any(x0 - 1 < x < x1 + 1 and y0 - .2 < y < y1 + .2 for x0, x1, y0, y1 in holes):
            continue
        rod(p, (x, y, WATER + .004), (x + .5 + .2 * (i % 4), y + .03 * (i % 3), WATER + .004), .013, "crest", 3)


def ship(p):
    """A round ship for loads, its bow to the left. (One side is as the other.)"""
    many, half, high = 16, 5.2, .80
    def wide(t):
        return 1.22 * max(0.0, 1 - abs(2 * t - 1) ** 3.2) ** .7
    def rim(t):
        return high + .55 * abs(2 * t - 1) ** 3
    middle = SHIP + 1.22
    rows = [(0, .72), (.42, .94), (.82, 1.0), (1, 1.0)]
    places, faces = [], []
    for s in (-1, 1):
        for i in range(many + 1):
            t = i / many
            for up, out in rows:
                places.append((-half + 2 * half * t, middle + s * wide(t) * out, up * rim(t)))
    n = len(rows)
    for k in range(2):
        for i in range(many):
            for j in range(n - 1):
                a = k * (many + 1) * n + i * n + j
                quad = (a, a + n, a + n + 1, a + 1)
                faces.append(quad if k == 0 else quad[::-1])
    p.add(places, faces, "hull")
    # Its wales, the rail, and the boards that one stands on within.
    for up, r, of in ((.60, .035, "strake"), (1.0, .045, "strake")):
        for s in (-1, 1):
            p.add(*tube([(-half + 2 * half * i / many, middle + s * (wide(i / many) * (1 if up == 1 else .985) + .01), up * rim(i / many)) for i in range(many + 1)], r, 5), of)
    inside = [(-half + 2 * half * i / many, middle - wide(i / many) * .96, .40) for i in range(1, many)]
    back = [(x, 2 * middle - y, z) for x, y, z in inside]
    p.add(inside + back[::-1], [tuple(range(len(inside) * 2))], "inside")
    for s in (-1, 1):
        # (Out of the hull, and up from its rail.)
        p.add(*tube([(s * (half + out), middle, up) for out, up in ((-.10, .62), (-.02, 1.05), (.07, 1.40), (.17, 1.68), (.20, 1.90), (.13, 2.08))], .055, 6), "strake")
    # Mast, yard, the sail that is taken up, and the ropes from the top of the mast to the rail.
    top = 5.4
    rod(p, (0, middle, .3), (0, middle, top), .075, "beam", 8)
    rod(p, (-2.5, middle - .1, 4.6), (2.5, middle - .1, 4.6), .05, "beam", 6)
    p.add(*tube([(-2.4 + .4 * i, middle - .15, 4.40 + .07 * (i % 2)) for i in range(13)], .16, 7), "cloth")
    x, y, z = HOOK
    hook = (x - ALONG, y, z)
    foot = (x - ALONG + .42, y - .02, high)
    share = (z - high) / (top - .2 - high)
    # (The rope that the spear is in goes right through its hook.)
    head = tuple(f + (h - f) / share for f, h in zip(foot, hook))
    p.add(*tube([foot, hook, head], .017, 5), "rope")
    for x0 in (-1.5, -.4, 1.2):
        p.add(*tube([(x0, y - .02, high), (x0 * .1, middle - .05, top - .2)], .017, 5), "rope")
    p.add(*tube([(half, middle, 1.4), (0, middle, top)], .017, 5), "rope")
    p.places = [Vector((x + ALONG, y, z)) for x, y, z in p.places]


def spear(p):
    """It lies level, its hook at HOOK and its end toward +x."""
    x, y, z = HOOK
    rod(p, (x - LONG, y, z), (x + .02, y, z), .019, "shaft", 8)
    p.add(*lathe([(.026, 0), (.026, .07), (.012, .12)], 8), "iron", Matrix.Translation((x - LONG, y, z)) @ Matrix.Rotation(-pi / 2, 4, "Y"))
    p.add(*lathe([(.027, 0), (.027, .10)], 8), "iron", Matrix.Translation((x - .10, y, z)) @ Matrix.Rotation(pi / 2, 4, "Y"))
    # The point ahead, and the sickle that comes back over the rope.
    def leaf(line, widths, thick):
        places, faces = [], []
        for (a, b), w, (nx, nz) in zip(line, widths, normals(line)):
            places += [(x + a + nx * w, y, z + b + nz * w), (x + a, y - thick, z + b), (x + a - nx * w, y, z + b - nz * w), (x + a, y + thick, z + b)]
        for i in range(len(line) - 1):
            for k in range(4):
                a, b = 4 * i + k, 4 * i + (k + 1) % 4
                faces.append((a, a + 4, b + 4, b))
        p.add(places, faces, "steel")
    leaf([(0, 0), (.08, 0), (.20, 0), (.34, 0)], [.016, .034, .024, .001], .008)
    curve = [(.02 + .20 * sin(a), .20 - .20 * cos(a)) for a in [pi * k / 8 * 1.18 for k in range(9)]]
    leaf(curve, [.020, .027, .030, .030, .028, .024, .018, .010, .001], .007)
    # (All of it was written the other way round.)
    p.places = [Vector((2 * HOOK[0] - x, y, z)) for x, y, z in p.places]
    p.faces = [face[::-1] for face in p.faces]


def normals(line):
    out = []
    for i in range(len(line)):
        (a, b), (c, d) = line[max(0, i - 1)], line[min(len(line) - 1, i + 1)]
        far = ((c - a) ** 2 + (d - b) ** 2) ** .5
        out.append((-(d - b) / far, (c - a) / far))
    return out


def seafight():
    begin()
    water, round_it, own, going, held = Part("water"), Part("around"), Part("deck"), Part("ship"), Part("spear")
    # What somebody throws, beside the foot of whoever is five and a half metres off.
    stone = Part("stone")
    stone.add(*lathe([(.012, -.045), (.05, -.025), (.062, .008), (.04, .04), (.01, .05)], 7), "rock", Matrix.Translation((5.05, ROW - .32, .055)))
    sea(water, [(ENDS[0], ENDS[1], -FRONT, EDGE)])
    # The same with the ship on it that somebody stands in: that lies at the mark then.
    sea(round_it, [(-4.2, 4.2, ROW - .98, ROW + .98)])
    deck(own)
    stern(own)
    ship(going)
    spear(held)
    done("seafight", [water, round_it, own, going, held, stone])
