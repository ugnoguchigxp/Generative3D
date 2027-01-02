"""The five exhibits of The Bees' Map. Centimetres, laid flat to work on, then stood up facing the viewer.
The same colours and the same centre on the comb and the map let one dissolve into the other (modelled/bees.ts)."""
import math

from mathutils import Matrix

import kit
from kit import Part, ball, block, lathe, tube
from measuring import done, fresh, move, turned
from pendulums import strip

PALETTE = {
    "wax": (0.74, 0.49, 0.23), "honey": (0.92, 0.68, 0.28), "comb": (0.44, 0.26, 0.14),
    "fur": (0.69, 0.40, 0.16), "umber": (0.23, 0.15, 0.12), "eye": (0.13, 0.13, 0.16),
    "wingtip": (0.74, 0.83, 0.83), "vein": (0.39, 0.53, 0.54), "mark": (0.25, 0.72, 0.77),
    "pool": (0.46, 0.63, 0.66), "spruce": (0.13, 0.25, 0.25), "field": (0.23, 0.36, 0.31),
    "hedge": (0.40, 0.53, 0.36), "lilac": (0.48, 0.59, 0.85), "rose": (0.86, 0.39, 0.42),
    "petal": (0.86, 0.94, 1.0),
    "linen": (0.95, 0.90, 0.76), "pollen": (0.96, 0.75, 0.32), "skyline": (0.52, 0.84, 0.86),
}
STAND = move(z=1.02) @ turned(90, "X") @ Matrix.Scale(0.01, 4)


def polygon(part, xy, z, of, to=None):
    part.add([(x, y, z) for x, y in xy], [tuple(range(len(xy)))], of, to)


def disc(part, x, y, z, r, of, n=12):
    polygon(part, [(x + r * math.cos(i * math.tau / n), y + r * math.sin(i * math.tau / n)) for i in range(n)], z, of)


def bee(body, tail, detail=False, tag=True):
    """The thorax at the origin, antennae up. The waist is the pivot of the waggle."""
    n = 12 if detail else 6
    body.add(*ball(5, (0, 0, 5), (1, 1.09, 0.91), n, 6 if detail else 4), "fur")
    body.add(*ball(3.6, (0, 6, 4.6), (1.15, 0.89, 0.95), n, 5 if detail else 4), "umber")
    # Taper the successive dark and light bands together to a point.
    rows = [(0.3, -17), (2.6, -15), (3.7, -13), (4.3, -11), (4.5, -9), (4.3, -7), (3.6, -5), (1.8, -3)]
    for i in range(len(rows) - 1):
        tail.add(*lathe(rows[i:i+2], n, i == 0, i == len(rows)-2),
                 "umber" if i % 2 == 0 else "honey", move(z=5) @ turned(-90, "X"))
    for s in (-1, 1):
        body.add(*ball(1.8, (s*3, 6.5, 5.3), (0.85, 1.32, 1.15), n//2, 4), "eye")
        if detail:
            body.add(*ball(0.49, (s*3, 7.4, 7), n=6, m=3), "linen")
        body.add(*tube([(s*1.2, 8, 5), (s*1.8, 11, 6.8), (s*4.8, 13, 6)], [0.42, 0.35, 0.24], 4), "eye")
        for j, y in enumerate([8, -1, -11]):
            joint = (s*6.6, y*0.56, 3.7)
            body.add(*tube([(s*2, 3-j*3, 4), joint, (s*8.6, y, 0.65), (s*10.5, y+1-j, 0.44)],
                           [0.58, 0.88 if j == 2 else 0.67, 0.51, 0.3], 4), "umber")
        # A smaller hind wing underneath each forewing. A raised ridge along the leading edge.
        mirror = Matrix.Diagonal((s, 1, 1, 1))
        for k, (x, y) in enumerate([(11, -10), (16, -4)]):
            pts = [(3, 1), (x-5, y-2), (x-1, y-2), (x+1, y), (x, y+2), (x-3, y+3), (5, 3)]
            z = 7 + k
            body.add([(a, b, z + a*0.12) for a, b in pts] + [(9, y*0.5, z+1.7)],
                     [(i, (i+1)%7, 7) for i in range(7)], "vein" if not k else "wingtip", mirror)
            if detail:
                for line in [[(4, 2), (x-3, y+3), (x, y+2)], [(5, 1), (9, y*0.5), (x, y)]]:
                    body.add(*tube([(a, b, z + a*0.12 + (0.65 if a == 9 else 0.1)) for a, b in line], 0.15, 3), "vein", mirror)
    if tag:
        disc(body, 0, 0.8, 9.75, 3.05, "linen")
        disc(body, 0, -2.95, 9.55, 1.09, "mark", 8)
        if detail:
            strip(body, (-1.65, 2.35), (1.45, 2.35), 0.84, 9.88, "eye")
            strip(body, (1.1, 2.5), (-0.78, -1.03), 0.88, 9.9, "eye")


def markedbee():
    body = Part("still")
    bee(body, body, detail=True)
    # A large pinned model, back to the lens.
    body.add(*block((23, 3, 14), (0, -20.5, 0), 0.5), "walnut")
    body.add(*block((21, 0.6, 12), (0, -18.7, 0)), "wax")
    body.add(*tube([(0, -19, -2), (0, 0, -2), (0, 0, 3)], 0.85, 8), "vein")
    transform = move(z=0.88) @ turned(90, "X") @ Matrix.Scale(0.04, 4)
    body.places = [transform @ p for p in body.places]
    done("markedbee", [body], least=0.8)


def beedish():
    stand, scout = Part("still"), Part("guest-0")
    # Low field table, coloured paper, glass dish and reflections in the syrup.
    stand.add(*block((106, 80, 5), (0, 0, 38.5), 0.7), "pine")
    for x in [-44, 44]:
        for y in [-32, 32]:
            stand.add(*block((7, 7, 36), (x, y, 18)), "walnut")
    stand.add(*block((71, 68, 0.5), (0, 0, 41.25)), "enamel-navy", turned(5))
    stand.add(*lathe([(22, 41.5), (26, 42), (30, 49), (30, 50), (28, 50), (24, 43)], 32), "wingtip")
    stand.add(*lathe([(24, 43), (26.8, 48)], 32), "pool")
    for x, y, r in [(-10, 8, 3), (-4, 11, 1.6), (10, -9, 2), (14, -7, 0.8)]:
        disc(stand, x, y, 48.1, r, "linen")
    bee(scout, scout, tag=False)
    small = Matrix.Scale(0.01, 4)
    stand.places = [small @ p for p in stand.places]
    # A single mesh for the returning foragers. Heads point to the middle of the dish.
    places = [turned(a) @ move(y=-0.29, z=0.499) @ Matrix.Scale(0.005, 4) for a in [-58, 32, 128, 215]]
    done("beedish", [stand, scout], more=[("guest", places)], least=0.82)


def frame(face):
    part = Part("frame")
    part.add(*block((270, 186, 7), (0, 0, -4.5)), "walnut")
    part.add(*block((264, 180, 1), (0, 0, -0.55)), "pine")
    part.add(*block((260, 176, 1), (0, 0, 0)), face)
    for s in (-1, 1):
        part.add(*block((25, 9, 38), (s*108, -97.5, 0), 0.7), "walnut")
        for y in [-90, 90]:
            disc(part, s*132, y, 0.3, 1.7, "honey", 6)
    return part


def upright(name, solids, flats, more=()):
    for part in solids + flats:
        part.places = [STAND @ v for v in part.places]
    done(name, solids, flats, least=0.87, more=more)


def comb(part, rows, columns, r):
    for j in range(-rows, rows+1):
        for i in range(-columns, columns+1):
            x, y = math.sqrt(3)*r*(i + (j%2)/2), 1.5*r*j
            if x > 121:
                continue
            for radius, z, colour in [(r*0.94, 1, "wax"), (r*0.78, 1.3, "comb" if (i+2*j)%7 else "fur")]:
                polygon(part, [(x + radius*math.sin(-k*math.pi/3), y + radius*math.cos(k*math.pi/3)) for k in range(6)], z, colour)


def pointer(part, length, colour, z):
    polygon(part, [(-1.55, 0), (1.55, 0), (1.55, length-10), (6.2, length-10),
                   (0, length), (-6.2, length-10), (-1.55, length-10)], z, colour)


def glasshive():
    back = frame("umber")
    body, tail, path, up, arrow = (Part(it) for it in ["dancer", "abdomen", "loops", "vertical", "run"])
    bee(body, tail)
    for part in [body, tail]:
        part.places = [move(z=4.5) @ v for v in part.places]
    # Repeat one row of cells on staggered centres. Only one row is stored in the GLB.
    row = Part("wax-0")
    comb(row, 0, 7, 9.7)
    rows = [move((j%2-0.5)*math.sqrt(3)*0.0485, 0, j*0.1455) for j in range(-5, 6)]
    # Highlights on the outside of the pane. The middle must be optically clear.
    for s in [-1, 1]:
        for i in [0, 1]:
            strip(back, (s*(80+12*i), 85*s), (127*s, (22+16*i)*s), 5-i*3, 16, "wingtip")
    # The return paths are two half circles and a straight flank, matching the motion.
    for s in [-1, 1]:
        for y in [-20, 20]:
            for k in range(9):
                t = math.pi*k/8
                disc(path, s*(18-18*math.cos(t)), y+math.copysign(18*math.sin(t), y), 2.35, 1.38, "linen", 8)
        for k in range(-3, 4):
            disc(path, 36*s, k*5, 2.35, 1.38, "linen", 8)
    pointer(up, 70, "pollen", 2.6)
    pointer(arrow, 55, "skyline", 2.9)
    strip(arrow, (0, -20), (0, 0), 3.1, 2.9, "skyline")
    upright("glasshive", [back, body, tail], [path, up, arrow, row], [("wax", rows)])


def radial(angle, distance):
    return (math.sin(math.radians(angle))*distance, math.cos(math.radians(angle))*distance)


def meadow():
    back = frame("spruce")
    for s in [-1, 1]:
        for i in range(4):
            x, y = s*(94 + i*6), s*(-45 + i*24)
            strip(back, (s*70, y-16), (s*124, y+6), 19, 0.9, "field")
            for dy in [-5, 0, 5]:
                strip(back, (s*73, y-15+dy), (s*122, y+5+dy), 0.8, 1.1, "hedge")
        for x, y in [(112, -58), (98, -63), (86, -58), (-114, 69), (-102, 72)]:
            disc(back, s*x, s*y, 1.2, 6, "hedge", 8)
            disc(back, s*x-1, s*y+2, 1.4, 3.6, "leaf", 8)
    # The hive at the very centre is the common origin of both needles.
    back.add(*block((18, 14, 3), (0, -1, 4)), "honey")
    strip(back, (-11, 7), (11, 7), 4, 6, "linen")
    strip(back, (-6, -4), (6, -4), 3, 6, "umber")
    return back


def scentfield():
    back = meadow()
    other, towards = Part("other"), Part("towards")
    # Schematic of figures 6 and 7. The feeder is between two plates on the lower spoke.
    for angle in [0, 70, 164, 263]:
        strip(back, (0, 0), radial(angle, 78), 1.8, 1.5, "vein")
        for distance in [25, 46, 72]:
            x, y = radial(angle, distance)
            disc(back, x, y, 2, 6, "linen")
            disc(back, x, y, 2.25, 4.4, "lilac")
            for a in [0, 90, 180, 270]:
                dx, dy = radial(angle+a, 8.9)
                disc(towards if angle == 164 else other, x+dx, y+dy, 3, 2.25, "pollen", 8)
    x, y = radial(164, 59)
    disc(back, x, y, 2, 6.6, "linen")
    disc(back, x, y, 2.25, 5.2, "rose")
    upright("scentfield", [back], [other, towards])


def flower(part, x, y, colour, petals, z=4.2):
    for i in range(petals):
        angle = (i*360/petals)
        xy = [(-2, 1), (2, 1), (4, 9), (2.7, 12), (0, 11.4), (-2.7, 12), (-4, 9)]
        polygon(part, xy, z, colour, move(x, y) @ turned(angle))
    disc(part, x, y, z+0.4, 5.2, "umber")
    disc(part, x, y, z+0.6, 4.1, "pollen")


def flowermap():
    back = meadow()
    sun, guide, course, flowers, overlay, scout = (Part(it) for it in ["sun", "guide", "course", "flowers", "overlay", "flier"])
    flower(back, *radial(-35, 49), "lilac", 6, z=5.8)
    flower(flowers, *radial(25, 32), "rose", 5)
    flower(flowers, *radial(25, 68), "petal", 9)
    comb(overlay, 1, 2, 9)
    # Sun bearing, comb vertical and waggle run turn independently.
    for a in range(0, 360, 30):
        polygon(sun, [(-2.25, 11), (2.25, 11), (0, 15)], 6, "pollen", move(y=76) @ turned(a))
    disc(sun, 0, 76, 6, 10, "pollen", 20)
    disc(sun, 0, 76, 6.3, 7, "linen", 20)
    pointer(guide, 60, "pollen", 5.2)
    pointer(course, 54, "skyline", 5.5)
    for i in range(1, 4):
        disc(course, *radial(i*10, 18), 5.6, 1.1, "linen", 8)
    bee(scout, scout, tag=False)
    scout.places = [move(z=7) @ Matrix.Scale(0.62, 4) @ v for v in scout.places]
    upright("flowermap", [back, scout], [sun, guide, course, flowers, overlay])


def built(name):
    fresh()
    kit.STUFFS.update({colour: (rgb, 0.0) for colour, rgb in PALETTE.items()})
    globals()[name]()
