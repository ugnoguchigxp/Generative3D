"""What the tale of the machine that takes itself for a person has: what is asked and answered in letters alone (`typedslip`),
a game on the paper of a school desk (`gridgame`), a machine that goes along squares (`squaretape`), the cipher machine
(`enigmabox`), a word laid under a cipher (`cribslide`), the machine that tried its settings (`bombewall`) and what it strikes
out (`sievegrid`), a bicycle's chain and its turns (`chaincount`), the first machine that kept its orders in itself
(`tubemachine`), a newspaper (`newssheet`), the game of three people in two rooms (`gamerooms`), a contest and a race (`fairrace`), a
hundred squares (`hundredsquares`), two talks side by side (`chatpair`), a machine that foretells and one that does the
opposite (`foretold`), ships on a chart (`seachart`) and a microphone (`tablemic`). src/props/modelled/turing.ts says when what goes."""
from math import cos, pi, sin
from random import Random

import kit
from blank_place import start as begun
from kit import Matrix, Part, Vector, block, lathe, tube
from measuring import arc, bar, disc, done, flat, move, stroke, turned
from mendeleev import LETTERS, box, frame, rect

MADE = ("typedslip", "gridgame", "squaretape", "enigmabox", "cribslide", "bombewall", "sievegrid", "chaincount", "tubemachine",
        "newssheet", "gamerooms", "fairrace", "hundredsquares", "chatpair", "foretold", "seachart", "tablemic")
# (What others have drawn already stays as they drew it.)
for sign, lines in {
    "+": [[(.02, .5), (.58, .5)], [(.30, .22), (.30, .78)]],
    "=": [[(.04, .36), (.56, .36)], [(.04, .64), (.56, .64)]],
    "/": [[(.08, 0), (.52, 1)]],
    "B": [[(.05, 0), (.05, 1), (.36, 1), (.52, .88), (.52, .66), (.38, .54), (.05, .54)], [(.38, .54), (.57, .40), (.57, .14), (.38, 0), (.05, 0)]],
    "D": [[(.05, 0), (.05, 1), (.32, 1), (.57, .76), (.57, .24), (.32, 0), (.05, 0)]],
    "E": [[(.55, 1), (.05, 1), (.05, 0), (.55, 0)], [(.05, .52), (.46, .52)]],
    "F": [[(.55, 1), (.05, 1), (.05, 0)], [(.05, .52), (.46, .52)]],
    "H": [[(.04, 0), (.04, 1)], [(.56, 0), (.56, 1)], [(.04, .5), (.56, .5)]],
    "I": [[(.30, 0), (.30, 1)]],
    "J": [[(.48, 1), (.48, .22), (.36, .03), (.18, .03), (.06, .20)]],
    "L": [[(.05, 1), (.05, 0), (.55, 0)]],
    "O": [[(.30 + .28 * cos(a * pi / 6), .5 + .5 * sin(a * pi / 6)) for a in range(13)]],
    "Q": [[(.30 + .28 * cos(a * pi / 6), .5 + .5 * sin(a * pi / 6)) for a in range(13)], [(.36, .26), (.60, -.04)]],
    "T": [[(.02, 1), (.58, 1)], [(.30, 1), (.30, 0)]],
    "U": [[(.04, 1), (.04, .22), (.18, .02), (.42, .02), (.56, .22), (.56, 1)]],
    "V": [[(.02, 1), (.30, 0), (.58, 1)]],
    "W": [[(-.08, 1), (.10, 0), (.30, .70), (.50, 0), (.68, 1)]],
    "X": [[(.03, 0), (.57, 1)], [(.03, 1), (.57, 0)]],
    "Y": [[(.02, 1), (.30, .48), (.58, 1)], [(.30, .48), (.30, 0)]],
}.items():
    LETTERS.setdefault(sign, lines)


def start():
    p = begun()
    kit.STUFFS.update({name: (rgb, 0.) for name, rgb in {
        "slip": (.93, .89, .79), "slip-edge": (.80, .73, .60), "typed": (.22, .22, .27), "cell": (.86, .81, .68), "cell-line": (.52, .52, .50),
        "gone": (.17, .22, .26), "miss": (.76, .34, .29), "fits": (.93, .72, .38), "right": (.32, .55, .50), "head": (.40, .47, .50),
        "head-deep": (.27, .33, .36), "head-lit": (.56, .63, .64), "wall-x": (.33, .42, .46), "wall-y": (.42, .38, .46), "wall-c": (.44, .42, .36),
        "skin-one": (.82, .66, .55), "skin-two": (.76, .59, .47), "hair-one": (.28, .21, .18), "hair-two": (.46, .29, .20), "coat": (.36, .43, .51),
        "dress": (.60, .40, .39), "shirt": (.49, .55, .43), "cream": (.95, .91, .80), "board-oak": (.52, .38, .26), "oak-dark": (.36, .26, .19),
        "oak-lit": (.62, .47, .32), "case-black": (.17, .17, .18), "lamp-off": (.45, .43, .37), "lamp-ring": (.29, .28, .27), "key-ring": (.62, .61, .58),
        "drum-red": (.55, .27, .22), "drum-tan": (.67, .54, .36), "drum-moss": (.38, .43, .33), "drum-mark": (.93, .87, .70), "bronze": (.38, .32, .26),
        "rack": (.38, .41, .42), "rack-deep": (.25, .27, .29), "valve": (.74, .60, .42), "panel": (.50, .53, .53), "tube-dark": (.09, .15, .14),
        "newsprint": (.85, .82, .74), "news-grey": (.60, .58, .54), "sky-pale": (.52, .62, .66), "track": (.58, .38, .31), "grass-low": (.42, .49, .36),
    }.items()})
    return p


# --- what is drawn more than once ---


def text(p, s, x, z, high, y, of):
    """Letters around a middle, as mendeleev.py sets them; but where a line turns back sharply (M, N, V, W, Z) a new one
    begins, for a stroke grows thin on its way to such a turn."""
    widths = [.39 if sign in "il." else .84 for sign in s]
    x -= (sum(widths) - .22) * high / 2
    for sign, w in zip(s, widths):
        if sign == ".":
            disc(p, x + .075 * high, z - .43 * high, high * .09, y, of, 8)
        for line in () if sign == "." else LETTERS[sign]:
            at = [Vector((x + a * high, z + (b - .5) * high)) for a, b in line]
            cuts = [i for i in range(1, len(at) - 1) if (at[i] - at[i - 1]).dot(at[i + 1] - at[i]) < 0]
            for a, b in zip([0, *cuts], [*cuts, len(at) - 1]):
                stroke(p, at[a:b + 1], high * .115, y, of)
        x += w * high


def laid(part, high):
    """What was drawn upright lies on a table that is so high, its foot towards those who watch."""
    part.places = [Matrix.Translation((0, 0, high)) @ Matrix.Rotation(-pi / 2, 4, "X") @ q for q in part.places]


def lit(name, rgb):
    """What gives a light of its own although light falls on the rest of its model."""
    kit.STUFFS[name] = (rgb, 0.)
    return name


def person(p, x, z, high, y, coat="coat", hair="hair-one", skin="skin-one", long=False):
    """Head and shoulders, from the front; its foot is at z."""
    k = high
    if long:
        flat(p, [(x + a * k, z + b * k) for a, b in ((-.27, .36), (.27, .36), (.29, .74), (.19, .96), (0, 1.02), (-.19, .96), (-.29, .74))], y + .004, hair)
    flat(p, [(x + a * k, z + b * k) for a, b in ((-.42, 0), (.42, 0), (.39, .24), (.24, .37), (-.24, .37), (-.39, .24))], y, coat)
    flat(p, [(x + a * k, z + b * k) for a, b in ((-.09, .30), (0, .24), (.09, .30), (.09, .46), (-.09, .46))], y - .002, skin)
    disc(p, x, z + .66 * k, .215 * k, y - .004, skin, 16, 1.12)
    if long:
        flat(p, [(x + a * k, z + b * k) for a, b in ((-.235, .66), (-.10, .80), (.10, .84), (.235, .66), (.235, .80), (.16, .93), (0, .965), (-.16, .93), (-.235, .80))], y - .006, hair)
    else:
        flat(p, [(x + a * k, z + b * k) for a, b in ((-.235, .68), (-.17, .78), (.04, .80), (.19, .77), (.235, .68), (.225, .86), (.10, .96), (-.08, .97), (-.21, .87))], y - .006, hair)


def engine(p, x, z, high, y, of="head"):
    """A cupboard of a machine, from the front: two reels, lamps and a slit for paper; nothing of a face."""
    k = high
    rect(p, x, z + .5 * k, .74 * k, k, y, "head-deep", .05 * k)
    rect(p, x, z + .5 * k, .68 * k, .94 * k, y - .002, of, .04 * k)
    for s in (-1, 1):
        disc(p, x + s * .165 * k, z + .73 * k, .125 * k, y - .004, "head-deep", 14)
        disc(p, x + s * .165 * k, z + .73 * k, .045 * k, y - .006, "head-lit", 8)
    rect(p, x, z + .455 * k, .52 * k, .10 * k, y - .004, "head-deep")
    for i in range(5):
        disc(p, x + (i - 2) * .095 * k, z + .455 * k, .026 * k, y - .006, "honey" if i in (0, 3) else "head-lit", 6)
    rect(p, x, z + .235 * k, .40 * k, .17 * k, y - .004, "slip")
    for i in range(3):
        rect(p, x - .03 * k * (i % 2), z + (.285 - .05 * i) * k, (.30 - .05 * (i % 2)) * k, .016 * k, y - .006, "typed")


def edge(p, x, z, w, h, thick, y, of):
    """The outline of a box."""
    for s in (-1, 1):
        rect(p, x + s * (w - thick) / 2, z, thick, h, y, of)
        rect(p, x, z + s * (h - thick) / 2, w, thick, y, of)


def ring(p, x, z, r, thick, y, of, n=22):
    inner, outer = (arc(x, z, r + s * thick / 2, 0, 360, n)[:n] for s in (-1, 1))
    p.add([(a, y, b) for a, b in [*inner, *outer]], [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)], of)


def pointer(p, x, z, u, v, long, thick, y, of):
    """An arrow from (x, z) on along (u, v)."""
    a, b = (x, z), (x + u * long, z + v * long)
    bar(p, a, (b[0] - u * thick * 1.4, b[1] - v * thick * 1.4), thick, y, of)
    k = thick * 1.7
    flat(p, [(b[0] - u * k * 1.3 + v * k, b[1] - v * k * 1.3 - u * k), b, (b[0] - u * k * 1.3 - v * k, b[1] - v * k * 1.3 + u * k)], y - .001, of)


# --- letters alone ---
ASKED = "34957+70764="


def typedslip():
    p = start()
    frame(p, "ink")
    rect(p, .02, .985, 3.16, 1.66, -.010, "black", .03)
    rect(p, 0, 1, 3.16, 1.66, -.012, "slip", .02)
    for s in (-1, 1):
        rect(p, s * 1.49, 1, .18, 1.66, -.014, "slip-edge")
        for i in range(9):
            disc(p, s * 1.49, .24 + .19 * i, .030, -.016, "ink", 8)
    asked = []
    step = .84 * .24
    for i, sign in enumerate(ASKED):
        part = Part(f"q-{i}")
        text(part, sign, (i - (len(ASKED) - 1) / 2) * step, 1.45, .24, -.018, "typed")
        asked.append(part)
    dots = []
    for i in range(3):
        part = Part(f"dot-{i}")
        disc(part, (i - 1) * .26, .82, .050, -.018, "news-grey", 12)
        dots.append(part)
    answer, proper, marks = Part("answer"), Part("proper"), Part("marks")
    text(answer, "105621", 0, .82, .42, -.020, "typed")
    text(proper, "105721", 0, .38, .30, -.020, "right")
    # (The fourth of six is not the same.)
    ring(marks, .5 * .84 * .42 - .01, .82, .27, .030, -.024, "miss")
    ring(marks, .5 * .84 * .30 - .01, .38, .21, .030, -.024, "right")
    done("typedslip", pictures=[p, *asked, *dots, answer, proper, marks])


# --- a desk at school ---
TOP = .76
# How far aside the paper with the game lies.
GAME = .075
# Who puts what where, in turn: (column, row) from the lower left.
MOVES = [(1, 1), (0, 2), (2, 2), (0, 0), (0, 1)]


def gridgame():
    start()
    still = Part("still")
    still.add(*block((1.16, .62, .036), (0, 0, TOP - .018), .008), "board-oak")
    still.add(*block((1.06, .52, .09), (0, 0, TOP - .082), .006), "oak-dark")
    for x in (-.50, .50):
        for y in (-.24, .24):
            still.add(*block((.05, .05, TOP - .10), (x, y, (TOP - .10) / 2), .006), "oak-dark")
        still.add(*block((.036, .46, .036), (x, 0, .16), .004), "oak-dark")
    still.add(*block((.98, .036, .036), (0, .22, .16), .004), "oak-dark")
    # A groove for pens, and ink.
    still.add(*block((.80, .022, .003), (-.04, .272, TOP + .0005)), "oak-dark")
    still.add(*lathe([(.030, 0), (.034, .006), (.034, .030), (.022, .036), (.022, .042)], 12), "head-lit", Matrix.Translation((.50, .262, TOP)))
    still.add(*lathe([(.016, .0425), (.001, .0427)], 10), "typed", Matrix.Translation((.50, .262, TOP)))
    # The book of French, open.
    for s in (-1, 1):
        still.add(*block((.200, .285, .016), (-.355 + s * .101, 0, TOP + .008), .004), "cream")
        still.add(*block((.208, .300, .004), (-.355 + s * .104, 0, TOP + .002)), "dress")
    page = Part("page")
    for s in (-1, 1):
        for i in range(9):
            if s < 0 and i < 2:
                continue
            rect(page, -.355 + s * .101 - (.012 if i % 4 == 3 else 0), .108 - .026 * i, .150 - (.03 if i % 4 == 3 else 0), .0055, 0, "news-grey")
    text(page, "le", -.495, .098, .042, 0, "miss")
    text(page, "la", -.415, .098, .042, 0, "typed")
    laid(page, TOP + .0168)
    # The paper beside it: a game, or squares and nothing on them.
    paper, grid, squares = Part("sheet"), Part("grid"), Part("squares")
    paper.add(*block((.400, .400, .003), (GAME, 0, TOP + .0015)), "slip")
    for i in (-1, 1):
        rect(grid, GAME + i * .058, 0, .0085, .340, 0, "typed")
        rect(grid, GAME, i * .058, .340, .0085, 0, "typed")
    laid(grid, TOP + .0036)
    for i in range(9):
        rect(squares, GAME + (i - 4) * .046, 0, .0030, .368, 0, "steel")
        rect(squares, GAME, (i - 4) * .046, .368, .0030, 0, "steel")
    laid(squares, TOP + .0036)
    marks = []
    for n, (i, j) in enumerate(MOVES):
        part = Part(f"mark-{n}")
        x, z = GAME + (i - 1) * .116, (j - 1) * .116
        if n % 2 == 0:
            ring(part, x, z, .034, .0095, 0, "coat", 14)
        else:
            for s in (-1, 1):
                bar(part, (x - .032, z - s * .032), (x + .032, z + s * .032), .0095, 0, "miss")
        laid(part, TOP + .0040)
        marks.append(part)
    pencil = Part("pencil")
    pencil.add(*tube([(0, 0, 0), (.150, 0, 0)], .0052, 6), "honey")
    pencil.add(*tube([(.150, 0, 0), (.172, 0, 0)], [.0052, .0008], 6), "cream")
    pencil.add(*tube([(-.014, 0, 0), (0, 0, 0)], .0054, 6), "miss")
    pencil.places = [Matrix.Translation((.205, -.130, TOP + .0085)) @ turned(152) @ q for q in pencil.places]
    done("gridgame", solid=[still, page, paper, grid, squares, *marks, pencil], far=.05)


# --- squares, one after the other ---
SIDE = .37
ROW = .50


def cell(i):
    return (i - 4) * SIDE


def squaretape():
    p = start()
    frame(p, "ink")
    rect(p, 0, ROW - .012, 3.40, SIDE + .09, -.010, "black")
    rect(p, 0, ROW, 3.40, SIDE + .06, -.012, "slip")
    for i in range(10):
        rect(p, (i - 4.5) * SIDE, ROW, .012, SIDE, -.014, "cell-line")
    for s in (-1, 1):
        rect(p, 0, ROW + s * SIDE / 2, 3.40, .012, -.014, "cell-line")
    rounds = []
    for i in range(2, 6):
        part = Part(f"round-{i}")
        ring(part, cell(i), ROW, .115, .034, -.018, "right" if i == 5 else "typed", 18)
        rounds.append(part)
    # What a person does: an eye, a pencil, and what it writes. All of it stands at the third square.
    here, eye, pencil = Part("here"), Part("eye"), Part("pencil")
    edge(here, cell(2), ROW, SIDE + .03, SIDE + .03, .030, -.022, "honey")
    x, z = cell(2), 1.30
    flat(eye, [(x + a, z + b) for a, b in ((-.27, 0), (-.15, -.115), (0, -.15), (.15, -.115), (.27, 0), (.15, .115), (0, .15), (-.15, .115))], -.020, "cream")
    disc(eye, x, z, .110, -.022, "right", 16)
    disc(eye, x, z, .050, -.024, "typed", 10)
    pointer(eye, x, z - .20, 0, -1, .30, .034, -.020, "honey")
    a, b = cell(2) + .06, ROW - .02
    u, v = .62, .785
    w = .050
    body = [(a + u * t + v * s * w, b + v * t - u * s * w) for t, s in ((.13, 1), (.62, 1), (.62, -1), (.13, -1))]
    flat(pencil, body, -.030, "honey")
    flat(pencil, [(a, b), body[0], body[3]], -.030, "oak-lit")
    flat(pencil, [(a, b), (a + u * .045 + v * .017, b + v * .045 - u * .017), (a + u * .045 - v * .017, b + v * .045 + u * .017)], -.032, "typed")
    figures = []
    for name, sign, i in (("seven", "7", 2), ("two", "2", 2), ("four", "4", 3), ("one", "1", 4)):
        part = Part(name)
        text(part, sign, cell(i), ROW, .25, -.018, "typed")
        figures.append(part)
    # The machine that does so: it looks through a window at one square, and has a pen in it.
    head = Part("head")
    x = cell(2)
    z = ROW + .565
    rect(head, x, z - .01, .56, .56, -.022, "head-deep", .05)
    rect(head, x, z, .50, .50, -.024, "head", .04)
    disc(head, x, z + .03, .165, -.026, "head-deep", 20)
    disc(head, x, z + .03, .125, -.028, "cream", 18)
    disc(head, x, z + .03, .052, -.030, "typed", 10)
    for s in (-1, 1):
        rect(head, x + s * .235, ROW + .17, .055, .30, -.022, "head-deep")
        disc(head, x + s * .235, ROW + SIDE / 2 + .075, .060, -.030, "head-lit", 12)
    rect(head, x, z - .280, .050, .10, -.022, "head-lit")
    flat(head, [(x - .025, z - .320), (x, z - .390), (x + .025, z - .320)][::-1], -.022, "typed")
    edge(head, x, ROW, SIDE + .02, SIDE + .02, .024, -.022, "honey")
    stop = Part("stop")
    disc(stop, x + .165, z + .165, .050, -.032, "miss", 12)
    # What it is to do, side by side: a square, what becomes of it, and where to.
    cards = []
    for name, rows in (("card-a", ((False, "write"), (True, "halt"))), ("card-b", ((True, "clear"), (False, "halt")))):
        card = Part(name)
        z = 1.655
        rect(card, .012, z - .015, 3.0, .44, -.016, "black", .04)
        rect(card, 0, z, 3.0, .44, -.018, "cream" if name == "card-a" else "drum-tan", .04)
        for k, (full, then) in enumerate(rows):
            cx = -.60 if k == 0 else .92
            edge(card, cx - .56, z, .27, .27, .020, -.022, "typed")
            if full:
                ring(card, cx - .56, z, .080, .026, -.022, "typed", 14)
            pointer(card, cx - .36, z, 1, 0, .24, .030, -.022, "head-deep")
            if then == "halt":
                rect(card, cx + .10, z, .23, .23, -.022, "miss", .02)
            else:
                edge(card, cx + .08, z, .27, .27, .020, -.022, "typed")
                if then == "write":
                    ring(card, cx + .08, z, .080, .026, -.022, "typed", 14)
                pointer(card, cx + .30, z, 1, 0, .32, .050, -.022, "right")
        rect(card, .24, z, .010, .34, -.020, "news-grey")
        cards.append(card)
    done("squaretape", pictures=[p, *rounds, here, eye, pencil, *figures, head, stop, *cards])


# --- the cipher machine ---
BOARD = ("QWERTZUIO", "ASDFGHJK", "PYXCVBNML")
# What is pressed in src/props/modelled/turing.ts, and which lamps answer: wheels I, II and III before reflector B. A five times from AAA
# gives BDZGO; from KPS on, the letters after the third, YORIGB, give the word that `cribslide` lays under them.
PRESSED, SHOWN = "AYORIGB", "BDZGOWETR"
K = 1.9


def lampat(sign, y0, step, back):
    for r, row in enumerate(BOARD):
        if sign in row:
            i = row.index(sign)
            return (i - (len(row) - 1) / 2) * step, y0 - r * back


def enigmabox():
    start()
    glow = lit("glow-lamp", (1.0, .86, .52))
    still = Part("still")
    high = .70
    still.add(*block((.86, .74, .036), (0, 0, high - .018)), "board-oak")
    for x in (-.38, .38):
        for y in (-.31, .31):
            still.add(*block((.05, .05, high - .036), (x, y, (high - .036) / 2)), "oak-dark")
    still.add(*block((.74, .60, .07), (0, 0, high - .071)), "oak-dark")
    # Its case; the lid stands open behind it.
    w, d, h = .280 * K, .300 * K, .110 * K
    top = high + h
    still.add(*block((w, d, h), (0, 0, high + h / 2)), "oak-lit")
    still.add([(x, y, top + .003) for x, y in ((-w / 2 + .015, -d / 2 + .015), (w / 2 - .015, -d / 2 + .015), (w / 2 - .015, d / 2 - .015), (-w / 2 + .015, d / 2 - .015))], [(0, 1, 2, 3)], "case-black")
    still.add(*block((w, .016, .30), (0, d / 2 + .030, top + .135)), "oak-lit")
    still.add(*block((w - .05, .004, .25), (0, d / 2 + .021, top + .135)), "oak-dark")
    # In front, pairs of letters are joined by wires.
    still.add(*block((w - .040, .004, h - .040), (0, -d / 2 - .001, high + h / 2)), "case-black")
    for k in range(2):
        # (Thirteen pairs of holes, as two lines with gaps.)
        for i in range(7):
            rect(still, (i - 3) * .068, high + .062 + .075 * k, .034, .010, -d / 2 - .0045, "key-ring")
    for a, b in ((-4, 4),):
        xa, xb = a * .034, b * .034
        still.add(*tube([(xa, -d / 2 - .008, high + .137), (xa, -d / 2 - .030, high + .126), ((xa + xb) / 2, -d / 2 - .034, high + .060), (xb, -d / 2 - .030, high + .056), (xb, -d / 2 - .008, high + .062)], .0055, 4), "miss")
    # Keys before, lamps behind them, and three wheels at the back.
    keys0, lamps0, step, back = -.085, .098, .052, .052
    keys, lit_ = [], {}
    caps = bowls = letters = still

    def down(part, x, y, r, z, of, n=7):
        ring_ = [(x + r * cos(2 * pi * i / n), y + r * sin(2 * pi * i / n), top + z) for i in range(n)]
        part.add(ring_, [tuple(range(n))], of)

    for row in BOARD:
        for sign in row:
            x, y = lampat(sign, keys0, step, back)
            of = caps
            if sign in PRESSED:
                of = Part(f"key-{sign}")
                keys.append(of)
            down(of, x, y, .0215, .016, "key-ring")
            down(of, x, y, .0180, .0175, "case-black")
            face = Part("face")
            text(face, sign, x + .001, y, .021, 0, "cream")
            laid(face, top + .0190)
            of.add(face.places, face.faces, "cream")
            x, y = lampat(sign, lamps0, step, back)
            down(bowls, x, y, .0225, .0045, "lamp-ring")
            down(bowls, x, y, .0190, .0055, "lamp-off")
            face = Part("face")
            text(face, sign, x + .001, y, .022, 0, "typed")
            laid(face, top + .0125)
            letters.add(face.places, face.faces, "typed")
            if sign in SHOWN:
                lit_[sign] = (x, y)
    # (Nine lamps that are alike, and three wheels.)
    lamp = Part("lamp-0")
    down(lamp, 0, 0, .0215, .0092, glow, 12)
    lamp.places = [q - Vector((0, 0, top)) for q in lamp.places]
    wheel, turn = Part("wheel-0"), turned(90, "Y")
    wheel.add(*lathe([(.020, -.014), (.048, -.012), (.052, 0), (.048, .012), (.020, .014)], 11), "steel", turn)
    for n in range(4):
        a = 2 * pi * n / 4
        wheel.add(*block((.007, .007, .009), (.0510 * cos(a), .0510 * sin(a), 0)), "case-black", turn)
    still.add(*block((.230, .012, .004), (0, .176, top + .004)), "key-ring")
    done("enigmabox", solid=[still, *keys, wheel, lamp], far=.05,
         more=[("lamp", [move(*lit_[sign], top) for sign in SHOWN]), ("wheel", [move((i - 1) * .060, .222, top + .004) for i in range(3)])])


# --- a word under a cipher ---
# (DASWETTERIST from KPS on, on the same machine: at the first three places a letter would have become itself.)
CIPHER, WORD = "MWWYORIGBJZV", "WETTER"
PITCH = .272


def under(i):
    return (i - 5.5) * PITCH


def cribslide():
    p = start()
    frame(p, "ink")
    for i, sign in enumerate(CIPHER):
        rect(p, under(i), 1.36, .245, .34, -.014, "steel", .02)
        text(p, sign, under(i), 1.36, .21, -.018, "ivory")
    rect(p, 0, .80, 3.34, .42, -.012, "gone", .03)
    word = Part("word")
    rect(word, under(2.5), .80, 6 * PITCH + .02, .40, -.016, "honey", .03)
    for i, sign in enumerate(WORD):
        rect(word, under(i), .80, .245, .34, -.018, "cream", .02)
        text(word, sign, under(i), .80, .21, -.022, "typed")
    # Where one is over the same: at the first place, one on, and two on.
    hits = []
    for n in range(3):
        part = Part(f"hit-{n}")
        i = next(i for i, sign in enumerate(WORD) if CIPHER[n + i] == sign) + n
        edge(part, under(i), 1.08, .285, .94, .032, -.030, "miss")
        for s in (-1, 1):
            bar(part, (under(i) - .075, .35 - s * .075), (under(i) + .075, .35 + s * .075), .040, -.030, "miss")
        hits.append(part)
    fits = Part("fits")
    x = under(5.5)
    edge(fits, x, 1.08, 6 * PITCH + .05, .96, .030, -.030, "fits")
    stroke(fits, [(x - .10, .36), (x - .03, .28), (x + .12, .46)], .044, -.030, "fits")
    done("cribslide", pictures=[p, word, *hits, fits])


# --- the machine that tried the settings ---
DRUMS = ("drum-red", "drum-tan", "drum-moss")


def bombewall():
    start()
    still = Part("still")
    w, h, d = 2.10, 1.98, .60
    still.add(*block((w, d, h - .10), (0, 0, .10 + (h - .10) / 2)), "bronze")
    still.add(*block((w - .10, d - .08, .10), (0, 0, .05)), "case-black")
    front = -d / 2
    for bank in range(3):
        still.add(*block((w - .08, .012, .545), (0, front - .006, 1.665 - .60 * bank)), "case-black")
    for k in range(2):
        still.add(*block((.020, .016, 1.74), ((k - .5) * .665, front - .008, 1.065)), "bronze")
    drum = [(.0690, 0), (.0690, .061), (.0530, .071)]
    bank, marks = Part("bank-0"), Part("mark-0")
    spots = [((i - 5.5) * .1625, 1.835 - .60 * k) for k in range(3) for i in range(12)]
    for r in range(3):
        for i in range(12):
            to = Matrix.Translation(((i - 5.5) * .1625, front - .012, 1.835 - r * .170)) @ turned(90, "X")
            bank.add(*lathe(drum, 8, low=False), DRUMS[r], to)
            if r and i % 2:
                a = (i * 5 + r * 3) % 12 * pi / 6
                flat(bank, [((i - 5.5) * .1625 + u * cos(a) + v * sin(a), 1.835 - r * .170 - u * sin(a) + v * cos(a)) for u, v in ((-.006, .020), (.006, .020), (.006, .056), (-.006, .056))], front - .0870, "drum-mark")
    marks.add([(x, 0, z) for x, z in ((-.006, .020), (.006, .020), (.006, .058), (-.006, .058))], [(0, 1, 2, 3)], "drum-mark")
    marks.add([(x, 0, z) for x, z in ((-.0045, -.054), (.0045, -.054), (.0045, -.034), (-.0045, -.034))], [(0, 1, 2, 3)], "drum-mark")
    disc(marks, 0, 0, .017, -.001, "brass", 6)
    # A lamp and a dial at its side, for when it stops.
    lamp = Part("lamp")
    lamp.add(*lathe([(.040, 0), (.040, .016), (.022, .038)], 7, low=False), lit("glow-stop", (1., .74, .40)), Matrix.Translation((0, front - .010, 1.932)) @ turned(90, "X"))
    still.add(*lathe([(.052, 0), (.052, .012)], 7, low=False), "brass", Matrix.Translation((0, front - .002, 1.932)) @ turned(90, "X"))
    done("bombewall", solid=[still, bank, marks, lamp], far=.10, more=[("bank", [move(0, 0, -.60 * k) for k in range(3)]), ("mark", [move(x, front - .0850, z) for x, z in spots])])


# --- what is struck out ---
ACROSS, UP, BATCHES = 22, 12, 11


def sievegrid():
    p = start()
    frame(p, "ink")
    all_ = [(i, j) for j in range(UP) for i in range(ACROSS)]
    left = {(5, 8), (13, 3), (17, 9)}
    at = lambda i, j: ((i - (ACROSS - 1) / 2) * .150, 1 + (j - (UP - 1) / 2) * .150)
    for i, j in all_:
        x, z = at(i, j)
        rect(p, x, z, .126, .126, -.012, "gone")
    others = [it for it in all_ if it not in left]
    Random(1940).shuffle(others)
    parts = []
    for n in range(BATCHES):
        part = Part(f"batch-{n}")
        for i, j in others[n::BATCHES]:
            x, z = at(i, j)
            rect(part, x, z, .126, .126, -.016, "steel")
        parts.append(part)
    stay, found = Part("stay"), Part("found")
    for i, j in left:
        x, z = at(i, j)
        rect(stay, x, z, .126, .126, -.016, "steel")
        rect(found, x, z, .150, .150, -.020, "fits")
        rect(found, x, z, .110, .110, -.022, "cream")
    done("sievegrid", pictures=[p, *parts, stay, found])


# --- a chain ---
# (How many it was nobody has told: they are lamps, and no numbers.)
TURNS = 8


def chaincount():
    p = start()
    frame(p, "felt")
    big, small, z0 = .40, .19, .72
    xb, xs = -.62, .92
    # A wheel's spokes, a bar of the frame.
    for i in range(12):
        a = pi * i / 6
        bar(p, (xs + .10 * cos(a), z0 + .10 * sin(a)), (xs + .52 * cos(a), z0 + .52 * sin(a)), .010, -.010, "steel")
    ring(p, xs, z0, .53, .040, -.012, "case-black", 32)
    bar(p, (xb, z0), (xs, z0 - .02), .050, -.012, "coat")
    bar(p, (xb, z0), (-1.05, 1.32), .062, -.012, "coat")
    disc(p, xs, z0, small, -.018, "head-lit", 16)
    disc(p, xs, z0, .070, -.020, "head-deep", 10)
    cog = Part("cog")
    disc(cog, xb, z0, big, -.018, "head-lit", 26)
    for i in range(5):
        a = 2 * pi * i / 5 + .3
        disc(cog, xb + .23 * cos(a), z0 + .23 * sin(a), .095, -.020, "felt", 10)
    disc(cog, xb, z0, .080, -.022, "head-deep", 12)
    bar(cog, (xb, z0), (xb, z0 - .56), .070, -.036, "head-deep")
    rect(cog, xb, z0 - .58, .26, .085, -.038, "case-black", .02)
    tight, loose = Part("tight"), Part("loose")

    def links(part, line, of):
        long = 0.
        for a, b in zip(line, line[1:]):
            bar(part, a, b, .046, -.026, of)
        for a in line[::1]:
            disc(part, a[0], a[1], .021, -.028, "head-deep", 6)

    slope = (big - small) / (xs - xb)
    n = 9
    upper = [(xb + (xs - xb) * t / n, z0 + big + .012 - (big - small) * t / n) for t in range(n + 1)]
    lower = [(x, 2 * z0 - z) for x, z in reversed(upper)]
    links(tight, [*upper, *arc(xs, z0, small + .012, 82, -82, 5), *lower, *arc(xb, z0, big + .012, -98, -262, 9)], "news-grey")
    # Off it, it hangs from the small one to the ground.
    links(loose, [(-.98, .16), (-.72, .20), (-.40, .15), (-.10, .20), (.22, .16), (.50, .24), (.70, .42), (.74, .62), *arc(xs, z0, small + .012, 168, 20, 5), (1.13, .60), (1.06, .40), (.84, .22), (.58, .14), (.30, .11), (0, .13), (-.34, .10), (-.70, .13), (-.96, .11)], "miss")
    counts = []
    at = lambda i: (i - (TURNS - 1) / 2) * .33
    for i in range(TURNS):
        rect(p, at(i), 1.60, .27, .27, -.014, "gone", .02)
        part = Part(f"count-{i}")
        rect(part, at(i), 1.60, .27, .27, -.018, "honey" if i < TURNS - 1 else "miss", .02)
        disc(part, at(i), 1.60, .055, -.022, "typed" if i < TURNS - 1 else "ivory", 12)
        counts.append(part)
    wait, held = Part("wait"), Part("held")
    edge(wait, at(TURNS - 1), 1.60, .30, .30, .026, -.020, "miss")
    stroke(held, [(-.14, 1.20), (-.04, 1.09), (.18, 1.33)], .058, -.034, "fits")
    done("chaincount", pictures=[p, cog, tight, loose, *counts, wait, held])


# --- the first one that kept its orders in itself ---


def tubemachine():
    start()
    green = lit("glow-dot", (.62, .92, .70))
    still, rack = Part("still"), Part("rack-0")
    chance = Random(1948)
    wide, high = .86, 2.14
    d = .46
    for sx in (-1, 1):
        for y in (-d / 2 + .02, d / 2 - .02):
            rack.add(*block((.040, .040, high), (sx * (wide / 2 - .02), y, high / 2)), "rack")
    rack.add(*block((wide, d, .030), (0, 0, high - .015)), "rack")
    rack.add(*block((wide - .06, .02, high - .10), (0, d / 2 - .03, high / 2)), "rack-deep")
    for r in range(2):
        line = [(-.36, -d / 2 + .02, .42 + r * 1.26), (-.10, -d / 2 - .02, .36 + r * 1.26), (.20, -d / 2 - .01, .40 + r * 1.26), (.38, -d / 2 + .02, .50 + r * 1.26)]
        rack.add(*tube(line, .009, 4), "case-black" if r else "miss")
    # Two kinds of shelves with their valves, and which stands where.
    shelves = []
    for kind in range(2):
        shelf = Part(f"{'odd' if kind else 'even'}-0")
        shelf.add(*block((wide - .08, d - .10, .018), (0, 0, -.120)), "rack")
        shelf.add(*block((wide - .09, .016, .215), (0, -d / 2 + .055, .005)), "rack-deep" if kind else "panel")
        for i in range(7):
            x = (i - 3) * .102
            if i in ((1, 4) if kind else (6,)):
                shelf.add(*lathe([(.022, 0), (.022, .018), (.001, .022)], 6), "case-black", Matrix.Translation((x, -d / 2 + .047, .03)) @ turned(90, "X"))
            else:
                shelf.add(*lathe([(.017, 0), (.019, .062), (.006, .082)], 6, low=False), "valve" if (i * 3 + kind) % 5 < 3 else "head-lit", Matrix.Translation((x, -d / 2 + .020, -.070)))
        shelves.append(shelf)
    places = [[], []]
    for k in range(5):
        for r in range(6):
            if k != 2 or r not in (3, 4):
                places[(k + 2 * r) % 3 == 0].append(move((k - 2) * (wide + .04), 0, .20 + r * .325))
    # The tube that shows what is kept: points of light in rows.
    z0, y0 = 1.335, -d / 2 + .010
    still.add(*block((wide - .08, .030, .560), (0, y0 + .020, z0)), "panel")
    still.add(*lathe([(.240, 0), (.252, .012), (.252, .030), (.226, .036)], 28), "rack-deep", Matrix.Translation((0, y0 + .004, z0)) @ turned(90, "X"))
    still.add(*lathe([(.226, .030), (.001, .031)], 28), "tube-dark", Matrix.Translation((0, y0 + .004, z0)) @ turned(90, "X"))
    dots = [Part(f"dots-{i}") for i in range(4)]
    n = 16
    for j in range(n):
        for i in range(n):
            pick = chance.random()
            part = dots[0] if pick < .34 else dots[1] if pick < .46 else dots[2] if pick < .58 else dots[3] if pick < .70 else None
            if part is None:
                continue
            x, z = (i - (n - 1) / 2) * .0215, z0 + (j - (n - 1) / 2) * .0215
            rect(part, x, z, .0135, .0135, y0 - .0400, green)
    done("tubemachine", solid=[still, rack, *shelves, *dots], far=.08, more=[("rack", [move((k - 2) * (wide + .04)) for k in range(5)]), ("even", places[0]), ("odd", places[1])])


# --- what was printed ---


def newssheet():
    p = start()
    w, h, z0 = 1.42, 1.86, .06
    mid = z0 + h / 2
    for s in (-1, 1):
        bar(p, (s * .40, 0), (s * .40, .30), .05, .012, "oak-dark")
        rect(p, s * .40, .014, .30, .028, .012, "oak-dark")
    rect(p, .014, mid - .012, w, h, .002, "black")
    rect(p, 0, mid, w, h, 0, "newsprint")
    # (No paper's own name: a bar.)
    rect(p, 0, z0 + h - .115, 1.10, .085, -.004, "typed")
    rect(p, 0, z0 + h - .195, 1.28, .006, -.004, "news-grey")
    text(p, "1949.6.11", 0, z0 + h - .245, .058, -.004, "typed")
    rect(p, 0, z0 + h - .295, 1.28, .006, -.004, "news-grey")
    # A picture of the machine.
    rect(p, -.315, z0 + h - .610, .62, .52, -.004, "news-grey")
    for i in range(4):
        x = -.315 + (i - 1.5) * .140
        rect(p, x, z0 + h - .620, .120, .42, -.006, "typed")
        for r in range(5):
            rect(p, x, z0 + h - .460 - r * .080, .092, .034, -.008, "newsprint" if (i + r) % 3 else "news-grey")
    lines = lambda x, top, many, wide, last: [rect(p, x - (wide - (last if i == many - 1 else wide)) / 2, top - i * .036, last if i == many - 1 else wide, .011, -.004, "news-grey") for i in range(many)]
    for i, long in enumerate((.60, .44)):
        rect(p, .345 - (.60 - long) / 2, z0 + h - .385 - i * .075, long, .046, -.004, "typed")
    lines(.345, z0 + h - .530, 10, .60, .36)
    lines(-.480, .985, 23, .30, .16)
    lines(-.145, .985, 23, .30, .22)
    lines(.345, .485, 9, .60, .40)
    said = Part("said")
    rect(said, .345, .755, .70, .400, -.008, "fits", .02)
    rect(said, .345, .755, .665, .365, -.010, "cream", .015)
    for k in range(2):
        x = .080 + k * .062
        disc(said, x, .880, .019, -.014, "miss", 8)
        stroke(said, [(x + .014, .885), (x + .010, .910), (x - .010, .930)], .014, -.014, "miss")
    for i, long in enumerate((.52, .56, .50, .30)):
        rect(said, .085 + long / 2, .800 - i * .056, long, .020, -.014, "typed")
    done("newssheet", pictures=[p, said])


# --- three people, two rooms ---


def gamerooms():
    p = start()
    frame(p, "ink")
    for x, z, w, h, wall in ((0, 1.38, 3.36, .86, "wall-x"), (0, .44, 1.70, .74, "wall-c")):
        rect(p, x, z, w + .06, h + .06, -.010, "oak-lit", .02)
        rect(p, x, z, w, h, -.012, wall)
        rect(p, x, z - h / 2 + .045, w, .09, -.014, "oak-dark")
    # The two who are asked are in one room, each with a name that says nothing, and a machine that types.
    for name, x, s in (("X", -1.02, 1), ("Y", 1.02, -1)):
        rect(p, x - s * .47, 1.58, .27, .27, -.016, "cream", .03)
        text(p, name, x - s * .47, 1.58, .18, -.020, "typed")
        rect(p, x + s * .42, 1.145, .46, .040, -.030, "board-oak")
        rect(p, x + s * .42, 1.220, .30, .115, -.030, "head-deep", .02)
        rect(p, x + s * .42, 1.305, .20, .080, -.028, "slip")
    x, z = 0, .44
    person(p, x - .30, z - .28, .56, -.020, "shirt", "hair-two", "skin-two", True)
    rect(p, x + .38, z - .19, .62, .040, -.030, "board-oak")
    rect(p, x + .38, z - .115, .34, .115, -.030, "head-deep", .02)
    rect(p, x + .38, z - .010, .24, .110, -.028, "slip")
    text(p, "?", x + .38, z + .20, .17, -.030, "honey")
    man, woman, one, engine_ = Part("man"), Part("woman"), Part("one"), Part("engine")
    person(man, -1.06, .975, .62, -.022)
    person(woman, 1.06, .975, .62, -.022, "dress", "hair-two", "skin-one", True)
    person(one, 1.06, .975, .62, -.022, "coat", "hair-one", "skin-two")
    engine(engine_, -1.06, .985, .66, -.024)
    # What goes to and fro is but letters: a slip that is asked, and one from each.
    slips = []
    for name, (x, z), of in (("ask-x", (-.10, .86), "honey"), ("ask-y", (.10, .86), "honey"), ("say-x", (-.60, 1.06), "cream"), ("say-y", (.60, 1.06), "cream")):
        part = Part(name)
        rect(part, x, z, .24, .15, -.040, of, .015)
        for i in range(2):
            rect(part, x - .02 * i, z + .030 - .055 * i, .16 - .04 * i, .020, -.044, "typed")
        slips.append(part)
    # What the one on the left makes itself out to be.
    mask, likeness = Part("mask"), Part("likeness")
    for part in (mask, likeness):
        rect(part, -.34, 1.60, .42, .32, -.034, "cream", .07)
        flat(part, [(-.53, 1.52), (-.45, 1.46), (-.66, 1.42)], -.034, "cream")
    person(mask, -.34, 1.48, .235, -.038, "dress", "hair-two", "skin-one", True)
    person(likeness, -.34, 1.48, .235, -.038, "coat", "hair-one", "skin-two")
    done("gamerooms", pictures=[p, man, woman, one, engine_, mask, likeness, *slips])


# --- a contest and a race ---


def fairrace():
    p = start()
    frame(p, "ink")
    show, first, machine, out = Part("show"), Part("first"), Part("machine"), Part("out")
    rect(show, 0, 1, 3.44, 1.84, -.010, "wall-y", .04)
    for i in range(9):
        s = (i - 4) * .40
        flat(show, [(s - .20, 1.92), (s - .20, 1.76), (s, 1.68), (s + .20, 1.76), (s + .20, 1.92)][::-1], -.014, "dress" if i % 2 else "miss")
    rect(show, 0, .28, 3.44, .40, -.014, "board-oak")
    for x, h in ((-1.02, .16), (0, .30), (1.02, .16)):
        rect(show, x, .48 + h / 2, .92, h, -.018, "cream")
    person(first, 0, .78, .74, -.022, "dress", "hair-two", "skin-one", True)
    person(first, -1.02, .64, .74, -.022, "shirt", "hair-one", "skin-two", True)
    flat(first, [(a, 1.50 + b) for a, b in ((-.15, 0), (.15, 0), (.19, .15), (.075, .075), (0, .18), (-.075, .075), (-.19, .15))], -.034, "honey")
    engine(machine, 1.02, .64, .84, -.022)
    # A bow, which does not help it.
    for s in (-1, 1):
        flat(machine, [(1.02, 1.50), (1.02 + s * .17, 1.42), (1.02 + s * .17, 1.58)][::s], -.034, "miss")
    disc(machine, 1.02, 1.50, .040, -.036, "dress", 8)
    for s in (-1, 1):
        bar(out, (1.36, 1.20 - s * .13), (1.62, 1.20 + s * .13), .055, -.040, "miss")
    field, runner, plane = Part("field"), Part("runner"), Part("plane")
    rect(field, 0, 1.28, 3.44, 1.28, -.010, "sky-pale", .04)
    rect(field, 0, .56, 3.44, .22, -.012, "grass-low")
    rect(field, 0, .28, 3.44, .40, -.012, "track", .04)
    for i in (0, 1):
        rect(field, 0, .20 + .16 * i, 3.44, .014, -.014, "cream")
    # Someone who runs as fast as they can: joints, from the hip.
    x, z, y = -.95, .78, -.026
    limb = lambda line, thick, of, y_=0.: stroke(runner, [(x + a, z + b) for a, b in line], thick, y + y_, of)
    limb([(0, 0), (.20, -.10), (.13, -.36)], .080, "typed", .004)
    limb([(.13, -.36), (.23, -.36)], .062, "slip-edge", .002)
    limb([(0, 0), (-.18, -.16), (-.42, -.10)], .080, "typed", .004)
    limb([(-.42, -.10), (-.45, -.01)], .062, "slip-edge", .002)
    limb([(0, -.02), (.08, .36)], .165, "cream")
    limb([(.07, .34), (-.12, .22), (-.05, .06)], .060, "skin-one", .006)
    limb([(.08, .34), (.24, .20), (.38, .32)], .060, "skin-one", -.004)
    limb([(.075, .34), (.115, .47)], .070, "skin-one", -.004)
    disc(runner, x + .13, z + .54, .105, y - .006, "skin-one", 14, 1.1)
    flat(runner, [(x + a, z + b) for a, b in ((.02, .52), (.04, .62), (.14, .60), (.235, .58), (.22, .66), (.13, .695), (.04, .67), (0, .60))], y - .008, "hair-one")
    x, z = -.15, 1.56
    k = 1.
    flat(plane, [(x + a * k, z + b * k) for a, b in ((-.62, .02), (-.50, -.09), (.36, -.10), (.56, -.03), (.60, .02), (.50, .09), (.20, .13), (-.46, .10))], -.040, "cream")
    flat(plane, [(x + a * k, z + b * k) for a, b in ((-.62, .02), (-.46, .10), (-.56, .34), (-.70, .34))], -.042, "miss")
    flat(plane, [(x + a * k, z + b * k) for a, b in ((.20, -.03), (-.02, -.01), (-.40, -.30), (-.22, -.30))][::-1], -.046, "steel")
    flat(plane, [(x + a * k, z + b * k) for a, b in ((.36, .105), (.50, .09), (.44, .02), (.32, .02))][::-1], -.044, "coat")
    for i in range(6):
        disc(plane, x + (-.30 + .10 * i) * k, z + .035 * k, .022 * k, -.044, "coat", 8)
    ring(plane, x + .64 * k, z + .02 * k, .11 * k, .014, -.044, "slip-edge", 14)
    for i in range(3):
        bar(plane, (x - (.80 + .10 * i) * k, z + (.20 - .08 * i) * k), (x - (1.12 + .06 * i) * k, z + (.20 - .08 * i) * k), .022, -.040, "cream")
    done("fairrace", pictures=[p, show, first, machine, out, field, runner, plane])


# --- a hundred ---


def hundredsquares():
    p = start()
    frame(p, "ink")
    at = lambda n: (-1.46 + .170 * (n % 10), .235 + .170 * (n // 10))
    for n in range(100):
        x, z = at(n)
        rect(p, x, z, .144, .144, -.012, "right")
    parts = []
    # So many of them: ./turing.ts lets those be seen that there are.
    for name, (a, b) in {"row-0": (0, 10), "row-1": (10, 20), "row-2": (20, 30), "row-3": (30, 36), "row-3-more": (36, 40), "row-4": (40, 50), "row-5": (50, 60), "row-6": (60, 70), "row-7": (70, 73)}.items():
        part = Part(name)
        for n in range(a, b):
            x, z = at(n)
            rect(part, x, z, .152, .152, -.018, "fits")
        parts.append(part)
    # What such a square says: one who asked took the machine for a person.
    engine(p, .62, 1.26, .46, -.018)
    pointer(p, .86, 1.49, 1, 0, .28, .040, -.018, "fits")
    person(p, 1.42, 1.25, .48, -.018, "coat", "hair-one", "skin-two")
    for many in (30, 36, 73):
        part = Part(f"many-{many}")
        text(part, str(many), .66, .66, .48, -.020, "fits")
        parts.append(part)
    text(p, "/100", 1.34, .52, .16, -.020, "steel")
    done("hundredsquares", pictures=[p, *parts])


# --- two talks ---


def chatpair():
    p = start()
    frame(p, "ink")
    said, signs = [], []
    chance = Random(2025)
    for side in (-1, 1):
        x = side * .87
        rect(p, x, .80, 1.60, 1.28, -.012, "slate", .05)
        rect(p, x, 1.64, 1.60, .30, -.012, "coat", .05)
        for k in range(4):
            part = Part(f"{'left' if side < 0 else 'right'}-{k}")
            long = (.86, 1.06, .70, .94)[(k + (side > 0)) % 4]
            z = 1.27 - .29 * k
            own = k % 2 == 0
            bx = x + (.72 - long / 2 if own else long / 2 - .72)
            rect(part, bx, z, long, .22, -.018, "right" if own else "cream", .06)
            for i in range(2):
                wide = long - .18 - (.24 * chance.random() if i else 0)
                rect(part, bx - (long - .18 - wide) / 2, z + .040 - .078 * i, wide, .026, -.022, "cream" if own else "news-grey")
            said.append(part)
    hidden = [Part("hidden-left"), Part("hidden-right")]
    for part, side in zip(hidden, (-1, 1)):
        disc(part, side * .87, 1.64, .115, -.018, "honey", 18)
        text(part, "?", side * .87, 1.64, .15, -.022, "typed")
    machine, one, pick = Part("machine"), Part("one"), Part("pick")
    for part, x in ((machine, -.87), (one, .87)):
        rect(part, x, 1.10, 1.02, 1.20, -.040, "cream", .06)
        rect(part, x, 1.10, .96, 1.14, -.042, "ink", .05)
    engine(machine, -.87, .66, .90, -.046)
    person(one, .87, .60, .96, -.046, "coat", "hair-one", "skin-two")
    edge(pick, -.87, 1.0, 1.70, 1.80, .045, -.036, "fits")
    done("chatpair", pictures=[p, *said, *hidden, machine, one, pick])


# --- what no machine can foretell ---


def sign(p, x, z, goes, y):
    """It goes on, or it stops."""
    if goes:
        pointer(p, x - .20, z, 1, 0, .40, .070, y, "right")
    else:
        rect(p, x, z, .25, .25, y, "miss", .02)


def foretold():
    p = start()
    frame(p, "ink")
    engine(p, -1.18, .22, 1.04, -.020)
    engine(p, 1.18, .22, 1.04, -.020, "drum-red")
    # What the one on the left says that the other will do, and what that does.
    rect(p, -.62, 1.55, .74, .54, -.018, "cream", .10)
    flat(p, [(-.94, 1.36), (-.80, 1.31), (-1.03, 1.20)], -.018, "cream")
    rect(p, 1.18, 1.55, .74, .54, -.018, "black", .06)
    rect(p, 1.18, 1.55, .68, .48, -.020, "slip", .05)
    unsaid, told, wrong = Part("unsaid"), Part("told"), Part("wrong")
    text(unsaid, "?", -.62, 1.55, .30, -.024, "typed")
    pointer(told, -.52, .74, 1, 0, 1.06, .060, -.022, "honey")
    for s in (-1, 1):
        bar(wrong, (.12, 1.55 - s * .15), (.42, 1.55 + s * .15), .070, -.030 - .002 * s, "miss")
    signs = []
    for name, x, goes in (("says-stop", -.62, False), ("says-go", -.62, True), ("does-go", 1.18, True), ("does-stop", 1.18, False)):
        part = Part(name)
        sign(part, x, 1.55, goes, -.026)
        signs.append(part)
    done("foretold", pictures=[p, unsaid, told, wrong, *signs])


# --- ships ---


def seachart():
    p = start()
    frame(p, "ink")
    rect(p, 0, 1, 3.40, 1.80, -.010, "sky-pale", .04)
    for i in range(1, 7):
        rect(p, -1.70 + i * .486, 1, .010, 1.80, -.012, "wall-x")
    for i in range(1, 4):
        rect(p, 0, .10 + i * .45, 3.40, .010, -.012, "wall-x")
    # Land on both sides: where the goods come from, and the islands that they are for.
    flat(p, [(-1.70, .20), (-1.42, .34), (-1.34, .62), (-1.46, .84), (-1.24, 1.02), (-1.30, 1.28), (-1.08, 1.46), (-1.22, 1.78), (-1.70, 1.80)], -.014, "grass-low")
    flat(p, [(1.20, .36), (1.58, .42), (1.62, .72), (1.46, .98), (1.52, 1.20), (1.36, 1.60), (1.20, 1.54), (1.26, 1.18), (1.14, .98), (1.26, .74)], -.014, "grass-low")
    flat(p, [(.84, .78), (1.04, .80), (1.08, 1.04), (.94, 1.16), (.80, 1.02)], -.014, "grass-low")
    straight, round_, convoy, below, taken = Part("straight"), Part("round"), Part("convoy"), Part("below"), Part("taken")
    for i in range(11):
        disc(straight, -.92 + i * .155, .62 - i * .005, .020, -.018, "miss", 8)
    way = [(-.92, .66), (-.70, .92), (-.44, 1.22), (-.12, 1.46), (.24, 1.56), (.58, 1.50), (.80, 1.36), (.98, 1.28), (1.14, 1.26)]
    for (a, b), (c, d) in zip(way, way[1:]):
        for t in (0, .5):
            disc(round_, a + (c - a) * t, b + (d - b) * t, .022, -.018, "honey", 8)
    # Seen from above: a bow, a deck and a hold.
    for i in range(3):
        for k in range(2):
            x, z = -1.06 + i * .17, .56 + k * .13
            flat(convoy, [(x - .062, z - .030), (x + .034, z - .030), (x + .074, z), (x + .034, z + .030), (x - .062, z + .030)], -.030, "cream")
            rect(convoy, x - .012, z, .050, .030, -.033, "board-oak")
    for x, z in ((-.04, .74), (.20, .50), (.44, .70)):
        flat(below, [(x + .125 * cos(a * pi / 6), z + .024 * sin(a * pi / 6)) for a in range(12)], -.024, "typed")
        disc(below, x, z, .026, -.027, "case-black", 8)
        ring(below, x, z, .155, .012, -.022, "miss", 20)
    # Before that, from the side: what the one ship had goes over to the other.
    rect(taken, 0, 1, 2.80, 1.30, -.036, "black", .06)
    rect(taken, 0, 1.03, 2.72, 1.16, -.038, "sky-pale", .04)
    rect(taken, 0, .56, 2.72, .24, -.040, "wall-x", .04)
    for x, s, hull, top in ((-.70, 1, "steel", "cream"), (.78, -1, "drum-mark", "rack-deep")):
        k = 1 if s > 0 else .72
        of = lambda line: [(x + s * a * k, .64 + b * k) for a, b in line][::s]
        flat(taken, of([(-.52, 0), (.44, 0), (.62, .20), (-.58, .17)]), -.044, "head-deep" if s > 0 else "case-black")
        flat(taken, of([(-.20, .18), (.20, .18), (.16, .36), (-.14, .36)]), -.042, top if s > 0 else "rack")
        flat(taken, of([(-.10, .36), (.00, .36), (-.01, .54), (-.09, .54)]), -.041, "typed")
        flat(taken, of([(.10, .36), (.12, .36), (.12, .66), (.10, .66)]), -.041, "typed")
    rect(taken, .08, 1.36, .30, .22, -.044, "miss", .02)
    rect(taken, .08, 1.36, .24, .17, -.046, "slip")
    for i in range(3):
        rect(taken, .07 - .02 * (i % 2), 1.40 - .04 * i, .16, .014, -.048, "typed")
    pointer(taken, -.12, 1.36, -.86, -.51, .34, .050, -.044, "honey")
    done("seachart", pictures=[p, straight, round_, convoy, below, taken])


# --- a voice goes out ---


def tablemic():
    start()
    still, face = Part("still"), Part("face")
    still.add(*lathe([(.001, 0), (.078, 0), (.078, .012), (.030, .024), (.013, .034), (.011, .190), (.001, .190)], 18), "case-black")
    still.add(*lathe([(.016, .150), (.020, .158), (.016, .166)], 12), "bronze")
    still.add(*block((.124, .068, .140), (0, 0, .260), .016), "steel")
    still.add(*block((.132, .074, .012), (0, 0, .256), .004), "bronze")
    for z in range(5):
        rect(face, 0, .205 + z * .010, .092, .005, -.0355, "typed")
    for z in range(5):
        rect(face, 0, .275 + z * .010, .092, .005, -.0355, "typed")
    done("tablemic", solid=[still, face], far=.05)
