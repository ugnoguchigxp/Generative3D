"""What the tale of the tooth that did not hurt has of its own: a bag to breathe a gas from (`gasbag`) and a globe to breathe ether
from (`etherglobe`), a bench that goes over (`showbench`), a tooth, or seven, in a dish (`toothdish`), a dentist's box (`toothkit`),
the pincers a tooth is drawn with (`toothpliers`), the legs of somebody who has hurt a shin without knowing it (`grazedleg`), a lap in a bed
with a hand that comes down on what is cut there (`struckthigh`), seats that
rise one row behind the other (`tierseats`), the great chair of a dentist (`opchair`) and one of today (`dentchair`) with what is
used there (`gasstand`, `mouthmirror`), two masks to breathe a gas from today (`nosemask`, `airmask`), a bed to be propped up in (`sickbed`), a
screen that shows a heart beat (`heartscreen`), a board that shows which way a touch goes (`nerveboard`), and a roll of names (`namescroll`).
src/props/modelled/asking.ts says what goes when. Whoever sits looks to -y, to those who watch."""
from math import cos, pi, sin
from random import Random

from mathutils import Matrix, Vector

import kit
import measuring
from kit import Part, ball, block, boxy, lathe, tube
from measuring import bar, bent, disc, flat, move, stroke, turned

MADE = (
    "gasbag", "etherglobe", "showbench", "toothdish-one", "toothdish-seven", "toothkit", "toothpliers", "grazedleg", "struckthigh", "tierseats-nobody", "opchair", "dentchair", "gasstand",
    "mouthmirror", "nosemask", "airmask", "heartscreen", "sickbed-plain", "sickbed-lump", "sickbed-cut", "sickbed-bound", "sickbed-today", "nerveboard-touch", "nerveboard-feels", "nerveboard-under", "nerveboard-forgets", "namescroll",
)


def begin():
    measuring.fresh()
    kit.STUFFS.update({key: (rgb, 0.0) for key, rgb in {
        "silk": (0.55, 0.60, 0.52), "silk-deep": (0.42, 0.47, 0.41), "cord": (0.70, 0.60, 0.42),
        "ash": (0.60, 0.47, 0.33), "ash-deep": (0.44, 0.33, 0.24), "oak": (0.50, 0.37, 0.26), "oak-deep": (0.36, 0.26, 0.19),
        "china": (0.92, 0.91, 0.87), "china-blue": (0.36, 0.45, 0.58), "tooth": (0.94, 0.90, 0.80), "root": (0.83, 0.74, 0.58),
        "wine": (0.48, 0.24, 0.26), "wine-deep": (0.36, 0.18, 0.21), "linen": (0.88, 0.86, 0.80), "linen-deep": (0.76, 0.74, 0.69),
        "wool": (0.45, 0.52, 0.58), "wool-pale": (0.70, 0.72, 0.70), "clear": (0.74, 0.83, 0.82), "clear-high": (0.90, 0.95, 0.93),
        "ether": (0.52, 0.66, 0.64), "cork": (0.62, 0.48, 0.34),
        "vinyl": (0.50, 0.63, 0.62), "vinyl-deep": (0.38, 0.50, 0.50), "shell": (0.90, 0.90, 0.87), "shell-deep": (0.72, 0.73, 0.71),
        "lens": (0.97, 0.94, 0.80), "case": (0.29, 0.24, 0.24), "lining": (0.55, 0.28, 0.28),
        # The board.
        "night": (0.17, 0.21, 0.27), "body": (0.62, 0.67, 0.68), "body-far": (0.47, 0.53, 0.56), "spine": (0.86, 0.80, 0.62),
        "nerve": (0.80, 0.63, 0.36), "brain": (0.50, 0.46, 0.50), "brain-lit": (0.93, 0.66, 0.45), "spark": (1.0, 0.90, 0.55),
        "pot": (0.33, 0.35, 0.38), "pot-high": (0.50, 0.53, 0.56), "hot": (0.86, 0.45, 0.30), "steam": (0.80, 0.84, 0.84),
        "line": (0.24, 0.28, 0.33), "sleep": (0.72, 0.78, 0.88), "wound": (0.80, 0.42, 0.36), "cloth": (0.36, 0.44, 0.52),
        "scrawl": (0.30, 0.27, 0.30), "blood": (0.62, 0.20, 0.18), "skin": (0.88, 0.70, 0.58), "skin-deep": (0.80, 0.60, 0.50),
        "trouser": (0.44, 0.38, 0.30), "trouser-high": (0.52, 0.46, 0.37), "vest": (0.44, 0.29, 0.22), "shirt": (0.82, 0.78, 0.68), "boot": (0.27, 0.21, 0.18),
        "blade": (0.80, 0.82, 0.84), "haft": (0.30, 0.24, 0.21), "sleeve": (0.86, 0.84, 0.78), "lump": (0.84, 0.60, 0.50), "coat": (0.20, 0.20, 0.23), "pale": (0.86, 0.72, 0.63),
        "drape": (0.44, 0.58, 0.58), "drape-high": (0.54, 0.68, 0.67), "trace": (0.55, 0.82, 0.62), "breath": (0.56, 0.74, 0.86), "beats": (0.86, 0.50, 0.46),
        "cravat": (0.84, 0.81, 0.74),
    }.items()})


def box(p, at, size, of, bevel=0.0, to=None):
    p.add(*block(size, at, bevel), of, to)


def gasbag():
    """Oiled silk, tied to a tap of wood; the mouth is on top. It is let go of as somebody breathes from it."""
    begin()
    neck, bag = Part("tap"), Part("bag")
    n, rows = 18, [(0.045, 0.0), (0.105, 0.03), (0.15, 0.085), (0.165, 0.15), (0.15, 0.225), (0.105, 0.29), (0.05, 0.33), (0.026, 0.352)]
    loops = []
    for i, (r, z) in enumerate(rows):
        fold = 0.0 if i in (3, 4) else 0.05
        loops.append([(r * (1 + fold * cos(9 * 2 * pi * k / n)) * cos(2 * pi * k / n), 0.8 * r * (1 + fold * cos(9 * 2 * pi * k / n)) * sin(2 * pi * k / n), z) for k in range(n)])
    bag.add(*kit.rings(loops), "silk")
    for a in (0.4, 2.5, 4.4):
        bag.add(*tube([(r * 1.005 * cos(a), 0.8 * r * 1.005 * sin(a), z) for r, z in rows], 0.0035, 4), "silk-deep")
    neck.add(*lathe([(0.03, 0.34), (0.034, 0.35), (0.034, 0.362), (0.029, 0.372)], 10), "cord")
    neck.add(*lathe([(0.018, 0.362), (0.018, 0.44), (0.015, 0.448), (0.015, 0.47), (0.022, 0.484), (0.022, 0.494), (0.014, 0.5)], 12), "ash")
    neck.add(*tube([(-0.03, 0, 0.45), (0.03, 0, 0.45)], 0.007, 6), "ash-deep")
    neck.add(*ball(0.013, (0.034, 0, 0.45), (0.7, 1, 1.2), 6, 4), "ash-deep")
    measuring.done("gasbag", [neck, bag])


def etherglobe():
    """A globe with two necks: from the upper one goes the tube to breathe through; by the other, which has a stopper, the ether was put in."""
    begin()
    p = Part("globe")
    c, r = 0.09, 0.09
    # (Glass with ether at the bottom, whose top is level: with anything brown in it, it looks like a globe of the earth.)
    for low, high, of in ((-1.0, -0.42, "ether"), (-0.42, -0.36, "clear-high"), (-0.36, 0.95, "clear")):
        rows = [(r * max(0.02, (1 - t * t) ** 0.5), c + r * t) for t in [low + (high - low) * i / 7 for i in range(8)]]
        p.add(*lathe(rows, 18, low < -0.9, high > 0.9), of)
    # (Where the light falls on it.)
    shine = [(0.0885 * cos(e) * sin(a), -0.0885 * cos(e) * cos(a), c + 0.0885 * sin(e)) for a, e in ((-0.95, 0.12), (-0.86, 0.36), (-0.62, 0.6), (-0.3, 0.74))]
    p.add(*tube(shine, [0.0015, 0.0042, 0.0042, 0.0015], 5), "clear-high")
    side = move(0.055, 0, 0.145) @ turned(48, "Y")
    p.add(*lathe([(0.021, 0), (0.019, 0.03), (0.024, 0.034)], 10), "clear", side)
    p.add(*lathe([(0.017, 0.03), (0.02, 0.052)], 10), "cork", side)
    p.add(*lathe([(0.026, 0.168), (0.019, 0.186), (0.019, 0.236)], 12), "clear")
    p.add(*lathe([(0.023, 0.226), (0.023, 0.246), (0.017, 0.254), (0.017, 0.294), (0.023, 0.304), (0.023, 0.314), (0.013, 0.32)], 12), "ash")
    p.add(*lathe([(0.0245, 0.23), (0.0245, 0.238)], 12), "brass")
    measuring.done("etherglobe", [p])


def showbench():
    begin()
    p = Part("bench")
    box(p, (0, 0, 0.43), (1.42, 0.3, 0.045), "oak", 0.01)
    box(p, (0, 0.13, 0.36), (1.24, 0.024, 0.1), "oak-deep")
    box(p, (0, -0.13, 0.36), (1.24, 0.024, 0.1), "oak-deep")
    for x in (-0.58, 0.58):
        box(p, (x, 0, 0.205), (0.04, 0.27, 0.41), "oak-deep", 0.006)
    measuring.done("showbench", [p])


def tooth(p, to, seed=0):
    """A back tooth, a little larger than life: its crown up and its roots down."""
    rng = Random(seed)
    n = 12
    rows = []
    for z, w, d in ((0.0, 0.0072, 0.0062), (0.003, 0.0086, 0.0075), (0.0075, 0.0088, 0.0078), (0.011, 0.007, 0.0062)):
        rows.append([(w * cos(2 * pi * k / n) * (1 + 0.05 * cos(8 * pi * k / n)), d * sin(2 * pi * k / n) * (1 + 0.05 * cos(8 * pi * k / n)), z + (0.0014 * cos(8 * pi * k / n) if z > 0.01 else 0)) for k in range(n)])
    p.add(*kit.rings(rows), "tooth", to)
    for s, y in ((-1, 0.0012), (1, -0.0012)):
        lean = 0.0012 * rng.random()
        p.add(*tube([(0.004 * s, y, 0.001), (0.0052 * s + lean, y, -0.006), (0.0036 * s + lean, y, -0.0135 - 0.002 * rng.random())], [0.0036, 0.0028, 0.0007], 7), "root", to)


def toothdish(many):
    begin()
    p = Part("dish")
    p.add(*lathe([(0.03, 0), (0.032, 0.005), (0.06, 0.009), (0.082, 0.018), (0.084, 0.0205), (0.08, 0.0195), (0.056, 0.0115), (0.004, 0.0095)], 28), "china")
    p.add(*lathe([(0.0735, 0.0172), (0.0785, 0.0195)], 28, False, False), "china-blue", move(0, 0, 0.0012))
    low = 0.0175
    if many == 1:
        tooth(p, move(-0.004, -0.004, low) @ turned(24) @ turned(80, "Y"), 1)
    else:
        for i in range(7):
            a = 2 * pi * i / 6 + 0.3
            x, y = (0, 0) if i == 6 else (0.039 * cos(a), 0.039 * sin(a))
            tooth(p, move(x, y, low) @ turned(47 * i + 15) @ turned(80, "Y"), i)
    measuring.done("toothdish-" + ("one" if many == 1 else "seven"), [p])


def toothkit():
    """A flat box with a handle, shut."""
    begin()
    p = Part("case")
    box(p, (0, 0, 0.036), (0.36, 0.23, 0.072), "case", 0.006)
    box(p, (0, 0, 0.0935), (0.36, 0.23, 0.041), "oak", 0.008)
    box(p, (0, 0, 0.0728), (0.364, 0.234, 0.004), "brass")
    for x in (-0.168, 0.168):
        for y in (-0.103, 0.103):
            box(p, (x, y, 0.1), (0.03, 0.03, 0.03), "brass", 0.004)
    # (A tooth is let into the lid: it is a dentist's.)
    crown = [(-0.034, 0.03), (-0.02, 0.041), (0.0, 0.035), (0.02, 0.041), (0.034, 0.03), (0.036, 0.008), (0.027, -0.012), (0.022, -0.043), (0.013, -0.045), (0.006, -0.018), (-0.006, -0.018), (-0.013, -0.045), (-0.022, -0.043), (-0.027, -0.012), (-0.036, 0.008)]
    m = len(crown)
    p.add([(0, 0.008, 0.1165)] + [(1.45 * x, 1.45 * y, 0.1165) for x, y in crown] + [(1.45 * x, 1.45 * y, 0.113) for x, y in crown], [(0, 1 + (i + 1) % m, 1 + i) for i in range(m)] + [(1 + i, 1 + (i + 1) % m, 1 + m + (i + 1) % m, 1 + m + i) for i in range(m)], "tooth")
    for x in (-0.1, 0.1):
        box(p, (x, -0.1175, 0.076), (0.026, 0.006, 0.034), "brass", 0.002)
    p.add(*tube([(-0.05, -0.118, 0.045), (-0.045, -0.134, 0.036), (0.045, -0.134, 0.036), (0.05, -0.118, 0.045)], 0.006, 5), "brass")
    measuring.done("toothkit", [p])


def toothpliers():
    """Two handles that cross at a pin, and a beak: it lies along the way that it is held out, its beak ahead."""
    begin()
    p = Part("pliers")
    for s in (-1, 1):
        p.add(*tube([(0.016 * s, 0.098, 0.0), (0.021 * s, 0.05, 0.0), (0.013 * s, 0.0, 0.0), (-0.004 * s, -0.036, 0.002 * s)], [0.0048, 0.0056, 0.0052, 0.0058], 7), "steel", move(0, 0, 0.012))
        p.add(*tube([(-0.004 * s, -0.036, 0.002 * s), (-0.011 * s, -0.056, 0.002), (-0.0085 * s, -0.076, 0.006), (-0.0028 * s, -0.09, 0.009)], [0.0058, 0.0052, 0.0044, 0.0028], 7), "steel", move(0, 0, 0.012))
        p.add(*ball(0.0072, (0.016 * s, 0.1, 0.012), (1, 1.2, 1), 7, 4), "steel")
    p.add(*lathe([(0.0075, 0.0), (0.0075, 0.0225), (0.005, 0.0245)], 10), "brass", move(0, -0.034, 0))
    measuring.done("toothpliers", [p])


def grazedleg():
    """A lap on a chair and what is below it, as near as a camera goes: one leg of the trousers is rolled up over the knee, and the shin has been knocked. The bare shin is in the middle."""
    begin()
    p = Part("legs")
    box(p, (0, 0.13, 0.43), (0.46, 0.42, 0.045), "ash-deep")
    for x in (-0.2, 0.2):
        box(p, (x, -0.04, 0.205), (0.042, 0.042, 0.41), "ash-deep")
        box(p, (x * 0.98, 0.31, 0.205), (0.036, 0.036, 0.41), "ash-deep")
    p.add(*boxy([(0.44, 0.33, 0.25), (0.6, 0.31, 0.21), (0.66, 0.31, 0.2)], 0.1, 2), "vest", move(0, 0.16, 0))
    for s in (-1, 1):
        hip, knee, ankle = (0.085 * s, 0.13, 0.53), (0.125 * s, -0.2, 0.515), (0.135 * s, -0.215, 0.1)
        p.add(*tube([hip, (0.11 * s, -0.04, 0.53), knee], [0.088, 0.083, 0.07], 10), "trouser")
        p.add(*ball(0.072, knee, (1, 1, 1), 10, 5), "trouser")
        boot = move(ankle[0], ankle[1], 0)
        p.add(*boxy([(0, 0.082, 0.25), (0.03, 0.092, 0.26), (0.06, 0.085, 0.2)], 0.035, 2), "boot", boot @ move(0, -0.055, 0))
        p.add(*tube([(0, 0.0, 0.04), (0, 0.005, 0.1), (0, 0.0, 0.17)], [0.046, 0.047, 0.05], 8), "boot", boot)
        if s < 0:
            p.add(*tube([knee, (knee[0] - 0.004, -0.212, 0.34), (ankle[0], -0.212, 0.12)], [0.074, 0.07, 0.066], 8), "trouser")
            p.add(*tube([(0.066 * cos(k * pi / 5) + ankle[0], -0.212 + 0.066 * sin(k * pi / 5), 0.125) for k in range(10)], 0.007, 3, True), "trouser-high")
            continue
        # The bare one: the shin goes a little forward, and the calf is behind it.
        shin = [(knee[0], -0.2, 0.47), (knee[0] + 0.002, -0.202, 0.4), (knee[0] + 0.004, -0.204, 0.32), (knee[0] + 0.006, -0.21, 0.22), (ankle[0], -0.214, 0.15)]
        p.add(*tube(shin, [0.052, 0.05, 0.054, 0.043, 0.034], 10), "skin")
        p.add(*tube([(0.041 * cos(k * pi / 5) + ankle[0], -0.214 + 0.041 * sin(k * pi / 5), 0.185) for k in range(10)], 0.008, 3, True), "shirt")
        p.add(*tube([(ankle[0], -0.214, 0.185), (ankle[0], -0.214, 0.15)], 0.04, 8), "shirt")
        for z, r in ((0.468, 0.072), (0.446, 0.07)):
            p.add(*tube([(r * cos(k * pi / 6) + knee[0], -0.2 + r * sin(k * pi / 6), z + 0.004 * sin(k)) for k in range(12)], 0.0135, 4, True), "trouser-high")
        # Where it hit the bench: scraped, and a little of it has run down.
        face = lambda dx, z: (knee[0] + 0.003 + dx, -0.204 - (0.0525 ** 2 - dx ** 2) ** 0.5, z)
        for dx, z0, z1, wide in ((-0.016, 0.372, 0.348, 0.0042), (-0.006, 0.38, 0.342, 0.0055), (0.006, 0.376, 0.338, 0.006), (0.017, 0.368, 0.35, 0.004)):
            p.add(*tube([face(dx, z0), face(dx + 0.002, (z0 + z1) / 2), face(dx, z1)], [0.0015, wide, 0.0015], 5), "blood")
        for dx, z1 in ((-0.004, 0.268), (0.008, 0.232)):
            line = [face(dx, 0.345), face(dx + 0.002, 0.3), (knee[0] + 0.006 + dx, -0.204 - 0.0515, z1)]
            p.add(*tube(line, [0.0036, 0.0026, 0.0038], 5), "blood")
    # A hand has pulled the cloth up, and holds it there.
    p.add(*tube([(0.25, 0.0, 0.66), (0.24, -0.04, 0.645), (0.205, -0.1, 0.62)], [0.056, 0.052, 0.042], 7), "shirt")
    p.add(*tube([(0.205, -0.1, 0.62), (0.182, -0.155, 0.578)], [0.03, 0.036], 9), "skin")
    for i, long in enumerate((0.9, 1.0, 0.97, 0.8)):
        x, lean = 0.207 - 0.0225 * i, 0.012 * (1.5 - i)
        p.add(*tube([(x, -0.165, 0.578), (x - 0.002, -0.225, 0.574), (x - 0.003 + 0.4 * lean, -0.262, 0.55), (x - 0.004 + lean, -0.28, 0.55 - 0.062 * long)], [0.0125, 0.0115, 0.011, 0.0065], 6), "skin")
    p.add(*tube([(-0.25, 0.04, 0.665), (-0.23, 0.0, 0.65), (-0.18, -0.06, 0.63)], [0.056, 0.052, 0.042], 7), "shirt")
    p.add(*tube([(-0.18, -0.06, 0.63), (-0.14, -0.14, 0.606), (-0.125, -0.19, 0.592)], [0.03, 0.036, 0.022], 9), "skin")
    p.places = [Vector((q.x - 0.15, q.y, q.z)) for q in p.places]
    measuring.done("grazedleg", [p])


def palm(p, wrist, knuckles, of, wide=0.043, bends=(0.0, -0.012, -0.03), spread=0.0045, thumb=1, up=(0, 0, 1)):
    """A hand from its wrist to its knuckles and on to the ends of its fingers, which go down so far on the way; `up` is where its back looks."""
    a, b = Vector(wrist), Vector(knuckles)
    along = (b - a).normalized()
    back = Vector(up)
    back = (back - along * back.dot(along)).normalized()
    side = along.cross(back)
    ring = lambda at, half, thick: [at + side * (half * cos(k * pi / 4)) + back * (thick * sin(k * pi / 4)) for k in range(8)]
    rows = [ring(a, 0.026, 0.02), ring(a.lerp(b, 0.35), 0.036, 0.019), ring(a.lerp(b, 0.75), wide, 0.017), ring(b, wide * 0.97, 0.014)]
    p.add([tuple(q) for row in rows for q in row] + [tuple(b + along * 0.006)], [(j * 8 + k, (j + 1) * 8 + k, (j + 1) * 8 + (k + 1) % 8, j * 8 + (k + 1) % 8) for j in range(3) for k in range(8)] + [(24 + (k + 1) % 8, 24 + k, 32) for k in range(8)], of)
    for i, long in enumerate((0.068, 0.08, 0.075, 0.058)):
        off = (1.5 - i) * thumb
        root = b + side * (off * wide * 0.52) - along * 0.008
        ends = [root + along * (long * part) + side * (off * spread * part * 2) + back * down for part, down in ((0.0, 0.0), (0.45, bends[0]), (0.78, bends[1]), (1.0, bends[2]))]
        p.add(*tube([tuple(q) for q in ends], [0.0115, 0.0108, 0.0098, 0.0062], 5), of)
    root = a.lerp(b, 0.3) + side * (0.03 * thumb)
    p.add(*tube([tuple(root), tuple(root + side * (0.026 * thumb) + along * 0.03 - back * 0.004), tuple(root + side * (0.031 * thumb) + along * 0.066 - back * 0.012)], [0.0145, 0.0125, 0.0075], 5), of)


def struckthigh():
    """Somebody in a bed, from their waist to their knees, as near as a camera goes, seen from its foot: on the right thigh, on the left of the picture, is a great lump. Hands come to it: the one with the knife, their own, and the one that takes hold of that. Each lies as it is when it is there."""
    begin()
    p = Part("bed")
    p.add(*boxy([(0.0, 1.3, 1.46), (0.36, 1.3, 1.48), (0.4, 1.22, 1.4)], 0.05, 1), "linen", move(0, -0.14, 0))
    # What they have on, from under the arms to over the hips.
    p.add(*tube([(0, 0.5, 0.75), (0, 0.24, 0.58), (0, -0.012, 0.495)], [0.19, 0.197, 0.15], 6), "shirt")
    for s in (-1, 1):
        line = [(0.1 * s, 0.06, 0.475), (0.137 * s, -0.16, 0.492), (0.165 * s, -0.44, 0.48)]
        if s > 0:
            p.add(*tube([line[0], line[2]], [0.104, 0.086], 6), "linen")
        else:
            p.add(*tube(line, [0.098, 0.096, 0.083], 9), "skin")
            # The cloth is pushed up, and lies in folds at the hip.
            for y, r in ((-0.035, 0.111),):
                p.add(*tube([(-0.113 + 0.0 + r * cos(k * pi / 4), y + 0.008 * sin(3 * k), 0.485 + r * sin(k * pi / 4)) for k in range(8)], 0.026, 3, True), "linen")
    lump = move(-0.143, -0.215, 0.553)
    p.add(*ball(0.08, (0, 0, 0), (0.95, 1.18, 0.95), 10, 5), "lump", lump)
    # Where the knife has gone over it: a thin line, on the side of the lump that their hand leaves to be seen.
    cut = Part("cut")
    line = []
    for i in range(5):
        x, y = -0.178 + 0.015 * i, -0.272 - 0.006 * sin(i * pi / 4)
        up = 0.553 + 0.076 * (1 - ((x + 0.143) / 0.076) ** 2 - ((y + 0.215) / 0.0944) ** 2) ** 0.5
        half = 0.0008 + 0.0024 * sin(i * pi / 4)
        line += [(x, y - half, up + 0.002), (x, y + half, up + 0.004)]
    cut.add(line, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(4)], "blood")
    # The blanket over the knees.
    rows = []
    for y, up in ((-0.4, 0.0), (-0.45, 0.03), (-0.885, 0.015)):
        rows.append([(x, y + 0.012 * sin(7 * x), z + up + 0.008 * sin(11 * x + 9 * y)) for x, z in ((-0.66, 0.1), (-0.66, 0.38), (-0.38, 0.45), (-0.27, 0.535), (-0.17, 0.585), (0, 0.52), (0.19, 0.59), (0.36, 0.46), (0.66, 0.38), (0.66, 0.1))])
    m = len(rows[0])
    rows.append([(x, y - 0.004, 0.1) for x, y, _ in rows[-1]])
    p.add([q for row in rows for q in row], [(k * m + i, (k + 1) * m + i, (k + 1) * m + i + 1, k * m + i + 1) for k in range(len(rows) - 1) for i in range(m - 1)], "wool")
    p.add(*tube([(x, y, z + 0.012) for x, y, z in rows[0][1:-1]], 0.026, 3), "wool-pale")
    # (Their other arm is under the blanket.)
    p.add(*tube([(0.34, 0.34, 0.66), (0.38, -0.42, 0.45)], [0.062, 0.05], 4), "shirt")

    # Their own, as it has come down on the lump: from an elbow beside the pillow.
    own = Part("arm")
    own.add(*tube([(-0.36, 0.3, 0.70), (-0.335, 0.17, 0.665), (-0.262, 0.045, 0.66)], [0.064, 0.062, 0.046], 6), "shirt")
    own.add(*tube([(-0.27, 0.06, 0.66), (-0.232, -0.025, 0.656)], [0.031, 0.026], 7), "skin")
    palm(own, (-0.236, -0.015, 0.656), (-0.187, -0.12, 0.636), "skin", bends=(0.002, -0.012, -0.036), thumb=1)

    # The one with the knife: its point is on the lump.
    knife = Part("knife")
    tip = Vector((-0.178, -0.272, 0.597))
    haft = Vector((-0.294, -0.302, 0.691))
    way = (haft - tip).normalized()
    knife.add(*tube([tuple(tip), tuple(tip + way * 0.03), tuple(tip + way * 0.055)], [0.0012, 0.0062, 0.0045], 4), "blade")
    knife.add(*tube([tuple(tip + way * 0.055), tuple(tip + way * 0.16)], [0.0056, 0.0066], 4), "haft")
    # (Held as a pen is.)
    wrist = Vector((-0.397, -0.38, 0.726))
    hold = tip + way * 0.082
    knife.add(*tube([(-0.72, -0.57, 0.89), tuple(wrist + Vector((-0.03, -0.018, 0.015)))], [0.07, 0.05], 6), "sleeve")
    knife.add(*tube([tuple(wrist + Vector((-0.03, -0.018, 0.015))), tuple(wrist), tuple(wrist.lerp(hold, 0.42) + Vector((0, 0, 0.012)))], [0.028, 0.03, 0.036], 5), "pale")
    for i, (dx, dz) in enumerate(((0.0, 0.012), (0.004, 0.0), (-0.012, -0.022))):
        root = wrist.lerp(hold, 0.4) + Vector((0.004, 0.018 - 0.017 * i, 0.03 - 0.013 * i))
        end = hold + Vector((dx, 0.004 - 0.004 * i, dz))
        mid = root.lerp(end, 0.5) + Vector((0.002, 0, 0.022 - 0.006 * i))
        knife.add(*tube([tuple(root), tuple(mid), tuple(end)], [0.0118, 0.0112, 0.0072], 5), "pale")
    knife.add(*tube([tuple(wrist + Vector((0.02, 0.03, 0.0))), tuple(wrist.lerp(hold, 0.62) + Vector((0, 0.03, -0.004))), tuple(hold + Vector((0.002, 0.012, 0.006)))], [0.0145, 0.0128, 0.0075], 5), "pale")

    # And the one that takes hold of theirs by the wrist, from the other side of the bed.
    grip = Part("grip")
    at = Vector((-0.246, 0.01, 0.658))
    grip.add(*tube([(0.5, 0.26, 1.04), (0.24, 0.17, 0.9), (0.02, 0.085, 0.775)], [0.082, 0.074, 0.058], 6), "coat")
    grip.add(*tube([(0.035, 0.09, 0.783), (-0.012, 0.072, 0.757)], [0.052, 0.05], 5), "cravat")
    grip.add(*tube([(0.01, 0.08, 0.77), (-0.05, 0.058, 0.738), (-0.115, 0.04, 0.72), (-0.165, 0.028, 0.708)], [0.029, 0.031, 0.04, 0.036], 6), "pale")
    # (Four fingers go over it and down on the far side; the thumb comes up from below on the near one.)
    for i in range(4):
        y = 0.062 - 0.024 * i
        c = at + Vector((0.012 * (i - 1.5) * -0.9, y - 0.022, 0.0))
        r = 0.040
        line = [(-0.158, y + 0.0, 0.712)] + [tuple(c + Vector((r * sin(a), 0, r * cos(a)))) for a in (0.2, -0.8, -1.85)]
        grip.add(*tube(line, [0.0125, 0.0122, 0.0112, 0.0075], 4), "pale")
    grip.add(*tube([(-0.12, 0.012, 0.70), (-0.165, -0.022, 0.672), (-0.205, -0.036, 0.633), (-0.235, -0.034, 0.612)], [0.016, 0.0145, 0.0125, 0.0085], 5), "pale")
    # (A camera looks at where a thing stands: that is under the lump.)
    for part in (p, cut, own, knife, grip):
        for place in part.places:
            place.x += 0.17
            place.y += 0.32
            # (What comes to the lump is as high as that is.)
            place.z += 0.016 if part in (own, knife, grip) else 0
    measuring.done("struckthigh", [p, cut, own, knife, grip])


def tierseats():
    """Empty tiers. Benches and people are added by src/crowd/seats.ts."""
    begin()
    p = Part("rows")
    n = 8
    for row in range(4):
        r, low, high = 3.1 + 0.62 * row, 0.0, 0.32 + 0.36 * row
        arcs = [[(q * sin(a), 2.9 - q * cos(a)) for a in [(-42 + 84 * i / n) * pi / 180 for i in range(n + 1)]] for q in (r, r + 0.62)]
        arcs = [[(x, -y) for x, y in one] for one in arcs]
        for i in range(n):
            (ax, ay), (bx, by) = arcs[0][i], arcs[0][i + 1]
            (cx, cy), (dx, dy) = arcs[1][i], arcs[1][i + 1]
            top = high
            p.add([(ax, ay, low), (bx, by, low), (bx, by, top), (ax, ay, top), (cx, cy, top), (dx, dy, top)], [(0, 1, 2, 3), (3, 2, 5, 4)], "oak-deep")
        # (Their ends are closed as well: from the side nothing hangs in the air.)
        for i in (0, n):
            (ax, ay), (bx, by) = arcs[0][i], arcs[1][i]
            p.add([(ax, ay, low), (bx, by, low), (bx, by, high), (ax, ay, high)], [(0, 1, 2, 3)] if i else [(3, 2, 1, 0)], "oak-deep")
        rail = [(q[0] * 1.0, q[1], high + 0.4) for q in arcs[0]]
        p.add(*tube(rail, 0.026, 4), "oak")
        for i in range(0, n + 1, 4):
            x, y, z = rail[i]
            p.add(*tube([(x, y, high - 0.02), (x, y, z)], 0.017, 3), "oak")
    measuring.done("tierseats-nobody", [p])


def cushion(p, at, size, of, round_=0.05, to=None):
    w, d, h = size
    p.add(*boxy([(-h / 2, w - 0.05, d - 0.05), (-h / 4, w, d), (h / 4, w, d), (h / 2, w - 0.06, d - 0.06)], round_, 3), of, (to or Matrix()) @ move(*at))


def about(part):
    """Whoever sits on it has their back to whoever has put it there: it is made to be seen from before, and turned round at last."""
    for place in part.places:
        place.x, place.y = -place.x, -place.y
    return part


def opchair():
    """Of wood, with a red cover, a high back and a rest for the head; one sits on it as on any other."""
    begin()
    p = Part("chair")
    cushion(p, (0, 0.0, 0.425), (0.6, 0.54, 0.1), "wine")
    box(p, (0, 0.0, 0.35), (0.62, 0.56, 0.06), "oak", 0.01)
    for x in (-0.27, 0.27):
        p.add(*lathe([(0.02, 0), (0.03, 0.05), (0.022, 0.1), (0.034, 0.2), (0.034, 0.34)], 8), "oak-deep", move(x, -0.23, 0))
        p.add(*tube([(x, 0.27, 0), (x, 0.24, 0.35)], 0.028, 6), "oak-deep")
    back = move(0, 0.25, 0.45) @ turned(-11, "X")
    box(p, (0, 0.045, 0.36), (0.58, 0.04, 0.8), "oak", 0.012, back)
    cushion(p, (0, 0, 0), (0.5, 0.72, 0.09), "wine", 0.06, back @ move(0, 0, 0.36) @ turned(90, "X"))
    for x in (-0.05, 0.05):
        p.add(*tube([(x, 0.05, 0.7), (x, 0.05, 0.92)], 0.011, 5), "brass", back)
    cushion(p, (0, 0, 0), (0.3, 0.2, 0.09), "wine-deep", 0.05, back @ move(0, 0.03, 0.9) @ turned(90, "X"))
    for s in (-1, 1):
        p.add(*tube([(0.315 * s, 0.27, 0.68), (0.33 * s, 0.1, 0.69), (0.33 * s, -0.17, 0.665), (0.33 * s, -0.215, 0.635)], [0.024, 0.026, 0.028, 0.018], 6), "oak")
        p.add(*tube([(0.33 * s, -0.15, 0.665), (0.305 * s, -0.17, 0.37)], 0.02, 6), "oak-deep")
    measuring.done("opchair", [about(p)])


def dentchair():
    begin()
    p = Part("chair")
    p.add(*boxy([(0, 0.52, 0.62), (0.03, 0.5, 0.6), (0.05, 0.3, 0.34), (0.3, 0.24, 0.26), (0.38, 0.4, 0.44)], 0.09, 3), "shell", move(0, 0.06, 0))
    cushion(p, (0, 0.0, 0.43), (0.56, 0.56, 0.12), "vinyl")
    back = move(0, 0.25, 0.44) @ turned(-13, "X")
    p.add(*boxy([(0.02, 0.46, 0.05), (0.4, 0.5, 0.06), (0.74, 0.42, 0.05)], 0.02, 2), "shell", back @ move(0, 0.07, 0))
    cushion(p, (0, 0, 0), (0.5, 0.74, 0.1), "vinyl", 0.09, back @ move(0, 0, 0.36) @ turned(90, "X"))
    p.add(*tube([(0, 0.07, 0.7), (0, 0.07, 0.9)], 0.02, 6), "shell-deep", back)
    cushion(p, (0, 0, 0), (0.28, 0.19, 0.1), "vinyl-deep", 0.07, back @ move(0, 0.03, 0.9) @ turned(90, "X"))
    # A post behind it, so that it is before nobody, with the lamp out over whoever sits there, and a tray.
    post = [(-0.1, 0.62, 0.02), (-0.1, 0.62, 1.78), (-0.1, 0.5, 1.9), (-0.1, 0.02, 1.96)]
    p.add(*lathe([(0.17, 0), (0.17, 0.02), (0.05, 0.04)], 14), "shell-deep", move(-0.1, 0.62, 0))
    p.add(*tube(post, 0.026, 7), "shell")
    lamp = move(-0.1, -0.1, 1.9) @ turned(24, "X")
    p.add(*boxy([(0, 0.3, 0.16), (0.03, 0.34, 0.2), (0.08, 0.28, 0.14)], 0.07, 3), "shell", lamp)
    p.add(*boxy([(-0.006, 0.26, 0.12), (0.002, 0.27, 0.13)], 0.05, 3), "lens", lamp)
    p.add(*tube([(-0.1, 0.62, 0.86), (-0.42, 0.6, 0.86)], 0.018, 6), "shell")
    box(p, (-0.52, 0.56, 0.88), (0.3, 0.26, 0.022), "shell-deep", 0.006)
    for i, x in enumerate((-0.6, -0.54, -0.48)):
        p.add(*tube([(x, 0.49, 0.898), (x, 0.63, 0.898)], 0.0055, 5), "steel")
    measuring.done("dentchair", [about(p)])


def gasstand():
    """What gives the gas today: two flasks on a stand, a box with two glasses that show how much goes, and the two hoses to the mask."""
    begin()
    p = Part("stand")
    for a in range(5):
        q = a * 2 * pi / 5 + 0.3
        p.add(*tube([(0, 0.06, 0.1), (0.2 * sin(q), 0.06 + 0.2 * cos(q), 0.05)], [0.022, 0.014], 5), "shell-deep")
        p.add(*ball(0.022, (0.205 * sin(q), 0.06 + 0.205 * cos(q), 0.022), (1, 1, 1), 6, 3), "line")
    p.add(*tube([(0, 0.06, 0.08), (0, 0.06, 1.0)], 0.018, 7), "shell-deep")
    for x, of in ((-0.085, "cloth"), (0.085, "shell")):
        p.add(*lathe([(0.055, 0.0), (0.062, 0.02), (0.062, 0.44), (0.045, 0.5), (0.018, 0.53), (0.018, 0.57)], 10), of, move(x, 0.12, 0.14))
    p.add(*tube([(-0.15, 0.1, 0.4), (0.15, 0.1, 0.4)], 0.012, 5), "shell-deep")
    box(p, (0, 0.02, 1.08), (0.34, 0.15, 0.24), "shell", 0.02)
    for x, high in ((-0.075, 0.07), (0.0, 0.1)):
        box(p, (x, -0.058, 1.1), (0.034, 0.012, 0.15), "line", 0.004)
        box(p, (x, -0.066, 1.035 + high / 2), (0.018, 0.008, high), "vinyl", 0.0)
    for z in (1.05, 1.14):
        p.add(*tube([(0.095, -0.05, z), (0.095, -0.084, z)], [0.028, 0.024], 9), "vinyl-deep")
    # Two hoses go down from it and off to whoever has the mask on (`nosemask`).
    for x in (-0.03, 0.03):
        p.add(*tube([(x, -0.04, 0.98), (x * 1.4, -0.12, 0.86), (x * 2 - 0.05, -0.16, 0.66), (x * 2 - 0.12, -0.1, 0.52), (x - 0.19, 0.02, 0.62), (x * 0.6 - 0.21, 0.09, 0.8)], 0.012, 6), "shell-deep")
    measuring.done("gasstand", [p])


def mouthmirror():
    """A small round mirror on a thin haft, to look into a mouth with: it lies along the way that it is held out, its glass ahead."""
    begin()
    p = Part("mirror")
    p.add(*tube([(0, 0.085, 0.01), (0, 0.07, 0.01), (0, -0.02, 0.01), (0, -0.04, 0.01)], [0.0035, 0.0052, 0.0052, 0.003], 7), "shell-deep")
    p.add(*tube([(0, -0.04, 0.01), (0, -0.078, 0.01), (0, -0.088, 0.0125)], [0.0024, 0.002, 0.002], 5), "steel")
    glass = move(0, -0.096, 0.0155) @ turned(-38, "X")
    p.add(*lathe([(0.0095, -0.0018), (0.0115, 0.0), (0.0095, 0.0018)], 14), "steel", glass)
    p.add(*lathe([(0.0088, 0.0019), (0.0086, 0.0024)], 14), "clear-high", glass)
    p.places = [Vector((q[0], q[1], q[2] - 0.0048)) for q in p.places]
    measuring.done("mouthmirror", [p])


def gasmask(of):
    """What one has on to breathe a gas today, from the end of the nose: it looks to -y, and what is on the face is behind it. `nose`: soft, with two hoses that go back over the ears; `face`: clear, over the mouth as well, with one that goes up."""
    begin()
    p = Part("mask")
    n = 14
    if of == "nose":
        shape = ((0.03, 0.033, 0.034, -0.006), (0.008, 0.029, 0.031, -0.004), (-0.012, 0.021, 0.023, -0.002), (-0.019, 0.011, 0.012, 0.0))
    else:
        shape = ((0.03, 0.043, 0.056, -0.03), (0.004, 0.039, 0.051, -0.03), (-0.018, 0.03, 0.038, -0.028), (-0.031, 0.017, 0.018, -0.026))
    # (Narrower at the top, where the nose comes out of it.)
    rings = [[(wide * (1 - 0.3 * max(0, cos(2 * pi * i / n))) * sin(2 * pi * i / n), y, up + tall * cos(2 * pi * i / n)) for i in range(n)] for y, wide, tall, up in shape]
    last = shape[-1]
    places = [q for ring in rings for q in ring] + [(0, last[0] - 0.003, last[3])]
    skin = [((r + 1) * n + i, (r + 1) * n + (i + 1) % n, r * n + (i + 1) % n, r * n + i) for r in range(3) for i in range(n)]
    skin += [(4 * n, 3 * n + (i + 1) % n, 3 * n + i) for i in range(n)]
    p.add(places, skin, "vinyl" if of == "nose" else "clear")
    p.add(*tube(rings[0], 0.0055, 5, True), "shell" if of == "nose" else "vinyl")
    if of == "nose":
        for s in (-1, 1):
            p.add(*tube([(0.012 * s, -0.012, -0.004), (0.034 * s, 0.002, -0.006), (0.066 * s, 0.05, -0.004), (0.084 * s, 0.1, 0.004), (0.088 * s, 0.135, 0.002), (0.07 * s, 0.185, -0.018), (0.03 * s, 0.215, -0.0375)], 0.0075, 7), "shell-deep")
    else:
        p.add(*tube([(0, -0.028, -0.026), (0, -0.056, -0.02), (0.006, -0.078, 0.016), (0.03, -0.07, 0.075), (0.075, -0.01, 0.13), (0.11, 0.08, 0.15), (0.13, 0.2, 0.12)], 0.0105, 8), "vinyl")
        p.add(*tube([(0, -0.024, -0.026), (0, -0.04, -0.026)], 0.014, 9), "shell-deep")
        # (A band over the ears keeps it there.)
        for s in (-1, 1):
            p.add(*tube([(0.04 * s, 0.022, -0.028), (0.07 * s, 0.06, -0.022), (0.083 * s, 0.11, -0.012)], 0.0036, 5), "vinyl-deep")
    # (It stands on the ground as all things do: src/props/modelled/asking.ts says where the end of a nose is in it.)
    low = min(q[2] for q in p.places)
    p.places = [Vector((q[0], q[1], q[2] - low)) for q in p.places]
    measuring.done({"nose": "nosemask", "face": "airmask"}[of], [p])


def nosemask():
    gasmask("nose")


def airmask():
    gasmask("face")


def heartscreen():
    """A stand on castors with a dark screen on it: a heart at one side of each line, and a light that goes along the lines and leaves them behind it. In one piece all of the lines; the dark that goes over them is another."""
    begin()
    p = Part("stand")
    for a in range(5):
        q = a * 2 * pi / 5 + 0.3
        p.add(*tube([(0, 0.06, 0.1), (0.21 * sin(q), 0.06 + 0.21 * cos(q), 0.05)], [0.022, 0.014], 5), "shell-deep")
        p.add(*ball(0.022, (0.215 * sin(q), 0.06 + 0.215 * cos(q), 0.022), (1, 1, 1), 6, 3), "line")
    p.add(*tube([(0, 0.06, 0.08), (0, 0.06, 1.2)], 0.02, 7), "shell-deep")
    box(p, (0, 0.045, 1.2), (0.94, 0.07, 0.68), "shell", 0.02)
    box(p, (0, 0.006, 1.2), (0.86, 0.012, 0.6), "night", 0.004)
    face = -0.002
    # (Drawn round its middle, half as large again.)
    at = lambda line: [(1.48 * x, 1.2 + 1.48 * (z - 1.32)) for x, z in line]
    left, right = -0.17, 0.27
    # The heart: flat, a peak and a dip, and flat again; under it the breath, which goes slowly up and down.
    beat = [(0, 0), (0.3, 0), (0.36, 0.016), (0.42, 0), (0.47, -0.012), (0.52, 0.085), (0.58, -0.03), (0.63, 0), (0.75, 0.02), (0.85, 0), (1, 0)]
    many = 3
    step = (right - left) / many
    line = [(left + step * (k + x), 1.385 + z) for k in range(many) for x, z in beat[:-1]] + [(right, 1.385)]
    stroke(p, at(line), 0.014, face - 0.002, "trace")
    stroke(p, at([(left + (right - left) * i / 28, 1.225 + 0.036 * sin(4 * pi * i / 28)) for i in range(29)]), 0.014, face - 0.002, "breath")
    lungs = [(-0.012, 0.03), (-0.014, -0.03), (-0.042, -0.028), (-0.04, 0.008), (-0.024, 0.032)]
    for s in (-1, 1):
        flat(p, at([(-0.235 + s * x * -1, 1.225 + z) for x, z in (lungs if s > 0 else reversed(lungs))]), face - 0.002, "breath")
    heart = Part("heart")
    n = 22
    flat(heart, at([(-0.235 + 0.0026 * 16 * sin(t) ** 3 * 0.9, 1.4 + 0.0026 * (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t))) for t in [2 * pi * i / n for i in range(n)]]), face - 0.004, "beats")
    sweep = Part("sweep")
    flat(sweep, at([(left - 0.02, 1.16), (left + 0.03, 1.16), (left + 0.03, 1.49), (left - 0.02, 1.49)]), face - 0.005, "night")
    measuring.done("heartscreen", [p, heart, sweep])


def sickbed(thigh):
    """Along the way that whoever is in it looks: pillows behind their back, and the blanket over their legs from the knees on. On the right thigh of whoever lies there: nothing, or it is bare, with a lump on it (`lump`), once a knife has gone over that (`cut`), or flat again and bound up (`bound`). `today`: one of now, where a cloth lies over all of them up to the breast."""
    begin()
    today = thigh == "today"
    p = Part("bed")
    wide, high = 1.02, 0.47
    head, foot = 0.66, -1.42
    for y, tall in ((head, 1.2), (foot, 0.72)):
        for x in (-0.5, 0.5):
            p.add(*tube([(x, y, 0), (x, y, tall)], 0.026, 7), "shell-deep" if today else "iron")
            if not today:
                p.add(*ball(0.04, (x, y, tall + 0.02), (1, 1, 1), 7, 4), "brass")
        p.add(*tube([(-0.5, y, tall - 0.06), (0.5, y, tall - 0.06)], 0.018, 6), "shell-deep" if today else "iron")
        if today:
            box(p, (0, y, tall - 0.2), (0.96, 0.03, 0.4), "shell", 0.012)
        for i in range(1, 1 if today else 6):
            x = -0.5 + i / 6
            p.add(*tube([(x, y, 0.3), (x, y, tall - 0.06)], 0.009, 4), "iron")
    long = head - foot - 0.08
    middle = (head + foot) / 2
    # (Down to the ground, for the shins of whoever sits there are in it.)
    p.add(*boxy([(0.03, wide - 0.05, long - 0.02), (0.3, wide - 0.03, long), (high - 0.03, wide - 0.02, long), (high, wide - 0.08, long - 0.06)], 0.05, 2), "linen", move(0, middle, 0))
    # What lies over the shins and the feet, and hangs down on both sides.
    loops = []
    for y, up in ((-0.47, 0.15), (-0.52, 0.175), (-0.75, 0.13), (-1.0, 0.1), (-1.16, 0.16), (-1.27, 0.15), (-1.36, 0.03)):
        profile = []
        for x, z in ((-0.55, 0.16), (-0.555, high - 0.06), (-0.49, high + 0.012), (-0.3, high + 0.02 + 0.45 * up), (-0.15, high + 0.02 + up), (0, high + 0.02 + 0.72 * up), (0.15, high + 0.02 + up), (0.3, high + 0.02 + 0.45 * up), (0.49, high + 0.012), (0.555, high - 0.06), (0.55, 0.16)):
            profile.append((x, y, z + 0.012 * sin(9 * y + 5 * x)))
        loops.append(profile)
    m = len(loops[0])
    places = [q for loop in loops for q in loop]
    p.add(places, [(k * m + i, (k + 1) * m + i, (k + 1) * m + i + 1, k * m + i + 1) for k in range(len(loops) - 1) for i in range(m - 1)], "drape" if today else "wool")
    ends = [(x, foot + 0.05, z) for x, _, z in loops[-1]]
    p.add(loops[-1] + [(x, y - 0.004, 0.16) for x, y, _ in loops[-1]], [(i, m + i, m + i + 1, i + 1) for i in range(m - 1)], "drape" if today else "wool")
    # The edge turned back.
    edge = [(x, y - 0.0, z + 0.014) for x, y, z in loops[0]]
    if not today:
        p.add(*tube(edge[1:-1], 0.028, 6), "wool-pale")
    # (Whoever is put to sleep there lies back into them: see `LIMP` in lounging.ts.)
    for z, y, lean, wide_, tall, thick, of in ((0.72, 0.45, 30, 0.84, 0.56, 0.24, "linen-deep"), (0.64, 0.235, 16, 0.78, 0.36, 0.17, "linen"), (0.93, 0.31, 21, 0.76, 0.38, 0.17, "linen"), (1.2, 0.4, 24, 0.66, 0.34, 0.15, "linen")):
        cushion(p, (0, 0, 0), (wide_, tall, thick), of, 0.1, move(0, y, z) @ turned(90 - lean, "X"))
    if thigh in ("lump", "cut", "bound"):
        # The right thigh of whoever lies there: the cloth is pushed up to the hip, and lies over the knee; between them it is bare.
        across = (-0.325, -0.29, -0.25, -0.205, -0.16, -0.115, -0.075)
        # Over the lower thigh, clear of the lap and up to the folded blanket.
        # Heights follow the surface of the trousers toward the knee.
        rows = (
            (-0.35, (0.675, 0.711, 0.738, 0.754, 0.748, 0.706, 0.635)),
            (-0.377, (0.67, 0.706, 0.734, 0.744, 0.732, 0.695, 0.63)),
            (-0.406, (0.665, 0.697, 0.718, 0.729, 0.713, 0.675, 0.615)),
            (-0.435, (0.65, 0.686, 0.704, 0.71, 0.691, 0.652, 0.59)),
            (-0.467, (0.62, 0.666, 0.685, 0.691, 0.676, 0.631, 0.58)),
        )
        k = len(across)
        over = lambda off, some: ([(x, y, z + off) for y, zs in some for x, z in zip(across, zs)], [(a * k + i, (a + 1) * k + i, (a + 1) * k + i + 1, a * k + i + 1) for a in range(len(some) - 1) for i in range(k - 1)])
        p.add(*over(0.014, rows), "skin")
        for (y, zs), r in ((rows[0], 0.021), (rows[-1], 0.018)):
            p.add(*tube([(x, y + 0.006 * sin(3 * i), z + 0.012) for i, (x, z) in enumerate(zip(across, zs))], r, 6), "linen")
        if thigh == "bound":
            # (Three turns of a bandage, one a little over the next.)
            for a in range(3):
                y = -0.36 - 0.028 * a
                at = lambda y: [zs0 + (zs1 - zs0) * t for (y0, z0), (y1, z1) in zip(rows, rows[1:]) if y1 <= y <= y0 for t in [(y - y0) / (y1 - y0)] for zs0, zs1 in zip(z0, z1)][:k]
                p.add(*over(0.024, ((y, at(y)), (y - 0.018, [z + 0.004 for z in at(y - 0.018)]), (y - 0.038, at(y - 0.038)))), "china" if a % 2 else "linen")
        else:
            p.add(*ball(0.066, (0, 0, 0), (0.95, 1.04, 0.95), 10, 5), "lump", move(-0.199, -0.398, 0.725))
        if thigh == "cut":
            line = []
            for i in range(7):
                x, y = -0.236 + 0.0125 * i, -0.439 - 0.005 * sin(i * pi / 6)
                up = 0.725 + 0.0627 * max(0, 1 - ((x + 0.199) / 0.0627) ** 2 - ((y + 0.398) / 0.06864) ** 2) ** 0.5
                half = 0.001 + 0.0034 * sin(i * pi / 6)
                line += [(x, y - half, up + 0.002), (x, y + half, up + 0.004)]
            p.add(line, [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(6)], "blood")
    if today:
        # From the breast to the knees; there it comes down on what lies over the shins.
        rows = ((0.2, 0.99, 0.32), (0.1, 0.95, 0.4), (-0.04, 0.86, 0.48), (-0.2, 0.82, 0.53), (-0.48, 0.8, 0.565))
        loops = [[(x * w, y, z) for x, z in ((-1, high - 0.12), (-0.96, high + 0.02), (-0.8, high + 0.8 * (t - high)), (-0.45, t - 0.012), (0, t), (0.45, t - 0.012), (0.8, high + 0.8 * (t - high)), (0.96, high + 0.02), (1, high - 0.12))] for y, t, w in rows]
        for y, up in ((-0.58, 0.22), (-0.66, 0.17), (-0.72, 0.135)):
            half = ((0.565, high - 0.12), (0.5, high + 0.028), (0.3, high + 0.036 + 0.45 * up), (0.15, high + 0.036 + up))
            loops.append([(-x, y, z) for x, z in half] + [(0, y, high + 0.036 + 0.72 * up)] + [(x, y, z) for x, z in reversed(half)])
        k = len(loops[0])
        p.add([q for loop in loops for q in loop], [(a * k + i, (a + 1) * k + i, (a + 1) * k + i + 1, a * k + i + 1) for a in range(len(loops) - 1) for i in range(k - 1)], "drape")
        p.add(*tube(loops[0][1:-1], 0.014, 6), "drape-high")
    measuring.done("sickbed-" + thigh, [about(p)])


# --- the board: seen from the left, somebody at a stove, with what goes on inside them ---
BACK = -0.06
SHOULDER, ELBOW, HAND = (-0.02, 1.02), (0.2, 0.86), (0.47, 0.93)
SPINE = [(-0.19, 1.3), (-0.205, 1.16), (-0.225, 1.0), (-0.22, 0.84), (-0.19, 0.68)]


def board():
    p = Part("board")
    box(p, (0, 0.02, 1.0), (1.86, 0.05, 1.56), "night", 0.01)
    for x, z, w, h in ((0, 1.79, 1.94, 0.06), (0, 0.21, 1.94, 0.06), (-0.94, 1.0, 0.06, 1.64), (0.94, 1.0, 0.06, 1.64)):
        box(p, (x, 0.0, z), (w, 0.1, h), "oak", 0.008)
    for x in (-0.6, 0.6):
        box(p, (x, 0.03, 0.025), (0.08, 0.36, 0.05), "oak-deep", 0.006)
        box(p, (x, 0.04, 0.12), (0.06, 0.06, 0.18), "oak-deep")
    return p


def limb(p, line, wide, y, of):
    """A thick line with round ends."""
    stroke(p, line, wide, y, of)
    for x, z in (line[0], line[-1]):
        disc(p, x, z, wide / 2, y, of, 12)


def figure(asleep):
    p = Part("person")
    limb(p, [(-0.1, 0.42), (-0.13, 0.6), (-0.1, 0.86), (-0.09, 1.04)], 0.34, BACK, "body")
    limb(p, [(-0.1, 1.05), (-0.07, 1.27)], 0.13, BACK - 0.001, "body")
    x, z = -0.03, 1.47
    disc(p, x, z, 0.185, BACK - 0.002, "body", 26, 1.08)
    flat(p, [(x + 0.17, z - 0.06), (x + 0.225, z - 0.035), (x + 0.175, z + 0.05)], BACK - 0.002, "body")
    # What one thinks with.
    if asleep:
        stroke(p, [(x + 0.075, z - 0.03), (x + 0.1, z - 0.045), (x + 0.13, z - 0.03)], 0.012, BACK - 0.008, "line")
    else:
        disc(p, x + 0.105, z - 0.02, 0.016, BACK - 0.008, "line", 12, 1.3)
    stroke(p, [(x + 0.1, z - 0.115), (x + 0.15, z - 0.11)], 0.011, BACK - 0.008, "line")
    for i, (sx, sz) in enumerate(SPINE):
        disc(p, sx, sz, 0.038, BACK - 0.006, "spine", 12, 1.25)
    stroke(p, [(x - 0.08, z - 0.02), *SPINE, (-0.16, 0.56)], 0.017, BACK - 0.01, "nerve")
    # (To the shoulder, which the arm turns about.)
    stroke(p, [SPINE[1], SHOULDER], 0.013, BACK - 0.018, "nerve")
    disc(p, *SHOULDER, 0.0065, BACK - 0.018, "nerve", 8)
    return p


def thinking(name, of):
    p = Part(name)
    x, z = -0.065, 1.535
    for dx, dz, r in ((-0.045, 0.0, 0.062), (0.02, 0.03, 0.064), (0.075, 0.0, 0.052), (-0.01, -0.03, 0.06)):
        disc(p, x + dx, z + dz, r, BACK - (0.012 if of == "brain" else 0.016), of, 14)
    return p


def arm(line, name="arm"):
    p = Part(name)
    limb(p, line, 0.1, BACK - 0.014, "body-far")
    stroke(p, line, 0.013, BACK - 0.018, "nerve")
    x, z = line[-1]
    disc(p, x, z, 0.062, BACK - 0.015, "body-far", 14)
    return p


def spark(name):
    p = Part(name)
    pts = []
    for i in range(16):
        r, a = (0.062, 0.03)[i % 2], 2 * pi * i / 16
        pts.append((r * cos(a), 1.0 + r * sin(a)))
    flat(p, pts, BACK - 0.03, "spark")
    return p


def stove(p):
    box(p, (0.62, -0.006, 0.46), (0.52, 0.02, 0.44), "body-far")
    for x in (0.5, 0.74):
        disc(p, x, 0.5, 0.05, -0.022, "hot", 14, 0.7)
    q = Part("pot")
    flat(q, [(0.46, 0.7), (0.8, 0.7), (0.82, 0.93), (0.44, 0.93)], BACK - 0.004, "pot")
    bar(q, (0.41, 0.935), (0.85, 0.935), 0.03, BACK - 0.006, "pot-high")
    disc(q, 0.63, 0.975, 0.026, BACK - 0.006, "pot-high", 12)
    for x in (0.54, 0.63, 0.72):
        stroke(q, [(x + 0.02 * sin(i * 1.3), 1.04 + 0.045 * i) for i in range(6)], 0.014, BACK - 0.004, "steam")
    return q


def nerveboard(does):
    begin()
    asleep = does in ("under", "forgets")
    p = board()
    parts = [figure(asleep), thinking("brain", "brain")]
    if asleep:
        # They lie there with a wound on the leg; the hand comes down on that.
        leg = Part("leg")
        limb(leg, [(-0.08, 0.46), (0.3, 0.5), (0.62, 0.47)], 0.17, BACK - 0.004, "cloth")
        disc(leg, 0.4, 0.545, 0.052, BACK - 0.01, "wound", 14, 0.62)
        stroke(leg, [(0.4, 0.545), (0.16, 0.5), (-0.1, 0.52), SPINE[4]], 0.013, BACK - 0.012, "nerve")
        parts += [leg, arm([SHOULDER, (0.12, 0.84), (0.3, 0.98)])]
        for i in range(3):
            z = Part(f"sleep-{i}")
            s, x, h = 0.05 + 0.016 * i, 0.25 + 0.1 * i, 1.55 + 0.07 * i
            stroke(z, [(x, h + s), (x + s, h + s), (x, h), (x + s, h)], 0.013, BACK - 0.01, "sleep")
            parts.append(z)
    else:
        parts += [stove(p), arm([SHOULDER, ELBOW, HAND])]
    if does != "touch":
        lit = thinking("lit", "brain-lit")
        for i in range(9):
            a = (20 + 140 * i / 8) * pi / 180
            bar(lit, (-0.055 + 0.21 * cos(a), 1.52 + 0.21 * sin(a)), (-0.055 + 0.27 * cos(a), 1.52 + 0.27 * sin(a)), 0.016, BACK - 0.012, "brain-lit")
        parts.append(lit)
    parts.append(spark("spark"))
    kit_done = [p]
    measuring.done(f"nerveboard-{does}", kit_done, parts)


def namescroll():
    """The desk to write at, and a roll of paper that goes over its front and on along the floor. One line of names is one part, for each comes as the roll goes by."""
    begin()
    p = Part("desk")
    top = move(0, 0.12, 0.98) @ turned(14, "X")
    box(p, (0, 0, 0), (0.78, 0.46, 0.035), "oak", 0.008, top)
    for x in (-0.32, 0.32):
        box(p, (x, 0.14, 0.48), (0.06, 0.3, 0.92), "oak-deep", 0.008)
        box(p, (x, 0.12, 0.025), (0.09, 0.5, 0.05), "oak-deep", 0.008)
    box(p, (0, 0.2, 0.42), (0.6, 0.03, 0.12), "oak-deep")
    p.add(*tube([(-0.31, 0.3, 1.09), (0.31, 0.3, 1.09)], 0.035, 9), "paper")
    p.add(*lathe([(0.03, 0), (0.034, 0.03), (0.018, 0.045), (0.018, 0.055)], 10), "china-blue", move(0.33, 0.16, 1.015))
    w = 0.265
    rng = Random(186500)

    def strip(part, a, b, of="paper"):
        (ay, az), (by, bz) = a, b
        part.add([(-w, ay, az), (w, ay, az), (w, by, bz), (-w, by, bz)], [(0, 1, 2, 3)], of)

    def names(part, at, out, many, step):
        """Lines that look like names, each with its number before it: `at(t, x)` is where that is on the paper."""
        for k in range(many):
            t = out + step * k
            for x0, x1, wide in ((-0.235, -0.2 + 0.012 * rng.random(), 0.008), (-0.17, 0.02 + 0.2 * rng.random(), 0.012)):
                n = max(1, round((x1 - x0) / 0.045))
                line = [(x0 + (x1 - x0) * i / n, t + (0.008 if i % 2 else -0.006) * rng.uniform(0.5, 1.2)) for i in range(n + 1)]
                left = [at(q - wide / 2, x) for x, q in line]
                right = [at(q + wide / 2, x) for x, q in line]
                part.add(left + right, [(i, n + 1 + i, n + 2 + i, i + 1) for i in range(n)], "scrawl")

    sheet = Part("sheet")
    line = [(0.3, 1.071), (-0.1, 0.971), (-0.118, 0.955), (-0.122, 0.9), (-0.122, 0.09), (-0.14, 0.03), (-0.2, 0.012)]
    for a, b in zip(line, line[1:]):
        strip(sheet, b, a)
    names(sheet, lambda t, x: (x, 0.3 - t, 1.0725 - 0.25 * t), 0.1, 4, 0.072)
    names(sheet, lambda t, x: (x, -0.1245, 0.9 - t), 0.045, 10, 0.078)
    # (Two pieces, that take turns: nobody reads the names.)
    floor = []
    for i, name in enumerate(("even-0", "odd-0")):
        one = Part(name)
        strip(one, (-0.62, 0.012), (-0.2, 0.012))
        names(one, lambda t, x: (x, -0.2 - t, 0.0145), 0.045, 5, 0.08)
        floor.append(one)
    roll = Part("roll")
    roll.add(*tube([(-w, -0.26, 0.07), (w, -0.26, 0.07)], 0.058, 12), "paper")
    for s in (-1, 1):
        for r in (0.045, 0.03, 0.015):
            roll.add(*tube([(s * (w + 0.001), -0.26 + r * cos(q * pi / 5), 0.07 + r * sin(q * pi / 5)) for q in range(10)], 0.0028, 3, True), "linen-deep")
    measuring.done("namescroll", [p, sheet, *floor, roll], more=[(name, [move(0, -0.42 * (2 * i + k), 0) for i in range(5)]) for k, name in enumerate(("even", "odd"))])


def built(name):
    what, _, of = name.partition("-")
    if what == "toothdish":
        return toothdish(1 if of == "one" else 7)
    if name == "tierseats-nobody":
        return tierseats()
    if what in ("nerveboard", "sickbed"):
        return globals()[what](of)
    globals()[name]()
