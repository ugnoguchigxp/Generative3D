"""The Wright Flyer of 17 December 1903: 12.29 m across, 6.41 m long. It flies with its small wings ahead, and who flies it
lies on the lower wing. Measured off a drawing in three views and photographs of 1903 and of the machine as it is kept, on
Wikimedia Commons. Its height counts from under its skids."""
from paint import *
from parts import *
from sheet import Node

AT = (3.5, 0, 1.35)
HALF = 6.145
AWAY, SHAFT = 1.57, 1.53  # Where its airscrews turn.


def droop(y):
    """By so much its wings hang lower out there."""
    return 0.30 * (y / HALF) ** 2


LOW, HIGH = (lambda y: 0.57 - droop(y)), (lambda y: 2.40 - droop(y))
REAR = lambda y: 0.07 if abs(y) < 5 else 0.02  # So much higher its cloth is over the rear posts.
PLAN = [(0.0, 2.46, 4.47, 0.05), (1.3, 2.46, 4.47, 0.05), (2.7, 2.46, 4.47, 0.05), (3.9, 2.46, 4.47, 0.05), (4.9, 2.46, 4.46, 0.05), (5.4, 2.46, 4.36, 0.045),
        (5.82, 2.47, 4.13, 0.04), (6.03, 2.51, 3.80, 0.03), (6.12, 2.60, 3.55, 0.02), (HALF, 2.76, 3.40, 0.0)]


def shape():
    hull, man = Node("body"), Node("pilot")
    screws = [Node("prop-right", (4.68, AWAY, SHAFT)), Node("prop-left", (4.68, -AWAY, SHAFT))]
    for zone, high in (("lower", LOW), ("upper", HIGH)):
        wing(hull, zone, [(y, high(y), front, back, thick) for y, front, back, thick in PLAN], points=6, camber=0.05)
    # Ahead: the two that make it climb. Behind: the two that make it turn.
    for z in (0.81, 1.41):
        wing(hull, "ahead", [(0, z, 0.0, 0.76, 0.025), (0.95, z, 0.0, 0.76, 0.025), (1.35, z, 0.04, 0.73, 0.02), (1.62, z, 0.16, 0.62, 0.015), (1.81, z, 0.34, 0.44, 0.0)], points=4, camber=0.03)
    for side in (-1, 1):
        y = side * 0.23
        wing(hull, "rudder", [(0.19, y, 5.96, 6.39, 0.02), (0.22, y, 5.94, 6.41, 0.025), (2.17, y, 5.94, 6.41, 0.025), (2.20, y, 5.96, 6.39, 0.02)], (1,), points=3, up=(0, 1, 0))
        rod(hull, "spruce", (6.02, side * 0.30, 0.22), (6.02, -side * 0.30, 0.22), 0.016, 4)
        rod(hull, "spruce", (6.02, side * 0.30, 2.17), (6.02, -side * 0.30, 2.17), 0.016, 4)

    def post(x, y, a, b, colour="spruce"):
        strut(hull, colour, (x, y, a), (x, y, b), 0.05, 0.032, 5)
    for side in (-1, 1):
        ys = [side * y for y in (1.03, 2.41, 4.05, 5.86)]
        for y in ys:
            post(2.50, y, LOW(y), HIGH(y))
            post(3.78, y, LOW(y) + 0.02, HIGH(y) + REAR(y))
        for a, b in zip(ys, ys[1:]):
            for x, up in ((2.50, lambda y: 0), (3.78, REAR)):
                wire(hull, (x, a, LOW(a) + up(a)), (x, b, HIGH(b) + up(b)), 0.0045)
                wire(hull, (x, b, LOW(b) + up(b)), (x, a, HIGH(a) + up(a)), 0.0045)
        for y in ys:
            wire(hull, (2.50, y, LOW(y)), (3.78, y, HIGH(y) + REAR(y)), 0.0045)
            wire(hull, (3.78, y, LOW(y) + REAR(y)), (2.50, y, HIGH(y)), 0.0045)
        # Its skid, bent up in front, and what holds the small wings.
        s = side * 0.72
        runner = [(4.50, 0.03), (0.72, 0.03), (0.44, 0.10), (0.30, 0.30), (0.26, 0.62), (0.26, 1.43)]
        for (x0, z0), (x1, z1) in zip(runner, runner[1:]):
            strut(hull, "spruce", (x0, s, z0), (x1, s, z1), 0.055, 0.045, 5, (0, 0, 1) if x0 > 0.5 else (1, 0, 0))
        for x in (2.50, 3.10, 3.78):
            post(x, s, 0.04, LOW(0.7) + 0.05)
        rod(hull, "spruce", (0.55, s, 0.06), (2.48, side * 0.95, HIGH(1) + 0.01), 0.021, 5)
        rod(hull, "spruce", (0.30, s, 1.12), (2.50, side * 0.80, 0.50), 0.018, 5)
        wire(hull, (0.30, s, 0.40), (2.50, s, 0.50))
        for y in (side * 1.33,):
            strut(hull, "spruce", (0.26, y, 0.81), (0.26, y, 1.41), 0.035, 0.024, 5)
        # The booms to its rudders.
        rod(hull, "spruce", (4.30, side * 0.72, HIGH(0.7) + 0.03), (6.02, side * 0.05, 2.20), 0.015, 5)
        rod(hull, "spruce", (4.45, side * 0.72, 0.05), (6.02, side * 0.05, 0.19), 0.015, 5)
        wire(hull, (4.30, side * 0.72, HIGH(0.7) + 0.03), (6.02, side * 0.25, 0.22), 0.0045)
        wire(hull, (4.45, side * 0.72, 0.05), (6.02, side * 0.25, 2.16), 0.0045)
        # The shaft of its airscrew on steel tubes, and the tubes its chain runs in.
        y = side * AWAY
        rod(hull, "tube", (3.36, y, SHAFT), (4.66, y, SHAFT), 0.018, 6)
        for x, over, z in ((3.70, 1.03, LOW(1) + 0.10), (3.70, 1.03, HIGH(1) + 0.05), (3.78, 2.41, LOW(2.41) + 0.12), (4.3, 1.62, HIGH(1.6) + 0.03), (4.3, 1.62, LOW(1.6) + 0.05)):
            rod(hull, "tube", (x, side * over, z), (4.45 if x > 4 else 3.60, y, SHAFT), 0.012, 4)
        turned(hull, "tube", (3.34, y, SHAFT), (1, 0, 0), [(0, 0.10), (0.025, 0.10)], 12)
        for up in (-0.075, 0.075):
            rod(hull, "tube", (3.35, 0.50, 0.88 + up * 0.7), (3.35, y - side * 0.10, SHAFT + up), 0.017, 5)
    rod(hull, "spruce", (0.26, -0.76, 1.12), (0.26, 0.76, 1.12), 0.018, 5)
    for x in (0.62, 2.50, 3.78):
        rod(hull, "spruce", (x, -0.74, 0.05), (x, 0.74, 0.05), 0.022, 5)
    # The engine on its side, right of the middle: its case, four cylinders, the flywheel, the can the petrol is fed from.
    box(hull, "engine", (2.98, 0.46, 0.80), (0.86, 0.30, 0.26))
    for k in range(4):
        turned(hull, "engine", (2.68 + 0.20 * k, 0.34, 0.82), (0, -1, 0), [(0, 0.075), (0.22, 0.075), (0.23, 0.05)], 8, (False, True))
        turned(hull, "tube", (2.68 + 0.20 * k, 0.17, 0.89), (0, 0, 1), [(0, 0.022), (0.09, 0.022)], 5, (False, True))
    turned(hull, "tube", (3.45, 0.50, 0.88), (1, 0, 0), [(0, 0.19), (0.05, 0.19)], 16)
    turned(hull, "tube", (3.33, 0.50, 0.88), (1, 0, 0), [(0, 0.06), (0.10, 0.06)], 8)
    box(hull, "tube", (2.50, 0.06, 1.48), (0.035, 0.12, 1.62))
    turned(hull, "tube", (2.55, -1.03, 1.82), (0, 0, 1), [(0, 0.03), (0.03, 0.055), (0.32, 0.055), (0.35, 0.02)], 8)
    rod(hull, "copper", (2.53, 0.06, 2.24), (2.72, 0.24, 0.96), 0.012, 4)
    # Who lies there, left of the middle, the hips in the cradle that warps the wings.
    y = -0.44
    box(hull, "spruce", (3.22, y, 0.70), (0.26, 0.52, 0.06))
    for side in (-1, 1):
        box(hull, "spruce", (3.22, y + side * 0.25, 0.79), (0.22, 0.03, 0.16))
    ball(man, "coat", (2.82, y, 0.83), 0.20, (1.95, 1.02, 0.68), 10, 6)
    ball(man, "coat", (3.24, y, 0.80), 0.17, (1.35, 1.0, 0.72), 9, 5)
    ball(man, "skin", (2.38, y, 1.01), 0.098, (1.0, 0.82, 1.12), 9, 6)
    turned(man, "collar", (2.52, y, 0.90), (-0.75, 0, 0.55), [(0, 0.075), (0.08, 0.066)], 9, (False, False))
    turned(man, "coat", (2.40, y, 1.055), (-0.18, 0, 1), [(0, 0.098), (0.03, 0.112), (0.072, 0.118), (0.095, 0.05)], 10, (False, True))
    box(man, "coat", (2.28, y, 1.055), (0.085, 0.13, 0.014), -16)
    for side in (-1, 1):
        rod(man, "coat", (2.62, y + side * 0.18, 0.86), (2.44, y + side * 0.27, 0.68), 0.052, 6)
        rod(man, "coat", (2.44, y + side * 0.27, 0.68), (2.27, y + side * 0.15, 0.72), 0.042, 6, True)
        ball(man, "skin", (2.23, y + side * 0.14, 0.73), 0.042, (1.1, 1, 0.9), 6, 4)
        rod(man, "trousers", (3.30, y + side * 0.09, 0.79), (3.78, y + side * 0.12, 0.74), 0.074, 7)
        rod(man, "trousers", (3.78, y + side * 0.12, 0.74), (4.18, y + side * 0.12, 0.72), 0.055, 7, True)
        ball(man, "boots", (4.25, y + side * 0.125, 0.69), 0.055, (1.0, 0.85, 1.75), 7, 4)
    rod(hull, "spruce", (2.27, -0.66, 0.73), (2.27, -0.22, 0.73), 0.013, 5)
    for screw, way in zip(screws, (1, -1)):
        x, y, z = screw.at
        turned(screw, "tube", (x - 0.05, y, z), (1, 0, 0), [(0, 0.045), (0.10, 0.045)], 8)
        for k in range(2):
            # (They turn against each other. Their ends are in cloth.)
            rows = [(0.0, 0.10, 0.055, 72 * way), (0.30, 0.11, 0.045, 56 * way), (0.75, 0.165, 0.028, 34 * way), (1.12, 0.205, 0.016, 25 * way), (1.27, 0.20, 0.010, 23 * way), (1.295, 0.16, 0.006, 22 * way)]
            blade(screw, "paint", (x, y, z), 180 * k + 28 * way, rows, (1.12, "ends"))
    return [hull, man, *screws]


def muslin(cloth="d3ccb8", shade="a5997d", lines=0.90, stains=0.045):
    return [
        plain(cloth),
        # (Under the cloth its ribs show, and the two long spars.)
        ribbed(("lower", "upper"), 0.305, 0.06),
        ribbed(("ahead",), 0.34, 0.05),
        lambda it, old: laid(old, np.full(len(old), it.zone in ("lower", "upper")) & (np.abs((it.aside / 0.305) % 1 - 0.5) > 0.45), shade, 0.8),
        lambda it, old: laid(old, np.full(len(old), it.zone in ("lower", "upper")) & (np.abs(it.x - 3.78) < 0.04), shade, 0.7),
        seams({"lower": {"flat": ((2.56, 0, 2.56, 6.1),), "out": (1.03, 2.41, 4.05)}, "upper": {"flat": ((2.56, 0, 2.56, 6.1),), "out": (1.03, 2.41, 4.05)}, "rudder": {"side": ((5.94, 1.2, 6.41, 1.2),)}}, lines, 0.014),
        worn(stains, 1.1, 4, (0.8, 1, 1)),
    ]


WHO = {"coat": "3c3d42", "trousers": "484746", "boots": "2f2b28", "collar": "d6d1c5", "engine": "6d706f", "tube": "383a3b", "copper": "8a6a50"}
LIVERIES = {
    # (On the day it first flew: new cloth, clear wood, airscrews painted like tin.)
    "": (muslin(), {**WHO, "spruce": "a5814f", "paint": "8d9192", "ends": "a5a6a0"}),
    # (After a hundred years: the cloth yellow, the wood dark.)
    "aged": (muslin("b8a47e", "97815a", 0.84, 0.09), {**WHO, "spruce": "7d5937", "paint": "777a78", "ends": "8a867a"}),
}
