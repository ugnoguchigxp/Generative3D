"""Sopwith F.1 Camel, 1917: 8.53 m across, 5.7 m long. Measured off a drawing in three views (Bentley engine) and photographs
of flying copies on Wikimedia Commons."""
from paint import *
from parts import *
from sheet import Node

AT = (1.1, 0, 0.1)

BODY = [
    (0.45, 0.50, -0.46, 0.455, 0, 2.1, 2.3),
    (0.8, 0.59, -0.445, 0.425, 0, 2.1, 2.8),
    (1.15, 0.625, -0.43, 0.385, -0.03, 2.2, 3.6),
    (1.68, 0.61, -0.425, 0.355, -0.03, 2.1, 4.5),
    (2.3, 0.53, -0.405, 0.31, 0, 2.2, 5),
    (3.2, 0.41, -0.32, 0.245, 0, 2.5, 5),
    (4.2, 0.275, -0.22, 0.15, 0, 3, 5),
    (4.9, 0.17, -0.155, 0.03, 0, 3, 4),
]
HOLE = (1.20, 1.64, 48)
UPPER = [
    (0.0, 1.13, 0.36, 1.35, 0.085),
    (0.27, 1.13, 0.36, 1.39, 0.085),
    (0.42, 1.13, 0.36, 1.66, 0.10),
    (0.55, 1.13, 0.36, 1.71, 0.10),
    (2.1, 1.13, 0.36, 1.71, 0.10),
    (3.70, 1.13, 0.36, 1.71, 0.09),
    (3.95, 1.13, 0.43, 1.71, 0.08),
    (4.12, 1.13, 0.60, 1.69, 0.06),
    (4.23, 1.13, 0.90, 1.62, 0.035),
    (4.265, 1.13, 1.18, 1.48, 0.0),
]
LOWER = [(0.28, -0.40, 0.83, 2.19, 0.10)] + [(y, -0.40 + (y - 0.35) * 0.0875, x0 + 0.47, x1 + 0.48, t) for y, _, x0, x1, t in UPPER[4:]]


def shape():
    hull, screw, man = Node("body"), Node("prop", (0.0, 0, 0)), Node("pilot")
    body = Body(BODY, [0.45, 0.8, 1.15, 1.20, 1.42, 1.64, 1.72, 2.3, 3.2, 4.2, 4.9], [-90, -64, -44, -20, 8, 32, 48, 68, 90])
    hull.sheets.append(body.sheet(hole=HOLE))
    rim = body.rim(HOLE)
    tub(hull, rim, 0.55)
    # Leather round the edge of the cockpit.
    loop = [*rim[0], *[np.array(p) for p in body.ring(1.64, [66, 90, 114])], *rim[1][::-1], *[np.array(p) for p in body.ring(1.20, [114, 90, 66])]]
    for a, b in zip(loop, [*loop[1:], loop[0]]):
        rod(hull, "leather", a, b, 0.026, 5)
    # The cowling, and what goes round in it.
    round_duct(hull, "cowl", (0, 0), [(0.075, 0.33), (0.045, 0.37), (0.04, 0.42), (0.07, 0.48), (0.14, 0.515), (0.24, 0.527), (0.49, 0.522)], 20, 0.8)
    turned(hull, "dark", (0.36, 0, 0), (1, 0, 0), [(0, 0), (0, 0.51)], 16, (False, False))
    for k in range(9):
        a = tau * k / 9
        way = np.array((0, sin(a), cos(a)))
        turned(screw, "engine", (0.20, 0, 0), way, [(0.10, 0.072), (0.40, 0.092), (0.41, 0.05)], 7)
        rod(screw, "copper", np.array((0.10, 0, 0)) + way * 0.10, np.array((0.115, 0, 0)) + way * 0.39, 0.014, 3)
    turned(screw, "engine", (0.06, 0, 0), (1, 0, 0), [(0, 0.09), (0.02, 0.125), (0.24, 0.14)], 12)
    wing(hull, "upper", UPPER, points=6, camber=0.045)
    wing(hull, "lower", LOWER, points=6, camber=0.045)
    tail = [(0.0, 0.19, 4.25, 4.84, 0.05), (0.06, 0.19, 4.25, 4.88, 0.05), (0.27, 0.19, 4.25, 5.27, 0.05), (0.98, 0.19, 4.31, 5.27, 0.045), (1.12, 0.19, 4.45, 5.22, 0.035), (1.19, 0.19, 4.70, 5.0, 0.0)]
    wing(hull, "tail", tail, points=5, size=0.9)
    fin = [(-0.15, 0, 4.86, 5.06, 0.0), (-0.10, 0, 4.86, 5.22, 0.03), (0.05, 0, 4.85, 5.34, 0.04), (0.20, 0, 4.60, 5.40, 0.045), (0.27, 0, 4.27, 5.42, 0.045),
           (0.42, 0, 4.23, 5.42, 0.045), (0.56, 0, 4.33, 5.40, 0.04), (0.68, 0, 4.52, 5.33, 0.035), (0.76, 0, 4.76, 5.20, 0.02), (0.785, 0, 4.92, 5.06, 0.0)]
    wing(hull, "fin", fin, (1,), points=5, up=(0, 1, 0), size=0.9)
    low = lambda y: -0.40 + (y - 0.35) * 0.0875
    for side in (-1, 1):
        y, m = side * 2.93, side * 0.72
        # The posts between its wings, and those over the hull.
        ends = [((0.60, y, 1.10), (1.08, y, low(2.93) + 0.05)), ((1.30, y, 1.12), (1.78, y, low(2.93) + 0.05))]
        for a, b in ends:
            strut(hull, "spruce", a, b, 0.13, 0.045)
        for a, b in (((0.56, m, 1.10), (0.62, side * 0.33, 0.40)), ((1.26, m, 1.12), (1.30, side * 0.31, 0.44))):
            strut(hull, "spruce", a, b, 0.10, 0.04)
        for (a, b), (x, c) in zip(ends, ((1.08, 0.35), (1.78, 0.35))):
            wire(hull, a, (x, side * c, low(c) + 0.03))
            wire(hull, b, (a[0], m, 1.10))
        wire(hull, ends[0][0], ends[1][1])
        wire(hull, ends[1][0], ends[0][1])
        wire(hull, (1.62, side * 3.45, 1.10), (2.1, side * 3.45, low(3.45) + 0.03), 0.005)
        wire(hull, (4.95, side * 0.75, 0.20), (4.92, 0, 0.62), 0.005)
        wire(hull, (2.2, side * 0.31, 0.12), (4.9, side * 0.28, 0.26), 0.005)
        # What it stands on.
        for x in (0.62, 1.42):
            strut(hull, "wood", (x, side * 0.36, -0.42), (0.80, side * 0.56, -1.12), 0.075, 0.035)
        wheel(hull, (0.80, side * 0.68, -1.14), 0.345, 0.10, "disc", sides=16)
        # The guns.
        gun = side * 0.13
        turned(hull, "gun", (0.10, gun, 0.655), (1, 0, 0), [(0, 0.028), (0.03, 0.036), (0.42, 0.036)], 7)
        box(hull, "gun", (0.72, gun, 0.650), (0.42, 0.075, 0.12))
    wire(hull, (0.62, 0.36, -0.42), (0.80, -0.56, -1.10))
    wire(hull, (0.62, -0.36, -0.42), (0.80, 0.56, -1.10))
    rod(hull, "metal", (0.80, -0.74, -1.14), (0.80, 0.74, -1.14), 0.025, 6)
    strut(hull, "wood", (0.80, -0.56, -1.10), (0.80, 0.56, -1.10), 0.11, 0.05)
    strut(hull, "spruce", (4.72, 0, -0.14), (5.02, 0, -0.36), 0.05, 0.04)
    box(hull, "dark", (1.24, 0, 0.38), (0.04, 0.50, 0.24), 0)
    box(hull, "leather", (1.60, 0, 0.30), (0.05, 0.36, 0.40), 8)
    pilot(man, (1.44, 0, 0.44), mask=False, suit="coat")
    # Its airscrew, 2.6 m across.
    turned(screw, "wood", (-0.07, 0, 0), (1, 0, 0), [(0, 0.05), (0.01, 0.10), (0.13, 0.10)], 12)
    turned(screw, "metal", (-0.10, 0, 0), (1, 0, 0), [(0, 0.03), (0.02, 0.07), (0.04, 0.075)], 10)
    for k in range(2):
        blade(screw, "wood", (0, 0, 0), 180 * k + 45, [(0.0, 0.13, 0.10, 70), (0.25, 0.13, 0.085, 52), (0.6, 0.18, 0.055, 34), (0.95, 0.205, 0.032, 24), (1.2, 0.15, 0.018, 20), (1.30, 0.05, 0.008, 18)])
    return [hull, screw, man]


LINES = {
    "body": {"x": (1.0, 1.74, 2.32), "side": ((0.5, 0.36, 1.0, 0.36),)},
    "cowl": {"x": (0.3,)},
    "upper": {"out": (1.08,), "flat": ((1.27, 2.52, 1.27, 4.22), (1.27, 2.52, 1.71, 2.52))},
    "lower": {"flat": ((1.75, 2.52, 1.75, 4.22), (1.75, 2.52, 2.19, 2.52))},
    "tail": {"flat": ((4.83, 0.1, 4.83, 1.19),)},
    "fin": {"side": ((4.87, -0.2, 4.87, 0.8),)},
}


def corps(cloth="5f5139", below="b9ac8b", metal="8f9290", nose="6b4a34", extra=()):
    red, white, blue = "93483f", "d0cabb", "46566b"
    return [
        plain(cloth),
        lambda it, old: laid(old, np.full(len(old), it.zone in ("upper", "lower", "tail")) & (it.nz < -0.05), below),
        part(metal, "cowl"),
        part(metal, "body", x=(0, 1.0)),
        part(nose, "body", x=(1.0, 1.74)),
        part(nose, "body", x=(1.7, 2.32), z=(0.34, 1)),
        ribbed(("upper", "lower", "tail"), 0.36, 0.09),
        rings("upper", "up", (0.98, 3.06), [(0.62, white), (0.60, blue), (0.37, white), (0.125, red)]),
        rings("lower", "down", (1.48, 3.06), [(0.60, blue), (0.37, white), (0.125, red)]),
        *extra,
        rings("body", "side", (2.74, 0.02), [(0.325, white), (0.30, blue), (0.185, white), (0.09, red)]),
        part(blue, "fin", x=(4.87, 5.06)),
        part(white, "fin", x=(5.06, 5.24)),
        part(red, "fin", x=(5.24, 6)),
        seams(LINES),
        soot("4a3d2e", (0.5, -0.30), 2.4, 0.16, 0.30),
        worn(0.05, 0.9),
    ]


LIVERIES = {
    "": (corps(), {"disc": "5f5139", "engine": "6b6c6a", "copper": "8a6a50", "gun": "35383a", "coat": "5e4a38"}),
    # (The striped machines of the naval flyers.)
    "naval": (corps(metal="34373a", nose="34373a", extra=[stripes(["d0cabb", None] * 9, "body", 1.74, 0.175), stripes(["d0cabb", "34373a"] * 3, "cowl", 0.0, 0.09)], cloth="5a4d37"),
              {"disc": "d0cabb", "engine": "6b6c6a", "copper": "8a6a50", "gun": "35383a", "coat": "5e4a38"}),
    # (As a copy in a museum has it: clear cloth, blue nose.)
    "clear": (corps(cloth="c3b797", below="cbc0a2", metal="4b5f78", nose="7a4f3c", extra=[part("7a4f3c", "body", x=(1.7, 2.32)), part("d0cabb", "body", x=(3.35, 3.72)), part("4b5f78", "fin", x=(0, 4.87))]),
              {"disc": "4b5f78", "engine": "6b6c6a", "copper": "8a6a50", "gun": "35383a", "coat": "5e4a38"}),
}
