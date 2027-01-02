"""A large old book that lies open at a drawing: rings one in the other, with the sun in the middle, on which the Earth and
others go round once it is told to (src/props/modelled/earth.ts)."""
import math

import kit
from kit import Part, ball, block, lathe
from pendulums import done

# Half of it, how deep it is, and where the middle of the drawing is.
HALF, DEEP, MID = 0.235, 0.33, 0.128
RINGS = (0.024, 0.035, 0.048, 0.062, 0.075, 0.085)


def page(s, x):
    """How high the leaves lie so far from the middle: they rise beside it and fall to their edge."""
    t = x / HALF
    return 0.012 + 0.026 * (1 - math.exp(-9 * t)) - 0.007 * t * t


def built():
    kit.fresh()
    still, drawn, earth, others = Part("still"), Part("drawn"), Part("earth"), Part("others")
    still.add(*block((2 * HALF + 0.024, DEEP + 0.022, 0.010), (0, 0, 0.005), 0.003), "roast-deep")
    steps = [0, 0.012, 0.030, 0.060, 0.120, 0.185, HALF]
    for s in (-1, 1):
        rows = [[(s * x, y, z) for x in steps for z in (page(s, x),)] for y in (-DEEP / 2, DEEP / 2)]
        n = len(steps)
        places = rows[0] + rows[1] + [(s * x, y, 0.009) for y in (-DEEP / 2, DEEP / 2) for x in (0, HALF)]
        faces = [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)]
        faces += [(2 * n, 2 * n + 1, *range(n - 1, -1, -1)), (2 * n + 3, 2 * n + 2, *range(n, 2 * n)), (2 * n + 1, 2 * n + 3, 2 * n - 1, n - 1)]
        still.add(places, faces if s > 0 else [f[::-1] for f in faces], "paper")
    # Lines that nobody can read on the left, and a few over and under the drawing.
    def line(a, b, y, wide=0.0036):
        """(It lies on the leaf, which is not level.)"""
        s = 1 if a > 0 else -1
        cuts = sorted({a, b, *(s * x for x in steps if min(a, b) < s * x < max(a, b))})
        places = [(x, y + d, page(s, abs(x)) + 0.0012) for x in cuts for d in (-wide / 2, wide / 2)]
        drawn.add(places, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(len(cuts) - 1)], "ink")

    for i in range(13):
        y = 0.128 - i * 0.0205
        line(-0.215, -0.030 - (0.060 if i in (5, 12) else 0.004 * (i * 7 % 3)), y)
    line(0.050, 0.190, 0.143)
    # The drawing lies level, a little over the leaf.
    z = page(1, 0.10) + 0.0008
    to = kit.Matrix.Translation((MID, -0.008, z))
    for i, r in enumerate(RINGS):
        n = 36
        loops = [[(q * math.cos(2 * math.pi * k / n), q * math.sin(2 * math.pi * k / n), 0.0011) for k in range(n)] for q in (r + 0.0009, r - 0.0009)]
        drawn.add(*kit.rings(loops, False, False), "ink" if i != 2 else "enamel-teal", to)
    drawn.add(*lathe([(0.0105, 0.0012), (0.0105, 0.0016)], 14, False), "amber", to)
    for i in range(12):
        a = 2 * math.pi * i / 12
        drawn.add([(0.0118 * math.cos(a - 0.16), 0.0118 * math.sin(a - 0.16), 0.0014), (0.0118 * math.cos(a + 0.16), 0.0118 * math.sin(a + 0.16), 0.0014), (0.0170 * math.cos(a), 0.0170 * math.sin(a), 0.0014)], [(0, 1, 2)], "amber", to)
    # What goes round: the Earth, and others.
    earth.add(*ball(0.0078, (RINGS[2], 0, 0.0055), n=10, m=6), "enamel-teal", to)
    for r, a, big, of in ((RINGS[0], 40, 0.0036, "walnut"), (RINGS[1], 170, 0.0044, "enamel-rust"), (RINGS[3], 250, 0.0044, "lacquer-red"), (RINGS[4], 110, 0.0056, "roast"), (RINGS[5], 320, 0.0050, "walnut")):
        others.add(*ball(big, (r * math.cos(math.radians(a)), r * math.sin(math.radians(a)), 0.004), n=7, m=5), of, to)
    kit.told("oldbook", done("oldbook", [still], [drawn, earth, others], far=0.03, least=0.7), "oldbook")
