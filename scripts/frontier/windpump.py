"""A wind pump, as every railway and farm of the plains has one: a wheel of blades on a tower of iron bars, looking to +x."""
import math

from base import FLOOR, IRON, OXBLOOD, WOOD, ZINC
from kit import TAU, Mesh, V, shade

HUB, WHEEL = 8.7, 1.5


def blade():
    """One of its wheel's blades, that goes up from the hub: bent, and turned out of the wind."""
    m = Mesh()

    def at(u, v):
        r = 0.52 + (WHEEL - 0.52) * v
        wide = 0.16 + 0.24 * v
        s = u - 0.5
        lean = 0.62
        return (0.05 * (1 - 4 * s * s) + s * wide * math.sin(lean), r, s * wide * math.cos(lean))
    m.sheet(at, 2, 1, ZINC, shade(ZINC, 0.8), out=(1, 0, 0))
    return m


def windpump(far):
    m = Mesh()
    foot, top, high = 1.0, 0.13, 8.2

    def leg(sx, sz, y):
        w = foot + (top - foot) * y / high
        return V((sx * w, y, sz * w))

    four = ((-1, -1), (1, -1), (1, 1), (-1, 1))
    levels = (0.0, 2.4, 4.5, 6.3, 7.7)
    thin = 0.05 if far else 0.03
    for k, (sx, sz) in enumerate(four):
        nx, nz = four[(k + 1) % 4]
        m.tube([leg(sx, sz, 0), leg(sx, sz, high)], 0.045 if far else 0.035, 3 if far else 4, IRON)
        for i, (a, b) in enumerate(zip(levels, levels[1:])):
            if far and i != 1:
                continue
            m.beam(leg(sx, sz, b), leg(nx, nz, b), thin, thin, IRON)
            if far:
                continue
            for p, q in ((leg(sx, sz, a), leg(nx, nz, b)), (leg(nx, nz, a), leg(sx, sz, b))):
                m.tube([p, q], 0.011, 3, IRON)
    if not far:
        m.box((-0.42, 7.5, -0.42), (0.42, 7.55, 0.42), WOOD)
    m.tube([(0, 0, 0), (0, high + 0.3, 0)], 0.03, 3 if far else 5, IRON)
    # Its head, and the vane that turns it to the wind.
    m.box((-0.22, HUB - 0.16, -0.12), (0.26, HUB + 0.14, 0.12), shade(ZINC, 0.8), chamfer=0 if far else 0.03)
    m.beam((-0.2, HUB, 0), (-1.3, HUB + 0.02, 0), 0.04, 0.05, IRON)
    vane = [(-1.05, HUB - 0.16, 0), (-1.95, HUB - 0.42, 0), (-1.95, HUB + 0.42, 0), (-1.05, HUB + 0.16, 0)]
    for s in (1, -1):
        m.face([(x, y, 0.006 * s) for x, y, _ in vane], OXBLOOD, (0, 0, s))
        if not far:
            m.face([(x * 0.98 - 0.03, HUB + (y - HUB) * 0.36, 0.012 * s) for x, y, _ in vane], ZINC, (0, 0, s))
    hub = 0.38
    if far:
        for face in (1, -1):
            m.disc((hub + 0.01 * face, HUB, 0), WHEEL, 12, shade(ZINC, 0.95 if face > 0 else 0.75), normal=(face, 0, 0),
                   inner=0.5)
        return m, dict(planes=FLOOR, reach=0.8)
    m.turned((0.2, HUB, 0), [(0.05, 0), (0.05, 0.08), (0.11, 0.1), (0.11, 0.26), (0.05, 0.3), (0, 0.3)], 8, IRON,
             axis=(1, 0, 0), smooth=30)
    m.repeat(blade(), [(hub, HUB, 0, 0, TAU * k / 18, 1.0, 1.0) for k in range(18)])
    for r in (0.6, 1.24):
        m.torus((hub - 0.03, HUB, 0), r, 0.012, 24, 3, IRON, axis=(1, 0, 0))
    for k in range(6):
        a = TAU * (k + 0.5) / 6
        m.tube([(hub - 0.02, HUB + 0.09 * math.cos(a), 0.09 * math.sin(a)),
                (hub - 0.03, HUB + 1.24 * math.cos(a), 1.24 * math.sin(a))], 0.012, 3, IRON)
    # The pump at its foot.
    m.turned((0, 0, 0), [(0.16, 0), (0.16, 0.05), (0.07, 0.08), (0.07, 0.62), (0.1, 0.66), (0.1, 0.74), (0, 0.76)], 8,
             IRON, smooth=30)
    m.tube([(0, 0.5, 0), (0, 0.52, 0.3), (0, 0.4, 0.42)], 0.03, 6, IRON, cap1=True)
    # One gets up to the wheel on bars across one of its legs.
    for k in range(14):
        y = 0.6 + k * 0.5
        p = leg(1, 1, y)
        m.beam(p + V((-0.13, 0, 0.02)), p + V((0.13, 0, 0.02)), 0.02, 0.02, IRON)
    return m, dict(planes=FLOOR, reach=0.8)


makers = {"windpump": windpump}
