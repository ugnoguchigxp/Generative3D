"""Two round dials with hands that go and marks on their rims, alike on purpose: the one that shows how fast an aeroplane
flies, for its panel, with four marks that slide on it (`airspeed`); and a clock for a desk, with a strip of tape stuck to its
rim at three (`deskclock`). With them the card that those marks are set by (`speedcard`). All that goes is made as it stands at the top: src/props/modelled/dials.ts turns it."""
import math

from mathutils import Matrix

import kit
from kit import Part, block, lathe

RIM = 0.1
# What stands out over the rim, and with it how high the middle is.
OVER = 0.016
# The same of the one in a panel, whose square front hides what is behind it there.
HOUSED = 0.132
# Degrees with the clock from the top at which so many knots stand: closer together the faster it is. dials.ts has the same.
KNOTS = [(60, 20), (100, 68), (120, 102), (140, 134), (160, 163), (180, 188), (200, 210), (250, 250), (300, 284), (350, 311), (400, 334)]
# The strokes of a digit, as on a pocket calculator (./calculator.py).
STROKES = {"0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "6": "afgecd", "7": "abc", "8": "abcdefg", "9": "abcdfg"}


def turned(knots):
    for (a, x), (b, y) in zip(KNOTS, KNOTS[1:]):
        if knots <= b:
            return math.radians(x + (y - x) * (knots - a) / (b - a))


class Face:
    """Upright, its middle so high, with something written on it."""

    def __init__(self, middle, ink, leans=0):
        kit.fresh()
        # What lies flat on the face is made lying down, and stood up: -y looks at those who watch.
        self.face = Matrix.Translation((0, 0, middle)) @ Matrix.Rotation(math.pi / 2 - leans, 4, "X")
        self.ink = ink
        self.still = Part("still")
        self.parts = [self.still]

    def written(self, words, x, y, high, up=0.0088, ink=None):
        """Numbers, from the middle of the first digit on; they stand out so far."""
        thick, wide = high * 0.16, high * 0.5
        for i, digit in enumerate(words):
            for stroke in STROKES[digit]:
                if stroke in "agd":
                    size, at = (wide + thick, thick), (x, y + {"a": 1, "g": 0, "d": -1}[stroke] * high / 2)
                else:
                    side, half = {"b": (1, 1), "c": (1, -1), "e": (-1, -1), "f": (-1, 1)}[stroke]
                    size, at = (thick, high / 2 + thick), (x + side * wide / 2, y + half * high / 4)
                self.still.add(*block((*size, 0.0012), (*at, up)), ink or self.ink, self.face)
            x += wide * 1.42

    def told(self, name):
        objects = [part.built(40) for part in self.parts]
        kit.opened(objects, far=0.03, least=0.66)
        kit.told(name, objects, name)


class Dial(Face):
    def __init__(self, middle, case, face, ink):
        super().__init__(middle, ink)
        still = self.still
        rows = [(RIM - 0.016, -0.034), (RIM - 0.002, -0.026), (RIM, 0.010), (RIM - 0.004, 0.016), (RIM - 0.013, 0.016), (RIM - 0.016, 0.008)]
        still.add(*lathe(rows, 40, True, False), case, self.face)
        still.add(*lathe([(RIM - 0.016, 0.0078), (RIM - 0.018, 0.0080)], 40, False, True), face, self.face)

    def at(self, angle):
        return self.face @ Matrix.Rotation(-angle, 4, "Z")

    def tick(self, angle, long, wide):
        self.still.add(*block((wide, long, 0.0012), (0, RIM - 0.019 - long / 2, 0.0088)), self.ink, self.at(angle))

    def number(self, words, angle, far, high):
        """Upright, its middle so far from that of the dial."""
        wide = high * 0.5
        self.written(words, far * math.sin(angle) - (len(words) - 1) * wide * 0.71, far * math.cos(angle), high)

    def flat(self, name, outline, low, high, of):
        """A part of its own, cut out of a sheet, that lies on the dial as at the top."""
        part = Part(name)
        n = len(outline)
        places = [(x, y, z) for z in (low, high) for x, y in outline]
        faces = [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n)), *((i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n))]
        part.add(places, faces, of, self.face)
        self.parts.append(part)

    def hand(self, name, long, wide, low, of):
        self.flat(name, [(-wide, -0.018), (wide, -0.018), (wide * 0.8, long * 0.8), (0, long), (-wide * 0.8, long * 0.8)], low, low + 0.0016, of)


def airspeed():
    dial = Dial(HOUSED, "enamel-grey", "ink", "glow-pale")
    for knots, _ in KNOTS:
        dial.tick(turned(knots), 0.013, 0.0036)
    for knots in (*range(70, 200, 10), 225, 275, 325, 375):
        if knots not in dict(KNOTS):
            dial.tick(turned(knots), 0.007, 0.0020)
    for knots in (100, 150, 200, 300, 400):
        dial.number(str(knots), turned(knots), 0.053, 0.0125)
    dial.still.add(*lathe([(0.012, 0.008), (0.012, 0.0145), (0.008, 0.017)], 16, False, True), "steel", dial.face)
    # What it is built into, deep enough to be in a panel that leans away from whoever looks at it.
    dial.still.add(*block((2 * HOUSED, 0.092, 2 * HOUSED), (0, 0.056, HOUSED), 0.006), "cloth-dark")
    for x in (-1, 1):
        for y in (-1, 1):
            dial.still.add(*lathe([(0.0075, -0.012), (0.0075, -0.0075), (0.005, -0.006)], 10, False, True), "steel", dial.face @ Matrix.Translation((x * 0.114, y * 0.114, 0)))
    dial.hand("needle", 0.079, 0.0042, 0.0115, "glow-pale")
    # They stand out over the rim, so that one sees them against what is behind. The one for the last of the way is of another colour.
    for i in range(4):
        w = 0.0098 if i == 0 else 0.0078
        outline = [(-w, RIM + OVER), (-w, RIM - 0.010), (0, RIM - 0.026), (w, RIM - 0.010), (w, RIM + OVER)]
        dial.flat(f"mark-{i}", outline, 0.0125, 0.0225, "glow-red" if i == 0 else "glow-pale")
    dial.told("airspeed")


def speedcard():
    """What an aeroplane weighs, and the speeds that go with that: the last one is framed, as the last mark is red."""
    high, wide, leans = 0.150, 0.118, math.radians(12)
    card = Face(0.008 + high / 2 * math.cos(leans), "ink", leans)
    # (It looks back at whoever stands before it.)
    round_ = Matrix.Rotation(math.pi, 4, "Z")
    card.face = round_ @ card.face
    still = card.still
    still.add(*block((wide, high, 0.0016), (0, 0, 0)), "enamel-cream", card.face)
    still.add(*block((wide + 0.010, high * 0.96, 0.004), (0, -0.003, -0.003), 0.001), "cloth-dark", card.face)
    card.written("122000", -0.039, 0.053, 0.021, 0.0012)
    still.add(*block((0.098, 0.0022, 0.0012), (0, 0.036, 0.0012)), "ink", card.face)
    for i, knots in enumerate(("227", "177", "152", "132")):
        y = 0.019 - i * 0.0255
        card.written(knots, -0.0105 if i < 3 else -0.0115, y, 0.0165 if i < 3 else 0.0185, 0.0012, "ink" if i < 3 else "lacquer-red")
    y = 0.019 - 3 * 0.0255
    for size, at in (((0.066, 0.002), (0, y + 0.0145)), ((0.066, 0.002), (0, y - 0.0145)), ((0.002, 0.031), (0.033, y)), ((0.002, 0.031), (-0.033, y))):
        still.add(*block((*size, 0.0012), (*at, 0.0012)), "lacquer-red", card.face)
    # What it stands in.
    still.add(*block((0.080, 0.062, 0.012), (0, 0.010, 0.006), 0.003), "cloth-dark", round_)
    card.told("speedcard")


def deskclock():
    dial = Dial(RIM + OVER, "walnut", "enamel-cream", "ink")
    for hour in range(12):
        dial.tick(math.radians(hour * 30), 0.013 if hour % 3 == 0 else 0.008, 0.0040 if hour % 3 == 0 else 0.0026)
    for words, hour in (("3", 3), ("6", 6), ("9", 9)):
        dial.number(words, math.radians(hour * 30), 0.055, 0.0155)
    # Twelve is set by what is drawn of it: a one is only the stroke at the right of its place, and would grow into the two.
    high = 0.0155
    dial.written("1", -0.705 * high, 0.055, high)
    dial.written("2", 0.205 * high, 0.055, high)
    # What it stands on.
    dial.still.add(*block((0.100, 0.052, 0.020), (0, 0.006, 0.010), 0.004), "walnut")
    dial.still.add(*lathe([(0.008, 0.008), (0.008, 0.0165), (0.005, 0.018)], 14, False, True), "brass", dial.face)
    dial.hand("hour", 0.046, 0.0048, 0.0105, "ink")
    dial.hand("minute", 0.074, 0.0034, 0.0130, "ink")
    # A strip of tape, stuck on over the rim where the mark of the other one is.
    dial.flat("tape", [(-0.0088, RIM + OVER), (0.0088, RIM + OVER), (0.0088, RIM - 0.024), (-0.0088, RIM - 0.024)][::-1], 0.0100, 0.0178, "lantern")
    dial.told("deskclock")
