"""The telephone of an office: its body with keys, a small screen and two rests (`deskphone`), and what lies on those and is
taken up (`receiver`). The cord between them is drawn as they go: src/props/modelled/cord.ts. Millimetres."""
from math import atan2, degrees

import kit
from kit import boxy, rings, rounded
from phones import FINISH, Part, shift, turn

SHELL, DARK, KEYS, PRINT = "enamel-white", "seal", "slate", "shell"
# How high the receiver lies on its rests, and how far they are to either side of its middle: src/props/modelled/desk.ts has both.
REST = 52
AWAY = 78
# From where the keys are lowest to where they are highest, from the side: y, z.
LOW, HIGH = (-150, 24), (-36, 57)


def told(name, parts):
    kit.STUFFS.update({key: (rgb, metal) for key, (rgb, metal, _) in FINISH.items()})
    objects = [part.built() for part in parts]
    kit.opened(objects, far=0.03, least=0.62, steps=12)
    kit.mixed(objects)
    kit.told(name, objects, name)


def key(p, at, w, h, of=KEYS, up=4.2):
    """A cap with its edge taken off; nobody sees what it stands on."""
    p.add(*boxy([(0, w, h), (up - 1, w, h), (up, w - 2, h - 2)], 2.2, 1, False), of, at)


def bar(p, at, w, h, of, to):
    """Something printed, so small that nobody sees its corners."""
    x, y, z = at
    p.add([(x + a * w / 2, y + b * h / 2, z) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 1, 2, 3)], of, to)


def deskphone():
    """Whoever uses it sits before -y as it is made here, and it is turned round at the end: they are on the side of +y."""
    kit.fresh()
    p = Part("still", turn("Z", 180))
    side = [(-150, 3), (-155, 8), (-154.5, 19), LOW, HIGH, (-31, 57), (-28, 42), (35, 42), (39, 50), (43, 50), (45, 45), (45, 3)]
    middle = (-55, 26)
    ends = [(-105, 0.965), (-101, 1), (101, 1), (105, 0.965)]
    p.add(*rings([[(x, middle[0] + (y - middle[0]) * much, middle[1] + (z - middle[1]) * much) for y, z in side[::-1]] for x, much in ends]), SHELL)
    for x in (-82, 82):
        for y in (-132, 26):
            p.add(*boxy([(0, 16, 16), (5, 16, 16)], 5, 1), DARK, shift(x, y, 0))
    # What it lies on: a soft pad, and a cheek behind it. The edge over the keys is the one before it.
    for x in (-AWAY, AWAY):
        p.add(*boxy([(0, 52, 57), (REST - 43, 48, 55)], 6, 2, False), SHELL, shift(x, 2, 41))
        p.add(*boxy([(0, 38, 36), (1.4, 36, 34)], 9, 2, False), DARK, shift(x, 0, REST - 2))
        p.add(*boxy([(0, 48, 8), (15, 44, 7), (18, 40, 4)], 3, 1, False), SHELL, shift(x, 31, 44))
    key(p, shift(AWAY, -6, REST - 1), 7, 10, SHELL, 5)
    # All that one presses is on the slope.
    (y, z), (b, c) = LOW, HIGH
    deck = shift(0, (y + b) / 2, (z + c) / 2) @ turn("X", degrees(atan2(c - z, b - y)))
    p.add(*boxy([(0, 199, 112), (1, 197, 110)], 6, 2, False), "enamel-grey", deck)
    screen = deck @ shift(-16, 41, 0.6)
    p.add(*boxy([(0, 122, 26), (4.4, 120, 24)], 4, 2, False), DARK, screen)
    p.dash((0, 0, 4.8), 108, 16, "lcd", screen, 1.5)
    # (No words, and no hour: lines, as of somebody's name and number.)
    for x, up, long in ((-34, 3.4, 30), (-8, 3.4, 14), (-37, -3.4, 24), (-14, -3.4, 14), (4, -3.4, 14), (40, 0, 9)):
        bar(p, (x, up, 5.1), long, 3, "seal", screen)
    pad = deck @ shift(-16, -14, 0.8)
    for i, digit in enumerate("123456789*0#"):
        at = pad @ shift(26 * (i % 3 - 1), 17.6 * (1.5 - i // 3), 0)
        key(p, at, 21.5, 13.6)
        p.mark((0, 0, 4.5), digit, 4.4 if digit == "*" else 8.2, PRINT, at, bends=2)
    # The lines that somebody may be on, each with a lamp, and what else there is to press.
    for i in range(4):
        at = deck @ shift(69, 12.4 - 17.6 * i, 0.8)
        key(p, at, 42, 13.6, "enamel-white")
        bar(p, (-14, 0, 4.5), 6, 4, ("lantern", "enamel-green", "enamel-shade", "enamel-shade")[i], at)
        bar(p, (5, 0, 4.5), 20, 2, "enamel-shade", at)
    for i in range(4):
        key(p, deck @ shift(-78, 12.4 - 17.6 * i, 0.8), 24, 13.6, ("lacquer-red", "enamel-shade", "enamel-shade", "enamel-shade")[i])
    lamp = deck @ shift(71, 41, 0.8)
    key(p, lamp, 38, 9, "lantern", 5.5)
    # Where the cord goes in, on the side of the hand that takes it up, and on its back where the wall's does.
    p.add(*boxy([(0, 13, 11), (3, 13, 11)], 2, 1, False), DARK, shift(103, 8, 22) @ turn("Y", 90))
    p.add(*boxy([(0, 24, 12), (2, 24, 12)], 2, 1, False), DARK, shift(-40, 44, 20) @ turn("X", -90))
    back = shift(48, 45.2, 24) @ turn("Z", 180) @ turn("X", 90)
    for i in range(5):
        bar(p, (9 * (i - 2), 0, 0), 4, 24, "enamel-shade", back)
    told("deskphone", [p])


def receiver():
    """It lies on its two ends; the ear's is on the side of +x, to the left of whoever sits there."""
    kit.fresh()
    p = Part("still", smooth=50)
    half = [(0, 19, 41, 34), (34, 18.5, 40.5, 34.5), (50, 15.5, 39.5, 37), (59, 7, 38.5, 42), (64, 1.4, 38, 44.5),
            (70, 0, 37, 46), (86, 0, 33.5, 46), (93, 1.2, 30.5, 43), (98, 5, 26, 37), (100, 10, 21, 28)]
    sections = [(-x, a, b, w) for x, a, b, w in half[:0:-1]] + half
    p.add(*rings([[(x, y, z + (a + b) / 2) for y, z in rounded(w, b - a, (b - a) * 0.36, 2)] for x, a, b, w in sections]), SHELL)
    down = turn("X", 180)
    for x in (-AWAY, AWAY):
        p.add(*boxy([(0, 27, 33), (0.7, 26, 32)], 8, 2, False), DARK, shift(x, 0, 0.6) @ down)
    # A strip along its back, and where the cord goes in at the mouth's end.
    p.add(*boxy([(0, 92, 13), (0.7, 91, 12)], 5, 2, False), "enamel-grey", shift(0, 0, 40.6))
    p.add(*boxy([(0, 11, 10), (7, 10, 9)], 3, 1, False), DARK, shift(-96, 0, 13) @ turn("Y", -90))
    told("receiver", [p])
