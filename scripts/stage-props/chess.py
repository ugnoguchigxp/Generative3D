"""Chess for the tale of the boy who played games: one game on a table of its own, near its end or before its beginning
(`chessgame`), and a hall full of them (`chessrows`). Whoever looks at the game sits where Black does, on the side of -y.
src/props/modelled/games.ts says what goes when, and has the same squares."""
import math

from mathutils import Vector

import kit
import measuring
from kit import ball, block, boxy, lathe, rings, tube
from measuring import bar, disc, flat, move, turned

OWN = {
    "ivory": (0.88, 0.81, 0.67),
    "ebony": (0.27, 0.22, 0.21),
    "square-pale": (0.80, 0.69, 0.52),
    "square-dark": (0.52, 0.37, 0.27),
    "oak": (0.58, 0.45, 0.33),
    "oak-deep": (0.42, 0.31, 0.23),
    "shut-red": (0.60, 0.28, 0.23),
    "way-red": (0.76, 0.49, 0.37),
    "home-gold": (0.84, 0.71, 0.45),
}
# A square of the board, and how high its face lies.
SQUARE, FACE = 0.05, 0.76
BOARD = 0.436


class Part(kit.Part):
    """What is turned or has its edges taken off is smooth over those: half the corners, and it is drawn as round as it is."""

    def built(self, angle=40):
        return super().built(max(angle, 72))


def start():
    measuring.fresh()
    kit.STUFFS.update({name: (rgb, 0.0) for name, rgb in OWN.items()})


def spot(square):
    """Its eighth row is the nearest to whoever looks, and its first file is on their right."""
    return (3.5 - "abcdefgh".index(square[0])) * SQUARE, (4.5 - int(square[1])) * SQUARE


def outward(places, faces):
    """Turned inside out if that is how it came."""
    much = 0.0
    for face in faces:
        a = Vector(places[face[0]])
        for i in range(1, len(face) - 1):
            much += a.dot(Vector(places[face[i]]).cross(Vector(places[face[i + 1]])))
    return places, faces if much > 0 else [tuple(reversed(face)) for face in faces]


# --- the pieces, their foot at z = 0; whose look has a way look at -y ---
HORSE = [(-9.5, 13), (-12, 24), (-10, 38), (-5.5, 48), (-1.5, 57), (2, 51), (8, 46.5), (16.5, 37), (16, 31.5), (11, 29.5), (5.5, 32.5), (4.5, 27), (9, 19), (9.5, 13)]


def piece(kind, of, n=12):
    made = Part(f"{kind}-{of}")
    foot = {"king": 0.019, "queen": 0.018, "bishop": 0.0155, "knight": 0.0158, "rook": 0.0155, "pawn": 0.0138}[kind]
    low = [(foot, 0.0), (foot, 0.0055), (foot * 0.80, 0.0105)]
    rows = {
        "king": [(0.0098, 0.021), (0.0073, 0.046), (0.0084, 0.058), (0.0134, 0.0615), (0.0084, 0.066), (0.0126, 0.081), (0.0055, 0.085)],
        "queen": [(0.0094, 0.021), (0.0070, 0.044), (0.0080, 0.055), (0.0126, 0.0585), (0.0078, 0.063), (0.0134, 0.0755), (0.0098, 0.0775), (0.0040, 0.080)],
        "bishop": [(0.0080, 0.019), (0.0058, 0.038), (0.0106, 0.0435), (0.0066, 0.0465), (0.0096, 0.055), (0.0062, 0.0635), (0.0015, 0.068)],
        "rook": [(0.0100, 0.017), (0.0092, 0.034), (0.0126, 0.0385), (0.0126, 0.0445)],
        "pawn": [(0.0070, 0.016), (0.0050, 0.028), (0.0094, 0.0315), (0.0046, 0.0335)],
        "knight": [(0.0124, 0.0135)],
    }[kind]
    made.add(*lathe(low + rows, n), of)
    if kind == "king":
        made.add(*block((0.0042, 0.0036, 0.0145), (0, 0, 0.0912)), of)
        made.add(*block((0.0118, 0.0036, 0.0040), (0, 0, 0.0925)), of)
    elif kind == "queen":
        made.add(*ball(0.0044, (0, 0, 0.0825), n=8, m=5), of)
    elif kind == "bishop":
        made.add(*ball(0.0028, (0, 0, 0.0685), n=6, m=4), of)
    elif kind == "pawn":
        made.add(*ball(0.0092, (0, 0, 0.0405), n=10, m=6), of)
    elif kind == "rook":
        for i in range(5):
            made.add(*block((0.0072, 0.0040, 0.0068), (0, -0.0104, 0.0478)), of, turned(72 * i))
    else:
        side = [(v / 1000, u / 1000) for u, v in HORSE]
        middle = (sum(z for z, _ in side) / len(side), sum(u for _, u in side) / len(side))
        loops = []
        for x, much in ((-0.0076, 0.80), (-0.0052, 1.0), (0.0052, 1.0), (0.0076, 0.80)):
            loops.append([(x, -(middle[1] + (u - middle[1]) * much), middle[0] + (z - middle[0]) * much) for z, u in side])
        made.add(*outward(*rings(loops)), of)
    return made


# --- the table, the board and the clock ---
def table(part, wide, deep, high, top="oak", leg="oak-deep"):
    part.add(*block((wide, deep, 0.032), (0, 0, high - 0.016), 0.006), top)
    part.add(*block((wide - 0.10, deep - 0.10, 0.07), (0, 0, high - 0.066)), leg)
    for x in (-1, 1):
        for y in (-1, 1):
            part.add(*boxy([(0, 0.036, 0.036), (high - 0.03, 0.052, 0.052)], r=0.001, seg=0), leg, move(x * (wide / 2 - 0.075), y * (deep / 2 - 0.075)))


def board(part, face):
    part.add(*block((BOARD, BOARD, 0.0172), (0, 0, face - 0.0094), 0.003), "walnut")
    k = 4 * SQUARE
    part.add([(-k, -k, face - 0.0005), (k, -k, face - 0.0005), (k, k, face - 0.0005), (-k, k, face - 0.0005)], [(0, 1, 2, 3)], "square-pale")
    darks(part, face)


def darks(part, face, to=None):
    k = SQUARE / 2
    for column, f in enumerate("abcdefgh"):
        for r in range(1, 9):
            if (column + r) % 2:
                x, y = spot(f"{f}{r}")
                part.add([(x - k, y - k, face), (x + k, y - k, face), (x + k, y + k, face), (x - k, y + k, face)], [(0, 1, 2, 3)], "square-dark", to)


def clock(part, to, plain=False):
    """Two clocks in one case; whoever has moved presses the knob on their side, and the other's begins to run."""
    part.add(*block((0.205, 0.052, 0.112), (0, 0, 0.060), 0.007), "walnut", to)
    for s, down in ((-1, 0.0), (1, 0.007)):
        part.add(*lathe([(0.009, 0), (0.009, 0.016 - down)], 8), "brass", to @ move(s * 0.062, 0, 0.115))
        if plain:
            continue
        part.add(*lathe([(0.044, 0), (0.044, 0.004), (0.039, 0.004)], 16, False), "brass", to @ move(s * 0.050, -0.026, 0.060) @ turned(90, "X"))
        dial = Part("dial")
        disc(dial, s * 0.050, 0.060, 0.039, -0.0302, "white", 16)
        for hour in range(0, 12, 3):
            a = math.radians(30 * hour)
            c, k = math.sin(a), math.cos(a)
            bar(dial, (s * 0.050 + 0.031 * c, 0.060 + 0.031 * k), (s * 0.050 + 0.036 * c, 0.060 + 0.036 * k), 0.0026, -0.0306, "ink")
        for a, long, wide in ((150 if s < 0 else 166, 0.019, 0.0042), (312 if s < 0 else 204, 0.029, 0.0030)):
            a = math.radians(a)
            bar(dial, (s * 0.050, 0.060), (s * 0.050 + long * math.sin(a), 0.060 + long * math.cos(a)), wide, -0.0310, "ink")
        for face, of in zip(dial.faces, dial.stuffs):
            part.add([dial.places[i] for i in face], [tuple(range(len(face)))], of, to)
    for x in (-0.08, 0.08):
        part.add(*block((0.018, 0.058, 0.006), (x, 0, 0.003)), "ebony", to)


# --- the one game ---
def scene(name, solid, pictures, more):
    measuring.done(name, solid, pictures, far=0.03, least=0.66, more=more)


def game():
    """The table, the board and the clock, which are there in either."""
    still, beside = Part("still"), Part("clock")
    table(still, 0.92, 0.84, FACE - 0.018)
    board(still, FACE)
    clock(beside, move(0.345, 0.0, FACE - 0.018) @ turned(-62))
    return still, beside


def on(square, turn=0):
    x, y = spot(square)
    return move(x, y, FACE) @ turned(turn)


# What was taken in ten hours, where it was put down: what Black has lost lies on the far side, and what White has on the near one.
def aside(first, many, near):
    return [move(-0.268 - 0.036 * ((i + first) % 3) - 0.004 * math.sin(7 * i), (0.055 + 0.037 * ((i + first) // 3) + 0.003 * math.cos(5 * i)) * (-1 if near else 1), FACE - 0.018) @ turned(47 * i) for i in range(many)]


def ending():
    """Six pieces: Black has a king and a queen; White a king, a rook, a bishop and a knight."""
    start()
    still, beside = game()
    # (First where it stands on the board, if it does, and then where those lie that are lost.)
    parts = [
        ("black-king", piece("king", "ebony", 16), [on("h8")]),
        ("black-queen", piece("queen", "ebony", 10), [on("h5")]),
        ("white-king", piece("king", "ivory", 10), [on("c1")]),
        ("white-rook", piece("rook", "ivory", 9), [on("g7"), *aside(8, 1, True)]),
        ("white-bishop", piece("bishop", "ivory", 9), [on("b2")]),
        ("white-knight", piece("knight", "ivory", 9), [on("e3", 68)]),
        ("white-pawn", piece("pawn", "ivory", 8), aside(0, 8, True)),
        ("black-pawn", piece("pawn", "ebony", 8), aside(0, 8, False)),
        ("black-rook", piece("rook", "ebony", 9), aside(8, 2, False)),
        ("black-knight", piece("knight", "ebony", 9), aside(10, 2, False)),
        ("black-bishop", piece("bishop", "ebony", 9), aside(12, 2, False)),
    ]
    for name, part, _ in parts:
        part.name = f"{name}-0"
    # Where the black king may not go, and what sees that place (the rook that stands on g7 itself has the bishop behind it); he stays where he is.
    marks, squares = [], []
    k = SQUARE / 2 - 0.0015
    red = Part("shut-0")
    red.add([(-k, -k, 0.0012), (k, -k, 0.0012), (k, k, 0.0012), (-k, k, 0.0012)], [(0, 1, 2, 3)], "shut-red")
    for square, by in (("g8", "g7"), ("h7", "g7"), ("g7", "b2")):
        x, y = spot(square)
        squares.append(on(square))
        way = Part(f"way-{square}")
        u, v = spot(by)
        a, b = Vector((u, v)), Vector((x, y))
        to = (b - a).normalized()
        side = Vector((-to.y, to.x)) * 0.0038
        way.add([(*(a - side), FACE + 0.0026), (*(b - side), FACE + 0.0026), (*(b + side), FACE + 0.0026), (*(a + side), FACE + 0.0026)], [(0, 1, 2, 3)], "way-red")
        marks.append(way)
    x, y = spot("h8")
    home = Part("home")
    home.add([(x + 0.0245 * math.cos(math.pi * i / 14), y + 0.0245 * math.sin(math.pi * i / 14), FACE + 0.0012) for i in range(28)], [tuple(range(28))], "home-gold")
    scene("chessgame-ending", [still, beside, *(part for _, part, _ in parts)], [red, *marks, home], [("shut", squares), *((name, places) for name, _, places in parts)])


def opening():
    """Before the first move."""
    start()
    still, beside = game()
    more, solid = [], [still, beside]
    for of, front, back, turn in (("ivory", 2, 1, 0), ("ebony", 7, 8, 180)):
        for kind, files, row in (("pawn", "abcdefgh", front), ("rook", "ah", back), ("knight", "bg", back), ("bishop", "cf", back), ("queen", "d", back), ("king", "e", back)):
            part = piece(kind, of, 9)
            part.name = f"{of}-{kind}-0"
            solid.append(part)
            more.append((f"{of}-{kind}", [on(f"{f}{row}", turn + (58 if f == "b" else -58 if kind == "knight" else 0)) for f in files]))
    scene("chessgame-opening", solid, [], more)


# --- the hall ---
# Boards beside each other on one table; tables one behind the other; and how far to either side of the aisle one begins.
SEATS, APART = 3, 1.02
ROWS, PITCH = 5, 1.72
AISLE = 0.85
TOP = 0.74
GAMES = (
    # What stands on the boards of a table by now: white and black, as squares.
    ("a1 e1 g1 f2 g2 h2 c3 e4 d5 b3", "g8 f8 a8 f7 g7 h7 c7 e5 d6 b6 a5"),
    ("g1 d1 f1 a2 b2 f2 g2 h2 c4 e3 f3", "c8 d8 h8 a7 b7 c7 e6 g6 h5 f5"),
    ("b1 d1 e2 a3 b2 g4 h4 f3 c3 d4", "e8 a8 g8 b7 f7 g7 d7 e6 c5 a6"),
)


def small(part, square, of, to):
    x, y = spot(square)
    first = square in ("g1", "b1", "g8", "c8", "e8")
    high = 0.082 if first else 0.040 if square[1] in "234567" else 0.058
    part.add(*lathe([(0.0135, 0), (0.0055, high * 0.62), (0.0088, high * 0.78), (0.003, high)], 5, False), of, to @ move(x, y))


def tables():
    part = Part("tables-0")
    long = SEATS * APART
    part.add(*block((long, 0.74, 0.03), (0, 0, TOP - 0.015), 0.006), "oak")
    for s in (-1, 1):
        for x in (-long / 2 + 0.10, long / 2 - 0.10):
            part.add(*block((0.045, 0.045, TOP - 0.03), (x, s * 0.29, (TOP - 0.03) / 2)), "oak-deep")
        part.add(*block((long - 0.2, 0.02, 0.07), (0, s * 0.30, TOP - 0.065)), "oak-deep")
    for i, (white, black) in enumerate(GAMES):
        to = move((i - (SEATS - 1) / 2) * APART, 0, TOP)
        part.add(*block((BOARD, BOARD, 0.014), (0, 0, 0.007), 0.002), "walnut", to)
        part.add([(sx * 0.2, sy * 0.2, 0.0152) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 1, 2, 3)], "square-pale", to)
        darks(part, 0.0162, to)
        for squares, of in ((white, "ivory"), (black, "ebony")):
            for square in squares.split():
                small(part, square, of, to @ move(0, 0, 0.0162))
        clock(part, to @ move(0.335, 0, 0) @ turned(-90), True)
        part.add(*block((0.15, 0.21, 0.003), (-0.33, -0.17, 0.0015)), "white", to @ turned(6))
        part.add(*block((0.15, 0.21, 0.003), (0.33, 0.19, 0.0015)), "white", to @ turned(-5))
        for s in (-1, 1):
            seat = to @ move(0, 0, -TOP) @ turned(0 if s < 0 else 180) @ move(0, -0.60)
            part.add(*block((0.40, 0.38, 0.035), (0, 0, 0.44), 0.01), "oak-deep", seat)
            part.add(*block((0.38, 0.025, 0.20), (0, -0.19, 0.76), 0.008), "oak-deep", seat)
            for x in (-0.17, 0.17):
                part.add(*tube([(x, -0.17, 0), (x, -0.185, 0.86)], 0.016, 4), "oak-deep", seat)
                part.add(*tube([(x, 0.16, 0), (x, 0.16, 0.43)], 0.016, 4), "oak-deep", seat)
    return part


def rows():
    start()
    long = SEATS * APART
    spots = [move(s * (AISLE + long / 2), (k - (ROWS - 1) / 2) * PITCH) @ turned(0 if (k + (s > 0)) % 2 else 180) for k in range(ROWS) for s in (-1, 1)]
    measuring.done("chessrows", [tables()], [], far=0.10, least=0.62, more=[("tables", spots)])
