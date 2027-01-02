"""The pendulums of the tale of the Earth that turns: a brass ball on two metres of wire under a low ceiling (`pendulum`), and
the end of it, large, as it comes to whoever is at the pin (`pendulumtip`); a small one on a table that can be turned under it, with
somebody of wood who stands on that (`turntable`); and the one of a great hall, over a ring with sand on it
(`greatpendulum`), and a piece of that ring with the ball that comes there (`sandring`). src/props/modelled/earth.ts says
when what goes."""
import math

from mathutils import Matrix, Vector

import kit
from kit import Part, ball, block, lathe, tube
from maternity import again


def strip(part, a, b, wide, z, of):
    """A line drawn on what lies flat, from one place to another."""
    a, b = Vector((*a, z)), Vector((*b, z))
    side = Vector((-(b - a).y, (b - a).x, 0)).normalized() * wide / 2
    part.add([a - side, b - side, b + side, a + side], [(0, 1, 2, 3)], of)


def around(part, inner, outer, low, high, of, n=48):
    """A flat ring that lies on what is under it."""
    loops = [[(r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), z) for i in range(n)] for r, z in ((outer, low), (outer, high), (inner, high), (inner, low))]
    part.add(*kit.rings(loops, False, False), of)


def lit(name, at, big=1.0):
    """A flame, round low down and drawn out to a point."""
    part = Part(name)
    drop = [(0.0030, 0.002), (0.0088, 0.012), (0.0104, 0.022), (0.0086, 0.036), (0.0048, 0.054), (0.0006, 0.078)]
    part.add(*lathe(drop, 7), "glow-lit", Matrix.Translation(at) @ Matrix.Scale(big, 4))
    return part


def done(name, parts, plain=(), far=0.08, least=0.62, angle=40):
    """`plain`: what is not darker anywhere, as what is drawn on something."""
    objects = [it.built(angle) for it in parts]
    flat = [it.built(100) for it in plain]
    kit.opened(objects, far=far, least=least, steps=4)
    kit.opened(flat, far=0.001, least=1.0)
    kit.mixed(objects + flat, apart="glow-")
    return objects + flat


# --- under a ceiling of 2.45 metres: from how high it hangs, how long it is, and how far aside it is held ---
HUNG, LONG, HELD = 2.31, 1.99, math.radians(9)
# Where the candle comes to burn under the thread, how high it is, and how far aside and back it waits for that.
WICK, LOW, WAITS = 0.50, 0.265, (0.11, 0.09)
# How low its point is as it is held there, and how far aside.
TIP = LONG + 0.104
ASIDE, OVER = TIP * math.sin(HELD), HUNG - TIP * math.cos(HELD)
# So many times as large it is from near.
LARGE = 2.2


def hanging(high, n=18, wire=0.0032):
    """The ball, which ends in a point, on its wire up to there."""
    bob, z = Part("bob"), HUNG - LONG
    bob.add(*tube([(0, 0, z + 0.055), (0, 0, high)], wire, 5), "steel")
    bob.add(*ball(0.062, (0, 0, z), n=n, m=n * 5 // 8), "brass")
    bob.add(*lathe([(0.011, z + 0.056), (0.011, z + 0.074), (0.005, z + 0.082)], 10), "gold-deep")
    bob.add(*lathe([(0.0015, z - 0.104), (0.009, z - 0.056)], 9), "steel")
    return bob


def pointer(pin, at):
    """A pin on the floor that the point goes by."""
    pin.add(*lathe([(0.030, 0), (0.030, 0.008), (0.006, 0.014), (0.004, OVER - 0.022), (0.0012, OVER + 0.004)], 12), "iron", Matrix.Translation(at))


def pendulum():
    kit.fresh()
    mark, pin, thread, still, lid = (Part(it) for it in ("mark", "pin", "thread", "still", "lid"))
    # What it hangs from is let into the ceiling.
    still.add(*block((0.56, 0.34, 0.08), (0, 0, 2.41), 0.010), "walnut")
    still.add(*block((0.22, 0.16, 0.030), (0, 0, 2.356), 0.004), "iron")
    still.add(*lathe([(0.010, 2.290), (0.022, 2.302), (0.022, 2.342)], 10), "iron")
    # A line on the floor along which it is let go, and a pin that its point goes by there.
    strip(mark, (-0.70, 0), (0.70, 0), 0.012, 0.004, "enamel-cream")
    for s in (-1, 1):
        strip(mark, (s * 0.345, -0.06), (s * 0.345, 0.06), 0.008, 0.004, "enamel-cream")
    pointer(pin, (ASIDE + 0.012, 0, 0))
    # The thread that holds it aside until it is burned through, and what that is tied to.
    at = Vector((LONG * math.sin(HELD), 0, HUNG - LONG * math.cos(HELD)))
    pin.add(*lathe([(0.055, 0), (0.055, 0.014), (0.010, 0.022), (0.010, at.z + 0.03), (0.016, at.z + 0.036), (0.016, at.z + 0.05)], 10), "iron", Matrix.Translation((0.79, 0, 0)))
    thread.add(*tube([at + Vector((0.050, 0, 0)), Vector((0.785, 0, at.z))], 0.0036, 4), "paper")
    thread.add(*kit.rings([[at + Vector((dx, 0.0645 * math.cos(2 * math.pi * i / 14), 0.0645 * math.sin(2 * math.pi * i / 14))) for i in range(14)] for dx in (-0.003, 0.003)], False, False), "paper")
    # A candle in its stick, which somebody moves under that.
    to = Matrix.Translation((WICK + WAITS[0], WAITS[1], 0))
    lid.add(*lathe([(0.052, 0.002), (0.054, 0.010), (0.018, 0.018), (0.0125, 0.034), (0.0125, 0.122), (0.024, 0.132), (0.024, 0.140), (0.012, 0.142)], 12), "gold-deep", to)
    lid.add(*lathe([(0.0125, 0.138), (0.0115, LOW - 0.006), (0.0040, LOW - 0.001)], 9), "bone", to)
    lid.add(*lathe([(0.0016, LOW - 0.002), (0.0012, LOW + 0.010)], 4), "ink", to)
    fire = lit("fire", (WICK + WAITS[0], WAITS[1], LOW - 0.001), 1.0)
    # What holds the board where the ceiling is higher than it, or there is none: a rod up from it. It is but a stub here,
    # which src/props/modelled/plans.ts draws out; in a room no higher than the board it is all over the ceiling.
    rod = Part("rod")
    # (Open at both ends: the line drawn round a thing would be drawn out below an end as the rod is.)
    rod.add(*lathe([(0.022, 2.440), (0.022, 2.450)], 8, False, False), "iron")
    kit.told("pendulum", done("pendulum", [hanging(HUNG - 0.01), pin, still, lid], [mark, thread, fire, rod]), "pendulum")


def pendulumtip():
    """Its end as whoever is at the pin sees it, which is in the middle: it swings away from them, and comes back."""
    kit.fresh()
    mark, pin, bob = Part("mark"), Part("pin"), hanging(1.3 / LARGE, 32, 0.0016)
    back = Matrix.Translation((0, ASIDE + 0.012, 0))
    strip(mark, (0, -0.06), (0, 1.02), 0.012, 0.003, "enamel-cream")
    pointer(pin, (0, 0, 0))
    built = done("pendulumtip", [bob, pin], [mark])
    for it in built:
        if it.name == "bob":
            it.data.transform(back)
        it.data.transform(Matrix.Scale(LARGE, 4))
    kit.told("pendulumtip", built, "pendulumtip")


# --- on a table that turns ---
TOP, WIDE = 0.78, 0.42


def turntable():
    kit.fresh()
    still, top, bob = Part("still"), Part("top"), Part("bob")
    still.add(*lathe([(0.24, 0), (0.24, 0.02), (0.10, 0.05), (0.035, 0.11), (0.030, 0.30), (0.052, 0.42), (0.030, 0.55), (0.036, 0.68), (0.13, TOP - 0.035)], 14), "walnut")
    top.add(*lathe([(WIDE - 0.02, TOP - 0.034), (WIDE, TOP - 0.024), (WIDE, TOP - 0.006), (WIDE - 0.006, TOP)], 36), "pine")
    top.add(*lathe([(0.262, TOP), (0.262, TOP + 0.006)], 36, False), "enamel-cream")
    for i in range(6):
        a = math.pi * i / 6
        strip(top, (-0.25 * math.cos(a), -0.25 * math.sin(a)), (0.25 * math.cos(a), 0.25 * math.sin(a)), 0.012 if i == 0 else 0.005, TOP + 0.0075, "lacquer-red" if i == 0 else "ink")
    # What it hangs from goes round with the table: two posts and a bow over them.
    high, turn = TOP + 0.60, Matrix.Rotation(math.radians(62), 4, "Z")
    bow = [(-0.33, 0, TOP - 0.004), (-0.33, 0, high - 0.10), (-0.29, 0, high - 0.02), (-0.20, 0, high), (0.20, 0, high), (0.29, 0, high - 0.02), (0.33, 0, high - 0.10), (0.33, 0, TOP - 0.004)]
    top.add(*tube(bow, 0.011, 7), "iron", turn)
    top.add(*lathe([(0.016, high - 0.028), (0.016, high + 0.012)], 8), "brass")
    # Somebody of wood, who goes round with it and watches.
    to = Matrix.Rotation(math.radians(214), 4, "Z") @ Matrix.Translation((0.365, 0, TOP))
    top.add(*lathe([(0.026, 0), (0.027, 0.012), (0.016, 0.055), (0.009, 0.066)], 10), "enamel-teal", to)
    top.add(*ball(0.0175, (0, 0, 0.082), n=9, m=6), "bone", to)
    top.add(*lathe([(0.0185, 0.086), (0.0185, 0.090), (0.012, 0.0915), (0.011, 0.105)], 9), "walnut", to)
    bob.add(*tube([(0, 0, TOP + 0.085), (0, 0, high - 0.02)], 0.0026, 4), "ink")
    bob.add(*ball(0.031, (0, 0, TOP + 0.062), n=14, m=8), "lead-deep")
    kit.told("turntable", done("turntable", [still, top, bob], far=0.06), "turntable")


# --- in a great hall ---
INNER, OUTER, RIM = 1.80, 2.00, 0.30
# How far it swings, how high its ball is, and what it hangs from: far over the roof of any stage.
SWINGS, BALL, FROM, SEEN = 1.90, 0.50, 67.0, 4.88
# Heaps of sand to each side, and degrees from one to the next.
HEAPS, STEP = 16, 3.0


def sand():
    """One heap of a bank of wet sand along the ring (x): its ends lie under those of the next ones, so that all of them are one."""
    heap = Part("heap-0")
    across = [(0.074, -0.004), (0.049, 0.030), (0.016, 0.057), (-0.018, 0.055), (-0.050, 0.028), (-0.074, -0.004)]
    along = [(-0.082, 0.12), (-0.050, 0.90), (-0.008, 1.04), (0.050, 0.90), (0.082, 0.12)]
    heap.add(*kit.rings([[(x, y, max(z, 0) * high + min(z, 0)) for y, z in across] for x, high in along], True, True), "sand")
    return heap


def banked(at, turned, i):
    """Where a heap lies, its length along the ring there. (Every other one the other way round: no two beside each other are alike.)"""
    return Matrix.Translation(at) @ Matrix.Rotation(turned + math.pi * (i % 2), 4, "Z")


def weight(z, high):
    """The ball of the great one, with its wire up to there."""
    bob = Part("bob")
    bob.add(*tube([(0, 0, z + 0.09), (0, 0, high)], 0.0055 if high > 2 else 0.0035, 5), "steel")
    bob.add(*ball(0.105, (0, 0, z), n=16, m=10), "brass")
    bob.add(*lathe([(0.018, z + 0.098), (0.018, z + 0.128), (0.007, z + 0.142)], 9), "gold-deep")
    bob.add(*lathe([(0.002, RIM + 0.018), (0.014, z - 0.098)], 8), "steel")
    return bob


def sandring():
    """The piece of the ring to which the ball comes: the middle of all of it is far back, and it is seen from outside."""
    kit.fresh()
    still, marks, bob = Part("still"), Part("marks"), weight(BALL, 0.99)
    n, wide = 14, math.radians(22)
    loops = [[(r * math.sin(a), 1.90 - r * math.cos(a), z) for r, z in ((INNER, 0), (INNER, RIM), (OUTER, RIM), (OUTER, 0))] for a in (wide * (2 * i / n - 1) for i in range(n + 1))]
    still.add(*kit.rings(loops, True, True), "pine")
    for i in range(-7, 8):
        a = math.radians(i * 3)
        long = 0.050 if i % 5 == 0 else 0.030
        strip(marks, ((OUTER - 0.004) * math.sin(a), 1.90 - (OUTER - 0.004) * math.cos(a)), ((OUTER - long) * math.sin(a), 1.90 - (OUTER - long) * math.cos(a)), 0.006, RIM + 0.0015, "ink")
    built = done("sandring", [still, bob, sand()], [marks], far=0.10)
    first = next(it for it in built if it.name == "heap-0")
    # (From the left to the right, as its reaches go the other way: ./earth.ts.)
    for i in range(9):
        a = math.radians((i - 4) * STEP)
        to = banked((1.90 * math.sin(a), 1.90 - 1.90 * math.cos(a), RIM), a, i)
        if i == 0:
            first.matrix_world = to
        else:
            again(f"heap-{i}", first, to)
    kit.told("sandring", built, "sandring")


def greatpendulum():
    kit.fresh()
    still, arrows, post, thread = (Part(it) for it in ("still", "arrows", "post", "thread"))
    bob = weight(BALL, SEEN)
    # (The boards in it, on which the arrows are.)
    still.add(*lathe([(INNER + 0.01, 0.006), (0.002, 0.006)], 36, False, False), "stone")
    around(still, INNER, OUTER, 0, RIM, "pine", 36)
    for i in range(36):
        a = math.radians(i * 10)
        c, s = math.cos(a), math.sin(a)
        strip(arrows, ((INNER + 0.02) * c, (INNER + 0.02) * s), ((INNER + (0.13 if i % 3 == 0 else 0.08)) * c, (INNER + (0.13 if i % 3 == 0 else 0.08)) * s), 0.016, RIM + 0.003, "ink")
    # The small table in the middle of it, with lines across.
    still.add(*lathe([(0.10, 0), (0.05, 0.05), (0.05, 0.24), (0.40, 0.262), (0.42, 0.27), (0.42, RIM)], 16, False), "enamel-cream")
    for i in range(6):
        a = math.pi * i / 6
        strip(arrows, (-0.40 * math.cos(a), -0.40 * math.sin(a)), (0.40 * math.cos(a), 0.40 * math.sin(a)), 0.012, RIM + 0.003, "ink")
    # Arrows on the floor, the way in which the Earth goes there: against the clock, from above.
    for k in range(3):
        from_, n = 2 * math.pi * k / 3 + 0.35, 8
        line = [from_ + 1.05 * i / n for i in range(n + 1)]
        places = [(r * math.cos(a), r * math.sin(a), 0.012) for a in line for r in (1.06, 1.15)]
        arrows.add(places, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n)], "enamel-rust")
        tip = line[-1] + 0.20
        arrows.add([(0.94 * math.cos(line[-1]), 0.94 * math.sin(line[-1]), 0.012), (1.27 * math.cos(line[-1]), 1.27 * math.sin(line[-1]), 0.012), (1.105 * math.cos(tip), 1.105 * math.sin(tip), 0.012)], [(0, 1, 2)], "enamel-rust")
    # What it is tied to, and the thread that is burned.
    post.add(*lathe([(0.07, 0), (0.07, 0.02), (0.014, 0.03), (0.014, BALL + 0.05), (0.024, BALL + 0.06), (0.024, BALL + 0.08)], 7), "ink", Matrix.Translation((2.32, 0, 0)))
    thread.add(*tube([(SWINGS + 0.09, 0, BALL), (2.31, 0, BALL)], 0.0055, 4), "paper")
    thread.add(*kit.rings([[(SWINGS + dx, 0.109 * math.cos(2 * math.pi * i / 12), BALL + 0.109 * math.sin(2 * math.pi * i / 12)) for i in range(12)] for dx in (-0.005, 0.005)], False, False), "paper")
    # A candle under that, on an arm.
    post.add(*tube([(2.32, 0, 0.300), (2.13, 0, 0.300)], 0.008, 6), "ink")
    post.add(*lathe([(0.014, 0.304), (0.013, 0.420), (0.002, 0.422)], 8), "bone", Matrix.Translation((2.13, 0, 0)))
    fire = lit("fire", (2.13, 0, 0.415), 1.4)
    heap = sand()
    built = done("greatpendulum", [still, bob, post, heap], [arrows, thread, fire], far=0.12)
    heap = next(it for it in built if it.name == "heap-0")
    for i in range(2 * HEAPS):
        # (With the clock from above, from a little before where it swings first.)
        a = -math.radians((i % HEAPS - 1) * STEP) + (math.pi if i >= HEAPS else 0)
        to = banked((SWINGS * math.cos(a), SWINGS * math.sin(a), RIM), a + math.pi / 2, i)
        if i == 0:
            heap.matrix_world = to
        else:
            again(f"heap-{i}", heap, to)
    kit.told("greatpendulum", built, "greatpendulum")
