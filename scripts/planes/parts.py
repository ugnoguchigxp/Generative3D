"""The parts an aeroplane is made of, each from a table of values: a body, wings, ducts, a canopy, propellers, struts,
who flies it. Axes as in ./sheet.py."""
from math import cos, pi, radians, sin, sqrt, tau

import numpy as np
from sheet import Sheet


def eased(table, at):
    """A table of rows (its first column goes up), read between its rows without going over them."""
    T = np.asarray(table, float)
    x, Y = T[:, 0], T[:, 1:]
    at = np.asarray(at, float)
    h = np.diff(x)[:, None]
    d = np.diff(Y, axis=0) / h
    m = np.zeros_like(Y)
    if len(x) > 2:
        a, b = d[:-1], d[1:]
        same = a * b > 0
        w1, w2 = 2 * h[1:] + h[:-1], h[1:] + 2 * h[:-1]
        with np.errstate(divide="ignore", invalid="ignore"):
            m[1:-1] = np.where(same, (w1 + w2) / (w1 / a + w2 / b), 0)
    m[0], m[-1] = d[0], d[-1]
    i = np.clip(np.searchsorted(x, at, "right") - 1, 0, len(x) - 2)
    t = ((at - x[i]) / h[i, 0])[:, None]
    H = h[i]
    return (
        Y[i] * (1 + 2 * t) * (1 - t) ** 2 + m[i] * H * t * (1 - t) ** 2
        + Y[i + 1] * t * t * (3 - 2 * t) + m[i + 1] * H * t * t * (t - 1)
    )


class Body:
    """A hull through sections. Rows: x, top, bottom, half its width, the height where it is widest, how square it is above
    and below (2: an ellipse). `turns`: the degrees from its keel (-90) to its back (90) where its points are."""

    def __init__(self, rows, xs, turns):
        self.rows, self.xs, self.turns = rows, np.asarray(xs, float), turns
        self.around = [*turns, *(180 - t for t in turns[-2:0:-1])]
        self.rings = np.array([self.ring(x) for x in self.xs])

    def ring(self, x, around=None, out=0.0):
        top, low, half, waist, up, down = eased(self.rows, [x])[0]
        points = []
        for t in around or self.around:
            c, s = cos(radians(t)), sin(radians(t))
            e = 2 / (up if s > 0 else down)
            reach = (top - waist if s > 0 else waist - low) + out
            points.append((x, (half + out) * np.sign(c) * abs(c) ** e, waist + reach * np.sign(s) * abs(s) ** e))
        return points

    def sheet(self, zone="body", size=1.0, hole=None, under=0.7):
        """`hole`: (x, x, degrees): there is nothing above those degrees between the two."""
        n = len(self.around)
        keep = np.ones((len(self.xs) - 1, n), bool)
        if hole:
            for i in range(len(self.xs) - 1):
                if self.xs[i] >= hole[0] - 1e-6 and self.xs[i + 1] <= hole[1] + 1e-6:
                    for j, t in enumerate(self.around):
                        if t >= hole[2] - 1e-6 and t < 180 - hole[2] - 1e-6:
                            keep[i, j] = False
        weights = [under if sin(radians((t + s) / 2)) < -0.75 else 1 for t, s in zip(self.around, [*self.around[1:], 270])]
        return Sheet(zone, self.rings, size=size, weights=weights, keep=keep)

    def rim(self, hole):
        """The edge of the hole: its starboard and its port side."""
        xs = [x for x in self.xs if hole[0] - 1e-6 <= x <= hole[1] + 1e-6]
        return [[np.array(self.ring(x, [t])[0]) for x in xs] for t in (hole[2], 180 - hole[2])]


def tub(node, rim, deep, colour="cockpit"):
    """What one sees in the hole: its walls and its floor."""
    right, left = rim
    loop = [*right, *left[::-1]]
    low = min(p[2] for p in loop) - deep
    n = len(loop)
    down = [np.array((p[0], p[1] * 0.94, low)) for p in loop]
    points = np.array([*loop, *down])
    faces = [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)] + [tuple(range(n, 2 * n))]
    node.solids.append((points, faces, colour))


def section(chord, thick, points=7, camber=0.0, flat=False):
    """A wing's section from its trailing edge over its back round its nose and under it: how far back, how high."""
    steps = [(1 - cos(pi * k / (points - 1))) / 2 for k in range(points)]
    def half(c):
        if flat:
            return 0.5 * min(1, sqrt(max(0, c) / 0.10)) * min(1, (1 - c) / 0.22)
        return 5 * (0.2969 * sqrt(c) - 0.126 * c - 0.3516 * c * c + 0.2843 * c**3 - 0.1036 * c**4)
    mid = lambda c: camber * chord * 4 * c * (1 - c) * (1.25 - 0.5 * c)
    over = [(c * chord, mid(c) + half(c) * thick) for c in reversed(steps)]
    under = [(c * chord, mid(c) - half(c) * thick) for c in steps[1:-1]]
    return over + under


def wing(node, zone, rows, sides=(1, -1), points=7, camber=0.0, flat=False, up=(0, 0, 1), size=1.0, under=0.62):
    """Rows from the root to the tip: out, height, its front, its back, how thick. `up`: which way its back looks; a fin's
    looks aside, and its rows go up instead: for it, `out` is the height and `height` how far aside it stands."""
    fin = abs(up[1]) > abs(up[2])
    for side in sides:
        rings = []
        for out, high, front, back, thick in rows:
            ring = []
            for along, over in section(max(back - front, 1e-4), thick, points, camber, flat):
                ring.append((front + along, side * high + over, out) if fin else (front + along, side * out, high + over))
            rings.append(ring)
        n = 2 * points - 2
        weights = [1] * (points - 1) + [1 if fin else under] * (n - points + 1)
        node.sheets.append(Sheet(zone, rings, size=size, weights=weights))


def rounded(rows, to, middle, steps=4):
    """Goes on from the last of a wing's rows to its tip, `to` far out and `middle` far back, in an arc."""
    out, high, front, back, thick = rows[-1]
    rise = (rows[-1][1] - rows[-2][1]) / (rows[-1][0] - rows[-2][0])
    made = list(rows)
    for k in range(1, steps + 1):
        a = pi / 2 * k / steps
        far, left = sin(a) * (to - out), cos(a)
        made.append((out + far, high + rise * far, middle + (front - middle) * left, middle + (back - middle) * left, thick * left**0.7))
    return made


def round_duct(node, zone, at, rows, sides=12, size=1.0):
    """A round hull about a line that goes back from `at` (y, z): how far back, how wide."""
    y, z = at
    rings = [[(x, y + r * sin(tau * k / sides), z - r * cos(tau * k / sides)) for k in range(sides)] for x, r in rows]
    node.sheets.append(Sheet(zone, rings, size=size))


def turned(node, colour, at, way, rows, sides=8, close=(True, True)):
    """A small part turned about the line from `at` along `way`: (how far along, how wide)."""
    way = np.asarray(way, float)
    way = way / np.linalg.norm(way)
    a = np.cross(way, (0, 0, 1) if abs(way[2]) < 0.9 else (1, 0, 0))
    a /= np.linalg.norm(a)
    b = np.cross(way, a)
    points, faces, rings = [], [], []
    for far, r in rows:
        if r < 1e-6:
            rings.append([len(points)] * sides)
            points.append(np.asarray(at) + way * far)
            continue
        rings.append([len(points) + k for k in range(sides)])
        points += [np.asarray(at) + way * far + (a * cos(tau * k / sides) + b * sin(tau * k / sides)) * r for k in range(sides)]
    for low, high in zip(rings, rings[1:]):
        for k in range(sides):
            face = list(dict.fromkeys((low[k], low[(k + 1) % sides], high[(k + 1) % sides], high[k])))
            if len(face) > 2:
                faces.append(tuple(face))
    if close[0] and len(set(rings[0])) > 1:
        faces.append(tuple(rings[0][::-1]))
    if close[1] and len(set(rings[-1])) > 1:
        faces.append(tuple(rings[-1]))
    node.solids.append((np.array(points), faces, colour))


def rod(node, colour, a, b, r, sides=5, ends=False):
    a, b = np.asarray(a, float), np.asarray(b, float)
    turned(node, colour, a, b - a, [(0, r), (np.linalg.norm(b - a), r)], sides, (ends, ends))


def wire(node, a, b, r=0.006, colour="wire"):
    rod(node, colour, a, b, r, 3)


def strut(node, colour, a, b, deep, thick, sides=6, back=(1, 0, 0)):
    """A streamlined post, `deep` from its front to its back."""
    a, b, back = (np.asarray(it, float) for it in (a, b, back))
    way = (b - a) / np.linalg.norm(b - a)
    back = back - way * back.dot(way)
    back /= np.linalg.norm(back)
    aside = np.cross(way, back)
    ring = [back * cos(tau * k / sides) * deep / 2 + aside * sin(tau * k / sides) * thick / 2 for k in range(sides)]
    points = np.array([a + p for p in ring] + [b + p for p in ring])
    faces = [(k, (k + 1) % sides, (k + 1) % sides + sides, k + sides) for k in range(sides)]
    node.solids.append((points, faces, colour))


def box(node, colour, at, size, lean=0.0):
    """`lean`: degrees its top goes back."""
    s, c = sin(radians(lean)), cos(radians(lean))
    points = []
    for x, y, z in [(x, y, z) for z in (-1, 1) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]:
        p, q = x * size[0] / 2, z * size[2] / 2
        points.append((at[0] + p * c + q * s, at[1] + y * size[1] / 2, at[2] + q * c - p * s))
    faces = [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    node.solids.append((np.array(points), faces, colour))


def ball(node, colour, at, r, scale=(1, 1, 1), sides=10, rows=6, part=(0.0, 1.0)):
    points, faces = [], []
    for i in range(rows + 1):
        a = pi * (part[0] + (part[1] - part[0]) * i / rows)
        points += [(at[0] + r * scale[0] * sin(a) * cos(tau * k / sides), at[1] + r * scale[1] * sin(a) * sin(tau * k / sides),
                    at[2] + r * scale[2] * cos(a)) for k in range(sides)]
    for i in range(rows):
        for k in range(sides):
            q = (i * sides + k, (i + 1) * sides + k, (i + 1) * sides + (k + 1) % sides, i * sides + (k + 1) % sides)
            kept = []
            for v in q:
                if not any(np.allclose(points[v], points[w]) for w in kept):
                    kept.append(v)
            if len(kept) > 2:
                faces.append(tuple(kept))
    node.solids.append((np.array(points), faces, colour))


def canopy(glass, frame, body, rows, sill, square=2.2, columns=8, ribs=(), bars=(), wide=0.045):
    """Glass over the hole of a body. Rows: x, how high; the first and the last lie on the body's back. `ribs`: the rows
    with a bar across; `bars`: the columns with one along, or (column, from row, to row)."""
    rings = []
    for k, (x, top) in enumerate(rows):
        turns = [sill + (180 - 2 * sill) * j / columns for j in range(columns + 1)]
        if k in (0, len(rows) - 1):
            rings.append(np.array(body.ring(x, turns, 0.004)))
            continue
        edge = np.array(body.ring(x, [sill], 0.004)[0])
        ring = []
        for j in range(columns + 1):
            a = pi * j / columns
            c, s = cos(a), sin(a)
            ring.append((x, edge[1] * np.sign(c) * abs(c) ** (2 / square), edge[2] + (top - edge[2]) * abs(s) ** (2 / square)))
        rings.append(np.array(ring))
    P = np.array(rings)
    m, n = P.shape[:2]
    faces = [(i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1) for i in range(m - 1) for j in range(n - 1)]
    glass.glass.append((P.reshape(-1, 3), faces))
    N = np.zeros_like(P)
    di, dj = np.gradient(P, axis=0), np.gradient(P, axis=1)
    N = np.cross(dj, di)
    N /= np.maximum(np.linalg.norm(N, axis=2, keepdims=True), 1e-9)
    if N[m // 2, n // 2, 2] < 0:
        N = -N
    def ribbon(line, across):
        line = np.array(line)
        points = np.concatenate([line - across * wide / 2, line + across * wide / 2])
        k = len(line)
        frame.solids.append((points, [(i, i + 1, i + 1 + k, i + k) for i in range(k - 1)], "frame"))
    unit = lambda D: D / np.maximum(np.linalg.norm(D, axis=-1, keepdims=True), 1e-9)
    for i in ribs:
        ribbon(P[i] + N[i] * 0.008, unit(di[i]))
    for bar in bars:
        j, a, b = bar if isinstance(bar, tuple) else (bar, 0, m)
        ribbon((P[:, j] + N[:, j] * 0.008)[a:b], unit(dj[a:b, j]))
    return P


def blade(node, colour, hub, turn, rows, tip=None):
    """A propeller's blade: how far out, its chord, how thick, its pitch in degrees. `tip`: from where on it is of the
    colour `tip[1]`."""
    a = radians(turn)
    out, aside = np.array((0, sin(a), cos(a))), np.array((0, cos(a), -sin(a)))
    back = np.array((1.0, 0, 0))
    rings = []
    for far, chord, thick, pitch in rows:
        p = radians(pitch)
        along, over = aside * cos(p) + back * sin(p), back * cos(p) - aside * sin(p)
        ring = [(chord * (-0.5), 0), (-chord * 0.12, thick), (chord * 0.5, 0), (-chord * 0.12, -thick * 0.25)]
        rings.append([np.asarray(hub) + out * far + along * u + over * -v for u, v in ring])
    def skin(some, own, last):
        k = len(some[0])
        P = np.array([p for ring in some for p in ring])
        faces = [(i * k + j, i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j) for i in range(len(some) - 1) for j in range(k)]
        if last:
            faces.append(tuple(range((len(some) - 1) * k, len(some) * k)))
        node.solids.append((P, faces, own))
    cut = len(rows) if tip is None else next(i for i, row in enumerate(rows) if row[0] >= tip[0] - 1e-6)
    skin(rings[: cut + 1], colour, tip is None)
    if tip:
        skin(rings[cut:], tip[1], True)


def wheel(node, at, r, wide, hub="hub", sides=14):
    x, y, z = at
    w = wide / 2
    turned(node, "tyre", (x, y - w, z), (0, 1, 0), [(w * 0.3, r * 0.74), (0.0, r * 0.88), (w * 0.6, r), (w * 1.4, r), (w * 2, r * 0.88), (w * 1.7, r * 0.74)], sides, (False, False))
    for s in (-1, 1):
        turned(node, hub, (x, y + s * w * 0.45, z), (0, s, 0), [(0, r * 0.76), (w * 0.75, r * 0.14), (w * 0.85, 0)], sides, (False, False))


def pilot(node, seat, suit="suit", helmet="leather", mask=True, visor=False, size=1.0):
    """Who flies it, from the seat up. `seat`: the middle of their shoulders."""
    x, y, z = seat
    s = size
    ball(node, suit, (x, y, z - 0.10 * s), 0.21 * s, (0.72, 1.08, 1.15), 8, 4, (0.0, 0.7))
    turned(node, suit, (x, y, z + 0.08 * s), (0, 0, 1), [(0, 0.085 * s), (0.10 * s, 0.07 * s)], 6, (False, False))
    head = (x - 0.01 * s, y, z + 0.27 * s)
    ball(node, helmet, head, 0.128 * s, (1.1, 0.95, 1.12), 10, 6)
    # (The face looks out of the helmet's front, a little lower than its middle.)
    ball(node, "skin", (head[0] - 0.045 * s, y, head[2] - 0.030 * s), 0.104 * s, (1.0, 0.82, 1.02), 8, 4)
    if visor:
        ball(node, "visor", (head[0] - 0.055 * s, y, head[2] + 0.018 * s), 0.105 * s, (0.95, 0.92, 0.66), 8, 4)
    else:
        for side in (-1, 1):
            turned(node, "goggle", (head[0] - 0.128 * s, y + side * 0.040 * s, head[2] + 0.010 * s), (-1, side * 0.28, 0.05), [(0, 0.034 * s), (0.024 * s, 0.030 * s)], 6, (False, True))
    if mask:
        turned(node, "mask", (head[0] - 0.105 * s, y, head[2] - 0.060 * s), (-1, 0, -0.35), [(0, 0.058 * s), (0.045 * s, 0.045 * s), (0.065 * s, 0.022 * s)], 6, (False, True))
    for side in (-1, 1):
        rod(node, suit, (x - 0.02 * s, y + side * 0.205 * s, z - 0.05 * s), (x - 0.24 * s, y + side * 0.17 * s, z - 0.32 * s), 0.055 * s, 5)
