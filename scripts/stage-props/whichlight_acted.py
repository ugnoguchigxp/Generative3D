"""What people act with in the tale of the lamps before a door, as large as it is. Metres, Z up, audience at -Y.
Shapes and colours are those of ./whichlight.py. How the parts go is in src/props/modelled/which-light-acted.ts.
As in the models there, everybody looks the same way: the lamps are nearest, then the door, then the wall with the lights."""
from math import cos, pi, sin
from random import Random

import kit
import measuring
from kit import Part, lathe, tube
from measuring import bar, disc, flat, move, turned
from whichlight import box, facing, leaf_of_door, start as begin


def start():
    begin()
    kit.STUFFS.update({key: (rgb, 0.0) for key, rgb in {
        "mud": (0.60, 0.54, 0.47), "mud-edge": (0.68, 0.62, 0.54), "mud-deep": (0.49, 0.43, 0.38), "mud-worn": (0.55, 0.49, 0.43), "beam-end": (0.28, 0.21, 0.18),
        "reed": (0.66, 0.55, 0.36), "reed-deep": (0.47, 0.37, 0.25), "hide": (0.42, 0.26, 0.20), "gilt": (0.66, 0.54, 0.34),
        # (By night all of it looks bluer than it is.)
        "glaze": (0.40, 0.47, 0.46), "glaze-pale": (0.62, 0.66, 0.60), "nail": (0.60, 0.52, 0.37),
        "worn": (0.55, 0.42, 0.31), "worn-deep": (0.42, 0.31, 0.24),
        # (What is called so shines in the dark: ../../src/props/modelled/load.ts.)
        "glow-lit": (1.0, 0.92, 0.70), "glow-warm": (0.96, 0.82, 0.52), "glow-honey": (0.91, 0.72, 0.41), "glow-day": (0.86, 0.62, 0.30), "glow-halo": (0.24, 0.17, 0.11), "glow-beam": (0.80, 0.60, 0.33),
    }.items()})


# --- in the dark room ---
# It stands at a mark that is not in the middle of the room, and against its back wall: so far from there.
ASIDE, BACK = .40, 2.36
WIDE, HIGH = 6.36, 3.36
LIGHTS, LIGHT_AT = (-2.3, 0, 2.3), 1.92


def darkwall():
    """The whole wall that the door looks at, by night. Bright all over, in three bands, or with three round lights."""
    start()
    wall, wash, strip, dot = Part("wall"), Part("wash"), Part("strip-0"), Part("dot-0")
    l, r = ASIDE-WIDE/2, ASIDE+WIDE/2
    flat(wall, [(l, 0), (r, 0), (r, HIGH), (l, HIGH)], BACK, "dusk")
    flat(wall, [(l, 0), (r, 0), (r, .34), (l, .34)], BACK-.004, "dusk-low")
    bar(wall, (l, .345), (r, .345), .02, BACK-.006, "dusk-line")
    rng = Random(11)
    for _ in range(46):
        x, z, w = rng.uniform(l+.1, r-.5), rng.uniform(.5, HIGH-.1), rng.uniform(.08, .34)
        bar(wall, (x, z), (x+w, z+rng.uniform(-.02, .02)), .011, BACK-.004, "dusk-line")
    flat(wash, [(l+.02, .36), (r-.02, .36), (r-.02, HIGH-.02), (l+.02, HIGH-.02)], BACK-.008, "glow-beam")
    for wide, c, k in [(.26, "glow-halo", 1), (.165, "glow-day", 2), (.09, "glow-lit", 3)]:
        flat(strip, [(-wide/2, .40), (wide/2, .40), (wide/2, 3.05), (-wide/2, 3.05)], BACK-.012-.004*k, c)
    for r, c, k in [(.27, "glow-halo", 0), (.185, "glow-day", 1), (.125, "glow-lit", 2)]:
        disc(dot, 0, 0, r, -.004*k, c, 24)
    measuring.done("darkwall", [], [wall, wash, strip, dot],
                   more=[("strip", [move(ASIDE+x) for x in LIGHTS]), ("dot", [move(ASIDE+x, BACK-.014, LIGHT_AT) for x in LIGHTS])])


# --- before the door, by night ---
# The middle of the door, from the mark where all of it is put.
DOOR_X, DOOR_Y = -.48, 3.2
HOLE = 1.45
# Where the lamps stand, from that mark too: a board that is put down at `left`, `centre` or `right` is on the line from
# its flame to the hole. The mark is .48 to the right of the middle of the square.
LAMPS = ((-4.42, -.823), (-1.097, -.75), (3.46, -.823))
# How high the lamp stands, and where its flame begins from there.
STAND, WICK = .90, (0, -.127, .062)


def lampstand_of(p):
    """A clay lamp on a turned stand, as high as an elbow. Its spout is to those who watch."""
    h = STAND
    p.add(*lathe([(.17, 0), (.16, .03), (.045, .07), (.032, .38), (.046, .45), (.032, .52), (.034, h-.05), (.12, h-.015), (.125, h)], 10), "timber")
    p.add(*lathe([(.05, h), (.088, h+.025), (.078, h+.058), (.03, h+.066)], 10), "clay")
    p.add(*tube([(0, -.065, h+.032), (0, -.125, h+.058)], [.030, .019], 6), "clay-deep")


def burns(p):
    """One flame, bright below and deeper above: a second shape within it would be seen beside it from a side.
    It goes over from the one to the other in small steps: one edge all round looks painted."""
    rows = [(.012, 0), (.040, .040), (.031, .090), (.004, .172)]
    for i, colour in enumerate(("glow-warm", "glow-honey", "glow-day")):
        p.add(*lathe(rows[i:i + 2], 7, i == 0, i == 2), colour)


def at_the_wick(burning):
    burning.places = [move(WICK[0], WICK[1], STAND+WICK[2]) @ it for it in burning.places]
    return burning


def lampstand():
    start()
    p, burning = Part("lamp"), Part("flame")
    lampstand_of(p)
    burns(burning)
    measuring.done("lampstand", [p], [at_the_wick(burning)])


def handlamp():
    """A clay lamp large enough for both hands, that is carried by night. Its spout is before whoever has it."""
    start()
    p, burning = Part("lamp"), Part("flame")
    p.add(*lathe([(.030, 0), (.045, .006), (.088, .040), (.092, .058), (.070, .080), (.024, .088), (.018, .080)], 12), "clay")
    p.add(*tube([(0, -.070, .042), (0, -.128, .070)], [.032, .020], 7), "clay-deep")
    burns(burning)
    burning.places = [move(0, -.130, .074) @ it for it in burning.places]
    measuring.done("handlamp", [p], [burning])


def nightdoor():
    """The front of a house of earth with a door of two leaves; three lamps on stands before it."""
    start()
    house, lamp, burning = Part("house"), Part("lamp-0"), Part("flame-0")
    x, y, gap = DOOR_X, DOOR_Y, 1.12
    tall, wide, deep = 3.05, 4.55, 3.0
    # The front leaves a hole for the door; behind it, it is dark.
    for s in (-1, 1):
        box(house, (x+s*(gap+wide)/2, y+.16, tall/2), (wide-gap, .32, tall), "mud")
        box(house, (x+s*wide, y+deep/2, tall/2), (.3, deep, tall), "mud-deep")
        box(house, (x+s*(gap+.06), y-.05, 1.09), (.12, .16, 2.18), "timber-deep")
    box(house, (x, y+.16, (2.1+tall)/2), (2*gap, .32, tall-2.1), "mud")
    box(house, (x, y-.05, 2.20), (2*gap+.5, .18, .14), "timber-deep")
    box(house, (x, y+deep/2, tall-.06), (2*wide, deep, .1), "mud-deep")
    box(house, (x, y+.14, tall+.05), (2*wide+.12, .46, .14), "mud-edge")
    flat(house, [(x-2.6, 0), (x+2.6, 0), (x+2.6, 2.6), (x-2.6, 2.6)], y+1.35, "hole")
    box(house, (x, y-.12, .035), (2*gap+.5, .5, .07), "mud-edge")
    for k in range(9):
        facing(house, (x-4.0+k, y+.02, 2.74), .055, .20, "beam-end", 7)
    # Its foot is worn, and there are flat arches in it on both sides of the door.
    rng = Random(5)
    for s in (-1, 1):
        for k in range(12):
            a = x+s*(gap+.46)+s*(wide-gap-.46)*k/12
            b, top = a+s*(wide-gap-.46)/12, rng.uniform(.22, .46)
            flat(house, [(a, 0), (b, 0), (b, rng.uniform(.22, .46)), (a, top)][::s], y-.003, "mud-worn")
        for cx in (x+s*2.35, x+s*3.55):
            arch = [(cx-.40, .75), (cx+.40, .75)]+[(cx+.40*cos(pi*k/8), 1.75+.42*sin(pi*k/8)) for k in range(9)]
            flat(house, arch, y-.005, "mud-edge")
            flat(house, [(cx+(a-cx)*.82, 1.55+(b-1.55)*.88) for a, b in arch], y-.009, "mud-worn")
    # A band of tiles round the door.
    for s in (-1, 1):
        flat(house, [(x+s*(gap+.18), .10), (x+s*(gap+.40), .10), (x+s*(gap+.40), 2.52), (x+s*(gap+.18), 2.52)][::s], y-.004, "glaze")
        for k in range(8):
            cz = .26+.30*k
            flat(house, [(x+s*(gap+.29)+a, cz+b) for a, b in ((-.075, 0), (0, -.075), (.075, 0), (0, .075))], y-.010, "glaze-pale")
    flat(house, [(x-gap-.40, 2.30), (x+gap+.40, 2.30), (x+gap+.40, 2.52), (x-gap-.40, 2.52)], y-.006, "glaze")
    for k in range(9):
        cx = x-1.2+.30*k
        flat(house, [(cx+a, 2.41+b) for a, b in ((-.075, 0), (0, -.075), (.075, 0), (0, .075))], y-.012, "glaze-pale")
    leaves = []
    for sign, name in [(-1, "leaf-left"), (1, "leaf-right")]:
        leaf = Part(name)
        leaf_of_door(leaf, sign)
        leaf.places = [move(x, y+.06) @ (it*2.6) for it in leaf.places]
        leaf.stuffs = [{"tile": "glaze", "brassy": "nail"}.get(it, it) for it in leaf.stuffs]
        leaves.append(leaf)
    # What is put over the gap: a plank with one small hole. (Its light comes from the room, and there is none.)
    cover = Part("cover")
    box(cover, (x, y-.13, 1.04), (.42, .05, 2.02), "timber", .01)
    for z in (.30, 1.80):
        box(cover, (x, y-.165, z), (.36, .02, .05), "nail")
    facing(cover, (x, y-.150, HOLE), .085, .014, "nail", 18)
    facing(cover, (x, y-.162, HOLE), .045, .006, "hole", 14)
    lampstand_of(lamp)
    burns(burning)
    there = [move(a, b) for a, b in LAMPS]
    measuring.done("nightdoor", [house, *leaves, cover, lamp], [at_the_wick(burning)], more=[("lamp", there), ("flame", there)])


def lampboard():
    """A board on two feet, light enough for one to carry: it is put before a lamp."""
    start()
    p = Part("board")
    box(p, (0, 0, .69), (.62, .035, 1.18), "timber", .008)
    for x in (-.21, .21):
        box(p, (x, 0, .035), (.07, .34, .07), "timber-deep", .008)
    for s in (-1, 1):
        panes = [(.16, 1.22, "glaze"), (.27, .32, "glaze-pale"), (1.06, 1.11, "glaze-pale")]
        for i, (lo, hi, c) in enumerate(panes):
            at = s*(.0185+.003*bool(i))
            flat(p, [(-.25, lo), (.25, lo), (.25, hi), (-.25, hi)][::-s], at, c)
        for k in range(3):
            cz = .49+.20*k
            flat(p, [(a, cz+b) for a, b in ((-.07, 0), (0, -.07), (.07, 0), (0, .07))][::-s], s*.0215, "glaze-pale")
    measuring.done("lampboard", [p])


def sighttube():
    """A straight reed to look through with one eye. The eye is at its end at +y."""
    start()
    p = Part("tube")
    along = turned(-90, "X")
    n, r, thin, long = 12, .0135, .0105, .34
    # Its wall has an inside: one sees that it is hollow.
    p.add(*lathe([(thin, 0), (r, 0), (r, long), (thin, long), (thin, 0)], n, False, False), "reed", move(0, -.24, r+.002) @ along)
    for t in (.06, .17, .28):
        p.add(*lathe([(r+.0018, t-.004), (r+.0018, t+.004)], n), "reed-deep", move(0, -.24, r+.002) @ along)
    measuring.done("sighttube", [p])


def copybook():
    """An open book and the sheet on which it is written once more, for a table. Whoever writes sits at -Y (`looksBack`)."""
    start()
    p, pen, top = Part("table"), Part("pen"), .0065

    def page(part, x, y, w, h, z, c):
        part.add([(x-w/2, y-h/2, z), (x+w/2, y-h/2, z), (x+w/2, y+h/2, z), (x-w/2, y+h/2, z)], [(0, 1, 2, 3)], c)

    def line(part, a, b, w, z, c="inkline"):
        (x, y), (u, v) = a, b
        n = ((u-x)**2+(v-y)**2)**.5
        dx, dy = -(v-y)/n*w/2, (u-x)/n*w/2
        part.add([(x-dx, y-dy, z), (u-dx, v-dy, z), (u+dx, v+dy, z), (x+dx, y+dy, z)], [(0, 1, 2, 3)], c)

    def words(part, right, y, length, z, seed):
        """Marks that nobody can read, from right to left."""
        rng, x = Random(seed), right
        while x > right-length+.010:
            step = min(rng.uniform(.008, .021), x-(right-length))
            line(part, (x, y), (x-step, y+rng.uniform(-.0015, .0015)), .0030, z)
            if rng.random() < .55:
                line(part, (x-step*.4, y), (x-step*.4+.0015, y+.0062), .0022, z)
            x -= step+.0050

    def figure(part, x, y, z, a, b, r):
        n = max(5, round(22*(b-a)/(2*pi)))
        for i in range(n):
            t, u = a+(b-a)*i/n, a+(b-a)*(i+1)/n
            line(part, (x+r*cos(t), y+r*sin(t)), (x+r*cos(u), y+r*sin(u)), .0026, z, "crimson")

    # The book lies open on the left.
    mid = -.165
    box(p, (mid, .01, .003), (.30, .225, .006), "hide", .0015)
    for sign in (-1, 1):
        loops = [[(mid+sign*a, y, z) for a, z in [(.002, .020), (.035, .0255), (.095, .0215), (.140, .0115), (.140, .0065), (.002, .0065)]] for y in (-.096, .116)]
        places, faces = kit.rings(loops)
        p.add(places, faces if sign > 0 else [tuple(reversed(f)) for f in faces], "leaf-paper")
    z = .0262
    for sign, seed in [(1, 3), (-1, 5)]:
        right = mid+sign*.068+.046
        for k in range(8):
            if sign < 0 and k < 4:
                continue
            words(p, right, .094-.0235*k, .092, z, seed*20+k)
    figure(p, mid-.068, .066, z, 0, 2*pi, .034)
    figure(p, mid-.068+.026, .066+.022, z+.0003, 0, 2*pi, .011)
    # The sheet on the right: four lines and the place of a figure are left.
    page(p, .125, .005, .200, .255, .0012, "leaf-edge")
    page(p, .120, .008, .195, .250, .0024, "leaf-paper")
    for k in range(4):
        words(p, .200, .108-.0235*k, .160, .0034, 70+k)
    rows, turns = [], []
    for k in range(3):
        row = Part(f"row-{k}")
        words(row, .200, .014-.0235*k, .160, .0034, 90+k)
        rows.append(row)
    for k in range(4):
        piece = Part(f"arc-{k}")
        figure(piece, .120, -.082, .0034, pi/2+pi/2*k, pi/2+pi/2*(k+1), .030)
        turns.append(piece)
    # Ink, and the reed: its point is where the first of those lines begins.
    p.add(*lathe([(.019, 0), (.026, .008), (.024, .026), (.013, .031), (.013, .027), (.001, .025)], 12, high=False), "tile", move(.262, .085))
    p.add(*lathe([(.012, .0265), (.001, .0265)], 10, False, False), "hole", move(.262, .085))
    a = (.200, .014, .0040)
    # (Back to whoever writes, and a little to their left: it lies between thumb and forefinger, and not through the wrist.)
    way = (-.35, -.50, .79)
    pen.add(*tube([tuple(u+v*t for u, v in zip(a, way)) for t in (0, .022, .028, .20)], [.0008, .0028, .0036, .0038], 7), "reed-deep")
    measuring.done("copybook", [p, *rows, *turns, pen])


def volume(name, w, d, h, cover, lines, back=1):
    """A book, shut and upright: whoever has it in both hands shows its cover. Its back is on the right (1), as of a book that is read from right to left, or on the left (-1)."""
    start()
    p = Part("book")
    for s in (-1, 1):
        box(p, (0, s*(d/2-.002), h/2), (w, .004, h), cover, .001)
    if d < .03:
        p.add(*tube([(back*(w/2-.003), 0, .0005), (back*(w/2-.003), 0, h-.0005)], d/2, 8), cover)
    else:
        # The back of a thick one is flat, with the cords under it.
        box(p, (back*(w/2-.003), 0, h/2), (.008, d, h), cover, .002)
        for k in range(1, 5):
            box(p, (back*(w/2+.001), 0, h*k/5), (.006, d-.006, .012), cover, .002)
    box(p, (-.002*back, 0, h/2), (w-.012, d-.008, h-.008), "leaf-edge")
    face, mid = -d/2-.0012, -.005*back
    for grow, wide in ((.012, .0024), (.019, .0012)):
        l, r, lo, hi = mid-w/2+.005+grow, mid+w/2-.005-grow, grow, h-grow
        for a, b in (((l, lo), (r, lo)), ((r, lo), (r, hi)), ((r, hi), (l, hi)), ((l, hi), (l, lo))):
            bar(p, a, b, wide, face, lines)
    for k in range(8):
        t, u = pi/4*k, pi/4*k+pi/8
        flat(p, [(mid, h/2), (mid+.016*cos(t-pi/8), h/2+.016*sin(t-pi/8)), (mid+.034*cos(t), h/2+.034*sin(t)), (mid+.016*cos(u), h/2+.016*sin(u))], face, lines)
    measuring.done(name, [p])


def oldvolume():
    """The thin old book that is to be thrown away."""
    volume("oldvolume", .165, .022, .235, "worn", "worn-deep")


def thickvolume():
    """The long book in Latin, as it was printed: three times as thick, and read from left to right."""
    volume("thickvolume", .215, .064, .305, "hide", "gilt", -1)
