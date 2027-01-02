"""One Drop: what its people see through the glass. A round of bright water with the dark all about it, and in it what swims,
each drawn once and lying in the middle: src/props/modelled/one-drop-views.ts puts each where it is, and has it swim."""
from math import cos, pi, sin
from random import Random

import kit
import measuring
from kit import Part
from measuring import bar, disc, figures, flat, holed, stroke
from onedrop import start

MADE = ("lakeview", "rainview", "pepperview", "witnessglass", "mouthview", "eelview", "pipecount", "waitdays")
# The middle of the round and how far it goes; and the dark about it.
MID, FAR = 1.5, 1.1
WIDE, HIGH = 6.8, 3.2
STAY = kit.Matrix.Identity(4)


def begin():
    start()
    kit.STUFFS.update({key: (rgb, 0.0) for key, rgb in {
        "black": (0.035, 0.034, 0.04),
        # The water, from the middle out: of the lake, of the rain, of pepper by day and by a candle, of the witnesses, of a mouth.
        "lake-1": (0.83, 0.87, 0.74), "lake-2": (0.72, 0.80, 0.62), "lake-3": (0.53, 0.64, 0.47), "lake-4": (0.25, 0.33, 0.25),
        "rain-1": (0.85, 0.89, 0.89), "rain-2": (0.73, 0.81, 0.83), "rain-3": (0.52, 0.63, 0.68), "rain-4": (0.24, 0.31, 0.36),
        "corn-1": (0.92, 0.86, 0.70), "corn-2": (0.85, 0.74, 0.53), "corn-3": (0.67, 0.52, 0.34), "corn-4": (0.33, 0.24, 0.16),
        "wick-1": (0.95, 0.80, 0.51), "wick-2": (0.84, 0.62, 0.34), "wick-3": (0.57, 0.37, 0.20), "wick-4": (0.24, 0.15, 0.10),
        "well-1": (0.86, 0.88, 0.82), "well-2": (0.72, 0.78, 0.75), "well-3": (0.50, 0.59, 0.60), "well-4": (0.22, 0.28, 0.31),
        "lip-1": (0.92, 0.84, 0.79), "lip-2": (0.82, 0.69, 0.65), "lip-3": (0.62, 0.46, 0.45), "lip-4": (0.29, 0.19, 0.20),
        "sharp-1": (0.97, 0.91, 0.70), "sharp-2": (0.90, 0.79, 0.50), "sharp-3": (0.69, 0.55, 0.29), "sharp-4": (0.30, 0.22, 0.12),
        # What swims: its edge, and in to where the light comes through.
        "edge-green": (0.24, 0.35, 0.22), "leaf": (0.40, 0.56, 0.28), "leaf-lit": (0.63, 0.75, 0.40),
        "edge-grey": (0.32, 0.37, 0.38), "ash": (0.60, 0.65, 0.64), "ash-lit": (0.84, 0.87, 0.85),
        "edge-brown": (0.36, 0.24, 0.15), "tan": (0.78, 0.62, 0.42), "tan-lit": (0.97, 0.91, 0.76),
        "edge-rose": (0.42, 0.25, 0.26), "rose": (0.76, 0.57, 0.55), "rose-lit": (0.97, 0.90, 0.86),
        "bead": (0.99, 0.97, 0.91), "crumb": (0.29, 0.19, 0.13), "crumb-lit": (0.55, 0.40, 0.26),
        "sour-1": (0.77, 0.60, 0.42), "sour-2": (0.80, 0.66, 0.48), "sour-3": (0.83, 0.75, 0.62),
        "slate": (0.13, 0.17, 0.20), "slate-lit": (0.21, 0.27, 0.31),
        "tube": (0.45, 0.16, 0.16), "brass": (0.68, 0.53, 0.28), "bowl": (0.88, 0.88, 0.84), "blue": (0.29, 0.40, 0.57),
    }.items()})


def round_of(n, r=1.0, tall=1.0):
    return [(r*cos(2*pi*i/n), r*tall*sin(2*pi*i/n)) for i in range(n)]


def shaded(part, line, steps, y, x=0.0, z=MID):
    """A shape whose colour goes over from its edge to its middle: `steps` of (how large, colour[, moved by x, by z])."""
    n, places = len(line), []
    for big, _, *by in steps:
        dx, dz = by or (0, 0)
        places += [(x+dx+big*px, y, z+dz+big*pz) for px, pz in line]
    for k, (_, of, *_) in enumerate(steps):
        # (A corner has the colour of the last face that is told: each ring that of its own step.)
        face = [(k*n+i, k*n+(i+1) % n, (k+1)*n+(i+1) % n, (k+1)*n+i) for i in range(n)] if k+1 < len(steps) else [tuple(k*n+i for i in range(n))]
        part.add(places if not k else [], face if not k else [tuple(j-len(places) for j in it) for it in face], of)


def water(name, of):
    """Bright in its middle; its edge lies under the dark."""
    p = Part(name)
    shaded(p, round_of(30, FAR*1.01), [(1.25, "black"), (0.99, "black"), (0.93, of+"-4"), (0.8, of+"-3"), (0.56, of+"-2"), (0.22, of+"-1")], -0.02)
    return p


def around():
    """The dark round about, before all that swims: whatever goes out of the round is not seen any more.
    (It is nearer to whoever looks, from three metres and more, so that its hole seems larger than it is.)"""
    p = Part("dark")
    holed(p, 0, MID, FAR*0.89, -0.32, "black", WIDE, HIGH, 30)
    return p


def hair(part, line, wide, y, of):
    """A line that ends in a point."""
    n = len(line)
    for i in range(n-1):
        stroke(part, line[i:i+2], wide*(1-i/(n-0.4)), y, of)


def lakeview():
    begin()
    long = 0.17
    egg = [(long*x, 0.6*long*z*(1-0.13*x)) for x, z in round_of(18)]
    rower = Part("rower-0")
    shaded(rower, egg, [(1, "edge-green"), (0.9, "ash-lit"), (0.5, "bead", 0.01, 0.01)], -0.05)
    # (Green right through its middle, and white before and behind.)
    shaded(rower, [(0.074*x*(1+0.2*sin(5*z)), 0.09*z) for x, z in round_of(14)], [(1, "leaf"), (0.55, "leaf-lit", 0.004, 0.012)], -0.052, -0.012)
    for x, z in ((0.095, 0.03), (0.11, -0.022), (-0.115, 0.0)):
        disc(rower, x, MID+z, 0.0085, -0.053, "leaf", 6)
    legs, fins = [], []
    for side, s in (("up", 1), ("down", -1)):
        leg, fin = Part(f"leg-{side}-0"), Part(f"fin-{side}-0")
        hair(leg, [(0.1, MID+0.076*s), (0.15, MID+0.128*s), (0.215, MID+0.142*s)], 0.018, -0.049, "edge-green")
        flat(fin, [(-0.142, MID+0.026*s), (-0.13, MID+0.05*s), (-0.19, MID+0.09*s), (-0.235, MID+0.096*s), (-0.212, MID+0.06*s)][::s], -0.049, "ash-lit")
        legs.append(leg)
        fins.append(fin)
    clear = Part("clear-0")
    shaded(clear, round_of(15, 0.088, 0.94), [(1, "edge-grey"), (0.86, "ash-lit"), (0.42, "bead", -0.018, 0.02)], -0.05)
    for x, z in ((0.034, -0.02), (-0.03, -0.034), (0.02, 0.036)):
        disc(clear, x, MID+z, 0.0095, -0.052, "leaf", 6)
    slow = Part("slow-0")
    shaded(slow, [(0.25*x, 0.078*z*(1+0.16*x)) for x, z in round_of(16)], [(1, "edge-grey"), (0.86, "ash"), (0.45, "ash-lit", 0.02, 0.01)], -0.05)
    for i in range(5):
        disc(slow, -0.13+0.062*i, MID-0.012+0.016*(i % 2), 0.013, -0.052, "edge-grey", 6)
    tiny = Part("tiny-0")
    shaded(tiny, round_of(11, 0.03, 0.72), [(1, "edge-green"), (0.72, "ash-lit"), (0.3, "bead")], -0.05)
    globe = Part("globe-0")
    shaded(globe, round_of(9, 0.027), [(1, "edge-green"), (0.78, "leaf"), (0.4, "leaf-lit", -0.004, 0.005)], -0.03)
    # A hair of water-weed, which bends as a snake does: green globules in it, wound as the pipe of a still is.
    coil = Part("coil-0")
    half, r = 0.66, 0.066
    bent = lambda x: 0.075*sin(4.4*x)
    over = [-half+2*half*i/14 for i in range(15)]
    ends = [(half+r*cos(a), bent(half)+r*sin(a)) for a in (-0.9, 0, 0.9)]
    ends2 = [(-half-r*cos(a), bent(-half)+r*sin(a)) for a in (0.9, 0, -0.9)]
    rim = [(x, bent(x)-r) for x in over]+ends+[(x, bent(x)+r) for x in over[::-1]]+ends2
    flat(coil, [(x, MID+z) for x, z in rim], -0.026, "lake-2")
    stroke(coil, [(x, MID+z) for x, z in rim+rim[:1]], 0.009, -0.0262, "leaf")
    # (What goes up before is dark, and what goes down behind is pale.)
    turns = 5
    for k in range(2*turns):
        way = 1 if k % 2 == 0 else -1
        line = []
        for j in range(5):
            u = (k+j/4)/(2*turns)
            x = -half+2*half*u
            line.append((x, MID+bent(x)-0.05*way*cos(pi*j/4)))
        stroke(coil, line, 0.03 if way > 0 else 0.022, -0.028 if way > 0 else -0.027, "leaf" if way > 0 else "leaf-lit")
        for j in (1, 2, 3) if way > 0 else ():
            disc(coil, *line[j], 0.022, -0.0285, "leaf-lit" if j == 2 else "leaf", 7)
    measuring.done("lakeview", [], [water("lake", "lake"), around(), rower, *legs, *fins, clear, slow, tiny, globe, coil], more=[
        ("rower", [STAY]*3), *[(f"{it}-{side}", [STAY]*3) for it in ("leg", "fin") for side in ("up", "down")], ("clear", [STAY]*4), ("tiny", [STAY]*16),
        ("globe", [STAY]*8), ("coil", [STAY]*4)])


def rainview():
    begin()
    few = Part("few-0")
    shaded(few, round_of(15, 0.062, 0.8), [(1, "edge-grey"), (0.84, "ash-lit"), (0.42, "bead", -0.012, 0.014)], -0.05)
    for x, z in ((0.026, -0.01), (-0.004, 0.02), (-0.03, -0.012)):
        disc(few, x, MID+z, 0.0065, -0.052, "ash", 5)
    # In clean rain nothing but crumbs of earth; and, on the dark beside it, which day it is, over as many small suns.
    motes, rng = [], Random(26)
    for k, d in enumerate((0.03, 0.021, 0.015)):
        mote = Part(f"mote-{k}-0")
        flat(mote, [(q*cos(a), MID+0.85*q*sin(a)) for q, a in ((d*rng.uniform(0.6, 1.2), 2*pi*i/8) for i in range(8))], -0.045, "edge-grey")
        motes.append(mote)
    days = []
    for k in range(4):
        day = Part(f"day-{k+1}")
        figures(day, str(k+1), 1.2, MID-0.3, 0.58, -0.33, "bead")
        for i in range(k+1):
            disc(day, 1.25+0.12*i, MID+0.49, 0.04, -0.33, "wick-1", 14)
        days.append(day)
    measuring.done("rainview", [], [water("rain", "rain"), around(), few, *motes, *days], more=[
        *[(f"mote-{k}", [STAY]*4) for k in range(3)], ("few", [STAY]*3)])


def pepperview():
    begin()
    # Its head, or what always goes first, is as if cut off aslant, with short thin legs before it; its other end is slightly cleft.
    slant = Part("slant")
    line = [(0.3, -0.084), (0.318, -0.072), (0.158, 0.082), (0.134, 0.09), (0.04, 0.094), (-0.12, 0.09), (-0.225, 0.07), (-0.28, 0.034),
            (-0.295, 0.0), (-0.28, -0.034), (-0.225, -0.07), (-0.12, -0.09), (0.08, -0.091)]
    shaded(slant, line, [(1, "edge-brown"), (0.9, "tan"), (0.5, "tan-lit", 0.01, 0.016)], -0.05)
    for i in range(9):
        disc(slant, -0.12+0.037*i, MID+0.03*sin(i*2.3), 0.011+0.004*(i % 3), -0.052, "tan", 7)
    feet = Part("feet")
    for i in range(6):
        x, z = 0.312-0.027*i, -0.064+0.026*i
        hair(feet, [(x-0.004, MID+z), (x+0.032, MID+z-0.004), (x+0.05, MID+z-0.022)], 0.009, -0.049, "edge-brown")
    little = Part("little-0")
    shaded(little, [(0.05*x, 0.032*z) for x, z in round_of(13)], [(1, "edge-brown"), (0.78, "tan"), (0.4, "tan-lit", 0.004, 0.006)], -0.05)
    crumbs, rng = [], Random(77)
    for k, d in enumerate((0.085, 0.055, 0.04, 0.03)):
        # A ragged crumb of ground pepper, brown, with a paler torn side: nothing about it is an animal's.
        p = Part(f"crumb-{k}-0")
        rough = [(q*cos(a), 0.8*q*sin(a)) for q, a in ((d*rng.uniform(0.72, 1.12), 2*pi*(i+rng.uniform(-0.3, 0.3))/12) for i in range(12))]
        flat(p, [(x, MID+z) for x, z in rough], -0.05, "crumb")
        flat(p, [(0.5*x-0.14*d, MID+0.42*z+0.2*d) for x, z in rough], -0.052, "crumb-lit")
        crumbs.append(p)
    # Like a small clear bubble, of the form of an egg, its broad end ahead.
    egg = Part("egg-0")
    form = [(0.2*x, 0.136*z*(1+0.27*x)) for x, z in round_of(24)]
    shaded(egg, form, [(1, "edge-brown"), (0.92, "tan"), (0.72, "wick-1"), (0.4, "bead", -0.02, 0.012)], -0.05)
    shaded(egg, round_of(9, 0.026, 0.6), [(1, "bead"), (0.5, "bead")], -0.052, 0.07, MID+0.062)
    for x, z in ((0.06, -0.03), (0.02, 0.03), (-0.07, -0.02), (0.1, 0.01)):
        disc(egg, x, MID+z, 0.0095, -0.053, "tan", 6)
    measuring.done("pepperview", [], [water("day", "corn"), water("candle", "wick"), around(), slant, feet, little, *crumbs, egg], more=[
        ("little", [STAY]*44), *[(f"crumb-{k}", [STAY]*6) for k in range(4)], ("egg", [STAY]*12)])


def swimmers():
    """What the witnesses saw, of three kinds: all so small that no more of them can be told."""
    grain, rod, dot = Part("grain-0"), Part("rod-0"), Part("dot-0")
    shaded(grain, [(0.052*x, 0.033*z*(1+0.15*x)) for x, z in round_of(14)], [(1, "edge-grey"), (0.8, "ash"), (0.42, "bead", 0.004, 0.006)], -0.07)
    for x, z in ((-0.024, -0.004), (-0.008, 0.01), (0.004, -0.012), (0.022, 0.004)):
        disc(grain, x, MID+z, 0.0042, -0.0715, "ash", 5)
    shaded(rod, [(0.062*x, 0.0165*z) for x, z in ((1, -0.2), (1, 0.2), (0.86, 0.8), (0.6, 1), (-0.6, 1), (-0.86, 0.8), (-1, 0.2), (-1, -0.2), (-0.86, -0.8), (-0.6, -1), (0.6, -1), (0.86, -0.8))],
           [(1, "edge-grey"), (0.62, "ash-lit")], -0.07)
    shaded(dot, round_of(10, 0.022), [(1, "edge-grey"), (0.7, "ash-lit"), (0.35, "bead")], -0.07)
    return grain, rod, dot


def witnessglass():
    begin()
    p = Part("tube")
    disc(p, 0, MID, 0.93, -0.03, "tidal", 32)
    for z in (0.964, 1.096):
        bar(p, (-0.84, z+0.5), (0.84, z+0.5), 0.016, -0.036, "milk")
    bar(p, (-0.8, 1.53), (0.8, 1.53), 0.11, -0.039, "reed")
    bar(p, (-0.8, 1.564), (0.8, 1.564), 0.012, -0.042, "mist")
    for i in range(51):
        x = -0.8+i*0.032
        bar(p, (x, 1.434), (x, 1.29 if i % 10 == 0 else 1.332 if i % 5 == 0 else 1.376), 0.009 if i % 5 == 0 else 0.005, -0.041, "paper")
    select = Part("section")
    bar(select, (-0.784, 1.45), (-0.784, 1.61), 0.032, -0.046, "ocher")
    # Vinegar: it comes in from above, and grows till there is nothing else.
    sour = Part("sour")
    shaded(sour, [(cos(a)*(1+0.05*sin(3*a)+0.02*cos(5*a)), sin(a)*(1+0.05*sin(3*a)+0.02*cos(5*a))) for a in (i*pi/18 for i in range(36))],
           [(1, "well-1"), (0.8, "sour-2"), (0.35, "sour-1")], -0.03)
    # And behind them, too small to have a shape and far too many to be told, a haze of them, three times over.
    haze, rng = Part("haze-0"), Random(80000)
    for i in range(24):
        far, a = FAR*0.9*((i+rng.random())/24)**0.5, i*2.399+rng.uniform(-0.3, 0.3)
        x, z, r = far*cos(a), MID+far*sin(a), rng.uniform(0.011, 0.016)
        flat(haze, [(x-r, z-0.5*r), (x+r, z-0.3*r), (x, z+0.8*r)], -0.034, "ash-lit")
    measuring.done("witnessglass", [], [water("well", "well"), around(), p, select, sour, *swimmers(), haze], more=[
        ("grain", [STAY]*37), ("rod", [STAY]*25), ("dot", [STAY]*32), ("haze", [STAY]*3)])


def mouthview():
    begin()
    dart = Part("dart")
    half = [(0.27, 0.0), (0.235, 0.022), (0.15, 0.037), (0, 0.042), (-0.15, 0.036), (-0.235, 0.02)]
    shaded(dart, [(x, -z) for x, z in half[::-1]]+half[1:]+[(-0.27, 0.0)], [(1, "edge-rose"), (0.8, "rose"), (0.45, "rose-lit", 0.01, 0.004)], -0.09)
    wake = Part("wake")
    for z, a, b in ((0.05, -0.36, -0.7), (-0.045, -0.34, -0.62), (0.0, -0.33, -0.8)):
        hair(wake, [(a, MID+z), ((a+b)/2, MID+z), (b, MID+z)], 0.011, -0.04, "rose-lit")
    top = Part("top-0")
    shaded(top, [(0.115*x, 0.05*z*(1+0.24*x)) for x, z in round_of(18)], [(1, "edge-rose"), (0.82, "rose"), (0.42, "rose-lit", 0.012, 0.008)], -0.07)
    for x in (-0.055, 0.0, 0.05):
        bar(top, (x, MID-0.03), (x+0.012, MID+0.028), 0.007, -0.072, "rose")
    gnat = Part("gnat-0")
    shaded(gnat, round_of(8, 0.0165, 0.8), [(1, "edge-rose"), (0.6, "rose-lit")], -0.05)
    # And a crowd of them, to be there three times over, each a part of a turn from the last.
    crowd, rng = Part("crowd-0"), Random(1683)
    for i in range(34):
        far, a, long = FAR*0.92*((i+0.5)/34)**0.5, i*2.399, rng.uniform(0.045, 0.085)
        x, z, c, s = far*cos(a), MID+far*sin(a), cos(a*3.1), sin(a*3.1)
        for big, of, y in ((1, "edge-rose", -0.06), (0.8, "rose-lit", -0.0605)):
            line = [(long*u, 0.02*v) for u, v in ((-1, -0.4), (-0.75, -1), (0.75, -1), (1, -0.4), (1, 0.4), (0.75, 1), (-0.75, 1), (-1, 0.4))]
            flat(crowd, [(x+big*(u*c-v*s), z+big*(u*s+v*c)) for u, v in line], y, of)
    measuring.done("mouthview", [], [water("spit", "lip"), around(), dart, wake, top, gnat, crowd], more=[("top", [STAY]*5), ("gnat", [STAY]*46), ("crowd", [STAY]*3)])


def eelview():
    """The little eels in vinegar: one joint of them, to be there seventy times over, fourteen in a row for each."""
    begin()
    joint = Part("eel-0")
    for wide, of, y in ((0.042, "edge-grey", -0.05), (0.029, "ash", -0.0506), (0.014, "ash-lit", -0.0512)):
        flat(joint, [(s*0.045+wide*cos(a), MID+wide*sin(a)) for s, first in ((1, -pi/2), (-1, pi/2)) for a in (first+pi*k/5 for k in range(6))], y, of)
    measuring.done("eelview", [], [water("sharp", "sharp"), around(), joint], more=[("eel", [STAY]*70)])


def pipecount():
    """A thin pipe of glass, parted into thirty; what is in the first of them, larger; and then all thirty."""
    begin()
    p = Part("pipe")
    flat(p, [(-4, 0), (4, 0), (4, 3.6), (-4, 3.6)], 0, "slate")
    low, high, end = 0.86, 1.2, 2.1
    # The glass, and the water in it.
    flat(p, [(-end-0.12, low-0.06), (end+0.12, low-0.06), (end+0.12, high+0.06), (-end-0.12, high+0.06)], -0.01, "rain-3")
    flat(p, [(-end-0.12, low-0.03), (end+0.12, low-0.03), (end+0.12, high+0.03), (-end-0.12, high+0.03)], -0.013, "slate")
    flat(p, [(-end, low), (end, low), (end, high), (-end, high)], -0.016, "rain-2")
    bar(p, (-end, high-0.04), (end, high-0.04), 0.022, -0.018, "rain-3")
    rng = Random(30)
    step = 2*end/30
    for i in range(45):
        disc(p, -end+step*(i//1.5+rng.uniform(0.16, 0.84)), low+0.04+(i % 2+rng.uniform(0.2, 0.8))*0.125, 0.012, -0.03, "edge-grey", 4, 0.7)
    for i in range(31):
        bar(p, (-end+i*step, low-0.03), (-end+i*step, high+0.03), 0.01, -0.034, "slate")
    cell = Part("cell-0")
    flat(cell, [(-end, low), (-end+step, low), (-end+step, high), (-end, high)], -0.022, "ocher")
    # The first of them through the glass.
    x, z, r = -1.32, 2.22, 0.74
    glass = Part("round")
    for a, b in (((-end, high+0.03), (x-0.71*r, z-0.71*r)), ((-end+step, high+0.03), (x+0.5*r, z-0.87*r))):
        bar(glass, a, b, 0.012, -0.034, "ocher")
    shaded(glass, round_of(32, r), [(1, "ocher"), (0.97, "ocher"), (0.965, "well-3"), (0.7, "well-2"), (0.3, "well-1")], -0.04, x, z)
    parts = swimmers()[:2]
    for it in parts:
        it.places = [type(q)((q.x+x, q.y, q.z-MID+z)) for q in it.places]
    # Far more of them than can be told one from the other: the same three dozen, turned four ways.
    swarm, far = Part("swarm-0"), Random(1000)
    for i in range(36):
        a, q = i*2.399+far.uniform(-0.2, 0.2), 0.9*r*((i+far.uniform(0.1, 0.9))/36)**0.5
        u, v = x+q*cos(a), z+q*sin(a)
        flat(swarm, [(u-0.0125, v), (u, v-0.0095), (u+0.0125, v), (u, v+0.0095)], -0.06, "edge-grey")
    # What was seen in one; as many times as there are parts; and what that comes to. And that again as many times as a drop is larger.
    thousand, signs, thirty, whole, ninety, million = (Part(it) for it in ("thousand", "signs", "thirty", "whole", "ninety", "million"))
    figures(thousand, "1000", -0.38, 2.3, 0.42, -0.034, "ocher")
    for a, b in (((1.17, 2.38), (1.41, 2.64)), ((1.17, 2.64), (1.41, 2.38))):
        bar(signs, a, b, 0.055, -0.034, "bead")
    figures(thirty, "30", 1.6, 2.3, 0.42, -0.034, "bead")
    figures(ninety, "91", 1.6, 2.3, 0.42, -0.034, "bead")
    for zz in (1.72, 1.86):
        bar(signs, (-0.36, zz), (-0.1, zz), 0.05, -0.034, "bead")
    figures(whole, "30000", 0.12, 1.5, 0.56, -0.034, "ocher")
    figures(million, "2730000", 0.12, 1.6, 0.37, -0.034, "ocher")
    measuring.done("pipecount", [], [p, cell, glass, swarm, thousand, signs, thirty, whole, ninety, million, *parts], more=[("swarm", [STAY]*4),
        ("cell", [kit.Matrix.Translation((i*step, 0, 0)) for i in range(30)]), ("grain", [STAY]*8), ("rod", [STAY]*6)])


def waitdays():
    """How many days each water has stood, a small sun for each, and what is in it by then: Hooke's, Leeuwenhoek's, and the rain."""
    begin()
    board = Part("board")
    # (Beyond the picture on all sides.)
    flat(board, [(-5.4, 0), (5.4, 0), (5.4, 3.9), (-5.4, 3.9)], 0, "slate")
    # (Room is left under the last row: a caption of two lines takes the lowest seventh of the picture.)
    rows = {"hooke": 2.7, "antoni": 1.86, "rain": 1.02}
    parts = {name: Part(name) for name in rows}
    for name, z in rows.items():
        p = parts[name]
        flat(p, [(-2.55, z-0.39), (2.5, z-0.39), (2.5, z+0.39), (-2.55, z+0.39)], -0.004, "slate-lit")
        of = {"hooke": "wick", "antoni": "corn", "rain": "rain"}[name]
        shaded(p, round_of(26, 0.35), [(1, "bowl"), (0.94, "bowl"), (0.93, of+"-3"), (0.6, of+"-2"), (0.25, of+"-1")], -0.012, 1.95, z)
    # The long tube on its foot; the small plate with its lens and its screw; the dish in the rain.
    p, z = parts["hooke"], rows["hooke"]
    flat(p, [(-2.36, z-0.34), (-1.94, z-0.34), (-1.94, z-0.27), (-2.36, z-0.27)], -0.012, "tube")
    bar(p, (-2.0, z-0.3), (-2.0, z+0.2), 0.03, -0.0125, "brass")
    bar(p, (-2.26, z-0.18), (-2.08, z+0.32), 0.15, -0.014, "tube")
    for u in (0.02, 0.5, 0.94):
        bar(p, (-2.26+0.18*u, z-0.18+0.5*u), (-2.26+0.18*(u+0.09), z-0.18+0.5*(u+0.09)), 0.165, -0.015, "brass")
    p, z = parts["antoni"], rows["antoni"]
    flat(p, [(-2.28, z-0.2), (-2.02, z-0.2), (-2.02, z+0.34), (-2.28, z+0.34)], -0.012, "brass")
    disc(p, -2.15, z+0.18, 0.05, -0.014, "blue", 12)
    bar(p, (-2.15, z-0.36), (-2.15, z+0.12), 0.035, -0.0145, "corn-3")
    bar(p, (-2.23, z-0.35), (-2.07, z-0.35), 0.05, -0.015, "corn-3")
    p, z = parts["rain"], rows["rain"]
    flat(p, [(-2.3, z-0.24), (-2.0, z-0.24), (-1.87, z-0.02), (-2.43, z-0.02)], -0.012, "bowl")
    flat(p, [(-2.4, z-0.055), (-1.9, z-0.055), (-1.87, z-0.02), (-2.43, z-0.02)], -0.0125, "rain-3")
    for x, y in ((-2.32, 0.18), (-2.16, 0.26), (-2.0, 0.18), (-2.24, 0.05), (-2.07, 0.06)):
        bar(p, (x, z+y), (x-0.02, z+y+0.09), 0.018, -0.0125, "rain-2")
    # In the round: crumbs alone; many; and very few.
    rng = Random(21)
    spread = lambda i, n, far: (far*((i+0.5)/n)**0.5*cos(i*2.399), far*((i+0.5)/n)**0.5*sin(i*2.399))
    for i in range(6):
        x, z = spread(i, 6, 0.28)
        flat(parts["hooke"], [(1.95+x+0.034*rng.uniform(0.6, 1.1)*cos(a), rows["hooke"]+z+0.03*rng.uniform(0.6, 1.1)*sin(a)) for a in (2*pi*k/7 for k in range(7))], -0.02, "crumb")
    for i in range(19):
        x, z = spread(i, 19, 0.28)
        c, s = cos(i*1.7), sin(i*1.7)
        for big, of, y in ((1, "edge-brown", -0.02), (0.72, "tan-lit", -0.021)):
            flat(parts["antoni"], [(1.95+x+big*(u*c-v*s), rows["antoni"]+z+big*(u*s+v*c)) for u, v in ((-0.05, 0), (-0.03, -0.02), (0.05, -0.02), (0.032, 0.02), (-0.03, 0.02))], y, of)
    for x, z in ((-0.12, 0.1), (0.15, 0.02), (-0.02, -0.17)):
        disc(parts["rain"], 1.95+x, rows["rain"]+z, 0.04, -0.02, "edge-grey", 9, 0.8)
        disc(parts["rain"], 1.95+x, rows["rain"]+z, 0.03, -0.021, "bead", 9, 0.8)
    # The suns: of the third of Hooke's nobody can be sure, for he says two or three.
    sun, pale = Part("sun-0"), Part("maybe")
    for p, of in ((sun, "wick-1"), (pale, "wick-3")):
        disc(p, 0, 0, 0.055, -0.02, of, 12)
        for i in range(8):
            c, s = cos(pi*i/4), sin(pi*i/4)
            bar(p, (0.075*c, 0.075*s), (0.105*c, 0.105*s), 0.018, -0.02, of)
    for q in pale.places:
        q.x, q.z = q.x-1.5+0.42*2, q.z+rows["hooke"]
    # As many in figures, beside them.
    figures(pale, "2", 0.72, rows["hooke"]-0.17, 0.34, -0.02, "wick-1")
    bar(pale, (1.04, rows["hooke"]), (1.18, rows["hooke"]), 0.035, -0.02, "wick-1")
    figures(pale, "3", 1.26, rows["hooke"]-0.17, 0.34, -0.02, "wick-1")
    figures(parts["antoni"], "21", 1.22, rows["antoni"]-0.125, 0.22, -0.02, "wick-1")
    figures(parts["rain"], "4", 1.26, rows["rain"]-0.17, 0.34, -0.02, "wick-1")
    suns = [(-1.5+0.42*i, rows["hooke"]) for i in range(2)]
    suns += [(-1.5+0.42*(i % 7), rows["antoni"]+0.25*(1-i//7)) for i in range(21)]
    suns += [(-1.5+0.42*i, rows["rain"]) for i in range(4)]
    measuring.done("waitdays", [], [board, *parts.values(), sun, pale], more=[("sun", [kit.Matrix.Translation((x, 0, z)) for x, z in suns])])
