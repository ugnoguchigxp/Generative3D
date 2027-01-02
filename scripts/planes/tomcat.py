"""Grumman F-14 Tomcat: 19.5 m across with its wings spread and 11.6 m with them swept, 19.1 m long. Measured off a drawing in
five views and photographs on Wikimedia Commons. `wing-right` and `wing-left` turn about their pivots: 0 is spread (20 degrees
of sweep), 48 degrees more is swept."""
from paint import *
from parts import *
from sheet import Node, Sheet

AT = (10.6, 0, 0.45)
PIVOT = (11.3, 2.72, 0.71)
CLEAR = 0.28
GLASS = (0.50, 0.58, 0.60)

BODY = [
    (0.33, 0.01, -0.01, 0.008, 0, 2, 2),
    (0.42, 0.08, -0.05, 0.075, 0.01, 2, 2),
    (0.62, 0.19, -0.10, 0.17, 0.03, 2, 2),
    (0.95, 0.345, -0.175, 0.30, 0.05, 2, 2),
    (1.54, 0.58, -0.29, 0.475, 0.08, 2, 2),
    (2.36, 0.81, -0.37, 0.63, 0.10, 2, 2),
    (3.2, 0.985, -0.385, 0.73, 0.10, 1.85, 2.3),
    (4.1, 1.13, -0.37, 0.79, 0.10, 1.7, 2.7),
    (5.4, 1.23, -0.32, 0.81, 0.10, 1.6, 3),
    (7.62, 1.30, -0.23, 0.81, 0.12, 1.5, 3),
    (7.72, 1.625, -0.23, 0.81, 0.12, 1.22, 3),
    (8.4, 1.50, -0.20, 0.78, 0.15, 1.18, 3),
    (9.6, 1.30, -0.14, 0.72, 0.25, 1.12, 3),
    (11.1, 1.09, -0.08, 0.66, 0.35, 1.2, 3),
    (12.6, 1.00, -0.02, 0.66, 0.42, 1.7, 3.5),
    (14.2, 0.93, 0.05, 0.74, 0.50, 2.6, 4),
    (16.0, 0.85, 0.15, 0.80, 0.52, 3.2, 4.5),
    (17.6, 0.74, 0.32, 0.79, 0.53, 3.4, 4),
    (18.45, 0.62, 0.46, 0.74, 0.54, 3.4, 3.4),
    (18.5, 0.545, 0.535, 0.70, 0.54, 3, 3),
]
HOLE = (4.02, 7.62, 56)
GLOVE = [
    # out, height, front, back, thick
    (0.45, 0.70, 6.60, 15.3, 0.42),
    (1.05, 0.71, 6.62, 15.2, 0.42),
    (1.72, 0.71, 6.80, 15.0, 0.42),
    (2.35, 0.71, 8.42, 14.5, 0.40),
    (2.95, 0.71, 9.95, 13.4, 0.37),
    (3.30, 0.71, 10.78, 12.7, 0.33),
    (3.48, 0.71, 11.15, 12.2, 0.20),
    (3.55, 0.71, 11.4, 11.9, 0.0),
]
PANEL = [
    (2.05, 0.71, 11.5, 13.45, 0.26),
    (2.7, 0.71, 11.05, 13.80, 0.27),
    (3.65, 0.69, 10.87, 13.90, 0.26),
    (5.3, 0.635, 11.45, 13.98, 0.22),
    (7.2, 0.565, 12.13, 14.09, 0.165),
    (8.7, 0.51, 12.68, 14.17, 0.115),
    (9.2, 0.49, 12.92, 14.20, 0.09),
    (9.5, 0.48, 13.25, 14.22, 0.06),
    (9.70, 0.475, 13.75, 14.24, 0.03),
    (9.76, 0.473, 14.05, 14.24, 0.0),
]
STAB = [(2.05, 0.10, 14.72, 18.60, 0.16), (2.33, 0.08, 14.97, 18.70, 0.16), (3.4, 0.0, 16.42, 18.95, 0.11), (4.4, -0.09, 17.77, 19.15, 0.065), (4.78, -0.12, 18.28, 19.20, 0.045), (4.95, -0.135, 18.60, 19.10, 0.02), (5.0, -0.14, 18.80, 18.98, 0.0)]
FIN = [(0.74, 1.43, 14.3, 18.45, 0.22), (0.92, 1.445, 14.95, 18.42, 0.20), (1.12, 1.463, 15.68, 18.46, 0.13), (2.2, 1.558, 16.95, 18.86, 0.09), (3.2, 1.645, 18.02, 19.20, 0.06), (3.39, 1.662, 18.24, 19.26, 0.07), (3.43, 1.665, 18.4, 19.2, 0.0)]


def duct(side, out=0.0, more=()):
    """An engine's housing: from its raked, square mouth to its round end. Rows: x of its upper and of its lower edge, its
    inner and its outer side, its top and bottom, how square."""
    rows = [
        (6.45, 9.0, 0.95, 1.74, 0.80, -0.38, 7),
        (7.9, 9.5, 0.93, 1.76, 0.82, -0.46, 6),
        (9.6, 10.4, 0.90, 1.80, 0.83, -0.54, 5),
        (11.2, 11.4, 0.85, 1.92, 0.84, -0.62, 4),
        (12.8, 12.8, 0.79, 2.13, 0.86, -0.69, 3.2),
        (14.5, 14.5, 0.76, 2.29, 0.88, -0.71, 2.8),
        (15.8, 15.8, 0.78, 2.24, 0.87, -0.66, 2.4),
        (17.0, 17.0, 0.81, 2.07, 0.82, -0.43, 2),
    ]
    rings = []
    for x0, x1, a, b, top, low, e in more or rows:
        ring = []
        for k in range(16):
            # (A corner of the square has two of its points beside it, not one on it.)
            t = tau * (k + 0.5) / 16
            c, s = cos(t), sin(t)
            y = (a + b) / 2 + ((b - a) / 2 - out) * np.sign(c) * abs(c) ** (2 / e)
            z = (top + low) / 2 + ((top - low) / 2 - out) * np.sign(s) * abs(s) ** (2 / e)
            share = (top - z) / (top - low)
            ring.append((x0 + (x1 - x0) * share, side * y, z))
        rings.append(ring)
    return rings


def solid_of(rings, colour, end=False):
    n = len(rings[0])
    points = np.array([p for ring in rings for p in ring])
    faces = [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(len(rings) - 1) for k in range(n)]
    if end:
        faces.append(tuple(range((len(rings) - 1) * n, len(rings) * n)))
    return points, faces, colour


def shape():
    hull, glass, man, panels = Node("body"), Node("canopy"), Node("pilot"), []
    body = Body(BODY, [row[0] for row in BODY[:7]] + [4.02, 4.6, 5.4, 6.5, 7.62, 7.72, 8.4, 9.6, 11.1, 12.6, 14.2, 16.0, 17.6, 18.45, 18.5],
                [-90, -56, -34, -14, 8, 32, 56, 72, 90])
    hull.sheets.append(body.sheet(hole=HOLE, under=0.5))
    tub(hull, body.rim(HOLE), 0.7)
    rod(hull, "metal", (0.0, 0, 0), (0.42, 0, 0.005), 0.018, 5)
    wing(hull, "glove", GLOVE, points=6, flat=True, under=0.35)
    wing(hull, "tail", STAB, points=5)
    wing(hull, "fin", FIN, points=5, up=(0, 1, 0))
    wing(hull, "keel", [(-0.55, 1.70, 13.9, 17.1, 0.10), (-1.02, 1.79, 14.35, 16.7, 0.05), (-1.06, 1.80, 14.45, 16.6, 0.0)], points=4, up=(0, 1, 0), size=0.6)
    for side in (-1, 1):
        rows = duct(side)
        n = len(rows[0])
        hull.sheets.append(Sheet("nacelle", rows, weights=[0.75] * n))
        lips = duct(side, 0.035, more=[(6.47, 9.01, 0.95, 1.74, 0.80, -0.38, 7), (8.6, 10.3, 0.95, 1.74, 0.80, -0.42, 5)])
        hull.solids.append(solid_of(lips, "duct"))
        end = duct(side, 0.03, more=[(8.6, 10.3, 0.95, 1.74, 0.80, -0.42, 5)])
        hull.solids.append((np.array(end[0]), [tuple(range(n))], "dark"))
        y = side * 1.44
        turned(hull, "burnt", (16.95, y, 0.195), (1, 0, 0), [(0, 0.60), (0.30, 0.615), (0.95, 0.565), (1.55, 0.465), (1.50, 0.43), (0.7, 0.45)], 16, (False, False))
        turned(hull, "dark", (17.65, y, 0.195), (1, 0, 0), [(0, 0), (0, 0.45)], 16, (False, False))
        panel = Node("wing-right" if side > 0 else "wing-left", (PIVOT[0], side * PIVOT[1], PIVOT[2]))
        wing(panel, "panel", PANEL, (side,), points=6)
        panels.append(panel)
    # The camera under its nose, the fin on its back, the hook.
    turned(hull, "metal", (2.15, 0, -0.52), (1, 0, 0), [(0, 0.03), (0.02, 0.10), (0.5, 0.115), (0.95, 0.05)], 9)
    strut(hull, "metal", (2.55, 0, -0.33), (2.55, 0, -0.52), 0.5, 0.07)
    strut(hull, "metal", (8.72, 0, 1.42), (8.80, 0, 1.68), 0.16, 0.03)
    rod(hull, "metal", (15.9, 0, 0.12), (18.9, 0, 0.44), 0.05, 6, True)
    for x, high, back in ((4.28, 0.88, 5.32), (6.05, 1.0, 7.0)):
        box(hull, "dark", (x, 0, high), (0.06, 0.74, 0.36), 15)
        box(hull, "seat", (back + 0.02, 0, high + 0.12), (0.12, 0.44, 0.86), 14)
        box(hull, "seat", (back + 0.10, 0, high + 0.56), (0.16, 0.30, 0.20), 14)
        pilot(man, (back - 0.22, 0, high + 0.10), helmet="helmet", visor=True, size=1.0)
    canopy(glass, hull, body, [(3.38, 1.01), (3.78, 1.30), (4.18, 1.535), (4.9, 1.765), (5.72, 1.83), (6.6, 1.785), (7.3, 1.70), (7.74, 1.625)], 54, 2.05, 10, (2, 4), (0, 10, (3, 0, 3), (7, 0, 3)), 0.06)
    return [hull, glass, man, *panels]


ON = {"wing-right": "body", "wing-left": "body"}
LINES = {
    "body": {"x": (1.54, 2.36, 4.95, 8.0, 10.3, 13.2, 15.2, 16.6), "side": ((2.4, 0.42, 4.95, 0.42), (3.1, 0.15, 3.1, 0.42), (4.95, 0.33, 8.0, 0.33))},
    "nacelle": {"x": (10.1, 11.4, 13.3, 14.6, 15.9), "side": ((10.1, 0.1, 16.9, 0.1),)},
    "glove": {"flat": ((8.4, 1.72, 8.4, 2.35), (10.4, 0.9, 10.4, 3.1), (11.3, 0.9, 11.3, 3.4), (12.55, 0.9, 12.55, 2.9), (13.9, 0.9, 13.9, 2.5), (6.9, 1.72, 13.9, 1.72))},
    "panel": {"flat": ((11.15, 3.6, 13.0, 9.15), (13.45, 3.9, 13.85, 9.2), (12.95, 3.9, 13.45, 8.6)), "out": (9.2,)},
    "tail": {"flat": ((18.0, 2.4, 18.72, 4.75), (17.1, 3.9, 19.1, 3.6))},
    "fin": {"side": ((17.6, 1.1, 18.75, 3.2), (16.0, 3.18, 19.3, 3.2), (15.2, 1.1, 18.6, 1.1))},
}


def navy(top="8b908b", below="b9b8ae", nose="33363a", tail=None, number="201", ink="2e3134", field="3d495b", stars="cfccc2", quiet=False, extra=(), line=0.02):
    marks = dict(field=None if quiet else field, colour="5d6468" if quiet else stars)
    return [
        plain(top),
        *([] if below is None else [
            under(below, line, look=-0.05, hull=("body",)),
            lambda it, old: laid(old, np.full(len(old), it.zone == "nacelle") & (it.z < 0.30), below),
            part(below, ("tail", "panel", "glove"), face="down")]),
        *([part(nose, "body", x=(0, 1.54))] if nose else []),
        # (Against glare, before the windscreen.)
        part("3c4043" if not quiet else "5a6166", "body", x=(1.54, 3.75), z=(0.62, 2), much=0.95),
        *extra,
        *([part(tail, "fin")] if tail else []),
        star("body", "side", (5.55, 0.42), 0.27, **marks),
        star("panel", "up", (13.0, 6.9), 0.42, marks["colour"], marks["field"], only="port", turn=-3),
        star("panel", "down", (13.0, 6.9), 0.42, marks["colour"], marks["field"], only="starboard", turn=3),
        text(number, "body", (2.82, 0.30), 0.34, ink if not quiet else "535a5e", 0.17),
        text("NAVY", "nacelle", (14.2, -0.12), 0.32, ink if not quiet else "535a5e", 0.15),
        slots("2e3133", "body", ((2.72, -0.02, 3.30, 0.0),), 0.09, "port"),
        seams(LINES, 0.84, 0.018),
        lambda it, old: laid(old, np.full(len(old), it.zone in ("body",)) & (it.x > 16.6), "77797a", 0.35),
        worn(0.08, 2.2, 9, (0.35, 1, 1)),
    ]


SUIT = {"helmet": "c4c2b8", "suit": "5d6350", "frame": "8d918d", "burnt": "5a5856", "duct": "b4b4ac", "visor": "2f363c"}
LIVERIES = {
    "": (navy(), SUIT),
    # (Two greys, as they were from the eighties on.)
    "quiet": (navy("71797e", "8f979a", "646c71", quiet=True, number="103", line=-0.05), {**SUIT, "frame": "767d81"}),
    # (Black fins with a yellow band, in the way of the squadrons of the seventies; no badge of theirs.)
    "black-tails": (navy(tail="303236", number="200", extra=(), nose="33363a")[:-3] + [
        lambda it, old: laid(old, np.full(len(old), it.zone == "fin") & (np.abs(it.z - 3.22) < 0.13), "b99a4e"),
        part("b99a4e", "body", x=(3.98, 4.12), z=(-1, 1.02)), part("303236", "body", x=(4.12, 4.36), z=(-1, 1.02)), part("b99a4e", "body", x=(4.36, 4.50), z=(-1, 1.02)),
        seams(LINES, 0.84, 0.018), worn(0.08, 2.2, 9, (0.35, 1, 1))], SUIT),
}
