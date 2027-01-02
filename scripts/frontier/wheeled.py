"""The covered wagon and the stagecoach: they stand along z, their fronts to +z, without horses."""
import math

from base import (BRASS, BLUE, CANVAS, CANVAS_IN, FLOOR, IRON, LEATHER, LEATHER_DARK, OCHRE, OXBLOOD, RED, WOOD,
                  moved)
from kit import TAU, Mesh, V, shade


def wheel(paint, spokes=12, rim=20):
    """One metre from its hub to its tyre, about x, its outer side to +x: a place gives its size."""
    m = Mesh()
    w, deep = 0.045, 0.1
    m.turned((0, 0, 0), [(1.0, -w), (1.0, w), (1.0 - deep, w), (1.0 - deep, -w), (1.0, -w)], rim,
             [IRON, paint, shade(paint, 0.8), paint], axis=(1, 0, 0), smooth=20)
    m.turned((0, 0, 0), [(0.09, -0.13), (0.12, -0.06), (0.12, 0.08), (0.075, 0.12), (0.07, 0.24), (0.0, 0.25)], 8,
             [paint, paint, IRON, IRON, IRON], axis=(1, 0, 0), smooth=30)
    for k in range(spokes):
        a = TAU * (k + 0.5) / spokes
        y, z = math.cos(a), math.sin(a)
        m.beam((0.02, y * 0.1, z * 0.1), (0.0, y * 0.92, z * 0.92), 0.05, 0.05, shade(paint, 0.92), up=(1, 0, 0))
    return m


def plain_wheel(m, at, radius, paint):
    """The same from afar: a ring and four bars."""
    x, y, z = at
    s = 1 if x > 0 else -1
    for face in (1, -1):
        m.disc((x, y, z), radius, 10, paint if face == s else shade(paint, 0.7), normal=(face, 0, 0),
               inner=radius * 0.86)
    for k in range(2):
        a = TAU * k / 4 + 0.4
        d = V((0, math.cos(a), math.sin(a))) * radius * 0.9
        m.beam(V(at) - d, V(at) + d, 0.05, 0.05, paint, up=(1, 0, 0))


def gear(m, paint, track, rear, front, far):
    """Two axles with their wheels; `rear` and `front`: (radius, z)."""
    spots = []
    for radius, z in (rear, front):
        m.beam((-track, radius, z), (track, radius, z), 0.1, 0.12, paint)
        for s in (1, -1):
            spots.append((s * track, radius, z, 0.0 if s > 0 else math.pi, 0.3 * z, radius, 0.8))
    if far:
        for x, y, z, _, _, size, _ in spots:
            plain_wheel(m, (x, y, z), size, paint)
    else:
        m.repeat(wheel(paint), spots)


def tongue(m, paint, at, to, far):
    """The pole that horses are put to, and the bar that they pull by."""
    m.beam(at, to, 0.08, 0.09, paint, caps=not far)
    if far:
        return
    a, b = V(at), V(to)
    bar = a.lerp(b, 0.16) + V((0, 0.08, 0))
    m.beam(bar - V((0.52, 0, 0)), bar + V((0.52, 0, 0)), 0.06, 0.05, paint, caps=True)
    m.beam(b - V((0, 0, 0.12)), b + V((0, 0.005, 0.02)), 0.09, 0.1, IRON, caps=True)


def wagon(far):
    """A farm wagon with a cover of canvas over five bows."""
    m = Mesh()
    gear(m, RED, 0.76, (0.66, -1.02), (0.54, 1.06), far)
    half, low, top, back, front = 0.54, 0.9, 1.5, -1.62, 1.62
    if far:
        m.box((-half, low, back), (half, top, front), BLUE)
    else:
        m.beam((0, 0.62, -1.02), (0, 0.6, 1.06), 0.1, 0.1, RED, caps=True)
        for z, y in ((-1.02, 0.72), (1.06, 0.6)):
            m.box((-0.5, y, z - 0.06), (0.5, low, z + 0.06), RED, skip="+y")
        m.box((-half, low - 0.05, back), (half, low, front), WOOD)
        t = 0.035
        for s in (1, -1):
            # Three boards, one over the other, and what holds them.
            for k in range(3):
                y0, y1 = low + 0.2 * k + 0.004, low + 0.2 * (k + 1) - 0.004
                x0, x1 = sorted((s * half, s * (half - t)))
                m.box((x0, y0, back), (x1, y1, front), shade(BLUE, (0.92, 1.04, 0.97)[k]))
            for z in (-1.45, -0.52, 0.52, 1.45):
                x0, x1 = sorted((s * half, s * (half + 0.035)))
                m.box((x0, low - 0.04, z - 0.03), (x1, top - 0.02, z + 0.03), shade(BLUE, 0.8), skip="-x" if s > 0 else "+x")
        for z, out in ((back, -1), (front, 1)):
            z0, z1 = sorted((z, z + out * t))
            m.box((-half, low, z0), (half, top - 0.06, z1), shade(BLUE, 0.94))
        m.box((-0.5, 1.58, 1.2), (0.5, 1.62, 1.5), WOOD, chamfer=0.006)
        for s in (1, -1):
            m.beam((s * 0.44, top - 0.02, 1.26), (s * 0.44, 1.59, 1.34), 0.05, 0.02, IRON)
        # A barrel of water at its side.
        rows = ((0.145, 0.0), (0.168, 0.09), (0.176, 0.22), (0.168, 0.36), (0.145, 0.46))
        c = (-half - 0.2, 0.98, 0.0)
        m.turned(c, [(0.0, 0.0), *rows, (0.0, 0.45)], 12, WOOD._replace(stuff=4), smooth=40)
        for y in (0.08, 0.34):
            m.turned(c, [(0.168, y), (0.178, y + 0.005), (0.18, y + 0.035), (0.17, y + 0.04)], 12, IRON, smooth=60)
        m.box((-half - 0.38, 0.94, -0.2), (-half, 0.98, 0.2), WOOD)

    # The cover: tight over the bows, slack between them, and drawn together at both ends.
    start, end, bows = -1.78, 1.02, 5
    wide, spring, high = 0.6, top + 0.12, 2.62

    def hoop(t, less=0.0):
        """Round the cover, from its left foot over the top to its right one."""
        a = math.pi * t
        c, s = math.cos(a), math.sin(a)
        flat = lambda v: math.copysign(abs(v) ** 0.78, v)
        x = -(wide - less) * flat(c)
        y = spring + (high - spring - less) * flat(s)
        return x, y

    def cover(u, v):
        if u < 0.08 or u > 0.92:
            k = min(u, 1 - u) / 0.08
            x, y = hoop(0.0 if u < 0.5 else 1.0)
            return x * (0.94 + 0.06 * k), top - 0.14 + (y - top + 0.14) * k, start + (end - start) * v
        sag = 0.045 * abs(math.sin(math.pi * v * (bows - 1)))
        x, y = hoop((u - 0.08) / 0.84, sag)
        return x, y, start + (end - start) * v

    round_, long = (6, 1) if far else (14, 8)
    m.sheet(cover, round_, long, CANVAS, CANVAS_IN, out=(0, 1, 0))
    for v, z, out in ((0.0, start, -1), (1.0, end, 1)):
        def gather(u, w, z=z, out=out):
            x, y = hoop(u)
            a = math.pi * u
            inner = (-0.3 * math.cos(a), top + 0.28 + 0.62 * math.sin(a))
            bend = math.sin(math.pi * w / 2)
            return x + (inner[0] - x) * w, y + (inner[1] - y) * w, z + out * 0.1 * bend
        m.sheet(gather, 6 if far else 12, 1 if far else 2, shade(CANVAS, 0.93), CANVAS_IN,
                out=(0, 0, out))
    if not far:
        for k in range(bows):
            z = start + 0.05 + (end - start - 0.1) * k / (bows - 1)
            m.tube([(*hoop(t / 8, 0.035), z) for t in range(9)], 0.016, 4, WOOD)
    tongue(m, RED, (0, 0.56, 1.1), (0, 0.12, 3.35), far)
    return moved(m, (0, 0, -0.77)), dict(planes=FLOOR, reach=0.7)


def coach(far):
    """A coach that hangs on straps of leather between two axles: round below, three windows a side."""
    m = Mesh()
    gear(m, OCHRE, 0.8, (0.76, -1.2), (0.57, 1.3), far)
    # How far it goes to the sides and to its ends, from its keel up to its roof.
    rows = ((0.92, 0.42, 0.30), (0.97, 0.56, 0.66), (1.1, 0.63, 0.92), (1.35, 0.69, 1.06), (1.62, 0.72, 1.1),
            (2.12, 0.67, 1.06))

    def at(y):
        for (y0, x0, z0), (y1, x1, z1) in zip(rows, rows[1:]):
            if y <= y1:
                t = (y - y0) / (y1 - y0)
                return x0 + (x1 - x0) * t, z0 + (z1 - z0) * t
        return rows[-1][1:]

    # One round of it: its corners are cut.
    def ring(y, wide, long):
        c = 0.08
        return [(wide, y, -long + c), (wide, y, long - c), (wide - c, y, long), (-wide + c, y, long),
                (-wide, y, long - c), (-wide, y, -long + c), (-wide + c, y, -long), (wide - c, y, -long)]

    used = (rows[0], rows[2], rows[4], rows[5]) if far else rows
    rings = [[V(p) for p in ring(*row)] for row in used]
    m.face(rings[0], shade(OXBLOOD, 0.7), (0, -1, 0))
    for low, high in zip(rings, rings[1:]):
        for k in range(8):
            j = (k + 1) % 8
            middle = low[k] + low[j]
            m.face([low[k], low[j], high[j], high[k]], OXBLOOD, (middle.x if k % 4 == 0 else middle.x * 0.5,
                                                                 0, middle.z if k % 4 == 2 else middle.z * 0.5))
    roof = 2.12
    m.box((-0.72, roof, -1.12), (0.72, roof + 0.06, 1.14), LEATHER_DARK, chamfer=0 if far else 0.02)

    def panel(s, y0, y1, z0, z1, paint, out=0.008):
        """Flat on its side, whatever way that leans."""
        a, b = at(y0)[0] + out, at(y1)[0] + out
        m.face([(s * a, y0, z0), (s * a, y0, z1), (s * b, y1, z1), (s * b, y1, z0)], paint, (s, 0, 0))

    def line(s, y0, z0, y1, z1, paint=OCHRE, w=0.022):
        a, b = at(y0)[0], at(y1)[0]
        m.beam((s * (a + 0.004), y0, z0), (s * (b + 0.004), y1, z1), w, 0.02, paint, up=(1, 0, 0))

    for s in (1, -1):
        for z0, z1 in ((-0.92, -0.42), (-0.27, 0.27), (0.42, 0.92)):
            panel(s, 1.66, 2.06, z0, z1, shade(LEATHER_DARK, 0.55))
            if far:
                continue
            # A curtain of leather, rolled halfway up but for the door.
            if z0 != -0.27:
                panel(s, 1.9, 2.06, z0, z1, LEATHER, 0.016)
                a = at(1.89)[0]
                m.beam((s * (a + 0.02), 1.89, z0), (s * (a + 0.02), 1.89, z1), 0.04, 0.04, LEATHER, caps=True)
            for (ya, za), (yb, zb) in (((1.65, z0), (1.65, z1)), ((2.07, z0), (2.07, z1)), ((1.64, z0), (2.08, z0)),
                                       ((1.64, z1), (2.08, z1))):
                line(s, ya, za, yb, zb)
        if far:
            continue
        # The door, and a line along the belt and the keel.
        for z in (-0.33, 0.33):
            for (y0, *_), (y1, *_) in zip(rows[2:], rows[3:]):
                line(s, y0, z, y1, z, shade(OXBLOOD, 0.6), 0.014)
        for y, long in ((1.58, 1.0), (1.14, 0.84)):
            line(s, y, -long, y, long)
        x = at(1.5)[0] + 0.02
        m.beam((s * x, 1.5, 0.2), (s * x, 1.5, 0.28), 0.03, 0.02, BRASS, caps=True)
        m.beam((s * 0.62, 0.72, -0.18), (s * 0.62, 0.72, 0.18), 0.02, 0.2, IRON, up=(1, 0, 0), caps=True)
        for z in (-0.16, 0.16):
            m.beam((s * 0.6, 0.72, z), (s * 0.5, 0.98, z), 0.025, 0.015, IRON)
        # A lamp beside the driver.
        m.box((s * 0.79 - 0.07, 1.78, 0.93), (s * 0.79 + 0.07, 2.0, 1.07), BRASS, chamfer=0.012)
        m.box((s * 0.79 - 0.045, 1.81, 1.07), (s * 0.79 + 0.045, 1.96, 1.075), shade(CANVAS, 1.1, glow=0.6))
        # What it hangs on.
        for z in (-1.2, 1.3):
            m.beam((s * 0.5, 0.6 if z > 0 else 0.76, z), (s * 0.5, 1.24, z * 1.02), 0.06, 0.05, OCHRE)
        m.tube([(s * 0.5, 1.22, -1.22), (s * 0.5, 0.95, -0.66), (s * 0.5, 0.86, 0), (s * 0.5, 0.95, 0.66),
                (s * 0.5, 1.22, 1.32)], 0.04, 4, LEATHER_DARK)
    for x in ((0,) if far else (-0.28, 0.28)):
        m.beam((x, 0.68, -1.2), (x, 0.55, 1.3), 0.08, 0.1, OCHRE, caps=True)

    # The boots before and behind, of leather, and the driver's seat on the first.
    def boot(outline, wide, paint):
        flat = [V((0, y, z)) for y, z in outline]
        middle = sum(flat, V((0, 0, 0))) / len(flat)
        for a, b in zip(flat, flat[1:] + flat[:1]):
            d = b - a
            n = V((0, d.z, -d.y))
            if n.dot((a + b) / 2 - middle) < 0:
                n = -n
            w = V((wide, 0, 0))
            m.face([a - w, b - w, b + w, a + w], paint, n)
        for s in (1, -1):
            m.face([p + V((s * wide, 0, 0)) for p in flat], shade(paint, 0.9), (s, 0, 0))

    boot([(1.02, 1.06), (1.0, 1.5), (1.2, 1.82), (1.62, 1.66), (1.66, 1.06)], 0.5, LEATHER_DARK)
    boot([(1.05, -1.02), (1.72, -1.06), (1.6, -1.42), (1.24, -1.78), (1.02, -1.66)], 0.52, LEATHER_DARK)
    m.box((-0.62, 1.68, 1.12), (0.62, 1.8, 1.5), LEATHER, chamfer=0 if far else 0.03)
    if not far:
        m.beam((0, 1.2, 1.78), (0, 1.56, 2.0), 1.0, 0.03, OXBLOOD, up=(0, 1, -0.6), caps=True)
        for s in (1, -1):
            m.beam((s * 0.6, 1.74, 1.14), (s * 0.6, 2.0, 1.12), 0.03, 0.03, IRON)
            m.beam((s * 0.6, 1.99, 1.12), (s * 0.6, 1.94, 1.44), 0.03, 0.03, IRON, caps=True)
        # A rail round the roof, and what it keeps there.
        y = roof + 0.2
        loop = [(-0.62, y, -1.02), (0.62, y, -1.02), (0.62, y, 1.0), (-0.62, y, 1.0), (-0.62, y, -1.02)]
        for a, b in zip(loop, loop[1:]):
            m.beam(a, b, 0.022, 0.022, IRON)
        for x in (-0.62, 0.62):
            for z in (-1.02, -0.34, 0.33, 1.0):
                m.beam((x, roof + 0.05, z), (x, y, z), 0.018, 0.018, IRON)
        for (x0, z0, x1, z1, h, paint) in ((-0.5, -0.9, 0.3, -0.38, 0.4, LEATHER), (-0.42, -0.2, 0.42, 0.24, 0.3, WOOD)):
            m.box((x0, roof + 0.06, z0), (x1, roof + 0.06 + h, z1), paint, chamfer=0.02)
            for t in (0.22, 0.78):
                x = x0 + (x1 - x0) * t
                m.box((x - 0.025, roof + 0.06, z0 - 0.006), (x + 0.025, roof + 0.066 + h, z1 + 0.006),
                      shade(LEATHER_DARK, 0.8), skip="-y")
        m.turned((-0.3, roof + 0.18, 0.62), [(0, 0), (0.1, 0.01), (0.13, 0.08), (0.13, 0.52), (0.1, 0.59), (0, 0.6)], 8,
                 CANVAS, axis=(1, 0, 0), smooth=60)
    else:
        m.box((-0.45, roof + 0.06, -0.9), (0.4, roof + 0.4, 0.2), LEATHER)
    tongue(m, OCHRE, (0, 0.58, 1.36), (0, 0.42, 3.1), far)
    return moved(m, (0, 0, -0.52)), dict(planes=FLOOR, reach=0.7)


makers = {"wagon": wagon, "stagecoach": coach}
