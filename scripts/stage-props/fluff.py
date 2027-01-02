"""What the tale of the fluff has: the robot that is to lay a mat of fluff on a battery (`fluffbot`), such a mat by itself (`fluff`),
the line that both are on (`packline`), and what else was made better there before anybody asked what it was for: a bolt (`packbolt`),
glue (`packglue`), a hole and its plate (`packhole`), prongs and their caps (`packplug`, `capbin`),
other robots (`idlebot`), the wall that these went out through (`wallhole`), and the foot of a ship of steel (`steelship`).
All of it is plain on purpose, and like no make of robot. src/props/modelled/fluffline.ts says when what goes."""
import math

from mathutils import Matrix, Vector

import kit
from kit import Part, ball, block, lathe, rings, tube
from maternity import again
from measuring import disc, flat, move, stroke, turned

STUFFS = {
    "arm": (0.45, 0.54, 0.62), "arm-deep": (0.28, 0.35, 0.43), "arm-pale": (0.66, 0.71, 0.74),
    "pack": (0.40, 0.43, 0.46), "pack-lid": (0.53, 0.56, 0.58), "pack-rib": (0.33, 0.36, 0.39),
    "frame": (0.27, 0.29, 0.32), "belt": (0.21, 0.22, 0.25), "warning": (0.76, 0.62, 0.34),
    "plug": (0.80, 0.52, 0.28), "wool": (0.93, 0.92, 0.88), "wool-deep": (0.80, 0.79, 0.75),
    "glue": (0.82, 0.68, 0.38), "cap": (0.78, 0.40, 0.32), "cap-deep": (0.50, 0.25, 0.21), "rod": (0.80, 0.74, 0.60),
    "spray": (0.88, 0.48, 0.22), "bot": (0.62, 0.61, 0.48), "bot-deep": (0.42, 0.41, 0.33),
    "body": (0.56, 0.65, 0.68), "body-in": (0.40, 0.46, 0.49), "tyre": (0.20, 0.20, 0.22),
    "dark": (0.10, 0.11, 0.13), "wall": (0.84, 0.83, 0.79), "wall-cut": (0.60, 0.57, 0.51),
    "ship": (0.72, 0.74, 0.76), "ship-seam": (0.55, 0.57, 0.60), "ship-dark": (0.30, 0.32, 0.36), "dust": (0.78, 0.74, 0.66),
    "glow-lit": (0.62, 0.90, 0.80), "glow-red": (0.86, 0.30, 0.22), "glow-pale": (0.98, 0.84, 0.52),
    "glow-day": (0.88, 0.88, 0.80), "glow-land": (0.78, 0.66, 0.48), "glow-hill": (0.62, 0.56, 0.54), "glow-slate": (0.44, 0.76, 0.90),
}


def start():
    kit.fresh()
    kit.STUFFS.update({name: (rgb, 0.0) for name, rgb in STUFFS.items()})


def done(name, solid, lights=(), more=(), far=0.16, least=0.6, back=0.0):
    """`lights`: what gives its own light. `more`: (part, places): a part that is there more than once, the first of it where it was made. `back`: metres that all of it stands behind where it is put."""
    for part in (*solid, *lights):
        part.places = [p + Vector((0, back, 0)) for p in part.places]
    objects, bright = [it.built(38) for it in solid], [it.built(100) for it in lights]
    kit.opened(objects, far=far, least=least, steps=4)
    kit.opened(bright, far=0.001, rays=1, least=1.0)
    kit.mixed(objects, apart="glow-")
    byname = {it.name: it for it in objects}
    twice = [again(other, byname[first], Matrix.Translation(to)) for first, places in more for other, to in places]
    kit.told(name, objects + bright + twice, name)


def box(part, size, at, of, bevel=0.0):
    part.add(*block(size, at, bevel), of)


def drum(part, at, r, wide, of, n=12):
    """Its axis goes to whoever looks; its back is open."""
    part.add(*lathe([(r, -wide / 2), (r, wide / 2 - 0.012), (r - 0.012, wide / 2)], n, False), of, move(*at) @ turned(90, "X"))


def beam(part, a, b, wide, deep, of):
    """A limb with flat sides from one joint to the next; (wide, deep) at each end."""
    a, b = Vector(a), Vector(b)
    long = (b - a).length
    turn = Matrix.Translation(a) @ (b - a).to_track_quat("Z", "Y").to_matrix().to_4x4()
    loops = []
    for t in (0.0, 0.12, 0.88, 1.0):
        w = wide[0] + (wide[1] - wide[0]) * t
        d = deep[0] + (deep[1] - deep[0]) * t
        k = 0.86 if t in (0.0, 1.0) else 1.0
        loops.append([(x * k, y * k, t * long) for x, y in kit.rounded(d, w, 0.035, 1)])
    part.add(*rings(loops), of, turn)


# --- the mat ---


def puffs(u, v, across, along):
    """How high the wool stands at a place of the mat: sewn down in squares, and never quite the same."""
    sewn = abs(math.sin(math.pi * u * across)) * abs(math.sin(math.pi * v * along))
    return 0.35 + 0.65 * sewn**0.6 + 0.10 * math.sin(9.1 * u + 5.3 * v) + 0.07 * math.sin(17.0 * v - 7.0 * u)


def sheet(part, place, thick=0.045, many=(12, 8), puff=(4, 3), both=False):
    """A sheet of wool: `place(u, v)`, both 0 to 1, says where its middle is and which way is up there. Without `both` it has no underside."""
    nu, nv = many
    places, faces = [], []
    for side in (1, -1):
        for i in range(nu + 1):
            for k in range(nv + 1):
                u, v = i / nu, k / nv
                at, up = place(u, v)
                edge = min(1.0, 7.0 * min(u, 1 - u, v, 1 - v) + 0.12)
                places.append(Vector(at) + Vector(up).normalized() * side * thick * math.sqrt(edge) * (puffs(u, v, *puff) if side > 0 else 0.45))
    row, half = nv + 1, (nu + 1) * (nv + 1)
    if not both:
        places = places[:half]
    for i in range(nu):
        for k in range(nv):
            a, b, c, d = i * row + k, (i + 1) * row + k, (i + 1) * row + k + 1, i * row + k + 1
            faces += [(a, b, c, d)] + ([(half + d, half + c, half + b, half + a)] if both else [])
    rim = [i * row for i in range(nu + 1)] + [nu * row + k for k in range(1, nv + 1)] + [i * row + nv for i in range(nu - 1, -1, -1)] + [k for k in range(nv - 1, 0, -1)]
    for a, b in zip(rim, rim[1:] + rim[:1]) if both else ():
        faces.append((b, a, half + a, half + b))
    part.add(places, faces, "wool")


def fluff():
    """Taken at both of its ends: between the hands it sinks, and its foot hangs free."""
    start()
    still = Part("still")

    def held(u, v):
        x = (u - 0.5) * 0.56
        sink = 0.055 * (1 - (2 * u - 1) ** 2)
        fold = 0.030 * math.sin(3 * math.pi * u + 0.5) * (1 - v)
        # (Its foot is not straight, and swings a little to whoever looks.)
        low = 0.030 + 0.022 * math.sin(2.4 * math.pi * u + 0.8)
        z = low + (0.372 - sink - low) * v
        return (x, -0.010 + fold - 0.028 * (1 - v) ** 2, z), (0, -1, 0.12)

    sheet(still, held, 0.050, (16, 10), (4, 3), True)
    low = min(p.z for p in still.places)
    for p in still.places:
        p.z -= low
    done("fluff", [still], far=0.05, least=0.72)


def fluffspread():
    """The same, as it lies: softer at its rim, and one corner has slid up over a fold."""
    start()
    still = Part("still")

    def lying(u, v):
        x, y = (u - 0.5) * 0.62, (v - 0.5) * 0.46
        fold = 0.050 * math.exp(-(((u - 0.70 + 0.25 * (v - 0.5)) / 0.10) ** 2))
        corner = 0.055 * max(0.0, (0.28 - u) / 0.28) * max(0.0, (v - 0.55) / 0.45)
        return (x + 0.012 * math.sin(5 * v), y + 0.012 * math.sin(6 * u), 0.012 + fold + corner), (0, 0, 1)

    sheet(still, lying, 0.050, (16, 12), (4, 3), True)
    low = min(p.z for p in still.places)
    for p in still.places:
        p.z -= low
    done("fluffspread", [still], far=0.05, least=0.72)


# --- the battery, the line and the robot; the height of the line and of the battery on it ---
LINE, PACK = 0.62, 0.17
TOP = LINE + PACK
#   the battery: so wide, so deep, its middle so far to whoever looks
WIDE, DEEP, MID = 2.0, 1.36, -0.34


def pack(part, x=0.0, y=MID, z=LINE, wide=WIDE, deep=DEEP):
    box(part, (wide - 0.06, deep - 0.06, PACK - 0.05), (x, y, z + (PACK - 0.05) / 2), "pack", 0.02)
    box(part, (wide, deep, 0.028), (x, y, z + PACK - 0.058), "pack-rib")
    box(part, (wide - 0.10, deep - 0.10, 0.044), (x, y, z + PACK - 0.022), "pack-lid", 0.012)
    for i in range(5):
        box(part, (0.030, deep - 0.24, 0.010), (x + (i - 2) * wide * 0.17, y, z + PACK + 0.003), "pack")
    for s in (-1, 1):
        box(part, (0.13, 0.05, 0.07), (x + s * wide * 0.36, y - deep / 2 - 0.004, z + 0.055), "plug")


def line(part, a, b, rolls):
    """Rollers between two rails, on legs."""
    long, x = b - a, (a + b) / 2
    for s in (-1, 1):
        box(part, (long, 0.07, 0.13), (x, MID + s * (DEEP / 2 + 0.01), LINE - 0.10), "frame")
    box(part, (long, 0.012, 0.035), (x, MID - DEEP / 2 - 0.05, LINE - 0.10), "warning")
    box(part, (long, DEEP - 0.08, 0.03), (x, MID, LINE - 0.10), "belt")
    for i in range(rolls):
        # (No more of each than stands out of the belt.)
        x0, ring = a + (i + 0.5) * long / rolls, [(-0.035, 0), (-0.018, 0.030), (0.018, 0.030), (0.035, 0)]
        ends = [(x0 + dx, MID + s * (DEEP / 2 - 0.03), LINE - 0.036 + dz) for s in (-1, 1) for dx, dz in ring]
        part.add(ends, [(k, k + 1, k + 5, k + 4) for k in range(3)], "arm-pale")
    legs = max(2, round(long / 3) + 1)
    for i in range(legs):
        at = a + 0.12 + i * (long - 0.24) / (legs - 1)
        for s in (-1, 1):
            box(part, (0.08, 0.08, LINE - 0.16), (at, MID + s * (DEEP / 2 - 0.02), (LINE - 0.16) / 2), "frame")


# Where its joints are as it lies in the file: src/props/modelled/fluffline.ts turns it about these.
SHOULDER, UPPER, FORE, HAND = (1.05, 1.30), 1.05, 1.00, 0.40
#   the arm is over the middle of the battery, its foot behind the line
ARM_AT, FOOT_AT = -0.10, 0.78


def column(part, sx=SHOULDER[0]):
    sz = SHOULDER[1]
    part.add(*lathe([(0.36, 0), (0.36, 0.05), (0.27, 0.09), (0.22, 0.30), (0.20, sz - 0.24)], 12, False, False), "arm-deep", move(sx, FOOT_AT))
    box(part, (0.40, 0.36, 0.50), (sx, FOOT_AT, sz - 0.02), "arm", 0.05)
    # The shaft that carries the arm out over the line.
    part.add(*lathe([(0.17, ARM_AT + 0.14), (0.17, FOOT_AT - 0.10)], 10, False, False), "arm-deep", move(sx, 0, sz) @ turned(-90, "X"))


def limbs(upper, fore, hand, left, right, at=ARM_AT, sx=SHOULDER[0], near=True):
    """Straight up, then to the left, then down."""
    s, e = (sx, at, SHOULDER[1]), (sx, at, SHOULDER[1] + UPPER)
    w = (sx - FORE, at, SHOULDER[1] + UPPER)
    drum(upper, s, 0.20, 0.30, "arm")
    drum(upper, (s[0], at - 0.155, s[2]), 0.11, 0.03, "arm-pale")
    beam(upper, s, e, (0.27, 0.20), (0.20, 0.17), "arm")
    drum(upper, e, 0.145, 0.26, "arm-deep")
    drum(fore, (e[0], at - 0.135, e[2]), 0.085, 0.03, "arm-pale")
    beam(fore, (e[0] + 0.16, at, e[2]), w, (0.21, 0.13), (0.17, 0.12), "arm")
    # What feeds the hand goes over the arm.
    if near:
        fore.add(*tube([(e[0] + 0.05, at, e[2] + 0.13), (e[0] - 0.28, at, e[2] + 0.19), (e[0] - 0.66, at, e[2] + 0.15), (w[0] + 0.05, at, w[2] + 0.07)], 0.022, 4), "frame")
    drum(hand, w, 0.095, 0.20, "arm-deep", 12)
    hand.add(*lathe([(0.055, -0.20), (0.055, -0.06)], 8, False, False), "arm-pale", move(*w))
    box(hand, (0.30, 0.13, 0.055), (w[0], at, w[2] - 0.215), "arm-deep")
    # The eye that it looks for the fluff with.
    box(hand, (0.17, 0.11, 0.13), (w[0], at - 0.155, w[2] - 0.10), "arm-pale", 0.02)
    drum(hand, (w[0], at - 0.222, w[2] - 0.10), 0.052, 0.035, "dark", 10)
    for part, s in ((left, -1), (right, 1)):
        box(part, (0.036, 0.10, 0.15), (w[0] + s * 0.10, at, w[2] - 0.315), "arm-pale")
        box(part, (0.050, 0.08, 0.030), (w[0] + s * 0.088, at, w[2] - 0.385), "frame")


def eyes(lit, sx=SHOULDER[0]):
    """The light in its eye, and the lamp on its foot."""
    w = (sx - FORE, ARM_AT, SHOULDER[1] + UPPER)
    disc(lit, w[0], w[2] - 0.10, 0.034, ARM_AT - 0.2415, "glow-lit", 14)


def fluffbot():
    start()
    still, goes = Part("still"), Part("pack-0")
    line(still, -1.7, 1.7, 12)
    pack(goes)
    column(still)
    # The tray that the mats come in is held over the line from behind.
    tray = (-0.62, 0.0, 1.00)
    box(still, (0.96, 0.60, 0.035), (tray[0], tray[1] - 0.10, tray[2]), "arm-pale")
    for s in (-1, 1):
        box(still, (0.96, 0.02, 0.07), (tray[0], tray[1] - 0.10 + s * 0.30, tray[2] + 0.03), "arm-deep")
        box(still, (0.06, 0.06, tray[2]), (tray[0] + s * 0.36, 0.50, tray[2] / 2), "frame")
        box(still, (0.06, 0.36, 0.05), (tray[0] + s * 0.36, 0.34, tray[2] - 0.04), "frame")
    parts = [Part(it) for it in ("upper", "fore", "hand", "finger-l", "finger-r")]
    limbs(*parts)
    lit = Part("eye")
    eyes(lit)
    # On a post beside its foot a lamp: it works, or it stands.
    box(still, (0.05, 0.05, 1.62), (1.55, 0.62, 0.81), "frame")
    box(still, (0.12, 0.12, 0.05), (1.55, 0.62, 1.64), "arm-deep")
    lamps = []
    for name, of in (("lamp-on", "glow-lit"), ("lamp-red", "glow-red")):
        lamp = Part(name)
        lamp.add(*lathe([(0.05, 1.665), (0.05, 1.82)], 8, False), of, move(1.55, 0.62))
        lamps.append(lamp)
    # The mat: as it lies in the tray, as it hangs from the fingers, and where it should not be.
    lies, hangs, askew = Part("mat-lies"), Part("mat-hangs"), Part("mat-askew")
    sheet(lies, lambda u, v: ((tray[0] + (u - 0.5) * 0.88, tray[1] - 0.10 + (v - 0.5) * 0.52, tray[2] + 0.050), (0, 0, 1)), 0.055, (11, 6), (4, 2))
    # (Taken by its edge: narrow where it is held, wide and wavy at its foot. It hangs under where the fingers are in the file.)
    fx, fz = SHOULDER[0] - FORE, SHOULDER[1] + UPPER - HAND

    def hung(u, v):
        wide = 0.045 + 0.20 * (1 - v) ** 0.75
        fold = (0.075 * math.sin(3 * math.pi * u + 0.6) + 0.03 * math.sin(7 * u)) * (1 - v)
        low = 0.60 + 0.05 * math.sin(2.6 * math.pi * u)
        return (fx + (2 * u - 1) * wide + 0.05 * (1 - v), ARM_AT - 0.01 + fold, fz + 0.04 - low * (1 - v)), (0.15 * math.cos(3 * math.pi * u), -1, 0.1)

    sheet(hangs, hung, 0.050, (9, 7), (3, 3))
    edge = MID - DEEP / 2 + 0.05

    def fallen(u, v):
        # (Half on the lid, and half over its edge, turned.)
        a, b = (u - 0.5) * 0.80, (v - 0.5) * 0.50
        c, s = math.cos(math.radians(28)), math.sin(math.radians(28))
        x, y = 0.62 + a * c - b * s, edge + 0.02 + a * s + b * c
        if y >= edge:
            return (x, y, TOP + 0.045), (0, 0, 1)
        down = edge - y
        bend = min(1.0, down / 0.10)
        return (x, edge - 0.055 * bend - 0.012, TOP + 0.045 - down * (0.3 + 0.7 * bend)), (0, -bend, 1 - bend + 0.05)

    sheet(askew, fallen, 0.050, (10, 8), (4, 2))
    # The ways that the hand goes, long and short, as light.
    long, short = Part("way-long"), Part("way-short")
    ways(long, short)
    done("fluffbot", [still, goes, *parts, lies, hangs, askew], [lit, *lamps, long, short], [("pack-0", [("pack-1", (0, 0, 0))])])


#   of the wrist, as src/props/modelled/fluffline.ts has them too
LONG_WAY = [(-0.20, 1.60), (-0.58, 1.84), (-0.70, 2.26), (-0.42, 2.68), (0.05, 2.96), (0.60, 2.98), (0.98, 2.72), (1.00, 2.24), (0.84, 1.80), (0.62, 1.50)]
SHORT_WAY = [(-0.20, 1.60), (0.02, 1.76), (0.30, 1.76), (0.62, 1.50)]


def ways(long, short):
    for part, line, of in ((long, LONG_WAY, "glow-pale"), (short, SHORT_WAY, "glow-lit")):
        bent = kit.curve([Vector((x, 0, z)) for x, z in line], 2)
        stroke(part, [(p.x, p.z) for p in bent], 0.034, ARM_AT - 0.30, of)


# So far behind its mark that whoever stands at a table's place has all of it at their back: `ahead` in src/props/modelled/fluffline.ts.
AWAY = 0.7


def packline():
    """Nine metres of it, four batteries, and the robot at its end, all as one sees it from across the hall."""
    start()
    still, goes = Part("still"), Part("pack-0")
    line(still, -4.5, 4.5, 16)
    pack(goes, 0.0)
    # What they come out of, and what they go into.
    for s in (-1, 1):
        x = s * 4.32
        for y in (MID - DEEP / 2 - 0.16, MID + DEEP / 2 + 0.16):
            box(still, (0.50, 0.14, 1.44), (x, y, 0.72), "arm-pale")
        box(still, (0.50, DEEP + 0.46, 0.42), (x, MID, 1.64), "arm-pale")
        box(still, (0.02, DEEP + 0.18, 0.80), (x - s * 0.02, MID, 1.02), "dark")
        box(still, (0.52, 0.02, 0.07), (x, MID - DEEP / 2 - 0.24, 1.47), "warning")
    column(still, 2.75)
    arm = Part("arm")
    limbs(arm, arm, arm, arm, arm, sx=2.75, near=False)
    # (Turned about its shoulder: as it stands with its arm up, out of the way.)
    lamps = []
    box(still, (0.05, 0.05, 1.62), (3.35, 0.62, 0.81), "frame")
    for name, of in (("lamp-on", "glow-lit"), ("lamp-red", "glow-red")):
        lamp = Part(name)
        lamp.add(*lathe([(0.06, 1.62), (0.06, 1.82)], 8, False), of, move(3.35, 0.62))
        lamps.append(lamp)
    done("packline", [still, goes, arm], lamps, [("pack-0", [(f"pack-{i}", (0, 0, 0)) for i in range(1, 5)])], back=AWAY)


# --- what is seen from near, larger than it is ---


def packbolt():
    """A bolt through the edge of a battery, and what turns it: a hand's breadth of it, a metre wide."""
    start()
    still, bolt, driver, carriage = Part("still"), Part("bolt"), Part("driver"), Part("carriage")
    box(still, (1.50, 0.80, 0.34), (0, 0, 0.17), "pack", 0.03)
    box(still, (1.50, 0.50, 0.10), (0, -0.10, 0.39), "pack-lid", 0.02)
    still.add(*lathe([(0.21, 0.44), (0.21, 0.465), (0.115, 0.465)], 18, False, False), "arm-pale", move(0, -0.10))
    for s in (-1, 1):
        still.add(*lathe([(0.10, 0.44), (0.10, 0.52), (0.08, 0.545)], 6, False), "rod", move(s * 0.53, -0.10))
    # A head with six sides, a stripe on it to see it turn by, and its thread.
    bolt.add(*lathe([(0.17, 0.74), (0.18, 0.77), (0.18, 0.80)], 20), "rod", move(0, -0.10))
    bolt.add(*lathe([(0.145, 0.80), (0.145, 0.91), (0.125, 0.93)], 6), "rod", move(0, -0.10))
    for i in range(7):
        z = 0.42 + i * 0.045
        bolt.add(*lathe([(0.072, z), (0.094, z + 0.0225), (0.072, z + 0.045)], 12, i == 0, False), "arm-pale", move(0, -0.10))
    # The driver: the same six sides over the head, a stripe down its side.
    driver.add(*lathe([(0.20, 0.86), (0.20, 1.06), (0.13, 1.12), (0.13, 1.26)], 16), "arm-deep", move(0, -0.10))
    driver.add(*lathe([(0.17, 1.26), (0.17, 1.62), (0.14, 1.66)], 16), "arm", move(0, -0.10))
    for z, high, r in ((0.96, 0.17, 0.202), (1.44, 0.32, 0.172)):
        for a in (0, 180):
            box(driver, (0.055, 0.02, high), (0, 0, 0), "warning")
            n = len(driver.places)
            for p in driver.places[n - 8:]:
                p.xyz = move(0, -0.10, z) @ turned(a) @ move(0, -r) @ p
    arrows = []
    for name, way, of in (("back", -1, "glow-red"), ("on", 1, "glow-lit")):
        arrow = Part(name)
        arrows.append(arrow)
        line = [(0.36 * math.cos(math.radians(a)), 0.20 * math.sin(math.radians(a))) for a in range(200, 341, 14)]
        line = [(x, z + 0.78) for x, z in (line if way > 0 else line[::-1])]
        stroke(arrow, line, 0.035, -0.46, of)
        (ax, az), (bx, bz) = line[-2], line[-1]
        d = Vector((bx - ax, bz - az)).normalized()
        n = Vector((-d.y, d.x))
        tip, back = Vector((bx, bz)) + d * 0.09, Vector((bx, bz))
        flat(arrow, [tuple(back - n * 0.07), tuple(tip), tuple(back + n * 0.07)], -0.462, of)
        flat(arrow, [tuple(back + n * 0.07), tuple(tip), tuple(back - n * 0.07)], -0.461, of)
    # What the driver hangs from: a post behind the battery, and on it what goes up and down with the driver but does not turn.
    box(still, (0.22, 0.09, 0.05), (0.52, 0.435, 0.025), "frame")
    box(still, (0.07, 0.07, 1.68), (0.52, 0.435, 0.84), "frame")
    box(carriage, (0.12, 0.12, 0.12), (0.52, 0.435, 1.36), "arm-pale", 0.012)
    carriage.add(*lathe([(0.190, 1.33), (0.225, 1.33), (0.225, 1.41), (0.190, 1.41), (0.190, 1.33)], 18, False, False), "arm-pale", move(0, -0.10))
    beam(carriage, (0.14, 0.064, 1.37), (0.49, 0.40, 1.37), (0.07, 0.07), (0.07, 0.07), "arm-pale")
    done("packbolt", [still, bolt, driver, carriage], arrows, far=0.10)


def packglue():
    """The lid of a battery, looked at from above; what puts the glue on; and the glue, all over it or in four dabs."""
    start()
    still, nozzle, allover, post, boom = (Part(it) for it in ("still", "nozzle", "all-over", "post", "boom"))
    line(still, -1.25, 1.25, 9)
    pack(still)
    nozzle.add(*lathe([(0.012, 0.02), (0.05, 0.12), (0.05, 0.34), (0.075, 0.36), (0.075, 0.62)], 10), "arm-pale", move(0, 0, TOP))
    box(nozzle, (0.20, 0.16, 0.22), (0, 0, TOP + 0.70), "arm", 0.03)
    # What holds it: a post that goes to and fro on a rail behind the line, and from it a ram that goes up and down and
    # out as far as the nozzle is (src/props/modelled/fluffline.ts draws it out).
    nozzle.add(*lathe([(0.078, 0.44), (0.102, 0.44), (0.102, 0.52), (0.078, 0.52)], 10, False, False), "frame", move(0, 0, TOP))
    box(still, (2.20, 0.09, 0.05), (0, 0.515, 0.025), "frame")
    box(post, (0.20, 0.09, 0.05), (0, 0.515, 0.075), "arm-deep")
    box(post, (0.08, 0.08, 1.52), (0, 0.515, 0.86), "arm-deep")
    box(boom, (0.07, 0.43, 0.07), (0, 0.300, TOP + 0.48), "arm-pale")
    # (Laid in a line that goes to and fro: it runs together to one skin with waves in it.)
    n = 24
    wave = lambda i, k: TOP + 0.016 + 0.010 * math.sin(k * 1.9 + 0.7 * math.sin(i * 0.8))
    places = [(-0.90 + 1.80 * i / n, MID - 0.58 + 1.16 * k / 8, wave(i, k)) for i in range(n + 1) for k in range(9)]
    allover.add(places, [(i * 9 + k, (i + 1) * 9 + k, (i + 1) * 9 + k + 1, i * 9 + k + 1) for i in range(n) for k in range(8)], "glue")
    dabs = []
    for i, (x, y) in enumerate(((-0.62, MID - 0.36), (0.62, MID - 0.36), (0.62, MID + 0.38), (-0.62, MID + 0.38))):
        dab = Part(f"dab-{i}")
        dab.add(*lathe([(0.105, 0), (0.10, 0.022), (0.060, 0.048), (0.018, 0.075), (0.004, 0.092)], 12, False), "glue", move(x, y, TOP + 0.004))
        dabs.append(dab)
    done("packglue", [still, nozzle, allover, *dabs, post, boom], far=0.08)


def packhole():
    """The front of a battery's box, larger than it is: a hole is cut into it, and a plate goes over the hole."""
    start()
    still, face, hole, slug, cutter, plate, stand = (Part(it) for it in ("still", "box", "hole", "slug", "cutter", "plate", "stand"))
    box(still, (2.9, 0.62, 0.10), (0, 0.10, 0.30), "belt")
    for s in (-1, 1):
        box(still, (2.9, 0.06, 0.12), (0, 0.10 + s * 0.33, 0.30), "frame")
        for x in (-1.2, 1.2):
            box(still, (0.08, 0.08, 0.26), (x, 0.10 + s * 0.28, 0.13), "frame")
    box(face, (1.70, 0.56, 0.74), (0, 0.10, 0.73), "pack-lid", 0.05)
    box(face, (1.78, 0.62, 0.06), (0, 0.10, 1.02), "pack-rib")
    for s in (-1, 1):
        box(face, (0.18, 0.05, 0.13), (s * 0.64, -0.19, 0.50), "plug", 0.012)
    at = (0.0, 0.72)
    drum(hole, (at[0], -0.182, at[1]), 0.20, 0.012, "dark", 20)
    hole.add(*lathe([(0.20, 0), (0.235, 0.012), (0.235, 0.0)], 20, False, False), "arm-pale", move(at[0], -0.176, at[1]) @ turned(90, "X"))
    drum(slug, (at[0], -0.20, at[1]), 0.19, 0.03, "pack-lid", 18)
    drum(cutter, (at[0], -0.46, at[1]), 0.205, 0.50, "arm-pale", 18)
    drum(cutter, (at[0], -0.62, at[1]), 0.26, 0.22, "arm", 18)
    # An arm at its side, from a stand on the floor that goes where it goes.
    beam(cutter, (0.24, -0.62, at[1]), (0.49, -0.62, at[1]), (0.09, 0.09), (0.09, 0.09), "arm")
    box(stand, (0.24, 0.20, 0.05), (0.52, -0.62, 0.025), "frame")
    box(stand, (0.07, 0.07, 0.72), (0.52, -0.62, 0.40), "frame")
    box(plate, (0.62, 0.035, 0.56), (at[0], -0.212, at[1]), "arm-pale", 0.012)
    for x in (-1, 1):
        for z in (-1, 1):
            drum(plate, (at[0] + x * 0.25, -0.238, at[1] + z * 0.22), 0.032, 0.03, "rod", 6)
    done("packhole", [still, face, hole, slug, cutter, plate, stand], far=0.10)


def packplug():
    """Prongs of metal at the side of a battery, their caps, and what they go into in the car. Larger than they are."""
    start()
    still, socket = Part("still"), Part("socket")
    box(still, (0.62, 0.62, 0.92), (-0.72, 0, 0.62), "pack", 0.04)
    box(still, (0.12, 0.44, 0.74), (-0.37, 0, 0.62), "plug", 0.02)
    box(still, (0.50, 0.50, 0.16), (-0.72, 0, 0.08), "frame")
    caps = []
    for i in range(4):
        z = 0.38 + i * 0.16
        still.add(*lathe([(0.026, 0), (0.026, 0.34), (0.012, 0.38)], 8), "rod", move(-0.32, -0.08, z) @ turned(90, "Y"))
        if not i:
            cap = Part("cap-0")
            cap.add(*lathe([(0.052, 0.10), (0.056, 0.12), (0.050, 0.38), (0.036, 0.42)], 10), "cap", move(-0.32, -0.08, z) @ turned(90, "Y"))
            caps.append(cap)
    box(socket, (0.42, 0.52, 0.90), (0.66, 0, 0.62), "body", 0.04)
    box(socket, (0.10, 0.40, 0.72), (0.41, 0, 0.62), "body-in", 0.02)
    for i in range(4):
        socket.add(*lathe([(0.040, 0), (0.040, 0.006)], 10), "dark", move(0.352, -0.08, 0.38 + i * 0.16) @ turned(90, "Y"))
    box(socket, (0.34, 0.42, 0.18), (0.66, 0, 0.09), "frame")
    done("packplug", [still, *caps, socket], more=[("cap-0", [(f"cap-{i}", (0, 0, i * 0.16)) for i in range(1, 4)])], far=0.08)


def capbin():
    """A box that comes nearly up to one's waist, and what is thrown into it."""
    start()
    still, heap, one = Part("still"), Part("heap"), Part("drop-0")
    w, d, h = 0.92, 0.66, 0.60
    for s in (-1, 1):
        box(still, (w, 0.03, h), (0, s * (d / 2 - 0.015), h / 2 + 0.05), "arm-pale")
        box(still, (0.03, d - 0.05, h), (s * (w / 2 - 0.015), 0, h / 2 + 0.05), "arm-pale")
        box(still, (w + 0.05, 0.05, 0.045), (0, s * (d / 2), h + 0.05), "arm-deep")
        box(still, (0.05, d, 0.045), (s * (w / 2), 0, h + 0.05), "arm-deep")
        box(still, (0.10, d - 0.1, 0.05), (s * (w / 2 - 0.12), 0, 0.025), "frame")
    box(still, (w - 0.05, d - 0.05, 0.02), (0, 0, 0.09), "arm-deep")
    shape = lathe([(0.036, 0), (0.026, 0.130)], 5)
    wave = lambda i, k: math.sin(i * 12.9898 + k * 78.233) * 0.5 + 0.5
    # (Under those that lie on top there is but a hill, as dark as it is between them.)
    heap.add(*lathe([(1.0, 0.0), (0.82, 0.10), (0.52, 0.19), (0.18, 0.235)], 14, False), "cap-deep", Matrix.Translation((0, 0, h - 0.03)) @ Matrix.Diagonal((w / 2 - 0.05, d / 2 - 0.05, 1, 1)))
    for i in range(36):
        r, a = math.sqrt((i + 0.5) / 36) * 0.93, i * 2.39996
        z = h - 0.03 + 0.235 * (1 - r) ** 0.9 + 0.012
        to = move(r * math.cos(a) * (w / 2 - 0.07), r * math.sin(a) * (d / 2 - 0.07), z) @ turned(360 * wave(i, 1)) @ turned(62 + 50 * wave(i, 2), "X")
        heap.add(*shape, "cap" if wave(i, 3) > 0.3 else "plug", to)
    one.add(*shape, "cap", move(0, 0, 0.70) @ turned(70, "X"))
    done("capbin", [still, heap, one], more=[("drop-0", [(f"drop-{i}", (0, 0, 0)) for i in range(1, 10)])], far=0.08)


# --- the other robots, the wall, and the ship ---


def idler(part, moves=None):
    """Not the one with the fluff: on a square foot, its arm in three thin parts, the colour of old brass."""
    box(part, (0.80, 0.80, 0.10), (0, 0.10, 0.14), "bot-deep", 0.02)
    for x in (-0.30, 0.30):
        for y in (-0.20, 0.40):
            drum(part, (x, y, 0.06), 0.06, 0.06, "tyre", 8)
    box(part, (0.46, 0.46, 0.62), (0, 0.10, 0.50), "bot", 0.05)
    box(part, (0.34, 0.02, 0.26), (0, -0.135, 0.56), "bot-deep")
    arm = moves or part
    drum(arm, (0, 0.02, 0.96), 0.17, 0.36, "bot-deep")
    beam(arm, (0, 0.02, 0.96), (-0.24, 0.02, 1.62), (0.20, 0.15), (0.18, 0.14), "bot")
    drum(arm, (-0.24, 0.02, 1.62), 0.12, 0.26, "bot-deep")
    beam(arm, (-0.20, 0.02, 1.64), (0.36, 0.02, 1.52), (0.15, 0.10), (0.13, 0.10), "bot")
    drum(arm, (0.36, 0.02, 1.52), 0.085, 0.18, "bot-deep", 12)
    beam(arm, (0.36, 0.02, 1.52), (0.36, 0.02, 1.26), (0.08, 0.06), (0.08, 0.06), "bot")
    box(arm, (0.18, 0.08, 0.04), (0.36, 0.02, 1.24), "bot-deep")
    for s in (-1, 1):
        box(arm, (0.03, 0.06, 0.12), (0.36 + s * 0.065, 0.02, 1.17), "arm-pale")


def cross(one, two, x, z, y, r):
    """Sprayed: neither of its two lines is quite straight, and both have run a little."""
    for part, s, a in ((one, 1, 0.0), (two, -1, -0.004)):
        stroke(part, [(x - s * r, z + r), (x - s * r * 0.3, z + r * 0.26), (x + s * r * 0.35, z - r * 0.30), (x + s * r, z - r)], r * 0.36, y + a, "spray")
        for k, long in ((0.55, 0.30), (0.95, 0.42)):
            px, pz = x + s * r * k, z - r * k
            flat(part, [(px - r * 0.05, pz - long * r), (px + r * 0.05, pz - long * r), (px + r * 0.07, pz), (px - r * 0.07, pz)], y + a - 0.001, "spray")


def idlebot():
    start()
    still, arm, thing, one, two, mist = (Part(it) for it in ("still", "arm", "thing", "cross-1", "cross-2", "mist"))
    idler(still, arm)
    box(still, (0.60, 0.44, 0.05), (0.78, 0.02, 0.82), "arm-pale", 0.01)
    box(still, (0.06, 0.06, 0.80), (0.78, 0.10, 0.40), "frame")
    box(still, (0.40, 0.40, 0.04), (0.78, 0.10, 0.02), "frame")
    box(thing, (0.15, 0.13, 0.09), (0.62, -0.02, 0.89), "plug", 0.015)
    # (On the plate at its front, that whoever goes by has before them.)
    cross(one, two, 0.0, 0.52, -0.160, 0.17)
    mist.add(*ball(0.13, (0, -0.30, 0.52), (1, 0.6, 1), 8, 5), "spray")
    done("idlebot", [still, arm, thing, one, two, mist], far=0.12)


def wallhole():
    """A wall as wide as the hall. A piece of it as high as a gate has been cut round; it falls out, and there is the morning."""
    start()
    still, slab, cart, one = Part("still"), Part("slab"), Part("cart-0"), Part("dust-0")
    w, h, a, b = 11.4, 4.85, 1.75, 3.10
    t = 0.24
    for x, z, wide, high in ((-(w / 2 + a) / 2, h / 2, w / 2 - a, h), ((w / 2 + a) / 2, h / 2, w / 2 - a, h), (0, (h + b) / 2, 2 * a, h - b)):
        box(still, (wide, t, high), (x, 0, z), "wall")
    # (As it is torn, not as it is built.)
    wave = lambda i: 0.05 + 0.05 * abs(math.sin(i * 2.7)) + 0.03 * math.sin(i * 5.1)
    outer = [(-a - 0.02, i * b / 7) for i in range(8)] + [(-a + i * 2 * a / 8, b + 0.02) for i in range(1, 8)] + [(a + 0.02, b - i * b / 7) for i in range(8)]
    inner = [(-a + wave(i), i * b / 7) for i in range(8)] + [(-a + i * 2 * a / 8, b - wave(i + 9)) for i in range(1, 8)] + [(a - wave(i + 20), b - i * b / 7) for i in range(8)]
    m = len(outer)
    still.add([(x, -t / 2 + 0.02, z) for x, z in outer + inner] + [(x, t / 2, z) for x, z in inner], [(m + i, i, i + 1, m + i + 1) for i in range(m - 1)] + [(2 * m + i, m + i, m + i + 1, 2 * m + i + 1) for i in range(m - 1)], "wall-cut")
    for x in (-4.4, -3.0, 3.0, 4.4):
        box(still, (0.16, 0.10, h), (x, -0.15, h / 2), "arm-pale")
    box(still, (w, 0.05, 0.14), (0, -0.14, 0.07), "arm-deep")
    box(slab, (2 * a - 0.03, t - 0.04, b - 0.02), (0, 0.0, b / 2), "wall")
    seams = Part("seams")
    for s in (-1, 1):
        flat(seams, [(s * a - 0.02, 0), (s * a + 0.02, 0), (s * a + 0.02, b), (s * a - 0.02, b)], -t / 2 - 0.006, "dark")
    flat(seams, [(-a, b - 0.02), (a, b - 0.02), (a, b + 0.02), (-a, b + 0.02)], -t / 2 - 0.006, "dark")
    # What is out there: a bright sky, far hills, dry ground.
    sky, beam_ = Part("outside"), Part("beam")
    flat(sky, [(-3.4, 0.9), (3.4, 0.9), (3.4, 3.9), (-3.4, 3.9)], 2.30, "glow-day")
    hills = [(-3.4, 0.9), (-2.6, 1.34), (-1.7, 1.22), (-0.8, 1.62), (0.1, 1.30), (0.9, 1.46), (1.9, 1.24), (2.7, 1.52), (3.4, 1.2), (3.4, 0.9)]
    flat(sky, hills[::-1], 2.28, "glow-hill")
    sky.add([(-3.4, t / 2, 0.006), (3.4, t / 2, 0.006), (3.4, 2.27, 0.96), (-3.4, 2.27, 0.96)], [(0, 1, 2, 3)], "glow-land")
    # (The light that comes in lies on the floor.)
    beam_.add([(-a, -t / 2 - 0.02, 0.012), (a, -t / 2 - 0.02, 0.012), (a + 1.0, -2.5, 0.012), (-a - 0.4, -2.5, 0.012)], [(3, 2, 1, 0)], "glow-pale")
    # One of the robots, crossed out, on its wheels; it is seen from behind and beside as it goes.
    idler(cart)
    cross(cart, cart, 0.0, 0.52, -0.160, 0.20)
    one.add(*ball(0.34, (0, -0.1, 0.272), (1.3, 0.7, 0.8), 7, 4), "dust")
    done("wallhole", [still, slab, seams, cart, one], [sky, beam_], [("cart-0", [("cart-1", (0, 0, 0)), ("cart-2", (0, 0, 0))]), ("dust-0", [(f"dust-{i}", (0, 0, 0)) for i in range(1, 6)])], far=0.2, least=0.7)


def steelship():
    """The foot of a ship of steel, so high that its end is out of every picture: rings welded one on the other."""
    start()
    still = Part("still")
    r, n = 4.5, 36
    # (All the way round: seen from beside, and by its shadow, half a ship is no ship.)
    ring = lambda q, z: [(q * math.cos(math.tau * i / n), q * math.sin(math.tau * i / n) + 3.2, z) for i in range(n)]

    def band(q0, z0, q1, z1, of):
        still.add(ring(q0, z0) + ring(q1, z1), [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], of)

    # It stands on a ring of short legs of iron.
    band(r - 0.25, 0.0, r - 0.25, 1.0, "ship-dark")
    for i in range(16):
        a = math.tau * (i + 0.5) / 16
        still.add(*block((0.34, 0.30, 1.0), (0, 0, 0.5)), "ship-seam", move(r * math.cos(a), r * math.sin(a) + 3.2) @ turned(math.degrees(a) + 90))
    band(r + 0.05, 0.94, r + 0.05, 1.10, "ship-dark")
    z = 1.10
    while z < 15:
        # (Without a slit between them: light would come through all the way, and lie in rings on the sand.)
        band(r, z - 0.05, r, z + 1.80, "ship")
        band(r + 0.012, z + 1.72, r + 0.012, z + 1.80, "ship-seam")
        z += 1.80
    # Seams go up too, no two rings alike, where one looks at it; and a pipe.
    for k in range(8):
        for i in range(3):
            a = math.radians(190 + (k * 37 + i * 53) % 160)
            box_ = block((0.05, 0.02, 1.70), (0, 0, 1.10 + 1.80 * k + 0.86))
            still.add(*box_, "ship-seam", move((r + 0.005) * math.cos(a), (r + 0.005) * math.sin(a) + 3.2) @ turned(math.degrees(a) + 90))
    a = math.radians(292)
    still.add(*tube([((r + 0.10) * math.cos(a), (r + 0.10) * math.sin(a) + 3.2, z) for z in (1.0, 6.0, 15.4)], 0.09, 7), "ship-seam")
    done("steelship", [still], far=0.4, least=0.75)
