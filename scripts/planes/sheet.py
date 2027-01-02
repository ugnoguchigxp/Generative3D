"""What every aeroplane here is put together from. A `sheet` is a skin through rings of points, and is painted from
where each spot of it lies (./paint.py); a `solid` is a small part of one colour. Metres, as one reads a drawing from
its left: x back from the nose, y to starboard, z up."""
import math

import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

SIDE = 1024
ROW = 12  # The last rows of the picture: the colours of the small parts, each from its shade to its light.
RAMP = 32


class Node:
    """What moves by itself, about `at`; None: about the middle of the whole."""

    def __init__(self, name, at=None):
        self.name, self.at = name, None if at is None else np.array(at, float)
        self.sheets, self.solids, self.glass = [], [], []


class Sheet:
    def __init__(self, zone, rings, closed=True, size=1.0, weights=None, keep=None):
        """`rings`: (along, around, 3). `closed`: the last point of a ring goes on to its first. `size`: how finely it is
        painted; `weights`: the same, for each step around. `keep`: which of its fields there are."""
        P = np.asarray(rings, float)
        self.zone = zone
        self.P = np.concatenate([P, P[:, :1]], 1) if closed else P
        m, n = self.P.shape[:2]
        self.keep = np.ones((m - 1, n - 1), bool) if keep is None else keep
        along = np.linalg.norm(np.diff(self.P, axis=0), axis=2).mean(1)
        around = np.linalg.norm(np.diff(self.P, axis=1), axis=2).mean(0)
        if weights is not None:
            around = around * np.asarray(weights, float)
        # (No field gets less than some of the picture: its edge would run into the next one.)
        along, around = (np.maximum(it, it.sum() * 0.004) for it in (along, around))
        self.long, self.wide = along.sum() * size, around.sum() * size
        self.u = np.concatenate([[0], np.cumsum(along)]) / along.sum()
        self.v = np.concatenate([[0], np.cumsum(around)]) / around.sum()
        self.N, self.flip = normals(self.P, closed)
        self.open = None

    def at(self, u, v, of):
        """What `of`, a list of the same rings, is at (u, v) of the sheet: as its two triangles there have it."""
        i = np.clip(np.searchsorted(self.u, u, "right") - 1, 0, len(self.u) - 2)
        j = np.clip(np.searchsorted(self.v, v, "right") - 1, 0, len(self.v) - 2)
        a = ((u - self.u[i]) / (self.u[i + 1] - self.u[i]))[..., None]
        b = ((v - self.v[j]) / (self.v[j + 1] - self.v[j]))[..., None]
        first, last = of[i, j], of[i + 1, j + 1]
        return np.where(a > b, first * (1 - a) + of[i + 1, j] * (a - b) + last * b, first * (1 - b) + of[i, j + 1] * (b - a) + last * a)


def normals(P, closed):
    a, b = P[1:, 1:] - P[:-1, :-1], P[:-1, 1:] - P[1:, :-1]
    faces = np.cross(a, b)
    middle = P.mean(1, keepdims=True)
    centres = (P[1:, 1:] + P[:-1, :-1] + P[:-1, 1:] + P[1:, :-1]) / 4
    flip = (faces * (centres - (middle[1:] + middle[:-1]) / 2)).sum() < 0
    if flip:
        faces = -faces
    N = np.zeros_like(P)
    for di in (0, 1):
        for dj in (0, 1):
            N[di: di + faces.shape[0], dj: dj + faces.shape[1]] += faces
    if closed:
        N[:, 0] = N[:, -1] = N[:, 0] + N[:, -1]
    return N / np.maximum(np.linalg.norm(N, axis=2, keepdims=True), 1e-12), flip


def pack(sheets):
    """Lays the sheets out side by side, as finely as they all still go in."""
    def tried(density):
        spots, x, y, high = [], 0, 0, 0
        sized = []
        for sheet in sheets:
            w, h = (max(6, int(round(it * density))) for it in (sheet.long, sheet.wide))
            turned = h > w
            sized.append((sheet, *((h, w) if turned else (w, h)), turned))
        for sheet, w, h, turned in sorted(sized, key=lambda it: -it[2]):
            w, h = w + 6, h + 6
            if w > SIDE:
                return None
            if x + w > SIDE:
                x, y, high = 0, y + high, 0
            spots.append((sheet, x + 3, y + 3, w - 6, h - 6, turned))
            x, high = x + w, max(high, h)
        return spots if y + high <= SIDE - ROW else None
    low, top = 1.0, 2000.0
    for _ in range(40):
        middle = (low + top) / 2
        low, top = (middle, top) if tried(middle) else (low, middle)
    for sheet, *spot in tried(low):
        sheet.spot = spot
    return low


def corner(sheet, i, j):
    """Where a point of the rings is on the picture, from its lower left."""
    x, y, w, h, turned = sheet.spot
    u, v = sheet.u[i], sheet.v[j]
    if turned:
        u, v = v, u
    return (x + u * w) / SIDE, 1 - (y + v * h) / SIDE


def tree_of(nodes):
    """All of it, and how many of its faces are of sheets: those look outward."""
    points, faces, small = [], [], []
    for node in nodes:
        for sheet in node.sheets:
            m, n = sheet.P.shape[:2]
            at = len(points)
            points += sheet.P.reshape(-1, 3).tolist()
            fields = [(at + i * n + j, at + (i + 1) * n + j, at + (i + 1) * n + j + 1, at + i * n + j + 1)
                      for i in range(m - 1) for j in range(n - 1) if sheet.keep[i, j]]
            faces += [field[::-1] for field in fields] if sheet.flip else fields
        for solid in node.solids:
            at = len(points)
            points += solid[0].tolist()
            small += [tuple(at + k for k in face) for face in solid[1]]
    return BVHTree.FromPolygons(points, faces + small), len(faces)


RAYS = []
for k in range(26):
    high = math.sqrt(1 - (k + 0.5) / 26)
    turn = k * 2.39996
    RAYS.append((math.sqrt(1 - high * high) * math.cos(turn), math.sqrt(1 - high * high) * math.sin(turn), high))


def openness(tree, point, normal, far):
    """None: it lies within something else, where nobody sees it."""
    tree, large = tree
    n = Vector(normal)
    if n.length < 0.5:
        return 1.0
    a = n.orthogonal().normalized()
    b = n.cross(a)
    start = Vector(point) + n * 0.012
    shut, within = 0.0, 0
    for x, y, z in RAYS:
        way = a * x + b * y + n * z
        hit = tree.ray_cast(start, way, far)
        if hit[0] is not None:
            shut += 1 - 0.7 * hit[3] / far
            within += hit[2] < large and hit[1].dot(way) > 0
    if within > len(RAYS) * 0.5:
        return None
    return 1 - shut / len(RAYS)


def filled(own):
    """What lies hidden is as its neighbours are: else its dark would show beside where it comes out."""
    own = np.array(own, float)
    while np.isnan(own).any() and not np.isnan(own).all():
        near = np.stack([np.roll(np.pad(own, 1, constant_values=np.nan), (i, j), (0, 1))[1:-1, 1:-1] for i, j in ((0, 1), (0, -1), (1, 0), (-1, 0))])
        known = ~np.isnan(near)
        mean = np.where(known, near, 0).sum(0) / np.maximum(known.sum(0), 1)
        own = np.where(np.isnan(own) & known.any(0), mean, own)
    return np.nan_to_num(own, nan=1.0)


def shade(nodes, far=1.4):
    """How open to the light each spot of the sheets and each corner of the solids is."""
    tree = tree_of([node for node in nodes if not node.name.startswith("prop")])
    for node in nodes:
        for sheet in node.sheets:
            _, _, w, h, turned = sheet.spot
            if turned:
                w, h = h, w
            us, vs = (np.linspace(0, 1, max(2, int(it / 13) + 1)) for it in (w, h))
            U, V = np.meshgrid(us, vs, indexing="ij")
            P, N = sheet.at(U, V, sheet.P), sheet.at(U, V, sheet.N)
            N /= np.maximum(np.linalg.norm(N, axis=2, keepdims=True), 1e-9)
            own = np.array([[openness(tree, P[i, j], N[i, j], far) for j in range(P.shape[1])] for i in range(P.shape[0])], float)
            sheet.open = (us, vs, filled(own))
        made = []
        for points, faces, colour in node.solids:
            N = np.zeros_like(points)
            for face in faces:
                a, b, c = (points[face[k]] for k in (0, 1, 2))
                n = np.cross(b - a, c - a)
                for k in face:
                    N[k] += n
            N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
            made.append((points, faces, colour, [1.0 if open is None else open for open in (openness(tree, p, n, far * 0.6) for p, n in zip(points, N))]))
        node.solids = made


def openly(sheet, u, v):
    us, vs, own = sheet.open
    x, y = u * (len(us) - 1), v * (len(vs) - 1)
    i, j = np.clip(x.astype(int), 0, len(us) - 2), np.clip(y.astype(int), 0, len(vs) - 2)
    a, b = x - i, y - j
    return (own[i, j] * (1 - a) + own[i + 1, j] * a) * (1 - b) + (own[i, j + 1] * (1 - a) + own[i + 1, j + 1] * a) * b


def picture(sheets, colours, painted, fine=2):
    """The whole picture, (SIDE, SIDE, 3) from 0 to 1. `painted(zone, places, normals)`: the colours of a sheet;
    `colours`: those of the solids, by the order they are asked for in."""
    out = np.full((SIDE, SIDE, 3), 0.5, np.float32)
    for sheet in sheets:
        x, y, w, h, turned = sheet.spot
        steps = lambda n: np.clip(((np.arange((n + 6) * fine) + 0.5) / fine - 3) / n, 0, 1)
        A, B = np.meshgrid(steps(h), steps(w), indexing="ij")
        U, V = (A, B) if turned else (B, A)
        P, N = sheet.at(U, V, sheet.P), sheet.at(U, V, sheet.N)
        N /= np.maximum(np.linalg.norm(N, axis=2, keepdims=True), 1e-9)
        own = painted(sheet.zone, P.reshape(-1, 3), N.reshape(-1, 3)).reshape(P.shape)
        own = own * (0.50 + 0.50 * openly(sheet, U, V) ** 0.8)[..., None]
        own = own.reshape(h + 6, fine, w + 6, fine, 3).mean((1, 3))
        out[y - 3: y + h + 3, x - 3: x + w + 3] = own
    for k, colour in enumerate(colours):
        light = np.linspace(0.42, 1, RAMP)[None, :, None]
        out[SIDE - ROW + 1:, k * RAMP: (k + 1) * RAMP] = np.asarray(colour)[None, None] * light
    return np.clip(out, 0, 1)


def swatch(k, light):
    return (k * RAMP + 3 + (RAMP - 6) * light) / SIDE, (ROW / 2 - 0.5) / SIDE
