"""What the tale of the empty place in the table has besides ./mendeleev.py: cards of the elements, each family in a colour
of its own, which go to their places on a board (`elementrows`, `elementgap`, `elementcross`), a calendar with a day torn
out, and what lay on the desks and stood in the rooms of those two. src/props/modelled/blank-place.ts says when what goes.
The strokes of the Japanese signs are those of the hand that writes on the stage (src/parts/writing), in ./blank_place.json."""
import json
import os
from math import cos, pi, sin
from random import Random

import kit
from kit import Matrix, Part, ball, block, lathe, tube
from measuring import arc, bar, disc, done, flat, move, smaller, stroke, turned
from mendeleev import LETTERS, box, frame, galliumdrop, rect, rod, text
from mendeleev import start as begun
from signs import ribbon

with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "blank_place.json")) as file:
    STROKES = json.load(file)
# (For how much water there is.)
LETTERS.update({"m": [[(.06, 0), (.06, .62)], [(.06, .42), (.18, .60), (.30, .56), (.33, .44), (.33, 0)], [(.33, .42), (.45, .60), (.57, .56), (.60, .44), (.60, 0)]],
                "L": [[(.10, 1), (.10, 0), (.52, 0)]]})
MADE = ("elementrows", "elementgap", "elementcross", "atomroom", "tornmonth", "monthstand", "carddesk", "cheeseshelf",
        "wantedsheet", "labbalance", "oreheap", "photoboard", "tablescope", "meltdish", "sixgrains", "bookcase", "fourstuffs",
        "atomweights", "waterscale", "fizzbowl", "foilandlump", "everless", "raycompare", "letterback", "graindish",
        "cardcross", "sameroom", "watercubes", "labnote", "scopeview")
# One colour for each family: whoever cannot read the names sees by it what is like what.
FAMILY = {"soft": (.70, .36, .31), "pairs": (.78, .56, .29), "light": (.47, .56, .35), "stone": (.27, .49, .49),
          "crumbles": (.33, .44, .62), "smells": (.52, .41, .60), "sharp": (.71, .45, .52)}


def start():
    p = begun()
    kit.STUFFS.update({name: (rgb, 0.) for name, rgb in {
        **FAMILY, "hollow-place": (.17, .25, .30), "sheet": (.93, .88, .76), "sheet-deep": (.80, .72, .56),
        "sunday": (.70, .31, .27), "cheese": (.86, .67, .34), "cheese-cut": (.95, .85, .60), "rind": (.71, .49, .24),
        "ore": (.30, .24, .23), "ore-lit": (.52, .40, .33), "ore-deep": (.19, .16, .17), "sepia": (.62, .52, .40),
        "sepia-pale": (.83, .74, .60), "sepia-deep": (.34, .27, .22), "sepia-dark": (.20, .16, .15), "mount": (.13, .13, .14),
        "back-red": (.40, .23, .20), "back-brown": (.36, .27, .20), "back-green": (.27, .32, .27), "back-sand": (.56, .49, .38),
        "back-blue": (.26, .31, .36), "back-plum": (.34, .26, .29), "copper-old": (.66, .37, .25), "iron-old": (.27, .27, .29), "gold-old": (.80, .61, .27), "cork": (.61, .45, .30), "bean": (.45, .20, .20),
        "foil": (.79, .81, .83), "foil-lit": (.91, .92, .93), "foil-deep": (.61, .64, .67), "arsenic": (.45, .46, .49), "arsenic-lit": (.62, .63, .65),
        "arsenic-deep": (.31, .32, .35), "violet-lit": (.72, .58, .86), "violet-deep": (.44, .32, .62), "flame": (.78, .62, .86), "brew": (.45, .39, .26),
        "board-black": (.15, .20, .19), "snow": (.90, .92, .93), "scope-dark": (.020, .020, .030), "scope-field": (.045, .042, .065), "scope-glow": (.105, .075, .165), "scope-near": (.21, .14, .32),
    }.items()})
    return p


def fewer(line, off):
    """The same stroke with as few places as it can do with: what is small needs no more."""
    (a, b), (c, d) = line[0], line[-1]
    if len(line) < 3:
        return line
    if (a, b) == (c, d):
        # (What goes all round is two strokes, up to where it is furthest off and back.)
        half = max(range(len(line)), key=lambda i: (line[i][0] - a) ** 2 + (line[i][1] - b) ** 2)
        return fewer(line[:half + 1], off)[:-1] + fewer(line[half:], off)
    long = max(1e-6, ((c - a) ** 2 + (d - b) ** 2) ** .5)
    far = [abs((c - a) * (v - b) - (d - b) * (u - a)) / long for u, v in line]
    most = max(range(len(line)), key=far.__getitem__)
    return [line[0], line[-1]] if far[most] <= off else fewer(line[:most + 1], off)[:-1] + fewer(line[most:], off)


def words(part, said, x, z, high, y, of, down=False, most=None, heavy=.098, off=.024):
    """Signs so high about (x, z), beside each other or, as on a card, one under the other; no longer in all than `most`."""
    step = high * (.99 if down else .96)
    if most and step * len(said) > most:
        high, step = high * most / (step * len(said)), most / len(said)
    for i, sign in enumerate(said):
        at = (i - (len(said) - 1) / 2) * step
        a, b = (x, z - at) if down else (x + at, z)
        # (Small ones stand to the right above in a column.)
        if down and sign == "ッ":
            a, b = a + high * .10, b + high * .12
        for line in STROKES[sign]:
            ribbon(part, fewer(line, off), heavy, of, (a - high / 2, b - high / 2), high, y)


def card(name, x, z, wide, high, said, of, weight=None, size=.12, off=.024):
    """A card of one element, which goes by itself."""
    part = Part(name)
    rect(part, x, z, wide, high, -.022, of, .03)
    up = .080 if weight else 0
    words(part, said, x, z + up, size, -.028, "ivory", True, high - (.25 if weight else .06), off=off)
    if weight:
        text(part, weight, x, z - high / 2 + .085, .092, -.028, "ivory")
    return part


def hollow(name, x, z, wide, high):
    """A place that nothing is in."""
    part = Part(name)
    rect(part, x, z, wide, high, -.012, "honey", .03)
    rect(part, x, z, wide - .03, high - .03, -.014, "hollow-place", .022)
    return part


ROW = [("Li", "リチウム", "soft"), ("Be", "ベリリウム", "pairs"), ("B", "ホウ素", "light"), ("C", "炭素", "stone"),
       ("N", "チッ素", "crumbles"), ("O", "酸素", "smells"), ("F", "フッ素", "sharp"),
       ("Na", "ナトリウム", "soft"), ("Mg", "マグネシウム", "pairs"), ("Al", "アルミ", "light"), ("Si", "ケイ素", "stone"),
       ("P", "リン", "crumbles"), ("S", "イオウ", "smells"), ("Cl", "塩素", "sharp"),
       ("K", "カリウム", "soft")]
SIGN = {name: (said, of) for name, said, of in ROW}


def elementrows():
    """The fifteen lightest without hydrogen that were known, as they lie once they have been folded by sevens; in one line they are narrower."""
    p = start()
    frame(p, "ink")
    cards = [card(name, -1.38 + .46 * (i % 7), 1.61 - .61 * (i // 7), .218, .56, said, of, size=.110, off=.06)
             for i, (name, said, of) in enumerate(ROW)]
    hops = []
    for i in (0, 7):
        hop = Part(f"hop-{i // 7}")
        hops.append(hop)
        a = -1.652 + .236 * i
        line = [(a + 1.652 * t / 9, 1.34 + .30 * sin(pi * t / 9)) for t in range(10)]
        stroke(hop, line, .022, -.03, "honey")
        flat(hop, [(line[-1][0] - .052, 1.40), (line[-1][0] + .002, 1.31), (line[-1][0] + .046, 1.41)], -.03, "honey")
        text(hop, "7", a + .826, 1.73, .13, -.03, "honey")
    bands = Part("bands")
    for i in range(7):
        rect(bands, -1.38 + .46 * i, 1, .30, 1.80, -.012, "slate")
    done("elementrows", pictures=[p, bands, *hops, *cards])


def gapped(n):
    return -1.425 + .57 * n


def elementgap():
    """Two rows of the table, and the places of those that are not known yet in the lower one."""
    p = start()
    frame(p, "ink")
    for n, name in enumerate(("Mg", "Al", "Si", "P", "S", "Cl")):
        said, of = SIGN[name]
        part = card("top", gapped(n), 1.475, .45, .80, said, of, {"Mg": "24", "Al": "27", "Si": "28", "P": "31", "S": "32", "Cl": "35.5"}[name], .165)
        p.places += part.places
        p.faces += [tuple(len(p.places) - len(part.places) + i for i in f) for f in part.faces]
        p.stuffs += part.stuffs
    lower = [card("zinc", gapped(0), .525, .45, .80, "亜鉛", "pairs", "65", .165),
             card("arsenic", gapped(3), .525, .45, .80, "ヒ素", "crumbles", "75", .165),
             card("selenium", gapped(4), .525, .45, .80, "セレン", "smells", "79", .165),
             card("bromine", gapped(5), .525, .45, .80, "臭素", "sharp", "80", .165),
             hollow("empty-al", gapped(1), .525, .45, .80), hollow("empty-si", gapped(2), .525, .45, .80),
             card("gallium", gapped(1), .525, .45, .80, "ガリウム", "light", None, .165),
             card("germanium", gapped(2), .525, .45, .80, "ゲルマニウム", "stone", None, .165)]
    ask = Part("ask")
    for n in (1, 2):
        text(ask, "?", gapped(n), .525, .30, -.020, "honey")
    done("elementgap", pictures=[p, *lower, ask])


def elementcross():
    """The empty place in the middle, and those above, below and beside it."""
    p = start()
    frame(p, "ink")
    at = lambda n: -1.17 + .78 * n
    def tile(x, z, said, of):
        rect(p, x + .008, z - .012, .66, .47, -.018, "black", .035)
        rect(p, x, z, .66, .47, -.022, of, .035)
        words(p, said, x, z, .19, -.028, "ivory", most=.60)
    tile(at(1), 1.62, "アルミ", "light")
    tile(at(1), .38, "インジウム", "light")
    tile(at(0), 1, "亜鉛", "pairs")
    tile(at(3), 1, "ヒ素", "crumbles")
    for n in (1, 2):
        rect(p, at(n), 1, .66, .47, -.012, "honey" if n == 1 else "slate", .035)
        rect(p, at(n), 1, .63, .44, -.014, "hollow-place", .026)
    text(p, "?", at(2), 1, .24, -.02, "steel")
    ask = Part("ask")
    text(ask, "?", at(1), 1, .27, -.021, "honey")
    def arrow(name, x, z, u, v, long):
        """From (x, z) on, along (u, v)."""
        part = Part(name)
        a, b = (x, z), (x + u * long, z + v * long)
        bar(part, a, (b[0] - u * .05, b[1] - v * .05), .042, -.031, "shine")
        flat(part, [(b[0] - u * .09 - v * .075, b[1] - v * .09 + u * .075), b, (b[0] - u * .09 + v * .075, b[1] - v * .09 - u * .075)][::-1], -.032, "shine")
        return part
    down, up = arrow("down", at(1), 1.42, 0, -1, .22), arrow("up", at(1), .58, 0, 1, .22)
    right = arrow("right", at(0) + .27, 1, 1, 0, .24)
    left = Part("left")
    stroke(left, [(at(3) - .20, 1.26), (at(3) - .34, 1.36), (at(2), 1.40), (at(1) + .46, 1.34), (at(1) + .32, 1.20)], .042, -.031, "shine")
    flat(left, [(at(1) + .235, 1.12), (at(1) + .375, 1.17), (at(1) + .275, 1.27)], -.032, "shine")
    middle = Part("middle")
    text(middle, "4.8", at(1), 1, .20, -.036, "ivory")
    whole = Part("whole")
    text(whole, "5.9", at(1), 1, .21, -.036, "shine")
    weighed = Part("weighed")
    words(weighed, "はかった数", .84, 1.66, .125, -.028, "ivory", off=.05)
    text(weighed, "4.7", 1.42, 1.655, .20, -.028, "steel")
    done("elementcross", pictures=[p, ask, down, up, right, left, middle, whole, weighed])


def atomroom():
    """How much each weighs, and how much room as many of them take up: the strips are as long as the numbers of 1871."""
    p = start()
    frame(p, "ink")
    words(p, "原子の重さ", -.72, 1.74, .125, -.02, "ivory")
    words(p, "場所の広さ", .80, 1.74, .125, -.02, "ivory")
    parts = []
    for i, (name, said, of, weight, room) in enumerate((("zinc", "亜鉛", "pairs", "65", 9), ("wanted", "?", "hollow-place", "68", 11.5), ("arsenic", "ヒ素", "crumbles", "75", 14))):
        z = 1.38 - .47 * i
        rect(p, -1.36, z, .52, .36, -.018, of if i != 1 else "honey", .03)
        if i == 1:
            rect(p, -1.36, z, .49, .33, -.02, "hollow-place", .022)
            text(p, "?", -1.36, z, .22, -.026, "honey")
        else:
            words(p, said, -1.36, z, .19, -.026, "ivory")
        number = Part(f"{name}-weight")
        text(number, weight, -.72, z, .22, -.022, "honey" if i == 1 else "ivory")
        strip = Part(f"{name}-room")
        wide = room * .118
        rect(strip, -.14 + wide / 2, z, wide, .30, -.018, "brass" if i == 1 else "teal", .03)
        for j in range(8):
            disc(strip, -.14 + (j + .5) * wide / 8, z, .052, -.022, "ivory", 10)
        parts += [number, strip]
    done("atomroom", pictures=[p, *parts])


def month(p, torn, k=1.0, x0=0.0, z0=1.0):
    """A month that begins on a Wednesday: the eighth, the fifteenth and the twenty-second are under each other."""
    at = lambda n: (x0 + ((n + 2) % 7 - 3) * .455 * k, z0 + (.40 - ((n + 2) // 7) * .272) * k)
    rect(p, x0, z0 + .755 * k, 3.2 * k, .24 * k, -.016, "sheet-deep", .03 * k)
    for i, sign in enumerate("日月火水木金土"):
        words(p, sign, x0 + (i - 3) * .455 * k, z0 + .755 * k, .165 * k, -.020, "sunday" if i == 0 else "ink")
    for n in range(1, 32):
        if n != torn:
            x, z = at(n)
            text(p, str(n), x, z, .152 * k, -.018, "sunday" if (n + 2) % 7 == 0 else "ink")
    return at


def tornmonth():
    p, marks, answer, fifteen = start(), Part("marks"), Part("answer"), Part("fifteen")
    frame(p, "sheet")
    at = month(p, 15)
    x, z = at(15)
    # The paper has gone there; what is left of its edge is white.
    edge = [(-.20, .10), (-.11, .125), (-.03, .105), (.07, .13), (.19, .10), (.21, .02), (.195, -.06), (.205, -.11), (.10, -.125), (.02, -.108), (-.08, -.13), (-.19, -.105), (-.215, -.03), (-.20, .04)][::-1]
    hole = Part("hole")
    flat(hole, [(x + a * 1.09, z + b * 1.12) for a, b in edge], -.018, "ivory")
    flat(hole, [(x + a, z + b) for a, b in edge], -.020, "sheet-deep")
    text(hole, "?", x, z, .16, -.024, "sunday")
    for n in (8, 14, 16, 22):
        a, b = at(n)
        ring = arc(a, b, .128, 0, 360, 22)
        for u, v in zip(ring, ring[1:]):
            bar(marks, u, v, .018, -.022, "brass")
    rect(answer, x, z, .40, .235, -.026, "honey", .04)
    text(answer, "15", x, z, .17, -.030, "ink")
    text(fifteen, "15", x, z, .152, -.018, "ink")
    done("tornmonth", pictures=[p, hole, marks, answer, fifteen])


def monthstand():
    """Such a month for a table, on two feet; a slip of paper goes before one of its days."""
    p, slip = start(), Part("slip")
    picture, k, z0 = Part("month"), .132, .165
    rect(picture, 0, z0, .468, .262, -.0125, "sheet", .008)
    at = month(picture, None, k, 0, z0)
    for part in (picture,):
        for place in part.places:
            place.y = -.0125 + (place.y + .0125) * .12 if place.y < -.0125 else place.y
    box(p, (0, .006, z0), (.488, .022, .284), "walnut", .004)
    for s in (-1, 1):
        box(p, (s * .17, .03, .012), (.028, .15, .024), "walnut", .004)
    x, z = at(15)
    rect(slip, x, z, .070, .050, -.0175, "honey", .004)
    text(slip, "?", x, z, .036, -.0185, "ink")
    done("monthstand", [p], [picture, slip])


def laid(part, drawn, x, y, z, degrees, scale=1.0):
    """What was drawn upright lies on the table, turned."""
    to = Matrix.Translation((x, y, z)) @ Matrix.Rotation(degrees * pi / 180, 4, "Z") @ Matrix.Rotation(-pi / 2, 4, "X") @ Matrix.Scale(scale, 4)
    first = len(part.places)
    part.places += [to @ q for q in drawn.places]
    part.faces += [tuple(first + i for i in f) for f in drawn.faces]
    part.stuffs += drawn.stuffs


def held(name, tip, long, slope, toward, of, thick=.0026, prongs=False):
    """A pen or a pair of tweezers as fingers have it: its end at `tip`, and it goes up from there, `toward` those who watch (-1) or away from them (1)."""
    part, a = Part(name), slope * pi / 180
    at = lambda far, aside=0.0: (tip[0] + aside, tip[1] + toward * far * cos(a), tip[2] + far * sin(a))
    if prongs:
        for side in (-1, 1):
            part.add(*tube([at(0, side * .0012), at(.45 * long, side * .0052), at(.96 * long, side * .0016)], [.0009, .0021, .0024], 5), of)
        part.add(*tube([at(.90 * long), at(long)], .0034, 6), of)
    else:
        # (Blunt behind: seen from over it, a thin end there would pass for the one that writes.)
        part.add(*tube([at(0), at(.026)], [.0005, .0032], 6), "steel")
        part.add(*tube([at(.022), at(.4 * long), at(long)], [.0036, thick * 1.5, thick * 1.7], 7), of)
    return part


# The cards of the desk, each family in its colour as on the boards: names, weights, and two that nobody has seen yet.
DESK = [[("マグネシウム", 24, "pairs"), ("アルミ", 27, "light"), ("ケイ素", 28, "stone"), ("リン", 31, "crumbles"), ("イオウ", 32, "smells")],
        [("亜鉛", 65, "pairs"), None, None, ("ヒ素", 75, "crumbles"), ("セレン", 79, "smells")]]


def deskcard(name, it, x, y, z, degrees=0.0, k=1.0):
    """One of them, on the table; without a name it has a question mark."""
    part, drawn = Part(name), Part("drawn")
    wide, high = .125 * k, .185 * k
    rect(drawn, 0, 0, wide, high, 0, it[2] if it else "ivory", .010)
    if it:
        words(drawn, it[0], 0, .017 * k, .036 * k, -.0012, "ivory", True, .122 * k, off=.05)
        if it[1]:
            text(drawn, str(it[1]), 0, -.070 * k, .025 * k, -.0012, "ivory")
    else:
        rect(drawn, 0, 0, wide - .010, high - .010, -.0006, "sheet", .007)
        text(drawn, "?", 0, 0, .092 * k, -.0014, "sunday")
    laid(part, drawn, x, y, z, degrees)
    return part


def carddesk():
    """The cards on the desk, each at the place where it lies in the end; those that come later lie over the question marks."""
    p = start()
    box(p, (0, 0, .004), (.69, .40, .008), "sheet-deep", .002)
    chance, cards = Random(1869), []
    for r, row in enumerate(DESK):
        for c, it in enumerate(row):
            cards.append(deskcard(f"card-{r}{c}", it, -.256 + .128 * c, .092 - .184 * r, .0100 + .0007 * ((r * 5 + c) % 3), chance.uniform(-1.5, 1.5), k=.80))
    for c, name, of in ((1, "ガリウム", "light"), (2, "ゲルマニウム", "stone")):
        cards.append(deskcard(f"found-{c}", (name, None, of), -.256 + .128 * c, -.092, .0132, chance.uniform(-1.2, 1.2), k=.80))
    done("carddesk", [p, *cards])


def cardcross():
    """An empty place among its neighbours on the desk: above, below, to the left, and to the right beyond another empty one."""
    p, k, parts = start(), .80, []
    box(p, (0, 0, .004), (.62, .53, .008), "sheet-deep", .002)
    for c, r, it in ((1, 0, ("アルミ", 27, "light")), (0, 1, ("亜鉛", 65, "pairs")), (1, 1, None), (2, 1, None), (3, 1, ("ヒ素", 75, "crumbles")), (1, 2, ("インジウム", 113, "light"))):
        x, y = -.216 + .144 * c, .170 - .170 * r
        parts.append(deskcard(f"card-{r}{c}", it, x, y, .0100, k=k))
        if it:
            mark, drawn = Part(f"mark-{r}{c}"), Part("drawn")
            for a, b, w, h in ((0, .0775, .114, .007), (0, -.0775, .114, .007), (.0535, 0, .007, .162), (-.0535, 0, .007, .162)):
                rect(drawn, a, b, w, h, 0, "honey")
            laid(mark, drawn, x, y, .0108, 0)
            parts.append(mark)
    done("cardcross", [p, *parts])


def sameroom():
    """As many grains of zinc, of arsenic and of what is between them, each as a rod as thick as the others, with its weight; and beside each a rod of water that is as large, with how much that is."""
    p, high = start(), .0185
    box(p, (0, 0, .014), (.82, .20, .028), "darkwood", .006)
    box(p, (0, 0, .0295), (.80, .18, .003), "felt")
    wanted, weight = Part("wanted"), Part("wanted-weight")
    waters = [Part(f"water-{i}") for i in range(3)]

    def slip(part, x, said):
        rect(part, x, .068, .118, .060, -.104, "ivory", .006)
        text(part, said, x, .068, .034 if len(said) < 5 else .026, -.1052, "ink")
        # (It stands before the board, on a foot of its own.)
        part.add(*block((.118, .012, .060), (x, -.0975, .068)), "sheet-deep")
        part.add(*block((.050, .030, .037), (x, -.094, .0185)), "walnut")

    for i, (middle, long, part, of, top, name) in enumerate(((-.270, 9, p, "silver", "lit", "亜鉛"), (0, 11.5, wanted, "ivory", "ivory", None), (.270, 14, p, "arsenic", "arsenic-lit", "ヒ素"))):
        x, tall, wet = middle - .066, long * high, middle + .066
        box(part, (x, .01, .031 + tall / 2), (.066, .066, tall), of, .004)
        box(part, (x, .01, .0312 + tall), (.058, .058, .001), top)
        waters[i].add(*block((.066, .066, tall), (wet, .01, .031 + tall / 2), .004), "water")
        waters[i].add(*block((.058, .058, .001), (wet, .01, .0312 + tall)), "foam")
        waters[i].add(*block((.040, .001, .003), (wet, -.0236, .031 + tall * .84)), "foam")
        slip(waters[i], wet, f"{long:g}mL")
        slip(p if name else weight, x, ("65g", "68g", "75g")[i])
        if name:
            rect(p, x, .124, .062, .034, -.0245, "board-black", .005)
            words(p, name, x, .124, .025, -.0257, "ivory", off=.03)
    text(wanted, "?", -.066, .031 + 11.5 * high / 2, .080, -.0245, "sunday")
    aside(.065, p, wanted, weight, *waters)
    done("sameroom", [p, wanted, weight, *waters])


def watercubes():
    """A pair of scales for a table: the metal that nobody has seen on the left hand of whoever is behind it, and six cubes of water, each as large, to be laid on the other side."""
    p, k = start(), .165
    beam, metal, mark = Part("beam"), Part("metal"), Part("mark")
    box(p, (0, 0, .010), (.52, .155, .020), "darkwood", .005)
    p.add(*lathe([(.052, .020), (.046, .030), (.020, .044), (.012, .230), (.019, .245), (.019, .264), (.008, .280)], 12), "brass", move(0, .022))
    box(beam, (0, 0, 1.54 * k), (2.09 * k, .095 * k, .085 * k), "wood", .002)
    rod(beam, (0, -.013, .252), (0, -.013, .144), .003, "ink")
    beam.add(*ball(.013, (0, -.010, .254), (1, .5, 1), 10, 5), "honey")
    box(p, (0, .001, .144), (.006, .014, .030), "shine")
    pans = []
    for x, name in ((-k, "water-side"), (k, "metal-side")):
        pan = Part(name)
        box(pan, (x, 0, .454 * k), (1.17 * k, .64 * k, .072 * k), "brass", .002)
        for sign in (-1, 1):
            corner = (x + sign * .090, 0, 1.27 * k)
            rod(pan, (x, 0, 1.54 * k), corner, .0022, "wood")
            for front in (-1, 1):
                rod(pan, corner, (x + sign * .090, front * .046, .49 * k), .0018, "wood")
        pans.append(pan)
    side = .30 * k
    box(metal, (k, 0, .64 * k), (side, side, side), "ivory", .003)
    text(mark, "?", k, .64 * k, .036, -side / 2 - .0008, "sunday")
    cube, stock = Part("water-0"), Part("stock-0")
    for part in (cube, stock):
        box(part, (0, 0, 0), (side, side, side), "water", .003)
        box(part, (0, -side / 2 - .0005, .3 * side), (.76 * side, .001, .05 * side), "foam")
        box(part, (0, 0, side / 2 + .0004), (.82 * side, .82 * side, .0008), "foam")
    box(p, (-.302, .005, .004), (.076, .200, .008), "sheet-deep", .002)
    done("watercubes", [p, beam, *pans, metal, cube, stock], [mark],
         more=[("water", [move(-k + (i % 3 - 1) * side * 1.02, 0, .64 * k + (i // 3) * side) for i in range(6)]),
               ("stock", [move(-.302, .005 + (i % 3 - 1) * .064, .009 + side * (1.5 if i < 3 else .5)) for i in range(6)])])


def cheeseshelf():
    """Large round cheeses on the boards of a rack, with snow on its roof."""
    from table_food import cheese

    p = start()
    for x in (-.92, .92):
        for y in (-.24, .24):
            box(p, (x, y, .80), (.07, .07, 1.60), "darkwood", .008)
    for z in (.30, .80, 1.30):
        box(p, (0, 0, z), (1.92, .56, .045), "wood", .008)
    for s in (-1, 1):
        p.add(*block((2.16, .46, .04)), "darkwood", Matrix.Translation((0, s * .20, 1.70)) @ Matrix.Rotation(-s * .42, 4, "X"))
        p.add(*block((2.14, .45, .05), (0, 0, .045), .02), "snow", Matrix.Translation((0, s * .20, 1.70)) @ Matrix.Rotation(-s * .42, 4, "X"))
    wheel = cheese(detail=20)
    wheel.name = "cheese-0"
    places = [move((i - 1.5) * .43, -.02, z) for z in (.325, .825, 1.325) for i in range(4)][:11]
    cut = cheese(cut=True, detail=20)
    cut.name = "cut"
    for place in cut.places:
        place.x, place.y, place.z = place.x + 1.5 * .43, place.y - .03, place.z + 1.325
    done("cheeseshelf", [p, wheel, cut], more=[("cheese", places)])


def wantedsheet():
    """What is known of somebody whom nobody has seen: a lump without a face, its name and three signs to know it by."""
    p, named, melts, rusts, exactly, marks = start(), Part("named"), Part("melts"), Part("rusts"), Part("exactly"), [Part(f"mark-{i}") for i in range(2)]
    frame(p, "sheet")
    words(p, "人相書き", -1.06, 1.70, .20, -.018, "sunday")
    rect(p, -1.06, .86, 1.10, 1.28, -.014, "sheet-deep", .03)
    lump = [(-.36, -.24), (-.10, -.33), (.20, -.31), (.38, -.12), (.33, .16), (.12, .33), (-.18, .30), (-.40, .06)]
    flat(p, [(-1.06 + x, .84 + z) for x, z in lump], -.018, "steel")
    flat(p, [(-1.06 + x * .86 - .03, .84 + z * .84 + .03) for x, z in lump], -.020, "silver")
    flat(p, [(-1.06 + x, .84 + z) for x, z in ((-.26, .05), (-.02, .20), (.12, .17), (-.14, .0))], -.022, "lit")
    text(p, "?", -1.06, .84, .40, -.026, "ink")
    words(named, "エカアルミニウム", .62, 1.62, .235, -.018, "ink", most=1.96)
    rect(named, .62, 1.44, 1.96, .016, -.016, "sunday")
    words(melts, "低い温度でとける", .50, 1.17, .195, -.018, "ink", most=1.70)
    words(rusts, "空気の中でさびない", .50, .84, .195, -.018, "ink", most=1.70)
    words(exactly, "水の", -.085, .46, .20, -.018, "ink")
    text(exactly, "5.9", .42, .45, .27, -.018, "sunday")
    words(exactly, "倍", .82, .46, .20, -.018, "ink")
    first = Part("about-six")
    words(first, "水のおよそ", .15, .46, .20, -.018, "ink")
    text(first, "6", .80, .45, .27, -.018, "sunday")
    words(first, "倍", 1.05, .46, .20, -.018, "ink")
    for i, part in enumerate(marks):
        ring = arc(1.50, 1.17 - .33 * i, .115, 100, 440, 20)
        stroke(part, ring, .036, -.022, "sunday")
    done("wantedsheet", pictures=[p, named, melts, rusts, exactly, first, *marks])


def aside(by, *parts):
    """Whoever sits at a table has the end of it on their right hand: so much of a thing is moved to the other side."""
    for part in parts:
        for place in part.places:
            place.x += by


def labbalance():
    """A small pair of scales for a table: a grain of silver in one pan, brass weights in the other, and a slate for the answer."""
    p = start()
    box(p, (-.06, 0, .014), (.44, .17, .028), "darkwood", .006)
    p.add(*lathe([(.030, .028), (.026, .040), (.009, .052), (.007, .285), (.013, .295), (.013, .312), (.004, .325)], 8), "brass", move(-.06, .012))
    beam, left, right = Part("beam"), Part("left"), Part("right")
    beam.add(*tube([(-.225, 0, .300), (-.06, 0, .306), (.105, 0, .300)], [.0034, .0058, .0034], 5), "brass")
    beam.add(*tube([(-.06, -.012, .302), (-.06, -.012, .125)], [.0022, .0010], 5), "ink")
    beam.add(*ball(.0095, (-.06, -.012, .306), (1, .5, 1), 8, 4), "honey")
    p.add(*tube([(-.092, -.004, .127), (-.06, -.004, .120), (-.028, -.004, .127)], .0024, 5), "ivory")
    for pan, x in ((left, -.225), (right, .105)):
        for i in range(3):
            a = 2 * pi * i / 3 - pi / 2
            pan.add(*tube([(x, 0, .300), (x + .052 * cos(a), .052 * sin(a), .108)], .0013, 3), "brass")
        pan.add(*lathe([(.012, .092), (.042, .097), (.056, .109), (.054, .111), (.040, .101)], 12, True, False), "brass", move(x))
        pan.add(*lathe([(.040, .1010), (.040, .1012)], 12), "honey", move(x))
    # The grain is there three times: in its dish, between the tweezers, and in the pan. It is as small as they can have it.
    dish, grain = (-.375, .055, .0105), Part("grain-0")
    p.add(*lathe([(.018, .000), (.030, .003), (.042, .011), (.0405, .0125), (.028, .005)], 12, True, False), "foam", move(dish[0], dish[1]))
    p.add(*lathe([(.028, .0045), (.028, .0048)], 10), "slate", move(dish[0], dish[1]))
    chance = Random(5)
    rows = [(r * cos(2 * pi * i / 7) * chance.uniform(.86, 1.1), r * sin(2 * pi * i / 7) * chance.uniform(.86, 1.1), z) for r, z in ((.0070, 0), (.0092, .0055), (.0060, .0115)) for i in range(7)]
    for k, face in enumerate([(7 * k + i, 7 * k + (i + 1) % 7, 7 * k + 7 + (i + 1) % 7, 7 * k + 7 + i) for k in range(2) for i in range(7)]):
        grain.add(rows, [face], ("silver", "steel", "lit", "silver", "slate", "silver", "lit")[k % 7])
    grain.add(rows, [tuple(range(14, 21))], "lit")
    tweezers = held("tweezers", (dish[0], dish[1], dish[2] + .003), .118, 52, 1, "steel", prongs=True)
    for x, r, h in ((.092, .0105, .021), (.117, .0080, .015), (.106, .0055, .010)):
        right.add(*lathe([(r, 0), (r, h), (r * .45, h + .001), (r * .45, h + .004), (r * .7, h + .008)], 8), "honey", move(x, -.014 if r < .006 else .004, .1012))
    slate = Part("slate")
    lean = Matrix.Translation((.255, .02, .0)) @ Matrix.Rotation(-.20, 4, "X")
    slate.add(*block((.158, .010, .128), (0, 0, .066), .002), "walnut", lean)
    slate.add(*block((.140, .004, .110), (0, -.004, .066)), "board-black", lean)
    box(p, (.255, .045, .006), (.12, .05, .012), "walnut", .002)
    first = Part("first")
    text(first, "4.7", 0, .066, .062, -.0068, "ivory")
    for place in first.places:
        place.xyz = lean @ place
    aside(.08, p, beam, left, right, slate, tweezers, first)
    at = move(dish[0] + .08, dish[1], dish[2] - .005)
    done("labbalance", [p, beam, left, right, slate, tweezers, grain], [first], more=[("grain", [at, at, move(-.145, .0, .1012)])])


def oreheap():
    """Fifty-two kilograms of blende are no more than two crates; before them a dish with what came out of it."""
    p, chance = start(), Random(52)
    box(p, (0, .10, .44), (1.70, .62, .05), "wood", .008)
    for x in (-.74, .74):
        for y in (-.12, .32):
            box(p, (x, y, .21), (.07, .07, .42), "darkwood", .006)
    def stone(to, r, of):
        rows = []
        for k, (s, z) in enumerate(((.6, -.6), (1, .0), (.6, .75))):
            rows += [(r * s * cos(2 * pi * (i + .5 * k) / 6) * chance.uniform(.82, 1.15), r * s * sin(2 * pi * (i + .5 * k) / 6) * chance.uniform(.82, 1.15), r * z) for i in range(6)]
        faces = [(6 * k + i, 6 * k + (i + 1) % 6, 6 * k + 6 + (i + 1) % 6, 6 * k + 6 + i) for k in range(2) for i in range(6)]
        for i, face in enumerate(faces):
            to.add(rows, [face], (of, "ore-lit", "ore-deep")[(i * 5 + of.count("e")) % 3])
        to.add(rows, [tuple(range(12, 18))], "ore-lit" if of == "ore" else "brass")
    stones = []
    for i in range(2):
        part = Part(f"stone{i}-0")
        stone(part, .084 + .010 * i, "ore-deep" if i else "ore")
        stones.append(part)
    more = {part.name[:-2]: [] for part in stones}
    names = list(more)
    for x in (-.45, .45):
        for s in (-1, 1):
            box(p, (x, .10 + s * .20, .575), (.62, .022, .22), "pine", .004)
            box(p, (x + s * .30, .10, .575), (.022, .40, .22), "pine", .004)
        for z, many, spread in ((.62, 7, 1), (.70, 5, .72), (.78, 2, .30)):
            for i in range(many):
                a = 2 * pi * i / many + z * 7
                more[names[(i + int(z * 100)) % 2]].append(Matrix.Translation((x + .20 * spread * cos(a), .10 + .115 * spread * sin(a), z)) @ Matrix.Rotation(chance.uniform(0, 6), 4, "Z") @ Matrix.Rotation(chance.uniform(-.5, .5), 4, "X"))
    # The dish stands on a little bench of its own before the crates.
    box(p, (0, -.36, .30), (.50, .30, .04), "wood", .006)
    for x in (-.19, .19):
        box(p, (x, -.36, .14), (.05, .22, .28), "darkwood", .005)
    p.add(*lathe([(.05, .32), (.06, .328), (.115, .350), (.112, .354), (.055, .333)], 22, True, False), "ivory", move(0, -.36))
    p.add(*ball(.010, (0, -.37, .340), (1.2, 1, .8), 8, 5), "lit")
    done("oreheap", [p, *stones], more=list(more.items()))


def bench(p, wide, deep, high):
    """What such a thing stands on, where there is no table for it."""
    box(p, (0, 0, high - .02), (wide, deep, .04), "wood", .008)
    for x in (-1, 1):
        for y in (-1, 1):
            box(p, (x * (wide / 2 - .06), y * (deep / 2 - .06), high / 2 - .02), (.05, .05, high - .04), "darkwood", .004)


def plate(p, x, y, z, wide, said, of, high=.10):
    """A name in the colour of its family, on the front of what it is about."""
    rect(p, x, z, wide, high * 1.6, y, of, .014)
    words(p, said, x, z, high, y - .004, "ivory", most=wide - .04, off=.05)


def atomweights():
    """How heavy an atom of each is, if one of hydrogen is one."""
    p, parts = start(), []
    frame(p, "ink")
    for name, said, of, many, z in (("hydrogen", "水素", "steel", 1, 1.62), ("carbon", "炭素", "stone", 12, 1.20), ("iron", "鉄", "slate", 56, .57)):
        rect(p, -1.34, z, .56, .34, -.018, of, .03)
        words(p, said, -1.34, z, .20, -.024, "ivory")
        part = Part(name)
        parts.append(part)
        rows = max(1, many // 14)
        for i in range(many):
            rect(part, -.90 + .128 * (i % 14), z + ((rows - 1) / 2 - i // 14) * .128, .108, .108, -.018, "honey", .014)
        text(part, str(many), 1.32, z, .30, -.020, "ivory")
    # (It hangs in a study, which has less room than the others.)
    for part in (p, *parts):
        smaller(part, .52)
    done("atomweights", pictures=[p, *parts])


def waterscale():
    """So many times as heavy as water, from four to seven: what was weighed is below, and what was written without a look at it above."""
    p = start()
    frame(p, "ink")
    at = lambda v: (v - 5.5) * .98
    words(p, "水の何倍", -1.12, 1.72, .19, -.020, "ivory", off=.04)
    bar(p, (at(3.95), .52), (at(7.05), .52), .020, -.018, "ivory")
    for i in range(31):
        v = 4 + i / 10
        bar(p, (at(v), .52), (at(v), .60 if i % 10 else .66), .010 if i % 10 else .016, -.018, "ivory")
    for v in (4, 5, 6, 7):
        text(p, str(v), at(v), .34, .20, -.020, "ivory")
    def mark(name, v, z, of, said=None, x=0.0):
        part = Part(name)
        rect(part, at(v), z, .46 if said else .36, .28, -.024, of, .04)
        text(part, f"{v}", at(v), z, .20 if said else .16, -.030, "ink")
        bar(part, (at(v), z - .14), (at(v), .74), .026, -.022, of)
        flat(part, [(at(v) - .055, .76), (at(v), .67), (at(v) + .055, .76)], -.023, of)
        if said:
            words(part, said, at(v) + x, z + .25, .125, -.024, of, off=.04)
        return part
    weighed = mark("weighed", 4.7, 1.16, "steel", "はかった数")
    foretold = mark("foretold", 5.9, 1.46, "honey", "見ないで書いた数", .18)
    low, high = mark("low", 5.5, .98, "steel"), mark("high", 6.2, .98, "steel")
    # (The last two are so near each other that each has its number to one side.)
    def last(name, v, said, x):
        part = Part(name)
        rect(part, at(v) + x, 1.0, .50, .28, -.024, "steel", .04)
        text(part, said, at(v) + x, 1.0, .18, -.030, "ink")
        bar(part, (at(v) + x * .62, .87), (at(v), .72), .024, -.022, "steel")
        disc(part, at(v), .70, .028, -.023, "steel", 10)
        return part
    first, second = last("once", 5.9, "5.90", -.42), last("twice", 5.97, "5.97", .42)
    done("waterscale", pictures=[p, weighed, foretold, low, high, first, second])


def fizzbowl():
    """A bowl of water on a bench: a soft metal swims in it, small bubbles come off it, and from one of the three a flame."""
    p, high = start(), .80
    bench(p, .74, .52, high)
    p.add(*lathe([(.10, 0), (.13, .008), (.205, .060), (.222, .104), (.214, .106), (.196, .064)], 26, True, False), "ivory", move(0, .01, high))
    p.add(*lathe([(.207, .080), (.207, .0805)], 26), "water", move(0, 0, high))
    metal = Part("metal")
    metal.add(*lathe([(.013, 0), (.021, .007), (.019, .016), (.009, .021)], 9), "silver", move(0, 0, high + .076))
    ripple = Part("ripple")
    ripple.add(*lathe([(.031, .0060), (.027, .0080), (.018, .0080)], 12, False, False), "lit", move(0, 0, high + .076))
    # (Tongs hold it over the water first. Whose they are is beside the picture.)
    tongs = Part("tongs")
    for s in (-1, 1):
        tongs.add(*tube([(s * .0205, -.004, high + .160), (.040 + s * .020, -.002, high + .190), (.270, .004 + s * .005, high + .420)], [.0022, .0034, .0040], 6), "steel")
    bubble = Part("bubble-0")
    bubble.add(*ball(.0085, (0, 0, high + .086), n=8, m=5), "lit")
    flame = Part("flame")
    flame.add(*lathe([(.010, 0), (.025, .021), (.019, .055), (.007, .090), (.001, .115)], 10), "flame", move(0, 0, high + .096))
    flame.add(*lathe([(.005, .004), (.013, .019), (.009, .040), (.001, .066)], 8), "lit", move(0, -.016, high + .096))
    names = []
    for name, said in (("lithium", "リチウム"), ("sodium", "ナトリウム"), ("potassium", "カリウム")):
        part = Part(name)
        names.append(part)
        # (It stands on the bench before the bowl, so that who looks at the metal reads it.)
        rect(part, 0, high + .050, .44, .100, -.236, "soft", .010)
        words(part, said, 0, high + .050, .074, -.240, "ivory", most=.40, off=.05)
        box(part, (0, -.228, high + .046), (.40, .010, .092), "darkwood")
    ring = [move(.026 * cos(2 * pi * i / 7), .026 * sin(2 * pi * i / 7)) for i in range(7)]
    done("fizzbowl", [p, metal, ripple, tongs, bubble, flame, *names], more=[("bubble", ring)])


def foilandlump():
    """A metal that has been beaten as thin as paper, and one that breaks under the hammer: they are not alike."""
    p, chance, high = start(), Random(27), .80
    bench(p, 1.64, .56, high)
    # The foil, with the folds of a hand in it and one of its corners up.
    n, m = 9, 6
    def at(i, j):
        x, y = -.72 + .62 * i / (n - 1), -.17 + .36 * j / (m - 1)
        lift = .16 * max(0, (i / (n - 1) + (m - 1 - j) / (m - 1)) - 1.25) ** 1.4
        return (x, y, high + .008 + chance.uniform(0, .020) + lift)
    grid = [at(i, j) for j in range(m) for i in range(n)]
    # (How bright a facet is goes by how it lies, and it is seen from below as well where the corner is up.)
    for j in range(m - 1):
        for i in range(n - 1):
            a = j * n + i
            for face in ((a, a + 1, a + n + 1), (a, a + n + 1, a + n)) if chance.random() < .5 else ((a, a + 1, a + n), (a + 1, a + n + 1, a + n)):
                u, v, w = (kit.Vector(grid[k]) for k in face)
                up = (v - u).cross(w - u).normalized()
                tilt = up.x * .8 - up.y * .6
                p.add(grid, [face], "foil-lit" if tilt < -.10 else "foil-deep" if tilt > .22 else "foil")
                p.add(grid, [face[::-1]], "foil-deep", move(0, 0, -.0012))
    def lump(x, y, r, turn):
        rows = [(r * s * cos(2 * pi * (i + .4 * k) / 6) * chance.uniform(.8, 1.15), r * s * sin(2 * pi * (i + .4 * k) / 6) * chance.uniform(.8, 1.15), r * z) for k, (s, z) in enumerate(((.8, 0), (1, .55), (.55, 1.15))) for i in range(6)]
        to = move(x, y, high) @ turned(turn)
        for i, face in enumerate([(6 * k + i, 6 * k + (i + 1) % 6, 6 * k + 6 + (i + 1) % 6, 6 * k + 6 + i) for k in range(2) for i in range(6)]):
            p.add(rows, [face], ("arsenic", "arsenic-lit", "arsenic-deep")[(i * 2 + i // 6) % 3], to)
        p.add(rows, [tuple(range(12, 18))], "arsenic-lit", to)
    for x, y, r, turn in ((.27, .04, .078, 10), (.41, -.05, .056, 70), (.37, .13, .042, 130), (.50, .06, .034, 20), (.30, -.12, .030, 200), (.55, -.05, .020, 90), (.47, -.13, .018, 10), (.22, -.06, .016, 44), (.59, .08, .015, 5)):
        lump(x, y, r, turn)
    # The hammer lies there still.
    to = move(.66, .06, high + .032) @ turned(76)
    p.add(*tube([(-.20, 0, 0), (.10, 0, 0)], [.013, .011], 8), "wood", to)
    p.add(*block((.056, .130, .052), (.115, 0, 0), .006), "iron-old", to)
    plate(p, -.41, -.288, high - .125, .46, "アルミ", "light")
    plate(p, .41, -.288, high - .125, .46, "ヒ素", "crumbles")
    done("foilandlump", [p])


def everless():
    """What came out of the ore, dissolved and parted again and again: from a tub to a drop, one vessel after the other."""
    p, high, parts = start(), .72, []
    bench(p, 2.34, .50, high)
    for i, (x, r) in enumerate(((-.80, .20), (-.20, .125), (.32, .078), (.78, .046))):
        part = Part(f"part-{i}")
        to = move(x, 0, high)
        if i < 3:
            k = r / .20
            glass = [(.150, 0), (.196, .030), (.200, .090), (.170, .170), (.070, .240), (.055, .330), (.066, .340)]
            part.add(*lathe([(a * k, b * k) for a, b in glass], 18, True, False), "foam", to)
            part.add(*lathe([(a * k * 1.012, b * k) for a, b in ((.196, .030), (.200, .090), (.190, .120))], 18, False, False), ("brew", "honey", "shine")[i], to)
            part.add(*lathe([(.052 * k, .332 * k), (.052 * k, .334 * k)], 12), "ink", to)
        else:
            part.add(*lathe([(.060, 0), (.070, .008), (.105, .026), (.102, .029), (.062, .012)], 18, True, False), "ivory", to)
            part.add(*ball(.017, (0, 0, .015), (1.2, 1, .7), 9, 5), "water", to)
        parts.append(part)
        if i:
            a = (-.80, -.20, .32)[i - 1] + (.20, .125, .078)[i - 1]
            b = x - (r if i < 3 else .105)
            z = high + .07
            bar(part, (a + .035, z), (b - .075, z), .018, -.17, "honey")
            flat(part, [(b - .085, z - .035), (b - .025, z), (b - .085, z + .035)], -.171, "honey")
    done("everless", [p, *parts])


def raycompare():
    """The lines that he had drawn before, and those that he saw now: one of them, a violet one, is in no picture of his."""
    p = start()
    frame(p, "ink")
    seen, violet, name = Part("seen"), Part("violet"), Part("name")
    lines = [(-.62, "water", .020), (-.48, "water", .014), (-.10, "foam", .012), (-.03, "foam", .026), (.44, "edge", .024), (.86, "shine", .012), (.91, "shine", .018), (1.24, "honey", .016), (1.42, "ruby", .026)]
    for part, z, said in ((p, 1.36, "前にかいた絵"), (seen, .52, "見えた光")):
        words(part, said, 1.62 - .5 * .155 * len(said), z + .36, .155, -.020, "ivory", off=.04)
        rect(part, 0, z, 3.26, .46, -.016, "black", .03)
        for x, c, w in lines:
            rect(part, x, z, w, .38, -.022, c)
    for i, (c, w) in enumerate((("violet-deep", .080), ("violet-lit", .040), ("lit", .014))):
        rect(violet, -1.20, .52, w, .42, -.024 - .002 * i, c)
    # (Where it would be in the picture above there is nothing.)
    ring = arc(-1.20, 1.36, .17, 0, 360, 24)
    for i in range(0, 24, 2):
        bar(violet, ring[i], ring[i + 1], .016, -.026, "violet-lit")
    bar(violet, (-1.20, .77), (-1.20, 1.08), .022, -.026, "violet-lit")
    flat(violet, [(-1.255, 1.06), (-1.20, 1.155), (-1.145, 1.06)][::-1], -.027, "violet-lit")
    rect(name, -.60, .96, .92, .28, -.030, "light", .03)
    words(name, "ガリウム", -.60, .96, .185, -.036, "ivory")
    done("raycompare", pictures=[p, seen, violet, name])


def letterback():
    """A letter on the desk that is turned over, and what is written on its back then."""
    p, sheet, rows = start(), Part("sheet"), []
    # (It is so little off the table that one would not see it; without it there would be nothing that stays.)
    box(p, (0, 0, .0006), (.02, .02, .0012), "sheet-deep")
    wide, deep = .30, .21
    drawn = Part("drawn")
    rect(drawn, 0, 0, wide, deep, 0, "sheet", .003)
    chance = Random(17)
    for i in range(8):
        long = wide * (.80 if i % 4 != 3 else .42)
        rect(drawn, -wide * .40 + long / 2, .078 - .021 * i, long * chance.uniform(.94, 1), .0036, -.0006, "ink")
    laid(sheet, drawn, 0, 0, .0052, 0)
    # What is under it is the back.
    under = Part("under")
    rect(under, 0, 0, wide, deep, 0, "ivory", .003)
    first = len(sheet.places)
    sheet.places += [Matrix.Rotation(pi, 4, "Y") @ Matrix.Rotation(-pi / 2, 4, "X") @ q for q in under.places]
    for q in sheet.places[first:]:
        q.z += .0040
    sheet.faces += [tuple(first + i for i in f) for f in under.faces]
    sheet.stuffs += under.stuffs
    for r, row in enumerate((("Na|23", "K|39", "Rb|85"), ("Mg|24", "Zn|65", "Cd|112"))):
        for c, it in enumerate(row):
            sign, weight = it.split("|")
            part, drawn = Part(f"row-{r}{c}"), Part("drawn")
            text(drawn, sign, -.0235, 0, .025, 0, "ink")
            text(drawn, weight, .0225, -.001, .018, 0, "sunday")
            laid(part, drawn, -.095 + .095 * c, .036 - .066 * r, .0072, 0)
            rows.append(part)
    pen = held("pen", (-.115, .020, .0075), .21, 56, -1, "walnut")
    done("letterback", [p, sheet, pen, *rows])


def labnote():
    """A page of a notebook with one number under the other: how many times as heavy as water it was, each time that it was weighed. A pen writes them."""
    p = start()
    box(p, (0, 0, .005), (.225, .300, .010), "back-brown", .003)
    box(p, (0, 0, .0105), (.212, .288, .003), "ivory", .001)
    drawn = Part("drawn")
    for i in range(7):
        rect(drawn, 0, .088 - .036 * i, .180, .0011, 0, "steel")
    words(drawn, "水の何倍", -.030, .118, .026, -.0002, "ink", off=.03)
    laid(p, drawn, 0, 0, .0123, 0)
    parts = []
    for r, said in enumerate(("4.7", "5.5", "6.2", "5.90", "5.97")):
        for n, sign in enumerate(said.replace(".", "")):
            part, drawn = Part(f"n-{r}{n}"), Part("drawn")
            text(drawn, sign if n else sign + ".", -.052 + .030 * n + (.0085 if n else 0), .070 - .036 * r, .027, 0, "sunday" if r > 2 else "ink")
            laid(part, drawn, 0, 0, .0126, 0)
            parts.append(part)
    pen = held("pen", (-.062, .0, .0130), .19, 56, -1, "walnut")
    done("labnote", [p, pen, *parts])


def scopeview():
    """What one sees who looks into that glass: all dark, and one faint violet line."""
    p, line, glow = start(), Part("line"), Part("glow")
    rect(p, 0, .32, 1.14, .64, 0, "scope-dark")
    disc(p, 0, .32, .290, -.004, "scope-field", 40)
    for half, of in ((.022, "scope-glow"), (.012, "scope-near")):
        rect(glow, -.07, .32, 2 * half, .540, -.006 - (.001 if half < .02 else 0), of)
    rect(line, -.07, .32, .0055, .540, -.009, "violet-lit")
    done("scopeview", pictures=[p, glow, line])


def graindish():
    """The grain itself, on a watch-glass: as much of the new metal as there was at first."""
    p, chance = start(), Random(47)
    box(p, (0, 0, .003), (.20, .13, .006), "felt", .002)
    p.add(*lathe([(.022, .006), (.036, .009), (.050, .018), (.0485, .0195), (.034, .011)], 24, True, False), "foam")
    p.add(*lathe([(.034, .0105), (.034, .0108)], 20), "slate")
    rows = [(r * cos(2 * pi * (i + .3 * k) / 7) * chance.uniform(.84, 1.12), r * sin(2 * pi * (i + .3 * k) / 7) * chance.uniform(.84, 1.12), .0108 + z) for k, (r, z) in enumerate(((.0068, 0), (.0088, .0048), (.0056, .0100))) for i in range(7)]
    for k, face in enumerate([(7 * k + i, 7 * k + (i + 1) % 7, 7 * k + 7 + (i + 1) % 7, 7 * k + 7 + i) for k in range(2) for i in range(7)]):
        p.add(rows, [face], ("silver", "steel", "lit", "silver", "slate", "silver", "lit")[k % 7])
    p.add(rows, [tuple(range(14, 21))], "lit")
    for s in (-1, 1):
        p.add(*tube([(.095, .030, .010), (.060, -.012 + s * .007, .011), (.012 + .002 * s, -.034 + s * .003, .0085)], [.0026, .0032, .0012], 6), "steel", move(-.004, -.012))
    done("graindish", [p])


def about(part):
    """All of it turned to look the other way."""
    for place in part.places:
        place.x, place.y = -place.x, -place.y


def bookcase():
    """For the wall of a study: rows of old books, no two of a width, and papers lying between them."""
    p, chance = start(), Random(1834)
    wide, high, deep = 1.64, 2.05, .32
    for s in (-1, 1):
        box(p, (s * (wide / 2 - .02), 0, high / 2), (.04, deep, high), "darkwood", .004)
    box(p, (0, deep / 2 - .01, high / 2), (wide, .02, high), "darkwood")
    box(p, (0, 0, high + .02), (wide + .08, deep + .05, .045), "walnut", .01)
    box(p, (0, 0, .045), (wide, deep, .09), "walnut", .004)
    backs = ("back-red", "back-brown", "back-green", "back-sand", "back-brown", "back-blue", "back-plum", "back-green", "back-sand")
    for row, z in enumerate((.10, .50, .88, 1.25, 1.62)):
        box(p, (0, 0, z - .012), (wide - .05, deep - .02, .024), "darkwood")
        room = (.37, .35, .34, .34, .36)[row]
        x, end = -wide / 2 + .05, wide / 2 - .05
        while x < end - .05:
            if chance.random() < .13 and end - x > .34:
                for k in range(chance.randint(2, 4)):
                    box(p, (x + .15 + chance.uniform(-.012, .012), -.02, z + .016 + .034 * k), (.27, .20, .030), chance.choice(("sheet", "sheet-deep", *backs[:4])))
                x += .32
                continue
            thick, tall = chance.uniform(.050, .086), room * chance.uniform(.62, .84)
            of = chance.choice(backs)
            # (Its foot and its back are seen by nobody.)
            a, b, c, d = x + .002, x + thick - .002, z, z + tall
            p.add([(a, -.13, c), (b, -.13, c), (b, -.13, d), (a, -.13, d), (a, .07, c), (b, .07, c), (b, .07, d), (a, .07, d)],
                  [(0, 1, 2, 3), (3, 2, 6, 7), (1, 5, 6, 2), (4, 0, 3, 7)], of)
            if thick > .070:
                rect(p, x + thick / 2, z + tall * .78, thick - .010, .020, -.1315, "honey")
            x += thick
    # (Whoever it is turned to sees it as it would stand on their own table: open to the far side.)
    about(p)
    # So far before where it is put: a thing at a mark by a wall stands close to it, and turned a little, its end would go
    # into the sill of a window (src/props/modelled/blank-place.ts).
    for place in p.places:
        place.y += .28
    done("bookcase", [p])


def fourstuffs():
    """Nails, a coil of copper wire, a gold ring and a corked flask of nothing but air, on a cloth for a table."""
    p = start()
    box(p, (0, 0, .004), (.60, .26, .008), "slate", .002)
    for x, y, a in ((-.215, -.035, 24), (-.235, .03, -12), (-.19, .055, 48)):
        to = move(x, y, .0125) @ turned(a, "Z") @ turned(90, "Y")
        p.add(*lathe([(.0008, -.052), (.0042, -.040), (.0042, .044), (.0105, .045), (.0105, .050)], 8), "iron-old", to)
    turns = [(-.075 + .030 * cos(t * pi / 5), .030 * sin(t * pi / 5), .013 + .0011 * t) for t in range(41)]
    p.add(*tube([*turns, (-.035, -.045, .012), (-.012, -.062, .012)], .0036, 5), "copper-old")
    ring = [(.055 + .024 * cos(2 * pi * i / 24), -.01 + .024 * sin(2 * pi * i / 24), .0125) for i in range(25)]
    p.add(*tube(ring, .0046, 8), "gold-old")
    at = move(.20, .01, .008)
    p.add(*lathe([(.040, 0), (.056, .010), (.060, .032), (.050, .060), (.022, .084), (.017, .124), (.021, .128)], 18, True, False), "foam", at)
    p.add(*lathe([(.0150, .112), (.0185, .136), (.0165, .142)], 12), "cork", at)
    p.add(*tube([(.20 - .046, -.026, .045), (.20 - .040, -.022, .062), (.20 - .024, -.012, .084)], .0026, 5), "lit")
    done("fourstuffs", [smaller(p, .8)])


def tablescope():
    """A cup of what came of the ore, a spark over it, and a spectroscope whose eyepiece is toward whoever is behind the table."""
    p, spark, high = start(), Part("spark"), .400
    # (The light is bent by 55 degrees in the prism, which stands at the middle.)
    away = (-.819, -.574)
    at = lambda t: (away[0] * t, away[1] * t, high)
    box(p, (-.09, -.055, .014), (.80, .50, .028), "darkwood", .008)
    box(p, (-.09, -.055, .031), (.77, .47, .008), "wood")
    p.add(*lathe([(.105, .034), (.105, .050), (.056, .062), (.026, .090), (.020, .285), (.050, .312), (.098, .320), (.098, .338)], 18), "ink")
    p.add(*lathe([(.092, .310), (.095, .324)], 16), "brass")
    p.add(*lathe([(.050, .338), (.050, high + .040)], 3), "foam", turned(62))
    for path, stand in (((lambda t: at(t)), 1), ((lambda t: (0, t, high)), 1)):
        end = .285 if path(1)[0] else .165
        for r, lo, hi, c in ((.0245, .062, end, "ink"), (.0310, .062, .084, "brass"), (.0310, end - .036, end + .006, "brass"), (.0175, end + .006, end + .034, "ink")):
            p.add(*tube([path(t) for t in (lo, hi)], r, 12), c)
        a, b = path(.070), path(.125)
        rod(p, (a[0], a[1], high - .066), (b[0], b[1], high - .018), .009, "brass")
    x, y, _ = at(.405)
    p.add(*lathe([(.052, .034), (.056, .064), (.062, .092), (.054, .096), (.049, .082)], 14), "ivory", move(x, y))
    p.add(*lathe([(.051, .0865), (.051, .088)], 14), "water", move(x, y))
    # It jumps from one wire, held over the cup, to the other in the water; both come from a coil.
    rod(p, (x - .078, y, .034), (x - .078, y, high + .070), .0062, "darkwood")
    rod(p, (x - .080, y, high + .062), (x + .004, y, high + .062), .0046, "darkwood")
    rod(p, (x, y, high + .064), (x, y, high + .024), .0034, "copper-old")
    rod(p, (x, y, .080), (x, y, high - .026), .0034, "copper-old")
    p.add(*lathe([(.034, 0), (.034, .010), (.027, .012), (.027, .088), (.034, .090), (.034, .100)], 14), "copper-old", move(x + .035, y - .010, .058) @ turned(90, "Y") @ move(0, 0, .075))
    p.add(*tube([(x + .20, y - .01, .060), (x + .22, y + .05, .040), (x - .03, y + .09, .040), (x - .078, y, high + .055)], .0024, 5), "copper-old")
    zig = [(0, 0, high + .024), (.010, .002, high + .010), (-.007, -.002, high + .002), (.007, .002, high - .012), (0, 0, high - .026)]
    for r, c in ((.0085, "violet-lit"), (.0036, "lit")):
        spark.add(*tube([(x + a, y + b, c_) for a, b, c_ in zig], r, 5), c)
    for a in range(6):
        t = 2 * pi * a / 6
        spark.add(*tube([(x + .016 * cos(t), y - .006, high + .016 * sin(t)), (x + .034 * cos(t), y - .006, high + .034 * sin(t))], .0016, 4), "violet-lit")
    for i, (a, b, k) in enumerate(((.225, -.150, .9), (.262, -.085, .7), (.255, -.215, .6))):
        p.add(*lathe([(.040, 0), (.050, .048), (.029, .092), (.006, .112)], 5), ("slate", "brass", "ink")[i], move(a, b, .034) @ turned(31 * i) @ Matrix.Scale(k, 4))
    done("tablescope", [p], [spark])


def meltdish():
    """A dish with a piece of metal that melts between fingers: drops fall from it, and there is a bright bead below."""
    p, lump, pool, drop = start(), Part("lump"), Part("pool"), Part("drop-0")
    k, by = .085, Matrix.Scale(1.4, 4)
    p.add(*lathe([(.44 * k, 0), (.49 * k, .03 * k), (.64 * k, .142 * k), (.63 * k, .167 * k), (.599 * k, .167 * k), (.47 * k, .058 * k)], 28, True, False), "ivory", by)
    p.add(*lathe([(.47 * k, .054 * k), (.47 * k, .058 * k)], 24), "teal", by)
    chance = Random(31)
    rows = [(r * cos(2 * pi * (i + .3 * n) / 8) * chance.uniform(.88, 1.1), .72 * r * sin(2 * pi * (i + .3 * n) / 8) * chance.uniform(.88, 1.1), .0052 + z) for n, (r, z) in enumerate(((.0110, 0), (.0135, .0065), (.0120, .0140), (.0070, .0190))) for i in range(8)]
    for n, face in enumerate([(8 * n + i, 8 * n + (i + 1) % 8, 8 * n + 8 + (i + 1) % 8, 8 * n + 8 + i) for n in range(3) for i in range(8)]):
        lump.add(rows, [face], ("silver", "steel", "lit", "silver", "slate", "silver", "lit", "silver")[n % 8], by)
    lump.add(rows, [tuple(range(24, 32))], "lit", by)
    for a, c in zip(((.0245, .0050), (.0262, .0072), (.0240, .0098), (.0170, .0118), (.0080, .0126)), ("steel", "slate", "silver", "lit")):
        n = ((.0245, .0050), (.0262, .0072), (.0240, .0098), (.0170, .0118), (.0080, .0126)).index(a)
        b = ((.0245, .0050), (.0262, .0072), (.0240, .0098), (.0170, .0118), (.0080, .0126))[n + 1]
        pool.add(*lathe([a, b], 24, False, c == "lit"), c, by)
    pool.add(*ball(.0050, (-.0095, -.0125, .0112), (1.3, .5, .25), 8, 4), "lit", by)
    drop.add(*ball(.0036, (0, 0, 0), (1, 1, 1.35), 8, 6), "lit", by)
    done("meltdish", [p, lump, pool, drop], more=[("drop", [move(1.4 * x, 1.4 * y, .080) for x, y in ((.002, -.001), (-.003, .002), (.001, .001), (-.001, -.002))])])


def sixgrains():
    """Six grains on a cloth that tweezers push together until they are one, and a small red bean beside them to see how small they are."""
    p, grain, ingot = start(), Part("grain-0"), Part("ingot")
    box(p, (0, 0, .004), (.250, .100, .008), "wood", .002)
    box(p, (0, 0, .0085), (.242, .092, .002), "felt")
    shape = [(.0084, 0), (.0100, .0040), (.0086, .0082), (.0048, .0100)]
    grain.add(*lathe(shape, 9), "silver")
    ingot.add(*lathe(shape, 9), "silver", move(-.0895, .006, .0095))
    bean = move(.098, .006, .0095) @ turned(24)
    p.add(*ball(.0145, (0, 0, .0140), (1.28, 1, .97), 14, 8), "bean", bean)
    p.add(*tube([(-.007, -.0138, .0150), (0, -.0146, .0158), (.007, -.0138, .0150)], .0014, 5), "ivory", bean)
    tweezers = held("tweezers", (-.1015, .006, .0125), .118, 52, 1, "steel", prongs=True)
    done("sixgrains", [p, grain, ingot, tweezers], more=[("grain", [move(-.022 + (i - 2.5) * .027, .006, .0095) for i in range(6)])])


def bust(part, x, z, k, coat, skin, hair, beard=None, moustache=False, glasses=False, bald=0.0):
    """Head and shoulders in four browns, so many metres high; a likeness goes no further than hair and beard."""
    s = lambda pts: [(x + a * k, z + b * k) for a, b in pts]
    flat(part, s([(-.36, -.42), (.36, -.42), (.36, -.27), (.24, -.17), (.08, -.11), (-.08, -.11), (-.24, -.17), (-.36, -.27)]), -.0060, coat)
    flat(part, s([(-.065, -.12), (0, -.27), (.065, -.12)]), -.0064, "sepia-pale")
    flat(part, s([(-.055, -.20), (.055, -.20), (.055, .0), (-.055, .0)]), -.0062, "sepia")
    head = [(.118 * cos(2 * pi * i / 18), .075 + .158 * sin(2 * pi * i / 18)) for i in range(18)]
    flat(part, s([(a * 1.17, b * 1.02 + (.026 - bald if b > .06 else -.004)) for a, b in head]), -.0066, hair)
    flat(part, s([(a, min(b, .172 + bald)) for a, b in head]), -.0070, skin)
    if beard:
        flat(part, s([(-.112, .035), (-.06, -.002), (.06, -.002), (.112, .035), (.10, -.075), (.045, -.135), (-.045, -.135), (-.10, -.075)][::-1]), -.0073, beard)
        flat(part, s([(-.03, -.022), (.03, -.022), (.02, -.034), (-.02, -.034)][::-1]), -.0076, "sepia-deep")
    else:
        flat(part, s([(-.028, -.026), (.028, -.026), (.018, -.036), (-.018, -.036)][::-1]), -.0073, "sepia-deep")
    if moustache:
        flat(part, s([(-.072, .008), (-.02, .016), (0, .010), (.02, .016), (.072, .008), (.03, -.014), (-.03, -.014)][::-1]), -.0078, "sepia-dark")
    for t in (-.045, .045):
        flat(part, s([(t - .020, .083), (t + .020, .083), (t + .014, .092), (t - .014, .092)]), -.0075, "sepia-dark")
        flat(part, s([(t - .027, .116), (t + .027, .116), (t + .022, .125), (t - .022, .125)]), -.0074, "sepia-deep")
        if glasses:
            ring = [(x + (t + .032 * cos(2 * pi * i / 12)) * k, z + (.088 + .026 * sin(2 * pi * i / 12)) * k) for i in range(13)]
            for a, b in zip(ring, ring[1:]):
                bar(part, a, b, .005 * k, -.0079, "sepia-dark")
    flat(part, s([(-.013, .036), (.013, .036), (.006, .08), (-.006, .08)]), -.0074, "sepia")


def photoboard():
    """Four photographs on a black mount, as it was made in 1886: whose is where, and how large each is."""
    p, picture, ring = start(), Part("pictures"), Part("ring")
    lean = Matrix.Translation((0, .05, .012)) @ Matrix.Rotation(-.22, 4, "X")
    p.add(*block((.66, .010, .44), (0, .005, .22), .002), "mount", lean)
    p.add(*block((.10, .012, .36)), "walnut", Matrix.Translation((0, .196, .170)) @ Matrix.Rotation(.41, 4, "X"))
    p.add(*block((.70, .07, .014), (0, .03, .007), .003), "walnut")
    def photo(x, z, w, h, **looks):
        rect(picture, x, z, w + .010, h + .010, -.0030, "sepia-pale")
        rect(picture, x, z, w, h, -.0040, "sepia")
        bust(picture, x, z - h * .04, w / .74, **looks)
    photo(-.213, .215, .185, .285, coat="sepia-dark", skin="sepia-pale", hair="sepia-deep", beard="sepia-deep", glasses=True, bald=.012)
    photo(.213, .215, .185, .285, coat="sepia-dark", skin="sepia-pale", hair="sepia", beard="sepia", bald=.014)
    photo(0, .318, .112, .146, coat="sepia-dark", skin="sepia-pale", hair="sepia-dark", moustache=True)
    photo(0, .116, .112, .146, coat="sepia-dark", skin="sepia-pale", hair="sepia-deep")
    for w, h, x, z in ((.142, .006, 0, .400), (.142, .006, 0, .236), (.006, .17, -.068, .318), (.006, .17, .068, .318)):
        rect(ring, x, z, w, h, -.0085, "honey")
    for part in (picture, ring):
        for place in part.places:
            place.xyz = lean @ place
    # (Low enough for whoever sits behind it to be seen over it.)
    for part in (p, picture, ring):
        smaller(part, .74)
    done("photoboard", [p], [picture, ring])
