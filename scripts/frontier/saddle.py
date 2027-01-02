"""A saddle for riding all day, as it hangs over a rail that goes along z: its horn to +z, its stirrups down to y = 0."""
import math

from base import BLANKET, BRASS, LEATHER, LEATHER_DARK, WOOD
from kit import Mesh, V, shade

# How high the rail is that it lies on, over the foot of its stirrups.
LIES = 0.74


def saddle(far):
    m = Mesh()
    top = LIES + 0.02

    def draped(u, v, half, long, up=0.0):
        """Over a horse's back: `u` from its left side to its right, `v` from behind to before."""
        s = 2 * u - 1
        a = abs(s)
        x = math.copysign(half * math.sin(min(1.0, a * 1.15) * math.pi / 2) + 0.05 * a * a, s)
        y = top + up - 0.34 * a ** 2.1
        # (Its corners are round.)
        z = (v - 0.5) * long * (1 - 0.22 * max(0.0, a - 0.72) / 0.28)
        return x, y, z

    if far:
        m.sheet(lambda u, v: draped(u, v, 0.24, 0.66), 4, 1, LEATHER, shade(LEATHER, 0.6), out=(0, 1, 0))
        m.box((-0.14, top, -0.3), (0.14, top + 0.12, 0.24), LEATHER_DARK)
        for s in (1, -1):
            m.box((s * 0.29 - 0.02, 0.0, -0.06), (s * 0.29 + 0.02, top - 0.3, 0.1), LEATHER)
        m.box((-0.03, top + 0.1, 0.2), (0.03, top + 0.27, 0.26), LEATHER_DARK)
        return m, dict(reach=0.25)
    m.sheet(lambda u, v: draped(u, v, 0.26, 0.74, 0.0), 10, 2, BLANKET, shade(BLANKET, 0.7), out=(0, 1, 0))
    m.sheet(lambda u, v: draped(u, v, 0.262, 0.62, 0.022), 10, 2, LEATHER, shade(LEATHER, 0.6), out=(0, 1, 0))

    # The seat goes down from its high back and up again to the fork.
    def seat(u, v):
        s = 2 * u - 1
        z = -0.24 + 0.4 * v
        wide = 0.17 - 0.06 * v
        rise = 0.15 * (1 - v) ** 4 + 0.07 * v ** 3
        return wide * s, top + 0.055 + rise * (1 - 0.35 * s * s) - 0.05 * s * s, z - 0.05 * (1 - s * s) * (1 - v) ** 2
    m.sheet(seat, 6, 7, shade(LEATHER, 1.12), shade(LEATHER, 0.6), out=(0, 1, 0))

    def back(u, v):
        s = 2 * u - 1
        x, y, z = seat(u, 0.0)
        return x * (1 + 0.1 * (1 - v)), top + 0.02 + (y - top - 0.02) * v, z - 0.045 * (1 - v)
    m.sheet(back, 6, 1, LEATHER, None, out=(0, 0, -1))
    m.tube([V(seat(k / 6, 0.0)) + V((0, 0.004, -0.004)) for k in range(7)], 0.013, 5, LEATHER_DARK, cap0=True, cap1=True)
    # (What is under the fork is closed.)
    under = [(-0.17, top - 0.02, 0.185), (0.17, top - 0.02, 0.185), (0.13, top + 0.09, 0.185), (0, top + 0.14, 0.185),
             (-0.13, top + 0.09, 0.185)]
    for s in (1, -1):
        m.face(under, shade(LEATHER, 0.8), (0, 0, s))
    # The fork, and the horn on it that a rope is wound about.
    m.tube([(-0.17, top - 0.03, 0.17), (-0.13, top + 0.09, 0.18), (0, top + 0.14, 0.19), (0.13, top + 0.09, 0.18),
            (0.17, top - 0.03, 0.17)], [0.04, 0.055, 0.05, 0.055, 0.04], 6, LEATHER)
    m.tube([(0, top + 0.13, 0.19), (0, top + 0.22, 0.215)], [0.024, 0.018], 6, LEATHER_DARK)
    m.turned((0, top + 0.215, 0.213), [(0.02, 0), (0.044, 0.01), (0.044, 0.022), (0, 0.028)], 8, LEATHER_DARK,
             axis=(0, 1, 0.25), smooth=50)
    for s in (1, -1):
        # A flap for each leg, and its stirrup of bent wood.
        low = 0.2
        m.sheet(lambda u, v, s=s: (s * (0.275 + 0.035 * math.sin(math.pi * v) ), top - 0.08 - (top - 0.08 - low) * v,
                                   0.02 + (u - 0.5) * (0.24 - 0.12 * v) + 0.03 * v),
                2, 4, shade(LEATHER, 0.95), shade(LEATHER, 0.65), out=(s, 0, 0))
        x = s * 0.275
        loop = [(x, 0.21, 0.05), (x, 0.17, -0.01), (x, 0.05, -0.025), (x, 0.016, 0.0), (x, 0.016, 0.1), (x, 0.05, 0.125),
                (x, 0.17, 0.11), (x, 0.21, 0.05)]
        for a, b in zip(loop, loop[1:]):
            m.beam(a, b, 0.09, 0.016, WOOD, up=V(a) + V(b) - V((2 * x, 0.22, 0.1)), caps=True)
        m.turned((s * 0.285, top - 0.12, 0.17), [(0.026, 0), (0.022, 0.008), (0, 0.01)], 8, BRASS, axis=(s, 0.3, 0),
                 smooth=30)
        # Strings that hold what is tied on behind.
        m.beam((s * 0.17, top + 0.12, -0.33), (s * 0.2, top - 0.14, -0.31), 0.012, 0.006, LEATHER_DARK, up=(s, 0, 0))
    # A blanket rolled up behind it, and a rope at the fork.
    m.turned((-0.27, top + 0.075, -0.33), [(0, 0), (0.05, 0.004), (0.07, 0.02), (0.07, 0.52), (0.05, 0.536), (0, 0.54)], 10,
             shade(BLANKET, 1.1), axis=(1, 0, 0), smooth=50)
    for x in (-0.15, 0.15):
        m.turned((x - 0.012, top + 0.075, -0.33), [(0.07, 0), (0.076, 0.002), (0.076, 0.022), (0.07, 0.024)], 10, LEATHER_DARK,
                 axis=(1, 0, 0), smooth=60)
    for k, r in enumerate((0.12, 0.128, 0.115)):
        m.torus((0.2 + 0.018 * k, top - 0.02 - 0.01 * k, 0.21), r, 0.011, 14, 4, shade(WOOD, 1.25), axis=(1, 0.25, 0.1))
    return m, dict(reach=0.25)


makers = {"saddle": saddle}
