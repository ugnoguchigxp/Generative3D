"""Mitsubishi A6M2 Zero, model 21, 1941: 12.0 m across, 9.06 m long. Measured off the three views of the US recognition
manual FM 30-30 (1943); its canopy off a line drawing of the model 32, its paint off photographs. Its numbers are of no unit."""
from paint import *
from parts import *
from sheet import Node

AT = (2.7, 0, 0)  # What it turns about, and where the file has its middle.

BODY = [
    # x, top, bottom, half, waist, above, below
    (0.40, 0.44, -0.44, 0.44, 0.0, 2, 2),
    (0.43, 0.50, -0.50, 0.50, 0.0, 2, 2),
    (0.50, 0.55, -0.55, 0.55, 0.0, 2, 2),
    (0.64, 0.585, -0.585, 0.585, 0.0, 2, 2),
    (0.90, 0.605, -0.60, 0.60, 0.0, 2, 2),
    (1.34, 0.63, -0.60, 0.60, 0.0, 2, 2),
    (1.36, 0.615, -0.57, 0.57, 0.0, 2, 2),
    (1.70, 0.65, -0.565, 0.575, 0.0, 2, 2.1),
    (2.10, 0.69, -0.565, 0.58, 0.0, 2, 2.2),
    (2.50, 0.72, -0.565, 0.58, 0.0, 2, 2.2),
    (3.60, 0.71, -0.56, 0.565, 0.0, 2, 2.2),
    (4.40, 0.665, -0.525, 0.525, 0.01, 2, 2.1),
    (5.06, 0.62, -0.49, 0.455, 0.02, 2, 2),
    (5.70, 0.585, -0.44, 0.385, 0.04, 2, 2),
    (6.50, 0.53, -0.36, 0.295, 0.08, 2, 2),
    (7.20, 0.475, -0.265, 0.24, 0.12, 2, 2),
    (7.90, 0.425, -0.175, 0.185, 0.14, 2, 2),
    (8.50, 0.40, -0.09, 0.095, 0.14, 2, 2),
    (8.80, 0.34, -0.03, 0.045, 0.12, 2, 2),
    (9.06, 0.065, 0.045, 0.008, 0.055, 2, 2),
]
HOLE = (2.50, 4.46, 52)
WING = [
    # out, height, front, back, thick
    (0.34, -0.375, 1.58, 5.02, 0.34),
    (0.50, -0.370, 1.62, 4.56, 0.36),
    (0.72, -0.350, 1.68, 4.20, 0.36),
    (1.40, -0.275, 1.76, 4.07, 0.32),
    (2.55, -0.150, 1.88, 3.83, 0.245),
    (4.18, 0.028, 2.03, 3.53, 0.165),
    (5.20, 0.140, 2.10, 3.30, 0.115),
]


def shape():
    hull, screw, glass, man = Node("body"), Node("prop", (0.28, 0, 0)), Node("canopy"), Node("pilot")
    body = Body(BODY, [0.40, 0.43, 0.50, 0.64, 0.90, 1.34, 1.36, 1.9, 2.36, 2.50, 2.83, 3.21, 3.61, 4.0, 4.46, 5.06, 5.70, 6.50, 7.20, 7.90, 8.50, 8.80, 9.06],
                [-90, -62, -38, -16, 6, 30, 52, 70, 90])
    hull.sheets.append(body.sheet(hole=HOLE))
    tub(hull, body.rim(HOLE), 0.62)
    # (Else one looks over the ends of the tub into the hull.)
    for x in (HOLE[0] + 0.01, HOLE[1] - 0.01):
        arch = np.array(body.ring(x, [52, 70, 90, 110, 128], -0.004))
        hull.solids.append((arch, [tuple(range(len(arch)))], "frame"))
    # Into its cowling: the lip goes round to the inside, and the engine stands in the dark.
    loops = [np.array(body.ring(0.40)) * (1, k, k) + (far, 0, 0) for far, k in ((0, 1), (0.05, 0.93), (0.34, 1.0))]
    n = len(loops[0])
    points = np.concatenate([*loops, [(0.74, 0, 0)]])
    hull.solids.append((points, [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in (0, 1) for k in range(n)]
                        + [(2 * n + k, 2 * n + (k + 1) % n, 3 * n) for k in range(n)], "dark"))
    turned(hull, "metal", (0.43, 0, 0), (1, 0, 0), [(0, 0.10), (0.03, 0.155), (0.24, 0.175)], 10, (False, False))
    for k in range(7):
        a = tau * (k + 0.5) / 7
        rod(hull, "cylinder", (0.63, 0.15 * sin(a), 0.15 * cos(a)), (0.63, 0.40 * sin(a), 0.40 * cos(a)), 0.082, 6, True)
    wing(hull, "wing", rounded(WING, 6.0, 2.62, 5), points=7)
    tail = [(0.05, 0.21, 6.66, 8.14, 0.12), (0.52, 0.21, 6.84, 8.10, 0.11), (1.51, 0.21, 7.20, 8.00, 0.075)]
    wing(hull, "tail", rounded([*tail, (1.86, 0.21, 7.34, 7.95, 0.06)], 2.21, 7.68, 3), points=5, size=0.85)
    fin = [(0.10, 0, 7.10, 8.72, 0.10), (0.40, 0, 7.02, 8.82, 0.11), (0.58, 0, 7.16, 8.79, 0.11), (1.20, 0, 7.58, 8.67, 0.09), (1.45, 0, 7.78, 8.60, 0.075), (1.61, 0, 7.92, 8.54, 0.06), (1.71, 0, 8.05, 8.45, 0.045)]
    wing(hull, "fin", rounded(fin, 1.765, 8.25, 2), (1,), points=5, up=(0, 1, 0), size=0.9)
    # What the engine breathes through, and the oil: under the cowling's end.
    scoop = Body([(1.04, -0.50, -0.70, 0.15, -0.60, 3, 2.6), (1.26, -0.50, -0.745, 0.175, -0.60, 3, 2.6), (1.55, -0.50, -0.70, 0.16, -0.58, 3, 2.4), (1.90, -0.50, -0.555, 0.08, -0.53, 3, 2.2)],
                 [1.04, 1.26, 1.55, 1.90], [-90, -45, 0, 45, 90])
    hull.sheets.append(scoop.sheet("cooler", 0.7))
    ring = np.array(scoop.ring(1.06, out=-0.02))
    hull.solids.append((ring, [tuple(range(len(ring)))], "dark"))
    for side in (-1, 1):
        # The troughs of the two guns over the engine, an exhaust, a cannon in each wing.
        rod(hull, "dark", (0.47, side * 0.20, 0.503), (0.86, side * 0.20, 0.556), 0.026, 5, True)
        turned(hull, "exhaust", (1.30, side * 0.47, -0.355), (1, side * 0.16, -0.10), [(0, 0.05), (0.26, 0.062), (0.24, 0.035)], 7)
        rod(hull, "dark", (1.92, side * 1.93, -0.217), (1.76, side * 1.93, -0.217), 0.022, 5, True)
    rod(hull, "metal", (2.14, -4.88, 0.105), (1.84, -4.88, 0.095), 0.014, 4, True)
    strut(hull, "mast", (4.53, 0, 0.62), (4.57, 0, 1.41), 0.075, 0.028)
    # Its cockpit: the board, the sight, the seat, what the hood slides over.
    box(hull, "dark", (2.80, 0, 0.50), (0.04, 0.60, 0.26), 8)
    box(hull, "metal", (2.84, 0, 0.72), (0.09, 0.08, 0.13))
    box(hull, "seat", (3.80, 0, 0.30), (0.05, 0.42, 0.56), 10)
    strut(hull, "frame", (3.92, 0.10, 0.45), (3.98, 0.05, 0.86), 0.04, 0.04, 4)
    strut(hull, "frame", (3.92, -0.10, 0.45), (3.98, -0.05, 0.86), 0.04, 0.04, 4)
    box(hull, "leather", (3.94, 0, 0.77), (0.06, 0.19, 0.15), 8)
    pilot(man, (3.58, 0, 0.44), mask=False)
    canopy(glass, hull, body, [(2.36, 0.71), (2.83, 1.015), (3.21, 1.045), (3.61, 1.005), (3.96, 0.93), (4.32, 0.835), (4.70, 0.65)], 52, 2.5, 8,
           (1, 2, 3, 4, 5), (0, 2, 4, 6, 8), 0.042)
    # The propeller, 2.90 m across.
    turned(screw, "spinner", (0, 0, 0), (1, 0, 0), [(0, 0), (0.025, 0.055), (0.09, 0.112), (0.20, 0.163), (0.32, 0.193), (0.42, 0.20), (0.425, 0.0)], 14)
    for k in range(3):
        blade(screw, "blade", (0.28, 0, 0), 120 * k + 20,
              [(0.10, 0.09, 0.07, 62), (0.36, 0.15, 0.052, 50), (0.72, 0.215, 0.034, 37), (1.05, 0.20, 0.022, 28), (1.27, 0.155, 0.013, 24), (1.40, 0.10, 0.009, 23), (1.45, 0.03, 0.006, 22)], (1.27, "tips"))
    return [hull, screw, glass, man]


LINES = {
    "body": {"x": (0.88, 1.13, 1.37, 2.08, 5.55, 6.72), "side": ((1.37, 0.30, 2.08, 0.30), (8.79, 0.41, 8.02, 0.41))},
    "wing": {"out": (5.32,), "flat": ((3.62, 0.72, 3.19, 5.32), (3.44, 2.55, 3.84, 2.55), (2.36, 0.72, 2.50, 5.32))},
    "tail": {"flat": ((7.80, 0.25, 7.72, 2.05),)},
    "fin": {"side": ((8.32, 0.41, 8.24, 1.60),)},
}
SUN, COWL = "934640", "2b2e34"
COMMON = {"cylinder": "5f6264", "spinner": "a3a6a3", "blade": "999d9b", "tips": SUN, "mast": "6a6d5f", "frame": "8f907c", "cockpit": "66705c", "suit": "665243", "leather": "523e31"}


def navy(skin, edge=None, number="", ink=SUN):
    """What every one of them has, over its own `skin`: the black cowling, the red discs, with an `edge` in later years."""
    rim = lambda wide: [(wide, edge)] if edge else []
    return [
        *skin,
        part(COWL, "body", x=(0, 1.35)),
        rings("body", "side", (4.99, 0.06), [*rim(0.475), (0.41, SUN)]),
        rings("wing", "up", (2.72, 4.50), [*rim(0.60), (0.53, SUN)]),
        rings("wing", "down", (2.72, 4.50), [(0.53, SUN)]),
        text(number, "fin", (8.02, 0.98), 0.27, ink, 0.17),
        # The doors of its wheels.
        part("4c5049", "wing", x=(2.02, 2.42), y=(0.72, 2.05), face="down", much=0.16),
        ribbed(("tail",), 0.26, 0.03),
        seams(LINES),
        soot("38332d", (1.52, -0.36), 2.3, 0.15, 0.42, 0.02),
        worn(0.05),
    ]


BELLY = [(1.3, -0.30), (3.0, -0.30), (5.0, -0.27), (6.6, -0.12), (7.6, 0.02), (9.06, 0.05)]
AMBER, GREEN, MOSS, GREY = "a4a48f", "46513f", "525c48", "9a9f97"
LIVERIES = {
    "": (navy([plain(AMBER)], number="107"), COMMON),
    "green": (navy([plain(GREEN), under(GREY, BELLY, wave=0.02), part("b08e4e", "wing", x=(0, 1.99), y=(0.95, 2.95))], "cfcdc0", "138", "b9a061"),
              {**COMMON, "spinner": "5f4338", "blade": "5f4338", "tips": "b9a061", "mast": GREEN, "frame": GREEN}),
    "patchy": (navy([plain(AMBER), mottle(MOSS, 0.85, 8, -0.30, ("body", "wing", "tail"), much=0.85), part(MOSS, "fin", much=0.85), under(AMBER, BELLY, wave=0.10)], number="105", ink="cfcdc0"),
               {**COMMON, "frame": MOSS, "mast": MOSS}),
}
