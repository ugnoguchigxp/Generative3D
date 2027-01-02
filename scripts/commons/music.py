"""Instruments of music. Those with strings are told as they lie, on their backs with the neck away (+y), and stood up at the
end; those that one blows lie along x, their mouth on the right; drums stand."""
import math

from mathutils import Matrix, Vector

from common import Part, Thing, ball, bar, block, boxy, curve, hollow, hoop, lathe, rings, rounded, rx, ry, rz, slab, swept, to, tube


def half(points, steps, corners=()):
    """The right half of an outline, smooth but at its corners; and then all of it, against the clock."""
    line, start = [], 0
    for end in [*corners, len(points) - 1]:
        part = curve([Vector((x, y, 0)) for x, y in points[start : end + 1]], steps)
        line += part if not line else part[1:]
        start = end
    right = [(max(p.x, 0.0), p.y) for p in line]
    return right + [(-x, y) for x, y in reversed(right[1:-1])]


class Belly:
    """An arched plate over an outline: how high it is at a place."""

    def __init__(self, loop, centre, rows):
        self.loop, self.centre, self.rows = loop, Vector(centre), rows

    def out(self, x, y):
        """How far out from the middle a place is, 1 at the edge."""
        p = Vector((x, y)) - self.centre
        if p.length < 1e-6:
            return 0.0
        far = 0.0
        for (ax, ay), (bx, by) in zip(self.loop, self.loop[1:] + self.loop[:1]):
            a, b = Vector((ax, ay)) - self.centre, Vector((bx, by)) - self.centre
            e = b - a
            d = p.x * e.y - p.y * e.x
            if abs(d) < 1e-12:
                continue
            t = (a.x * e.y - a.y * e.x) / d
            u = (a.x * p.y - a.y * p.x) / d
            if t > 0 and -1e-6 <= u <= 1 + 1e-6:
                far = max(far, t)
        return 1 / far if far else 1.0

    def high(self, x, y):
        k = min(1.0, self.out(x, y))
        for (z0, k0), (z1, k1) in zip(self.rows, self.rows[1:]):
            if k1 <= k <= k0:
                return z0 + (z1 - z0) * (k0 - k) / max(1e-9, k0 - k1)
        return self.rows[-1][0]


def ribbon(line, wide, high):
    """A flat strip along a line on a belly: places, faces."""
    places = []
    for i, p in enumerate(line):
        way = (Vector(line[min(i + 1, len(line) - 1)]) - Vector(line[max(i - 1, 0)])).normalized()
        w = wide[i] if isinstance(wide, list) else wide
        for s in (1, -1):
            x, y = p[0] - s * way.y * w / 2, p[1] + s * way.x * w / 2
            places.append((x, y, high(x, y)))
    return places, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(line) - 1)]


STAND = rx(90)


def stood(part, up=0.0, also=None):
    """What was told lying, stood on its end with its front to those who watch."""
    turn = to(0, 0, up) @ (also or Matrix()) @ STAND
    part.places = [turn @ p for p in part.places]
    return part


def violin():
    made = Thing("violin")
    it = Part("violin")
    points = [(0, 0), (0.045, 0.003), (0.085, 0.024), (0.1035, 0.068), (0.094, 0.108), (0.076, 0.128), (0.0805, 0.137), (0.062, 0.152), (0.0545, 0.180), (0.0585, 0.206), (0.0735, 0.226), (0.0695, 0.236), (0.079, 0.258), (0.0835, 0.285), (0.072, 0.327), (0.040, 0.350), (0, 0.355)]
    loop = half(points, 2, (6, 10))
    centre = (0, 0.18)
    rows = [(0.0355, 1.0), (0.038, 0.965), (0.0385, 0.92), (0.044, 0.72), (0.0485, 0.46), (0.0505, 0.2)]
    front = Belly(loop, centre, rows)
    it.add(*slab(loop, [(0.0025, 0.968), (0.033, 0.968)], False, False, centre), "maple-deep")
    it.add(*slab(loop, [(0.0325, 0.985), (0.0335, 1.0), *rows], True, True, centre), "maple")
    it.add(*slab(loop, [(-0.009, 0.3), (-0.006, 0.6), (-0.0005, 0.92), (0, 0.965), (0.0025, 1.0), (0.0035, 0.985)], True, True, centre), "maple")
    # The two f's, each a thin dark line that swells and rolls in at its ends.
    for side in (-1, 1):
        f = curve([Vector(p + (0,)) for p in ((0.0265, 0.2035), (0.0235, 0.1985), (0.0275, 0.1925), (0.0325, 0.1965), (0.0345, 0.180), (0.0385, 0.160), (0.0425, 0.1435), (0.0465, 0.1385), (0.0510, 0.1435), (0.0465, 0.1485))], 2)
        wide = [0.0016 + 0.0024 * math.sin(math.pi * i / (len(f) - 1)) for i in range(len(f))]
        line = [(side * p.x, p.y) for p in f]
        it.add(*ribbon(line, wide, lambda x, y: front.high(x, y) + 0.0007), "hollow")
    # Neck, board, pegbox and scroll.
    it.add(*rings([[(-w, y, z0), (w, y, z0), (w * 1.02, y, z1), (-w * 1.02, y, z1)][::-1] for y, w, z0, z1 in ((0.350, 0.0155, 0.008, 0.050), (0.362, 0.0135, 0.036, 0.051), (0.400, 0.0128, 0.040, 0.0525), (0.476, 0.0118, 0.0425, 0.0555), (0.490, 0.0118, 0.036, 0.0555))]), "maple")
    it.add(*rings([[(-w, y, z), (w, y, z), (w, y, z + 0.0045), (w * 0.5, y, z + 0.0065), (-w * 0.5, y, z + 0.0065), (-w, y, z + 0.0045)][::-1] for y, w, z in ((0.222, 0.021, 0.0565), (0.350, 0.0165, 0.0545), (0.488, 0.0120, 0.0540))]), "ebony")
    it.add(*block((0.0236, 0.005, 0.009), (0, 0.4905, 0.0575)), "ebony")
    it.add(*rings([[(-w, y, z0), (w, y, z0), (w, y, z1), (-w, y, z1)][::-1] for y, w, z0, z1 in ((0.489, 0.0118, 0.036, 0.0545), (0.520, 0.0115, 0.026, 0.0465), (0.552, 0.0088, 0.020, 0.0365), (0.566, 0.0070, 0.020, 0.0330))]), "maple")
    it.add(*lathe([(0.0045, -0.0185), (0.0075, -0.0175), (0.0078, -0.0125), (0.0125, -0.0115), (0.0130, 0.0115), (0.0078, 0.0125), (0.0075, 0.0175), (0.0045, 0.0185)], 12), "maple", to(0, 0.571, 0.0335) @ ry(90))
    for k, (y, side) in enumerate(((0.501, 1), (0.514, -1), (0.528, 1), (0.541, -1))):
        z = 0.0445 - 0.30 * (y - 0.495)
        it.add(*lathe([(0.0035, -0.016), (0.0040, 0.012), (0.0026, 0.0165), (0.0055, 0.021), (0.0060, 0.029), (0.0026, 0.0345)], 6), "ebony", to(0, y, z) @ ry(90 * side))
    # Tailpiece, bridge, strings, and what the chin lies on.
    it.add(*rings([[(-w, y, z), (w, y, z), (w * 0.7, y, z + 0.005), (-w * 0.7, y, z + 0.005)][::-1] for y, w, z in ((0.012, 0.0085, 0.044), (0.060, 0.0135, 0.0555), (0.112, 0.0210, 0.0585), (0.120, 0.0195, 0.0590))]), "ebony")
    it.add(*tube([(-0.006, 0.013, 0.046), (-0.005, -0.001, 0.036), (-0.003, -0.006, 0.020), (0.003, -0.006, 0.020), (0.005, -0.001, 0.036), (0.006, 0.013, 0.046)], 0.0012, 4), "ebony")
    it.add(*lathe([(0.0055, 0), (0.0055, 0.006), (0.003, 0.008)], 8), "ebony", to(0, 0.004, 0.018) @ rx(90))
    top = [(-0.0205, 0.0795), (-0.0165, 0.0815), (-0.007, 0.0845), (0.007, 0.0840), (0.0165, 0.0800), (0.0205, 0.0775)]
    foot = front.high(0.018, 0.171)
    under = [(0.0215, foot), (0.0115, foot), (0.0095, foot + 0.007), (0, foot + 0.010), (-0.0095, foot + 0.007), (-0.0115, foot), (-0.0215, foot), (-0.0175, foot + 0.014)]
    it.add(*rings([[(x, y, z) for x, z in under[::-1] + top[::-1]] for y in (0.1735, 0.1690)]), "spruce-pale")
    for x0, x1, z in ((-0.0165, -0.0082, 0.0820), (-0.0055, -0.0028, 0.0848), (0.0055, 0.0028, 0.0845), (0.0165, 0.0082, 0.0805)):
        it.add(*tube([(x0 * 0.8, 0.114, 0.0645), (x0, 0.1713, z), (x1, 0.4905, 0.0622), (x1 * 0.6, 0.520, 0.0440)], 0.0006, 3), "silvery")
    chin = [(-0.052 + 0.030 * math.cos(a), 0.022 + 0.022 * math.sin(a)) for a in (2 * math.pi * k / 14 for k in range(14))]
    it.add(*slab(chin, [(0.041, 0.7), (0.046, 0.98), (0.0505, 1.0), (0.0495, 0.7), (0.0475, 0.3)], centre=(-0.052, 0.022)), "ebony")
    made.piece(stood(it, 0.0065))
    bow = Part("bow")
    stick = curve([Vector(p) for p in ((0, 0.0, 0.024), (0, 0.25, 0.0125), (0, 0.5, 0.0115), (0, 0.70, 0.0205))], 4)
    bow.add(*tube(stick, [0.0042 - 0.0016 * i / (len(stick) - 1) for i in range(len(stick))], 6), "maple-deep")
    bow.add(*rings([[(-0.003, y, z0), (0.003, y, z0), (0.003, y, z1), (-0.003, y, z1)][::-1] for y, z0, z1 in ((0.688, 0.0165, 0.0225), (0.712, -0.001, 0.0235), (0.722, -0.002, 0.004))]), "maple-deep")
    bow.add(*block((0.011, 0.048, 0.019), (0, 0.048, 0.0115), 0.002), "ebony")
    bow.add(*lathe([(0.0045, 0), (0.0045, 0.013), (0.003, 0.015)], 8), "silvery", to(0, -0.0145, 0.024) @ rx(-90))
    bow.add(*lathe([(0.0052, 0), (0.0052, 0.06)], 8), "silvery-deep", to(0, 0.085, 0.0205) @ rx(-92.5))
    bow.add(*block((0.0085, 0.648, 0.0012), (0, 0.389, 0.0005)), "horsehair")
    made.piece(stood(bow, 0.016, to(0.19, 0, 0)))
    made.write(far=0.03)


def guitar():
    made = Thing("guitar")
    it = Part("guitar")
    points = [(0, 0), (0.075, 0.004), (0.142, 0.036), (0.183, 0.105), (0.180, 0.170), (0.148, 0.238), (0.1195, 0.290), (0.1205, 0.335), (0.138, 0.385), (0.1385, 0.425), (0.112, 0.468), (0.058, 0.488), (0, 0.490)]
    loop = half(points, 3)
    centre = (0, 0.22)
    it.add(*slab(loop, [(0.001, 0.985), (0.0045, 1.0), (0.0875, 1.0)], True, False, centre), "rosewood")
    it.add(*slab(loop, [(0.0875, 1.0), (0.0925, 1.0), (0.0950, 0.992), (0.0950, 0.972)], False, False, centre), "ivory")
    it.add(*slab(loop, [(0.0949, 0.973), (0.0956, 0.7)], False, True, centre), "spruce")
    face, mouth = 0.0964, (0, 0.332)
    it.add(*lathe([(0.0465, 0), (0.0465, 0.0004)], 28), "hollow", to(*mouth, face))
    it.add(*hoop(0.0462, 0.0490, 0, 0.0012, 28), "ivory", to(*mouth, face - 0.0004))
    it.add(*hoop(0.0490, 0.0570, 0, 0.0009, 28), "rosewood", to(*mouth, face - 0.0004))
    it.add(*hoop(0.0570, 0.0585, 0, 0.0012, 28), "ivory", to(*mouth, face - 0.0004))
    # Neck, its heel, the board with its frets, the head.
    it.add(*rings([[(-w, y, z1), (-w * 0.92, y, (z0 + z1) / 2), (-w * 0.45, y, z0), (w * 0.45, y, z0), (w * 0.92, y, (z0 + z1) / 2), (w, y, z1)] for y, w, z0, z1 in ((0.486, 0.0290, 0.008, 0.0955), (0.500, 0.0285, 0.034, 0.0955), (0.525, 0.0280, 0.070, 0.0955), (0.60, 0.0270, 0.0755, 0.0955), (0.82, 0.0255, 0.0775, 0.0955))][::-1]), "maple-deep")
    it.add(*rings([[(-w, y, 0.0950), (w, y, 0.0950), (w, y, 0.1010), (-w, y, 0.1010)][::-1] for y, w in ((0.388, 0.0305), (0.824, 0.0260))]), "ebony")
    nut, bridge = 0.826, 0.176
    for k in range(1, 20):
        y = nut - (nut - bridge) * (1 - 2 ** (-k / 12))
        w = 0.0260 + (0.0305 - 0.0260) * (0.824 - y) / 0.436
        it.add(*block((2 * w - 0.001, 0.0022, 0.0014), (0, y, 0.1015)), "silvery")
    for k in (5, 7, 9, 12):
        y = nut - (nut - bridge) * (1 - 2 ** (-(k - 0.5) / 12))
        for x in (-0.012, 0.012) if k == 12 else (0,):
            it.add(*lathe([(0.0032, 0), (0.0032, 0.0005)], 8), "ivory", to(x, y, 0.1009))
    it.add(*block((0.052, 0.0055, 0.0095), (0, nut + 0.001, 0.0995)), "ivory")
    head = to(0, 0.828, 0.0955) @ rx(-13)
    shape = [(0.0265, 0), (0.0365, 0.030), (0.0345, 0.150), (0.0375, 0.180), (0.0200, 0.192), (0, 0.186)]
    head_loop = shape + [(-x, y) for x, y in reversed(shape[:-1])]
    it.add(*slab(head_loop, [(-0.0165, 1.0), (-0.001, 1.0)], True, True, (0, 0.09)), "maple-deep", head)
    it.add(*slab(head_loop, [(-0.0012, 0.985), (0.0008, 0.985)], False, True, (0, 0.09)), "rosewood", head)
    ends = []
    for k in range(6):
        side, row = (-1 if k < 3 else 1), (k if k < 3 else 5 - k)
        y = 0.048 + 0.043 * row
        it.add(*lathe([(0.0032, 0), (0.0032, 0.013), (0.0044, 0.014), (0.0044, 0.016)], 7), "silvery", head @ to(side * 0.0185, y, 0))
        it.add(*tube([(side * 0.030, y, -0.009), (side * 0.0455, y, -0.009)], 0.0024, 5), "silvery-deep", head)
        it.add(*block((0.0100, 0.0150, 0.0070), (side * 0.0510, y, -0.009), 0.002), "ivory", head)
        ends.append(head @ Vector((side * 0.0185 - side * 0.003, y, 0.0085)))
    # Bridge and strings.
    it.add(*boxy([(face - 0.0004, 0.184, 0.030), (face + 0.0050, 0.182, 0.026), (face + 0.0085, 0.080, 0.018)], 0.004, 1), "rosewood", to(0, bridge - 0.004, 0))
    it.add(*block((0.080, 0.0030, 0.0060), (0, bridge, face + 0.0105)), "ivory")
    for k in range(6):
        x0, x1 = -0.0290 + 0.0116 * k, -0.0215 + 0.0086 * k
        it.add(*lathe([(0.0034, 0), (0.0034, 0.0020), (0.0015, 0.0035)], 6), "ivory", to(x0, bridge - 0.0105, face + 0.0075))
        it.add(*tube([(x0, bridge - 0.010, face + 0.0080), (x0, bridge, face + 0.0142), (x1, nut + 0.001, 0.1050), ends[k]], 0.0011 - 0.00010 * k, 3), "brassy" if k < 3 else "silvery")
    made.piece(stood(it))
    made.write(far=0.05)


def hose(line, radii, n, side=(0, 1, 0)):
    """A round pipe along a line that is open at its ends."""
    loops, _ = swept(line, radii, side, n)
    return rings(loops, False, False)


def flute():
    made = Thing("flute")
    it = Part("flute")
    up = 0.0125
    lying = to(0, 0, up) @ ry(90)
    r = 0.0097
    x = -0.335
    it.add(*hollow([(0.0086, x), (r, x), (r, 0.115), (0.0108, 0.116), (0.0108, 0.150), (r, 0.151), (r, 0.325)], 16), "silvery", lying)
    it.add(*hollow([(0.0086, x + 0.10), (0.0086, x)], 16), "hollow", lying)
    it.add(*lathe([(0.0098, 0.325), (0.0106, 0.327), (0.0106, 0.336), (0.0085, 0.341)], 16), "silvery-deep", lying)
    for at in (x + 0.004, -0.205, -0.196, 0.114, 0.152):
        it.add(*hollow([(r, at - 0.0025), (0.0112, at - 0.0015), (0.0112, at + 0.0015), (r, at + 0.0025)], 16), "silvery-deep", lying)
    # What the lip lies on, and the hole that one blows over.
    lip = 0.245
    plate = []
    for z, k in ((0, 1.0), (0.0016, 1.02), (0.0022, 0.86)):
        loop = []
        for i in range(18):
            a = 2 * math.pi * i / 18
            px, py = 0.0215 * k * math.cos(a), 0.0125 * k * math.sin(a)
            loop.append((lip + px, py, up + math.sqrt(max(0, (r + 0.0012) ** 2 - min(abs(py), 0.0108) ** 2)) + z - (0.004 if abs(py) > 0.0108 else 0)))
        plate.append(loop)
    it.add(*rings(plate), "silvery")
    hole = [(lip + 0.0062 * math.cos(2 * math.pi * i / 14), 0.0052 * math.sin(2 * math.pi * i / 14)) for i in range(14)]
    it.add(*slab(hole, [(up + r + 0.0030, 1.0), (up + r + 0.0036, 1.0)], centre=(lip, 0)), "hollow")
    # The keys: cups over their holes, on rods that run beside.
    cups = [(0.088, 0.0052), (0.066, 0.0062), (0.047, 0.0070), (0.029, 0.0080), (0.010, 0.0080), (-0.009, 0.0080), (-0.030, 0.0068), (-0.055, 0.0082), (-0.074, 0.0082), (-0.093, 0.0082), (-0.114, 0.0082), (-0.138, 0.0082), (-0.162, 0.0082), (-0.222, 0.0084), (-0.247, 0.0088), (-0.272, 0.0088), (-0.298, 0.0088)]
    top = up + r
    for x, size in cups:
        it.add(*lathe([(size, 0), (size * 1.06, 0.0012), (size * 1.0, 0.0030), (size * 0.62, 0.0036)], 12), "silvery", to(x, 0, top + 0.0016))
        it.add(*lathe([(size * 0.6, 0), (size * 0.92, 0.0018)], 8), "hide", to(x, 0, top))
        it.add(*bar((x, 0.004, top + 0.0040), (x, 0.0112, top - 0.0005), 0.0034, 0.0016), "silvery-deep")
    for x0, x1 in ((-0.178, 0.098), (-0.312, -0.212)):
        it.add(*tube([(x0, 0.0118, top - 0.0010), (x1, 0.0118, top - 0.0010)], 0.0017, 6), "silvery-deep")
        for k in range(5 if x1 > 0 else 3):
            x = x0 + (x1 - x0) * k / (4 if x1 > 0 else 2)
            it.add(*tube([(x, 0.0118, top - 0.0010), (x, 0.0088, top - 0.0062)], 0.0014, 5), "silvery-deep")
            it.add(*ball(0.0024, (x, 0.0118, top - 0.0010), n=6, m=4), "silvery")
    for x, wide in ((-0.205, 0.022), (-0.198, 0.010)):
        it.add(*block((wide, 0.0050, 0.0014), (x + 0.004, -0.0098, top - 0.0030), 0.0004), "silvery")
    made.piece(it)
    made.write(far=0.012)


def trumpet():
    made = Thing("trumpet")
    it = Part("trumpet")
    up, low, pipe = 0.122, 0.052, 0.0058
    n = 10
    bend = lambda x, y, z0, z1, way, steps=6: [Vector((x + way * (z0 - z1) / 2 * math.sin(math.pi * k / steps), y, (z0 + z1) / 2 + (z0 - z1) / 2 * math.cos(math.pi * k / steps))) for k in range(steps + 1)]
    # From the mouth to the slide before, round, and back to the third valve.
    lead = [Vector((0.215, 0.017, up)), Vector((0.0, 0.017, up)), Vector((-0.120, 0.017, up)), *bend(-0.135, 0.017, up, low, -1), Vector((-0.045, 0.012, low))]
    it.add(*hose(lead, [pipe] * len(lead), n), "brassy")
    for x in (-0.128, -0.075):
        for z in (up, low):
            it.add(*tube([(x, 0.017, z), (x + 0.014, 0.017, z)], 0.0076, n), "silvery")
    it.add(*tube([(-0.105, 0.017, up - 0.004), (-0.105, 0.017, low + 0.004)], 0.0026, 6), "brassy-deep")
    # From the first valve back, round, and out into the bell.
    x_end = -0.285
    flare = [(0.095, 0.0060), (0.0, 0.0064), (-0.08, 0.0078), (-0.150, 0.0105), (-0.200, 0.0150), (-0.235, 0.0215), (-0.258, 0.0305), (-0.273, 0.0420), (-0.281, 0.0530), (x_end, 0.0605)]
    bell = [Vector((0.032, -0.012, low)), Vector((0.080, -0.017, low)), *bend(0.110, -0.017, up, low, 1)[::-1]]
    radii = [pipe] * len(bell)
    bell += [Vector((x, -0.017, up)) for x, _ in flare[1:]]
    radii += [r for _, r in flare[1:]]
    it.add(*hose(bell, radii, 20), "brassy")
    deep = flare[4:]
    it.add(*hose([Vector((x + 0.0005, -0.017, up)) for x, _ in deep[::-1]], [r - 0.0009 for _, r in deep[::-1]], 20), "brassy-deep")
    it.add(*tube([(x_end, -0.017 + 0.0605 * math.cos(2 * math.pi * k / 28), up + 0.0605 * math.sin(2 * math.pi * k / 28)) for k in range(28)], 0.0013, 5, True), "brassy")
    # Three valves.
    for k in range(3):
        x = 0.026 - 0.0265 * k
        it.add(*lathe([(0.0085, 0.006), (0.0122, 0.010), (0.0122, 0.020), (0.0108, 0.021), (0.0108, 0.118), (0.0122, 0.119), (0.0122, 0.130), (0.0070, 0.134)], 14), "brassy", to(x, 0, 0.012))
        it.add(*lathe([(0.0040, 0), (0.0055, 0.003), (0.0040, 0.006)], 8), "silvery-deep", to(x, 0, 0.013))
        it.add(*lathe([(0.0026, 0), (0.0026, 0.015), (0.0072, 0.016), (0.0072, 0.019)], 10), "silvery", to(x, 0, 0.144))
        it.add(*lathe([(0.0058, 0), (0.0052, 0.0010)], 10), "ivory", to(x, 0, 0.1628))
        # The slide of each: a loop of pipe at its side.
        side, out = (-1, 0.052) if k == 0 else (1, 0.030 if k == 1 else 0.0)
        if k == 1:
            loop = [Vector((x, 0.008, 0.062)), Vector((x, 0.032, 0.062)), Vector((x, 0.040, 0.069)), Vector((x, 0.040, 0.077)), Vector((x, 0.032, 0.084)), Vector((x, 0.008, 0.084))]
        elif k == 0:
            loop = [Vector((x, 0, 0.078)), Vector((0.062, 0, 0.078)), *[Vector((0.062 + 0.011 * math.sin(math.pi * j / 5), 0, 0.089 - 0.011 * math.cos(math.pi * j / 5))) for j in range(1, 5)], Vector((0.062, 0, 0.100)), Vector((x, 0, 0.100))]
        else:
            loop = [Vector((x, 0, 0.074)), Vector((-0.088, 0, 0.074)), *[Vector((-0.088 - 0.011 * math.sin(math.pi * j / 5), 0, 0.085 - 0.011 * math.cos(math.pi * j / 5))) for j in range(1, 5)], Vector((-0.088, 0, 0.096)), Vector((x, 0, 0.096))]
        it.add(*hose(loop, [0.0054] * len(loop), 8, (0, 0, 1) if k == 1 else (0, 1, 0)), "silvery" if k == 1 else "brassy")
    it.add(*tube([(-0.055, 0.017, 0.110)] + [(-0.055 + 0.011 * math.sin(a), 0.017 + 0.0, 0.106 + 0.011 * math.cos(a)) for a in (0.6, 1.6, 2.6, 3.6, 4.6)], 0.0016, 5), "silvery")
    # Braces between the bell and the pipe, and the mouthpiece.
    for x in (0.068, -0.062):
        it.add(*tube([(x, 0.012, up), (x, -0.012, up)], 0.0024, 6), "brassy-deep")
    mouth = to(0.205, 0.017, up) @ ry(90)
    it.add(*lathe([(0.0048, 0), (0.0052, 0.030), (0.0060, 0.044), (0.0105, 0.058), (0.0128, 0.066), (0.0132, 0.072), (0.0118, 0.0745)], 14, high=False), "silvery", mouth)
    it.add(*lathe([(0.0118, 0.0745), (0.0088, 0.0742), (0.0040, 0.0660)], 14, low=False), "silvery-deep", mouth)
    made.piece(it)
    made.write(far=0.03)


def sticks(it, at, long, r, stuff, bead, turn=0.0):
    """A pair, crossed, on something flat."""
    for k, a in enumerate((-9 + turn, 12 + turn)):
        lying = at @ to((k - 0.5) * r * 4, 0, r + k * r * 1.9) @ rz(a) @ ry(90) @ rx(0 if k == 0 else -0.6)
        rows = [(r * 0.8, -long / 2), (r, -long / 2 + r), (r * 0.95, long / 2 - 6 * r)]
        rows += [(r * 0.55, long / 2 - 2.4 * r), (r * 0.95, long / 2 - 1.2 * r), (r * 0.6, long / 2)] if bead else [(r * 0.9, long / 2 - r), (r * 0.6, long / 2)]
        it.add(*lathe(rows, 7), stuff, lying)


def drum():
    made = Thing("drum")
    it = Part("drum")
    r, high = 0.19, 0.30
    it.add(*hollow([(r, 0.02), (r, high - 0.02)], 32), "navy")
    it.add(*hollow([(r + 0.0012, 0.135), (r + 0.0022, 0.137), (r + 0.0022, 0.163), (r + 0.0012, 0.165)], 32), "brassy-deep")
    for z0, z1 in ((0.0, 0.042), (high - 0.042, high)):
        it.add(*hollow([(r + 0.0005, z0 + 0.002), (r + 0.004, z0), (r + 0.011, z0 + 0.002), (r + 0.011, z1 - 0.002), (r + 0.004, z1), (r - 0.002, z1 - 0.002)], 32), "oxblood")
    it.add(*lathe([(r + 0.001, high - 0.006), (r * 0.97, high - 0.005), (r * 0.5, high - 0.0045)], 32, low=False), "hide")
    it.add(*lathe([(r + 0.001, 0.006), (r + 0.001, 0.007)], 32), "hide-worn")
    # One cord goes up and down all round; a tongue of leather draws each pair together.
    many = 9
    line = []
    for k in range(2 * many):
        a = 2 * math.pi * k / (2 * many)
        z = high - 0.030 if k % 2 else 0.030
        line.append(((r + 0.0145) * math.cos(a), (r + 0.0145) * math.sin(a), z))
    for a, b in zip(line, line[1:] + line[:1]):
        a, b = Vector(a), Vector(b)
        middle = (a + b) / 2
        flat = Vector((middle.x, middle.y, 0)).normalized() * (r + 0.007)
        it.add(*tube([a, Vector((flat.x, flat.y, middle.z)), b], 0.0032, 5), "cord")
    for k in range(many):
        a = 360 * (2 * k) / (2 * many)
        lug = to(0, 0, 0.082) @ rz(a) @ to(r + 0.0085, 0, 0)
        it.add(*rings([[(-0.004, -w, z), (0.006, -w, z), (0.006, w, z), (-0.004, w, z)] for z, w in ((-0.026, 0.0155), (0.026, 0.027))]), "hide-worn", lug)
        for z in (0.020, high - 0.020):
            it.add(*block((0.006, 0.010, 0.020), (r + 0.0125, 0, 0), 0.001), "ironwork", to(0, 0, z) @ rz(a + (0 if z < 0.1 else 180 / many)))
    made.piece(it)
    pair = Part("sticks")
    sticks(pair, to(0, -0.01, high - 0.001), 0.40, 0.0075, "beech", True, 8)
    made.piece(pair)
    made.write(far=0.05)


def taiko():
    made = Thing("taiko")
    r, mid, long, axis = 0.240, 0.300, 0.56, 0.66
    lying = to(0, 0, axis) @ rx(90)
    it = Part("taiko")
    rows = [(r + (mid - r) * (1 - (2 * k / 10 - 1) ** 2) ** 0.9, -long / 2 + long * k / 10) for k in range(11)]
    it.add(*hollow(rows, 32), "maple-deep", lying)
    for side in (-1, 1):
        turn = lying @ (Matrix() if side > 0 else rx(180))
        z = long / 2
        it.add(*lathe([(r + 0.0195, z - 0.052), (r + 0.0225, z - 0.048), (r + 0.0045, z + 0.001), (r - 0.010, z + 0.006), (r * 0.5, z + 0.005)], 32, low=False), "hide", turn)
        it.add(*lathe([(r * 0.36, z + 0.0056), (r * 0.36, z + 0.0060)], 24, low=False), "hide-worn", turn)
        for k in range(36):
            a = 2 * math.pi * k / 36
            place = turn @ rz(math.degrees(a)) @ to(r + 0.0175, 0, z - 0.032) @ ry(70)
            it.add(*lathe([(0.0092, 0), (0.0062, 0.0050)], 5, low=False), "ironwork-deep", place)
    # Rings to lift it by.
    for side in (-1, 1):
        it.add(*lathe([(0.032, 0), (0.028, 0.006), (0.010, 0.009)], 8), "ironwork-deep", to(side * (mid - 0.003), 0, axis) @ ry(90 * side))
        ring = [(side * (mid + 0.016), 0.040 * math.sin(a), axis - 0.034 + 0.040 * math.cos(a)) for a in (2 * math.pi * k / 14 for k in range(14))]
        it.add(*tube(ring, 0.0058, 6, True), "ironwork")
    made.piece(it)
    stand = Part("stand")
    # Two frames, one before and one behind, and what holds them together.
    for y in (-0.175, 0.175):
        for side in (-1, 1):
            stand.add(*bar((side * 0.330, y, 0.03), (side * 0.262, y, 0.60), 0.055, 0.050, (0, 1, 0)), "oxblood")
            stand.add(*bar((side * 0.285, y, 0.245), (side * 0.155, y, 0.385), 0.050, 0.044, (0, 1, 0)), "oxblood")
            stand.add(*lathe([(0.020, 0), (0.030, 0.012), (0.026, 0.030), (0.008, 0.042)], 8), "brassy-deep", to(side * 0.2595, y, 0.600))
        stand.add(*block((0.63, 0.045, 0.060), (0, y, 0.215), 0.006), "oxblood")
    for side in (-1, 1):
        stand.add(*block((0.085, 0.60, 0.055), (side * 0.330, 0, 0.0275), 0.010), "oxblood")
        stand.add(*block((0.040, 0.36, 0.050), (side * 0.300, 0, 0.300), 0.004), "oxblood")
    made.piece(stand)
    pair = Part("sticks")
    for side in (-1, 1):
        pair.add(*lathe([(0.0115, -0.20), (0.0130, -0.195), (0.0130, 0.195), (0.0115, 0.20)], 8), "beech", to(0.03, side * 0.020 - 0.175, 0.258) @ rz(side * 3) @ ry(90))
    made.piece(pair)
    made.write(far=0.1)


def piano():
    made = Thing("piano")
    it = Part("piano")
    wide, front = 0.75, -0.92
    # Seen from above, against the clock: straight on the side of the deep strings, and drawn in on the other.
    right = curve([Vector(p + (0,)) for p in ((0.75, -0.36), (0.748, -0.20), (0.700, 0.02), (0.560, 0.22), (0.420, 0.38), (0.330, 0.56), (0.200, 0.76), (-0.030, 0.895), (-0.330, 0.920), (-0.600, 0.875), (-0.750, 0.700))], 2)
    behind = [(wide, -0.735), *[(p.x, p.y) for p in right], (-wide, -0.735)]
    middle = (-0.12, 0.0)
    rim, low, high = 0.045, 0.665, 0.985

    def inward(loop, off):
        out = []
        n = len(loop)
        for i in range(n):
            a, b, c = Vector(loop[i - 1]), Vector(loop[i]), Vector(loop[(i + 1) % n])
            d = ((b - a).normalized() + (c - b).normalized()).normalized()
            k = off / max(0.4, d.dot((c - b).normalized()))
            out.append((b.x - d.y * k, b.y + d.x * k))
        return out

    inner = inward(behind, rim)
    ring = lambda loop, z: [(x, y, z) for x, y in loop]
    it.add(*rings([ring(behind, low), ring(behind, high - 0.004), ring(inward(behind, 0.004), high), ring(inward(behind, rim - 0.004), high)], True, False), "lacquer")
    it.add(*rings([ring(inward(behind, rim - 0.004), high), ring(inner, high - 0.004), ring(inner, 0.80)], False, False), "spruce")
    it.add([(x, y, 0.835) for x, y in inner], [tuple(range(len(inner)))], "spruce-pale")
    # The iron frame: a rim of its own, bars along the strings, and the block with the pins.
    plate, hole = inward(behind, rim + 0.006), inward(behind, rim + 0.085)
    it.add(*rings([ring(plate, 0.840), ring(plate, 0.886), ring(hole, 0.886), ring(hole, 0.840)], False, False), "frame-gold")
    it.add(*block((1.36, 0.17, 0.03), (0, -0.585, 0.872)), "frame-gold")
    for x0, x1, end in ((-0.36, -0.50, 0.83), (-0.06, -0.12, 0.84), (0.24, 0.16, 0.68), (0.47, 0.42, 0.29)):
        it.add(*bar((x0, -0.52, 0.894), (x1, end, 0.894), 0.030, 0.030), "frame-gold")
    line = [(-0.63, 0.42), (-0.50, 0.66), (-0.28, 0.73), (-0.05, 0.62), (0.13, 0.36), (0.30, 0.10), (0.46, -0.14), (0.62, -0.31)]
    it.add(*tube([(p.x, p.y, 0.858) for p in curve([Vector(q + (0,)) for q in line], 2)], 0.013, 5), "maple")
    many = 24
    along = curve([Vector(q + (0,)) for q in line], 12)
    for k in range(many):
        x = -0.635 + 1.27 * k / (many - 1)
        end = min(along, key=lambda p: abs(p.x - (x * 0.99)))
        w = 0.0024 if k < 8 else 0.0014
        it.add([(x - w, -0.56, 0.8895), (x + w, -0.56, 0.8895), (end.x + w, end.y, 0.8735), (end.x - w, end.y, 0.8735)], [(0, 1, 2, 3)], "brassy-deep" if k < 8 else "steely")
    # The keys on their bed, between two cheeks.
    it.add(*block((1.5, 0.20, 0.070), (0, -0.822, 0.700), 0.006), "lacquer")
    for side in (-1, 1):
        it.add(*boxy([(0.735, 0.118, 0.185), (0.815, 0.118, 0.185), (0.822, 0.110, 0.178)], 0.012, 1), "lacquer", to(side * 0.690, -0.827, 0))
    it.add(*block((1.27, 0.012, 0.016), (0, -0.912, 0.741)), "lacquer-edge")
    step = 1.224 / 52
    for k in range(52):
        x = -0.612 + step * (k + 0.5)
        it.add([(x - step * 0.46, -0.905, 0.7365), (x + step * 0.46, -0.905, 0.7365), (x + step * 0.46, -0.905, 0.7545), (x - step * 0.46, -0.905, 0.7545), (x + step * 0.46, -0.745, 0.7545), (x - step * 0.46, -0.745, 0.7545), (x + step * 0.46, -0.745, 0.7365), (x - step * 0.46, -0.745, 0.7365)], [(0, 1, 2, 3), (3, 2, 4, 5), (1, 6, 4, 2), (7, 0, 3, 5)], "ivory")
        # (The lowest is an A.)
        if k < 51 and k % 7 not in (1, 4):
            b = x + step / 2
            it.add([(b - 0.0056, -0.858, 0.7545), (b + 0.0056, -0.858, 0.7545), (b + 0.0044, -0.852, 0.7660), (b - 0.0044, -0.852, 0.7660), (b + 0.0056, -0.745, 0.7545), (b - 0.0056, -0.745, 0.7545), (b + 0.0044, -0.745, 0.7660), (b - 0.0044, -0.745, 0.7660)], [(0, 1, 2, 3), (3, 2, 6, 7), (1, 4, 6, 2), (5, 0, 3, 7)], "ebony")
    it.add(*block((1.25, 0.008, 0.006), (0, -0.747, 0.7575)), "felt")
    it.add(*rings([[(-0.632, y, z), (0.632, y, z), (0.632, y + 0.02, z), (-0.632, y + 0.02, z)] for y, z in ((-0.748, 0.757), (-0.744, 0.84), (-0.728, 0.905))]), "lacquer")
    # The desk for the notes.
    desk = to(0, -0.56, 0.99) @ rx(-20)
    it.add(*block((0.70, 0.016, 0.20), (0, 0, 0.115), 0.004), "lacquer", desk)
    it.add(*block((0.72, 0.045, 0.014), (0, -0.018, 0.010), 0.003), "lacquer", desk)
    it.add(*block((1.40, 0.30, 0.014), (0, -0.560, 0.978), 0.003), "lacquer-edge")
    # Legs on brass rollers, and the lyre with its three pedals.
    for x, y in ((-0.625, -0.66), (0.625, -0.66), (-0.36, 0.66)):
        it.add(*boxy([(0.075, 0.062, 0.062), (0.095, 0.070, 0.070), (0.50, 0.105, 0.105), (0.56, 0.135, 0.135), (0.670, 0.145, 0.145)], 0.012, 0), "lacquer", to(x, y, 0))
        it.add(*lathe([(0.018, 0.034), (0.022, 0.050), (0.022, 0.078)], 8), "brassy", to(x, y, 0))
        it.add(*lathe([(0.026, -0.012), (0.028, -0.008), (0.028, 0.008), (0.026, 0.012)], 12), "brassy-deep", to(x, y, 0.028) @ ry(90))
    for side in (-1, 1):
        it.add(*tube(curve([Vector(p) for p in ((side * 0.075, -0.50, 0.668), (side * 0.105, -0.50, 0.52), (side * 0.060, -0.50, 0.36), (side * 0.090, -0.50, 0.19))], 2), 0.017, 6), "lacquer")
    it.add(*block((0.30, 0.11, 0.075), (0, -0.50, 0.165), 0.010), "lacquer")
    for x in (-0.075, 0, 0.075):
        it.add(*rings([[(x - w, y, z), (x + w, y, z), (x + w, y, z + 0.010), (x - w, y, z + 0.010)][::-1] for y, w, z in ((-0.655, 0.014, 0.062), (-0.640, 0.021, 0.066), (-0.585, 0.013, 0.092), (-0.54, 0.010, 0.135))]), "brassy")
    made.piece(it)
    # The lid turns about the straight side; it stands open on its stick.
    lid = Part("lid")
    hinge = Vector((-0.755, 0, high + 0.008))
    flat = [(x, y) for x, y in behind if y > -0.4]
    flat = [(0.765, -0.42), *[(x + 0.012 * (1 if x > 0 else -1), y + (0.012 if y > 0.2 else 0)) for x, y in flat if y > -0.38], (-0.757, -0.42)]
    it_flat = [(x - hinge.x, y) for x, y in flat]
    lid.add(*slab(it_flat, [(0.0, 0.996), (0.003, 1.0), (0.019, 1.0), (0.022, 0.996)], centre=(0.6, 0.2)), "lacquer")
    # The front of it is folded back.
    fold = [(0.0, -0.42), (1.52, -0.42), (1.505, -0.12), (0.0, -0.12)]
    lid.add(*slab(fold, [(0.023, 0.998), (0.026, 1.0), (0.040, 1.0), (0.043, 0.998)], centre=(0.75, -0.27)), "lacquer")
    open_ = 36
    made.piece(lid, hinge, ry(-open_).to_quaternion())
    stick = Part("prop")
    foot = Vector((0.722, -0.16, high - 0.02))
    reach = 1.16
    touch = hinge + Vector((reach * math.cos(math.radians(open_)), -0.16, reach * math.sin(math.radians(open_)) - 0.002))
    stick.add(*bar((0, 0, 0), touch - foot, 0.018, 0.026, (0, 1, 0)), "lacquer-edge")
    made.piece(stick, foot)
    seat = Part("stool")
    seat.add(*boxy([(0.42, 0.62, 0.34), (0.47, 0.62, 0.34)], 0.012, 1), "lacquer")
    seat.add(*boxy([(0.47, 0.60, 0.32), (0.49, 0.62, 0.345), (0.515, 0.61, 0.335), (0.53, 0.56, 0.29)], 0.03, 1), "ebony")
    for x in (-0.27, 0.27):
        for y in (-0.135, 0.135):
            seat.add(*boxy([(0, 0.032, 0.032), (0.42, 0.048, 0.048)], 0.004, 0), "lacquer", to(x, y, 0))
    made.piece(seat, (0, -1.32, 0))
    made.write(far=0.08)
