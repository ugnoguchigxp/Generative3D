"""Ulugh Beg's observatory as it may have stood: a drum of three storeys, 32 bays round, and a gate. Its remains tell only
how wide it was; the front is made after the brick and tile of Samarkand's schools of those years. Z up, the gate at -Y.
Run through make.ts."""
import os
import sys
from math import cos, pi, sin, tan

import bpy
import numpy as np
from mathutils import Matrix, Vector

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../stage-props"))
import kit
from kit import Part

work = sys.argv[sys.argv.index("--") + 1]
ROUND, MANY, FLOOR = 23.0, 32, 9.6
HALF = ROUND * tan(pi / MANY)
BRICK, TILE = 2.25, 0.62
kit.STUFFS.update({
    "marble": ((0.71, 0.69, 0.63), 0), "ivory": ((0.80, 0.74, 0.61), 0), "cobalt": ((0.21, 0.30, 0.42), 0),
    "turquoise": ((0.33, 0.52, 0.53), 0), "plaster": ((0.69, 0.61, 0.50), 0), "wood": ((0.34, 0.24, 0.17), 0),
    "paint-pane": ((0.13, 0.11, 0.10), 0),
})
# Half the way across, and how far up: steep at the foot, almost straight to the point.
BOW = [(1, 0), (0.975, 0.2), (0.89, 0.42), (0.73, 0.62), (0.5, 0.79), (0.25, 0.905), (0, 1)]


def painted(name, size, of):
    """`of(x, y)`: the colours over a square that repeats, seen from its lower left corner."""
    y, x = np.mgrid[0:size, 0:size]
    rgb = np.clip(of(x, y), 0, 1)
    made = bpy.data.images.new(name, size, size)
    made.pixels.foreach_set(np.dstack([rgb, np.ones((size, size))]).astype(np.float32).ravel())
    made.filepath_raw, made.file_format = os.path.join(work, name + ".png"), "PNG"
    made.save()
    bpy.data.images.remove(made)
    kit.picture("paint-" + name, os.path.join(work, name + ".png"))


def bricks(x, y):
    row, col = y // 8, (x + (y // 8 % 2) * 8) // 16
    tone = np.random.default_rng(1420).uniform(0.86, 1.08, (32, 17))[row, col % 16][..., None]
    out = np.array([0.71, 0.57, 0.41]) * tone
    # Glazed heads among the bare ones draw a net of lozenges, with a small star in each.
    half = x // 8
    net = ((half + row) % 32 == 0) | ((half - row) % 32 == 0)
    away = np.abs((half % 32) - 16) + np.abs(row - 16)
    away2 = np.abs((half + 16) % 32 - 16) + np.abs((row + 16) % 32 - 16)
    star = np.minimum(away, away2)
    out[net] = np.array([0.24, 0.34, 0.46])
    out[(star < 3)] = np.array([0.35, 0.53, 0.53])
    out[(y % 8 == 0) | (((x + (row % 2) * 8) % 16 == 0) & ~net)] *= 0.84
    return out


def stars(x, y):
    size = x.shape[0]
    u, v = (x + 0.5) / size * 2 - 1, (y + 0.5) / size * 2 - 1
    def star(u, v, r):
        a, b = np.abs(u), np.abs(v)
        return np.minimum(np.maximum(a, b), (a + b) / 2 ** 0.5) / r
    out = np.empty((*x.shape, 3))
    out[:] = (0.21, 0.31, 0.44)
    mid = star(u, v, 0.70)
    out[mid < 1] = (0.79, 0.73, 0.60)
    out[mid < 0.83] = (0.32, 0.51, 0.52)
    out[mid < 0.45] = (0.79, 0.73, 0.60)
    out[mid < 0.27] = (0.66, 0.49, 0.29)
    far = star(1 - np.abs(u), 1 - np.abs(v), 0.36)
    out[far < 1] = (0.79, 0.73, 0.60)
    out[far < 0.66] = (0.21, 0.31, 0.44)
    return out


class Front(Part):
    """Places are (x, how deep behind the face, z); `lies`: where the face is."""

    def __init__(self, name, lies=-ROUND):
        super().__init__(name)
        self.lies = lies

    def face(self, places, of, uv=None):
        own = [Vector((x, d + self.lies, z)) for x, d, z in places]
        if of in ("paint-brick", "paint-tile") and not uv:
            n = (own[1] - own[0]).cross(own[2] - own[0]).normalized()
            along = Vector((0, 0, 1)).cross(n)
            along = along.normalized() if along.length > 0.3 else Vector((1, 0, 0))
            up = n.cross(along)
            uv = [(p.dot(along), p.dot(up)) for p in own]
        by = BRICK if of == "paint-brick" else TILE
        self.add(own, [tuple(range(len(own)))], of, uv=uv and [(a / by, b / by) for a, b in uv])

    def box(self, x0, x1, d0, d1, z0, z1, of, sides="ftblr", front=None):
        """`d0` is its front. Of its sides: f front, t top, b below, l left, r right."""
        for side, places in {
            "f": [(x0, d0, z0), (x1, d0, z0), (x1, d0, z1), (x0, d0, z1)],
            "t": [(x0, d0, z1), (x1, d0, z1), (x1, d1, z1), (x0, d1, z1)],
            "b": [(x0, d1, z0), (x1, d1, z0), (x1, d0, z0), (x0, d0, z0)],
            "l": [(x0, d1, z0), (x0, d0, z0), (x0, d0, z1), (x0, d1, z1)],
            "r": [(x1, d0, z0), (x1, d1, z0), (x1, d1, z1), (x1, d0, z1)],
        }.items():
            if side in sides:
                self.face(places, front if front and side == "f" else of)

    def course(self, z0, z1, proud, of, front=None, back=0.0, half=HALF):
        """What runs round the whole drum: its ends meet those of the next."""
        a, b = half * (ROUND + proud) / ROUND, half * (ROUND - back) / ROUND
        self.face([(-a, -proud, z0), (a, -proud, z0), (a, -proud, z1), (-a, -proud, z1)], front or of)
        self.face([(-a, -proud, z1), (a, -proud, z1), (b, back, z1), (-b, back, z1)], of)
        self.face([(-b, back, z0), (b, back, z0), (a, -proud, z0), (-a, -proud, z0)], of)

    def teeth(self, x0, x1, many, z0, z1, d, proud, of):
        """A row of small corbels, each a ridge that grows out of the wall."""
        s = (x1 - x0) / many
        for i in range(many):
            a = x0 + s * i
            foot, ridge = (a + s / 2, d, z0), (a + s / 2, d - proud, z1)
            self.face([(a, d, z1), foot, ridge], of)
            self.face([foot, (a + s, d, z1), ridge], of)

    def arch(self, x, a, foot, spring, rise, d=0.0):
        """From the left foot over the top to the right one."""
        right = [(x + a * u, d, spring + rise * v) for u, v in BOW]
        left = [(2 * x - p, e, z) for p, e, z in right[:-1]]
        return [(x - a, d, foot), *left, *right[::-1], (x + a, d, foot)]

    def pierced(self, x0, x1, z1, line, of, over=None):
        """The wall round an arch, from its feet to `z1`. `over`: what lies beside its bow."""
        d, foot = line[0][1], line[0][2]
        spring = line[1][2]
        for a, b, side in [(x0, line[0][0], 0), (line[-1][0], x1, 1)]:
            self.face([(a, d, foot), (b, d, foot), (b, d, spring), (a, d, spring)], of)
            self.face([(a, d, spring), (b, d, spring), (b, d, z1), (a, d, z1)], over or of)
        for p, q in zip(line[1:-1], line[2:-1]):
            self.face([p, q, (q[0], d, z1), (p[0], d, z1)], over or of)

    def reveal(self, line, deep, of):
        """The inner side of an arch."""
        for p, q in zip(line, line[1:]):
            back = [(it[0], it[1] + deep, it[2]) for it in (p, q)]
            self.face([p, back[0], back[1], q], of)

    def lip(self, line, wide, proud, of):
        """A band round an arch that stands out of the wall."""
        x = (line[0][0] + line[-1][0]) / 2
        a = line[-1][0] - x
        top, foot = max(p[2] for p in line), line[0][2]
        spring = line[1][2]
        outer = [(x + (p - x) * (a + wide) / a, d - proud, z if z <= spring else spring + (z - spring) * (top - spring + wide * 1.35) / (top - spring))
                 for p, d, z in line]
        inner = [(p, d - proud, z) for p, d, z in line]
        for i in range(len(line) - 1):
            self.face([inner[i], inner[i + 1], outer[i + 1], outer[i]], of)
            self.face([outer[i], outer[i + 1], (outer[i + 1][0], line[0][1], outer[i + 1][2]), (outer[i][0], line[0][1], outer[i][2])], of)
            self.face([line[i], line[i + 1], inner[i + 1], inner[i]], of)

    def niche(self, x, a, deep, foot, spring, rise, d, of, vault, sides=6, tiers=4):
        """Half a many-sided room behind an arch; its vault climbs in steps that hang over, as stalactites do."""
        def ring(k, much, z, notch=0.0):
            out = []
            for i in range(sides * (2 if notch else 1) + 1):
                turn = pi - pi * i / (sides * (2 if notch else 1))
                r = much * (1 - notch * (i % 2))
                out.append((x + a * r * cos(turn), d + deep * r * sin(turn), z))
            return out
        low, high = ring(0, 1, foot), ring(0, 1, spring)
        for i in range(sides):
            self.face([low[i], low[i + 1], high[i + 1], high[i]], of)
        steps = [(1, 0)] + [(1 - (k / tiers) ** 1.7, k / tiers) for k in range(1, tiers + 1)]
        for k in range(tiers):
            (r0, z0), (r1, z1) = steps[k], steps[k + 1]
            notch = 0.09 if k else 0.0
            many = sides * 2 if k else sides
            wall = ring(0, r0, spring + rise * z0, notch)
            up = ring(0, r0 * 0.97 + r1 * 0.03, spring + rise * z1, notch)
            for i in range(many):
                self.face([wall[i], wall[i + 1], up[i + 1], up[i]], vault[k % len(vault)])
            if r1 > 0.02:
                next_ = ring(0, r1, spring + rise * z1, 0.09)
                turn = lambda i: next_[i] if many == sides * 2 else next_[2 * i]
                for i in range(many):
                    self.face([up[i], up[i + 1], turn(i + 1), turn(i)], "ivory")
            else:
                mid = (x, d, spring + rise)
                for i in range(many):
                    self.face([up[i], up[i + 1], mid], "ivory")

    def frame(self, x, a, z0, z1, wide, proud, of, edge):
        """A band of tile up one side, across and down the other."""
        self.box(x - a, x - a + wide, -proud, 0, z0, z1, edge, "flr", of)
        self.box(x + a - wide, x + a, -proud, 0, z0, z1, edge, "flr", of)
        self.box(x - a + wide, x + a - wide, -proud, 0, z1 - wide, z1, edge, "fb", of)
        self.face([(x - a, -proud, z1), (x + a, -proud, z1), (x + a, 0, z1), (x - a, 0, z1)], edge)

    def column(self, x, d, r, z0, z1, of, sides=8, cap="turquoise", twist=0.0):
        """Half of it stands out of the wall."""
        rows = [(1.45, z0, "marble"), (1.45, z0 + 1.1 * r, "marble"), (1, z0 + 2 * r, of), (1, z1 - 3 * r, cap), (1.6, z1 - 0.9 * r, cap), (1.6, z1, cap)]
        turns = [pi + 0.2 - (pi + 0.4) * i / (sides // 2 + 1) for i in range(sides // 2 + 2)]
        for (r0, a, own), (r1, b, _) in zip(rows, rows[1:]):
            for i, (p, q) in enumerate(zip(turns, turns[1:])):
                places = [(x + r * k * cos(t), d - r * k * sin(t), z) for t, k, z in [(p, r0, a), (q, r0, a), (q, r1, b), (p, r1, b)]]
                uv = None
                if own.startswith("paint"):
                    s = r * 0.9
                    uv = [(s * i, a), (s * (i + 1), a + twist), (s * (i + 1), b + twist), (s * i, b)]
                self.face(places, own, uv)

    def merlons(self, x0, x1, many, z, high, d, thick):
        s = (x1 - x0) / many
        for i in range(many):
            a, b, m = x0 + s * (i + 0.12), x0 + s * (i + 0.88), x0 + s * (i + 0.5)
            low = z + high * 0.55
            line = [(a, z), (b, z), (b, low), (m, z + high), (a, low)]
            self.face([(p, d, q) for p, q in line], "plaster")
            self.face([(p, d + thick, q) for p, q in line[::-1]], "plaster")
            for (p, q), (u, v) in zip(line[1:], [*line[2:], line[0]]):
                self.face([(p, d, q), (p, d + thick, q), (u, d + thick, v), (u, d, v)], "plaster")


def joint(it, z0, z1):
    """What hides the seam to the next bay, and the seat of the storey over it."""
    it.column(-HALF, 0.04, 0.27, z0, z1, "paint-tile", twist=0.18)


def window(it, x, a, foot, high, d, proud=0.05):
    """A door or window with a pane that can be lit."""
    line = it.arch(x, a, foot, foot + high - 1.35 * a, 1.35 * a, d)
    it.lip(line, 0.13, proud, "cobalt")
    pane = [(p, d - 0.012, z) for p, d, z in line]
    it.face(pane[::-1], "paint-pane")
    for u in (-0.33, 0.33):
        it.box(x + u * a - 0.03, x + u * a + 0.03, d - 0.05, d, foot, foot + high - 1.35 * a * 0.72, "wood", "flr")
    for v in (0.28, 0.56):
        it.box(x - a, x + a, d - 0.04, d, foot + high * v - 0.03, foot + high * v + 0.03, "wood", "ftb")


def ends(it, z1, d=3.0):
    """Its back, seen when what stood before it has fallen."""
    k = HALF * (ROUND - d) / ROUND
    it.face([(k, d, 0), (-k, d, 0), (-k, d, z1), (k, d, z1)], "plaster")


def ground():
    it = Front("ground")
    a, spring, rise = 1.42, 4.7, 2.2
    line = it.arch(0, a, 0.55, spring, rise)
    it.pierced(-HALF, HALF, 9.15, line, "paint-brick", "paint-tile")
    it.lip(line, 0.16, 0.09, "turquoise")
    it.niche(0, a, 1.35, 0.55, spring, rise, 0, "plaster", ["plaster", "cobalt", "plaster", "turquoise"], sides=5)
    it.face([(-a, 0, 0.55), (a, 0, 0.55), (a, 1.4, 0.55), (-a, 1.4, 0.55)], "marble")
    window(it, 0, 0.42, 0.62, 2.7, 1.25)
    it.frame(0, 1.93, 1.15, 7.85, 0.3, 0.12, "paint-tile", "ivory")
    for side in (-1, 1):
        x0, x1 = sorted((side * (a + 0.02), side * (HALF + 0.03)))
        it.box(x0, x1, -0.24, 0, -1.6, 1.0, "marble", "ftlr")
    it.box(-a - 0.02, a + 0.02, -0.3, 0, -1.6, 0.55, "marble", "ft")
    it.course(8.02, 8.62, 0.05, "ivory", "paint-tile")
    it.teeth(-HALF, HALF, 7, 8.62, 9.12, -0.05, 0.3, "ivory")
    it.course(9.12, 9.6, 0.36, "plaster", "paint-brick")
    joint(it, 0.95, 8.95)
    ends(it, 9.6)
    return it


def middle():
    it = Front("middle")
    a, spring, rise = 1.42, 5.0, 2.1
    line = it.arch(0, a, 0.5, spring, rise)
    it.pierced(-HALF, HALF, 9.15, line, "paint-brick", "paint-tile")
    it.face([(-HALF, 0, 0), (HALF, 0, 0), (HALF, 0, 0.5), (-HALF, 0, 0.5)], "paint-brick")
    it.lip(line, 0.16, 0.09, "turquoise")
    it.reveal(line, 0.75, "plaster")
    it.face([(-a, 0, 0.5), (a, 0, 0.5), (a, 0.75, 0.5), (-a, 0.75, 0.5)], "marble")
    it.face([(-a, 0.75, 0.5), (a, 0.75, 0.5), (a, 0.75, 7.2), (-a, 0.75, 7.2)], "paint-brick")
    for x in (-0.68, 0.68):
        window(it, x, 0.42, 1.55, 2.9, 0.74)
    window(it, 0, 0.36, 4.95, 1.25, 0.74)
    # A slab with a cut-out net, for the hands.
    it.box(-a, a, 0.08, 0.2, 0.5, 1.35, "marble", "ft")
    for x in (-0.95, -0.32, 0.32, 0.95):
        it.face([(x - 0.25, 0.07, 0.92), (x, 0.07, 0.62), (x + 0.25, 0.07, 0.92), (x, 0.07, 1.22)], "cobalt")
    it.frame(0, 1.93, 0.35, 7.85, 0.3, 0.12, "paint-tile", "ivory")
    it.course(8.02, 8.62, 0.05, "ivory", "paint-tile")
    it.teeth(-HALF, HALF, 7, 8.62, 9.12, -0.05, 0.3, "ivory")
    it.course(9.12, 9.6, 0.36, "plaster", "paint-brick")
    joint(it, 0, 8.95)
    ends(it, 9.6)
    return it


def gallery():
    """The top: one walks behind the arches, round the whole of it."""
    it = Front("gallery")
    a, spring, rise = 1.62, 4.75, 2.35
    line = it.arch(0, a, 0.3, spring, rise)
    it.pierced(-HALF, HALF, 9.05, line, "paint-brick", "paint-tile")
    it.lip(line, 0.14, 0.09, "turquoise")
    it.reveal(line, 0.5, "plaster")
    k = lambda d: HALF * (ROUND - d) / ROUND
    d = 2.7
    it.face([(-HALF, 0, 0), (HALF, 0, 0), (HALF, 0, 0.3), (-HALF, 0, 0.3)], "paint-brick")
    it.face([(-HALF, 0, 0.3), (HALF, 0, 0.3), (k(d), d, 0.3), (-k(d), d, 0.3)], "plaster")
    it.face([(-k(d), d, 0.3), (k(d), d, 0.3), (k(d), d, 7.6), (-k(d), d, 7.6)], "plaster")
    it.face([(-k(d), d, 7.6), (k(d), d, 7.6), (k(0.5), 0.5, 7.6), (-k(0.5), 0.5, 7.6)], "plaster")
    window(it, 0, 0.62, 0.32, 3.1, d - 0.02)
    it.box(-a, a, 0.1, 0.24, 0.3, 1.25, "marble", "ft")
    for x in (-1.2, -0.6, 0, 0.6, 1.2):
        it.face([(x - 0.24, 0.09, 0.78), (x, 0.09, 0.46), (x + 0.24, 0.09, 0.78), (x, 0.09, 1.1)], "cobalt")
    it.course(7.75, 8.5, 0.06, "ivory", "paint-tile")
    joint(it, 0, 8.7)
    ends(it, 9.6)
    # Two rows of corbels carry the edge of the roof.
    it.teeth(-HALF, HALF, 7, 8.5, 9.0, -0.06, 0.3, "ivory")
    it.course(9.0, 9.12, 0.4, "cobalt")
    it.teeth(-HALF * 1.017, HALF * 1.017, 8, 9.12, 9.6, -0.4, 0.3, "ivory")
    it.course(9.12, 9.62, 0.38, "ivory")
    it.course(9.6, 10.05, 0.74, "plaster", "paint-tile", back=0.2)
    it.merlons(-HALF * 1.03, HALF * 1.03, 4, 10.05, 1.15, -0.62, 0.3)
    return it


def roof():
    it = Part("roof")
    line = [((ROUND - 0.2) * sin(2 * pi * (i + 0.5) / MANY), -(ROUND - 0.2) * cos(2 * pi * (i + 0.5) / MANY), 3 * FLOOR + 0.3) for i in range(MANY)]
    it.add(line, [tuple(range(MANY))], "plaster")
    return it


def gate():
    it = Front("gate", -ROUND - 3.4)
    w, a, high, spring, rise = 5.7, 3.2, 16.6, 7.6, 4.5
    line = it.arch(0, a, 0.3, spring, rise)
    it.pierced(-w, w, high, line, "paint-brick", "paint-tile")
    it.lip(line, 0.3, 0.16, "turquoise")
    it.niche(0, a, 2.7, 0.3, spring, rise, 0, "paint-brick", ["plaster", "cobalt", "plaster", "turquoise", "plaster"], sides=7, tiers=6)
    it.face([(-a, 0, 0.3), (a, 0, 0.3), (a, 2.8, 0.3), (-a, 2.8, 0.3)], "marble")
    window(it, 0, 0.62, 0.35, 3.3, 2.62, 0.09)
    it.frame(0, 4.05, 1.5, 13.35, 0.42, 0.14, "cobalt", "ivory")
    it.frame(0, 5.2, 1.5, 14.9, 0.8, 0.2, "paint-tile", "ivory")
    for side in (-1, 1):
        x0, x1 = sorted((side * (a + 0.02), side * (w + 0.7)))
        it.box(x0, x1, -0.6, 4.4, -1.8, 1.3, "marble", "ftlr")
        x = side * w
        places = [(x, 0, -1.8), (x, 4.4, -1.8), (x, 4.4, high), (x, 0, high)]
        it.face(places if side > 0 else places[::-1], "paint-brick")
        it.column(x, 0.1, 0.42, 1.3, high + 0.2, "paint-tile", twist=0.3)
        for k, (r0, z0, r1, z1) in enumerate([(0.5, high + 0.2, 0.62, high + 0.9), (0.62, high + 0.9, 0.42, high + 1.6), (0.42, high + 1.6, 0.02, high + 2.4)]):
            for i in range(8):
                p, q = 2 * pi * i / 8, 2 * pi * (i + 1) / 8
                it.face([(x + r * cos(t), 0.1 + r * sin(t), z) for r, t, z in [(r0, p, z0), (r0, q, z0), (r1, q, z1), (r1, p, z1)]], "turquoise")
    for k in range(3):
        it.box(-a - 0.02, a + 0.02, -0.35 - 0.35 * k, 0, -1.8, 0.3 - 0.17 * k, "marble", "ftlr")
    it.teeth(-w, w, 15, 15.1, 15.8, 0, 0.38, "ivory")
    it.box(-w, w, -0.42, 0, 15.8, high, "plaster", "ftlr", "paint-tile")
    it.merlons(-w + 0.4, w - 0.4, 9, high, 1.3, -0.34, 0.34)
    it.face([(-w, 0, high), (w, 0, high), (w, 4.4, high), (-w, 4.4, high)], "plaster")
    return it


kit.fresh()
painted("brick", 256, bricks)
painted("tile", 96, stars)
objects = [p.built(1) for p in (ground(), middle(), gallery(), roof(), gate())]
kit.opened(objects, far=2.2, least=0.42, steps=8, off=0.02)
kit.mixed(objects)
for level, name in enumerate("abc"):
    first = objects[level]
    for i in range(MANY):
        it = first if i == 0 else bpy.data.objects.new(name, first.data)
        if i:
            bpy.context.scene.collection.objects.link(it)
        it.name = f"{name}{i}"
        it.matrix_world = Matrix.Rotation(2 * pi * i / MANY, 4, "Z") @ Matrix.Translation((0, 0, level * FLOOR))
kit.told("observatory", objects, "observatory")
