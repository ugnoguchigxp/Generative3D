"""Lockheed Martin F-35A Lightning II: 10.7 m across, 15.7 m long. Measured off the maker's drawing in three views, as it is on
Wikimedia Commons, and photographs of the US Air Force."""
from paint import *
from parts import *
from sheet import Node, Sheet

AT = (9.0, 0, 0.1)
GLASS = (0.17, 0.12, 0.06)
CLEAR = 0.6
ROUGH = 0.55

BODY = [
    (0.0, 0.005, -0.005, 0.005, 0, 2, 2),
    (0.12, 0.06, -0.05, 0.07, 0, 1.9, 1.9),
    (0.5, 0.21, -0.18, 0.25, 0, 1.8, 1.8),
    (1.06, 0.385, -0.36, 0.49, 0.0, 1.7, 1.8),
    (1.77, 0.575, -0.50, 0.70, 0.02, 1.65, 1.8),
    (2.4, 0.64, -0.58, 0.82, 0.04, 1.6, 1.9),
    (3.2, 0.68, -0.65, 0.93, 0.06, 1.5, 2.0),
    (4.0, 0.86, -0.70, 1.0, 0.08, 1.4, 2.1),
    (4.62, 1.06, -0.74, 1.05, 0.10, 1.3, 2.2),
    (4.75, 1.30, -0.75, 1.07, 0.10, 1.22, 2.2),
    (5.6, 1.24, -0.80, 1.18, 0.13, 1.2, 2.4),
    (7.0, 1.15, -0.87, 1.28, 0.18, 1.3, 2.8),
    (9.0, 1.05, -0.95, 1.30, 0.20, 1.45, 3),
    (10.9, 0.93, -1.0, 1.18, 0.20, 1.6, 2.8),
    (12.0, 0.82, -0.88, 1.0, 0.12, 1.8, 2.4),
    (12.9, 0.67, -0.70, 0.79, 0.02, 2, 2),
    (13.45, 0.56, -0.62, 0.64, -0.03, 2, 2),
]
HOLE = (2.30, 4.62, 52)
CHEEKS = [
    # Of its mouth and of each section on: inner top, the edge at its side, outer bottom, inner bottom. (x, out, z)
    ((4.95, 0.80, 0.52), (4.28, 1.52, 0.24), (4.92, 1.26, -0.48), (5.25, 0.55, -0.55)),
    ((5.7, 0.75, 0.72), (5.4, 1.63, 0.28), (5.7, 1.36, -0.62), (5.9, 0.50, -0.72)),
    ((6.9, 0.70, 0.86), (6.9, 1.67, 0.29), (6.9, 1.42, -0.74), (6.9, 0.45, -0.86)),
    ((8.6, 0.70, 0.84), (8.6, 1.67, 0.27), (8.6, 1.46, -0.80), (8.6, 0.45, -0.93)),
    ((10.6, 0.72, 0.74), (10.6, 1.66, 0.24), (10.6, 1.42, -0.80), (10.6, 0.45, -0.98)),
    ((12.2, 0.80, 0.60), (12.2, 1.60, 0.20), (12.2, 1.32, -0.56), (12.2, 0.66, -0.76)),
    ((13.4, 0.92, 0.42), (13.4, 1.52, 0.16), (13.4, 1.36, -0.24), (13.4, 0.86, -0.36)),
    ((15.0, 1.00, 0.24), (15.0, 1.46, 0.13), (15.0, 1.42, 0.02), (15.0, 1.00, -0.04)),
    ((15.62, 1.05, 0.13), (15.5, 1.42, 0.11), (15.5, 1.40, 0.08), (15.62, 1.05, 0.08)),
]
WING = [(1.30, 0.20, 6.25, 12.55, 0.40), (1.66, 0.205, 6.55, 12.50, 0.40), (2.33, 0.21, 8.05, 12.33, 0.30), (3.6, 0.23, 8.88, 12.03, 0.20), (5.34, 0.26, 10.02, 11.61, 0.075), (5.385, 0.26, 10.06, 11.59, 0.0)]
FIN = [(0.30, 1.42, 11.30, 13.85, 0.16), (0.62, 1.55, 11.92, 13.98, 0.12), (2.56, 2.24, 13.50, 14.94, 0.05), (2.62, 2.26, 13.56, 14.95, 0.0)]
STAB = [(1.02, 0.10, 12.95, 15.68, 0.13), (1.45, 0.10, 13.22, 15.58, 0.12), (3.6, 0.12, 14.22, 15.06, 0.045), (3.66, 0.12, 14.27, 15.03, 0.0)]


def cheek(side, rows, out=0.0):
    """The edges between its corners bulge a little, so that they catch the light."""
    rings = []
    for row in rows:
        P = np.array(row, float)
        middle = P.mean(0)
        P = P + (middle - P) * out
        ring = []
        for k in range(4):
            a, b = P[k], P[(k + 1) % 4]
            for t in (0.0, 0.33, 0.67):
                p = a * (1 - t) + b * t
                p[1:] += (p[1:] - middle[1:]) * 0.16 * 4 * t * (1 - t)
                ring.append((p[0], side * p[1], p[2]))
        rings.append(ring)
    return rings


def shape():
    hull, glass, man = Node("body"), Node("canopy"), Node("pilot")
    body = Body(BODY, [0, 0.12, 0.5, 1.06, 1.77, 2.30, 2.75, 3.2, 4.0, 4.62, 4.75, 5.6, 7.0, 9.0, 10.9, 12.0, 12.9, 13.45], [-90, -62, -38, -16, 0, 16, 34, 52, 70, 90])
    hull.sheets.append(body.sheet(hole=HOLE, under=0.6))
    tub(hull, body.rim(HOLE), 0.6)
    wing(hull, "wing", WING, points=6, under=0.55)
    wing(hull, "fin", FIN, points=5, up=(0, 1, 0))
    wing(hull, "tail", STAB, points=5)
    for side in (-1, 1):
        rows = cheek(side, CHEEKS)
        hull.sheets.append(Sheet("nacelle", rows, weights=[1, 1, 1, 1, 1, 1, 0.5, 0.5, 0.5, 0.3, 0.3, 0.3]))
        deep = [CHEEKS[0], tuple((x + 1.0, y, z) for x, y, z in CHEEKS[0])]
        inner = cheek(side, deep, 0.05)
        points = np.array([p for ring in inner for p in ring])
        hull.solids.append((points, [(k, (k + 1) % 12, (k + 1) % 12 + 12, k + 12) for k in range(12)], "duct"))
        hull.solids.append((np.array(inner[1]), [tuple(range(12))], "dark"))
    # The nozzle, its edge in teeth.
    n = 28
    ring = lambda x, r, tooth=0.0: [(x + (tooth if k % 2 else 0), r * sin(tau * k / n), -0.04 + r * cos(tau * k / n)) for k in range(n)]
    rings = [ring(13.28, 0.60, 0.16), ring(13.62, 0.575), ring(14.05, 0.44, 0.13), ring(14.0, 0.405, 0.12), ring(13.5, 0.44)]
    points = np.array([p for one in rings for p in one])
    faces = [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(4) for k in range(n)]
    hull.solids.append((points, faces, "burnt"))
    turned(hull, "dark", (13.45, 0, -0.04), (1, 0, 0), [(0, 0), (0, 0.6)], 16, (False, False))
    # Its eyes, in a cut pane under the nose.
    eye = np.array([(1.45, 0, -0.42), (1.80, 0.17, -0.50), (2.12, 0.15, -0.58), (2.45, 0, -0.56), (2.12, -0.15, -0.58), (1.80, -0.17, -0.50), (1.80, 0, -0.66), (2.06, 0, -0.70)])
    hull.solids.append((eye, [(0, 1, 6), (0, 6, 5), (1, 2, 7, 6), (5, 6, 7, 4), (2, 3, 7), (4, 7, 3)], "eye"))
    box(hull, "dark", (2.72, 0, 0.42), (0.06, 0.80, 0.34), 14)
    box(hull, "seat", (4.02, 0, 0.46), (0.12, 0.46, 0.92), 16)
    box(hull, "seat", (4.10, 0, 0.94), (0.16, 0.30, 0.22), 16)
    pilot(man, (3.74, 0, 0.55), helmet="helmet", visor=True)
    canopy(glass, hull, body, [(1.92, 0.605), (2.35, 0.90), (2.85, 1.17), (3.35, 1.32), (3.85, 1.37), (4.35, 1.36), (4.77, 1.305)], 50, 2.0, 10, (), (0, 10), 0.05)
    return [hull, glass, man]


LINES = {
    "body": {"x": (0.98, 5.6, 8.1, 10.2), "side": ((3.3, -0.35, 3.75, -0.35), (3.3, -0.35, 3.15, -0.12), (3.15, -0.12, 3.35, 0.12), (3.35, 0.12, 3.75, 0.12), (3.75, 0.12, 3.95, -0.12), (3.95, -0.12, 3.75, -0.35))},
    "wing": {"flat": ((8.35, 2.40, 10.30, 5.36), (11.85, 2.0, 11.12, 4.75), (11.12, 4.75, 11.75, 4.75), (12.35, 1.85, 11.85, 2.0), (9.2, 1.7, 11.0, 1.9))},
    "nacelle": {"side": ((5.4, 0.05, 6.4, 0.05), (6.4, 0.05, 6.55, -0.15), (6.55, -0.15, 6.4, -0.38), (6.4, -0.38, 5.6, -0.38), (6.8, -0.1, 9.4, -0.02), (9.4, -0.02, 9.6, -0.3), (9.6, -0.3, 6.95, -0.42), (6.95, -0.42, 6.8, -0.1)), "x": (10.4, 13.0)},
    "tail": {"flat": ((14.25, 1.2, 14.38, 3.6),)},
    "fin": {"side": ((13.30, 0.6, 14.45, 2.6),)},
}
# (Its edges and the strips over its joints are of another stuff, a little lighter.)
EDGES = {
    "wing": [(1.66, 6.55), (2.33, 8.05), (5.385, 10.06)],
    "tail": [(1.0, 12.95), (3.66, 14.27)],
    "fin": [(0.3, 11.3), (0.62, 11.92), (2.62, 13.56)],
}


def stealth(skin="62696d", light="767d80", ink="474d51", extra=(), marks=None, tail="AF", number="0747"):
    def strips(it, old):
        if it.zone == "body":
            hit = (it.x < 0.62) | (np.abs(it.x - 5.0 - it.aside * 0.5) < 0.05) | (np.abs(it.x - 11.4 - it.aside * 0.4) < 0.05)
        elif it.zone == "nacelle":
            hit = (it.x < 4.62 + np.abs(it.z - 0.24) * 0.85) | (np.abs(it.x - 10.0) < 0.05) | ((np.abs(it.z - 0.24) < 0.05) & (it.x < 9))
        elif it.zone in EDGES:
            other = it.z if it.zone == "fin" else it.aside
            hit = it.x < np.interp(other, *zip(*EDGES[it.zone])) + 0.16
            back = {"wing": (12.62, -0.20), "tail": (16.0, -0.26), "fin": (13.75, 0.46)}[it.zone]
            hit |= it.x > back[0] + back[1] * other - 0.15
        else:
            hit = np.zeros(len(old), bool)
        return laid(old, hit, light)
    own = marks or [
        star("body", "side", (2.72, -0.02), 0.17, ink),
        star("wing", "up", (10.55, 4.55), 0.27, ink, only="port", turn=-30),
        star("wing", "down", (10.55, 4.55), 0.27, ink, only="starboard", turn=30),
    ]
    return [
        plain(skin),
        *extra,
        strips,
        *own,
        text(tail, "fin", (13.62, 1.62), 0.36, ink, 0.17, slant=0.5),
        text(number, "fin", (13.42, 1.22), 0.17, ink, 0.16, slant=0.5),
        seams(LINES, 0.80, 0.016),
        worn(0.045, 2.2),
    ]


FLYER = {"helmet": "3a3e42", "suit": "5a604f", "duct": "62696d", "eye": "39434a", "frame": "62696d", "burnt": "4c4a4a", "visor": "39424a"}
SUN = "86585a"
LIVERIES = {
    "": (stealth(), FLYER),
    # (Of Japan: the sun in a muted red.)
    "japan": (stealth("636b72", "788086", marks=[
        rings("nacelle", "side", (7.6, -0.18), [(0.27, SUN)]),
        rings("wing", "up", (10.7, 4.35), [(0.42, SUN)]), rings("wing", "down", (10.7, 4.35), [(0.42, SUN)])], tail="", number="705"), FLYER),
    # (The enemy in an exercise: straight fields of two more greys.)
    "aggressor": (stealth("5b6266", "6f767a", extra=[splinter(("5f666a", "42494e", "7d8488"), 2.5, 12)], tail="", number="65", ink="b9b7ad"), FLYER),
}
