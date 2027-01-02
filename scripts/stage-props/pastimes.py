"""What else the tale of the boy who played games has of its own: a desk with a computer of the eighties, which plays a game of
discs that turn over (`discdesk`), and the book that this was learned from (`discbook`); a table to play pool on (`pooltable`);
and ten years of papers (`paperpile`). src/props/modelled/games.ts says when what goes."""
import math

from mathutils import Matrix, Vector

import chess
import kit
import measuring
from chess import Part, table
from kit import ball, block, boxy, lathe, rings, tube
from measuring import bar, disc, flat, move, sheet, turned

OWN = {
    "case": (0.80, 0.76, 0.66),
    "case-deep": (0.62, 0.58, 0.50),
    "key": (0.87, 0.84, 0.76),
    "key-grey": (0.63, 0.61, 0.57),
    "screen-night": (0.10, 0.12, 0.17),
    "screen-green": (0.28, 0.47, 0.38),
    "screen-line": (0.16, 0.28, 0.24),
    "disc-black": (0.09, 0.10, 0.12),
    "disc-white": (0.90, 0.90, 0.86),
    "felt": (0.33, 0.50, 0.41),
    "felt-deep": (0.24, 0.38, 0.31),
    "pool-red": (0.70, 0.27, 0.22),
    "pool-yellow": (0.85, 0.69, 0.36),
    "pool-black": (0.17, 0.17, 0.19),
    "leaf-white": (0.93, 0.91, 0.85),
    "leaf-old": (0.84, 0.78, 0.64),
    "folder-blue": (0.38, 0.47, 0.58),
    "folder-red": (0.62, 0.36, 0.30),
    "print": (0.42, 0.42, 0.44),
}
# The game as it stands when it is first seen, from above: Black to move, and to move again each time after that, as White
# can nowhere put a disc. (games.ts has the same, and knows the rules.)
GAME = ("BBBBBBBB", ".BBBBBBB", "W.WWBWBB", "WWWBWBBB", "WWBBWBBB", "WWBBBWWB", "WWWBWW.B", "BWWWWWW.")


def start():
    chess.start()
    kit.STUFFS.update({name: (rgb, 0.0) for name, rgb in OWN.items()})


# --- the desk ---
DESK = 0.72
SCREEN = (0.0, -0.028, DESK + 0.245)
CELL = 0.0232


def key(part, wide, deep, to, of):
    loops = [[(x * (wide / 2 - less), y * (deep / 2 - less), z) for x, y in ((1, 1), (-1, 1), (-1, -1), (1, -1))] for less, z in ((0, 0), (0.0035, 0.0065))]
    part.add(*rings(loops, False), of, to)


def discdesk():
    start()
    still, screen = Part("still"), Part("screen")
    table(still, 1.24, 0.66, DESK, "pine", "walnut")
    # The screen, on the lid of its own foot, and behind it the long back that such a one has.
    to = move(0, 0.10, DESK)
    still.add(*boxy([(0, 0.26, 0.24), (0.018, 0.27, 0.25), (0.030, 0.16, 0.16), (0.045, 0.16, 0.16)], r=0.02, seg=2), "case-deep", to)
    x, y, z = SCREEN
    face = move(x, 0, z) @ turned(90, "X")
    # (Before it, y as it is here goes up, and z towards whoever looks.)
    outer = kit.rounded(0.386, 0.318, 0.022, 3)
    inner = kit.rounded(0.292, 0.232, 0.026, 3)
    loops = [[(px, py, -0.10) for px, py in outer], [(px, py, 0.030) for px, py in outer], [(px * 0.985, py * 0.985, 0.040) for px, py in outer], [(px, py, 0.040) for px, py in inner], [(px * 0.97, py * 0.97, 0.026) for px, py in inner]]
    still.add(*rings(loops, True, False), "case", face)
    still.add(*boxy([(-0.30, 0.20, 0.17), (-0.24, 0.24, 0.21), (-0.10, 0.36, 0.29)], r=0.03, seg=2, high=False), "case-deep", face)
    for i in range(3):
        still.add(*lathe([(0.0065, 0), (0.0055, 0.007)], 8), "case-deep", face @ move(0.075 + 0.028 * i, -0.138, 0.040))
    wide = 0.285
    flat(screen, [(px * 0.975 + x, py * 0.975 + z) for px, py in inner], y + 0.0005, "screen-night")
    sheet(screen, y, "screen-green", x, 8 * CELL + 0.006, z - 4 * CELL - 0.003, z + 4 * CELL + 0.003)
    for i in range(9):
        k = (i - 4) * CELL
        bar(screen, (x + k, z - 4 * CELL), (x + k, z + 4 * CELL), 0.0011, y - 0.0004, "screen-line")
        bar(screen, (x - 4 * CELL, z + k), (x + 4 * CELL, z + k), 0.0011, y - 0.0004, "screen-line")
    white, later, places, empty = Part("white-0"), Part("later-0"), [], []
    disc(white, 0, 0, CELL * 0.415, 0, "disc-white", 16)
    disc(later, 0, 0, CELL * 0.415, 0, "disc-black", 16)
    for row, line in enumerate(GAME):
        for column, one in enumerate(line):
            px, pz = x + (column - 3.5) * CELL, z + (3.5 - row) * CELL
            if one == ".":
                empty.append(move(px, y - 0.0010, pz))
                continue
            disc(screen, px, pz, CELL * 0.415, y - 0.0010, "disc-black", 16)
            if one == "W":
                places.append(move(px, y - 0.0018, pz))
    # All of the computer is in its keyboard.
    keys = move(0, -0.185, DESK)
    side = [(-0.125, 0), (0.125, 0), (0.125, 0.056), (0.050, 0.052), (-0.125, 0.020)]
    k = 0.235
    still.add(*chess.outward(*rings([[(s * k, u, v) for u, v in side] for s in (-1, 1)])), "case", keys)
    slant = math.atan2(0.032, 0.175)
    top = keys @ move(0, -0.125, 0.020) @ Matrix.Rotation(slant, 4, "X")
    for row, (first, many, wide, of) in enumerate(((-0.165, 1, 0.215, "key"), (-0.205, 12, 0.0265, "key"), (-0.212, 12, 0.0265, "key"), (-0.218, 13, 0.0265, "key"), (-0.225, 13, 0.0265, "key"), (-0.225, 10, 0.0345, "key-grey"))):
        for i in range(many):
            edge = i in (0, many - 1) and many > 1
            key(still, wide * 0.88, 0.0225 if row < 5 else 0.013, top @ move(first + wide * (i + 0.5), 0.020 + 0.0258 * row), "key-grey" if edge else of)
    for i in range(3):
        key(still, 0.0235, 0.0225, top @ move(0.150 + 0.0265 * i, 0.020), "key-grey")
    # What it is steered with, and a disk or two.
    still.add(*boxy([(0, 0.062, 0.098), (0.018, 0.062, 0.098), (0.030, 0.048, 0.080)], r=0.012, seg=2), "case", move(0.335, -0.17, DESK) @ turned(-8))
    still.add(*tube([(0.335, -0.12, DESK + 0.008), (0.33, -0.02, DESK + 0.004), (0.24, 0.05, DESK + 0.004)], 0.0025, 4), "case-deep")
    for i, of in enumerate(("folder-blue", "folder-red", "enamel-shade")):
        still.add(*block((0.09, 0.094, 0.0035), (-0.46 + 0.012 * i, -0.10 + 0.01 * i, DESK + 0.0018 + 0.0036 * i)), of, move(-0.46, -0.10) @ turned(9 * i - 12) @ move(0.46, 0.10))
    measuring.done("discdesk", [still], [screen, white, later], far=0.05, least=0.64, more=[("white", places), ("later", empty)])


def discbook():
    """An open book with a picture of the game in it, and the game itself."""
    start()
    still, pages = Part("still"), Part("pages")
    table(still, 0.92, 0.52, DESK, "pine", "walnut")
    to = move(-0.205, -0.01, DESK) @ turned(3)
    still.add(*block((0.355, 0.248, 0.005), (0, 0, 0.0025)), "folder-blue", to)
    high = [(0.0, 0.010), (0.014, 0.021), (0.045, 0.0245), (0.095, 0.021), (0.145, 0.0145), (0.170, 0.011)]
    for s in (-1, 1):
        loop = [(s * u, v) for u, v in high] + [(s * 0.170, 0.005), (0, 0.005)]
        still.add(*chess.outward(*rings([[(u, y, v) for u, v in loop] for y in (-0.117, 0.117)])), "leaf-white", to)

    def on(u, w):
        a = abs(u)
        for (p, q), (r, t) in zip(high, high[1:]):
            if a <= r:
                return (u, w, q + (t - q) * (a - p) / (r - p) + 0.0006)

    def line(u, v, w, thick, of="print"):
        cuts = sorted({u, v, *(s * p for s in (-1, 1) for p, _ in high if u < s * p < v)})
        for a, b in zip(cuts, cuts[1:]):
            pages.add([on(a, w - thick / 2), on(b, w - thick / 2), on(b, w + thick / 2), on(a, w + thick / 2)], [(0, 1, 2, 3)], of, to)

    for i in range(13):
        line(0.022, 0.150 - 0.02 * (i % 4 == 3) - 0.03 * (i == 12), 0.092 - 0.0145 * i, 0.0030)
    for i in range(4):
        line(-0.150, -0.022 - 0.03 * (i == 3), 0.095 - 0.0145 * i, 0.0030)
    # (The page is all but flat where the picture is.)
    c = 0.0135
    for i in range(9):
        line(-0.086 - 4 * c, -0.086 + 4 * c, -0.028 + (i - 4) * c, 0.0010, "ink")
        u = -0.086 + (i - 4) * c
        pages.add([on(u - 0.0005, -0.028 - 4 * c), on(u + 0.0005, -0.028 - 4 * c), on(u + 0.0005, -0.028 + 4 * c), on(u - 0.0005, -0.028 + 4 * c)], [(0, 1, 2, 3)], "ink", to)
    for row, text in enumerate(GAME):
        for column, one in enumerate(text):
            if one != "B" or 1 < row < 6 and column > 5:
                continue
            u, w = -0.086 + (column - 3.5) * c, -0.028 + (3.5 - row) * c
            z = on(u, w)[2] + 0.0008
            pages.add([(u + 0.0052 * math.cos(math.pi * i / 5), w + 0.0052 * math.sin(math.pi * i / 5), z) for i in range(10)], [tuple(range(10))], "ink", to)
    # The game: discs that are black below and white above, or the other way round.
    at, c = move(0.215, 0.0, DESK) @ turned(-4), 0.0375
    still.add(*block((8 * c + 0.032, 8 * c + 0.032, 0.016), (0, 0, 0.008), 0.004), "pool-black", at)
    still.add([(sx * 4 * c, sy * 4 * c, 0.0166) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 1, 2, 3)], "felt", at)
    for i in range(1, 8):
        k = (i - 4) * c
        for a, b in (((k - 0.0008, -4 * c), (k + 0.0008, 4 * c)), ((-4 * c, k - 0.0008), (4 * c, k + 0.0008))):
            still.add([(a[0], a[1], 0.0170), (b[0], a[1], 0.0170), (b[0], b[1], 0.0170), (a[0], b[1], 0.0170)], [(0, 1, 2, 3)], "felt-deep", at)
    white, black = Part("white-0"), Part("black-0")
    places = {"W": [], "B": []}
    for part, over, under in ((white, "disc-white", "pool-black"), (black, "pool-black", "disc-white")):
        part.add(*lathe([(0.0150, 0), (0.0158, 0.0012), (0.0158, 0.0034)], 12, False, False), under)
        part.add(*lathe([(0.0158, 0.0034), (0.0158, 0.0056), (0.0148, 0.0068)], 12, False), over)
    for row, text in enumerate(GAME):
        for column, one in enumerate(text):
            if one != "." and not (row in (0, 1) and column in (0, 1, 6)):
                places[one].append(at @ move((column - 3.5) * c, (3.5 - row) * c, 0.0170))
    for face, of in zip(pages.faces, pages.stuffs):
        still.add([pages.places[i] for i in face], [tuple(range(len(face)))], of)
    measuring.done("discbook", [still, white, black], [], far=0.03, least=0.66, more=[("white", places["W"]), ("black", places["B"])])


# --- the pool table: what one plays on is so long and so wide, and the balls lie on it ---
LONG, WIDE, CLOTH = 1.86, 0.96, 0.80
ROUND = 0.029
# White, black, red and yellow. (games.ts has the first and the third go.)
BALLS = [("white", -0.30, -0.16), ("black", 0.10, 0.27), ("red", 0.42, 0.16), ("red", -0.62, 0.24), ("red", 0.70, -0.30), ("yellow", 0.02, -0.31), ("yellow", -0.20, 0.33), ("yellow", 0.66, 0.06), ("yellow", -0.74, -0.34)]


def pooltable():
    start()
    still = Part("still")
    still.add(*block((LONG + 0.10, WIDE + 0.10, 0.10), (0, 0, CLOTH - 0.052)), "walnut")
    still.add([(sx * (LONG / 2 + 0.02), sy * (WIDE / 2 + 0.02), CLOTH) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 1, 2, 3)], "felt")
    for sy in (-1, 1):
        still.add(*block((LONG + 0.30, 0.085, 0.075), (0, sy * (WIDE / 2 + 0.095), CLOTH + 0.012), 0.012), "walnut")
        for sx in (-1, 1):
            still.add(*block((LONG / 2 - 0.115, 0.055, 0.034), (sx * LONG / 4, sy * (WIDE / 2 + 0.028), CLOTH + 0.017), 0.008), "felt-deep")
    for sx in (-1, 1):
        still.add(*block((0.085, WIDE + 0.105, 0.075), (sx * (LONG / 2 + 0.107), 0, CLOTH + 0.012), 0.012), "walnut")
        still.add(*block((0.055, WIDE - 0.115, 0.034), (sx * (LONG / 2 + 0.028), 0, CLOTH + 0.017), 0.008), "felt-deep")
        for sy in (-1, 1):
            still.add(*lathe([(0.050, 0), (0.054, 0.05), (0.034, 0.09), (0.052, 0.22), (0.064, 0.52), (0.056, 0.60), (0.070, 0.72)], 10), "walnut", move(sx * (LONG / 2 - 0.10), sy * (WIDE / 2 - 0.06)))
    for x, y in [(sx * (LONG / 2 + 0.012), sy * (WIDE / 2 + 0.012)) for sx in (-1, 1) for sy in (-1, 1)] + [(0, sy * (WIDE / 2 + 0.032)) for sy in (-1, 1)]:
        still.add([(x + 0.052 * math.cos(math.pi * i / 8), y + 0.052 * math.sin(math.pi * i / 8), CLOTH + 0.0025) for i in range(16)], [tuple(range(16))], "pool-black")
    for x in (-0.62, -0.31, 0.31, 0.62):
        for sy in (-1, 1):
            still.add([(x + 0.007 * a, sy * (WIDE / 2 + 0.098) + 0.007 * b, CLOTH + 0.0505) for a, b in ((-1, 0), (0, -1), (1, 0), (0, 1))], [(0, 1, 2, 3)], "leaf-white")
    parts, more = [], []
    for of in ("white", "black", "red", "yellow"):
        part = Part(f"{of}-0")
        part.add(*ball(ROUND, n=14, m=8), "disc-white" if of == "white" else f"pool-{of}")
        parts.append(part)
        more.append((of, [move(x, y, CLOTH + ROUND) for name, x, y in BALLS if name == of]))
    # To one side of where it is put: whoever is at `floor-middle-beside` stands 0.95 m to the right of its middle mark,
    # and so at the end of the table and not in it (src/props/modelled/games.ts).
    aside = 0.42
    for place in still.places:
        place.x -= aside
    more = [(of, [move(-aside, 0, 0) @ at for at in places]) for of, places in more]
    measuring.done("pooltable", [still, *parts], [], far=0.12, least=0.62, more=more)


# --- the papers ---
def paperpile():
    """Two piles, side by side; the sheet that lies on top of the right one has on it what the rays left."""
    start()
    still, top = Part("still"), Part("top")
    leaves = ("leaf-white", "leaf-old", "leaf-white", "folder-blue", "leaf-white", "leaf-old", "leaf-white", "leaf-white", "folder-red", "leaf-old", "leaf-white", "leaf-white")
    highs = []
    for s in (-1, 1):
        z = 0.0
        for i, of in enumerate(leaves):
            of = leaves[(i * 5 + 3) % 12] if s < 0 else of
            folder = of.startswith("folder")
            high = 0.004 if folder else 0.008 + 0.006 * ((i * 7 + (s > 0) * 3) % 4) / 3 + 0.004
            size = (0.232, 0.312) if folder else (0.210, 0.297)
            still.add(*block((*size, high - 0.0006), (0, 0, high / 2)), of, move(s * 0.119 + 0.004 * math.sin(i * 2.3 + s), 0.005 * math.cos(i * 1.9), z) @ turned(3.0 * math.sin(i * 1.7 + 2 * s)))
            z += high
        highs.append(z)
    # (The left one is filled up: what is turned over comes to lie on it.)
    low, high = highs
    if high > low + 0.001:
        still.add(*block((0.210, 0.297, high - low), (-0.119, 0, (high + low) / 2)), "leaf-white")
    top.add(*block((0.210, 0.297, 0.0008), (0.110, 0, 0.0010)), "leaf-white")
    # Dots in rings, more of them further out, as crystals throw them.
    y0 = 0.045
    for ring in range(1, 7):
        for i in range(5 + 4 * ring):
            if (i * 7 + ring * 3) % 5 == 0:
                continue
            a = 2 * math.pi * (i + 0.37 * ring) / (5 + 4 * ring)
            r, k = 0.0132 * ring, 0.0011 + 0.0012 * ((i * 3 + ring) % 4) / 3
            top.add([(0.110 + r * math.cos(a) + k * math.cos(math.pi * j / 3), y0 + r * math.sin(a) + k * math.sin(math.pi * j / 3), 0.0018) for j in range(6)], [tuple(range(6))], "print")
    for i in range(5):
        wide = 0.150 - 0.035 * (i == 4)
        x, y = 0.035, -0.062 - 0.0135 * i
        top.add([(x, y - 0.0016, 0.0018), (x + wide, y - 0.0016, 0.0018), (x + wide, y + 0.0016, 0.0018), (x, y + 0.0016, 0.0018)], [(0, 1, 2, 3)], "print")
    for p in top.places:
        p.z += high
        p.x += 0.004
    measuring.done("paperpile", [still, top], [], far=0.02, least=0.70)
