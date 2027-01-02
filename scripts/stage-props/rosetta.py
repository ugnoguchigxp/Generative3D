"""The stone of Rosetta as large as it is (E. A. Wallis Budge, The Rosetta Stone, 1913: 3 feet 9 inches by 2 feet 4 1/2 by
11 inches), with as many lines of each writing as are left on it: 14 of pictures, 32 of the people's hand and 54 of Greek.
It stands on two beams of wood. A sheet of paper may lie on it, on which its lines come out the wrong way round. The lines are
parts of one small picture (./writing.ts); src/props/modelled/signs.ts says when what is seen."""
import math
import os
import sys

from mathutils import Matrix

import kit
from kit import Part, block
from pendulums import done
from signs import WRITING, joined, ribbon

kit.STUFFS.update({"granite": ((0.255, 0.247, 0.259), 0.0), "granite-side": ((0.36, 0.345, 0.35), 0.0), "granite-worn": ((0.44, 0.42, 0.42), 0.0)})
WIDE, HIGH, THICK = 0.757, 1.123, 0.284
# From its foot on the left round to the right and back: three of its corners have broken off.
EDGE = [(0.020, 0), (0.610, 0), (0.665, 0.030), (0.728, 0.105), (WIDE, 0.170), (0.752, 0.830), (0.655, 0.905), (0.585, 0.985), (0.480, 1.040),
        (0.375, 1.100), (0.270, HIGH), (0.185, 1.105), (0.120, 1.035), (0.040, 0.975), (0, 0.880), (0.003, 0.030)]
ROWS, POINTS, BLANK = WRITING["rows"], WRITING["points"], WRITING["blank"]
# From the top of the first line: how many there are of each, how high one is, and what is left free after them.
KINDS = (("pictures", 14, 0.0212, 0.016), ("people", 32, 0.0098, 0.014), ("greek", 54, 0.0080, 0))
TOP = 1.090
# Where the paper is in pieces.
CUTS = (-0.022, 0.24, 0.50, WIDE + 0.022)
#   lines that have the name of the king in them, as the picture's first line has it: over which piece, and where it begins
NAMES = {5: (1, 0.330), 7: (0, 0.115), 9: (2, 0.548), 11: (1, 0.312), 13: (0, 0.080)}


def edge_at(z, right):
    """How far to a side the stone goes at that height."""
    xs = []
    for (x0, z0), (x1, z1) in zip(EDGE, EDGE[1:] + EDGE[:1]):
        if z0 != z1 and min(z0, z1) <= z <= max(z0, z1):
            xs.append(x0 + (x1 - x0) * (z - z0) / (z1 - z0))
    return max(xs) if right else min(xs)


def lines(paper=False):
    """What is written, as pieces of the picture, by the piece of the paper that lies on them: (from x, to x, foot, head) on
    the stone and (u, u, v, v) in the picture. (No line goes on over a cut. On the paper several lines of pictures are one piece, too.)"""
    all_high = sum(high * many for high, many in ROWS.values()) + BLANK * len(ROWS)
    out, z, top = [[], [], []], TOP, 0
    for kind, many, each, free in KINDS:
        high, own = ROWS[kind]
        # (A point is as wide as it is high.)
        tile = POINTS * each / high
        # Several lines at once, but of the pictures one by one: each of those ends where the stone does.
        step = 1 if kind == "pictures" and not paper else own
        for i in range(0, many, step):
            now = min(step, many - i)
            low = z - now * each
            left = max(edge_at(z, False), edge_at(low, False)) + 0.014
            right = min(edge_at(z, True), edge_at(low, True)) - 0.014
            for k, (cut, end) in enumerate(zip(CUTS, CUTS[1:])):
                a, b = max(cut, left), min(end, right)
                if b - a < 0.02:
                    continue
                named = kind == "pictures" and not paper and NAMES.get(i, (None,))[0] == k
                # (The name is in the first line of the picture: the others come from the two after it.)
                row = 0 if named or paper or kind != "pictures" else 1 + (i + k) % 2
                if named:
                    u0 = WRITING["ring"][0] / POINTS - (NAMES[i][1] - a) / tile
                else:
                    u0 = ((i * 0.37 + k * 0.29) % 1) * (1 - (b - a) / tile)
                    # (A Greek letter is nine points wide, and begins where one does.)
                    u0 = (3 + 9 * int((u0 * POINTS - 3) / 9)) / POINTS if kind == "greek" and u0 * POINTS > 3 else u0
                v0, v1 = (1 - (top + (row + it) * high) / all_high for it in (0, now))
                out[k].append((a, b, low, z, u0, u0 + (b - a) / tile, v1, v0))
            z = low
        z -= free
        top += high * own + BLANK
    return out


def written(part, y, k, mirrored=False):
    """`mirrored`: as it is on the paper, whose own side looks the other way."""
    for a, b, low, top, u0, u1, v0, v1 in lines(mirrored)[k]:
        places = [(a - WIDE / 2, y, low), (b - WIDE / 2, y, low), (b - WIDE / 2, y, top), (a - WIDE / 2, y, top)]
        part.add(places, [(3, 2, 1, 0)] if mirrored else [(0, 1, 2, 3)], "print", uv=(lambda uv: uv[::-1] if mirrored else uv)([(u0, v0), (u1, v0), (u1, v1), (u0, v1)]))


def rosetta():
    kit.fresh()
    kit.picture("print", os.path.join(sys.argv[sys.argv.index("--") + 1], "rosetta.png"))
    stone, frame, words, lit = Part("still"), Part("frame"), Part("words"), Part("lit")
    n = len(EDGE)
    # Its face is smooth; behind that it is as it broke.
    loops = [[(x - WIDE / 2, 0, z) for x, z in EDGE]]
    for y, less, rough in ((0.012, -0.004, 0.0), (0.16, 0.004, 0.012), (THICK, 0.045, 0.016)):
        loops.append([(x - WIDE / 2 + (WIDE / 2 - x) * less * 2 + rough * math.sin(i * 5.1), y, max(0, z + (HIGH / 2 - z) * less * 2 + (rough * math.cos(i * 3.7) if z > 0.2 else 0))) for i, (x, z) in enumerate(EDGE)])
    # (Nothing of it is larger than it is.)
    loops[1] = [(x, 0.012, z) for x, _, z in loops[0]]
    places = [p for loop in loops for p in loop]
    stone.add(places, [tuple(range(n))], "granite")
    for k in range(3):
        faces = [(k * n + i, (k + 1) * n + i, (k + 1) * n + (i + 1) % n, k * n + (i + 1) % n) for i in range(n)]
        stone.add(places, faces, "granite-worn" if k == 0 else "granite-side")
    stone.add(places, [tuple(range(4 * n - 1, 3 * n - 1, -1))], "granite-side")
    for k in range(3):
        written(words, -0.0016, k)
    # A ring of light round each name of the king that is written there.
    each, high = KINDS[0][2], ROWS["pictures"][0]
    first, last = WRITING["ring"]
    for i, (_, x) in NAMES.items():
        w, z = (last - first) * each / high, TOP - (i + 1) * each
        ribbon(lit, [(x - WIDE / 2 - 0.002 + w / 2 + a, z + each / 2 + b) for a, b in kit.rounded(w + 0.006, each + 0.003, 0.0105, 2)], 0.0036, "glow-ring", (0, 0), 1, -0.0034, closed=True)
    # The paper, in three pieces that hang together: it is taken off from the right.
    sheet = [Part(f"sheet-{i}") for i in range(3)]
    prints = [Part(f"print-{i}") for i in range(3)]
    for k, (part, own, a, b) in enumerate(zip(sheet, prints, CUTS, CUTS[1:])):
        x0, x1, z0, z1 = a - WIDE / 2, b - WIDE / 2, 0.012, HIGH + 0.012
        front = [(x0, -0.0062, z0), (x1, -0.0062, z0), (x1, -0.0062, z1), (x0, -0.0062, z1)]
        part.add(front, [(0, 1, 2, 3)], "paper")
        part.add([(x, -0.0056, z) for x, _, z in front], [(3, 2, 1, 0)], "paper")
        # What the ink of the stone has left on it.
        inked = [(x - WIDE / 2, z) for x, z in EDGE]
        inked = clipped(clipped(inked, x0, 1), x1, -1)
        part.add([(x, -0.0048, z) for x, z in inked], [tuple(range(len(inked) - 1, -1, -1))], "granite")
        written(own, -0.0040, k, True)
    # What it stands on, and what keeps it from behind.
    for s in (-1, 1):
        x = s * 0.27
        frame.add(*block((0.09, 0.66, 0.066), (x, 0.13, 0.033)), "pine")
        frame.add(*block((0.06, 0.045, 0.86), (x, 0.315, 0.49)), "pine")
    objects = done("rosetta", [stone, frame], [lit], far=0.12)
    papers = done("rosetta", [], sheet)
    drawn = [it.built(100) for it in [words, *prints]]
    # (What has no colour on its corners would be black: these are white, and the picture is as it is.)
    kit.opened(drawn, far=0.0001, least=1.0)
    for it in objects + papers + drawn:
        if it.name != "frame":
            it.matrix_world = Matrix.Translation((0, 0, 0.066))
    joined(objects[0], objects.pop(1))
    kit.told("rosetta", objects + papers + drawn, "rosetta")


def stonecopy():
    """What a scholar has of the stone: lines of its pictures on one sheet, and of its Greek on another beside it, pale on
    the ink as they come off it. They lie; what is up on them is away from who reads."""
    kit.fresh()
    kit.picture("print", os.path.join(sys.argv[sys.argv.index("--") + 1], "rosetta.png"))
    still, words = Part("still"), Part("words")
    wide, high, edge = 0.34, 0.46, 0.018
    to = Matrix.Translation((0, -high / 2, 0.004)) @ Matrix.Rotation(-math.pi / 2, 4, "X")
    all_high = sum(high * many for high, many in ROWS.values()) + BLANK * len(ROWS)
    for x0, kind, each in ((-0.355, "pictures", 0.047), (0.015, "greek", 0.0212)):
        still.add(*block((wide, high, 0.004), (x0 + wide / 2, 0, 0.002)), "paper")
        own, many = ROWS[kind]
        top = sum(ROWS[it][0] * ROWS[it][1] + BLANK for it in list(ROWS)[: list(ROWS).index(kind)])
        a, b, lines = x0 + edge, x0 + wide - edge, int((high - 2 * edge) / each)
        across = (b - a) * own / each / POINTS
        first = high - edge - (high - 2 * edge - lines * each) / 2
        dark = [(a, -0.0004, edge), (b, -0.0004, edge), (b, -0.0004, high - edge), (a, -0.0004, high - edge)]
        still.add(dark, [(0, 1, 2, 3)], "granite", to)
        for i in range(lines):
            z = first - i * each
            # (Of the pictures it is the name in its ring that is seen, in the third line.)
            row = (1, 2, 0, 1, 2)[i % 5] if kind == "pictures" else i % many
            u = 0.22 if row == 0 and kind == "pictures" else (i * 0.37 + 0.11) % 1 * (1 - across)
            # (A Greek letter is nine points wide, and begins where one does.)
            u = (3 + 9 * int((u * POINTS - 3) / 9)) / POINTS if kind == "greek" and u * POINTS > 3 else u
            v0, v1 = (1 - (top + (row + it) * own) / all_high for it in (0, 1))
            words.add([(a, -0.0010, z - each), (b, -0.0010, z - each), (b, -0.0010, z), (a, -0.0010, z)], [(0, 1, 2, 3)], "print", to, [(u, v1), (u + across, v1), (u + across, v0), (u, v0)])
    objects = done("stonecopy", [still], [], far=0.01, least=1.0)
    drawn = [words.built(100)]
    kit.opened(drawn, far=0.0001, least=1.0)
    kit.told("stonecopy", objects + drawn, "stonecopy")


def clipped(places, x, side):
    """What of an outline is to the right (1) or to the left (-1) of x."""
    out = []
    for a, b in zip(places, places[1:] + places[:1]):
        for_a, for_b = (a[0] - x) * side >= 0, (b[0] - x) * side >= 0
        if for_a:
            out.append(a)
        if for_a != for_b:
            t = (x - a[0]) / (b[0] - a[0])
            out.append((x, a[1] + (b[1] - a[1]) * t))
    return out
