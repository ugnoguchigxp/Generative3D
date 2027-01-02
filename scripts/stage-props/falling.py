"""Thirteen models for falling-together. +z is up and the audience is towards -y.
See src/props/modelled/falling.ts for the motions, including those of the two views of one cabin."""
from math import acos, cos, pi, radians, sin, sqrt

from mathutils import Matrix
import kit
from kit import Part, ball, block, lathe, tube
from measuring import arc, bar, bent, disc, flat, framed, move, sheet, stars, stroke, turned
import measuring
from dials import STROKES


def start():
    measuring.fresh()
    kit.STUFFS.update({name: (rgb, 0.0) for name, rgb in {
        "hull": (0.80, 0.82, 0.79), "spar": (0.42, 0.53, 0.59), "slate": (0.22, 0.29, 0.39),
        "wake": (0.48, 0.78, 0.84), "deep": (0.18, 0.42, 0.59), "sea-blue": (0.25, 0.54, 0.69),
        "tile": (0.28, 0.38, 0.60), "tangerine": (0.85, 0.46, 0.26), "lemon": (0.94, 0.75, 0.37),
        "brick-red": (0.69, 0.29, 0.22), "spruce": (0.27, 0.48, 0.47),
        # (One sees through it: src/props/modelled/load.ts.)
        "glow-clear": (0.56, 0.80, 0.88),
    }.items()})


def box(part, size, at, of, bevel=0):
    part.add(*block(size, at, bevel), of)


def panel(part, x, z, width, height, y, of):
    sheet(part, y, of, x, width, z - height / 2, z + height / 2)


def station(x, y, z, scale):
    """Eight pairs of solar wings, the truss, habitat and docking nodes."""
    part = Part("station")
    part.add(*block((1.92, 0.08, 0.06)), "hull")
    for sign in (-1, 1):
        for i in range(4):
            a = sign * (0.39 + 0.15 * i)
            panel(part, a, 0, 0.036, 0.94, -0.014, "gold-line")
            for b in (-0.29, 0.29):
                panel(part, a, b, 0.126, 0.405, -0.042, "tile")
                for d in (-0.13, 0, 0.13):
                    panel(part, a, b + d, 0.126, 0.013, -0.05, "limestone")
        box(part, (0.12, 0.03, 0.34), (sign * 0.22, 0, -0.19), "hull")
    part.add(*lathe([(0.055, -0.31), (0.093, -0.25), (0.093, 0.23), (0.06, 0.29)], 8), "white", move(0, -0.08))
    part.add(*lathe([(0.082, -0.19), (0.082, 0.19)], 8), "hull", move(0, -0.09) @ turned(90, "Y"))
    for up in (-0.20, 0.18):
        box(part, (0.18, 0.04, 0.045), (0, -0.17, up), "tangerine")
    for p in part.places:
        p *= scale
        p.x += x
        p.y += y
        p.z += z
    return part


def skytower():
    start()
    sky, tower, car = Part("sky"), Part("tower"), Part("car")
    sheet(sky, 0, "night", high=2.4)
    stars(sky, -0.002, 39)
    # The sky fades towards a bright limb. The station passes in front of the tower.
    for k, of in enumerate(("slate", "deep", "sea-blue", "wake", "white", "land")):
        flat(sky, arc(0, -3.76, 4.78 - k * 0.13, 68, 112, 20) + [(-1.8, 0), (1.8, 0)], -0.004 - k * 0.002, of)
    for s in (-1, 1):
        for i in range(3):
            disc(sky, s * (0.46 + i * 0.32), 0.72 - 0.17 * i, 0.31, -0.022, "white", 11, 0.07)
    for s in (-1, 1):
        tower.add(*tube([(s * 0.30, -0.10, 0.32), (s * 0.084, -0.10, 2.03)], 0.022, 6), "hull")
        box(tower, (0.015, 0.05, 1.72), (s * 0.05, -0.12, 1.17), "spar")
    for i in range(10):
        h, w = 0.32 + i * 0.17, 0.30 - i * 0.0216
        panel(tower, 0, h, 2 * w, 0.028, -0.11, "tangerine" if i % 3 == 0 else "spar")
        for s in (-1, 1):
            bar(tower, (s * w, h), (0, h + 0.17), 0.022, -0.1, "hull")
    box(tower, (0.76, 0.25, 0.09), (0, -0.14, 0.32), "slate")
    for h, w, of in ((2.02, 0.42, "tangerine"), (2.06, 0.49, "hull")):
        box(tower, (w, 0.24, 0.044), (0, -0.13, h), of)
    box(tower, (0.32, 0.17, 0.13), (0, -0.11, 2.145), "hull", 0.02)
    box(tower, (0.30, 0.02, 0.06), (0, -0.196, 2.15), "slate")
    box(car, (0.145, 0.105, 0.16), (0, -0.21, 0.45), "tangerine", 0.015)
    box(car, (0.11, 0.02, 0.063), (0, -0.26, 0.466), "night")
    measuring.done("skytower", [framed(high=2.4, of="slate"), tower, car, station(0, -0.39, 2.08, 0.42)], [sky])


def number(part, value, x, z, h, y, of):
    """Seven-segment digits on an upright face."""
    for i, digit in enumerate(value):
        cx = x + (i - (len(value) - 1) / 2) * h * 0.79
        for seg in STROKES[digit]:
            u, v = {"a": (0, 2), "b": (1, 1), "c": (1, -1), "d": (0, -2),
                    "e": (-1, -1), "f": (-1, 1), "g": (0, 0)}[seg]
            w, d = (0.14, 0.50) if u else (0.60, 0.14)
            panel(part, cx + u * h * 0.25, z + v * h * 0.25, w * h, d * h, y, of)


def springdial():
    start()
    base, plate, spring, hand, face, load = (Part(n) for n in ("base", "plate", "spring", "hand", "face", "load"))
    # The scale cut away, with the exposed spring below the boots. The dial stands next to it.
    box(base, (2.02, 0.66, 0.12), (0, 0, 0.06), "slate")
    box(base, (0.18, 0.24, 0.65), (0.49, 0, 0.41), "spruce")
    for x in (-0.82, -0.24):
        box(base, (0.046, 0.30, 0.31), (x, 0, 0.265), "spar")
        box(plate, (0.025, 0.14, 0.24), (x, 0, 0.43), "hull")
    box(plate, (0.89, 0.61, 0.076), (-0.53, 0, 0.59), "spruce")
    box(plate, (0.82, 0.57, 0.02), (-0.53, 0, 0.637), "slate")
    spring.add(*tube([(-0.53 + 0.18 * cos(i * pi / 5), 0.18 * sin(i * pi / 5), 0.132 + i * 0.41 / 40) for i in range(41)], 0.022, 4), "gold-line")
    for x in (-0.712, -0.348):
        box(load, (0.30, 0.49, 0.06), (x, -0.008, 0.677), "slate")
        box(load, (0.29, 0.48, 0.15), (x, -0.01, 0.78), "brick-red", 0.054)
        load.add(*lathe([(0.132, 0.77), (0.113, 0.88), (0.141, 1.15)], 9), "brick-red", move(x, 0.08))
        load.add(*lathe([(0.142, 1.09), (0.15, 1.15), (0.124, 1.15), (0.109, 0.91)], 9, False), "lemon", move(x, 0.08))
        for z in (0.75, 0.82):
            box(load, (0.115, 0.045, 0.022), (x, -0.233, z), "hull")
    base.add(*lathe([(0.47, -0.10), (0.505, -0.05), (0.505, 0.10), (0.47, 0.13)], 28), "spruce", move(0.49, 0, 0.72) @ turned(90, "X"))
    disc(face, 0.49, 0.72, 0.45, -0.134, "white")
    for i in range(71):
        a = radians(i * 3.6 - 126)
        x, z = sin(a), cos(a)
        big = i % 10 == 0 or i == 53
        r = 0.364 if big else 0.398
        bar(face, (0.49 + r*x, 0.72 + r*z), (0.49 + 0.424*x, 0.72 + 0.424*z), 0.016 if big else 0.007, -0.14, "brick-red" if i == 53 else "slate")
        if big and i != 50:
            number(face, str(i), 0.49 + 0.292*x, 0.72 + 0.292*z, 0.074, -0.142, "brick-red" if i == 53 else "slate")
    # Leave a gap through which the number itself can be read.
    flat(hand, [(0.47, 0.66), (0.51, 0.66), (0.496, 0.952), (0.484, 0.952)], -0.16, "brick-red")
    flat(hand, [(0.471, 1.075), (0.509, 1.075), (0.49, 1.117)], -0.16, "brick-red")
    disc(hand, 0.49, 0.72, 0.041, -0.17, "slate", 16)
    measuring.done("springdial", [base, plate, load], [face, hand, spring])


def standscale():
    """To be stood on: the plate lies behind the column, away from the audience. One hand goes through to a dial on either
    side, so the one that is read from the plate has its numbers against the clock."""
    start()
    body, face, hand = Part("body"), Part("face"), Part("hand")
    z, r = 1.06, 0.27
    box(body, (0.50, 0.44, 0.008), (0, 0.56, 0.004), "slate")
    for x in (-0.13, 0.13):
        box(body, (0.13, 0.32, 0.003), (x, 0.56, 0.0095), "spar")
    box(body, (0.40, 0.30, 0.09), (0, 0.02, 0.045), "slate", 0.02)
    box(body, (0.13, 0.10, 0.74), (0, 0, 0.44), "spruce", 0.02)
    box(body, (0.07, 0.012, 0.56), (0, -0.054, 0.44), "hull")
    body.add(*lathe([(r - 0.03, -0.05), (r + 0.02, -0.04), (r + 0.02, 0.04), (r - 0.03, 0.05)], 30), "spruce", move(0, 0, z) @ turned(90, "X"))
    for side in (1, -1):
        to = move(0, 0, z) @ turned(0 if side == 1 else 180, "Z") @ turned(90, "X")
        body.add(*lathe([(r - 0.03, 0.05), (r - 0.012, 0.072), (r + 0.012, 0.072), (r + 0.024, 0.04)], 30, False, False), "gold-line", to)
        on, moves = Part("on"), Part("moves")
        disc(on, 0, z, r - 0.012, -0.056, "white", 40)
        # From 0 at the lower left, clockwise: 2.7 degrees for a kilogram.
        for i in range(0, 101, 1 if side == 1 else 5):
            a = side * radians(i * 2.7 - 135)
            x, up = sin(a), cos(a)
            long = 0.196 if i % 10 == 0 else 0.216 if i % 5 == 0 else 0.226
            of = "brick-red" if i == 0 else "slate"
            bar(on, (long*x, z + long*up), (0.243*x, z + 0.243*up), 0.009 if i % 10 == 0 else 0.0032, -0.062, of)
            if i % 10 == 0:
                number(on, str(i), 0.158*x, z + 0.158*up, 0.036 if i < 100 else 0.03, -0.064, of)
        flat(moves, [(-0.013, z - 0.05), (0.013, z - 0.05), (0.004, z + 0.212), (-0.004, z + 0.212)], -0.072, "brick-red")
        disc(moves, 0, z, 0.026, -0.078, "slate", 16)
        for part, half in ((face, on), (hand, moves)):
            first = len(part.places)
            part.places += [turned(0 if side == 1 else 180, "Z") @ p for p in half.places]
            part.faces += [[first + i for i in ids] for ids in half.faces]
            part.stuffs += half.stuffs
    measuring.done("standscale", [body], [face, hand])


def earthwindow():
    """What there is to see from so high up: the edge of the Earth, and the station as it goes by."""
    start()
    sky, wall = Part("sky"), Part("wall")
    sheet(sky, 0, "night", wide=3.9, high=2.4)
    stars(sky, -0.002, 60)
    for k, of in enumerate(("slate", "deep", "sea-blue", "wake")):
        flat(sky, arc(0, -4.9, 6.02 - k * 0.05, 71.2, 108.8, 24) + [(-1.95, 0), (1.95, 0)], -0.004 - k * 0.002, of)
    flat(sky, arc(0, -4.9, 5.84, 71.2, 108.8, 24) + [(-1.95, 0), (1.95, 0)], -0.013, "deep")
    flat(sky, arc(0, -4.9, 5.74, 71.2, 108.8, 24) + [(-1.95, 0), (1.95, 0)], -0.015, "sea-blue")
    for coast in ([(-1.55, 0.35), (-1.1, 0.52), (-0.62, 0.55), (-0.42, 0.42), (-0.68, 0.22), (-0.95, 0.02), (-1.6, 0.02)],
                  [(0.55, 0.64), (0.98, 0.57), (1.3, 0.42), (1.05, 0.33), (0.72, 0.46)],
                  [(0.1, 0.24), (0.42, 0.30), (0.62, 0.12), (0.3, 0.02), (0.05, 0.06)]):
        flat(sky, coast[::-1], -0.017, "grass")
    for x, z, w, t in ((-0.95, 0.64, 0.42, 0.05), (0.15, 0.72, 0.36, 0.045), (1.25, 0.5, 0.34, 0.06), (-0.2, 0.44, 0.40, 0.07), (0.85, 0.2, 0.46, 0.09), (-1.2, 0.18, 0.38, 0.09)):
        disc(sky, x, z, w, -0.019, "white", 12, t / w)
    for x in (-1.93, 1.93):
        box(wall, (0.13, 0.20, 2.44), (x, -0.06, 1.22), "hull", 0.02)
    for x in (-0.64, 0.64):
        box(wall, (0.055, 0.10, 2.2), (x, -0.27, 1.25), "spar")
    for z, h in ((0.06, 0.12), (2.38, 0.12)):
        box(wall, (3.98, 0.20, h), (0, -0.06, z), "hull", 0.02)
    box(wall, (3.72, 0.10, 0.05), (0, -0.27, 0.145), "tangerine")
    measuring.done("earthwindow", [wall, station(0, -0.10, 1.52, 0.44)], [sky])


def orbitmount():
    start()
    space, mountain, shot, near, far, ring = (Part(n) for n in ("space", "mountain", "shot", "near", "far", "ring"))
    sheet(space, 0, "night")
    stars(space, -0.002, 50, off=[(0, 1, 0.92)])
    disc(space, 0, 1, 0.65, -0.004, "wake", 64)
    disc(space, 0, 1, 0.64, -0.006, "sea-blue", 64)
    # Flat maps on the face of the model, separated from the flight paths.
    for x, z, coast in [
        (-0.26, 1.27, [(-18, -4), (-11, -9), (-6, -19), (2, -22), (1, -10), (15, 4), (8, 16), (-6, 15)]),
        (-0.20, 0.86, [(-11, 5), (-6, -8), (-4, -27), (5, -16), (11, 3), (1, 11)]),
        (0.19, 1.23, [(-16, 0), (-5, -5), (4, -17), (8, -7), (23, -12), (31, 1), (18, 16), (4, 21), (-6, 15)]),
        (0.17, 1.0, [(-15, 3), (-4, -5), (0, -24), (10, -16), (16, 3), (0, 15), (-12, 11)]),
        (0.38, 0.72, [(-9, -5), (0, -3), (6, -8), (9, 0), (2, 7), (-7, 3)]),
    ]:
        flat(space, [(x + a / 100, z + b / 100) for a, b in coast], -0.01, "grass")
    for d in (0, 180):
        flat(space, arc(0, 1, 0.634, 65+d, 115+d, 12), -0.012, "white")
    for x, z, w in ((-0.38, 1.18, 0.18), (0.22, 1.32, 0.17), (-0.13, 0.74, 0.21), (0.31, 0.67, 0.11)):
        disc(space, x, z, w, -0.014, "white", 10, 0.10)
    flat(mountain, [(-0.15, 1.61), (0.15, 1.61), (0.035, 1.82), (-0.035, 1.82)], -0.018, "bronze")
    flat(mountain, [(-0.15, 1.61), (-0.025, 1.70), (0.015, 1.82), (-0.035, 1.82)], -0.02, "limestone")
    disc(shot, 0, 1.86, 0.038, -0.032, "lemon", 18)
    disc(shot, -0.012, 1.872, 0.011, -0.034, "white", 8)
    # Two ellipses, from apogee to first contact. Same eccentricities and radii as in falling.ts.
    for part, e, of in ((near, 0.78, "tangerine"), (far, 0.28, "wake")):
        a = 0.86 / (1 + e)
        end = acos((0.68 / a - 1) / e)
        stroke(part, [(a * sqrt(1 - e*e) * sin(t), 1 + a * (e + cos(t))) for t in (end * i / 28 for i in range(29))], 0.013, -0.023 if part == near else -0.025, of)
    bent(ring, 0, 1, 0.854, 0.866, 0, 360, -0.027, "gold-line", 86)
    measuring.done("orbitmount", [framed(of="slate"), station(0, -0.07, 1.86, 0.14)], [space, mountain, shot, near, far, ring])


def leakingcup():
    start()
    basin, cup, stream, bead, fork = (Part(n) for n in ("basin", "cup", "stream", "bead-0", "fork"))
    basin.add(*lathe([(0.44, 0.0), (0.48, 0.031), (0.53, 0.15), (0.528, 0.166),
                      (0.50, 0.166), (0.45, 0.034), (0.425, 0.024)], 24), "spruce")
    basin.add(*lathe([(0.528, 0.146), (0.54, 0.16), (0.50, 0.172)], 24, False, False), "hull")
    box(basin, (0.04, 0.04, 1.045), (-0.39, 0.245, 0.56), "slate")
    box(basin, (0.105, 0.09, 0.085), (-0.39, 0.245, 1.018), "spar")
    box(fork, (0.35, 0.024, 0.022), (-0.22, 0.245, 1.018), "spar")
    for y in (-0.065, 0.065):
        box(fork, (0.386, 0.028, 0.025), (-0.195, y, 1.0075), "spar")
    box(fork, (0.034, 0.4, 0.025), (-0.39, 0.12, 1.0075), "brick-red")
    # The rim is rolled out. The hole on the right is visible even from the front.
    cup.add(*lathe([(0.079, 1.02), (0.085, 1.03), (0.117, 1.265), (0.123, 1.272),
                    (0.12, 1.28), (0.111, 1.28), (0.109, 1.263), (0.08, 1.033)], 22), "white", move(-0.15))
    for z, of, h in [(1.046, "tangerine", 0.012), (1.145, "spruce", 0.06), (1.214, "spruce", 0.01)]:
        r = 0.086 + (z - 1.03)*0.136
        cup.add(*lathe([(r, z), (r + 0.136*h, z + h)], 24, False, False), of, move(-0.15))
    cup.add(*lathe([(0.102, 1.20), (0.104, 1.223)], 24), "sea-blue", move(-0.15))
    cup.add(*ball(0.016, scale=(0.22, 1, 1), n=10), "slate", move(-0.0705, -0.0495, 1.09) @ turned(-32))
    # Released water keeps its sideways velocity. At release the stream separates into droplets.
    stream.add(*tube([(-0.069 + 0.405*t, -0.052 - 0.188*t, 1.09 - 1.066*t*t) for t in (i/20 for i in range(21))],
                     [0.012 - i * 0.00027 for i in range(21)], 7), "sea-blue")
    bead.add(*ball(0.012, n=12, m=7), "sea-blue")
    places = [move(-0.069 + 0.405*t, -0.052 - 0.188*t, 1.09 - 1.066*t*t) for t in (i/12 for i in range(12))]
    # Light that runs along the stream while the cup stands.
    glint = Part("glint-0")
    glint.add(*ball(0.0095, n=6, m=4), "wake")
    measuring.done("leakingcup", [basin, cup, fork, stream, bead, glint],
                   more=[("bead", places), ("glint", [move(-0.069, -0.052, 1.09)] * 6)])


def dropcabin():
    start()
    shaft, tick, cabin, ballmark = (Part(n) for n in ("shaft", "tick-0", "cabin-0", "ball-0"))
    sheet(shaft, 0, "night")
    for x in (-1.61, -0.26, 0.06, 1.62):
        panel(shaft, x, 1, 0.035, 1.92, -0.006, "spar")
    # Same tick spacing at 1.25 times the magnification. The right scale goes past the window.
    for i in range(10):
        for x in (-1.53, -0.34):
            panel(shaft, x, 0.21 + i * 0.18, 0.16 if i%2 else 0.09, 0.024, -0.012, "lemon" if i == 7 else "hull")
    for x in (0.18, 1.50):
        panel(tick, x, 0, 0.12, 0.038, -0.018, "hull")
    ticks = [move(z=0.10 + i*0.225) for i in range(8)]
    for z in (0.19, 1.81):
        panel(shaft, 0.84, z, 1.48, 0.36, -0.027, "night")
    # The gloved hand pivots out of the way at the elbow as the ball is released.
    hand = Part("hand-0")
    bar(hand, (0.025, 0.104), (0.136, 0.060), 0.058, -0.013, "brick-red")
    disc(hand, 0.025, 0.104, 0.032, -0.014, "brick-red", 10)
    panel(hand, 0.179, 0.061, 0.122, 0.040, -0.016, "white")
    panel(cabin, 0, 0, 0.94, 0.82, 0, "spruce")
    panel(cabin, 0, 0, 0.84, 0.72, -0.004, "slate")
    for z in (-0.379, 0.379):
        panel(cabin, 0, z, 0.93, 0.055, -0.008, "gold-line")
    for x in (-0.44, 0.44):
        panel(cabin, x, 0, 0.034, 0.70, -0.009, "hull")
    for s in (-1, 1):
        bar(cabin, (-0.17, -0.1), (-0.17 + s*0.09, -0.326), 0.071, -0.012, "tile")
        panel(cabin, -0.15 + s*0.09, -0.32, 0.125, 0.052, -0.016, "white")
    bar(cabin, (-0.23, 0.069), (-0.33, -0.071), 0.063, -0.012, "brick-red")
    bar(cabin, (-0.12, 0.045), (0.025, 0.104), 0.065, -0.012, "brick-red")
    panel(cabin, -0.17, -0.018, 0.17, 0.224, -0.014, "tangerine")
    disc(cabin, -0.17, 0.177, 0.106, -0.017, "white", 18)
    disc(cabin, -0.131, 0.18, 0.069, -0.019, "night", 14, 0.76)
    disc(cabin, -0.11, 0.194, 0.015, -0.021, "wake", 8)
    disc(ballmark, 0.203, 0.147, 0.066, -0.02, "lemon", 16)
    disc(ballmark, 0.183, 0.168, 0.019, -0.022, "white", 8)
    views = [move(-0.935, -0.035, 1.47), move(0.84, -0.035, 1) @ Matrix.Scale(1.25, 4)]
    measuring.done("dropcabin", [framed(of="slate")], [shaft, tick, cabin, ballmark, hand],
                   more=[("tick", ticks), ("cabin", views), ("ball", views), ("hand", views)])


def waterglobe():
    start()
    wall, sky, drop, spray, pencil = (Part(n) for n in ("wall", "sky", "drop", "spray", "pencil"))
    # A bevelled porthole and the curved limb of Earth beyond the glass.
    box(wall, (2.74, 0.075, 1.86), (0, 0.12, 0.93), "spar")
    for s in (-1, 1):
        box(wall, (0.40, 0.16, 1.74), (s*1.115, 0, 0.93), "hull", 0.035)
        for i in range(5):
            panel(sky, s*1.116, 0.278 + i*0.325, 0.32, 0.26, -0.088, "slate")
            for k in (-1, 1):
                panel(sky, s*1.116, 0.31 + i*0.325 + k*0.048, 0.24, 0.036, -0.096, "spar")
            panel(sky, s*1.04, 0.206 + i*0.325, 0.047, 0.03, -0.096, "tangerine" if i%2 else "wake")
        box(wall, (0.031, 0.03, 1.46), (s*1.344, -0.135, 0.93), "gold-line")
        for z in (0.23, 1.63):
            box(wall, (0.035, 0.14, 0.039), (s*1.344, -0.07, z), "slate")
    wall.add(*lathe([(0.91, 0), (0.89, 0.045), (0.78, 0.045), (0.75, 0.012)], 32, False, False), "hull", move(0, 0, 0.93) @ turned(90, "X"))
    bent(sky, 0, 0.93, 0.705, 0.775, 0, 360, -0.037, "slate", 40)
    for i in range(12):
        a = i*pi/6
        disc(sky, 0.837*cos(a), 0.93+0.837*sin(a), 0.022, -0.05, "slate", 6)
    disc(sky, 0, 0.93, 0.752, -0.016, "night", 48)
    for i in range(14):
        a, r = 0.18+i*0.20, 0.40+(i*17%5)*0.06
        disc(sky, r*cos(a), 0.93+r*sin(a), 0.009, -0.02, "white", 5)
    for i, of in enumerate(("wake", "sea-blue", "deep")):
        flat(sky, arc(0, 0.93, 0.74, 187+i*4, 353-i*4, 25) + [(0.4, 0.91-i*0.053), (0, 0.938-i*0.053), (-0.4, 0.91-i*0.053)], -0.026-0.004*i, of)
    for x, z, r in ((-0.30, 0.62, 0.23), (0.28, 0.71, 0.25), (0.09, 0.38, 0.16)):
        disc(sky, x, z, r, -0.04, "white", 13, 0.087)
    drop.add(*ball(0.215, (0, -0.46, 1.06), n=24, m=16), "glow-clear")
    spray.add(*ball(0.045, (0.33, -0.44, 1.27), n=12, m=8), "glow-clear")
    spray.add(*ball(0.022, (0.42, -0.42, 1.17), n=9, m=6), "glow-clear")
    spray.add(*ball(0.03, (-0.34, -0.45, 1.33), n=10, m=7), "glow-clear")
    to = move(-0.40, -0.38, 0.59) @ turned(64, "Y")
    for rows, of in (([(0.029, -0.34), (0.029, 0.258)], "lemon"), ([(0.031, -0.30), (0.031, -0.234)], "spar"),
                     ([(0.03, -0.36), (0.03, -0.298)], "brick-red"), ([(0.029, 0.258), (0.007, 0.334)], "limestone"),
                     ([(0.008, 0.33), (0.001, 0.352)], "night")):
        pencil.add(*lathe(rows, 6), of, to)
    measuring.done("waterglobe", [wall, drop, spray], [sky, pencil])


def childletter():
    """What a child of ten wrote to the museum: whoever holds it has the writing before them, and those across from them see
    the drawing on the other side, of the station and of water that floats in it."""
    start()
    sheet_, drawn = Part("letter"), Part("drawn")
    wide, high = 0.19, 0.25
    box(sheet_, (wide, 0.003, high), (0, 0, high / 2), "paper")
    crayon = Part("crayon")
    panel(crayon, 0, 0.125, wide - 0.004, high - 0.004, -0.0022, "lamp-pale")
    # The station, all of it crooked.
    flat(crayon, [(-0.030, 0.150), (0.034, 0.156), (0.032, 0.184), (-0.032, 0.178)], -0.003, "spar")
    stroke(crayon, [(-0.072, 0.163), (-0.031, 0.164), (0.033, 0.171), (0.074, 0.176)], 0.006, -0.0032, "spar")
    for x, z in ((-0.066, 0.163), (0.064, 0.175)):
        flat(crayon, [(x - 0.013, z - 0.034), (x + 0.014, z - 0.032), (x + 0.012, z + 0.034), (x - 0.015, z + 0.032)], -0.0036, "sea-blue")
        for k in (-0.016, 0.002, 0.018):
            bar(crayon, (x - 0.014, z + k), (x + 0.013, z + k + 0.002), 0.003, -0.004, "white")
    for x in (-0.012, 0.012):
        disc(crayon, x, 0.168, 0.007, -0.0036, "white", 9)
    # Round water, one star after the other, and the question itself.
    for x, z, r in ((-0.045, 0.085, 0.024), (0.004, 0.108, 0.013), (0.036, 0.080, 0.018), (-0.008, 0.062, 0.009)):
        disc(crayon, x, z, r, -0.003, "sea-blue", 12)
        disc(crayon, x - r * 0.05, z + r * 0.04, r * 0.76, -0.0034, "wake", 12)
        disc(crayon, x - r * 0.3, z + r * 0.35, r * 0.2, -0.0038, "white", 6)
    for x, z in ((-0.07, 0.222), (0.02, 0.226), (0.078, 0.130), (-0.078, 0.036)):
        flat(crayon, [(x - 0.007, z), (x, z - 0.007), (x + 0.007, z), (x, z + 0.007)], -0.003, "tangerine")
    stroke(crayon, [(0.056, 0.047), (0.062, 0.058), (0.074, 0.054), (0.072, 0.043), (0.064, 0.036), (0.064, 0.027)], 0.006, -0.003, "brick-red")
    disc(crayon, 0.064, 0.016, 0.004, -0.003, "brick-red", 7)
    writing = Part("writing")
    panel(writing, 0, 0.125, wide - 0.004, high - 0.004, -0.0022, "lamp-pale")
    for i in range(7):
        z = 0.222 - i * 0.03
        panel(writing, 0, z - 0.013, 0.164, 0.0012, -0.0026, "wake")
        at, k = -0.078, 0
        while at < (0.07 if i not in (1, 6) else 0.0):
            w = 0.008 + 0.004 * ((i * 3 + k * 5) % 3)
            stroke(writing, [(at, z + 0.005), (at + w * 0.5, z + 0.007 - 0.004 * (k % 2)), (at + w * 0.35, z - 0.007), (at + w, z - 0.004 + 0.006 * ((k + i) % 2))], 0.0026, -0.003, "slate")
            at, k = at + w + 0.005, k + 1
    for half, to in ((crayon, move()), (writing, turned(180))):
        first = len(drawn.places)
        drawn.places += [to @ p for p in half.places]
        drawn.faces += [[first + i for i in ids] for ids in half.faces]
        drawn.stuffs += half.stuffs
    measuring.done("childletter", [sheet_], [drawn])


def waterball():
    """Water with nothing under it, large as a head, three drops beside it, and one that is about to be at the floor."""
    start()
    drop, spray, low = Part("drop"), Part("spray"), Part("low")
    low.add(*ball(0.016, (0.13, -0.06, 0.018), n=12, m=8), "glow-clear")
    drop.add(*ball(0.17, (0, 0, 1.72), n=26, m=18), "glow-clear")
    for r, at in ((0.036, (0.25, 0.02, 1.86)), (0.02, (0.31, -0.03, 1.77)), (0.026, (-0.25, -0.04, 1.57))):
        spray.add(*ball(r, at, n=12, m=8), "glow-clear")
    measuring.done("waterball", [drop, spray, low])


def liftwall():
    """The back of a lift that goes up a tower: through its glass one sees the shaft, with the ropes and the beams of the floors."""
    start()
    wall, shaft, beam, rope, sign = (Part(n) for n in ("wall", "shaft", "beam-0", "rope", "arrow-0"))
    # The glass is from 0.62 to 2.24 high and 2.5 wide. What goes by behind it is hidden over and under that.
    panel(shaft, 0, 1.43, 2.6, 1.72, 0.10, "slate")
    for x in (-1.13, 1.13):
        panel(shaft, x, 1.43, 0.09, 1.72, 0.09, "spar")
        for z in range(9):
            panel(shaft, x, 0.68 + z * 0.19, 0.045, 0.05, 0.086, "night")
    for x in (-0.62, 0.62):
        panel(shaft, x, 1.43, 0.035, 1.72, 0.092, "night")
    # Each floor: a beam, a lamp on either side and the edge of its concrete.
    panel(beam, 0, 0, 2.5, 0.17, 0.07, "hull")
    panel(beam, 0, 0.055, 2.5, 0.022, 0.066, "spar")
    panel(beam, 0, -0.07, 2.5, 0.022, 0.066, "spar")
    for x in (-0.86, 0.86):
        panel(beam, x, -0.15, 0.24, 0.07, 0.064, "lemon")
        panel(beam, x, -0.15, 0.16, 0.034, 0.062, "white")
    for x in (-0.12, 0, 0.12):
        panel(rope, x, 1.52, 0.028, 2.0, 0.05, "limestone")
        for k in range(12):
            bar(rope, (x - 0.012, 0.56 + k * 0.16), (x + 0.012, 0.62 + k * 0.16), 0.012, 0.048, "spar")
    # The car itself, of brushed plates with dark joints.
    box(wall, (3.5, 0.10, 0.62), (0, 0, 0.31), "hull", 0.012)
    box(wall, (3.5, 0.10, 0.46), (0, 0, 2.47), "hull", 0.012)
    for s in (-1, 1):
        box(wall, (0.50, 0.10, 1.64), (s * 1.50, 0, 1.43), "hull", 0.012)
        box(wall, (0.055, 0.13, 1.68), (s * 1.262, -0.01, 1.43), "spar", 0.01)
        box(wall, (0.04, 0.11, 2.7), (s * 1.75, -0.02, 1.35), "slate")
        for x in (0.42, 1.26):
            box(wall, (0.012, 0.012, 0.52), (s * x, -0.053, 0.34), "spar")
    for z in (0.62, 2.24):
        box(wall, (2.58, 0.13, 0.05), (0, -0.01, z), "spar", 0.01)
    box(wall, (3.5, 0.13, 0.09), (0, -0.01, 0.045), "slate", 0.01)
    # A rail to hold on to.
    wall.add(*tube([(-1.62, -0.05, 0.94), (-1.6, -0.15, 0.94), (1.6, -0.15, 0.94), (1.62, -0.05, 0.94)], 0.024, 8), "gold-line")
    for x in (-0.8, 0, 0.8):
        wall.add(*tube([(x, -0.15, 0.94), (x, -0.05, 0.90)], 0.014, 6), "gold-line")
    # Over the glass: where it goes, in lights. On the right: the buttons.
    box(wall, (0.86, 0.03, 0.27), (0, -0.06, 2.46), "slate", 0.012)
    panel(shaft, 0, 2.46, 0.80, 0.21, -0.078, "night")
    number(shaft, "10", -0.17, 2.46, 0.135, -0.082, "lemon")
    flat(sign, [(-0.07, 0.05), (0, -0.055), (0.07, 0.05)], -0.082, "tangerine")
    box(wall, (0.30, 0.03, 0.92), (1.50, -0.06, 1.42), "slate", 0.012)
    for k in range(5):
        for s in (-1, 1):
            on = k == 4 and s == 1
            disc(shaft, 1.50 + s * 0.065, 1.12 + k * 0.135, 0.046, -0.078, "lemon" if on else "white", 14)
            number(shaft, str(2 * k + (s + 1) // 2 + 1), 1.50 + s * 0.065, 1.12 + k * 0.135, 0.04, -0.081, "slate")
    disc(shaft, 1.50, 1.79, 0.042, -0.078, "brick-red", 14)
    for i in range(4):
        panel(shaft, 1.50, 1.045 - i * 0.018, 0.16, 0.007, -0.078, "spar")
    measuring.done("liftwall", [wall], [shaft, rope, beam, sign],
                   more=[("beam", [move(z=0.5 + 0.8 * i) for i in range(3)]), ("arrow", [move(0.12, 0, 2.46), move(0.28, 0, 2.46)])])


def stationwall():
    """The inside of a module of the station, seen along it: racks on both sides, the hatch to the next one, and lights and bags all round."""
    start()
    wall, view, bags, work, marks, rail, over, under, lamp = (Part(n) for n in ("wall", "view", "bags-0", "work-0", "marks-0", "rail-0", "over-0", "under-0", "lamp-0"))
    # The hatch, and one module after the other through it.
    for w, y, of in ((1.62, 0.02, "spar"), (1.46, 0.018, "hull"), (1.26, 0.016, "limestone"), (1.05, 0.014, "slate"), (0.95, 0.012, "hull"),
                     (0.80, 0.010, "limestone"), (0.62, 0.008, "slate"), (0.54, 0.006, "deep"), (0.40, 0.004, "wake")):
        flat(view, [(x, 1.36 + up) for x, up in kit.rounded(w, w, w * 0.24, 3)], y, of)
    for s in (-1, 1):
        # What stands along the walls of the next ones, and their lights.
        for x, h, of, y in ((0.555, 0.30, "tile", 0.0132), (0.36, 0.20, "tangerine", 0.0092)):
            for up in (-0.24, 0.06):
                panel(view, s * x, 1.36 + up * h * 3, 0.25 * h, h * 0.5, y, of)
        for x, y in ((0.36, 0.0138), (0.22, 0.0094)):
            panel(view, s * x, 1.34 + x * 1.42, x * 0.62, 0.03, y, "white")
    ring = kit.rounded(1.80, 1.80, 0.44, 3)
    wall.add(*tube([(x, -0.035, 1.36 + z) for x, z in ring], 0.075, 5, True), "hull")
    wall.add(*tube([(x * 0.915, -0.085, 1.36 + z * 0.915) for x, z in ring], 0.022, 4, True), "gold-line")
    for z, h in ((2.575, 0.31), (0.17, 0.34)):
        box(wall, (1.9, 0.30, h), (0, 0.02, z), "hull", 0.03)
    # Two racks on either side, one with work to do on it and one of bags.
    box(bags, (0.94, 0.30, 1.96), (0, 0.02, 1.36), "white")
    for k, z in enumerate((0.64, 1.24, 1.84)):
        bags.add(*kit.boxy([(z, 0.74, 0.12), (z + 0.05, 0.82, 0.2), (z + 0.42, 0.82, 0.2), (z + 0.48, 0.72, 0.12)], 0.07, 0), "paper" if k % 2 else "hull", move(0, -0.17))
        for d in (-0.2, 0.2):
            box(bags, (0.05, 0.02, 0.46), (d, -0.275, z + 0.235), "tile")
        box(bags, (0.2, 0.01, 0.13), (0, -0.277, z + 0.26), "tangerine" if k == 1 else "white")
    box(work, (0.94, 0.30, 1.96), (0, 0.02, 1.36), "hull")
    for z in (0.62, 1.05, 1.48, 1.91):
        box(work, (0.80, 0.05, 0.37), (0, -0.145, z), "limestone" if z != 1.48 else "slate")
    for z in (0.62, 1.05, 1.91):
        for k in range(3):
            disc(marks, -0.27 + k * 0.1, z + 0.07, 0.024, -0.176, ("wake", "lemon", "tangerine")[(k + int(z * 10)) % 3], 8)
        panel(marks, 0.16, z + 0.02, 0.3, 0.19, -0.173, "hull")
        for k in range(2):
            panel(marks, 0.15, z + 0.055 - k * 0.06, 0.24, 0.022, -0.176, "spar")
    # Rails to pull oneself along by, one up each side of the racks.
    rail.add(*tube([(0, -0.14, 0.62), (0, -0.21, 0.67), (0, -0.21, 2.05), (0, -0.14, 2.10)], 0.017, 5), "sea-blue")
    # The corners between the walls and what is over and under them are cut off, and there the lights are.
    for part, up in ((over, 1), (under, -1)):
        part.add(*block((2.02, 0.40, 0.24), (0, 0, 0), 0.03), "hull", move(0, -0.10, 1.36 + up * 1.17) @ turned(up * 28, "X"))
    tilt = move(0, -0.10, 2.53) @ turned(28, "X")
    lamp.add([tilt @ kit.Vector((x, -0.204, z)) for x, z in ((-0.92, -0.075), (0.92, -0.075), (0.92, 0.075), (-0.92, 0.075))], [(0, 1, 2, 3)], "white")
    for s in (-1, 1):
        wall.add(*tube([(s * 1.02, -0.2, 2.30), (s * 1.3, -0.35, 2.22), (s * 1.75, -0.31, 2.27), (s * 2.75, -0.26, 2.28)], 0.024, 4), "spar" if s > 0 else "tile")
    # On the left somebody's work, on the right screens.
    box(wall, (0.42, 0.03, 0.27), (-1.42, -0.23, 1.49), "slate", 0.012)
    box(wall, (0.42, 0.20, 0.022), (-1.42, -0.32, 1.35), "slate")
    panel(view, -1.42, 1.495, 0.37, 0.22, -0.249, "deep")
    disc(view, -1.42, 1.44, 0.13, -0.252, "sea-blue", 14, 0.6)
    stroke(view, [(-1.59, 1.47), (-1.5, 1.56), (-1.38, 1.53), (-1.26, 1.45)], 0.012, -0.254, "lemon")
    for x in (1.22, 1.62):
        panel(view, x, 1.48, 0.34, 0.27, -0.176, "deep")
        for k in range(4):
            panel(view, x - 0.03 * (k % 2) - 0.03, 1.57 - k * 0.055, 0.22 - 0.05 * (k % 3), 0.018, -0.179, "wake" if k != 2 else "lemon")
    sides = lambda *at: [move(s * x) for s in (-1, 1) for x in at]
    measuring.done("stationwall", [wall, bags, work, rail, over, under], [view, marks, lamp],
                   more=[("bags", sides(2.42)), ("work", sides(1.42)), ("marks", sides(1.42)), ("rail", sides(1.0, 1.9)),
                         ("over", sides(1.92)), ("under", sides(1.92)), ("lamp", sides(1.92))])


def homecoming():
    """Two separate close-ups of objects on Earth. Only the ends of the chopsticks enter the picture."""
    start()
    plate, food, front, back, magazine, page = (Part(n) for n in ("plate", "food", "front", "back", "magazine", "page-0"))
    plate.add(*lathe([(0.135, 0), (0.138, 0.012), (0.247, 0.047), (0.253, 0.055),
                      (0.242, 0.062), (0.144, 0.029), (0.13, 0.028)], 24), "hull")
    plate.add(*lathe([(0.182, 0.043), (0.193, 0.047)], 24, False, False), "tile")
    box(food, (0.151, 0.085, 0.066), (0, 0, 0.29), "white", 0.023)
    # A curved slice over the rice, with a band of nori.
    rice = len(food.places)
    food.add(*tube([(-0.093, 0, 0.294), (-0.068, 0, 0.321), (0, 0, 0.325),
                    (0.068, 0, 0.321), (0.093, 0, 0.294)], 0.014, 8), "tangerine")
    for p in food.places[rice:]:
        p.y *= 3.8
    box(food, (0.038, 0.097, 0.081), (0, 0, 0.298), "spruce", 0.009)
    for sign, stick in ((-1, front), (1, back)):
        stick.add(*tube([(-0.038, 0.053*sign, 0.28), (0.23, 0.073*sign, 0.46),
                         (0.451, 0.09*sign, 0.61)], [0.007, 0.011, 0.014], 8), "walnut")
        stick.add(*tube([(0.33, 0.081*sign, 0.528), (0.451, 0.09*sign, 0.61)], 0.015, 8), "brick-red")
    box(magazine, (0.734, 0.46, 0.014), (0, 0, 0.007), "brick-red")
    for s in (-1, 1):
        box(magazine, (0.35, 0.444, 0.022), (s*0.18, 0, 0.025), "paper")
        for j in range(8):
            box(magazine, (0.23 - (j%3)*0.024, 0.008, 0.002), (s*0.17, 0.058 - j*0.029, 0.037), "spar")
        box(magazine, (0.272, 0.09, 0.003), (s*0.17, 0.147, 0.038), "spruce" if s == 1 else "tile")
    box(page, (0.343, 0.438, 0.002), (0.174, 0, 0), "white")
    for s in (-1, 1):
        box(page, (0.262, 0.15, 0.001), (0.168, 0.107, s*0.0016), "gold-line" if s == 1 else "sea-blue")
        for j in range(5):
            box(page, (0.20+0.023*(j%2), 0.007, 0.001), (0.161, -0.021-j*0.031, s*0.0016), "slate")
    places = [move(z=0.05) @ turned(-a, "Y") for a in (124, 108, 93)]
    measuring.done("homecoming", [plate, food, front, back, magazine, page], more=[("page", places)], far=0.014)
