"""Messerschmitt Me 262 A-1a, 1944, the first jet fighter that flew in service: 12.5 m across, 10.6 m long. Measured off a
drawing in three views and photographs on Wikimedia Commons. Of its markings only the bar crosses are shown."""
from paint import *
from parts import *
from sheet import Node

AT = (4.3, 0, -0.1)

BODY = [
    (0.0, 0.005, -0.005, 0.004, 0, 2, 2),
    (0.03, 0.075, -0.08, 0.075, 0, 2, 2),
    (0.12, 0.15, -0.165, 0.155, 0, 2, 2),
    (0.29, 0.225, -0.26, 0.25, -0.02, 2, 2),
    (0.59, 0.31, -0.35, 0.355, -0.05, 2, 2.1),
    (0.97, 0.405, -0.43, 0.48, -0.10, 1.9, 2.2),
    (1.4, 0.485, -0.49, 0.59, -0.16, 1.8, 2.4),
    (1.95, 0.56, -0.54, 0.72, -0.24, 1.65, 2.7),
    (2.6, 0.625, -0.58, 0.80, -0.30, 1.55, 3),
    (3.4, 0.69, -0.60, 0.83, -0.33, 1.5, 3.2),
    (4.92, 0.70, -0.605, 0.83, -0.34, 1.5, 3.1),
    (5.0, 0.90, -0.605, 0.83, -0.34, 1.35, 3.1),
    (5.45, 0.76, -0.59, 0.80, -0.32, 1.42, 2.9),
    (5.95, 0.605, -0.57, 0.735, -0.28, 1.6, 2.6),
    (7.0, 0.5, -0.5, 0.575, -0.18, 1.8, 2.3),
    (7.8, 0.425, -0.42, 0.45, -0.08, 1.9, 2.1),
    (8.6, 0.34, -0.33, 0.33, 0, 2, 2),
    (9.4, 0.25, -0.25, 0.21, 0, 2, 2),
    (10.0, 0.17, -0.18, 0.12, 0, 2, 2),
    (10.4, 0.10, -0.12, 0.06, 0, 2, 2),
    (10.6, 0.01, -0.03, 0.008, 0, 2, 2),
]
HOLE = (3.92, 4.92, 57)
WING = [
    (0.60, -0.42, 2.86, 5.66, 0.31),
    (0.85, -0.40, 2.97, 5.57, 0.29),
    (1.8, -0.335, 3.31, 5.42, 0.25),
    (2.9, -0.255, 3.72, 5.40, 0.21),
    (4.3, -0.14, 4.21, 5.52, 0.155),
    (5.8, -0.02, 4.74, 5.69, 0.095),
]
TAIL = [(0.02, 0.72, 8.78, 10.28, 0.13), (0.7, 0.72, 9.08, 10.26, 0.105), (1.6, 0.72, 9.47, 10.21, 0.065)]
FIN = [(0.10, 0, 8.05, 10.55, 0.18), (0.39, 0, 8.22, 10.52, 0.17), (0.72, 0, 8.55, 10.47, 0.16), (1.3, 0, 9.13, 10.40, 0.12), (1.72, 0, 9.55, 10.34, 0.09)]
AWAY, LOW = 2.23, -0.77  # Where its engines hang.


def shape():
    hull, glass, man = Node("body"), Node("canopy"), Node("pilot")
    body = Body(BODY, [0, 0.03, 0.12, 0.29, 0.59, 0.97, 1.4, 1.95, 2.6, 3.4, 3.92, 4.4, 4.92, 5.0, 5.45, 5.95, 7.0, 7.8, 8.6, 9.4, 10.0, 10.4, 10.6],
                [-90, -58, -34, -12, 10, 32, 57, 73, 90])
    hull.sheets.append(body.sheet(hole=HOLE))
    tub(hull, body.rim(HOLE), 0.62)
    wing(hull, "wing", rounded(WING, 6.25, 5.28, 3), points=7)
    wing(hull, "tail", rounded(TAIL, 1.87, 9.95, 3), points=5, size=0.85)
    wing(hull, "fin", rounded(FIN, 1.98, 10.02, 3), (1,), points=5, up=(0, 1, 0), size=0.9)
    turned(hull, "fairing", (8.62, 0, 0.72), (1, 0, 0), [(0, 0), (0.12, 0.07), (0.5, 0.125), (1.2, 0.11), (1.66, 0.03)], 8)
    for side in (-1, 1):
        y = side * AWAY
        round_duct(hull, "nacelle", (y, LOW), [(2.15, 0.275), (2.20, 0.31), (2.6, 0.43), (3.1, 0.475), (4.4, 0.478), (5.3, 0.445), (5.7, 0.385), (6.03, 0.30)], 16, 0.9)
        # The mouth, with the lid of the motor that turns it over, and the cone in its nozzle.
        turned(hull, "lip", (2.15, y, LOW), (1, 0, 0), [(0, 0.275), (0.02, 0.24), (0.30, 0.255)], 16, (False, False))
        turned(hull, "dark", (2.45, y, LOW), (1, 0, 0), [(0, 0.255), (0.15, 0.0)], 16, (False, False))
        turned(hull, "metal", (2.27, y, LOW), (1, 0, 0), [(0, 0), (0.02, 0.05), (0.10, 0.098), (0.26, 0.11)], 10, (False, False))
        turned(hull, "burnt", (6.03, y, LOW), (-1, 0, 0), [(0, 0.30), (0.05, 0.275), (0.45, 0.31)], 16, (False, False))
        turned(hull, "dark", (5.60, y, LOW), (1, 0, 0), [(0, 0.0), (0.0, 0.31)], 16, (False, False))
        turned(hull, "burnt", (5.60, y, LOW), (1, 0, 0), [(0, 0.17), (0.32, 0.15), (0.56, 0.0)], 10, (False, False))
    strut(hull, "metal", (7.0, 0, 0.48), (7.0, 0, 0.62), 0.05, 0.03)
    ring = [(7.0 + 0.10 * sin(tau * k / 10), 0, 0.72 - 0.10 * cos(tau * k / 10)) for k in range(11)]
    for a, b in zip(ring, ring[1:]):
        rod(hull, "metal", a, b, 0.013, 3)
    wire(hull, (5.02, 0, 0.90), (9.62, 0, 1.76), 0.006)
    box(hull, "dark", (3.99, 0, 0.36), (0.05, 0.62, 0.30), 14)
    turned(hull, "metal", (4.03, 0.05, 0.50), (0, 0, 1), [(0, 0.035), (0.12, 0.03), (0.14, 0.05), (0.16, 0.05)], 8)
    box(hull, "seat", (4.80, 0, 0.27), (0.05, 0.46, 0.70), 12)
    box(hull, "leather", (4.84, 0, 0.70), (0.07, 0.24, 0.17), 8)
    pilot(man, (4.56, 0, 0.42))
    canopy(glass, hull, body, [(3.46, 0.69), (3.74, 0.87), (3.98, 1.005), (4.3, 1.035), (4.64, 1.015), (4.93, 0.955), (5.02, 0.885)], 55, 2.1, 8, (2, 5), (0, 8, (2, 0, 3), (6, 0, 3)), 0.045)
    return [hull, glass, man]


LINES = {
    "body": {"x": (0.5, 1.45, 2.4, 3.27, 5.72, 6.72, 7.72, 8.55), "side": ((0.5, 0.0, 2.4, -0.02), (2.4, -0.02, 3.3, -0.20), (5.6, 0.12, 8.3, 0.08))},
    "wing": {"out": (1.62, 2.85), "flat": ((4.92, 2.9, 5.18, 4.05), (5.08, 4.05, 5.32, 5.9), (4.70, 0.9, 4.86, 1.7), (4.70, 0.9, 5.57, 0.9)), "up": ((3.62, 1.0, 4.95, 5.9),)},
    "tail": {"flat": ((9.93, 0.15, 9.97, 1.7),)},
    "fin": {"side": ((10.02, 0.12, 10.02, 1.74), (10.02, 1.74, 9.6, 1.74))},
    "nacelle": {"x": (2.6, 3.17, 5.12)},
}


def luftwaffe(tops, below, sides=None, number="", figure="cfcabc", line=(( 0, -0.12), (1.5, -0.10), (5.6, -0.02), (8.5, 0.0), (11, 0.0)), band=None, spots=None, field=dict(size=2.6, seed=6)):
    white, black = "d2cdbf", "2e3032"
    return [
        splinter(tops, **field),
        *([mottle(spots[0], spots[1], 3, 0.30, ("body", "fin"), (-0.35, 0.45), 0.85)] if spots else []),
        under(below, line, wave=0.05),
        *([lambda it, old: laid(old, np.full(len(old), it.zone == "fin"), sides), mottle(tops[0], 0.42, 8, 0.32, ("fin",), None, 0.85)] if sides else []),
        *([part(band, "body", x=(6.12, 6.36))] if band else []),
        cross("body", "side", (6.98, 0.05), 0.62, None, white),
        cross("wing", "up", (5.08, 4.55), 0.86, None, white),
        cross("wing", "down", (5.02, 4.55), 0.90, black, white),
        text(number, "body", (2.62, 0.13), 0.44, figure, 0.17),
        slots("26282a", "body", ((0.70, 0.17, 1.24, 0.24), (0.70, 0.02, 1.24, 0.08)), 0.105),
        # (The glass goes on behind the hood.)
        part("66777a", "body", x=(5.07, 5.5), z=(0.60, 1), line=(5.05, 0.9, 5.17, 0.60)),
        seams(LINES),
        lambda it, old: laid(old, np.full(len(old), it.zone == "nacelle") & (it.x > 5.72), "5f5b55", 0.7),
        worn(0.05, 1.3),
    ]


LIVERIES = {
    "": (luftwaffe(("454d3b", "616a4b"), "93a5a8", "93a5a8", "4", band="b59a55", spots=("7f8f86", 0.5)), {"lip": "b59a55", "fairing": "4b523f", "frame": "474c40"}),
    "grey": (luftwaffe(("565c60", "6c7377"), "9dabae", "8d999d", "14", band=None), {"lip": "8a8f90", "fairing": "8d999d", "frame": "4b5053"}),
    "bare": (
        [
            plain("8e9290"),
            # (As it left the works: bare metal, its joints filled and rubbed down.)
            lambda it, old: laid(old, np.full(len(old), it.zone == "body") & ((np.abs(((it.x + 0.2) / 0.56) % 1 - 0.5) < 0.11) | (np.abs(((it.z + 2) / 0.27) % 1 - 0.5) < 0.10)), "707a68"),
            lambda it, old: laid(old, np.full(len(old), it.zone in ("wing", "tail")) & (np.abs((it.aside / 0.62) % 1 - 0.5) < 0.09), "707a68"),
            part("5b5f58", "body", x=(0, 0.5)),
            cross("body", "side", (6.98, 0.05), 0.62, "2e3032", "d2cdbf"),
            cross("wing", "up", (5.08, 4.55), 0.86, "2e3032", "d2cdbf"),
            cross("wing", "down", (5.02, 4.55), 0.90, "2e3032", "d2cdbf"),
            text("711", "fin", (9.72, 0.42), 0.20, "2e3032", 0.17),
            slots("26282a", "body", ((0.70, 0.17, 1.24, 0.24), (0.70, 0.02, 1.24, 0.08)), 0.105),
            seams(LINES),
            worn(0.07, 1.1),
        ],
        {"lip": "8f918c", "fairing": "8e9290", "frame": "6f746c"},
    ),
}
