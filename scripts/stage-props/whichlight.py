"""Lamps before a door, and what comes through a hole in it. Metres, Z up, audience at -Y.
Everybody looks the same way, at the wall: the lamps are nearest, then the door, then the wall. The names of the parts
and the places that they turn about are paired with src/props/modelled/which-light.ts."""
from math import atan2, cos, degrees, hypot, pi, sin
from random import Random

import kit
import measuring
from kit import Part, ball, block, lathe, rings, tube
from measuring import arc, bar, disc, flat, move, stroke, turned


def start():
    measuring.fresh()
    kit.STUFFS.update({key: (rgb, 0.0) for key, rgb in {
        # The room: a wall by night, wood, clay.
        "dusk": (0.15, 0.17, 0.24), "dusk-line": (0.20, 0.22, 0.30), "dusk-low": (0.11, 0.12, 0.18),
        "plaster": (0.56, 0.53, 0.50), "plaster-edge": (0.74, 0.69, 0.60), "floor": (0.36, 0.33, 0.34),
        "floor-line": (0.29, 0.27, 0.29), "timber": (0.45, 0.30, 0.22), "timber-deep": (0.31, 0.21, 0.17),
        "clay": (0.66, 0.42, 0.30), "clay-deep": (0.48, 0.29, 0.22), "tile": (0.27, 0.45, 0.49),
        "tile-pale": (0.55, 0.70, 0.68), "brassy": (0.78, 0.62, 0.34), "hole": (0.07, 0.06, 0.08),
        # What gives light.
        "ember": (0.86, 0.50, 0.22), "amber-light": (0.98, 0.78, 0.42), "core": (1.0, 0.94, 0.74), "flame-low": (0.98, 0.80, 0.50), "flame-mid": (0.92, 0.65, 0.36),
        "halo": (0.40, 0.31, 0.26), "beam": (0.95, 0.76, 0.42),
        "crimson": (0.72, 0.30, 0.27), "azure": (0.29, 0.47, 0.66), "verdant": (0.40, 0.58, 0.36),
        # Paper, the eye and out of doors.
        "leaf-paper": (0.90, 0.85, 0.72), "leaf-edge": (0.74, 0.66, 0.50), "inkline": (0.28, 0.24, 0.25),
        "eyewhite": (0.91, 0.90, 0.85), "iris": (0.38, 0.46, 0.42), "pupil": (0.08, 0.08, 0.10),
        "lidskin": (0.76, 0.58, 0.47), "eyered": (0.62, 0.36, 0.33), "lens": (0.66, 0.78, 0.80),
        "sky": (0.55, 0.70, 0.78), "sky-low": (0.72, 0.80, 0.79), "cloud": (0.95, 0.94, 0.90),
        "cloud-low": (0.80, 0.83, 0.85), "bird": (0.24, 0.25, 0.32), "meadow": (0.52, 0.60, 0.38),
        "tree": (0.33, 0.47, 0.34), "tree-lit": (0.45, 0.58, 0.38), "roof-red": (0.62, 0.34, 0.27),
        "housewall": (0.86, 0.80, 0.68), "board": (0.92, 0.91, 0.86), "muddy": (0.40, 0.32, 0.26),
        "card": (0.68, 0.53, 0.37), "card-deep": (0.50, 0.38, 0.27), "wine": (0.50, 0.24, 0.28),
        "faded": (0.40, 0.47, 0.47), "dust": (0.71, 0.68, 0.62), "wicker": (0.80, 0.65, 0.43), "wicker-deep": (0.63, 0.48, 0.31), "daylight": (0.55, 0.65, 0.69), "daycloud": (0.72, 0.75, 0.74), "daycloud-low": (0.63, 0.69, 0.71),
        "trace-0": (0.30, 0.35, 0.37), "trace-0-edge": (0.20, 0.23, 0.28), "trace-1": (0.23, 0.27, 0.31),
        "trace-1-edge": (0.17, 0.19, 0.25), "trace-2": (0.17, 0.20, 0.25), "trace-2-edge": (0.14, 0.16, 0.21),
        "crimson-lit": (0.90, 0.52, 0.46), "azure-lit": (0.52, 0.70, 0.86), "verdant-lit": (0.62, 0.78, 0.55), "within": (0.27, 0.27, 0.33),
        "bundle": (0.72, 0.62, 0.48), "bundle-deep": (0.58, 0.48, 0.37),
    }.items()})


def box(p, at, size, color, bevel=0, to=None):
    p.add(*block(size, at, bevel), color, to)


def facing(p, at, radius, length, color, n=16):
    """A drum whose end looks at those who watch."""
    p.add(*lathe([(radius, 0), (radius, length)], n), color, move(*at) @ turned(90, "X"))


def rod(p, a, b, r, color, n=6):
    p.add(*tube([a, b], r, n), color)


def oillamp():
    """A clay lamp on a low stand, its spout to those who watch. The flame is a part of its own."""
    p, foot = Part("lamp-0"), .21
    p.add(*lathe([(.13, 0), (.12, .025), (.036, .045), (.036, foot-.02), (.095, foot-.004)], 8), "timber")
    p.add(*lathe([(.05, foot), (.092, foot+.026), (.08, foot+.058)], 9), "clay")
    p.add(*tube([(0, -.07, foot+.03), (0, -.135, foot+.052)], [.034, .022], 5), "clay-deep")
    return p


def flame(name="flame"):
    """Bright below and deeper above in small steps, as `burns` in whichlight_acted.py."""
    p = Part(name)
    rows = [(.012, 0), (.034, .034), (.026, .074), (.004, .14)]
    for i, colour in enumerate(("flame-low", "flame-mid", "ember")):
        p.add(*lathe(rows[i:i + 2], 7, i == 0, i == 2), colour)
    return p


def shine(p, x, z, y, r=.115):
    """A round light on a wall."""
    disc(p, x, z, r*1.42, y, "halo", 22)
    disc(p, x, z, r, y-.004, "amber-light", 20)
    disc(p, x, z, r*.68, y-.008, "core", 16)


def threelights():
    """Nothing but the wall, and three lights on it."""
    start()
    wall = Part("wall")
    flat(wall, [(-1.6, 0), (1.6, 0), (1.6, 1.8), (-1.6, 1.8)], 0, "dusk")
    flat(wall, [(-1.6, 0), (1.6, 0), (1.6, .2), (-1.6, .2)], -.004, "dusk-low")
    bar(wall, (-1.6, .205), (1.6, .205), .014, -.006, "dusk-line")
    rng = Random(4)
    for _ in range(26):
        x, z, w = rng.uniform(-1.5, 1.3), rng.uniform(.3, 1.7), rng.uniform(.05, .2)
        bar(wall, (x, z), (x+w, z+rng.uniform(-.012, .012)), .008, -.004, "dusk-line")
    lights = []
    for i, x in enumerate((-.8, 0, .8)):
        light = Part(f"light-{i}")
        shine(light, x, .95, -.012, .17)
        lights.append(light)
    measuring.done("threelights", [], [wall, *lights])


# --- an eye from beside ---
PUPIL = (-1.13, .80)


def eyeball(p, x, z, r=.30):
    """It looks to the right. `p`: what light falls on."""
    p.add(*ball(r, (x, 0, z), n=20, m=12), "eyewhite")
    for over, wide, c in [(1.03, .66, "iris"), (1.05, .33, "pupil")]:
        # A cap that lies on the ball.
        rows = [(r*over*sin(t), r*over*cos(t)) for t in (wide, wide*.66, wide*.33)]
        p.add(*lathe(rows, 18, low=False), c, move(x, 0, z) @ turned(90, "Y"))
    for sign in (1, -1):
        # A lid is a piece of a larger ball, from over the iris to the back.
        first, last = (.60, 2.5) if sign > 0 else (.72, 2.4)
        n, m = 7, 6
        places = []
        for i in range(n+1):
            t = first+(last-first)*i/n
            for k in range(m+1):
                b = (-1+2*k/m)*(1.12 if 0 < i < n else 1.0)
                places.append((x+r*1.08*cos(b)*cos(t), r*1.08*sin(b), z+sign*r*1.08*cos(b)*sin(t)))
        quads = [(i*(m+1)+k, i*(m+1)+k+1, (i+1)*(m+1)+k+1, (i+1)*(m+1)+k) for i in range(n) for k in range(m)]
        p.add(places, quads if sign > 0 else [q[::-1] for q in quads], "lidskin")
        edge = [places[k] for k in range(m+1)]
        p.add(*tube(edge, .012, 5), "lidskin")
    for k in range(5):
        b = -.72+.36*k
        a = (x+r*1.08*cos(b)*cos(.60), r*1.08*sin(b), z+r*1.08*cos(b)*sin(.60))
        rod(p, a, (a[0]+.07, a[1]*1.15, a[2]+.05), .0045, "inkline", 4)


def pot(p, x, foot, body="tile", line="tile-pale", s=1.0):
    p.add(*lathe([(r*s, foot+z*s) for r, z in [(.10, 0), (.19, .10), (.225, .24), (.17, .40), (.085, .48), (.085, .53), (.125, .60)]], 18), body, move(x))
    for z, r in [(.13, .207), (.36, .189)]:
        p.add(*lathe([(r*s, foot+z*s), (r*s, foot+(z+.022)*s)], 18, False, False), line, move(x))
    facing(p, (x, -.205*s, foot+.25*s), .062*s, .02, line, 14)
    facing(p, (x, -.222*s, foot+.25*s), .034*s, .008, "clay", 12)


def eyelines():
    """The eye, a pot, and two straight lines between them. Which way they go is what is asked."""
    start()
    p, far = Part("eye"), Part("pot")
    box(p, (-.01, 0, .03), (3.42, .62, .06), "floor", .014)
    box(p, (0, -.312, .03), (3.3, .008, .012), "brassy")
    eyeball(p, -1.42, .80)
    p.add(*lathe([(.17, .06), (.17, .09), (.03, .12), (.026, .51)], 12), "timber", move(-1.42))
    pot(far, 0, .50)
    far.add(*lathe([(.16, .06), (.16, .085), (.04, .11), (.034, .47), (.15, .50)], 14), "timber")
    rays, heads = [], []
    for name in ("high", "low"):
        # A metre of light, level, from the pupil on: which-light.ts turns it and says how long it is.
        ray, head = Part(f"ray-{name}"), Part(f"head-{name}")
        x, z = PUPIL
        rod(ray, (x, -.03, z), (x+1, -.03, z), .011, "beam", 6)
        head.add([(x+.075, -.03, z), (x-.05, -.03, z+.055), (x-.05, -.03, z-.055), (x-.022, -.055, z), (x-.022, -.005, z)],
                 [(0, 1, 3), (0, 3, 2), (0, 4, 1), (0, 2, 4), (1, 4, 2, 3)], "core")
        rays.append(ray)
        heads.append(head)
    measuring.done("eyelines", [p, far], [*rays, *heads])


def threecolours():
    """Red, blue and green, all at once, through one small black hole: that of the eye."""
    start()
    p = Part("things")
    box(p, (-.01, 0, .03), (3.42, .66, .06), "floor", .014)
    box(p, (0, -.332, .03), (3.3, .008, .012), "brassy")
    eyeball(p, -1.42, .80)
    p.add(*lathe([(.17, .06), (.17, .09), (.03, .12), (.026, .51)], 12), "timber", move(-1.42))
    # A cloth over a rail, a pot on a shelf, a branch in the ground.
    for x in (.98, 1.60):
        rod(p, (x, .1, .06), (x, .1, 1.62), .02, "timber")
    rod(p, (.93, .1, 1.60), (1.65, .1, 1.60), .02, "timber")
    folds = 9
    top, low = [], []
    for i in range(folds*2+1):
        x = 1.04+.50*i/(folds*2)
        y = .075-.028*(i % 2)
        top.append((x, y, 1.60))
        low.append((x+.012*sin(i), y-.03*(i % 2), 1.15+.014*cos(i*1.7)))
    p.add([*top, *low], [(i, i+len(top), i+len(top)+1, i+1) for i in range(len(top)-1)], "crimson")
    box(p, (1.29, .06, .62), (.60, .30, .03), "timber", .006)
    pot(p, 1.29, .635, "azure", "tile-pale", .68)
    for k in range(7):
        a = -.9+.3*k
        tip = (1.29+.33*sin(a), -.02, .10+.36*cos(a))
        mid = (1.29+.17*sin(a), -.06, .07+.22*cos(a))
        side = (cos(a)*.052, 0, -sin(a)*.052)
        p.add([(1.29, -.02, .06), tuple(m+s for m, s in zip(mid, side)), tip, tuple(m-s for m, s in zip(mid, side))],
              [(0, 1, 2), (0, 2, 3)], "verdant" if k % 2 else "tree")
        p.add([(1.29, -.02, .06), tuple(m+s for m, s in zip(mid, side)), tip, tuple(m-s for m, s in zip(mid, side))],
              [(2, 1, 0), (3, 2, 0)], "tree")
    rays = []
    for name, z, c in [("red", 1.38, "crimson"), ("blue", .80, "azure"), ("green", .30, "verdant")]:
        ray = Part(f"ray-{name}")
        a, b = (1.03 if name != "blue" else 1.14, -.05, z), (PUPIL[0], 0, PUPIL[1])
        rod(ray, a, b, .016, c, 6)
        for t in (.28, .60):
            x, y, zz = [u+(v-u)*t for u, v in zip(a, b)]
            slope = atan2(b[2]-a[2], b[0]-a[0])
            to = move(x, y, zz) @ turned(-degrees(slope), "Y")
            ray.add([(.085, 0, 0), (-.05, 0, .055), (-.05, 0, -.055), (-.022, -.025, 0), (-.022, .025, 0)],
                    [(0, 1, 3), (0, 3, 2), (0, 4, 1), (0, 2, 4), (1, 4, 2, 3)], c, to)
        rays.append(ray)
    measuring.done("threecolours", [p], rays)


def mixeddish():
    """Three paints on a dish. Seen from above."""
    start()
    p, mud = Part("dish"), Part("mud")
    p.add(*lathe([(.24, 0), (.27, .012), (.40, .05), (.47, .10), (.46, .108), (.385, .066), (.30, .046), (.002, .042)], 32), "eyewhite")
    p.add(*lathe([(.436, .0935), (.452, .102)], 32, False, False), "tile")
    blobs = []

    def pool(part, x, y, r, c, seed, z=.046):
        rng = Random(seed)
        n = 18
        a, b = rng.uniform(0, 6), rng.uniform(0, 6)
        edge = [r*(1+.07*sin(2*2*pi*i/n+a)+.05*sin(3*2*pi*i/n+b)) for i in range(n)]
        loops = [[(x+e*k*cos(2*pi*i/n), y+e*k*sin(2*pi*i/n), z+h) for i, e in enumerate(edge)] for k, h in [(1, 0), (.93, .013), (.7, .02)]]
        part.add(*rings(loops, low=False), c)

    for i, (name, c) in enumerate([("red", "crimson"), ("blue", "azure"), ("green", "verdant")]):
        a = pi/2+2*pi*i/3
        blob = Part(name)
        pool(blob, .20*cos(a), .20*sin(a), .115, c, i, .046+.004*i)
        blobs.append(blob)
    pool(mud, 0, 0, .25, "muddy", 9, .058)
    for k, c in enumerate(("crimson", "azure", "verdant")):
        # A streak of each that has not run in yet.
        a = 2*pi*k/3+.5
        line = [((.05+.13*t)*cos(a+1.9*t), (.05+.13*t)*sin(a+1.9*t)) for t in (0, .2, .4, .6, .8, 1)]
        wide = (.002, .013, .017, .015, .009, .002)
        places = [(x+side*q*cos(a+1.9*t), y+side*q*sin(a+1.9*t), .0795) for (x, y), q, t in zip(line, wide, (0, .2, .4, .6, .8, 1)) for side in (1, -1)]
        mud.add(places, [(2*j, 2*j+2, 2*j+3, 2*j+1) for j in range(5)], c)
    measuring.done("mixeddish", [p, *blobs, mud])


# --- the lamps, the door and the wall ---
LAMP_Y, WALL_Y, HOLE = -.95, .95, .55
PLACES = (-.80, 0, .80)
# A lamp's flame is as far under the hole as its light on the wall is over it.
FLAME = .35


def leaf_of_door(p, sign):
    """One of two leaves, shut, its hinge at x = .42 of its side. A star of eight points on it."""
    x = sign*.2215
    box(p, (x, 0, .40), (.397, .045, .80), "timber", .006)
    for z in (.20, .60):
        box(p, (x, -.026, z), (.31, .012, .30), "timber-deep")
        for t in (0, 45):
            box(p, (0, 0, 0), (.135, .012, .135), "brassy" if t else "tile", 0, move(x, -.034-.004*bool(t), z) @ turned(t, "Y"))
    box(p, (sign*.045, -.03, .41), (.016, .02, .07), "brassy")


def side_walls(p):
    for sign in (-1, 1):
        box(p, (sign*.965, 0, .40), (1.07, .09, .80), "plaster")
        box(p, (sign*.965, 0, .806), (1.07, .092, .012), "plaster-edge")
        box(p, (sign*.436, -.004, .40), (.03, .11, .80), "timber-deep")


def back_wall(p, lights):
    """The wall that everybody looks at. It is dark, whatever light falls on the model."""
    flat(lights, [(-1.48, .03), (1.48, .03), (1.48, 1.34), (-1.48, 1.34)], WALL_Y, "dusk")
    flat(lights, [(-1.48, .03), (1.48, .03), (1.48, .14), (-1.48, .14)], WALL_Y-.004, "dusk-low")
    bar(lights, (-1.48, .145), (1.48, .145), .012, WALL_Y-.006, "dusk-line")
    for x, z, w in [(-1.2, 1.18, .2), (.35, 1.1, .16), (1.05, .42, .2), (-.5, .36, .15), (-.35, 1.22, .1)]:
        bar(lights, (x, z), (x+w, z), .008, WALL_Y-.004, "dusk-line")
    box(p, (0, WALL_Y+.045, .67), (3.0, .08, 1.34), "plaster")
    box(p, (0, WALL_Y+.04, 1.345), (3.0, .10, .014), "plaster-edge")


def ground(p):
    box(p, (0, 0, .015), (3.0, 2.44, .03), "floor", .01)
    for y in (-.62, -.31, .31, .62):
        box(p, (0, y, .031), (2.9, .008, .003), "floor-line")


def lamps_and_lights():
    """Where the lamps stand and burn, and where their lights lie: that of the lamp at `x` at `-x`."""
    return [("lamp", [move(x, LAMP_Y) for x in PLACES]), ("flame", [move(x, LAMP_Y-.125, .285) for x in PLACES]),
            ("dot", [move(-x, WALL_Y-.012, 2*HOLE-FLAME) for x in PLACES])]


def doorlamps():
    """A room cut off above its door. A lamp's light falls on the wall across from it, through the gap or through the hole."""
    start()
    p, wall = Part("room"), Part("wall")
    ground(p)
    side_walls(p)
    back_wall(p, wall)
    leaves = []
    for sign, name in [(-1, "leaf-left"), (1, "leaf-right")]:
        leaf = Part(name)
        leaf_of_door(leaf, sign)
        leaves.append(leaf)
    burning, dot, strip = flame("flame-0"), Part("dot-0"), Part("strip-0")
    shine(dot, 0, 0, 0, .098)
    for wide, c, k in [(.105, "halo", 1), (.066, "amber-light", 2), (.036, "core", 3)]:
        flat(strip, [(-wide/2, .15), (wide/2, .15), (wide/2, 1.25), (-wide/2, 1.25)], -.004*k, c)
    wash = Part("wash")
    flat(wash, [(-1.44, .15), (1.44, .15), (1.44, 1.30), (-1.44, 1.30)], WALL_Y-.008, "beam")
    cover, screen = Part("cover"), Part("screen")
    box(cover, (0, -.062, .40), (.20, .022, .80), "timber", .004)
    box(cover, (0, -.076, .765), (.15, .008, .02), "brassy")
    facing(cover, (0, -.073, HOLE), .050, .007, "brassy", 18)
    facing(cover, (0, -.079, HOLE), .031, .004, "hole", 16)
    # A board on two feet, that stands between the lamp in the middle and the door; it goes to the others.
    at = LAMP_Y+.23
    box(screen, (0, at, .34), (.44, .035, .64), "timber")
    for x in (-.15, .15):
        box(screen, (x, at, .02), (.05, .20, .04), "timber-deep")
    for lo, hi, y, c in [(.07, .61, -.020, "tile"), (.16, .19, -.023, "tile-pale"), (.49, .52, -.023, "tile-pale")]:
        flat(screen, [(-.17, lo), (.17, lo), (.17, hi), (-.17, hi)], at+y, c)
    measuring.done("doorlamps", [p, oillamp(), *leaves, cover, screen], [wall, wash, burning, strip, dot],
                   more=[*lamps_and_lights(), ("strip", [move(-x, WALL_Y-.006) for x in PLACES])])


def crossrod():
    """The same without its door: a board with one hole, and a rod that goes through it from a lamp to its light."""
    start()
    p, wall = Part("room"), Part("wall")
    ground(p)
    back_wall(p, wall)
    # A frame round the hole, as slight as can be, so that one sees the lines on both sides of it.
    box(p, (0, 0, .265), (.42, .03, .47), "timber")
    box(p, (0, 0, .64), (.42, .03, .08), "timber")
    for x in (-.13, .13):
        box(p, (x, 0, .55), (.16, .03, .10), "timber")
    box(p, (0, 0, .05), (.60, .16, .04), "timber-deep", .008)
    for r, y, c in [(.052, -.017, "brassy")]:
        p.add(*lathe([(r, -.006), (r*.72, -.006), (r*.72, .006), (r, .006), (r, -.006)], 18, False, False), c, move(0, y, HOLE) @ turned(90, "X"))
    burning, dot, paths = flame("flame-0"), Part("dot-0"), []
    shine(dot, 0, 0, 0, .098)
    for i, (x, c) in enumerate(zip(PLACES, ("crimson", "azure", "verdant"))):
        a, b = (x, LAMP_Y, FLAME), (-x, WALL_Y-.02, 2*HOLE-FLAME)
        path, tint, bead = Part(f"path-{i}"), Part(f"tint-{i}"), Part(f"bead-{i}")
        rod(path, a, b, .010, "beam", 5)
        # A coloured glass before the lamp: its light is of that colour from there on, and so is what it makes on the wall.
        t = .13
        rod(tint, tuple(u+(v-u)*(t+.02) for u, v in zip(a, b)), b, .011, c, 5)
        gx, gy = x*(1-2*t), LAMP_Y+(WALL_Y-LAMP_Y)*t
        flat(tint, [(gx-.13, .20), (gx+.13, .20), (gx+.13, .54), (gx-.13, .54)], gy, c+"-lit")
        for one, two in [((gx-.14, .03), (gx-.14, .56)), ((gx+.14, .03), (gx+.14, .56)), ((gx-.15, .55), (gx+.15, .55)), ((gx-.15, .19), (gx+.15, .19))]:
            bar(tint, one, two, .022, gy-.004, "timber-deep")
        disc(tint, -x, 2*HOLE-FLAME, .139, WALL_Y-.026, "halo", 18)
        disc(tint, -x, 2*HOLE-FLAME, .100, WALL_Y-.030, c, 18)
        disc(tint, -x, 2*HOLE-FLAME, .066, WALL_Y-.034, c+"-lit", 14)
        bead.add(*ball(.040, a, n=7, m=4), c+"-lit")
        paths += [path, tint, bead]
    # From the lamp on the left to the light on the right.
    stick = Part("stick")
    a, b = (-.80, LAMP_Y, FLAME), (.80, WALL_Y-.03, 2*HOLE-FLAME)
    rod(stick, a, b, .017, "leaf-edge", 8)
    for t in (.02, .97):
        lo, hi = [tuple(u+(v-u)*k for u, v in zip(a, b)) for k in (t-.018, t+.028)]
        rod(stick, lo, hi, .024, "crimson", 8)
    measuring.done("crossrod", [p, oillamp(), stick], [wall, burning, dot, *paths], more=lamps_and_lights())


def windowleft():
    """A window with the day in it, and the shape of it that stays when one looks at the dark wall beside it."""
    start()
    wall, day = Part("wall"), Part("day")
    flat(wall, [(-1.75, 0), (1.75, 0), (1.75, 1.8), (-1.75, 1.8)], 0, "dusk-low")
    for x, z, w in [(-1.5, .4, .3), (.3, .25, .4), (1.0, .62, .3), (.2, 1.6, .3), (-1.45, 1.62, .2), (1.2, 1.5, .22)]:
        bar(wall, (x, z), (x+w, z), .01, -.004, "dusk")
    cx, cz, w, h = -.75, 1.0, .72, .84
    box(wall, (cx, -.012, cz), (w+.14, .02, h+.14), "timber-deep")
    flat(day, [(cx-w/2, cz-h/2), (cx+w/2, cz-h/2), (cx+w/2, cz+h/2), (cx-w/2, cz+h/2)], -.026, "daylight")
    cloud_at(day, cx, cz-.02, .95, -.030, 1, "daycloud-low", "daycloud")
    for a, b in [((cx, cz-h/2), (cx, cz+h/2)), ((cx-w/2, cz+.06), (cx+w/2, cz+.06))]:
        bar(day, a, b, .055, -.036, "timber-deep")
    traces = []
    for i in range(3):
        trace = Part(f"trace-{i}")
        gx = .78
        def pane(x0, x1, z0, z1, q, y, c):
            corners = [(x1-q, z1-q, 0), (x0+q, z1-q, pi/2), (x0+q, z0+q, pi), (x1-q, z0+q, 3*pi/2)]
            flat(trace, [(x+q*cos(t+k*pi/4), z+q*sin(t+k*pi/4)) for x, z, t in corners for k in range(3)], y, c)

        pane(gx-w/2-.035, gx+w/2+.035, cz-h/2-.035, cz+h/2+.035, .13, -.008, f"trace-{i}-edge")
        for x0, x1 in [(gx-w/2, gx-.04), (gx+.04, gx+w/2)]:
            for z0, z1 in [(cz-h/2, cz+.02), (cz+.10, cz+h/2)]:
                pane(x0+.01, x1-.01, z0+.01, z1-.01, .07, -.012, f"trace-{i}")
        traces.append(trace)
    measuring.done("windowleft", [], [wall, day, *traces])


def book(p, x, z, wide, high, thick, color):
    """Shut, upright, its back to those who watch."""
    box(p, (x, 0, z+high/2), (thick, wide, high), color)
    p.add([(x+a*(thick/2-.012), b*(wide/2-.015), z+high+.002) for a, b in [(-1, -1), (1, -1), (1, 1), (-1, 1)]], [(0, 1, 2, 3)], "leaf-edge")
    for k in (.14, .82):
        bar(p, (x-thick/2, z+high*k), (x+thick/2, z+high*k), .016, -wide/2-.002, "brassy")


def sevenbooks():
    """Seven volumes of one work, and a thin one that goes into the basket. The number of dots is that of the volume."""
    start()
    p, thin, basket = Part("shelf"), Part("thin"), Part("basket")
    box(p, (-.28, 0, .33), (1.74, .46, .05), "timber", .01)
    for x in (-1.04, .48):
        box(p, (x, 0, .155), (.07, .40, .31), "timber-deep", .008)
    fresh, old, dust = Part("fresh"), Part("faded"), Part("dust")
    for i in range(7):
        x = -.97+.158*i
        for part, c in [(fresh, "tile"), (old, "faded")]:
            book(part, x, .355, .32, .46, .140, c)
            for k in range(i+1):
                row, col = divmod(k, 2)
                two = 2 if (i+1)-row*2 >= 2 else 1
                disc(part, x+(col-(two-1)/2)*.046, .66-.046*row, .014, -.162, "core", 6)
        rng = Random(i)
        loop = [(x+sx*(.069+rng.uniform(0, .006)), sy*(.155+rng.uniform(0, .012)), .815) for sx, sy in [(-1, -1), (0, -1.03), (1, -1), (1, 0), (1, 1), (-1, 1)]]
        dust.add(*rings([loop, [(a*.96+x*.04, b*.9, .835+rng.uniform(0, .008)) for a, b, _ in loop]]), "dust")
    book(thin, .43, .355, .30, .42, .046, "clay")
    # The basket stands beside the shelf, open above.
    c = move(.93, -.02)
    basket.add(*lathe([(.165, 0), (.215, .335), (.20, .335), (.16, .03), (.002, .03)], 16, high=False), "wicker-deep", c)
    for row in range(5):
        for k in range(16):
            lo, hi = [(.168+.0145*r, .010+.066*r) for r in (row+.08, row+.92)]
            t, u = [2*pi*(k+q)/16 for q in (.06, .94)]
            out = .004+.006*((k+row) % 2)
            basket.add([((r+out)*cos(a), (r+out)*sin(a), z) for r, z, a in [(*lo, t), (*lo, u), (*hi, u), (*hi, t)]], [(0, 1, 2, 3)], "wicker" if (k+row) % 2 else "card", c)
    basket.add(*lathe([(.212, .33), (.234, .34), (.220, .358), (.194, .345)], 16, False, False), "wicker", c)
    # The cloth that they come in. It falls down on to the shelf.
    wrap, cord, rng = Part("wrap"), Part("cord"), Random(3)
    outline = [(-1.075, -.19), (-.80, -.20), (-.50, -.19), (-.18, -.20), (.075, -.19), (.085, .18), (-.50, .19), (-1.085, .18)]
    folds = [[(x+rng.uniform(-.012, .012), y+rng.uniform(-.012, .012), z) for x, y in outline] for z in (.355, .52, .70, .845)]
    folds.append([(-.5+(x+.5)*.95, y*.8, .862+rng.uniform(0, .015)) for x, y in outline])
    wrap.add(*rings(folds, low=False), "bundle")
    for z in (.50, .72):
        bar(cord, (-1.09, z), (.09, z+.01), .022, -.222, "wine")
    for x in (-.80, -.18):
        bar(cord, (x, .355), (x, .87), .022, -.224, "wine")
    disc(cord, -.18, .725, .035, -.228, "wine", 8)
    measuring.done("sevenbooks", [p, fresh, old, dust, thin, basket, wrap], [cord])


def copydesk():
    """A low table. What is on the left is being written once more on the right: from right to left, line by line."""
    start()
    p, pen = Part("table"), Part("pen")
    box(p, (0, 0, .30), (1.9, .92, .045), "timber", .012)
    for x in (-.85, .85):
        for y in (-.36, .36):
            box(p, (x, y, .14), (.07, .07, .28), "timber-deep")
    top = .3225

    def page(part, x, y, w, h, z, c):
        part.add([(x-w/2, y-h/2, z), (x+w/2, y-h/2, z), (x+w/2, y+h/2, z), (x-w/2, y+h/2, z)], [(0, 1, 2, 3)], c)

    def line(part, a, b, w, z, c):
        (x, y), (u, v) = a, b
        n = hypot(u-x, v-y)
        dx, dy = -(v-y)/n*w/2, (u-x)/n*w/2
        part.add([(x-dx, y-dy, z), (u-dx, v-dy, z), (u+dx, v+dy, z), (x+dx, y+dy, z)], [(0, 1, 2, 3)], c)

    def words(part, right, y, length, z, seed):
        """Marks that nobody can read, from right to left."""
        rng = Random(seed)
        x = right
        while x > right-length+.03:
            step = min(rng.uniform(.018, .055), x-(right-length))
            line(part, (x, y), (x-step, y+rng.uniform(-.004, .004)), .009, z, "inkline")
            if rng.random() < .5:
                line(part, (x-step*.4, y), (x-step*.4+.004, y+.018), .006, z, "inkline")
            x -= step+.014

    def figure(part, x, y, z, a, b, r=.088):
        """A star's circle, and that round which it goes."""
        n = max(4, round(20*(b-a)/(2*pi)))
        for i in range(n):
            t, u = a+(b-a)*i/n, a+(b-a)*(i+1)/n
            line(part, (x+r*cos(t), y+r*sin(t)), (x+r*cos(u), y+r*sin(u)), .008, z, "crimson")

    # The book that lies open.
    box(p, (-.44, .02, top+.008), (.80, .58, .016), "tile", .004)
    for sign in (-1, 1):
        loops = [[(-.44+sign*x, y, z) for x, z in [(.005, top+.045), (.10, top+.058), (.26, top+.048), (.375, top+.024), (.375, top+.014), (.005, top+.014)]]
                 for y in (-.26, .30)]
        places, faces = rings(loops)
        p.add(places, faces if sign > 0 else [tuple(reversed(f)) for f in faces], "leaf-paper")
    z = top+.0605
    for sign, seed in [(1, 3), (-1, 5)]:
        x = -.44+sign*.185+.125
        for k in range(8):
            if sign < 0 and k < 4:
                continue
            words(p, x, .235-.058*k, .25, z, seed*20+k)
    figure(p, -.625, .15, z, 0, 2*pi)
    figure(p, -.625+.066, .15+.058, z+.0004, 0, 2*pi, .03)
    # The sheet beside it, half of it done.
    page(p, .44, .02, .44, .60, top+.004, "leaf-paper")
    page(p, .45, .012, .46, .62, top+.002, "leaf-edge")
    for k in range(4):
        words(p, .62, .27-.058*k, .36, top+.006, 70+k)
    rows = []
    for k in range(3):
        row = Part(f"row-{k}")
        words(row, .62, .038-.058*k, .36, top+.006, 90+k)
        rows.append(row)
    turns = []
    for k in range(4):
        piece = Part(f"arc-{k}")
        figure(piece, .44, -.185, top+.006, pi/2+pi/2*k, pi/2+pi/2*(k+1), .075)
        turns.append(piece)
    # Ink, a lamp, and the reed: its point is where the first line begins.
    p.add(*lathe([(.045, top), (.06, top+.02), (.055, top+.06), (.03, top+.07), (.03, top+.06), (.002, top+.055)], 12, high=False), "tile", move(.80, .10))
    p.add(*lathe([(.028, top+.0585), (.002, top+.0585)], 10, False, False), "hole", move(.80, .10))
    at = move(.76, .33)
    p.add(*lathe([(.06, top), (.10, top+.03), (.092, top+.065), (.03, top+.075)], 12), "clay", at)
    rod(p, (.70, .30, top+.045), (.655, .275, top+.07), .02, "clay-deep")
    burning = flame()
    burning.places = [move(.65, .272, top+.075) @ it for it in burning.places]
    a, b = (.62, .038, top+.008), (.80, -.10, top+.30)
    pen.add(*tube([a, tuple(u+(v-u)*.12 for u, v in zip(a, b)), b], [.003, .012, .013], 6), "card")
    measuring.done("copydesk", [p, pen], [*rows, *turns, burning])


# --- out of doors ---


def cloud_at(p, x, z, s, y, sign=1, low="cloud-low", high="cloud"):
    """`sign`: -1 upside down and the other way round."""
    for dx, dz, r, c in [(.02, -.03, .15, low), (-.17, -.045, .10, low), (.20, -.045, .11, low),
                         (-.16, -.015, .10, high), (.0, .035, .15, high), (.18, -.01, .11, high)]:
        disc(p, x+sign*dx*s, z+sign*dz*s, r*s, y-(.002 if c == high else 0), c, 14)


def bird_at(p, x, z, s, y, sign=1, color="bird"):
    """It flies to the right; `sign` -1: to the left, on its back."""
    shape = lambda pts: [(x+sign*a*s, z+sign*b*s) for a, b in pts]
    flat(p, shape([(-.16, .0), (-.06, -.035), (.06, -.035), (.12, .0), (.06, .03), (-.05, .02)]), y, color)
    flat(p, shape([(.12, .004), (.17, .012), (.12, .022)]), y, "brassy")
    flat(p, shape([(-.13, .0), (-.22, .035), (-.21, -.03)]), y, color)
    flat(p, shape([(.03, .02), (-.02, .17), (-.13, .22), (-.05, .02)]), y-.003, color)


def tree_at(p, x, z, s, y, sign=1):
    bar(p, (x, z), (x, z+sign*.22*s), .05*s, y, "timber")
    for dx, dz, r, c in [(0, .33, .17, "tree"), (-.10, .27, .11, "tree"), (.11, .28, .12, "tree"), (-.04, .38, .10, "tree-lit")]:
        disc(p, x+sign*dx*s, z+sign*dz*s, r*s, y-(.003 if c == "tree-lit" else .001), c, 14)


def house_at(p, x, z, s, y, sign=1):
    shape = lambda pts: [(x+sign*a*s, z+sign*b*s) for a, b in pts]
    flat(p, shape([(-.17, 0), (.17, 0), (.17, .22), (-.17, .22)]), y, "housewall")
    flat(p, shape([(-.22, .21), (.22, .21), (0, .40)]), y-.002, "roof-red")
    flat(p, shape([(-.045, 0), (.045, 0), (.045, .13), (-.045, .13)]), y-.002, "timber-deep")


def skyroom():
    """Cloud, bird and tree before a room whose roof and sides are away. Its board has the light of each on the other side."""
    start()
    p, seen = Part("room"), Part("board")
    ground(p)
    # The front with its hole, low enough to look over.
    box(p, (0, 0, .24), (3.0, .06, .42), "plaster")
    for sign in (-1, 1):
        box(p, (sign*.7725, 0, .50), (1.455, .06, .10), "plaster")
    box(p, (0, 0, .565), (3.0, .07, .03), "plaster-edge")
    p.add(*lathe([(.062, -.008), (.045, -.008), (.045, .008), (.062, .008), (.062, -.008)], 18, False, False), "brassy", move(0, -.036, .50) @ turned(90, "X"))
    # Three things on wires: what is up is far up.
    out = [Part("cloud"), Part("bird"), Part("tree")]
    for x, z, foot in [(-.72, .70, .03), (.72, .10, .03)]:
        rod(p, (x, -.985, foot), (x, -.985, z), .009, "inkline", 5)
    cloud_at(out[0], -.72, .76, .80, -1.0)
    bird_at(out[1], -.30, .60, .9, -1.03)
    rod(out[1], (-.30, -1.02, .03), (-.30, -1.02, .59), .007, "inkline", 4)
    tree_at(out[2], .72, .04, 1.05, -1.0)
    # The board, white, in the dark. Its places are those of the things, through the hole at (0, .5).
    box(p, (0, 1.045, .55), (2.7, .07, 1.04), "timber-deep")
    flat(seen, [(-1.30, .05), (1.30, .05), (1.30, 1.05), (-1.30, 1.05)], 1.004, "sky")
    flat(seen, [(-1.30, .86), (1.30, .86), (1.30, 1.05), (-1.30, 1.05)], 1.002, "meadow")
    cloud_at(seen, .72, .24, .80, 1.0, -1)
    tree_at(seen, -.72, .96, 1.05, 1.0, -1)
    flying = Part("image")
    bird_at(flying, .30, .40, .9, .985, -1)
    measuring.done("skyroom", [p], [*out, seen, flying])


def skyboard():
    """The board alone, in the dark: first a few lights, then more, then all of them."""
    start()
    room, scene, flying, drift = Part("dark"), Part("scene"), Part("bird"), Part("cloud")
    w, h = 1.42, .80
    mid = .90
    flat(room, [(-1.6, 0), (1.6, 0), (1.6, 1.8), (-1.6, 1.8)], .02, "dusk-low")
    flat(room, [(-w-.03, mid-h-.03), (w+.03, mid-h-.03), (w+.03, mid+h+.03), (-w-.03, mid+h+.03)], .014, "dusk-line")
    flat(room, [(-w, mid-h), (w, mid-h), (w, mid+h), (-w, mid+h)], .008, "dusk")
    # Upside down already.
    flat(scene, [(-w, mid-h), (w, mid-h), (w, mid+h), (-w, mid+h)], 0, "sky")
    flat(scene, [(-w, mid+.22), (w, mid+.22), (w, mid+h), (-w, mid+h)], -.002, "sky-low")
    hill = [(w-2*w*i/14, mid+h-.24-.05*sin(i*.62)) for i in range(15)]
    flat(scene, [(-w, mid+h), *reversed(hill), (w, mid+h)], -.004, "meadow")
    tree_at(scene, -.95, mid+h-.20, 1.25, -.006, -1)
    house_at(scene, .15, mid+h-.23, 1.0, -.006, -1)
    cloud_at(drift, .62, mid-.42, 1.35, -.008, -1)
    cloud_at(drift, -.55, mid-.55, .8, -.008, -1)
    bird_at(flying, .55, mid-.02, 1.15, -.014, -1)
    # What gives the most light, one after the other: at each place the colour that the picture has there.
    def colour(x, z):
        def near(cx, cz, r, tall=1.0):
            return hypot(x-cx, (z-cz)/tall) < r
        if near(.62, mid-.42, .36, .6) or near(-.55, mid-.55, .22, .6):
            return "cloud"
        if near(-.95, mid+h-.60, .30, .9):
            return "tree"
        if abs(x-.15) < .19 and mid+h-.46 < z < mid+h-.2:
            return "housewall"
        if abs(x-.15) < .19 and mid+h-.62 < z <= mid+h-.46:
            return "roof-red"
        if z > mid+h-.24:
            return "meadow"
        return "sky-low" if z > mid+.22 else "sky"

    few, some, many = Part("few"), Part("some"), Part("many")
    first = [(.62, mid-.42), (-.95, mid+h-.60), (.15, mid+h-.33)]
    for x, z in first:
        disc(few, x, z, .075, -.004, colour(x, z), 14)
    for x, z in [(.40, mid-.38), (.86, mid-.44), (-.55, mid-.55), (-.78, mid+h-.50), (-1.12, mid+h-.55), (.15, mid+h-.52), (-.30, mid+h-.12), (.9, mid+h-.12), (-.1, mid-.1)]:
        disc(some, x, z, .062, -.003, colour(x, z), 10)
    nx, nz = 15, 9
    for i in range(nx):
        for j in range(nz):
            x = -w+2*w*(i+.5+(.25 if j % 2 else -.25))/nx
            z = mid-h+2*h*(j+.5)/nz
            disc(many, x, z, .066, -.002, colour(x, z), 8)
    measuring.done("skyboard", [], [room, few, some, many, scene, drift, flying])


def eyehalf():
    """An eye cut in two, and a tree before it. Where its lines cross, and what then lies at the back."""
    start()
    p, tree = Part("eye"), Part("tree")
    box(p, (0, 0, .03), (3.4, .60, .06), "floor", .014)
    box(p, (0, -.302, .03), (3.3, .008, .012), "brassy")
    # The eye looks to the left here: what comes in goes on to the right, to the back of it.
    cx, cz, r = .95, .86, .56
    p.add(*lathe([(.24, .06), (.24, .09), (.05, .12), (.04, .32)], 14), "timber", move(cx, .1))
    # The half behind: a bowl that is open to those who watch.
    bowl = [[(cx+q*cos(2*pi*i/36), y, cz+q*sin(2*pi*i/36)) for i in range(36)] for q, y in
            [(r, 0), (r*.92, .20), (r*.70, .36), (r*.36, .46), (.01, .49)]]
    places, faces = rings(bowl, low=False)
    p.add(places, [tuple(reversed(f)) for f in faces], "eyered")
    p.add(*rings([[(cx+q*cos(2*pi*i/36), y, cz+q*sin(2*pi*i/36)) for i in range(36)] for q, y in
                  [(r+.03, 0), (r*.95+.03, .20), (r*.73+.03, .39), (r*.36+.03, .50), (.01, .53)]], low=False), "eyewhite")
    # Its cut edge: white, open before the lens.
    n = 40
    gap = .19
    ring = [pi+gap+(2*pi-2*gap)*i/n for i in range(n+1)]
    p.add([(cx+q*cos(a), -.004, cz+q*sin(a)) for q in (r*.955, r+.032) for a in ring],
          [(i, i+1, n+2+i, n+1+i) for i in range(n)], "eyewhite")
    bulge = arc(cx-r*.80, cz, .27, 121, 239, 10)
    stroke(p, bulge, .026, -.006, "lens")
    for sign in (1, -1):
        bar(p, (cx-r*.93, cz+sign*.21), (cx-r*.80, cz+sign*.115), .045, -.010, "iris")
    lens = [(cx-r*.70+.055*cos(2*pi*i/16), cz+.15*sin(2*pi*i/16)) for i in range(16)]
    flat(p, lens, -.006, "lens")
    # The back, where the light ends: a thin skin.
    skin = arc(cx, cz, r*.925, -52, 52, 14)
    stroke(p, skin, .022, -.008, "crimson")
    # A tree out of doors, on a foot of its own.
    tree.add(*lathe([(.30, .06), (.27, .20), (.18, .33), (.06, .38)], 14), "meadow", move(-1.35))
    rod(tree, (-1.35, 0, .36), (-1.35, 0, .84), .05, "timber", 8)
    for dx, dz, q, c in [(0, 1.08, .27, "tree"), (-.17, .92, .19, "tree"), (.17, .93, .20, "tree"), (-.05, 1.20, .17, "tree-lit")]:
        tree.add(*ball(q, (-1.35+dx, -.02 if c == "tree" else -.12, dz), (1, .6, 1), n=12, m=7), c)

    high, low = (-1.35, cz+.48), (-1.35, cz-.48)
    pupil = (cx-r*.80, cz)
    back = cx+r*.90

    def way(part, line, c, wide=.018):
        stroke(part, line, wide, -.16, c)

    def small(part, sign, y=-.17):
        """The tree at the back of the eye; `sign` -1: on its head."""
        x = back-.16
        bar(part, (x, cz-sign*.225), (x, cz+sign*.02), .04, y, "timber")
        for dx, dz, q, c in [(0, .115, .105, "tree"), (-.065, .06, .072, "tree"), (.055, .06, .072, "tree"), (-.012, .155, .068, "tree-lit")]:
            disc(part, x+sign*dx, cz+sign*dz, q, y-(.004 if c == "tree-lit" else .002), c, 12)

    def straight(it, by):
        """Where the line from `it` through `by` meets the back."""
        x = back-.06
        return (x, by[1]+(by[1]-it[1])*(x-by[0])/(by[0]-it[0]))

    # What he thought: straight on they would cross in the middle of the ball; so they bend before that.
    middle = (cx, cz)
    knee = [tuple(m+(q-m)*(.22/(cx+1.35)) for m, q in zip(middle, it)) for it in (high, low)]
    toward, kept = Part("toward"), Part("kept")
    for it, k, c, sign in [(high, knee[0], "beam", 1), (low, knee[1], "azure", -1)]:
        way(toward, [it, k], c)
        way(kept, [k, (back-.06, cz+sign*.231)], c)
    # Where he has them bend: the face of what the inside of the eye is filled with.
    stroke(kept, arc(knee[0][0]-.184, cz, .19, 70, -70, 8), .012, -.15, "lens")
    # What Kepler found: they cross where they come in.
    before, crossed = Part("before"), Part("crossed")
    for it, c, sign in [(high, "beam", 1), (low, "azure", -1)]:
        way(before, [it, pupil], c)
        way(crossed, [pupil, straight(it, pupil)], c)
    upright, fallen = Part("upright"), Part("fallen")
    small(upright, 1)
    small(fallen, -1)
    measuring.done("eyehalf", [p, tree], [toward, kept, before, crossed, upright, fallen])


def pinholebox():
    """A box with a hole in the side away from those who watch, and thin paper on this side. House and tree beyond.
    Its top and its left side come off together (`lid`): so one sees the rod go through the hole."""
    start()
    p, garden, far = Part("box"), Part("garden"), Part("house")
    w, h, d, z, y0 = .92, .66, .44, .12, -.30
    front, back, hole = y0-d/2, y0+d/2, z+h/2
    # Its four sides; what looks at us is paper in a frame.
    lid = Part("lid")
    box(lid, (0, y0, z+h+.012), (w+.02, d+.02, .024), "card")
    for at, size in [((0, y0, z+.012), (w, d, .024)), ((w/2-.012, y0, hole), (.024, d, h))]:
        box(p, at, size, "card")
    box(lid, (-w/2+.012, y0, hole), (.024, d, h), "card")
    # Right through the wall: seen from within, and from where the house is.
    facing(p, (0, back+.013, hole), .035, .026, "hole", 12)
    box(p, (0, back, hole), (w, .02, h), "card-deep")
    for at, size in [((0, front-.006, z+.03), (w+.02, .02, .06)), ((0, front-.006, z+h-.03), (w+.02, .02, .06)),
                     ((-w/2+.03, front-.006, hole), (.06, .02, h)), ((w/2-.03, front-.006, hole), (.06, .02, h))]:
        box(p, at, size, "card-deep", .004)
    box(p, (0, y0, .06), (w+.16, d+.1, .12), "timber", .012)
    there = 1.20
    box(garden, (0, there, .03), (2.4, .70, .06), "meadow", .012)
    box(far, (-.42, there, .37), (.62, .36, .62), "housewall")
    far.add([(-.80, there-.22, .67), (-.04, there-.22, .67), (-.04, there+.22, .67), (-.80, there+.22, .67), (-.80, there, 1.12), (-.04, there, 1.12)],
            [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4), (3, 2, 1, 0)], "roof-red")
    door, window = (-.42, .25, .15, .38), (-.21, .46, .13, .14)
    for (x, zz, ww, hh), c in [(door, "timber-deep"), (window, "tile")]:
        box(far, (x, there-.186, zz), (ww, .012, hh), c)
    rod(far, (.56, there, .05), (.56, there, .55), .05, "timber", 8)
    crowns = [(0, .78, .25, "tree"), (-.15, .64, .17, "tree"), (.16, .65, .18, "tree"), (-.04, .90, .16, "tree-lit")]
    for dx, dz, r, c in crowns:
        far.add(*ball(r, (.56+dx, there-(.06 if c == "tree-lit" else 0), dz), (1, .7, 1), n=11, m=7), c)
    k = (back-front)/(there-back)
    sheet, picture = Part("paper"), Part("picture")
    pw, ph = w/2-.06, h/2-.06
    flat(sheet, [(-pw, hole-ph), (pw, hole-ph), (pw, hole+ph), (-pw, hole+ph)], front-.002, "leaf-paper")

    def shown(places, y, c):
        flat(picture, [(-x*k, hole-(zz-hole)*k) for x, zz in places], front-y, c)

    def block_of(x, zz, ww, hh):
        return [(x-ww/2, zz-hh/2), (x+ww/2, zz-hh/2), (x+ww/2, zz+hh/2), (x-ww/2, zz+hh/2)]

    flat(picture, [(-pw, hole-ph), (pw, hole-ph), (pw, hole+ph), (-pw, hole+ph)], front-.005, "sky-low")
    shown([(-pw/k, hole-ph/k), (pw/k, hole-ph/k), (pw/k, .06), (-pw/k, .06)], .007, "meadow")
    shown(block_of(-.42, .37, .62, .62), .009, "housewall")
    shown([(-.80, .67), (-.04, .67), (-.23, 1.10), (-.61, 1.10)], .011, "roof-red")
    shown(block_of(*door), .011, "timber-deep")
    shown(block_of(*window), .011, "tile")
    shown(block_of(.56, .30, .10, .50), .009, "timber")
    for dx, dz, r, c in crowns:
        flat(picture, [(-(.56+dx+r*cos(2*pi*i/14))*k, hole-(dz+r*sin(2*pi*i/14)-hole)*k) for i in range(14)], front-(.013 if c == "tree-lit" else .011), c)
    # From the ridge of the roof, through the hole, to where that lies on the paper.
    stick = Part("stick")
    a = (-.42, there, 1.12)
    b = tuple(m+(m-q)*(k+.02) for m, q in zip((0, back, hole), a))
    rod(stick, a, b, .013, "leaf-edge", 8)
    for s in (.015, .97):
        lo, hi = [tuple(u+(v-u)*q for u, v in zip(a, b)) for q in (s-.014, s+.026)]
        rod(stick, lo, hi, .02, "crimson", 8)
    measuring.done("pinholebox", [p, lid, garden, far, stick], [sheet, picture])


def roomplan():
    """The room from above, drawn on a board: the wall is at the top, and whoever watches looks at it. The lamps are behind their back."""
    start()
    p = Part("plan")
    flat(p, [(-1.45, 0), (1.45, 0), (1.45, 1.9), (-1.45, 1.9)], .02, "dusk-low")
    # Dark within; outside, before the door, it is night as well.
    flat(p, [(-1.05, .80), (1.05, .80), (1.05, 1.72), (-1.05, 1.72)], .012, "within")

    for a, b in [((-1.10, .80), (-1.10, 1.77)), ((1.10, .80), (1.10, 1.77)), ((-1.135, 1.75), (1.135, 1.75)), ((-1.135, .80), (-.30, .80)), ((.30, .80), (1.135, .80))]:
        bar(p, a, b, .07, -.004, "plaster-edge")
    for sign in (-1, 1):
        bar(p, (sign*.30, .80), (sign*.012, .80), .06, -.006, "timber")
        disc(p, sign*.30, .80, .04, -.010, "brassy", 10)
    # The hole in the door.
    disc(p, 0, .80, .052, -.012, "brassy", 14)
    disc(p, 0, .80, .034, -.016, "hole", 12)
    soles = Part("soles")
    for sign in (-1, 1):
        # Heel, arch, ball and toes.
        side = [(-.030, .0), (-.036, .03), (-.030, .09), (-.044, .15), (-.036, .20), (-.008, .222), (.024, .20), (.040, .155), (.034, .09), (.030, .03), (.020, .0), (0, -.012)]
        flat(soles, [(sign*(.062+x), 1.02+z) for x, z in (side[::-1] if sign > 0 else side)], -.008, "core")
    flat(soles, [(-.05, 1.33), (.05, 1.33), (0, 1.42)], -.008, "core")
    lamps = []
    for i, x in enumerate(PLACES):
        disc(p, x, .32, .115, -.002, "timber", 16)
        disc(p, x, .32, .082, -.006, "clay", 14)
        lamp = Part(f"lamp-{i}")
        for r, y, c in [(.19, 0, "halo"), (.060, -.012, "ember"), (.034, -.016, "core")]:
            disc(lamp, x, .32, r, y, c, 18)
        lamps.append(lamp)
    measuring.done("roomplan", [], [p, soles, *lamps])


def skysection():
    """The same room from beside, cut through: the sky on the left, the wall with its hole, the white board on the right."""
    start()
    p, dark = Part("room"), Part("dark")
    z0, reach, to = .84, 1.32, 1.22
    box(p, (0, 0, .03), (3.4, .60, .06), "floor", .014)
    box(p, (0, -.302, .03), (3.3, .008, .012), "brassy")
    for lo, hi in [(.06, z0-.055), (z0+.055, 1.62)]:
        box(p, (0, 0, (lo+hi)/2), (.07, .50, hi-lo), "plaster")
    box(p, (.80, 0, 1.65), (1.67, .50, .06), "plaster")
    box(p, (1.60, 0, .84), (.06, .50, 1.56), "plaster")
    flat(dark, [(.035, .06), (1.57, .06), (1.57, 1.62), (.035, 1.62)], .20, "dusk-low")
    sky = Part("sky")
    cloud_at(sky, -reach, 1.42, 1.0, -.03)
    tree_at(sky, -reach, .06, 1.35, -.03)
    # The board looks to the hole, half turned to us, so that one sees what is on it.
    board, k = Part("board"), to/reach
    turning = move(to, -.04) @ turned(-58)
    box(board, (0, .012, .82), (.92, .02, 1.40), "timber-deep")
    flat(board, [(-.43, .16), (.43, .16), (.43, 1.48), (-.43, 1.48)], -.002, "sky")
    flat(board, [(-.43, z0+(z0-.06)*k*.86), (.43, z0+(z0-.06)*k*.86), (.43, 1.48), (-.43, 1.48)], -.004, "meadow")
    cloud_at(board, 0, z0-(1.42-z0)*k, 1.0, -.008, -1)
    tree_at(board, 0, z0+(z0-.10)*k, 1.25, -.008, -1)
    board.places = [turning @ place for place in board.places]
    stick, line = Part("stick"), Part("line")

    def through(part, z, r, c, y=-.09):
        a, b = (-reach, y, z), (to, y, z0-(z-z0)*k)
        rod(part, a, b, r, c, 7)
        return a, b

    a, b = through(stick, 1.44, .016, "leaf-edge")
    for t in (.015, .97):
        lo, hi = [tuple(u+(v-u)*q for u, v in zip(a, b)) for q in (t-.014, t+.026)]
        rod(stick, lo, hi, .024, "crimson", 7)
    through(line, .50, .013, "verdant-lit")
    measuring.done("skysection", [p, stick], [dark, sky, board, line])


def eyeback():
    """An eye that is set in a shutter and looks out. Its back is open, with thin paper over it: what is out there lies on that."""
    start()
    p, sheet, picture = Part("shutter"), Part("paper"), Part("picture")
    z0, r = .85, .50
    for x in (-.75, 0, .75):
        box(p, (x, .10, z0), (.735, .06, 1.70), "timber", .008)
    for z in (.18, 1.52):
        box(p, (0, .06, z), (2.2, .03, .12), "timber-deep")
    # The ball, from behind.
    rows = [(r*sin(t), r*cos(t)) for t in (pi/2, 1.25, 1.0, .80, .66)]
    p.add(*lathe([(a, b) for a, b in rows], 28, False, False), "eyewhite", move(0, .07, z0) @ turned(90, "X"))
    p.add(*lathe([(.585, 0), (.565, .05), (.495, .05), (.495, 0)], 28, False, False), "brassy", move(0, .07, z0) @ turned(90, "X"))
    # And from before, as it looks out: brown, with a pupil that is wider than high.
    p.add(*lathe([(r*sin(t), r*cos(t)) for t in (pi/2, 1.2, .9, .6)], 28, low=False), "eyewhite", move(0, .07, z0) @ turned(-90, "X"))
    p.add(*lathe([(r*1.02*sin(t), r*1.02*cos(t)) for t in (.74, .5, .25)], 24, low=False), "timber-deep", move(0, .07, z0) @ turned(-90, "X"))
    p.add([(.21*cos(2*pi*i/18), .07+r*1.035, z0+.115*sin(2*pi*i/18)) for i in range(18)], [tuple(reversed(range(18)))], "pupil")
    p.add(*lathe([(.585, 0), (.565, .05), (.495, .05), (.495, 0)], 28, False, False), "brassy", move(0, .13, z0) @ turned(-90, "X"))
    q = r*sin(.66)
    y = .07-r*cos(.66)
    p.add(*lathe([(q+.014, -.012), (q+.014, .012), (q-.008, .014), (q-.008, -.012)], 28, False, False), "lidskin", move(0, y, z0) @ turned(90, "X"))
    disc(sheet, 0, z0, q, y-.004, "leaf-paper", 28)
    disc(picture, 0, z0, q-.006, y-.006, "sky-low", 28)
    # The meadow is the upper piece of the round.
    a = .62
    flat(picture, [((q-.006)*sin(t), z0+(q-.006)*cos(t)) for t in [a-2*a*i/8 for i in range(9)]], y-.008, "meadow")
    tree_at(picture, 0, z0+.245, .88, y-.010, -1)
    measuring.done("eyeback", [p], [sheet, picture])
