"""Hawker Hurricane Mk I, 1940: 12.19 m across, 9.58 m long. Measured off the three views of the US recognition manual
FM 30-30 (1943) and photographs of R4118 from its side."""
from paint import *
from parts import *
from sheet import Node

AT = (3.0, 0, -0.1)  # What it turns about, and where the file has its middle.

BODY = [
    # x, top, bottom, half, waist, above, below
    (0.62, 0.27, -0.27, 0.27, 0.0, 2, 2),
    (0.83, 0.315, -0.39, 0.33, -0.02, 2.1, 2.1),
    (1.1, 0.365, -0.51, 0.37, -0.03, 2.2, 2.2),
    (1.64, 0.445, -0.66, 0.42, -0.05, 2.2, 2.3),
    (2.19, 0.505, -0.73, 0.45, -0.06, 2.2, 2.3),
    (2.85, 0.565, -0.75, 0.47, -0.06, 2.1, 2.3),
    (4.08, 0.62, -0.72, 0.49, -0.06, 2.1, 2.2),
    (4.16, 0.835, -0.72, 0.49, -0.06, 1.7, 2.2),
    (4.65, 0.785, -0.675, 0.485, -0.05, 1.7, 2.2),
    (5.48, 0.695, -0.61, 0.44, -0.03, 1.8, 2.1),
    (6.29, 0.565, -0.55, 0.37, 0.0, 1.9, 2),
    (7.12, 0.455, -0.52, 0.29, 0.0, 2, 2),
    (7.9, 0.395, -0.49, 0.20, 0.02, 2, 2),
    (8.6, 0.35, -0.46, 0.09, 0.02, 2, 2),
    (8.8, 0.33, -0.44, 0.035, 0.0, 2, 2),
]
HOLE = (2.98, 4.08, 52)
WING = [
    # out, height, front, back, thick
    (0.36, -0.55, 1.96, 5.15, 0.40),
    (0.50, -0.555, 1.99, 4.72, 0.42),
    (0.72, -0.56, 2.01, 4.42, 0.42),
    (1.42, -0.56, 2.03, 4.30, 0.40),
    (2.6, -0.50, 2.14, 4.11, 0.32),
    (4.2, -0.415, 2.30, 3.87, 0.23),
    (5.2, -0.36, 2.41, 3.69, 0.155),
]


def shape():
    hull, screw, glass, man = Node("body"), Node("prop", (0.36, 0, 0)), Node("canopy"), Node("pilot")
    body = Body(BODY, [0.62, 0.72, 0.83, 1.1, 1.64, 2.19, 2.6, 2.85, 2.98, 3.3, 3.7, 4.08, 4.16, 4.4, 4.65, 5.48, 6.29, 7.12, 7.9, 8.6, 8.8],
                [-90, -62, -38, -16, 6, 30, 52, 68, 90])
    hull.sheets.append(body.sheet(hole=HOLE))
    tub(hull, body.rim(HOLE), 0.62)
    turned(hull, "dark", (0.625, 0, 0), (1, 0, 0), [(0, 0), (0.0, 0.27)], 16, (False, False))
    wing(hull, "wing", rounded(WING, 6.095, 3.03, 4), points=7)
    tail = [(0.05, 0.34, 7.72, 8.86, 0.13), (0.5, 0.34, 7.78, 8.88, 0.12), (1.15, 0.34, 7.92, 8.86, 0.08)]
    wing(hull, "tail", rounded(tail, 1.70, 8.42, 3), points=5, size=0.85)
    fin = [(-0.44, 0, 8.62, 9.05, 0.05), (-0.34, 0, 8.45, 9.36, 0.07), (-0.05, 0, 8.3, 9.55, 0.08), (0.42, 0, 7.76, 9.57, 0.10),
           (0.8, 0, 8.02, 9.50, 0.09), (1.1, 0, 8.28, 9.38, 0.08)]
    wing(hull, "fin", rounded(fin, 1.47, 8.98, 3), (1,), points=5, up=(0, 1, 0), size=0.9)
    # The radiator under its belly, the scoop before it.
    cooler = Body([(3.2, -0.66, -0.98, 0.33, -0.82, 3.2, 3.2), (3.45, -0.62, -1.03, 0.36, -0.82, 3, 3), (4.1, -0.60, -0.99, 0.34, -0.8, 3, 3), (4.62, -0.60, -0.76, 0.26, -0.68, 3, 3)],
                  [3.2, 3.45, 4.1, 4.62], [-90, -45, 0, 45, 90])
    hull.sheets.append(cooler.sheet("cooler", 0.7))
    ring = np.array(cooler.ring(3.24, out=-0.02))
    hull.solids.append((ring, [tuple(range(len(ring)))], "dark"))
    turned(hull, "metal", (1.98, 0, -0.80), (1, 0, 0), [(0, 0.075), (0.02, 0.095), (0.34, 0.07), (0.5, 0.02)], 8)
    for side in (-1, 1):
        # Three pairs of exhausts, flattened at their ends.
        for k in range(3):
            x = 0.98 + 0.30 * k
            y = side * (0.355 + 0.028 * k)
            turned(hull, "exhaust", (x, y, 0.175 - 0.022 * k), (1, side * 0.16, -0.05), [(0, 0.035), (0.05, 0.07), (0.20, 0.068), (0.31, 0.05), (0.29, 0.03)], 7)
        # The guns, four in a row in each wing, sewn over.
        rod(hull, "dark", (2.13, side * 2.22, -0.49), (2.02, side * 2.22, -0.49), 0.022, 5, True)
    strut(hull, "mast", (5.2, 0, 0.70), (5.24, 0, 1.28), 0.07, 0.025)
    strut(hull, "metal", (8.02, 0, -0.44), (8.16, 0, -0.72), 0.06, 0.045)
    wheel(hull, (8.20, 0, -0.78), 0.155, 0.10, sides=10)
    # Its cockpit: the board, the sight, the seat.
    box(hull, "dark", (3.05, 0, 0.36), (0.04, 0.58, 0.28), 12)
    turned(hull, "metal", (3.10, 0, 0.55), (0, 0, 1), [(0, 0.035), (0.10, 0.03), (0.12, 0.05), (0.14, 0.05)], 8)
    box(hull, "seat", (3.98, 0, 0.27), (0.05, 0.44, 0.62), 10)
    box(hull, "leather", (4.02, 0, 0.66), (0.07, 0.22, 0.17), 8)
    pilot(man, (3.76, 0, 0.36))
    canopy(glass, hull, body, [(2.85, 0.56), (3.18, 0.845), (3.52, 0.875), (3.86, 0.872), (4.17, 0.845)], 50, 2.5, 8, (1, 2, 3), (0, 2, 6, 8), 0.034)
    # The propeller, 3.43 m across.
    turned(screw, "spinner", (0, 0, 0), (1, 0, 0), [(0, 0), (0.03, 0.055), (0.12, 0.13), (0.27, 0.205), (0.44, 0.252), (0.60, 0.27), (0.605, 0.0)], 16)
    for k in range(3):
        blade(screw, "blade", (0.36, 0, 0), 120 * k + 20,
              [(0.12, 0.10, 0.07, 62), (0.42, 0.17, 0.055, 52), (0.85, 0.235, 0.036, 38), (1.25, 0.215, 0.022, 28), (1.52, 0.16, 0.013, 24), (1.66, 0.10, 0.009, 23), (1.715, 0.03, 0.006, 22)], (1.52, "tips"))
    return [hull, screw, glass, man]


LINES = {
    "body": {"x": (0.98, 1.92, 2.55, 4.5), "side": ((0.8, 0.30, 2.55, 0.22), (0.98, -0.20, 2.0, -0.30))},
    "wing": {"out": (1.42,), "flat": ((3.62, 1.5, 3.36, 3.35), (3.36, 3.35, 3.22, 5.45), (3.36, 3.35, 3.97, 3.35), (3.22, 5.45, 3.60, 5.5)),
             "up": ((2.55, 2.1, 2.52, 2.75), (3.05, 2.1, 3.02, 2.75), (2.55, 2.1, 3.05, 2.1), (2.52, 2.75, 3.02, 2.75))},
    "tail": {"flat": ((8.42, 0.1, 8.42, 1.45),)},
    "fin": {"side": ((8.80, -0.44, 8.80, 1.42),)},
}
COMMON = {"blade": "2e3030", "tips": "b99b52", "spinner": "2b2c2d", "mast": "4e5146", "frame": "565b4c"}


def raf(shades, below, code="", letters="a9ada6", look=dict(size=2.7, seed=4, slant=38, wave=0.42)):
    """How the fighters of 1940 were painted: two colours on top in waving bands, a third below, rings, a striped fin."""
    red, white, blue, yellow = "8f4640", "cfcaba", "3e4c61", "bf9d50"
    return [
        plain(shades[0]),
        bands(shades[1], **look),
        under(below, [(0, -0.05), (0.7, -0.18), (1.3, -0.42), (2.0, -0.6), (4.6, -0.56), (7.9, -0.42), (9, -0.40)]),
        part(shades[1], "fin", x=(8.8, 10)),
        part(red, "fin", x=(7.0, 8.32), z=(0.40, 1.3)),
        part(white, "fin", x=(8.32, 8.56), z=(0.40, 1.3)),
        part(blue, "fin", x=(8.56, 8.80), z=(0.40, 1.3)),
        rings("body", "side", (5.55, 0.03), [(0.45, yellow), (0.335, blue), (0.215, white), (0.10, red)]),
        rings("wing", "up", (3.02, 4.55), [(0.62, blue), (0.25, red)]),
        rings("wing", "down", (3.02, 4.55), [(0.55, blue), (0.36, white), (0.18, red)]),
        text(code[:2], "body", (4.78, 0.05), 0.62, letters, 0.15, only="port"),
        text(code[2:], "body", (6.25, 0.03), 0.56, letters, 0.15, only="port"),
        text(code[:2], "body", (6.42, 0.03), 0.52, letters, 0.15, only="starboard"),
        text(code[2:], "body", (4.78, 0.05), 0.62, letters, 0.15, only="starboard"),
        part("7c4a42", "wing", x=(0, 2.23), y=(2.05, 2.75), much=0.85),
        ribbed(("tail",), 0.24, 0.05),
        lambda it, old: laid(old, np.full(len(old), it.zone == "body") & (it.x > 4.65) & (np.abs(((it.z + 1) / 0.115) % 1 - 0.5) < 0.09), old * 1.08),
        seams(LINES),
        soot("38332d", (1.9, 0.08), 2.6, 0.16, 0.5, -0.04),
        worn(0.05),
    ]


LIVERIES = {
    "": (raf(("4f5644", "77634c"), "9aa389", code="YKN"), COMMON),
    "desert": (raf(("a08a64", "77634c"), "7f97a6", code="AKX", letters="cfcaba", look=dict(size=2.7, seed=11, slant=38, wave=0.42)), {**COMMON, "spinner": "8f4640", "frame": "8a7857"}),
    "night": ([*raf(("34363a", "34363a"), "34363a", code="SAK", letters="7c4743")], {**COMMON, "frame": "303236", "mast": "303236"}),
}
