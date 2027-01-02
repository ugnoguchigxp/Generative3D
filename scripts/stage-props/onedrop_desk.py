"""One Drop: what is done and shown on its tables, close to: a hand with the small microscope, a drop out of a thin pipe, glass
melted at a candle, and what goes to and fro between Delft and London. src/props/modelled/one-drop-desk.ts says when what goes."""
from math import cos, pi, radians, sin
from random import Random

from mathutils import Vector

import kit
import measuring
from kit import Part, ball, block, lathe, tube
from measuring import bar, disc, figures, flat, move, turned
import onedrop_hands
import onedrop_views
from onedrop import box, spindle
from onedrop_hands import gripping, writing
from onedrop_views import STAY, round_of, shaded

MADE = ("lenshand", "vinegardrip", "minutebook", "threadlamp", "beadscope", "silverbox", "seaway", "peadrop")


def begin():
    onedrop_hands.begin()
    kit.STUFFS.update({key: (rgb, 0.0) for key, rgb in {
        "coat-green": (0.29, 0.39, 0.38), "coat-grey": (0.36, 0.35, 0.33), "plate": (0.90, 0.91, 0.90), "plate-deep": (0.62, 0.64, 0.65),
        "page": (0.91, 0.87, 0.76), "page-edge": (0.76, 0.69, 0.55), "calf": (0.40, 0.24, 0.17), "quill-ink": (0.25, 0.18, 0.14), "wax": (0.63, 0.20, 0.17),
        "candle": (0.90, 0.85, 0.70), "ebony": (0.17, 0.15, 0.15), "vinegar": (0.55, 0.36, 0.22), "sea": (0.50, 0.61, 0.62), "sea-deep": (0.42, 0.54, 0.57),
        "shore": (0.62, 0.52, 0.34), "sail": (0.93, 0.91, 0.84), "hull": (0.40, 0.28, 0.19), "azure": (0.30, 0.40, 0.55), "pea": (0.53, 0.63, 0.34), "pea-lit": (0.68, 0.76, 0.46),
    }.items()})


# Letters as a pen makes them: from the line up to 0.55, those that stand out up to 1, those that hang down to -0.35.
PEN = {
    "a": [[(.5, .45), (.3, .55), (.08, .35), (.08, .12), (.25, 0), (.46, .2), (.5, .5), (.5, .1), (.62, 0)]],
    "b": [[(.1, 1), (.08, .1), (.3, 0), (.5, .2), (.45, .5), (.25, .55), (.1, .35)]],
    "c": [[(.48, .45), (.3, .55), (.08, .3), (.2, 0), (.5, .12)]],
    "d": [[(.48, .42), (.28, .55), (.08, .3), (.2, 0), (.48, .2), (.5, 1), (.5, .1), (.62, 0)]],
    "e": [[(.08, .28), (.46, .36), (.32, .55), (.08, .3), (.2, 0), (.5, .1)]],
    "f": [[(.5, .92), (.32, 1), (.24, .8), (.22, -.3)], [(.05, .52), (.45, .52)]],
    "g": [[(.5, .45), (.28, .55), (.08, .32), (.24, .05), (.5, .3), (.48, -.2), (.25, -.35), (.08, -.22)]],
    "h": [[(.1, 1), (.08, 0)], [(.09, .35), (.34, .55), (.48, .4), (.46, .05), (.6, 0)]],
    "i": [[(.15, .52), (.14, .08), (.28, 0)], [(.16, .74), (.18, .8)]],
    "j": [[(.2, .52), (.16, -.16), (0, -.28)], [(.2, .74), (.22, .8)]],
    "p": [[(.08, .52), (.04, -.34)], [(.08, .4), (.3, .55), (.48, .32), (.32, .02), (.08, .1)]],
    "k": [[(.1, 1), (.08, 0)], [(.46, .55), (.12, .25), (.5, 0)]],
    "l": [[(.15, 1), (.13, .1), (.28, 0)]],
    "m": [[(.06, .52), (.05, 0)], [(.06, .35), (.26, .55), (.34, .4), (.33, 0)], [(.34, .35), (.54, .55), (.63, .4), (.62, .05), (.74, 0)]],
    "n": [[(.08, .52), (.07, 0)], [(.08, .32), (.34, .55), (.47, .4), (.45, .05), (.6, 0)]],
    "o": [[(.28, .55), (.08, .3), (.22, 0), (.48, .22), (.4, .5), (.28, .55)]],
    "r": [[(.1, .52), (.08, 0)], [(.09, .3), (.28, .54), (.45, .5)]],
    "s": [[(.44, .48), (.24, .55), (.14, .4), (.4, .2), (.3, 0), (.06, .06)]],
    "t": [[(.24, .85), (.2, .1), (.36, 0)], [(.05, .55), (.42, .55)]],
    "u": [[(.08, .52), (.1, .08), (.3, 0), (.48, .3), (.5, .52), (.5, .08), (.62, 0)]],
    "v": [[(.06, .52), (.24, 0), (.48, .54)]],
    "w": [[(.05, .52), (.18, 0), (.36, .45), (.5, 0), (.7, .54)]],
    "y": [[(.08, .52), (.26, .08)], [(.5, .54), (.2, -.32), (.04, -.3)]],
    "B": [[(.12, 1), (.09, 0), (.42, .04), (.52, .26), (.38, .5), (.12, .54)], [(.38, .5), (.5, .74), (.36, .98), (.06, 1)]],
    "H": [[(.14, 1), (.08, 0)], [(.6, 1), (.56, 0)], [(.1, .5), (.6, .54)]],
    "C": [[(.6, .82), (.42, 1), (.12, .72), (.1, .26), (.36, 0), (.62, .18)]],
    "G": [[(.6, .84), (.42, 1), (.12, .72), (.1, .26), (.36, 0), (.6, .2), (.6, .46), (.38, .44)]],
    "P": [[(.12, 1), (.09, 0)], [(.06, 1), (.42, .98), (.54, .74), (.4, .5), (.1, .48)]],
    "D": [[(.14, 1), (.1, 0), (.4, .06), (.62, .5), (.42, .96), (.06, 1)]],
    "E": [[(.58, 1), (.14, 1), (.1, 0), (.56, 0)], [(.12, .52), (.46, .52)]],
    "F": [[(.58, 1), (.14, 1), (.1, 0)], [(.12, .52), (.46, .52)]],
    "L": [[(.14, 1), (.1, 0), (.56, 0)]],
    "M": [[(.06, 0), (.14, 1), (.38, .3), (.68, 1), (.7, 0)]],
    "N": [[(.08, 0), (.12, 1), (.56, 0), (.6, 1)]],
    "O": [[(.36, 1), (.1, .7), (.1, .28), (.34, 0), (.6, .3), (.6, .74), (.36, 1)]],
    "T": [[(.02, 1), (.62, 1)], [(.33, 1), (.3, 0)]],
    "1": [[(.12, .8), (.3, 1), (.28, 0)]], "5": [[(.52, 1), (.18, 1), (.12, .56), (.4, .58), (.5, .25), (.3, 0), (.06, .1)]],
    "6": [[(.46, .95), (.16, .6), (.08, .2), (.28, 0), (.48, .2), (.36, .5), (.1, .35)]], "7": [[(.06, 1), (.54, 1), (.22, 0)]],
    ".": [[(.1, 0), (.14, .05)]], "'": [[(.14, 1), (.1, .8)]],
}
WIDE = {"j": .34, "m": .8, "w": .76, "i": .32, "l": .34, "t": .42, ".": .28, "'": .24, " ": .4, "f": .46, "r": .46, "M": .84, "1": .46}


def laid(p, line, wide, of, to, z=0.0):
    """A line of ink on something flat that is looked at from above."""
    n, places = len(line), []
    for i, (x, y) in enumerate(line):
        (ax, ay), (bx, by) = line[max(0, i-1)], line[min(n-1, i+1)]
        dx, dy = bx-ax, by-ay
        far = (dx*dx+dy*dy)**0.5 or 1
        places += [(x-dy/far*wide/2, y+dx/far*wide/2, z), (x+dy/far*wide/2, y-dx/far*wide/2, z)]
    p.add(places, [(2*i, 2*i+1, 2*i+3, 2*i+2) for i in range(n-1)], of, to)


def written(p, text, x, y, high, of, to, z=0.0, thick=0.1, lean=0.22):
    """From `x` on, its foot at `y`; it gives back where the words end."""
    for one in text:
        for line in PEN.get(one, ()):
            laid(p, [(x+high*(u+lean*v), y+high*v) for u, v in line], thick*high, of, to, z)
        x += high*WIDE.get(one, .62)
    return x


def scrawled(p, x, y, long, high, rng, of, to, z=0.0, wide=0.0011):
    """Words that nobody can read, close beside each other, as far as `long`."""
    end = x+long
    while x < end-0.012:
        word = min(rng.uniform(0.014, 0.036), end-x)
        n = max(4, int(word/0.0042))
        laid(p, [(x+word*i/n, y+high*(0.5+0.5*sin(i*2.6+x*90))*(1.9 if rng.random() < 0.16 else 1)) for i in range(n+1)], wide, of, to, z)
        x += word+0.0075


def plate(p, to, metal, deep):
    """The small microscope as `handlens` has it, upright: its lens is above, its pin toward those who watch."""
    up, mid = to @ turned(-90, "Y"), 0.022
    for y in (-0.0019, 0.0019):
        p.add(*block((0.074, 0.0031, 0.044), (0.055, y, mid), 0.001), metal, up)
    p.add(*lathe([(0.0125, 0), (0.0115, 0.0056), (0.0058, 0.0062)], 14), deep, up @ move(0.066, 0, mid) @ turned(90, "X"))
    p.add(*ball(0.0047, (0.066, -0.0052, mid), (1, 0.7, 1), 9, 5), "glass-lit", up)
    for x, z in ((0.024, 0.0065), (0.024, 0.0375), (0.086, 0.0065), (0.086, 0.0375)):
        p.add(*ball(0.0026, (x, -0.0038, z), (1, 0.6, 1), 6, 4), deep, up)
    p.add(*tube([(-0.09, -0.0098, mid), (0.046, -0.0098, mid)], 0.0034, 7), "plate-deep", up)
    p.add(*block((0.014, 0.011, 0.019), (0.022, -0.0076, mid), 0.001), deep, up)
    p.add(*block((0.012, 0.0085, 0.012), (0.046, -0.0108, mid), 0.001), metal, up)
    p.add(*tube([(0.05, -0.0115, mid), (0.058, -0.0135, mid), (0.0645, -0.0135, mid)], [0.0019, 0.0016, 0.0005], 6), "plate-deep", up)


def lenshand():
    """A forearm on its elbow, and in its fist the microscope by its long screw: as large as they are."""
    begin()
    at = move(0.022, 0.0098, 0.3)
    brass, silver, pipe, seen = Part("brass"), Part("silver"), Part("pipe"), Part("seen")
    plate(brass, at, "brass", "gold-deep")
    plate(silver, at, "plate", "plate-deep")
    # As thin as a horse's hair they were: here one sees it. It stands before the lens, stuck to the pin.
    pipe.add(*tube([(0, -0.0052, 0.336), (0, -0.0052, 0.392)], 0.0017, 6), "glass-lit")
    pipe.add(*tube([(0, -0.0056, 0.342), (0, -0.0056, 0.38)], 0.0021, 6), "column")
    seen.add(*ball(0.0046, (0, -0.0056, 0.3662), (1.25, 0.8, 0.9), 7, 4), "wax")
    for s in (-1, 1):
        seen.add(*tube([(0.003*s, -0.006, 0.367), (0.0088*s, -0.0064, 0.3726), (0.0125*s, -0.006, 0.3696)], [0.0009, 0.0007, 0.0004], 3), "quill-ink")
    # (One hand; its sleeve has the colour of whose it is.)
    hand, brown, green = Part("hand"), Part("sleeve-brown"), Part("sleeve-green")
    gripping(hand, 0.0052, move(0, 0, 0.244) @ turned(12), (0.15, 0.075, -0.21), 1, ((brown, "coat"), (green, "coat-green")))
    parts = [brass, silver, pipe, seen, hand, brown, green]
    for it in parts:
        # (More than three times as large as they are: no lens comes near enough to so small a thing.)
        it.places = [(place-Vector((0, 0, 0.0056)))*3.4 for place in it.places]
    measuring.done("lenshand", parts, angle=62)


def vinegardrip():
    """A dish of water on his striped cloth, the round flask beside it, and a hand that lets one drop fall out of a thin pipe."""
    begin()
    p, x, y = Part("cloth"), -0.03, 0.0
    box(p, (0, 0.03, 0.005), (0.6, 0.46, 0.01), "denim", 0.003)
    for i in range(6):
        box(p, (0, -0.16+i*0.07, 0.0105), (0.596, 0.006, 0.002), "warp")
    spindle(p, (x, y, 0.01), [(0.05, 0), (0.054, 0.004), (0.094, 0.024), (0.104, 0.035), (0.1, 0.037), (0.09, 0.027), (0.04, 0.012)], "milk", 22)
    p.add(*lathe([(0.0985, 0.0372), (0.1035, 0.0362)], 22, False, False), "azure", move(x, y, 0.0106))
    spindle(p, (x, y, 0.01), [(0.0905, 0.026), (0.091, 0.0275)], "pool", 22)
    # The flask he held up before, open now.
    to, q = move(-0.215, 0.1, 0.01), Part("flask")
    q.add(*lathe([(0.032, 0), (0.054, 0.013), (0.064, 0.042), (0.0584, 0.07)], 14, True, True), "vinegar", to)
    q.add(*lathe([(0.0584, 0.07), (0.038, 0.099), (0.0184, 0.122), (0.0168, 0.173), (0.0227, 0.176), (0.0227, 0.184), (0.012, 0.184)], 14, False, True), "glass", to)
    q.add(*ball(0.0067, (-0.029, -0.054, 0.045), (1.2, 0.6, 3.4), 6, 4), "ginger", to)
    hold, drop = Part("hold"), Part("drop")
    tip = move(x, y, 0.118) @ turned(-14, "Y")
    hold.add(*tube([(0, 0, 0), (0, 0, 0.012), (0, 0, 0.2)], [0.0028, 0.0046, 0.0046], 8), "glass-lit", tip)
    hold.add(*tube([(0, 0, 0.004), (0, 0, 0.06)], [0.0034, 0.0052], 8), "vinegar", tip)
    gripping(hold, 0.0052, tip @ move(0, 0, 0.11) @ turned(20), (0.3, 0.12, 0.09), 1.7)
    drop.add(*lathe([(0.001, 0.016), (0.0045, 0.008), (0.0078, 0), (0.0067, -0.0055), (0.003, -0.0085)][::-1], 8), "vinegar", move(x, y, 0.105))
    stains = [q]
    for k, of in enumerate(("ginger", "vinegar")):
        q, n, r = Part(f"stain-{k}"), 22, 0.055*(1-0.45*k)
        q.add([(x+r*(1+0.05*sin(3*a+k)+0.05*cos(7*a))*cos(a), y+r*(1+0.05*sin(3*a+k)+0.05*cos(7*a))*sin(a), 0.0385+0.0006*k) for a in (2*pi*i/n for i in range(n))], [tuple(range(n))], of)
        stains.append(q)
    measuring.done("vinegardrip", [p, hold, drop, *stains], angle=62)


def leaf(p, side, to, deep=0.19):
    """One half of an open book: a page that comes up out of the middle and lies down to its edge."""
    line = [(0, 0.03), (0.018, 0.042), (0.06, 0.047), (0.13, 0.043), (0.2, 0.036), (0.262, 0.03)]
    n = len(line)
    for of, down in (("page", 0), ("page-edge", 0.026)):
        if not down:
            p.add([(side*x, y, z) for x, z in line for y in (-deep, deep)], [(2*i, 2*i+2, 2*i+3, 2*i+1)[::side] for i in range(n-1)], of, to)
        else:
            for y, s in ((-deep, 1), (deep, -1)):
                p.add([(side*x, y, z-d) for x, z in line for d in (0, z-0.006)], [(2*i, 2*i+1, 2*i+3, 2*i+2)[::side*s] for i in range(n-1)], of, to)
            p.add([(side*0.262, y, z) for y in (-deep, deep) for z in (0.006, 0.03)], [(0, 2, 3, 1)[::side]], of, to)


def minutebook():
    """The Society's book, open. On the right, in the words that are in it, line after line: that there was no longer any doubt."""
    begin()
    p, rng, flat_ = Part("book"), Random(1115), move()
    box(p, (0, 0, 0.004), (0.55, 0.4, 0.008), "calf", 0.002)
    for s in (-1, 1):
        leaf(p, s, flat_)
    p.add(*tube([(0.004, 0.19, 0.03), (0.0, 0.0, 0.033), (-0.004, -0.19, 0.03), (-0.012, -0.25, 0.004)], 0.0036, 4), "wax")
    # What was put down before. (A page is not flat: the lines lie over the highest of it.)
    for row in range(12):
        scrawled(p, -0.235, 0.15-row*0.0265, 0.19 if row % 5 != 4 else 0.1, 0.006, rng, "quill-ink", flat_, 0.0484, 0.0012)
    written(p, "Nov. 15. 1677", 0.045, 0.148, 0.02, "wax", flat_, 0.0484, 0.1)
    lines = []
    for k, words in enumerate(("there was", "no longer", "any doubt of", "Mr. Leewenhoeck's", "discovery.")):
        q = Part(f"line-{k}")
        high = 0.031 if k in (1, 2) else 0.0235 if k != 3 else 0.0215
        written(q, words, 0.03, (0.104, 0.053, 0.0, -0.045, -0.088)[k], high, "quill-ink", flat_, 0.0484, 0.105)
        lines.append(q)
    # A quill whose nib is where the first line begins.
    quill = Part("quill")
    at = move(0.03, 0.104, 0.05)
    quill.add(*tube([(0, 0, 0), (0.012, 0.012, 0.03), (0.07, 0.07, 0.15)], [0.0006, 0.0026, 0.0018], 5), "candle", at)
    vane = [(0.026, 0.026, 0.058), (0.062, 0.03, 0.088), (0.098, 0.066, 0.15), (0.086, 0.092, 0.182), (0.052, 0.066, 0.13), (0.03, 0.044, 0.084)]
    quill.add(vane, [(0, 1, 2, 3, 4, 5), (5, 4, 3, 2, 1, 0)], "azure", at)
    writing(quill, (0.03, 0.104, 0.05), (0.07, 0.07, 0.15), (0.3, -0.36, 0.09), sleeve="quill-ink")
    measuring.done("minutebook", [p, *lines, quill], angle=50)


def threadlamp():
    """A candle, and a hand that holds the end of a thread of glass into its flame: a small round bead comes of it."""
    begin()
    p = Part("candle")
    x = -0.09
    spindle(p, (x, 0, 0), [(0.07, 0), (0.072, 0.006), (0.06, 0.012), (0.016, 0.018), (0.012, 0.045), (0.02, 0.055), (0.024, 0.07)], "brass", 16)
    p.add(*tube([(x-0.066, 0, 0.012), (x-0.1, 0, 0.022), (x-0.098, 0, 0.045), (x-0.068, 0, 0.04)], 0.0042, 6), "brass")
    spindle(p, (x, 0, 0.062), [(0.017, 0), (0.0172, 0.1), (0.0155, 0.108), (0.009, 0.104)], "candle", 12)
    for a, long in ((-70, 0.03), (-120, 0.045), (20, 0.024)):
        p.add(*ball(0.0045, (x+0.0165*cos(radians(a)), 0.0165*sin(radians(a)), 0.166-long/2), (0.8, 0.8, long/0.009), 6, 4), "candle")
    p.add(*tube([(x, 0, 0.165), (x+0.001, 0, 0.178)], 0.0012, 4), "quill-ink")
    # What lies ready: threads of glass, and beads that are done.
    for i in range(4):
        p.add(*tube([(-0.02+0.004*i, -0.13+0.012*i, 0.003), (0.17+0.003*i, -0.112+0.011*i, 0.003)], 0.0021, 4), "glass-lit")
    for i, (u, v) in enumerate(((-0.06, -0.12), (-0.083, -0.1), (-0.052, -0.095))):
        p.add(*ball(0.0062, (u, v, 0.0062), (1, 1, 1), 8, 5), "glass")
        p.add(*ball(0.002, (u-0.002, v-0.0045, 0.0095), (1, 1, 1), 5, 3), "glass-lit")
    flame = Part("flame")
    flame.add(*lathe([(0.004, 0), (0.0105, 0.012), (0.0118, 0.022), (0.0078, 0.042), (0.0012, 0.064)], 10), "glow-lit", move(x, 0, 0.172))
    hold, bead = Part("hold"), Part("bead")
    to = move(x+0.012, -0.004, 0.214) @ turned(82, "Y")
    hold.add(*tube([(0, 0, 0), (0, 0, 0.235)], [0.0022, 0.0026], 6), "glass-lit", to)
    gripping(hold, 0.0042, to @ move(0, 0, 0.165) @ turned(-70), (0.12, 0.05, 0.34), 1.5, ((hold, "coat-grey"),))
    bead.add(*ball(0.0095, (x+0.008, -0.004, 0.2142), (1, 1, 1), 10, 6), "candle")
    bead.add(*ball(0.0028, (x+0.0045, -0.012, 0.218), (1, 0.7, 1), 5, 3), "glass-lit")
    measuring.done("threadlamp", [p, flame, hold, bead], angle=62)


def beadscope():
    """Another microscope than the long red one: one tiny lens in a black disc on a pillar of brass, a thin pipe of glass right under it, and the
    lamp with its globe of water. An eye goes where it goes at `councilscope`."""
    begin()
    p = Part("scope")
    spindle(p, (0.0, 0.02, 0), [(0.105, 0), (0.105, 0.012), (0.09, 0.022), (0.03, 0.03)], "ebony", 18)
    spindle(p, (0.075, 0.03, 0.018), [(0.018, 0), (0.0125, 0.012), (0.0095, 0.03), (0.0095, 0.4), (0.014, 0.406), (0.014, 0.416), (0.006, 0.424)], "brass", 8)
    for z in (0.16, 0.3):
        spindle(p, (0.075, 0.03, z), [(0.0095, 0), (0.0165, 0.004), (0.0165, 0.016), (0.0095, 0.02)], "gold-deep", 10)
    # From below the pipe up to the eye.
    to = move(0, 0.088, 0.446) @ turned(-22, "X")
    p.add(*tube([(0.075, 0.03, 0.4), (0.05, 0.07, 0.43), (0.034, 0.088, 0.446)], [0.007, 0.007, 0.006], 7), "brass")
    p.add(*lathe([(0.04, -0.004), (0.041, 0), (0.038, 0.005), (0.012, 0.009), (0.006, 0.006)], 20), "ebony", to)
    p.add(*lathe([(0.0405, -0.005), (0.043, 0), (0.0405, 0.004)], 20, False, False), "brass", to)
    p.add(*lathe([(0.013, 0.0085), (0.0105, 0.0105), (0.006, 0.0085)], 14, False, False), "brass", to)
    p.add(*ball(0.0062, (0, 0, 0.0075), (1, 1, 0.8), 9, 5), "glass-lit", to)
    p.add(*tube([(0.075, 0.03, 0.31), (0.045, 0.045, 0.355), (0.03, 0.062, 0.398)], [0.006, 0.006, 0.005], 7), "brass")
    p.add(*block((0.072, 0.012, 0.006), (0, -0.006, -0.034), 0.001), "brass", to)
    for s in (-1, 1):
        p.add(*block((0.007, 0.016, 0.014), (0.028*s, -0.004, -0.028), 0.001), "gold-deep", to)
    p.add(*tube([(-0.062, -0.004, -0.022), (0.05, -0.004, -0.022)], 0.0032, 7), "glass-lit", to)
    p.add(*tube([(-0.03, -0.0046, -0.0218), (0.03, -0.0046, -0.0218)], 0.0036, 7), "column", to)
    p.add(*tube([(0.106, 0.03, 0.17), (0.075, 0.03, 0.17)], 0.0045, 6), "gold-deep")
    p.add(*lathe([(0.013, 0), (0.013, 0.008)], 10), "gold-deep", move(0.102, 0.03, 0.17) @ turned(90, "Y"))
    # The lamp, and the globe full of water that gathers its light.
    spindle(p, (-0.265, 0.02, 0), [(0.05, 0), (0.045, 0.012), (0.012, 0.02), (0.011, 0.19), (0.036, 0.205), (0.04, 0.23), (0.03, 0.245), (0.011, 0.252)], "brass", 8)
    p.add(*ball(0.015, (-0.265, 0.02, 0.284), (0.8, 0.8, 2.1), 7, 5), "glow-lit")
    spindle(p, (-0.15, 0.01, 0), [(0.042, 0), (0.036, 0.01), (0.009, 0.02), (0.009, 0.235), (0.02, 0.245)], "brass", 8)
    p.add(*ball(0.052, (-0.15, 0.01, 0.293), (1, 1, 1), 10, 6), "glass")
    p.add(*ball(0.012, (-0.168, -0.034, 0.314), (1, 0.5, 1.3), 7, 4), "glass-lit")
    # The cup with its corns.
    spindle(p, (0.24, 0.0, 0), [(0.026, 0), (0.028, 0.006), (0.047, 0.05), (0.05, 0.066), (0.046, 0.066), (0.043, 0.05), (0.01, 0.046)], "milk", 14)
    spindle(p, (0.24, 0.0, 0), [(0.0435, 0.05), (0.0445, 0.058)], "ginger", 14)
    for i in range(6):
        r = 0.034*((i+0.4)/6)**0.5
        p.add(*ball(0.0068, (0.24+r*cos(i*2.4), r*sin(i*2.4), 0.059), n=5, m=3), "quill-ink")
    measuring.done("beadscope", [p])


def shield(p, to, big):
    """The arms of the Society: a plain field, and in its corner the three lions of England, no more than three marks."""
    line = [(-0.5, 0.6), (0.5, 0.6), (0.5, 0.0), (0.34, -0.38), (0, -0.66), (-0.34, -0.38), (-0.5, 0)]
    p.add([(1.14*big*x, 1.12*big*y, 0.0) for x, y in line], [tuple(range(7))[::-1]], "plate-deep", to)
    p.add([(big*x, big*y, 0.0006) for x, y in line], [tuple(range(7))[::-1]], "page", to)
    p.add([(big*x, big*y, 0.0012) for x, y in ((-0.5, 0.6), (0.04, 0.6), (0.04, 0.02), (-0.5, 0.02))], [(3, 2, 1, 0)], "wax", to)
    for k in range(3):
        y = 0.49-0.17*k
        p.add([(big*x, big*v, 0.0018) for x, v in ((-0.42, y-0.045), (-0.05, y-0.045), (-0.02, y+0.05), (-0.13, y+0.02), (-0.38, y+0.045))], [(4, 3, 2, 1, 0)], "ocher", to)


def silverbox():
    """A flat box of silver with the arms of the Society on its lid; in it a sheet of vellum, and on that the red seal that hangs from it by a ribbon."""
    begin()
    p, wide, deep, high = Part("box"), 0.34, 0.24, 0.05
    box(p, (0, 0, 0.004), (wide, deep, 0.008), "plate-deep", 0.002)
    for s in (-1, 1):
        box(p, (0, s*(deep/2-0.004), high/2), (wide, 0.008, high), "plate", 0.002)
        box(p, (s*(wide/2-0.004), 0, high/2), (0.008, deep-0.016, high), "plate", 0.002)
        for t in (-1, 1):
            p.add(*ball(0.011, (s*(wide/2-0.012), t*(deep/2-0.012), 0.0077), (1, 1, 0.7), 7, 4), "plate-deep")
    box(p, (0, 0, 0.02), (wide-0.016, deep-0.016, 0.02), "azure")
    sheet, rng = Part("sheet"), Random(1680)
    to = move(0, -0.004, 0.036) @ turned(2)
    sheet.add(*block((0.27, 0.18, 0.004), (0, 0, 0), 0.001), "page", to)
    for s in (-1, 1):
        sheet.add(*tube([(0.137*s, -0.09, 0.005), (0.137*s, 0.09, 0.005)], 0.0062, 7), "page-edge", to)
    for row in range(8):
        scrawled(sheet, -0.115, 0.066-row*0.0165, 0.23 if row < 7 else 0.11, 0.0048, rng, "quill-ink", to, 0.0026, 0.001)
    seal = Part("seal")
    for dx in (-0.017, 0.006):
        seal.add([(0.074+dx, -0.03, 0.0432), (0.085+dx, -0.03, 0.0432), (0.085+dx, -0.089, 0.0436), (0.0795+dx, -0.083, 0.0436), (0.074+dx, -0.089, 0.0436)], [(0, 4, 3), (0, 3, 1), (1, 3, 2)], "azure")
    seal.add(*lathe([(0.026, 0), (0.0275, 0.005), (0.025, 0.01), (0.018, 0.0085), (0.0175, 0.011), (0.004, 0.0125)], 20), "wax", move(0.075, -0.046, 0.0425))
    # The lid turns about its back edge, on a line through its middle: 72 degrees from here it lies shut on the walls.
    lid = Part("lid")
    at = move(0, deep/2, high+0.004) @ turned(108, "X")
    lid.add(*block((wide, deep, 0.008), (0, deep/2, -0.004), 0.002), "plate", at @ turned(180, "Z") @ move(0, -deep, 0) @ move(0, 0, 0.004))
    face = at @ turned(180, "Z") @ move(0, -deep/2, 0.0085)
    shield(lid, face @ turned(180, "Z"), 0.115)
    rim = [(-wide/2+0.014, -deep/2+0.014), (wide/2-0.014, -deep/2+0.014), (wide/2-0.014, deep/2-0.014), (-wide/2+0.014, deep/2-0.014)]
    laid(lid, rim+rim[:1], 0.003, "plate-deep", face, 0.0003)
    measuring.done("silverbox", [p, sheet, seal, lid], angle=50)


def seaway():
    """A map with the sea between England and Holland, LONDON and DELFT written by their towns, and a small ship that goes over."""
    begin()
    p = Part("map")
    at = lambda lon, lat: ((lon-2.45)*0.073, (lat-51.9)*0.118)
    low, high, left, right = -0.178, 0.186, -0.3, 0.3
    box(p, (0, 0.004, 0.002), (right-left+0.04, high-low+0.03, 0.004), "page", 0.0008)
    for s in (-1, 1):
        p.add(*tube([(s*0.324, low-0.02, 0.009), (s*0.324, high+0.02, 0.009)], 0.0085, 8), "page-edge")
    def field(line, of, z):
        p.add([(x, y, z) for x, y in line], [tuple(range(len(line)))], of)
    def round_way(line):
        """Its corners against the clock, whichever way they were told: its face is up then."""
        turns = sum(a[0]*b[1]-b[0]*a[1] for a, b in zip(line, line[1:]+line[:1]))
        return line if turns > 0 else line[::-1]
    field([(left, low), (right, low), (right, high), (left, high)], "sea", 0.0044)
    england = [at(*q) for q in ((0.95, 50.9), (1.4, 51.12), (1.42, 51.36), (0.72, 51.46), (0.85, 51.6), (1.3, 51.88), (1.75, 52.5), (1.32, 52.93), (0.45, 52.95), (0.1, 52.88), (0.32, 53.2))]
    # (What is hollow is cut into strips from the edge of the map.)
    strips = [(left, low), at(0.2, 50.74)]+england+[(at(0.0, 0)[0], high), (left, high)]
    field(round_way(strips), "page", 0.0047)
    laid(p, strips[1:-1], 0.0034, "shore", move(), 0.005)
    holland = [at(*q) for q in ((1.62, 50.9), (2.5, 51.1), (3.35, 51.38), (4.02, 51.95), (4.35, 52.25), (4.72, 52.92), (5.4, 53.2), (6.2, 53.42))]
    field(round_way([(at(1.55, 0)[0], low)]+holland+[(right, at(0, 53.45)[1]), (right, low)]), "page", 0.0047)
    laid(p, [(at(1.55, 0)[0], low)]+holland+[(right, at(0, 53.45)[1])], 0.0034, "shore", move(), 0.005)
    london, delft = at(0.0, 51.5), at(4.55, 52.0)
    for (x, y), of in ((london, "wax"), (delft, "wax")):
        p.add(*lathe([(0.0105, 0), (0.0105, 0.004), (0.004, 0.008)], 12), of, move(x, y, 0.0047))
    written(p, "LONDON", -0.292, london[1]+0.022, 0.034, "quill-ink", move(), 0.0052, 0.13, 0.1)
    written(p, "DELFT", 0.178, delft[1]-0.05, 0.034, "quill-ink", move(), 0.0052, 0.13, 0.1)
    way = [at(4.0, 51.98), at(3.2, 52.05), at(2.3, 51.9), at(1.5, 51.55), at(0.85, 51.51)]
    for i in range(13):
        u = i/12*(len(way)-1)
        k = min(len(way)-2, int(u))
        x, y = (way[k][j]+(way[k+1][j]-way[k][j])*(u-k) for j in (0, 1))
        p.add(*block((0.011, 0.0028, 0.0004), (x, y, 0.0048)), "wax", move())
    for x, y in ((-0.045, 0.12), (0.02, 0.15), (0.06, 0.06), (-0.02, -0.06), (0.045, 0.115)):
        laid(p, [(x+0.006*i, y+0.0035*sin(i*pi/2)) for i in range(7)], 0.0018, "sea-deep", move(), 0.0049)
    # The ship, its bow to the left: it lies at Holland's shore.
    ship = Part("ship")
    here = move(way[0][0], way[0][1], 0.005)
    ship.add(*kit.rings([[(-0.03*g, 0, z+0.004), (-0.012*g, -0.0085*g, z), (0.022*g, -0.0085*g, z+0.001), (0.026*g, 0, z+0.003), (0.022*g, 0.0085*g, z+0.001), (-0.012*g, 0.0085*g, z)] for g, z in ((0.72, 0), (1, 0.012))]), "hull", here)
    for x, tall, wide in ((-0.012, 0.045, 0.013), (0.008, 0.052, 0.016)):
        ship.add(*tube([(x, 0, 0.01), (x, 0, 0.012+tall)], 0.0011, 4), "hull", here)
        for low_, up in ((0.018, 0.5), (0.018+tall*0.46, 0.92)):
            z1 = 0.012+tall*up
            ship.add([(x-0.007, -wide*0.2, low_), (x-0.007, wide*0.2, low_), (x+0.0, -wide, low_), (x+0.0, wide, low_), (x, wide*0.8, z1), (x, -wide*0.8, z1), (x-0.008, 0, (low_+z1)/2)],
                     [(2, 6, 5), (6, 4, 5), (6, 3, 4), (2, 3, 6), (5, 6, 2), (5, 4, 6), (4, 3, 6), (6, 3, 2)], "sail", here)
    # (A sealed letter lies on her, for whoever asks what she carries.)
    ship.add(*block((0.026, 0.018, 0.002), (0.0, -0.004, 0.077), 0.0004), "sail", here @ turned(0))
    # (Folded as letters are: a red seal on white is taken for a flag.)
    for s in (-1, 1):
        ship.add(*tube([(0.0125*s, 0.0045, 0.0783), (0, -0.0055, 0.0783)], 0.0007, 3), "quill-ink", here)
    measuring.done("seaway", [p, ship], angle=45)


def peadrop():
    """As much water as a grain of millet, and as much as a pea: ninety-one times that; and what swims in it."""
    onedrop_views.begin()
    kit.STUFFS.update({key: (rgb, 0.0) for key, rgb in {"pea": (0.50, 0.60, 0.32), "pea-lit": (0.70, 0.78, 0.48), "seed": (0.88, 0.75, 0.47), "seed-deep": (0.70, 0.55, 0.30)}.items()})
    p = Part("board")
    flat(p, [(-4, 0), (4, 0), (4, 3.6), (-4, 3.6)], 0, "slate")
    def water(part, x, z, r):
        shaded(part, round_of(36 if r > 0.3 else 14, r), [(1, "rain-3"), (0.94, "rain-2"), (0.6, "well-1")], -0.02, x, z)
    def seed(part, x, z, r, of, lit):
        shaded(part, round_of(22 if r > 0.3 else 12, r), [(1, of), (0.75, of), (0.28, lit, -0.28*r, 0.3*r)], -0.02, x, z)
    r = 0.115
    seed(p, -1.86, 2.2, r, "seed-deep", "seed")
    water(p, -1.5, 2.2, r)
    figures(p, "30000", -2.22, 1.62, 0.26, -0.034, "bead")
    large = Part("large")
    seed(large, 0.3, 2.14, 4.5*r, "pea", "pea-lit")
    water(large, 1.6, 2.14, 4.5*r)
    swarm, far = Part("swarm-0"), Random(91)
    for i in range(40):
        a, q = i*2.399+far.uniform(-0.2, 0.2), 4.5*r*0.9*((i+far.uniform(0.1, 0.9))/40)**0.5
        u, v = 1.6+q*cos(a), 2.14+q*sin(a)
        flat(swarm, [(u-0.0115, v), (u, v-0.0085), (u+0.0115, v), (u, v+0.0085)], -0.04, "edge-grey")
    times, whole = Part("times"), Part("whole")
    for a, b in (((-1.24, 2.1), (-1.04, 2.3)), ((-1.24, 2.3), (-1.04, 2.1))):
        bar(times, a, b, 0.05, -0.034, "bead")
    figures(times, "91", -0.94, 2.04, 0.32, -0.034, "bead")
    figures(whole, "2730000", -1.42, 0.82, 0.54, -0.036, "ocher")
    measuring.done("peadrop", [], [p, large, swarm, times, whole], more=[("swarm", [STAY]*8)])
