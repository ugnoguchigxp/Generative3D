"""What the tale of the ship that lost its steam has: the map of a harbour on which lines are drawn from three landmarks
(`fixchart`), sums as cards, one for each (`sumcards`), the figures of one of them (`sumfigures`), whose sums are whose
(`workbars`), a map that four have drawn, each for themselves (`samemap`), a large grey ship that goes on without its engine
(`coastship`), the sea before its bow with a sailing boat that crosses there (`bowview`), a stand with the machine that
tells where north is and a compass (`shipcompass`), why the needle of a compass is off (`needleoff`), and what lies on the table of those who
work there: that map (`tablechart`) and an open notebook (`logbook`), and the camera of whoever watches them (`camcorder`);
and, as large as they are, what goes with the whole ship from outside: a sailing boat (`sloop`), its anchor (`bower`) and a pier (`longpier`). src/props/modelled/blasts.ts says when what goes."""
from math import atan2, cos, pi, sin

from mathutils import Matrix, Vector

import kit
import measuring
from kit import Part, ball, block, lathe, rings, tube
from measuring import bar, disc, flat, move, stroke, turned

STUFFS = {
    "map-shoal": (0.70, 0.76, 0.72), "map-deep": (0.42, 0.58, 0.65), "map-land": (0.80, 0.72, 0.54), "map-coast": (0.55, 0.47, 0.34),
    "map-line": (0.22, 0.27, 0.36), "map-bad": (0.68, 0.30, 0.24), "map-ship": (0.30, 0.33, 0.38), "map-edge": (0.36, 0.38, 0.40),
    "map-pale": (0.93, 0.91, 0.84), "map-good": (0.86, 0.62, 0.26), "map-tower": (0.40, 0.36, 0.40),
    "bars-back": (0.20, 0.24, 0.29), "bars-row": (0.27, 0.31, 0.37), "bars-ship": (0.36, 0.56, 0.72), "bars-mark": (0.84, 0.58, 0.32),
    "bars-line": (0.88, 0.85, 0.74), "bars-over": (0.72, 0.32, 0.26), "bars-halo": (0.95, 0.88, 0.58), "bars-ink": (0.17, 0.20, 0.25),
    "khaki": (0.74, 0.67, 0.50), "crop": (0.20, 0.17, 0.16), "face-deep": (0.50, 0.35, 0.27), "face-pale": (0.86, 0.69, 0.57), "polo": (0.45, 0.55, 0.64),
    "helicopter": (0.35, 0.40, 0.36), "ink": (0.12, 0.18, 0.21),
    "hull": (0.65, 0.69, 0.72), "hull-deep": (0.42, 0.45, 0.49), "hull-red": (0.52, 0.30, 0.27), "deck": (0.36, 0.38, 0.41), "deck-line": (0.82, 0.81, 0.74),
    "pane": (0.23, 0.28, 0.34), "bronze-blade": (0.70, 0.55, 0.32), "sea-top": (0.42, 0.57, 0.64), "sea-low": (0.26, 0.41, 0.50), "crest": (0.82, 0.88, 0.88),
    "buoy": (0.70, 0.34, 0.26), "sky": (0.72, 0.78, 0.80), "far-land": (0.55, 0.58, 0.52), "far-sea": (0.48, 0.62, 0.68),
    "pier": (0.62, 0.61, 0.57), "pier-deep": (0.44, 0.44, 0.43), "sail": (0.93, 0.91, 0.84), "cloth": (0.79, 0.78, 0.73), "spray": (0.60, 0.70, 0.74), "seam": (0.62, 0.60, 0.54), "yacht": (0.62, 0.36, 0.28), "mast": (0.45, 0.34, 0.25), "sailor": (0.28, 0.33, 0.44),
    "stand": (0.42, 0.45, 0.48), "stand-deep": (0.29, 0.31, 0.35), "dial": (0.90, 0.88, 0.80), "dial-ink": (0.22, 0.24, 0.28), "north": (0.72, 0.30, 0.24), "glow-dial": (0.66, 0.86, 0.80), "dial-off": (0.33, 0.35, 0.37),
}


def start():
    measuring.fresh()
    kit.STUFFS.update({name: (rgb, 0.0) for name, rgb in STUFFS.items()})


def box(part, at, size, of, bevel=0.0):
    part.add(*block(size, at, bevel), of)


def rect(part, x0, z0, x1, z1, y, of):
    flat(part, [(x0, z0), (x1, z0), (x1, z1), (x0, z1)], y, of)


def seen_from_above(part, x, z, long, y, of, turn=0.0):
    """A ship as on a map, its bow to the right."""
    shape = [(-.5, -.13), (.18, -.15), (.36, -.10), (.5, 0), (.36, .10), (.18, .15), (-.5, .13)]
    a = turn * pi / 180
    flat(part, [(x + long * (u * cos(a) - v * sin(a)), z + long * (u * sin(a) + v * cos(a))) for u, v in shape], y, of)


# --- the landmarks: a lighthouse, a tower and a tank on legs, each `big` high and standing on (x, z) ---
def lighthouse(part, x, z, big, y):
    flat(part, [(x - .16 * big, z), (x + .16 * big, z), (x + .10 * big, z + .74 * big), (x - .10 * big, z + .74 * big)], y, "map-pale")
    flat(part, [(x - .14 * big, z + .24 * big), (x + .14 * big, z + .24 * big), (x + .12 * big, z + .46 * big), (x - .12 * big, z + .46 * big)], y - .003, "map-bad")
    rect(part, x - .15 * big, z + .74 * big, x + .15 * big, z + .80 * big, y - .003, "map-tower")
    rect(part, x - .08 * big, z + .80 * big, x + .08 * big, z + .92 * big, y - .003, "map-good")
    flat(part, [(x - .13 * big, z + .92 * big), (x + .13 * big, z + .92 * big), (x, z + 1.05 * big)], y - .003, "map-bad")


def tower(part, x, z, big, y):
    rect(part, x - .17 * big, z, x + .17 * big, z + .78 * big, y, "map-tower")
    rect(part, x - .25 * big, z + .72 * big, x + .25 * big, z + .94 * big, y - .003, "map-tower")
    rect(part, x - .19 * big, z + .78 * big, x + .19 * big, z + .88 * big, y - .006, "map-good")
    rect(part, x - .015 * big, z + .94 * big, x + .015 * big, z + 1.10 * big, y - .003, "map-tower")


def tank(part, x, z, big, y):
    for q in (-.20, .20):
        bar(part, (x + q * 1.3 * big, z), (x + q * big, z + .52 * big), .05 * big, y, "map-tower")
    bar(part, (x - .23 * big, z + .20 * big), (x + .23 * big, z + .20 * big), .04 * big, y, "map-tower")
    disc(part, x, z + .74 * big, .30 * big, y - .003, "map-pale", 18, .86)
    rect(part, x - .29 * big, z + .69 * big, x + .29 * big, z + .78 * big, y - .006, "map-bad")


# Where the ship is in truth, and where it was at the three times at which there was not time for all the lines.
SHIP, SHORT = (.10, .98), [(-.95, .90), (-.45, .93), (.10, .98)]
# Place the two named marks at their true bearings on the north-up chart.
TOWER_BEARING, LIGHT_BEARING = 120, 324
TOWER, LIGHT = [(SHIP[0] + r * sin(a * pi / 180), SHIP[1] + r * cos(a * pi / 180))
                for a, r in ((TOWER_BEARING, .92), (LIGHT_BEARING, .64))]
TANK = (-.30, .22)
# Where it was while all was still well.
TAUGHT = (-1.25, .95)
# Where it is told how many lines there are, and how much of the minute is left.
SLOTS, CLOCK = (-1.56, -1.31, -1.06), (1.34, .36)


# So large a board is against how it is told of here, and so high its lower edge stands: before the eyes of whoever stands.
SCALE, FOOT = .56, .62


def on_board(x, z):
    """Where on the board something goes that is there more than once."""
    return move(x * SCALE, 0, z * SCALE + FOOT)


def stands(name, frame, pictures, more=()):
    """A board with its pictures on two legs. What is there more than once is told of as it lies about its own middle."""
    again = [f"{it}-0" for it, _ in more]
    for part in (frame, *pictures):
        for place in part.places if part.name != "ray-0" else ():
            place.x, place.z = place.x * SCALE, place.z * SCALE + (0 if part.name in again else FOOT)
    for x in (-.78, .78):
        box(frame, (x, .035, FOOT / 2 + .02), (.045, .03, FOOT + .04), "map-edge")
        box(frame, (x, .035, .015), (.05, .36, .03), "map-edge", .006)
    measuring.done(name, [frame], pictures, more=more)


def ray(a, b, on=.26):
    """Where a line that is one long, and lies along x, goes to be drawn from a landmark through a place and a little beyond."""
    dx, dz = b[0] - a[0], b[1] - a[1]
    long = (dx * dx + dz * dz) ** .5 + on
    return on_board(*a) @ turned(-atan2(dz, dx) * 180 / pi, "Y") @ Matrix.Diagonal((long * SCALE, 1, SCALE, 1))


def fixchart():
    start()
    frame, base = Part("frame"), Part("map")
    box(frame, (0, .035, 1.0), (3.6, .05, 2.0), "map-edge", .01)
    rect(base, -1.74, .06, 1.74, 1.94, 0, "map-shoal")
    top = [(-1.74, 1.40), (-1.30, 1.36), (-.86, 1.46), (-.52, 1.44), (-.30, 1.36), (.18, 1.33), (.56, 1.38), (.74, 1.50), (1.02, 1.42), (1.42, 1.32), (1.74, 1.34)]
    low = [(-1.74, .52), (-1.20, .46), (-.72, .52), (-.20, .44), (.34, .50), (.82, .56), (1.30, .50), (1.74, .58)]
    deep = [(-1.74, .72), (-1.0, .74), (-.3, .80), (.4, .84), (1.1, .90), (1.74, .98)]
    for (a, b), (c, d) in zip(deep, deep[1:]):
        flat(base, [(a, b), (c, d), (c, d + .30), (a, b + .30)], -.004, "map-deep")
    for coast, end in ((top, 1.94), (low, .06)):
        for (a, b), (c, d) in zip(coast, coast[1:]):
            flat(base, [(a, b), (c, d), (c, end), (a, end)] if end > 1 else [(a, end), (c, end), (c, d), (a, b)], -.008, "map-land")
        stroke(base, coast, .022, -.012, "map-coast")
    tower(base, TOWER[0], TOWER[1] - .10, .40, -.016)
    lighthouse(base, LIGHT[0], LIGHT[1] - .10, .40, -.016)
    tank(base, TANK[0], TANK[1] - .13, .34, -.016)
    line = Part("ray-0")
    rect(line, 0, -.013, 1, .013, -.040, "map-line")
    pictures = [base, line]
    marks = (TOWER, LIGHT, TANK)
    rays = [ray(it, SHIP) for it in marks] + [ray(it, TAUGHT) for it in marks]
    short = [ray(mark, SHORT[to]) for mark, to in ((TOWER, 0), (TANK, 0), (LIGHT, 1), (TOWER, 2), (LIGHT, 2))]
    # The same three, each turned a little against the clock, and what they leave between them.
    ways = []
    for i, (x, z) in enumerate((TOWER, LIGHT, TANK)):
        a = atan2(SHIP[1] - z, SHIP[0] - x) + 11 * pi / 180
        ways.append((x, z, cos(a), sin(a)))
        long = (2.12, 1.34, 1.24)[i]
        rays.append(ray((x, z), (x + long * cos(a), z + long * sin(a)), on=0))
    corners = []
    for (x, z, c, s), (u, w, e, f) in ((ways[0], ways[1]), (ways[1], ways[2]), (ways[2], ways[0])):
        t = ((u - x) * f - (w - z) * e) / (c * f - s * e)
        corners.append((x + t * c, z + t * s))
    if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(corners, corners[1:] + corners[:1])) < 0:
        corners.reverse()
    patch = Part("patch")
    flat(patch, corners, -.030, "map-bad")
    pictures.append(patch)
    # Which way each of them is to be turned, and by how much: the same for all three.
    way, plus = Part("way-0"), Part("plus-0")
    measuring.bent(way, 0, 0, .19, .24, 0, 170, -.044, "map-bad", 9)
    flat(way, [(.215, -.11), (.30, .01), (.13, .01)], -.044, "map-bad")
    card(plus, 0, 0, .42, .28, "bars-ship", -.044)
    figures(plus, "+3", 0, 0, .17, -.050, "map-pale")
    pictures += [way, plus]
    # (Under the lines, so that one sees where they meet.)
    ship = Part("ship")
    seen_from_above(ship, *SHIP, .40, -.026, "map-pale", -10)
    seen_from_above(ship, *SHIP, .34, -.030, "map-ship", -10)
    pictures.append(ship)
    ring = Part("ring")
    measuring.bent(ring, *SHIP, .25, .30, 0, 360, -.046, "map-good", 36)
    pictures.append(ring)
    # Three places to be filled, round after round: how many of the lines there was time for. The last is the one of now.
    rows = [.70, .52, .34, .16]
    row = Part("round-0")
    rect(row, -.40, -.088, .40, .088, -.020, "map-edge")
    for i in range(3):
        rect(row, SLOTS[i] - SLOTS[1] - .10, -.070, SLOTS[i] - SLOTS[1] + .10, .070, -.024, "map-pale")
    pictures.append(row)
    got, miss = Part("got-0"), Part("miss-0")
    bar(got, (-.065, -.045), (.065, .045), .034, -.028, "map-line")
    for q in (-1, 1):
        bar(miss, (-.055 * q, -.050), (.055 * q, .050), .030, -.028 - .003 * q, "map-bad")
    pictures += [got, miss]
    # All three of them.
    full = Part("full")
    around(full, SLOTS[1] - .42, .16 - .108, SLOTS[1] + .42, .16 + .108, .026, -.032, "map-good")
    pictures.append(full)
    # A minute, and what is left of it.
    clock, wedge = Part("clock"), Part("wedge-0")
    x, z = CLOCK
    rect(clock, x - .035, z + .22, x + .035, z + .31, -.020, "map-tower")
    disc(clock, x, z, .245, -.022, "map-tower", 28)
    disc(clock, x, z, .215, -.026, "map-pale", 28)
    flat(wedge, [(0, 0)] + [(.195 * sin(a * pi / 180), .195 * cos(a * pi / 180)) for a in (0, 15, 30, 45)][::-1], -.032, "map-good")
    pictures += [clock, wedge]
    stands("fixchart", frame, pictures, more=[
        ("ray", rays + short),
        ("got", [on_board(SLOTS[i], z) for z in rows for i in range(3)]),
        ("miss", [on_board(SLOTS[i], rows[r]) for r, i in ((0, 2), (1, 1), (1, 2), (2, 2))]),
        ("wedge", [on_board(*CLOCK) @ turned(45 * k, "Y") for k in range(8)]),
        ("round", [on_board(SLOTS[1], z) for z in rows]),
        ("way", [on_board(*it) for it in (TOWER, LIGHT, TANK)]),
        ("plus", [on_board(*it) for it in ((TOWER[0] + .56, .25), (LIGHT[0] - .54, 1.74), (TANK[0] + .56, .25))]),
    ])


# --- sums as cards: blue for the way the ship points, orange for a landmark; what is no sum is round ---
FIGURES = {
    **measuring.FIGURES,
    "4": [[(.44, 0), (.44, 1.0)], [(.46, 1.0), (.02, .32)], [(.0, .32), (.62, .32)]],
    "9": [[(.30 + .27 * cos(a * pi / 180), .72 + .27 * sin(a * pi / 180)) for a in range(0, 361, 40)], [(.57, .72), (.50, .30), (.26, 0)]],
    "6": [[(.30 + .27 * cos(a * pi / 180), .28 + .27 * sin(a * pi / 180)) for a in range(0, 361, 40)], [(.03, .28), (.12, .72), (.38, 1.0)]],
    "+": [[(.06, .42), (.54, .42)], [(.30, .18), (.30, .66)]],
    "-": [[(.06, .42), (.54, .42)]],
}


def figures(part, text, x, z, high, y, of):
    """Written about (x, z)."""
    left = x - (.82 * len(text) - .22) * high / 2
    for i, one in enumerate(text):
        for k, line in enumerate(FIGURES[one]):
            stroke(part, [(left + (px + .82 * i) * high, z + (pz - .5) * high) for px, pz in line], .14 * high, y - .0006 * k, of)


def pin(part, x, z, big, y, of):
    """Here: a drop that stands on its tip, with a hole in it."""
    flat(part, [(x, z - .62 * big)] + [(x + .36 * big * cos(a * pi / 180), z + .16 * big + .36 * big * sin(a * pi / 180)) for a in range(-30, 211, 30)], y, of)
    disc(part, x, z + .16 * big, .14 * big, y - .004, "bars-ship", 8)


def nut(part, x, z, big, y):
    """What is of iron in a ship, and draws the needle to itself."""
    flat(part, [(x + .40 * big * cos(pi * k / 3), z + .40 * big * sin(pi * k / 3)) for k in range(6)], y, "map-pale")
    disc(part, x, z, .19 * big, y - .004, "bars-ship", 12)


def card(part, x, z, wide, high, of, y=-.020):
    rect(part, x - wide / 2, z - high / 2, x + wide / 2, z + high / 2, y, of)


def mark_on(part, which, x, z, big, y):
    (tower, lighthouse, tank)[which](part, x, z - .52 * big, big, y)


def dial(part, x, z, r, y=-.020):
    """What the compass tells: no sum, and so round."""
    disc(part, x, z, r, y, "dial", 20)
    flat(part, [(x - .20 * r, z), (x + .20 * r, z), (x, z + .74 * r)], y - .004, "north")
    flat(part, [(x - .20 * r, z), (x, z - .74 * r), (x + .20 * r, z)], y - .004, "dial-ink")


def drawn_line(part, x, z, r, slope, y=-.020):
    """The line that is drawn in the end: no sum either."""
    disc(part, x, z, r, y, "bars-line", 20)
    a = slope * pi / 180
    bar(part, (x - .70 * r * cos(a), z - .70 * r * sin(a)), (x + .70 * r * cos(a), z + .70 * r * sin(a)), .20 * r, y - .004, "bars-ink")


def arrow(part, x, z, big, y=-.020, of="map-pale"):
    flat(part, [(x - .4 * big, z - .6 * big), (x + .5 * big, z), (x - .4 * big, z + .6 * big)], y, of)


def around(part, x0, z0, x1, z1, wide, y, of):
    for a, b, c, d in ((x0, z0, x1, z0 + wide), (x0, z1 - wide, x1, z1), (x0, z0, x0 + wide, z1), (x1 - wide, z0, x1, z1)):
        rect(part, a, b, c, d, y, of)


def panel():
    start()
    frame, base = Part("frame"), Part("ground")
    box(frame, (0, .035, 1.0), (3.6, .05, 2.0), "map-edge", .01)
    rect(base, -1.75, .05, 1.75, 1.95, 0, "bars-back")
    return frame, base


# How each of the three lines lies on the map.
SLOPES = (90 - TOWER_BEARING, (90 - LIGHT_BEARING) + 180, 62)
ROWS, COLUMNS = (1.56, 1.0, .44), (-1.46, -.98, -.42, .14, .78)


def sumcards():
    frame, base = panel()
    pictures = [base]
    from_, first, second, third, to = COLUMNS
    for i, z in enumerate(ROWS):
        reads, turn, place, mark, line = (Part(f"{name}-{i}") for name in ("reads", "turn", "place", "mark", "line"))
        dial(reads, from_, z, .17)
        for part, x, of in ((turn, first, "bars-ship"), (place, second, "bars-ship"), (mark, third, "bars-mark")):
            card(part, x, z, .50, .42, of)
            figures(part, "+", x - .13, z + .02, .24, -.026, "map-pale")
        nut(turn, first + .10, z, .28, -.026)
        pin(place, second + .10, z, .26, -.026, "map-pale")
        mark_on(mark, i, third + .10, z, .30, -.026)
        arrow(line, .49, z, .11)
        drawn_line(line, to, z, .17, SLOPES[i])
        halo = Part(f"halo-{i}")
        rect(halo, from_ - .22, z - .25, second + .29, z + .25, -.010, "bars-halo")
        pictures += [reads, turn, place, mark, line, halo]
    # From the one that is left to all that need it.
    for i, above in ((1, ROWS[0] - .25), (2, ROWS[1])):
        share = Part(f"share-{i}")
        rect(share, second - .014, ROWS[i] - .014, second + .014, above, -.018, "bars-halo")
        rect(share, second, ROWS[i] - .014, third - .33, ROWS[i] + .014, -.018, "bars-halo")
        arrow(share, third - .31, ROWS[i], .08, -.018, "bars-halo")
        pictures.append(share)
    # One that was added already, and is added once more.
    more = Part("more")
    card(more, third + .56, ROWS[1], .50, .42, "bars-ship")
    figures(more, "+", third + .43, ROWS[1] + .02, .24, -.026, "map-pale")
    pin(more, third + .66, ROWS[1], .26, -.026, "map-pale")
    around(more, third + .28, ROWS[1] - .24, third + .84, ROWS[1] + .24, .030, -.030, "bars-over")
    pictures.append(more)
    # How many sums that makes.
    badge = Part("badge")
    disc(badge, 1.36, 1.0, .33, -.014, "bars-row", 28)
    pictures.append(badge)
    for many in "395":
        part = Part(f"many-{many}")
        figures(part, many, 1.36, 1.0, .40, -.020, "bars-halo")
        pictures.append(part)
    stands("sumcards", frame, pictures)


def written(part, text, right, z, high, of, y=-.026):
    """Figures that end at `right`, as they stand in a column."""
    figures(part, text, right - (.82 * len(text) - .22) * high / 2, z, high, y, of)


def sumfigures():
    """One heading, made out once and then added to for one landmark after the other; and how such a one stood on paper before."""
    frame, base = panel()
    pictures = [base]
    high, rows = 1.56, (1.0, .44)
    reads, turn, place, whole = (Part(it) for it in ("reads", "turn", "place", "whole"))
    disc(reads, -1.46, high, .23, -.020, "dial", 24)
    flat(reads, [(-1.50, high + .14), (-1.42, high + .14), (-1.46, high + .21)], -.024, "north")
    figures(reads, "87", -1.46, high - .03, .21, -.026, "bars-ink")
    for part, x, wide, text in ((turn, -.86, .64, "-1"), (place, -.10, .80, "+14")):
        card(part, x, high, wide, .44, "bars-ship")
        written(part, text, x + wide / 2 - .06, high, .24, "map-pale")
    nut(turn, -1.04, high, .24, -.026)
    pin(place, -.37, high, .22, -.026, "map-pale")
    # All of it, added once: that is one figure, and the same one goes to every landmark.
    arrow(whole, .43, high, .11)
    hundred = Part("hundred-0")
    card(hundred, 0, 0, 1.02, .50, "bars-halo", -.016)
    card(hundred, 0, 0, .95, .43, "bars-ship")
    seen_from_above(hundred, -.29, 0, .26, -.026, "map-pale", 60)
    figures(hundred, "100", .14, 0, .24, -.026, "map-pale")
    pictures += [reads, turn, place, whole, hundred]
    for i, (z, which, text, sum_) in enumerate(((rows[0], 0, "+20", "120"), (rows[1], 1, "+224", "324"))):
        mark, line = Part(f"mark-{i}"), Part(f"line-{i}")
        card(mark, -.06, z, 1.04, .44, "bars-mark")
        mark_on(mark, which, -.42, z, .32, -.026)
        written(mark, text, .40, z, .24, "map-pale")
        arrow(line, .62, z, .11)
        card(line, 1.20, z, .92, .44, "bars-line")
        a = SLOPES[which] * pi / 180
        bar(line, (.92 - .12 * cos(a), z - .12 * sin(a)), (.92 + .12 * cos(a), z + .12 * sin(a)), .034, -.026, "bars-ink")
        written(line, sum_, 1.60, z, .22, "bars-ink")
        pictures += [mark, line]
    done = Part("done")
    around(done, -1.73, high - .27, .34, high + .27, .024, -.030, "bars-halo")
    # The paper: 226 by the magnet, 14 and 3 more, are 243.
    paper, sum_, circled, on = Part("paper"), Part("sum"), Part("circled"), Part("next")
    rect(paper, -1.50, .16, -.30, 1.84, -.012, "map-pale")
    for text, z in (("226", 1.56), ("+14", 1.24), ("+3", .92)):
        written(paper, text, -.55, z, .24, "bars-ink")
    rect(paper, -1.30, .735, -.45, .760, -.026, "bars-ink")
    written(sum_, "243", -.55, .50, .27, "bars-ink")
    seen_from_above(sum_, -1.25, .50, .24, -.026, "bars-ink", 60)
    around(circled, -1.42, .29, -.42, .71, .030, -.030, "bars-over")
    rect(on, -.40, .487, .12, .513, -.018, "bars-halo")
    rect(on, .107, .487, .133, 1.26, -.018, "bars-halo")
    for i, z in enumerate((1.26, .50)):
        rect(on, .12, z - .013, .30, z + .013, -.018, "bars-halo")
        arrow(on, .34, z, .10, -.018, "bars-halo")
        card(on, .74, z, .62, .46, "bars-mark")
        figures(on, "+", .58, z, .24, -.026, "map-pale")
        mark_on(on, i, .86, z, .32, -.026)
        arrow(on, 1.18, z, .11)
        drawn_line(on, 1.46, z, .18, SLOPES[i])
    pictures += [done, paper, sum_, circled, on]
    stands("sumfigures", frame, pictures, more=[("hundred", [on_board(1.10, high), on_board(-1.18, rows[0]), on_board(-1.18, rows[1])])])


SHIRTS = {"chief": ("face-deep", "khaki"), "recorder": ("face-pale", "polo"), "red": ("face-pale", "map-bad"), "green": ("face-deep", "far-land"), "blue": ("face-deep", "bars-ship"), "yellow": ("face-pale", "map-good")}


def bust(part, x, z, who):
    skin, shirt = SHIRTS[who]
    flat(part, [(x + .13 * c, z - .17 + .15 * s) for c, s in [(cos(pi * i / 10), sin(pi * i / 10)) for i in range(11)]], -.020, shirt)
    disc(part, x, z + .055, .078, -.024, skin, 18)
    if who == "recorder":
        flat(part, [(x + .084 * cos(pi * i / 8), z + .075 + .076 * sin(pi * i / 8)) for i in range(9)], -.028, "map-line")
        rect(part, x + .02, z + .070, x + .135, z + .092, -.030, "map-line")
    else:
        flat(part, [(x + .088 * cos(pi * i / 8), z + .070 + .076 * sin(pi * i / 8)) for i in range(9)], -.028, "crop")


def workbars():
    """The sums of three lines in three ways: by one alone, by one who makes out but once what they have alike, and by two who share that."""
    frame, base = panel()
    pictures = [base]
    wide, left = .245, -1.24
    of = {"turn": "bars-ship", "place": "bars-ship", "mark": "bars-mark"}

    at = lambda unit, z: on_board(left + (unit + .5) * wide, z)
    for what, colour in of.items():
        for which in range(3 if what == "mark" else 1):
            part = Part(f"{what}{which if what == 'mark' else ''}-0")
            card(part, 0, 0, wide - .026, .35, colour)
            if what == "turn":
                nut(part, 0, 0, .23, -.026)
            elif what == "place":
                pin(part, 0, 0, .21, -.026, "map-pale")
            else:
                mark_on(part, which, 0, 0, .25, -.026)
            pictures.append(part)

    # Who does it, and how many sums each of them has in the end.
    for name, who, z, many in (("nine", "chief", 1.66, "9"), ("five", "chief", 1.18, "5"), ("three", "chief", .70, "3"), ("two", "recorder", .28, "2")):
        row, sum_ = Part(name), Part(f"many-{many}")
        rect(row, left - .03, z - .20, left + 9 * wide + .03, z + .20, -.008, "bars-row")
        bust(row, -1.50, z + .02, who)
        disc(sum_, 1.36, z, .19, -.014, "bars-row", 24)
        figures(sum_, many, 1.36, z, .24, -.020, "bars-halo")
        pictures += [row, sum_]
    line = Part("line")
    drawn_line(line, left + 3.5 * wide, .70, .10, SLOPES[0])
    pictures.append(line)
    # What has been worked out once is handed over.
    handed, x = Part("handed"), left + wide
    around(handed, left - .012, .70 - .19, left + 2 * wide + .012, .70 + .19, .022, -.030, "bars-halo")
    rect(handed, x - .013, .28 - .013, x + .013, .70 - .19, -.030, "bars-halo")
    rect(handed, x, .28 - .013, left + 3 * wide - .12, .28 + .013, -.030, "bars-halo")
    arrow(handed, left + 3 * wide - .07, .28, .09, -.030, "bars-halo")
    pictures.append(handed)
    # (Each of them three times with nine, and once with five and with three.)
    stands("workbars", frame, pictures, more=[
        ("turn", [at(0, 1.66), at(3, 1.66), at(6, 1.66), at(0, 1.18), at(0, .70)]),
        ("place", [at(1, 1.66), at(4, 1.66), at(7, 1.66), at(1, 1.18), at(1, .70)]),
        ("mark0", [at(2, 1.66), at(2, 1.18), at(2, .70)]),
        ("mark1", [at(5, 1.66), at(3, 1.18), at(3, .28)]),
        ("mark2", [at(8, 1.66), at(4, 1.18), at(4, .28)]),
    ])


def samemap():
    """Four who draw the same map, each for themselves; and one of them, for all."""
    frame, base = panel()
    pictures = [base]
    share = Part("share")
    for i, (x, who) in enumerate(zip((-1.26, -.42, .42, 1.26), ("blue", "yellow", "red", "green"))):
        some, page, map_ = Part(f"some-{i}"), Part(f"page-{i}"), Part(f"map-{i}")
        bust(some, x, 1.62, who)
        rect(page, x - .33, .42, x + .33, 1.18, -.014, "map-pale")
        # A road from a house over the river to a flag.
        stroke(map_, [(x - .33, .72), (x - .12, .66), (x + .10, .76), (x + .33, .70)], .075, -.020, "bars-ship")
        stroke(map_, [(x - .16, .56), (x - .02, .84), (x + .14, .92)], .026, -.024, "bars-over")
        rect(map_, x - .25, .48, x - .13, .57, -.028, "map-good")
        flat(map_, [(x - .27, .57), (x - .11, .57), (x - .19, .64)], -.028, "map-bad")
        rect(map_, x + .13, .90, x + .145, 1.10, -.028, "map-line")
        flat(map_, [(x + .145, 1.10), (x + .27, 1.05), (x + .145, 1.00)][::-1], -.028, "map-bad")
        halo = Part(f"halo-{i}")
        rect(halo, x - .37, .38, x + .37, 1.22, -.010, "bars-halo")
        rect(share, x - .014, 1.33, x + .014, 1.40, -.012, "bars-halo")
        pictures += [some, page, map_, halo]
    rect(share, -1.274, 1.306, 1.274, 1.334, -.012, "bars-halo")
    rect(share, -.014, 1.22, .014, 1.32, -.012, "bars-halo")
    pictures.append(share)
    stands("samemap", frame, pictures)


# The port side faces the audience. Lay out the 180 by 30 m flight deck at 1:60, then fit it at 1:70.
# The anchor, screw and painted depth of the water are enlarged for the explanation.
WATER, DECK, FIT = .72, .98, 60 / 70
BOW, HAWSE, LINKS = -1.255 * FIT, .895, 12
BOLLARDS = (-1.64, 1.60)


def carrier(hull):
    # Hull stations below and above the boot topping. The stem rakes forward, the run rises above the shaft.
    ribs = [(-1.50, .01, .84, .16), (-1.36, .088, .61, .08), (-1.12, .155, .55, .04),
            (-.72, .20, .55, 0), (.68, .20, .55, 0), (1.06, .18, .58, -.02),
            (1.26, .148, .68, -.045), (1.44, .11, .776, -.06)]
    for bottom, top, of in ((.55, WATER - .021, "hull-red"), (WATER - .021, WATER + .014, "pane"),
                            (WATER + .014, DECK - .046, "hull")):
        rows = []
        for x, w, keel, rake in ribs:
            if keel >= top:
                continue
            def section(z, sign):
                u = (DECK - z) / (DECK - .55)
                return x + u * rake, .14 + sign * w * (1 - .52 * u ** 3), z
            low = max(keel, bottom)
            rows.append([section(low, 1), section(top, 1), section(top, -1), section(low, -1)])
        hull.add(*rings(rows), of)
    # Sides of the hangar and cantilevered deck, with cut corners at the bow.
    edge = [(-1.5, .035), (-1.36, -.084), (-1.15, -.11), (1.39, -.11), (1.5, -.055),
            (1.5, .335), (1.39, .39), (-1.28, .39), (-1.5, .285)]
    hull.add(*rings([[(x, y, z) for x, y in edge] for z in (DECK - .05, DECK)]), "deck")
    rect(hull, -1.14, .948, 1.38, .971, -.112, "hull")
    for x in (-1.04, -.68, -.32, .04, .40, .76, 1.12):
        rect(hull, x, .949, x + .033, .972, -.115, "deck-line")
    # Recessed boat bays, their overhead walkways, and the port deck-edge lift.
    for x in (-.85, -.50, .59, .94):
        rect(hull, x - .14, .812, x + .14, .907, -.063, "pane")
        flat(hull, [(x - .09, .833), (x + .08, .833), (x + .118, .868), (x - .11, .868)], -.067, "hull")
        rect(hull, x - .062, .868, x + .025, .887, -.067, "deck-line")
    for x in (-.24, .30):
        rect(hull, x, .785, x + .035, .94, -.09, "hull-deep")
    rect(hull, -.205, .792, .30, .935, -.063, "hull-deep")
    rect(hull, -.18, .8, .275, .927, -.066, "pane")
    box(hull, (.045, -.081, .797), (.54, .048, .02), "hull")
    for x in (-.23, -.12, -.01, .10, .21):
        bar(hull, (x, .807), (x + .09, .93), .009, -.084, "hull-deep")
    # The stripe leads to the port-side landing spots. Leave the run at the bow clear.
    for y in (-.045, .202):
        hull.add([(x, y + d, .983) for x, d in ((-1.37, 0), (1.42, 0), (1.42, .012), (-1.37, .012))],
                 [(0, 1, 2, 3)], "deck-line")
    for x in (-1.12, -.38, .43, 1.14):
        for i in range(3):
            a = x + i * .061
            rect(hull, a, .767, a + .032, .793, -.064, "pane")
    # One single screw and a rudder hung from the stern.
    bar(hull, (1.09, .644), (1.277, .602), .024, .14, "hull-deep")
    flat(hull, [(1.35, .566), (1.44, .58), (1.406, .786), (1.356, .785)], .14, "hull-deep")
    hub = move(1.28, .14, .602)
    hull.add(*lathe([(.024, -.03), (.024, .02), (.005, .05)], 6), "bronze-blade", hub @ turned(90, "Y"))
    for k in range(4):
        at = hub @ Matrix.Rotation(pi / 2 * k + .5, 4, "X")
        hull.add([(-.008, -.01, .01), (.009, .01, .01), (.023, .028, .069), (0, .022, .083), (-.017, -.025, .064)], [(0, 1, 2, 3, 4), (4, 3, 2, 1, 0)], "bronze-blade", at)
    # A four-storey island, two projecting bridges and a dark-capped funnel.
    box(hull, (.078, .325, 1.077), (.68, .107, .196), "hull")
    box(hull, (.035, .325, 1.214), (.54, .105, .08), "hull-deep")
    for x, z, n in ((-.31, 1.118, 6), (-.276, 1.20, 5)):
        box(hull, (x + .155, .3, z), (.31, .18, .069), "hull")
        rect(hull, x - .016, z + .032, x + .324, z + .046, .201, "deck")
        for i in range(n):
            a = x + .012 + i * .051
            rect(hull, a, z - .011, a + .037, z + .02, .207, "pane")
    for i in range(8):
        x = -.21 + i * .075
        rect(hull, x, 1.031, x + .032, 1.052, .268, "pane")
    box(hull, (.196, .33, 1.293), (.148, .11, .109), "hull")
    box(hull, (.196, .33, 1.35), (.157, .12, .032), "pane")
    # Tripod, yards, cross braces and the reflector of the air-search radar.
    for side in (-1, 1):
        bar(hull, (side * .085, 1.24), (side * .012, 1.535), .013, .28, "pane")
        bar(hull, (side * .065, 1.32), (-side * .038, 1.424), .008, .28, "pane")
    for z, half in ((1.32, .126), (1.424, .103), (1.52, .064)):
        rect(hull, -half, z, half, z + .014, .273, "hull-deep")
    rect(hull, -.009, 1.52, .009, 1.59, .28, "pane")
    flat(hull, [(-.081, 1.561), (.07, 1.561), (.10, 1.616), (.062, 1.645), (-.07, 1.645), (-.103, 1.60)], .27, "hull-deep")
    rect(hull, -.088, 1.59, .08, 1.602, .265, "pane")
    for x, high in ((-.204, 1.42), (-.126, 1.47), (.343, 1.445)):
        rect(hull, x, 1.16, x + .008, high, .285, "pane")
    for x in (-.64, .84):
        helicopter(hull, x)


def helicopter(p, x):
    # Tandem rotors at different heights, a glazed nose and a raised rear pylon.
    def side(shape, y, of):
        flat(p, [(x + a, DECK + b) for a, b in shape], y, of)
    profile = [(-.155, .053), (-.108, .022), (.089, .022), (.152, .095), (.142, .139),
               (.097, .139), (.076, .092), (-.104, .092), (-.141, .08)]
    p.add(*rings([[(x + a, y, DECK + b) for a, b in profile] for y in (.089, .031)]), "helicopter")
    side([(-.147, .055), (-.095, .054), (-.095, .085), (-.127, .08)], .027, "ink")
    for a in (-.057, -.018, .021, .06):
        rect(p, x + a, 1.032, x + a + .02, 1.052, .027, "pane")
    for a, b in ((-.088, .13), (.116, .166)):
        rect(p, x + a - .009, DECK + .086, x + a + .009, DECK + b, .04, "pane")
        rect(p, x + a - .14, DECK + b, x + a + .14, DECK + b + .009, .04, "pane")
    for a in (-.092, .066):
        disc(p, x + a, DECK + .015, .016, .027, "ink", 6)


def coastship():
    start()
    hull = Part("ship")
    carrier(hull)
    for q in hull.places:
        q.x *= FIT
        q.y *= FIT
        q.z = WATER + (q.z - WATER) * FIT
    hull.add(*tube([(BOW, .066, HAWSE), (BOW, -.05, HAWSE)], .03, 8), "hull-deep")
    disc(hull, BOW, HAWSE, .019, -.052, "ink", 8)
    # So large that the sea is seen before it, behind it and under it, cut open: its foot, a bank at each side, its top.
    p = Part("stand")
    box(p, (0, .28, .045), (3.7, .74, .09), "stand-deep")
    box(p, (0, .28, .095), (3.68, .72, .01), "map-land")
    box(p, (0, .50, .41), (3.66, .30, .62), "sea-low")
    box(p, (0, .50, WATER - .01), (3.66, .30, .03), "sea-top")
    p.add([(x, .34, z) for x, z in ((-1.83, .10), (1.83, .10), (1.83, .21), (-1.83, .21))], [(0, 1, 2, 3)], "map-land")
    wave = Part("wave-0")
    flat(wave, [(-.20, 0), (-.08, .028), (.03, .008), (.12, .030), (.20, 0), (.12, .004), (.0, -.004), (-.1, .006)], 0, "crest")
    # Low marks in the water go by as well: without them only its surface would seem to go.
    drift = Part("drift-0")
    rect(drift, -.16, -.007, .16, .007, 0, "sea-top")
    # Behind it the harbour, as whoever looks at the ship from its side sees it.
    back = Part("far")
    rect(back, -1.84, .60, 1.84, .86, .655, "far-sea")
    rect(back, -1.84, .86, 1.84, 1.95, .657, "sky")
    hills = [(-1.84, 1.02), (-1.35, 1.10), (-.8, .99), (-.2, 1.06), (.4, .97), (1.0, 1.05), (1.45, 1.13), (1.84, 1.04)]
    for (a, b), (c, d) in zip(hills, hills[1:]):
        flat(back, [(a, .85), (c, .85), (c, d), (a, b)], .653, "far-land")
    box(p, (0, .69, 1.0), (3.7, .04, 1.92), "map-edge")
    # What stands on the shore goes by as well, from post to post.
    for x in (-1.76, 1.76):
        box(p, (x, .62, 1.38), (.18, .05, 1.16), "map-edge")
    shore = Part("shore-0")
    for x, w, h, of in ((-.03, .07, .055, "map-pale"), (.045, .05, .085, "map-land")):
        rect(shore, x - w / 2, 0, x + w / 2, h, 0, of)
        flat(shore, [(x - w * .62, h), (x + w * .62, h), (x, h + .040)], -.002, "map-bad")
    # Its anchor, which hangs at the bow, and the links of the chain that follows it, one by one.
    anchor = Part("anchor")
    hangs = move(BOW, -.055, HAWSE - .17)
    for line, thick in (([(0, 0, .004), (0, 0, .17)], .013), ([(-.085, 0, .085), (-.055, 0, .025), (0, 0, .004), (.055, 0, .025), (.085, 0, .085)], .014), ([(-.045, 0, .140), (.045, 0, .140)], .010)):
        anchor.add(*tube(line, thick, 4), "stand-deep", hangs)
    anchor.add(*tube([(.019 * cos(i * pi / 4), 0, .181 + .019 * sin(i * pi / 4)) for i in range(8)], .006, 4, True), "stand-deep", hangs)
    link = Part("link-0")
    # Where it is tied up in the end: a pier on piles, with bollards, a shed and its lamps, and the ropes.
    pier, ropes = Part("pier"), Part("ropes")
    def shown(x, y, z, wide, high, of, deep=0.0):
        """Its front, and its top if it is that deep: no more of it is seen."""
        rect(pier, x - wide / 2, z, x + wide / 2, z + high, y, of)
        if deep:
            pier.add([(x - wide / 2, y, z + high), (x + wide / 2, y, z + high), (x + wide / 2, y + deep, z + high), (x - wide / 2, y + deep, z + high)], [(0, 1, 2, 3)], of)

    shown(0, .35, WATER + .05, 3.56, .05, "map-land", .14)
    for x in (-1.68, -1.38, 1.38, 1.68):
        shown(x, .355, WATER - .02, .05, .07, "map-coast")
    for x in BOLLARDS:
        shown(x, .37, WATER + .10, .045, .05, "stand-deep", .045)
    shown(-1.36, .41, WATER + .10, .40, .20, "map-pale")
    shown(-1.36, .39, WATER + .30, .46, .035, "map-bad", .11)
    for x in (-.92, .10, .78):
        shown(x, .47, WATER + .10, .018, .40, "stand-deep")
        shown(x, .45, WATER + .50, .05, .025, "map-good", .07)
    for x, to in zip((-1.26, 1.26), BOLLARDS):
        ropes.add(*tube([(x, .08, .932), ((x + to) / 2, .23, WATER + .13), (to, .385, WATER + .145)], .009, 4), "map-pale")
    link.add(*tube([(0, 0, -.034), (.013, 0, 0), (0, 0, .034), (-.013, 0, 0)], .0065, 4, True), "hull-deep")
    measuring.done("coastship", [hull, p, anchor, link, pier, ropes], [back, wave, drift, shore], more=[
        ("wave", [move(0, .335, WATER)] * 4),
        ("drift", [move(0, .335, z) for z in (.64, .54, .43, .59)]),
        ("shore", [move(0, .648, z) for z in (.968, .948, .96)]),
        ("link", [move(BOW, -.055, HAWSE - .055 * i) for i in range(LINKS)]),
    ])


def deck_markings(p):
    """Paint on the non-skid surface, viewed from the island. The landing spots lie to port."""
    def line(x, y, a, b, width, of="deck-line"):
        d = Vector((y - b, a - x)).normalized() * (width / 2)
        ends = [Vector(v) for v in ((x, y), (a, b))]
        points = [ends[0] - d, ends[1] - d, ends[1] + d, ends[0] + d]
        p.add([(u, v, .604) for u, v in points], [(0, 1, 2, 3)], of)

    for s in (-1, 1):
        line(s * .67, -.58, s * .67, .22, .018)
        line(s * .67, .22, s * .47, .403, .018)
        line(s * .58, -.58, s * .58, .17, .015, "map-good")
        # The narrow catwalks hang below the landing area.
        box(p, (s * .762, -.125, .524), (.116, .83, .023), "hull-deep")
        for i in range(6):
            y = -.53 + .16 * i
            box(p, (s * .81, y, .579), (.011, .012, .09), "hull")
        box(p, (s * .81, -.13, .624), (.012, .82, .012), "deck-line")
        for i in range(4):
            box(p, (s * .765, -.475 + .21 * i, .55), (.083, .12, .045), "deck-line")
    line(-.47, .403, .47, .403, .018)
    # Broken centre line and two arcs, like the marks on the full-length model.
    for y in (-.52, .13, .31):
        line(-.09, y - .064, -.09, y + .064, .024, "map-good")
    for s in (-1, 1):
        for k in range(-5, 5):
            def at(i):
                a = pi * i / 12
                return -.09 + s * .24 * cos(a), -.20 + .24 * sin(a)
            line(*at(k), *at(k + 1), .018)
    line(-.435, -.20, .255, -.20, .024, "map-good")
    for x in (-.15, -.03):
        line(x, -.32, x, -.08, .028)
    for x in (-.46, .30, .46):
        for y in (-.43, -.04, .18):
            line(x - .012, y, x + .012, y, .019, "pane")


def bowview():
    start()
    p, back = Part("ship"), Part("far")
    box(p, (0, .35, .03), (3.6, 1.9, .06), "stand-deep", .015)
    box(p, (0, .70, .08), (3.56, 1.16, .05), "sea-top")
    # The deck as from a window high up in the ship: it ends in the bow.
    edge = [(-.74, -.58), (.74, -.58), (.74, .24), (.49, .46), (-.49, .46), (-.74, .24)]
    p.add(*rings([[(x * .82, y, .10) for x, y in edge], [(x, y, .56) for x, y in edge]]), "hull")
    p.add(*rings([[(x, y, .56) for x, y in edge], [(x * 1.02, y, .60) for x, y in edge]]), "deck")
    deck_markings(p)
    rect(back, -1.78, .10, 1.78, .92, 0, "far-sea")
    rect(back, -1.78, .92, 1.78, 1.92, .002, "sky")
    hills = [(-1.78, 1.06), (-1.3, 1.13), (-.9, 1.04), (-.4, .97), (.1, .95), (.5, 1.0), (.9, 1.09), (1.35, 1.16), (1.78, 1.08)]
    for (a, b), (c, d) in zip(hills, hills[1:]):
        flat(back, [(a, .90), (c, .90), (c, d), (a, b)], -.004, "far-land")
    for x, z, w in ((-1.2, .72, .34), (-.5, .82, .24), (.8, .78, .30), (1.35, .66, .36), (.15, .87, .2)):
        rect(back, x - w / 2, z, x + w / 2, z + .012, -.004, "crest")
    for i in range(23):
        x, z = -1.65 + (i * 1.27) % 3.23, .21 + (i * .183) % .67
        w = .075 + .038 * (i % 4)
        flat(back, [(x - w, z), (x + w, z), (x + .014, z + .017)], -.006, "sea-top")
    lighthouse(back, -.99, .922, .255, -.012)
    for i in range(9):
        x = .75 + .09 * i
        rect(back, x, .92, x + .079, .959 + .022 * (i % 4), -.012, "map-pale")
    back.places = [q + Vector((0, 1.28, 0)) for q in back.places]
    box(p, (0, 1.31, 1.0), (3.6, .04, 1.9), "map-edge")
    boat = Part("yacht")
    rows = []
    for x, w, a, b in ((-.19, .03, .15, .22), (-.12, .055, .11, .21), (.06, .06, .10, .20), (.22, .008, .14, .23)):
        rows.append([(x, .70 + w * .5, a), (x, .70 + w, b), (x, .70 - w, b), (x, .70 - w * .5, a)])
    boat.add(*rings(rows), "yacht")
    box(boat, (-.047, .70, .221), (.13, .081, .035), "map-pale")
    rect(boat, -.098, .216, .005, .23, .654, "pane")
    bar(boat, (-.162, .187), (.198, .205), .012, .635, "deck-line")
    boat.add(*tube([(.02, .70, .2), (.02, .70, .70)], .010, 5), "mast")
    for shape in ([(.0, .25), (.0, .55), (-.20, .25)], [(.04, .24), (.19, .24), (.04, .50)]):
        side = [(x, .69, z) for x, z in shape]
        boat.add(side, [(0, 1, 2), (2, 1, 0)], "sail")
    bar(boat, (-.145, .315), (-.001, .315), .021, .685, "north")
    bar(boat, (.04, .315), (.145, .315), .021, .685, "north")
    boat.add([(.02, .69, .70), (.02, .69, .635), (.13, .69, .668)], [(0, 1, 2), (2, 1, 0)], "north")
    man = Part("man-0")
    for s in (-1, 1):
        man.add(*tube([(.016 * s, s * .017, .008), (.012 * s, .006, .077)], [.009, .014], 5), "sailor")
        man.add(*tube([(.022 * s, 0, .117), (.034 * s, -.004, .084), (.032 * s, .014, .065)], .009, 5), "sailor")
        box(man, (s * .017, .006 + s * .017, .009), (.019, .032, .015), "pane")
    man.add(*lathe([(.022, .067), (.029, .112), (.013, .13)], 7), "map-good")
    man.add(*lathe([(.011, .125), (.019, .14), (.019, .155)], 7), "face-deep")
    man.add(*lathe([(.022, .146), (.020, .161), (.009, .17)], 7), "deck-line")
    measuring.done("bowview", [p, boat, man], [back], more=[("man", [move(-.24, -.42, .60), move(.28, -.34, .60), move(.12, -.48, .60)])])


def shipcompass():
    start()
    p, face = Part("stand"), Part("faces")
    box(p, (0, .05, .03), (1.10, .46, .06), "stand-deep", .015)
    box(p, (0, .08, .44), (.92, .30, .78), "stand", .02)
    # (Upright: the card turns in the plane in which it is seen.)
    lean = move(0, .06, 1.02) @ turned(90, "X")
    p.add(*block((1.10, .52, .10), (0, 0, 0), .02), "stand-deep", lean)
    parts = {}
    for name, x, of in (("card", -.27, "dial"), ("needle", .27, "dial")):
        at = lean @ move(x, 0, .052)
        p.add(*lathe([(.235, 0), (.235, .030), (.212, .034), (.212, .012)], 28, False, False), "brass", at)
        p.add(*lathe([(.0, .0), (.212, .012)][::-1], 28, False, False), "dial-off" if name == "card" else "dial", at)
        it = Part(name)
        if name == "card":
            it.add(*lathe([(.196, .016), (.0, .018)], 24, False, False), "dial", at)
        # (The card has an N for north where its arrow points.)
        for k in range(1 if name == "card" else 0, 12):
            box_at = at @ turned(30 * k)
            (it if name == "card" else p).add(*block((.012 if k % 3 else .020, .034, .004), (0, .170, .020)), "dial-ink", box_at)
        if name == "card":
            it.add([(-.035, .0, .024), (.035, .0, .024), (.0, .105, .024)], [(0, 1, 2)], "north", at)
            for x_at, long, turn in ((-.022, .060, 0), (.022, .060, 0), (0, .070, 36)):
                it.add(*block((.013, long, .004), (0, 0, 0)), "north", at @ move(x_at, .150, .022) @ turned(turn))
            it.add([(-.022, .0, .024), (.0, -.120, .024), (.022, .0, .024)], [(0, 1, 2)], "dial-ink", at)
        else:
            tip = at @ turned(-14)
            it.add([(-.030, .0, .032), (.030, .0, .032), (.0, .165, .032)], [(0, 1, 2)], "north", tip)
            it.add([(-.030, .0, .032), (.0, -.165, .032), (.030, .0, .032)], [(0, 1, 2)], "dial-ink", tip)
            p.add(*lathe([(.018, .030), (.018, .040), (.0, .044)], 8), "brass", at)
        parts[name] = it
    lamp = Part("lamp")
    lamp.add(*lathe([(.030, 0), (.030, .018), (.0, .030)], 10), "glow-dial", lean @ move(-.50, .21, .05))
    p.add(*lathe([(.026, 0), (.026, .010), (.0, .014)], 10), "dial-off", lean @ move(-.50, .21, .05))
    # It is of no more use.
    off = Part("off")
    for a in (45, -45):
        off.add(*block((.40, .040, .010), (0, 0, .040)), "map-bad", lean @ move(-.27, 0, .052) @ turned(a))
    measuring.done("shipcompass", [p, parts["card"], parts["needle"], off], [lamp])


MADE = ("fixchart", "sumcards", "sumfigures", "workbars", "samemap", "coastship", "bowview", "shipcompass", "sloop", "bower", "longpier")


def twoangles():
    """From above: how far the bow is from north, how far a landmark is from the bow, and that both make how far that is from north."""
    start()
    frame, base = Part("frame"), Part("sheet")
    box(frame, (0, .035, 1.0), (3.6, .05, 2.0), "map-edge", .01)
    rect(base, -1.74, .06, 1.74, 1.94, 0, "map-deep")
    x, z, bow, mark = -.45, .92, 62, 118

    def at(turn, r):
        a = (90 - turn) * pi / 180
        return x + r * cos(a), z + r * sin(a)

    def slice_(part, a, b, r, y, of):
        flat(part, [(x, z)] + [at(b + (a - b) * i / 10, r) for i in range(11)], y, of)

    coast = [(1.74, .06), (1.74, 1.02), (1.40, .92), (1.02, .74), (.72, .46), (.66, .22), (.58, .06)]
    flat(base, coast[::1], -.004, "map-land")
    disc(base, x, z, .82, -.004, "map-shoal", 48)
    for k in range(24):
        a, b = at(15 * k, .82), at(15 * k, .75 if k % 6 else .68)
        bar(base, a, b, .014 if k % 6 else .026, -.008, "map-line")
    far = at(mark, 1.66)
    lighthouse(base, far[0], far[1] - .06, .62, -.012)
    north, ship, blue, orange, line, whole = Part("north"), Part("ship"), Part("blue"), Part("orange"), Part("line"), Part("whole")
    # That it is looked at from the ship.
    sight = Part("sight")
    for r in (.36, .60, .84, 1.08, 1.32):
        bar(sight, at(mark, r), at(mark, r + .13), .022, -.024, "map-pale")
    bar(north, (x, z), at(0, .74), .040, -.030, "map-bad")
    tip = at(0, .94)
    flat(north, [(x - .085, z + .72), (x + .085, z + .72), tip], -.030, "map-bad")
    # An N, for north.
    for k, line_ in enumerate(([(.14, .84), (.14, 1.0)], [(.14, 1.0), (.25, .84)], [(.25, .84), (.25, 1.0)])):
        stroke(north, [(x + a, z + b) for a, b in line_], .030, -.030 - .002 * k, "map-pale")
    seen_from_above(ship, x, z, .50, -.040, "map-pale", 90 - bow)
    seen_from_above(ship, x, z, .43, -.044, "map-ship", 90 - bow)
    slice_(blue, 0, bow, .60, -.016, "bars-ship")
    slice_(orange, bow, mark, .60, -.018, "bars-mark")
    # (The same way as they looked: on the dashes.)
    bar(line, (x, z), at(mark, 1.50), .034, -.026, "map-line")
    measuring.bent(whole, x, z, .64, .71, 90 - mark, 90, -.022, "bars-halo", 24)
    # How far one turns is told by a number.
    round_ = Part("round")
    measuring.bent(round_, x, z, .74, .80, -262, 80, -.036, "bars-halo", 30)
    flat(round_, [(x - .13, z + .87), (x - .13, z + .67), (x + .02, z + .77)], -.036, "bars-halo")
    figures(round_, "360", -1.42, .26, .24, -.030, "map-pale")
    stands("twoangles", frame, [base, north, ship, blue, orange, sight, line, whole, round_])


def needleoff():
    """A compass from above: its needle does not point north, and that has two reasons."""
    frame, base = panel()
    x, z, r = 0, .90, .74
    disc(base, x, z, r + .06, -.004, "stand-deep", 40)
    disc(base, x, z, r, -.008, "dial", 40)
    for k in range(24):
        a = 15 * k * pi / 180
        inner = r - (.12 if k % 6 == 0 else .06)
        bar(base, (x + inner * cos(a), z + inner * sin(a)), (x + (r - .02) * cos(a), z + (r - .02) * sin(a)), .020 if k % 6 == 0 else .012, -.012, "dial-ink")
    # North as it is.
    north, needle, turn, place = Part("north"), Part("needle"), Part("turn"), Part("place")
    flat(north, [(x - .07, z + r + .08), (x + .07, z + r + .08), (x, z + r + .22)], -.020, "north")
    for line in ([(-.26, 0), (-.26, .20)], [(-.26, .20), (-.14, 0)], [(-.14, 0), (-.14, .20)]):
        stroke(north, [(x + px, z + r + .05 + pz) for px, pz in line], .030, -.020, "map-pale")
    bar(north, (x, z), (x, z + r - .02), .016, -.016, "north")
    # The needle, as it lies in the file, points north; what turns it says when.
    flat(needle, [(x - .060, z), (x + .060, z), (x, z + .60)], -.030, "north")
    flat(needle, [(x - .060, z), (x, z - .60), (x + .060, z)], -.030, "dial-ink")
    disc(needle, x, z, .035, -.034, "brass", 12)

    def slice_(part, a, b, icon):
        at = lambda deg, q: (x + q * sin(deg * pi / 180), z + q * cos(deg * pi / 180))
        flat(part, [(x, z)] + [at(b + (a - b) * i / 6, r - .02) for i in range(7)], -.014 - .002 * (icon == "place"), "bars-ship" if icon == "turn" else "far-sea")
        cx, cz = {"turn": (.92, 1.62), "place": (1.14, 1.14)}[icon]
        card(part, cx, cz, .42, .36, "bars-ship")
        if icon == "turn":
            nut(part, cx, cz, .34, -.026)
        else:
            pin(part, cx, cz, .28, -.026, "map-pale")
        q = at((a + b) / 2, r - .06)
        bar(part, q, (cx - .21, cz), .016, -.018, "map-pale")

    slice_(turn, 0, 9, "turn")
    slice_(place, 9, 26, "place")
    stands("needleoff", frame, [base, north, needle, turn, place])


def tablechart():
    """The map of `fixchart` on paper, its top away from whoever stands behind the table."""
    start()
    p = Part("sheet")
    box(p, (0, 0, .0015), (.56, .40, .003), "map-pale")
    at = lambda x, z: (-x * .149, -(z - 1) * .190)

    def lay(places, high, of):
        whole = [(*at(x, z), high) for x, z in places]
        area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(whole, whole[1:] + whole[:1]))
        p.add(whole if area > 0 else whole[::-1], [tuple(range(len(whole)))], of)

    def line(a, b, wide, high, of):
        dx, dz = b[0] - a[0], b[1] - a[1]
        long = (dx * dx + dz * dz) ** .5
        u, w = -dz / long * wide / 2, dx / long * wide / 2
        lay([(a[0] + u, a[1] + w), (b[0] + u, b[1] + w), (b[0] - u, b[1] - w), (a[0] - u, a[1] - w)], high, of)

    lay([(-1.74, .06), (1.74, .06), (1.74, 1.94), (-1.74, 1.94)], .0036, "map-shoal")
    top = [(-1.74, 1.40), (-.86, 1.46), (-.30, 1.36), (.18, 1.33), (.74, 1.50), (1.42, 1.32), (1.74, 1.34)]
    low = [(-1.74, .52), (-1.20, .46), (-.20, .44), (.82, .56), (1.30, .50), (1.74, .58)]
    deep = [(-1.74, .72), (-.3, .80), (.4, .84), (1.74, .98)]
    for (a, b), (c, d) in zip(deep, deep[1:]):
        lay([(a, b), (c, d), (c, d + .30), (a, b + .30)], .0042, "map-deep")
    for coast, end in ((top, 1.94), (low, .06)):
        for (a, b), (c, d) in zip(coast, coast[1:]):
            lay([(a, b), (c, d), (c, end), (a, end)], .0048, "map-land")
    for x, z in (TOWER, LIGHT, TANK):
        lay([(x - .06, z - .05), (x + .06, z - .05), (x + .06, z + .05), (x - .06, z + .05)], .0060, "map-bad")
    # Where the ship was, one time after the other.
    for x in (-1.45, -1.20, -.95):
        for mark in (TOWER, LIGHT, TANK):
            dx, dz = mark[0] - x, mark[1] - .90
            q = .17 / (dx * dx + dz * dz) ** .5
            line((x - dx * q, .90 - dz * q), (x + dx * q, .90 + dz * q), .022, .0054, "map-line")
    measuring.done("tablechart", [p])


def logbook():
    """A notebook that lies open, with columns of figures in it."""
    start()
    p = Part("book")
    box(p, (0, 0, .003), (.34, .235, .006), "map-line")

    def lay(x, y, wide, deep, high, of):
        p.add([(x + a * wide / 2, y + b * deep / 2, high) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 1, 2, 3)], of)

    for s in (-1, 1):
        box(p, (s * .083, 0, .009), (.158, .222, .007), "map-pale")
        for row in range(8):
            y = .088 - .025 * row
            lay(s * .083, y - .009, .142, .0014, .0128, "map-shoal")
            # (The last lines of the page that is written on are still empty.)
            for k in range(4 if s > 0 or row > 4 else 0):
                lay(s * .083 - .054 + .036 * k, y, .012 + .006 * ((row * 3 + k * 5) % 3), .0060, .0130, "map-line")
    for k in range(7):
        y = -.096 + .032 * k
        p.add([(-.010, y - .003, .013), (-.010, y + .003, .013), (0, y + .003, .020), (0, y - .003, .020), (.010, y + .003, .013), (.010, y - .003, .013)], [(0, 3, 2, 1), (3, 5, 4, 2)], "hull")
    measuring.done("logbook", [p])


def camcorder():
    """It is had from above, by its handle; the glass is before (-y), and the eye comes from behind."""
    start()
    p = Part("camera")
    box(p, (0, .010, .055), (.078, .190, .094), "crop", .008)
    box(p, (-.041, .020, .060), (.006, .130, .060), "stand", .002)
    glass = move(0, -.085, .062) @ turned(90, "X")
    p.add(*lathe([(.026, 0), (.026, .040), (.034, .044), (.034, .070), (.028, .070)], 16), "stand-deep", glass)
    p.add(*lathe([(.028, .0705), (.012, .0712), (.0, .0712)], 16), "pane", glass)
    p.add(*tube([(0, .075, .100), (0, .062, .140), (0, -.045, .140), (0, -.062, .100)], .0095, 6), "stand-deep")
    # What one looks into, and the lamp that says that it goes.
    eye = move(.026, .100, .112) @ turned(-90, "X")
    p.add(*lathe([(.015, -.080), (.015, .0), (.020, .010), (.020, .026), (.013, .026)], 12), "stand-deep", eye)
    p.add(*lathe([(.006, 0), (.006, .004), (.0, .005)], 8), "map-bad", move(.026, -.086, .092) @ turned(90, "X"))
    p.places = [q - Vector((0, 0, .008)) for q in p.places]
    measuring.done("camcorder", [p])


MADE = (*MADE, "twoangles", "needleoff", "tablechart", "logbook", "camcorder")


# --- what goes with the whole ship as it is from outside (`ship-outside`): all as large as it is, the water a metre over its foot ---
SURFACE = 1.0


def two_sided(part, places, faces, of, thick=.03):
    """What is thin has its other side a little behind it: right on one another either would lie in the shade of the other."""
    for s in (-1, 1):
        part.add([(x, y + s * thick / 2, z) for x, y, z in places], [face[::s] for face in faces], of)


def sailcloth(part, tack, head, clew, belly, of, rows=6, across=5):
    """A sail between three corners: it stands out by `belly` to lee, most of all low down and near the mast."""
    tack, head, clew = Vector(tack), Vector(head), Vector(clew)
    places = []
    for i in range(rows + 1):
        up = i / rows
        fore, aft = tack.lerp(head, up), clew.lerp(head, up)
        for k in range(across + 1):
            on = k / across
            at = fore.lerp(aft, on)
            at.y += belly * sin(pi * on ** .75) * (1 - up) ** .6
            at.x += .32 * sin(pi * up) * on
            places.append(tuple(at))
    n = across + 1
    two_sided(part, places, [(i * n + k, i * n + k + 1, (i + 1) * n + k + 1, (i + 1) * n + k) for i in range(rows) for k in range(across)], of)


def sloop():
    """Ten metres long, and as it comes from the port side its bow is to the right of whoever sees it from the ship: to -x."""
    start()
    boat = Part("yacht")
    rows = []
    for x, half, keel, top in ((-5.2, .05, .55, 1.50), (-4.3, .55, .10, 1.38), (-2.8, 1.12, -.25, 1.24), (-.6, 1.52, -.38, 1.12), (1.8, 1.56, -.30, 1.08), (3.6, 1.32, -.05, 1.12), (4.7, 1.05, .22, 1.18)):
        rows.append([(x, -half, top), (x, -half * .93, top * .62), (x, -half * .5, keel + .18), (x, 0, keel), (x, half * .5, keel + .18), (x, half * .93, top * .62), (x, half, top)])
    boat.add(*rings(rows), "sail")
    # (Its keel goes as far down as there is water under it here.)
    box(boat, (0, 0, -.78), (2.6, .20, 1.06), "hull-deep")
    # (A dark band along the water, and one under its rim.)
    for low, high, of in ((-.10, .16, "hull-deep"), (.90, .99, "yacht")):
        for s in (-1, 1):
            line = [(x, s * (half + .025), top) for x, half, top in ((-5.0, .14, 1.46), (-4.3, .555, 1.38), (-2.8, 1.125, 1.24), (-.6, 1.525, 1.12), (1.8, 1.565, 1.08), (3.6, 1.325, 1.12), (4.7, 1.055, 1.18))]
            scaled = [[(x, y * (1 if high > .5 else .92), top * t if high > .5 else t) for x, y, top in line] for t in (low, high)]
            two_sided(boat, scaled[0] + scaled[1], [(k, k + 1, k + 8, k + 7) for k in range(6)], of)
    boat.add(*rings([[(-2.6, -.62, z), (1.2, -.92, z), (1.2, .92, z), (-2.6, .62, z)] if z < 1.3 else [(-2.0, -.50, z), (1.1, -.78, z), (1.1, .78, z), (-2.0, .50, z)] for z in (1.05, 1.62)]), "map-pale")
    for s in (-1, 1):
        two_sided(boat, [(-1.7, s * .72, 1.30), (.9, s * .93, 1.27), (.9, s * .86, 1.47), (-1.7, s * .66, 1.47)], [(0, 1, 2, 3)], "pane")
    box(boat, (2.75, 0, 1.13), (2.6, 1.7, .06), "mast")
    boat.add(*tube([(-.8, 0, 1.4), (-.8, 0, 13.0)], [.10, .055], 6), "deck-line")
    boat.add(*tube([(-.8, 0, 2.55), (3.7, .42, 2.60)], .07, 5), "deck-line")
    for a, b in (((-5.1, 0, 1.5), (-.85, 0, 12.0)), ((4.6, 0, 1.2), (-.75, 0, 12.9)), ((-.7, 1.45, 1.15), (-.8, 0, 9.6)), ((-.7, -1.45, 1.15), (-.8, 0, 9.6))):
        boat.add(*tube([a, b], .018, 3), "hull-deep")
    # (The light comes through its sails, whichever side the sun is on.)
    sails = Part("sails")
    sailcloth(sails, (-.68, .02, 2.75), (-.72, .02, 12.7), (3.6, .42, 2.80), .85, "cloth")
    sailcloth(sails, (-4.95, 0, 1.75), (-.98, 0, 11.3), (.1, .62, 2.2), .75, "cloth")
    # Seams go across the cloth.
    for up in (.2, .4, .6, .8):
        x = 3.6 + (-.72 - 3.6) * up + .32 * sin(pi * up)
        z = 2.8 + 9.9 * up
        sails.add(*tube([(-.6, -.02, z), ((x - .6) / 2, .85 * (1 - up) ** .6 + .10, z), (x, .42 * (1 - up), z)], .05, 3), "seam")
    for x, y, of in ((3.1, .55, "north"), (2.3, -.45, "sailor")):
        boat.add(*lathe([(.20, 1.15), (.25, 1.62), (.10, 1.80)], 7), of, move(x, y, 0))
        boat.add(*lathe([(.05, 1.78), (.125, 1.90), (.11, 2.03), (.04, 2.09)], 7), "face-pale", move(x, y, 0))
    # It leans away from the wind.
    lean = turned(-9, "X")
    for part in (boat, sails):
        part.places = [lean @ q + Vector((0, 0, SURFACE)) for q in part.places]
    foam = Part("wash")
    for s in (-1, 1):
        flat_on = [(-5.3, .05), (-3.4, .95 * 1), (-.4, 1.9), (3.2, 2.35), (6.6, 2.7), (4.4, 1.5), (-.4, 1.35), (-3.2, .55)]
        foam.add([(x, s * y, SURFACE + .16) for x, y in flat_on], [tuple(range(8))[::s]], "crest")
    measuring.cut(boat)
    measuring.done("sloop", [boat, foam], [sails], far=.9)


# Where its shank is in the hawse, over the foot of this, and how large it is: as src/algorithms/boat/structure.ts has it.
MOUTH, BIG = 9.904, 1.93
# From one link to the next that lies as it does: the last goes down to the foot.
APART = (MOUTH - .28 - .427) / 9.5


def bower():
    """The starboard anchor of the large ship, where it hangs, and what comes after it once it is let go."""
    start()

    def at(x, y, z):
        return -BIG * x, -BIG * z, MOUTH + BIG * y

    anchor = Part("anchor")
    anchor.add(*tube([at(.23, 0, .14), at(.57, -1.29, .26)], BIG * .127, 8), "pane")
    for s in (-1, 1):
        end = at(.57 - s * .35, -1.07, .26 + s * .78)
        anchor.add(*tube([at(.57, -1.29, .26), end], BIG * .099, 7), "pane")
        anchor.add(*tube([end, at(.52 - s * .35, -.59, .26 + s * .71)], [BIG * .195, BIG * .02], 4), "pane")
    # (Links lie across one another by turns.)
    x, y, _ = at(.41, 0, .28)
    link, cross = Part("link-0"), Part("cross-0")
    for part, (a, b) in ((link, (1, 0)), (cross, (0, 1))):
        part.add(*tube([(a * u, b * u, w) for u, w in ((0, -.36), (.23, -.18), (.23, .18), (0, .36), (-.23, .18), (-.23, -.18))], .095, 4, True), "pane")
    splash, foam = Part("splash"), Part("foam")
    # Water that is thrown up, blunt at its end, and drops over it; both have the light of the day all through them.
    for i in range(10):
        a = 2 * pi * i / 10
        far, high = .55 + .22 * (i % 3), 1.1 + .6 * ((i * 5) % 4) / 3
        splash.add(*tube([(.3 * cos(a), .3 * sin(a), 0), (.7 * far * cos(a), .7 * far * sin(a), .7 * high), (1.0 * far * cos(a), 1.0 * far * sin(a), high)], [.30, .25, .13], 5), "spray" if i % 2 else "crest", move(x, y, SURFACE))
        at = (1.3 * far * cos(a + .3), 1.3 * far * sin(a + .3), high * (1.02 + .1 * (i % 4)))
        splash.add(*ball(.09 + .03 * (i % 3), at, n=5, m=3), "crest", move(x, y, SURFACE))
    foam.add(*lathe([(1.35, 0), (1.0, .10), (.55, 0)], 14, False, False), "spray", move(x, y, SURFACE + .22))
    measuring.done("bower", [anchor, link, cross], [splash, foam], more=[
        ("link", [move(x, y, MOUTH - .28 - APART * i) for i in range(10)]),
        ("cross", [move(x, y, MOUTH - .28 - APART * (i + .5)) for i in range(10)]),
    ], far=.8)


# From the side of the large ship: the edge of the pier, how wide and long it is, and how high its top is over the foot of this.
PIER = (-2.0, 15.0, 208.0, 5.0)


def longpier():
    """What the large ship lies beside, all of it on the side of -x; the bow of the ship is to -y."""
    start()
    edge, wide, long, top = PIER
    middle = edge - wide / 2
    p = Part("pier")
    box(p, (middle, 0, top - .2), (wide, long, .4), "pier")
    box(p, (middle, 0, top - .75), (wide - .7, long - .7, .7), "pier-deep")
    for x in (edge - .15, edge - wide + .15):
        box(p, (x, 0, top + .14), (.30, long, .28), "map-pale")
    # The way from it to the land, which is behind whoever looks at the ship from its side.
    out, land, over = edge - wide, -332.0, 46.0
    box(p, ((out + land) / 2, over, top - .2), (out - land, 7.6, .4), "pier")
    box(p, ((out + land) / 2, over, top - .7), (out - land, 6.6, .6), "pier-deep")
    for s in (-1, 1):
        box(p, ((out + land) / 2, over + s * 3.6, top + .45), (out - land, .16, .90), "map-pale")
    leg = Part("leg-0")
    for s in (-1, 1):
        leg.add(*tube([(0, s * 2.6, 0), (0, s * 2.6, top - 1.0)], .36, 6), "pier-deep")
    pile = Part("pile-0")
    for x in (edge - 1.4, edge - wide + 1.4):
        pile.add(*tube([(x, 0, 0), (x, 0, top - 1.0)], .42, 6), "pier-deep")
    box(pile, (middle, 0, top - 1.35), (wide - 1.2, .9, .55), "pier-deep")
    # Between it and the ship.
    fender = Part("fender-0")
    fender.add(*tube([(edge + .75, 0, 1.4), (edge + .75, 0, 4.4)], .72, 6), "bars-ink")
    bollard = Part("bollard-0")
    bollard.add(*lathe([(.34, top), (.26, top + .55), (.46, top + .72), (.40, top + .92)], 6), "bars-ink", move(edge - .9, 0, 0))
    # A shed at the far end, some crates, and lamps along the outer edge.
    x = middle - 2.6
    box(p, (x, 78, top + 2.3), (8.2, 30, 4.6), "map-pale")
    p.add(*rings([[(x + 4.6, y, top + 4.6), (x - 4.6, y, top + 4.6), (x, y, top + 6.5)] for y in (62.4, 93.6)]), "hull-deep")
    for i in range(5):
        box(p, (x + 4.13, 67 + 5.5 * i, top + 1.7), (.1, 3.2, 3.2), "hull-deep")
    for i, (a, b, c, of) in enumerate(((0, 0, 0, "mast"), (0, 2.6, 0, "map-land"), (.2, 1.2, 2.0, "mast"), (0, -52, 0, "khaki"), (-.3, -49.2, 0, "map-land"), (0, 27, 0, "map-land"))):
        box(p, (middle - 3.6 + a, b, top + 1.0 + c), (2.3, 2.2, 2.0), of, .05)
    lamp = Part("lamp-0")
    lamp.add(*tube([(edge - wide + .9, 0, top), (edge - wide + .9, 0, top + 8.2), (edge - wide + 2.5, 0, top + 8.6)], [.13, .09, .07], 5), "hull-deep")
    box(lamp, (edge - wide + 2.7, 0, top + 8.52), (.95, .34, .16), "map-pale")
    # Those who have made it fast.
    man = Part("man-0")
    man.add(*lathe([(.17, top), (.21, top + .85), (.26, top + 1.35), (.10, top + 1.52)], 6), "sailor")
    man.add(*lathe([(.05, top + 1.5), (.13, top + 1.62), (.05, top + 1.80)], 6), "face-deep")
    ropes = Part("ropes")
    for y, (a, b, c) in ROPES.items():
        end = (edge - .9, y, top + .6)
        for d in (0, .55):
            sag = [((a * (1 - t) + end[0] * t), ((b + d) * (1 - t) + (end[1] + d * .3) * t), c * (1 - t) + end[2] * t - 4 * .9 * t * (1 - t)) for t in (0, .25, .5, .75, 1)]
            ropes.add(*tube(sag, .08, 3), "map-pale")
    measuring.done("longpier", [p, leg, pile, fender, bollard, lamp, man, ropes], far=2.2, more=[
        ("leg", [move(out - 14 - 32 * i, over) for i in range(10)]),
        ("pile", [move(0, -long / 2 + 4 + i * (long - 8) / 15) for i in range(16)]),
        ("fender", [move(0, -72 + 18 * i) for i in range(9)]),
        ("bollard", [move(0, y) for y in ROPES]),
        ("lamp", [move(0, -93 + 25 * i) for i in range(7)]),
        ("man", [move(edge - x, y) for x, y in ((2.2, -91), (2.7, -88.6), (2.4, -44), (3.6, -20), (2.5, 36), (2.6, 90))]),
    ])


# From which bollard to where on the ship: at the bow and the stern, and two that lead back along it.
ROPES = {-96.0: (4.2, -79, 14.2), -46.0: (3.4, -73, 14.0), 40.0: (.4, 66, 13.0), 97.0: (1.0, 80, 13.0)}
