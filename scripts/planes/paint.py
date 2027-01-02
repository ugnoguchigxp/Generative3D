"""How an aeroplane is painted: a list of coats, laid one over the other. Every coat knows only where a spot of the skin
lies and which way it looks, so that a pattern goes on from the wing over the hull, and any livery fits any aeroplane.
A coat: coat(it, colour) -> colour. Colours as a page writes them; none is a pure one."""
import math

import numpy as np


class Spots:
    def __init__(self, zone, P, N):
        self.zone = zone
        self.x, self.y, self.z = P.T
        self.nx, self.ny, self.nz = N.T
        self.aside = np.abs(self.y)
        self.port = self.y < 0


def rgb(colour):
    return np.array([int(colour[i: i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)


def painter(coats):
    def painted(zone, P, N):
        it = Spots(zone, P, N)
        colour = np.full((len(P), 3), 0.5, np.float32)
        for coat in coats:
            colour = coat(it, colour)
        return colour
    return painted


def laid(colour, mask, new, much=1.0):
    """`new` over `colour` where the mask is."""
    if not mask.any():
        return colour
    made = colour.copy()
    made[mask] = made[mask] * (1 - much) + rgb(new) * much if isinstance(new, str) else made[mask] * (1 - much) + new[mask] * much
    return made


def on(it, zones):
    return zones is None or it.zone in ((zones,) if isinstance(zones, str) else zones)


def waves(it, size, seed, rough=0.5, layers=3, squash=(1, 1, 1)):
    """A soft noise about 0, whose spots are about `size` metres large."""
    own = np.random.default_rng(seed)
    total = np.zeros(len(it.x), np.float32)
    P = np.stack([it.x * squash[0], it.y * squash[1], it.z * squash[2]], 1).astype(np.float32)
    share = 1.0
    for _ in range(layers):
        for _ in range(4):
            way = own.normal(size=3)
            way *= (0.75 + 0.5 * own.random()) * math.tau / size / np.linalg.norm(way)
            total += share * np.sin(P @ way.astype(np.float32) + np.float32(own.random() * math.tau)) / 2.4
        size *= 0.47
        share *= rough
    return total


# What it is painted with.
def plain(colour, zones=None):
    return lambda it, old: laid(old, np.full(len(old), on(it, zones)), colour)


def bands(colour, size=2.4, seed=1, slant=35, wave=0.55, share=0.5, zones=None):
    """Broad waving bands of a second colour, as they were sprayed over masks: `size` from one to the next, `slant` in
    degrees across the machine."""
    def coat(it, old):
        if not on(it, zones):
            return old
        a = math.radians(slant)
        flat = it.y - it.z * 0.7
        way = it.x * math.cos(a) + flat * math.sin(a)
        far = way / size + wave * waves(it, size * 2.1, seed, 0.45, 2)
        return laid(old, np.sin(far * math.tau) > math.cos(math.pi * share), colour)
    return coat


def splinter(colours, size=2.2, seed=1, zones=None):
    """Straight-edged fields."""
    def coat(it, old):
        if not on(it, zones):
            return old
        own = np.random.default_rng(seed)
        flat = it.y - it.z * 0.7
        best, field = np.full(len(old), 1e9, np.float32), np.zeros(len(old), int)
        for i in range(-2, 12):
            for j in range(-6, 7):
                x, y = (i + own.random() * 0.9) * size, (j + own.random() * 0.9) * size
                far = (it.x - x) ** 2 * 0.8 + (flat - y) ** 2
                near = far < best
                best[near], field[near] = far[near], (i + j) % len(colours)
        made = old
        for n, colour in enumerate(colours):
            made = laid(made, field == n, colour)
        return made
    return coat


def under(colour, line=-0.2, zones=None, wave=0.0, seed=5, look=-0.12, hull=("body", "nacelle")):
    """The colour of what looks down; of the hull, what is lower than `line` (a height, or rows of x and height)."""
    def coat(it, old):
        if not on(it, zones) or it.zone in ("fin",):
            return old
        if it.zone in hull:
            high = line if isinstance(line, (int, float)) else np.interp(it.x, *zip(*line))
            if it.zone == "nacelle":
                return laid(old, it.nz < look, colour)
            return laid(old, it.z < high + wave * waves(it, 0.9, seed), colour)
        return laid(old, it.nz < 0, colour)
    return coat


def mottle(colour, size=0.35, seed=3, least=0.45, zones=("body",), over=None, much=0.8):
    """Small sprayed spots. `over`: only between two heights."""
    def coat(it, old):
        if not on(it, zones):
            return old
        spots = waves(it, size, seed, 0.6, 2)
        if over:
            middle, half = (over[0] + over[1]) / 2, (over[1] - over[0]) / 2
            spots = spots - np.clip(np.abs(it.z - middle) / half, 0, 2) ** 2 * 0.7
        return laid(old, spots > least, colour, much)
    return coat


def part(colour, zones=None, x=None, y=None, z=None, face=None, much=1.0, line=None):
    """What lies between two places. `y`: from the middle, both sides. `line`: (x, z, x, z) or for a wing (x, y, x, y): what
    is behind that line."""
    def coat(it, old):
        if not on(it, zones):
            return old
        mask = np.ones(len(old), bool)
        for ends, own in ((x, it.x), (y, it.aside), (z, it.z)):
            if ends:
                mask &= (own >= ends[0]) & (own <= ends[1])
        if face == "up":
            mask &= it.nz > 0
        if face == "down":
            mask &= it.nz < 0
        if line:
            a, b, c, d = line
            other = it.z if it.zone in ("body", "fin") else it.aside
            mask &= (it.x - a) > (other - b) * (c - a) / ((d - b) or 1e-9)
        return laid(old, mask, colour, much)
    return coat


def stripes(colours, zones, x0, wide):
    """Bands round the hull or across a wing, one beside the other, from x0 on."""
    def coat(it, old):
        if not on(it, zones):
            return old
        k = np.floor((it.x - x0) / wide).astype(int)
        made = old
        for n, colour in enumerate(colours):
            if colour:
                made = laid(made, k == n, colour)
        return made
    return coat


# What is put on it. A place on the skin: `up` and `down` (x, y from the middle), `side` (x, z).
def facing(it, face, only=None):
    if face == "up":
        mask, a, b = it.nz > 0.25, it.x, it.aside
    elif face == "down":
        mask, a, b = it.nz < -0.25, it.x, it.aside
    else:
        mask, a, b = np.abs(it.ny) > 0.25, it.x, it.z
        if it.zone == "nacelle":  # (Not on its side to the hull.)
            mask = mask & ((it.ny < 0) == it.port)
    if only == "port":
        mask = mask & it.port
    if only == "starboard":
        mask = mask & ~it.port
    return mask, a, b


def rings(zones, face, at, rows):
    """Discs one in the other: (how wide, colour), the widest first."""
    def coat(it, old):
        if not on(it, zones):
            return old
        mask, a, b = facing(it, face)
        far = np.hypot(a - at[0], b - at[1])
        made = old
        for r, colour in rows:
            made = laid(made, mask & (far < r), colour)
        return made
    return coat


def star(zones, face, at, r, colour, field=None, only=None, turn=0.0):
    """A star of five points; `field`: the disc behind it, and the edge of its bars."""
    def coat(it, old):
        if not on(it, zones):
            return old
        mask, a, b = facing(it, face, only)
        # `up` is ahead on a wing, and up on a side.
        p, q = (b - at[1], at[0] - a) if face != "side" else (a - at[0], b - at[1])
        c, s = math.cos(math.radians(turn)), math.sin(math.radians(turn))
        p, q = p * c - q * s, p * s + q * c
        made = old
        bars = (np.abs(p) < r * 2.05) & (q < r * 0.31) & (q > -r * 0.31)
        if field:
            made = laid(made, mask & (np.abs(p) < r * 2.17) & (q < r * 0.42) & (q > -r * 0.42), field)
        made = laid(made, mask & bars & (np.hypot(p, q) > r * (1.03 if field else 1.12)), colour)
        if field:
            made = laid(made, mask & (np.hypot(p, q) < r * 1.1), field)
        far, way = np.hypot(p, q), np.arctan2(p, q)
        step = math.tau / 5
        way = np.abs((way + step / 2) % step - step / 2)
        inner = 0.382
        # (The edge from a point to the notch beside it.)
        ax, ay, bx, by = 1.0, 0.0, inner * math.cos(step / 2), inner * math.sin(step / 2)
        u, v = far / r * np.cos(way), far / r * np.sin(way)
        inside = (bx - ax) * (v - ay) - (by - ay) * (u - ax) > 0
        return laid(made, mask & inside, colour)
    return coat


def cross(zones, face, at, size, colour, edge=None):
    """A cross with straight arms; `edge`: the colour of the four corners along it, `colour` None: only those."""
    def coat(it, old):
        if not on(it, zones):
            return old
        mask, a, b = facing(it, face)
        p, q = np.abs(a - at[0]) / size, np.abs(b - at[1]) / size
        wide = 0.25
        arm = lambda w: ((p < w) & (q < 0.5)) | ((q < w) & (p < 0.5))
        made = old
        if edge:
            made = laid(made, mask & arm(wide / 2 + 0.075) & ~arm(wide / 2), edge)
        return laid(made, mask & arm(wide / 2), colour) if colour else made
    return coat


# Strokes of the letters that are asked for, on a field of 4 by 6.
STROKES = {
    "0": [[(1, 0), (3, 0), (4, 1), (4, 5), (3, 6), (1, 6), (0, 5), (0, 1), (1, 0)]],
    "1": [[(1, 5), (2, 6), (2, 0)]],
    "2": [[(0, 5), (1, 6), (3, 6), (4, 5), (4, 4), (0, 0), (4, 0)]],
    "3": [[(0, 5), (1, 6), (3, 6), (4, 5), (4, 4), (3, 3), (4, 2), (4, 1), (3, 0), (1, 0), (0, 1)], [(1.5, 3), (3, 3)]],
    "4": [[(3, 0), (3, 6), (0, 2), (4, 2)]],
    "5": [[(4, 6), (0, 6), (0, 3.4), (3, 3.4), (4, 2.6), (4, 1), (3, 0), (0, 0)]],
    "6": [[(4, 5), (3, 6), (1, 6), (0, 5), (0, 1), (1, 0), (3, 0), (4, 1), (4, 2.4), (3, 3.3), (0, 3.3)]],
    "7": [[(0, 6), (4, 6), (1.5, 0)]],
    "8": [[(1, 3), (0, 4), (0, 5), (1, 6), (3, 6), (4, 5), (4, 4), (3, 3), (1, 3), (0, 2), (0, 1), (1, 0), (3, 0), (4, 1), (4, 2), (3, 3)]],
    "9": [[(0, 1), (1, 0), (3, 0), (4, 1), (4, 5), (3, 6), (1, 6), (0, 5), (0, 3.6), (1, 2.7), (4, 2.7)]],
    "A": [[(0, 0), (2, 6), (4, 0)], [(0.8, 2), (3.2, 2)]],
    "F": [[(4, 6), (0, 6), (0, 0)], [(0, 3), (3, 3)]],
    "K": [[(0, 0), (0, 6)], [(4, 6), (0, 2.4)], [(1.4, 3.6), (4, 0)]],
    "N": [[(0, 0), (0, 6), (4, 0), (4, 6)]],
    "R": [[(0, 0), (0, 6), (3, 6), (4, 5), (4, 4), (3, 3), (0, 3)], [(2, 3), (4, 0)]],
    "S": [[(4, 5), (3, 6), (1, 6), (0, 5), (0, 4), (1, 3), (3, 3), (4, 2), (4, 1), (3, 0), (1, 0), (0, 1)]],
    "V": [[(0, 6), (2, 0), (4, 6)]],
    "Y": [[(0, 6), (2, 3), (4, 6)], [(2, 3), (2, 0)]],
    "T": [[(0, 6), (4, 6)], [(2, 6), (2, 0)]],
    "X": [[(0, 0), (4, 6)], [(0, 6), (4, 0)]],
    "-": [[(0.6, 3), (3.4, 3)]],
}


def text(words, zones, at, high, colour, thick=0.16, only=None, slant=0.0):
    """Letters as one reads them from beside the machine, the middle of the word at `at`."""
    def coat(it, old):
        if not on(it, zones):
            return old
        mask, a, b = facing(it, "side", only)
        unit = high / 6
        long = (len(words) * 5.6 - 1.6) * unit
        # (Seen from starboard the nose is to the right.)
        way = np.where(it.ny < 0, a - at[0], at[0] - a)
        p = way + long / 2
        q = b - at[1] + high / 2
        p = (p - q * slant) / unit
        q = q / unit
        near = mask & (p > -1) & (p < long / unit + 1) & (q > -1) & (q < 7)
        if not near.any():
            return old
        spots = np.flatnonzero(near)
        u, v = p[spots], q[spots]
        best = np.full(len(spots), 9.0)
        for k, word in enumerate(words):
            for line in STROKES.get(word, []):
                for (x0, y0), (x1, y1) in zip(line, line[1:]):
                    x0k, x1k = x0 + k * 5.6, x1 + k * 5.6
                    dx, dy = x1k - x0k, y1 - y0
                    t = np.clip(((u - x0k) * dx + (v - y0) * dy) / (dx * dx + dy * dy), 0, 1)
                    best = np.minimum(best, np.maximum(np.abs(u - x0k - t * dx), np.abs(v - y0 - t * dy)))
        hit = np.zeros(len(old), bool)
        hit[spots[best < thick * 6 / 2]] = True
        return laid(old, hit, colour)
    return coat


# What is there whatever its colours are.
def seams(lines, dark=0.80, wide=0.012):
    """The joints of the skin. `lines`: by zone, of a hull `x` (round it), `side` (x, z, x, z); of a wing `flat` (x, y, x, y),
    `out` (across it); of a fin `side`."""
    def coat(it, old):
        own = lines.get(it.zone)
        if not own:
            return old
        hit = np.zeros(len(old), bool)
        for x in own.get("x", ()):
            hit |= np.abs(it.x - x) < wide / 2 * (1.3 if it.zone == "body" else 1)
        for out in own.get("out", ()):
            hit |= np.abs(it.aside - out) < wide / 2
        for kind, other, mask in (("side", it.z, None), ("flat", it.aside, None), ("up", it.aside, it.nz > 0)):
            for a, b, c, d in own.get(kind, ()):
                dx, dy = c - a, d - b
                t = np.clip(((it.x - a) * dx + (other - b) * dy) / (dx * dx + dy * dy), 0, 1)
                near = np.hypot(it.x - a - t * dx, other - b - t * dy) < wide / 2
                hit |= near if mask is None else near & mask
        made = old.copy()
        made[hit] *= dark
        return made
    return coat


def ribbed(zones, step, much=0.05):
    """Cloth over ribs."""
    def coat(it, old):
        if not on(it, zones):
            return old
        far = it.aside / step
        near = np.abs(far - np.round(far)) * step
        return old * (1 + much * np.exp(-((near / 0.02) ** 2)) - much * 0.5)[:, None]
    return coat


def worn(much=0.05, size=1.6, seed=9, squash=(0.5, 1, 1)):
    return lambda it, old: old * (1 + much * np.clip(waves(it, size, seed, 0.5, 2, squash), -1.2, 1.2))[:, None]


def soot(colour, at, long, high, much=0.45, sink=0.0, zones="body"):
    """What the exhausts leave behind them on its sides."""
    def coat(it, old):
        if not on(it, zones):
            return old
        far = (it.x - at[0]) / long
        aside = (it.z - at[1] - sink * (it.x - at[0])) / (high * (0.5 + 0.9 * np.clip(far, 0, 1)))
        here = np.clip(np.minimum(far * 8, 1 - far), 0, 1) * np.exp(-(aside**2) * 2) * much
        return old * (1 - here)[:, None] + rgb(colour) * here[:, None]
    return coat


def slots(colour, zones, rows, wide, only=None):
    """Long dark openings on its sides: (x, z, x, z)."""
    def coat(it, old):
        if not on(it, zones):
            return old
        hit = np.zeros(len(old), bool)
        for a, b, c, d in rows:
            dx, dy = c - a, d - b
            t = np.clip(((it.x - a) * dx + (it.z - b) * dy) / (dx * dx + dy * dy), 0, 1)
            hit |= np.hypot(it.x - a - t * dx, it.z - b - t * dy) < wide / 2 * (0.55 + 0.45 * np.sin(np.pi * np.clip(t, 0.1, 0.9)))
        if only:
            hit &= it.port == (only == "port")
        return laid(old, hit & (np.abs(it.ny) > 0.1), colour)
    return coat
