"""What a collector of beetles met on his voyage, and what got away from him. Metres, Z up, audience at -Y.
How the parts go, and about what, is in src/props/modelled/darwin.ts."""
from math import cos, degrees, pi, radians, sin
from random import Random

from mathutils import Matrix, Vector

import fauna
import kit
import measuring
from karakuri import Part, both, scaled
from fauna import Tinted
from kit import ball, lathe, tube
from measuring import bar, disc, flat, move, stroke, turned
from whichlight import box, rod

OWN = {
    "bark": (0.47, 0.37, 0.30), "bark-deep": (0.31, 0.24, 0.20), "sapwood": (0.80, 0.68, 0.49), "sapwood-deep": (0.66, 0.53, 0.37),
    "moss": (0.45, 0.52, 0.34), "moss-deep": (0.34, 0.41, 0.28), "turf": (0.52, 0.56, 0.39), "turf-deep": (0.41, 0.45, 0.32),
    "soot": (0.17, 0.16, 0.18), "beetle-red": (0.70, 0.33, 0.25), "beetle-gold": (0.78, 0.58, 0.29), "beetle-teal": (0.27, 0.53, 0.54), "beetle-lit": (0.44, 0.70, 0.68),
    "feather": (0.58, 0.47, 0.37), "feather-deep": (0.42, 0.34, 0.28), "breast": (0.72, 0.60, 0.46), "rufous": (0.75, 0.48, 0.32), "throat": (0.92, 0.89, 0.82),
    "coral": (0.74, 0.35, 0.29), "shank": (0.62, 0.55, 0.44), "mock": (0.45, 0.43, 0.40), "mock-lit": (0.60, 0.58, 0.53), "mock-pale": (0.83, 0.80, 0.73), "mud": (0.36, 0.27, 0.21), "mud-lit": (0.47, 0.36, 0.28), "eyewhite": (0.94, 0.92, 0.86),
    "hull": (0.30, 0.27, 0.27), "hull-line": (0.86, 0.80, 0.66), "deck": (0.68, 0.54, 0.38), "spar": (0.52, 0.38, 0.27), "canvas": (0.92, 0.87, 0.75), "canvas-low": (0.78, 0.72, 0.60),
    "sea": (0.37, 0.56, 0.63), "sea-deep": (0.25, 0.42, 0.51), "sea-lit": (0.62, 0.77, 0.80), "foam": (0.90, 0.94, 0.93),
    "shell": (0.45, 0.42, 0.35), "shell-lit": (0.60, 0.56, 0.45), "shell-deep": (0.31, 0.29, 0.26), "hide": (0.52, 0.49, 0.42), "hide-deep": (0.40, 0.37, 0.33),
    "rim": (0.88, 0.58, 0.28), "lava": (0.29, 0.28, 0.30), "lava-lit": (0.41, 0.39, 0.40), "cactus": (0.43, 0.56, 0.41), "cactus-deep": (0.32, 0.44, 0.33),
    "dune": (0.80, 0.68, 0.50), "burrow": (0.17, 0.14, 0.13), 
    "drawer": (0.47, 0.32, 0.24), "drawer-lit": (0.62, 0.44, 0.31), "lining": (0.88, 0.85, 0.76), "finch": (0.25, 0.25, 0.28), "finch-lit": (0.36, 0.36, 0.39),
    "finch-brown": (0.55, 0.44, 0.34), "finch-pale": (0.80, 0.71, 0.56), "beak": (0.66, 0.55, 0.42), "beak-dark": (0.35, 0.31, 0.30), "blank": (0.95, 0.93, 0.86), 
    "gone": (0.71, 0.675, 0.585), "isle-red": (0.78, 0.41, 0.32), "isle-blue": (0.32, 0.51, 0.68), "isle-gold": (0.85, 0.66, 0.31),
    "soil": (0.68, 0.56, 0.41), "soil-dry": (0.79, 0.68, 0.51), "seed-soft": (0.72, 0.76, 0.40), "seed-hard": (0.50, 0.33, 0.24), "seed-lit": (0.68, 0.48, 0.34),
    "notepage": (0.83, 0.79, 0.70), "leafpage": (0.90, 0.86, 0.76), "page-edge": (0.76, 0.68, 0.53), "ruled": (0.76, 0.75, 0.72), "cover": (0.33, 0.29, 0.34),
    "fits": (0.47, 0.62, 0.46), "fits-deep": (0.33, 0.46, 0.34), "misfit": (0.82, 0.53, 0.31), "misfit-deep": (0.62, 0.36, 0.22), "inkline": (0.24, 0.21, 0.24),
    "quill": (0.47, 0.57, 0.62), "quill-low": (0.30, 0.38, 0.43), "sprout": (0.52, 0.68, 0.36), "sprout-lit": (0.66, 0.79, 0.45), "stem": (0.73, 0.79, 0.55),
}


def start():
    measuring.fresh()
    kit.STUFFS.update({key: (rgb, 0.0) for key, rgb in OWN.items()})


def skin(p, rows, of, a0=0, a1=360, n=10, to=None):
    """Drawn over rings along x: rows of (x, z of its middle, half as deep, half as high), those of `a0` to `a1` degrees of
    each; 90 is up and 180 is away from those who watch."""
    whole = a1 - a0 >= 360
    m = n if whole else n + 1
    turns = [(a0 + (a1 - a0) * i / n) * pi / 180 for i in range(m)]
    places = [(x, -ry * cos(a), z + rz * sin(a)) for x, z, ry, rz in rows for a in turns]
    faces = [(k * m + i, (k + 1) * m + i, (k + 1) * m + (i + 1) % m, k * m + (i + 1) % m) for k in range(len(rows) - 1) for i in range(n)]
    p.add(places, faces, of, to)


# --- 1 ---
LOG, TILT = .36, 46


def on_log(x, s):
    """Lying on the log, where those who watch see it from above."""
    a = TILT*pi/180
    return move(x, -LOG*1.02*sin(a), .44+LOG*1.02*cos(a)) @ turned(TILT, "X") @ Matrix.Scale(s, 4)


def round_log(x, a, r):
    """On the log, so far round from its top towards those who watch, in degrees."""
    return (x, -LOG*r*sin(radians(a)), .44+LOG*r*cos(radians(a)))


def rough_bark(p, xs, turns, rng, inside=None, hole=None):
    """Bark in long plates with clefts between them. `inside`: the colour of its other side. `hole`: from which column to
    which and from which row to which there is none; its broken edge is seen there."""
    deep, mid, high = (.20, .15, .13), (.40, .31, .25), (.60, .50, .41)
    m, places, tints, seats = len(xs), [], [], []
    for j, a in enumerate(turns):
        for i, x in enumerate(xs):
            rim = i in (0, m-1)
            up = (.15 if j % 2 else .80)+rng.uniform(-.15, .20)
            if (i+3*j) % 7 == 0:
                up = .10
            seat = (x if rim and not inside else x+rng.uniform(-.045, .045), a+rng.uniform(-3, 3), 1.052+.055*up)
            seats.append(seat)
            places.append(round_log(*seat))
            tints.append(fauna.mixed(deep, mid, up*2) if up < .5 else fauna.mixed(mid, high, up*2-1))
    out = lambda i, j: hole and hole[0] <= i < hole[1] and hole[2] <= j < hole[3]
    faces = [(j*m+i, (j+1)*m+i, (j+1)*m+i+1, j*m+i+1) for j in range(len(turns)-1) for i in range(m-1) if not out(i, j)]
    p.add(places, faces, tints)
    if inside:
        back = [round_log(x, a, 1.035) for x, a, _ in seats]
        p.add(back, [f[::-1] for f in faces], [fauna.lit(inside, rng.uniform(.82, 1.1)) for _ in back])
    round_ = [(0, m-1, 0, len(turns)-1)] if inside else [hole] if hole else []
    for i0, i1, j0, j1 in round_:
        way = [(i, j0) for i in range(i0, i1)]+[(i1, j) for j in range(j0, j1)]+[(i, j1) for i in range(i1, i0, -1)]+[(i0, j) for j in range(j1, j0, -1)]
        n = len(way)
        edge = [places[j*m+i] for i, j in way]+[round_log(*seats[j*m+i][:2], 1.035 if inside else 1.0) for i, j in way]
        wall = [(k, (k+1) % n, n+(k+1) % n, n+k) for k in range(n)]
        p.add(edge, wall if inside else [f[::-1] for f in wall], [(.52, .37, .26)]*n+[(.70, .54, .37)]*n)


def barkbeetles():
    """A log whose bark comes off, two beetles under it, and a third."""
    start()
    rng = Random(11)
    p = Tinted("log", 50)
    patch(p, 0, -.02, 1.62, .47, .05, (.40, .43, .28), (.45, .52, .33), .12, 20, 4)
    xs = [-1.35, -1.14, -.93, -.5, 0, .5, .93, 1.14, 1.35]
    turns = [-60, -38, -18, 0, 8, 30, 52, 74, 96, 108, 124, 142]
    rough_bark(p, xs, turns, rng, hole=(2, 6, 4, 8))
    # The wood under it, with its grain and the ways that small ones ate in it.
    grain = [(x, a) for a in range(3, 104, 16) for x in (-1.0, -.4, .4, 1.0)]
    p.add([round_log(x, a, 1.018) for x, a in grain], [(k*4+i, (k+1)*4+i, (k+1)*4+i+1, k*4+i+1) for k in range(6) for i in range(3)],
          [fauna.mixed((.62, .47, .31), (.82, .69, .49), .25+.5*(k // 4 % 2)+rng.uniform(-.2, .25)) for k in range(len(grain))])
    def eaten(line, r):
        """A dark line on the wood: where it goes, and half as wide as it is at each of its places."""
        x0, a0, x1, a1 = *line[0], *line[-1]
        long = max(1e-6, ((x1-x0)**2+(radians(a1-a0)*LOG)**2)**.5)
        nx, na = -radians(a1-a0)*LOG/long, degrees((x1-x0)/long/LOG)
        places = [round_log(x+s*w*nx, a+s*w*na, 1.026) for (x, a), w in zip(line, r) for s in (1, -1)]
        p.add(places, [(2*i, 2*i+2, 2*i+3, 2*i+1) for i in range(len(line)-1)], (.42, .28, .18))
    for x, a, way in [(-.74, 72, 1), (.66, 26, -1)]:
        eaten([(x-.16, a+2), (x, a), (x+.16, a+1)], [.008, .013, .008])
        for k in range(5):
            at = x-.13+.065*k
            for s in (1, -1):
                eaten([(at, a+s*2), (at+.02*way*(k-2), a+s*(13+3*(k % 2)))], [.008, .003])
    for x0, x1, a in [(-.70, -.15, 22), (-.20, .55, 86), (.10, .75, 64), (-.80, -.35, 44)]:
        eaten([(x0, a), ((x0+x1)/2, a+2.5), (x1, a-1)], [.002, .008, .002])
    for side in (-1, 1):
        rings = [(1.06, (.26, .20, .17)), (.96, (.56, .42, .28)), (.74, (.79, .65, .46)), (.50, (.60, .45, .30)), (.22, (.76, .62, .44))]
        places = [(side*(1.352+.004*k), LOG*r*sin(2*pi*i/12), .44+LOG*r*cos(2*pi*i/12)) for k, (r, _) in enumerate(rings) for i in range(12)]
        faces = [(k*12+i, k*12+(i+1) % 12, (k+1)*12+(i+1) % 12, (k+1)*12+i) for k in range(4) for i in range(12)]+[tuple(range(48, 60))]
        p.add(places, [f if side < 0 else f[::-1] for f in faces], [c for _, c in rings for _ in range(12)])
    # Moss that hangs over it, and what grows at its foot.
    for x, a, long, wide in [(-1.12, -4, .20, 24), (1.14, 6, .17, 20), (.25, -18, .30, 14)]:
        n = 9
        rim = [round_log(x+long*(1+.18*sin(5*k))*cos(2*pi*k/n), a+wide*(1+.2*sin(3*k+1))*sin(2*pi*k/n), 1.075) for k in range(n)]
        high = [round_log(x+.6*long*cos(2*pi*k/n), a+.6*wide*sin(2*pi*k/n), 1.19) for k in range(n)]
        p.add(rim+high+[round_log(x, a, 1.22)], [(k, n+k, n+(k+1) % n, (k+1) % n) for k in range(n)]+[(n+k, 2*n, n+(k+1) % n) for k in range(n)],
              [(.29, .36, .22)]*n+[(.42, .50, .30)]*n+[(.52, .59, .36)])
    for x, y, r in [(-1.19, -.36, .085), (-1.06, -.40, .055), (1.17, -.38, .10)]:
        p.add(*lathe([(r*.24, .02), (r*.20, r*1.1)], 4, False, False), (.86, .81, .70), move(x, y, .03))
        shape = lathe([(r*.25, r*1.02), (r*1.0, r*.98), (r*.78, r*1.42), (r*.05, r*1.62)], 7, False, False)
        p.add(*shape, [(.80, .70, .56)]*7+[(.50, .32, .25)]*7+[(.64, .43, .33)]*7+[(.72, .52, .40)]*(len(shape[0])-21), move(x, y, .03))
    for k in range(7):
        x = -1.45+.48*k+rng.uniform(-.1, .1)
        tuft(p, x, .36 if k % 2 else -.44, .02, rng.uniform(.14, .24), (.42, .51, .30), k, 3)
    loose = Tinted("bark", 50)
    rough_bark(loose, [-.95, -.48, 0, .48, .95], [4, 23, 42, 61, 80, 99], rng, inside=(.70, .55, .38))
    beetles = []
    for i, x in enumerate((-.42, .40, 0)):
        one = Tinted(f"beetle-{i}", 60)
        fauna.beetle(one, on_log(x, .36), fauna.BEETLES[i])
        beetles.append(one)
    fauna.done("barkbeetles", [p, loose, *beetles])


def mudbird():
    """A woodcock that walks. On one of its shanks is a crumb of dry earth."""
    start()
    p = Tinted("bird", 60)
    fauna.snipe(p, move(0, 0, -.02) @ Matrix.Scale(1.12, 4))
    legs = []
    for name, side in (("leg-near", 1), ("leg-far", -1)):
        q = Tinted(name)
        fauna.shanks(q, Matrix(), fauna.SNIPES["shank"], (-.02, .27), (-.004, .155), .02, .0125, .1055, up=0, sides=(side,), y=.076, thigh=(.052, fauna.SNIPES["bar"]), heel=.38)
        legs.append(q)
    lump = Tinted("lump")
    # (On its shank, above its toes.)
    shape, faces = ball(.026, (.012, -.086, .090), (.95, .9, 1.2), 10, 7)
    rng = Random(3)
    lump.add([(x*(1+rng.uniform(-.06, .06)), y+rng.uniform(-.002, .002), max(0, z*(1+rng.uniform(-.06, .05)))) for x, y, z in shape], faces, [fauna.lit(OWN["mud"], rng.uniform(.85, 1.25)) for _ in shape])
    for x, y, z, r in [(.026, -.102, .073, .012), (-.001, -.100, .113, .011), (.018, -.106, .100, .007)]:
        shape, faces = ball(r, (x, y, z), (1.3, .9, .9), 6, 4)
        lump.add([(a+rng.uniform(-.003, .003), b, max(0, c+rng.uniform(-.003, .003))) for a, b, c in shape], faces, "mud-lit")
    fauna.done("mudbird", [p, *legs, lump])


# --- 2 ---
def sail(p, x, z, wide, high, to, belly=.12):
    """A square sail filled from behind: it bends to +x."""
    n = 4
    rows = [(1, 0, .86), (.5, 1, .96), (0, .35, 1.04)]
    places = [(x+belly*b*cos((i/n-.5)*pi*.9), (i/n-.5)*wide*w, z+high*t) for t, b, w in rows for i in range(n+1)]
    # (In triangles, so that its back is bent in the same places as its front.)
    faces = [f for k in range(2) for i in range(n) for a in [k*(n+1)+i] for f in ((a, a+1, a+n+2), (a, a+n+2, a+n+1))]
    p.add(places, [f[::-1] for f in faces], "canvas", to)
    p.add([(x-.014, y, z) for x, y, z in places], faces, "canvas-low", to)


def rollingship():
    """A small ship of three masts on a rough sea."""
    start()
    p = Part("ship")
    rows = [(-1.16, .60, .16, .16), (-1.0, .56, .23, .24), (-.4, .52, .28, .28), (.3, .52, .28, .28), (.8, .56, .20, .26), (1.10, .64, .05, .16)]
    skin(p, rows, "hull", 180, 360, 8)

    for k in (0, 1):
        # Its side goes up from there, with a pale line along it.
        for side in (1, -1):
            low = [(x, -side*ry, z) for x, z, ry, _ in rows]
            high = [(x, -side*ry*1.02, z+.15) for x, z, ry, _ in rows]
            m = len(rows)
            faces = [(i, i+1, m+i+1, m+i) for i in range(m-1)]
            if k == 0:
                p.add(low+high, faces if side > 0 else [f[::-1] for f in faces], "hull")
            else:
                p.add(*tube([(x, y*1.03, z+.07) for x, y, z in low], .016, 4), "hull-line")
    p.add([(x, -ry, z+.12) for x, z, ry, _ in rows]+[(x, ry, z+.12) for x, z, ry, _ in rows], [(i, i+1, len(rows)+i+1, len(rows)+i) for i in range(len(rows)-1)], "deck")
    p.add([(-1.165, -.165, .75), (-1.165, .165, .75), (-1.165, .13, .50), (-1.165, -.13, .50)], [(0, 1, 2, 3)], "hull")
    box(p, (-.86, 0, .74), (.34, .26, .10), "spar")
    rod(p, (1.02, 0, .76), (1.62, 0, .98), .022, "spar", 5)
    for x, top, sails in [(.62, 2.02, 3), (-.12, 2.18, 3), (-.80, 1.72, 0)]:
        p.add(*tube([(x, 0, .60), (x-.02, 0, top)], [.034, .014], 6), "spar")
        z = .92
        for k in range(sails):
            high, wide = [.40, .36, .26][k], [.94, .78, .56][k]
            # Its yards are braced round, so that one sees the sails.
            to = move(x) @ turned(-58)
            sail(p, .05, z, wide, high, to)
            p.add(*tube([(.045, -wide*.46, z+high+.01), (.045, wide*.46, z+high+.01)], .012, 4), "spar", to)
            z += high+.045
    # Those that stand along it.
    both(p, [(-.80, .01, 1.52), (-1.32, .01, 1.36), (-1.30, .01, .88), (-.80, .01, .84)], [(0, 1, 2, 3)], "canvas")
    for a, b, c in [((1.58, .0, .98), (.66, 0, 1.70), (.80, 0, .94)), ((1.30, .02, .88), (.64, .02, 1.36), (.74, .02, .86))]:
        both(p, [a, b, c], [(0, 1, 2)], "canvas")
    for a, b in [((1.60, 0, .97), (.62, 0, 1.98)), ((.62, 0, 1.98), (-.12, 0, 2.14)), ((-.12, 0, 2.14), (-.80, 0, 1.70)), ((-.80, 0, 1.70), (-1.14, 0, .76))]:
        rod(p, a, b, .006, "hull", 3)
    waves = []
    for j, (y, top, c, lit) in enumerate([(.34, .40, "sea-deep", "sea"), (-.36, .34, "sea", "sea-lit")]):
        q = Part(f"wave-{j}")
        n = 27
        line = [(-1.95+3.9*i/n, top+.075*sin(2*pi*(3.9*i/n)/1.3+j*2)+.02*sin(i*2.1)) for i in range(n+1)]
        q.add([(x, y, z) for x, z in line]+[(x, y-.10, 0) for x, _ in line], [(i, n+1+i, n+2+i, i+1) for i in range(n)], c)
        q.add([(x, y, z) for x, z in line]+[(x, y+.40, z-.10) for x, z in line], [(i, i+1, n+2+i, n+1+i) for i in range(n)], lit)
        for k in range(3):
            i = 3+k*9-(j*4)
            if 0 <= i < n-2:
                q.add(*tube([(line[i+d][0], y-.006, line[i+d][1]+.004) for d in range(3)], [.008, .016, .006], 4), "foam")
        waves.append(q)
    measuring.done("rollingship", [p, *waves], [])


# --- 3 ---
def bigtortoise():
    """A tortoise that a man can sit on."""
    start()
    to = move(0, 0, .30) @ Matrix.Scale(.66, 4)
    p, neck, tail = Tinted("shell", 180), Tinted("neck", 120), Tinted("tail")
    fauna.shell(p, to, fauna.Shell())
    fauna.neck(neck, to, [(.50, 0, .10), (.84, 0, .11), (1.05, 0, .25), (1.17, 0, .46)], [.20, .150, .125, .108], tilt=-4)
    tail.add(*tube([(-.58, 0, .36), (-.70, 0, .335), (-.765, 0, .28), (-.775, 0, .225)], [.055, .042, .026, .006], 7), fauna.HIDE["skin"])
    front, back = Tinted("leg-0", 100), Tinted("leg-1", 100)
    fauna.limb(front, Matrix(), [(.045, 0, 0), (.020, 0, .10), (0, 0, .22), (-.05, 0, .37)], [.120, .100, .112, .120], claws=5)
    fauna.limb(back, Matrix(), [(-.02, 0, 0), (-.03, 0, .09), (-.01, 0, .20), (.04, 0, .37)], [.114, .098, .112, .120], claws=4)
    fauna.done("bigtortoise", [p, neck, tail, front, back], [("leg-0", {"leg-0": move(.42, -.265), "leg-2": move(.42, .265)}), ("leg-1", {"leg-1": move(-.38, -.27), "leg-3": move(-.38, .27)})])


# --- 4 ---
def pad(p, at, r, lean, turn, c, spines=True):
    """One flat joint of a cactus: it stands on `at`, leans so far to +x and is turned about itself."""
    to = move(*at) @ turned(lean, "Y") @ turned(turn, "Z")
    n = 9
    rows = [(0, .24, .10), (.22, .66, .15), (.72, .98, .18), (1.30, .96, .17), (1.72, .60, .12), (1.88, .16, .05)]
    places = [(r*w*cos(2*pi*i/n), r*d*sin(2*pi*i/n), r*z) for z, w, d in rows for i in range(n)]
    tints = [fauna.mixed(fauna.mixed(c, OWN["cactus-deep"], .7*(k == 0)+.2*(k == 1)), (.66, .72, .50), .55*(i in (0, 4, 5) and k > 0)+.35*(k > 3)) for k in range(len(rows)) for i in range(n)]
    faces = [(k*n+i, k*n+(i+1) % n, (k+1)*n+(i+1) % n, (k+1)*n+i) for k in range(len(rows)-1) for i in range(n)]+[tuple(range((len(rows)-1)*n, len(rows)*n))]
    p.add(places, faces, tints, to)
    if spines:
        for x, z in [(-.30, .80), (.32, 1.15)]:
            p.add([(r*(x-.05), -r*.19, r*z), (r*(x+.05), -r*.19, r*z), (r*(x+.03), -r*.34, r*(z+.16))], [(0, 1, 2)], fauna.LIGHT, to)
    return to @ Vector((0, 0, r*1.8))


def opuntia(p, x, y, foot, s=1.0, trunk=.62, spines=True):
    """The cactus of those islands: a tree with red bark, and joints one upon the other."""
    line = [(x, y, foot), (x+.015*s, y, foot+trunk*.5*s), (x-.005*s, y, foot+trunk*s)]
    p.add(*tube(line, [.085*s, .062*s, .058*s], 6), [fauna.mixed((.50, .31, .23), (.36, .22, .17), (k % 2)*.7) for i in range(3) for k in range(6)])
    top = foot+(trunk-.03)*s
    green, pale = OWN["cactus"], (.52, .62, .42)
    ends = []
    for dx, r, lean, turn, c in [(-.03, .125, -38, 20, green), (.03, .130, 36, -25, pale), (0, .130, -4, 8, pale)][:3 if spines else 2]:
        q = pad(p, (x+dx*s, y, top), r*s, lean, turn, c, spines)
        ends.append(q)
        q = pad(p, q, r*.88*s, lean*.55+(9 if lean > 0 else -14), turn*-1.4, green if c == pale else pale, spines)
        ends.append(q)
    for q in ends[1::2]:
        p.add(*ball(.034*s, (q.x, q.y-.01, q.z+.01), (1, 1, 1.1), 5, 2), OWN["isle-gold"])


def patch(p, x, y, rx, ry, high, c, edge, rough=.10, n=22, seed=2, full=1.0):
    """A flat heap of ground whose edge runs out into what it lies on. `full`: under 1 it has corners, round ones."""
    square = lambda v: (1 if v >= 0 else -1)*abs(v)**full
    rng = Random(seed)
    out = [1+rough*(rng.random()-.5)*2 for _ in range(n)]
    rows = [(1, 0, 0), (.93, .55, .6), (.80, 1, 1)]
    places, tints = [], []
    for f, up, much in rows:
        for i in range(n):
            a = 2*pi*i/n
            places.append((x+rx*f*out[i]*square(cos(a)), y+ry*f*out[i]*square(sin(a)), high*up))
            tints.append(fauna.mixed(edge, c, much*(.85+.15*rng.random())))
    places.append((x, y, high))
    tints.append(c)
    m = len(rows)*n
    faces = [(k*n+i, k*n+(i+1) % n, (k+1)*n+(i+1) % n, (k+1)*n+i) for k in range(len(rows)-1) for i in range(n)]+[(m-n+i, m-n+(i+1) % n, m) for i in range(n)]
    p.add(places, faces, tints)


def tuft(p, x, y, z, high, c, seed=1, many=7):
    """Blades of grass that bend outward."""
    rng = Random(seed)
    for k in range(many):
        a, h = rng.uniform(0, 2*pi), high*rng.uniform(.6, 1)
        out = h*rng.uniform(.25, .6)
        w = .05*high+.004
        dx, dy = cos(a), .6*sin(a)
        p.add([(x-w, y, z), (x+w, y, z), (x+out*.45*dx+w*.7, y+out*.45*dy, z+h*.68), (x+out*dx, y+out*dy, z+h)], [(0, 1, 2), (0, 2, 3)], [fauna.lit(c, .7)]*2+[c, fauna.lit(c, 1.15)])


def twoshells():
    """Two tortoises of two islands. One has a round shell; that of the other is turned up in front. (The cactus that this one eats is put there with it: works/darwin/plants.json.)"""
    start()
    p = Tinted("both", 180)
    sand = OWN["dune"]
    patch(p, -.95, 0, .87, .48, .045, OWN["turf"], sand, seed=3, n=16)
    patch(p, .87, 0, .93, .48, .045, (.70, .58, .44), sand, seed=5, n=16)
    necks, rims, legs = [], [], []
    for i, (x, saddle, s) in enumerate([(-1.05, 0.0, .56), (.56, 1.0, .52)]):
        high = .27 if i == 0 else .35
        to = move(x, 0, high) @ Matrix.Scale(s, 4)
        form = fauna.Shell(saddle)
        fauna.shell(p, to, form, many=6, steps=((1, 0, 0), (.86, .026, .75)), edges=14)
        for a, b in [(.33, -.20), (.33, .20), (-.31, -.20), (-.31, .20)]:
            legs.append(move(x+a*(.94 if i else 1), b*(.88 if i else 1), .035) @ Matrix.Diagonal((1, 1, 1 if i == 0 else 1.28, 1)))
        neck, rim = Tinted(f"neck-{i}", 120), Tinted(f"rim-{i}", 180)
        if i == 0:
            fauna.neck(neck, to, [(.50, 0, .06), (.86, 0, .06), (1.08, 0, -.06), (1.20, 0, -.22)], [.19, .145, .12, .105], tilt=-38, steps=2, n=8, plain=True)
        else:
            fauna.neck(neck, to, [(.40, 0, .12), (.80, 0, .30), (1.00, 0, .78), (1.09, 0, 1.08)], [.17, .125, .105, .095], tilt=12, steps=2, n=8, plain=True)
        # The edge over its neck.
        line = [form.at(cos(a)*.985, sin(a)*.985, .035) for a in [(-58+116*k/10)*pi/180 for k in range(11)]]
        rim.add(*tube(line[::2], [.010]+[.026]*4+[.010], 5), "rim", to)
        necks.append(neck)
        rims.append(rim)
    limb = Tinted("leg-0", 100)
    fauna.limb(limb, Matrix(), [(.03, 0, 0), (.01, 0, .08), (0, 0, .18), (-.02, 0, .30)], [.095, .078, .088, .095], claws=4, n=7)
    for k, (x, y) in enumerate([(-.33, -.16), (-.42, .10), (-.24, .02)]):
        tuft(p, x, y, .04, .17, OWN["moss"] if k % 2 else OWN["sprout"], k, 5)
    fauna.done("twoshells", [p, *necks, *rims, limb], [("leg", legs)])


# --- 4, 5 ---
# How long, how deep and how wide the beaks of four kinds are, for a bird that is one long: one for hard seeds, one as
# the first ones had it, one for cactus flowers, one for insects.
BEAKS = [(.215, .230, .200), (.160, .135, .125), (.265, .125, .105), (.140, .068, .062)]


def drawer_place(i):
    """Four across and three rows, as they lie in the drawer."""
    return (-1.08+.72*(i % 4), .50-.50*(i//4))


def birddrawer():
    """A drawer of small birds, each with its label; the drawer is held up a little for those who watch."""
    start()
    lean = move(0, 0, 0) @ turned(38, "X")
    p = Part("drawer")
    lift = move(0, .20, .5655)
    to = lift @ lean
    box(p, (0, 0, .02), (3.10, 1.66, .04), "lining", 0, to)
    for x in (-1.58, 1.58):
        box(p, (x, 0, .09), (.07, 1.80, .20), "drawer", 0, to)
    for y in (-.87, .87):
        box(p, (0, y, .09), (3.23, .07, .20), "drawer-lit", 0, to)
    for y in (-.262, .238):
        box(p, (0, y-.0, .05), (3.08, .018, .05), "drawer-lit", 0, to)
    # Four kinds, as they are told apart by their beaks: how long, how deep; two of them are black.
    coats = {"black": Tinted("kind0-0"), "brown": Tinted("kind1-0"), "pale": Tinted("kind3-0")}
    # On its side, its belly to those who watch.
    lying = to @ move(0, .055, .085) @ turned(-78, "X") @ Matrix.Scale(.50, 4)
    for one, coat in zip(coats.values(), (fauna.BLACK, fauna.BROWN, fauna.PALE)):
        fauna.finch(one, Matrix(), coat, True, False, seen=(1,), many=13, n=10)
    bill = Tinted("bill0-0")
    fauna.beak(bill, Matrix(), many=6, n=6, nose=False)
    order = [0, 2, 3, 1, 1, 3, 0, 2, 2, 1, 3, 0]
    where = [[move(*to.to_3x3() @ Vector((*drawer_place(i), 0))) @ lying for i, it in enumerate(order) if it == k] for k in range(4)]
    more = [("kind0-0", {f"kind{k}-{n}": at for k in (0, 2) for n, at in enumerate(where[k])}), ("kind1", where[1]), ("kind3", where[3])]
    bills = {f"bill{k}-{n}": at @ move(*fauna.ROOT[True]) @ fauna.billed(*BEAKS[k]) for k in range(4) for n, at in enumerate(where[k])}
    parts = [*coats.values(), bill]
    more.append(("bill0-0", bills))
    tags = {name: Part(name) for name in ("tag-blank", "tag-red", "tag-blue", "tag-gold")}
    # (On each island more than one kind, and not the same ones as on the next. Two stay without.)
    said = {0: "red", 5: "red", 6: "red", 1: "blue", 8: "blue", 11: "blue", 2: "gold", 4: "gold", 7: "gold", 9: "gold"}
    for i in range(12):
        x, y = drawer_place(i)
        for name, high in [("blank", .052)]+([(said[i], .058)] if i in said else []):
            q = tags[f"tag-{name}"]
            c = "blank" if name == "blank" else f"isle-{name}"
            q.add([(x-.10, y-.215, high), (x+.15, y-.215, high), (x+.15, y-.115, high), (x-.10, y-.115, high), (x-.14, y-.140, high), (x-.14, y-.190, high)], [tuple(range(6))], c, to)
        # The hole for its thread.
        tags["tag-blank"].add([(x-.110+.013*a, y-.165+.013*b, .062) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 1, 2, 3)], "beak-dark", to)
    fauna.done("birddrawer", [p, *parts, *tags.values()], more)


def mocktrio():
    """Three mocking birds, alike but not the same, each with the label of its island."""
    start()
    p = Part("board")
    box(p, (0, 0, .03), (3.3, .80, .06), "drawer", .010)
    box(p, (0, .01, .125), (3.22, .72, .15), "drawer-lit", .012)
    box(p, (0, 0, .22), (3.3, .80, .04), "drawer", .010)
    body, bill = Tinted("bird-0"), Tinted("bill-0")
    fauna.mocker(body, Matrix())
    fauna.beak(bill, Matrix(), arch=.16, hook=.16, slim=1.5)
    # On the breast of each other marks: a dark patch, none, or many spots.
    marks = Tinted("marks")
    skin = fauna.Skin(fauna.MOCKING, 15, 12)
    tags, stands, bills = [], [], []
    for i, (long, deep) in enumerate([(.200, .060), (.170, .062), (.235, .056)]):
        x = -1.12+1.06*i
        to = move(x-.02, .06, .24) @ Matrix.Scale(.90, 4)
        stands.append(to)
        bills.append(to @ move(*fauna.MOCK_ROOT) @ fauna.billed(long, deep))
        spots = [[(.205, .560, .034), (.185, .520, .036), (.165, .475, .034), (.215, .600, .024)], [], [(.225-.028*(k % 3)-.012*(k//3), .575-.034*(k//3)-.012*(k % 3), .013) for k in range(9)]][i]
        for a, b, r in spots:
            for side in (1, -1):
                fauna.feather(marks, skin, [(a+.2*r, b+1.5*r), (a, b), (a-.5*r, b-1.5*r)], r, fauna.MOCK["streak"], fauna.mixed(fauna.MOCK["streak"], fauna.MOCK["cheek"], .5), to, .004, side, least=0)
        q = Part(f"tag-{i}")
        name = ("red", "blue", "gold")[i]
        flat(q, [(x-.18, .055), (x+.27, .055), (x+.27, .185), (x-.18, .185), (x-.24, .150), (x-.24, .090)], -.404, "blank")
        flat(q, [(x+.12, .055), (x+.27, .055), (x+.27, .185), (x+.12, .185)], -.408, f"isle-{name}")
        for k in range(2):
            bar(q, (x-.13, .140-.040*k), (x+.08-.05*k, .140-.040*k), .008, -.408, "inkline")
        disc(q, x-.200, .12, .012, -.408, "beak-dark", 8)
        tags.append(q)
    fauna.done("mocktrio", [p, body, bill, marks, *tags], [("bird", stands), ("bill", bills)])


# --- 6 ---
ISLES = [(-1.36, -.10, .40), (-.45, .12, .40), (.46, -.10, .40)]
# How long, how deep and how wide a beak is, for a bird that is one long: the first ones had this one.
FIRST = BEAKS[1]


def between(a, b, t):
    return tuple(p+(q-p)*t for p, q in zip(a, b))


def island(p, x, y, r, foot, high, seed):
    """Dark rock that came up out of the sea, with a little earth on it."""
    rng = Random(seed)
    n = 10
    rows = [(1.16, .08, OWN["foam"]), (1.02, .10, OWN["lava"]), (.97, .60, OWN["lava-lit"]), (.86, 1, (.55, .53, .37))]
    out = [1+rng.uniform(-.07, .07) for _ in range(n)]
    places, tints = [], []
    for k, (f, up, c) in enumerate(rows):
        for i in range(n):
            a = 2*pi*i/n
            w = f*out[i]
            places.append((x+r*w*cos(a), y+.72*r*w*sin(a), foot+high*up*(1+(rng.uniform(-.14, .14) if k == 2 else 0))))
            tints.append(fauna.lit(c, rng.uniform(.86, 1.14) if k else 1))
    places.append((x, y, foot+high*1.06))
    tints.append(rows[-1][2])
    m = len(rows)*n
    p.add(places, [(k*n+i, k*n+(i+1) % n, (k+1)*n+(i+1) % n, (k+1)*n+i) for k in range(len(rows)-1) for i in range(n)]+[(m-n+i, m-n+(i+1) % n, m) for i in range(n)], tints)


def water(p, wide, deep, high):
    """A slab of sea without what is under it."""
    top = [(-wide, -deep, high), (wide, -deep, high), (wide, deep, high), (-wide, deep, high)]
    p.add(top, [(0, 1, 2, 3)], "sea")
    p.add(top+[(x, y, 0) for x, y, _ in top], [(4+i, 4+(i+1) % 4, (i+1) % 4, i) for i in range(4)], fauna.lit(OWN["sea"], .82))


def bur(p, x, y, z, r, seed=1, n=7, m=4):
    """A hard fruit with thorns, that only a deep beak can break."""
    rng = Random(seed)
    shape, faces = ball(r, (x, y, z), (1.1, 1, .85), n, m)
    p.add(shape, faces, [fauna.mixed(OWN["seed-hard"], OWN["seed-lit"], .35*rng.random()+.65*max(0, (q[2]-z)/r)) for q in shape])
    for a, b in [(25, 20), (95, 50), (160, 15), (60, -10)]:
        a, b = a*pi/180, b*pi/180
        way = Vector((cos(a)*cos(b), -abs(sin(a))*cos(b)*.8, sin(b)))
        side = Vector((-way.z, 0, way.x)).normalized()*r*.20
        at = Vector((x, y, z))+way*r*.82
        p.add([at-side, at+side, at+Vector((0, -r*.16, r*.08)), at+way*r*.85], [(0, 2, 3), (2, 1, 3)], [OWN["seed-hard"], OWN["seed-hard"], OWN["seed-lit"], (.86, .72, .52)])


def bush(p, x, y, z, r, seed=4, many=3):
    """Leaves in heaps, with insects on them."""
    rng = Random(seed)
    for k in range(many):
        a = 2*pi*k/many
        q = r*(.62 if k else .72)
        at = (x+(r*.62*cos(a) if k else 0), y+r*.30*sin(a), z+r*(.55+.45*(k % 2)) if k else z+r*1.15)
        shape, faces = ball(q, at, (1, .8, .85), 6, 3)
        shape = [tuple(c+rng.uniform(-.10, .10)*q for c in v) for v in shape]
        p.add(shape, faces, [fauna.mixed((.30, .42, .28), (.50, .62, .36), (v[2]-z)/(2.0*r)+rng.uniform(-.2, .2)) for v in shape])


def food(p, kind, x, y, z, s=1.0, cactus=True):
    """What there is to eat for each of the three beaks. Without `cactus`: whoever puts it somewhere puts one there."""
    if kind == 0:
        for k, (dx, dy, r) in enumerate([(0, 0, .050), (.13, .03, .042), (-.12, .04, .038)]):
            bur(p, x+dx*s, y+dy*s, z+r*.8*s, r*s, k, *(() if cactus else (6, 3)))
    elif kind == 1 and not cactus:
        return
    elif kind == 1:
        opuntia(p, x, y, z, .52*s, .34, False)
    else:
        bush(p, x, y, z, .105*s)
        for dx, dz in [(-.05, .15), (.07, .10)]:
            p.add(*ball(.014*s, (x+dx*s, y-.105*s, z+dz*s), (1.9, 1, 1), 5, 2), OWN["coral"])


def islandbirds():
    """A coast and three islands to which birds of one kind come. On each stand a bird and its young, all but the same; and two from very much later; a window over it shows the beak that they have."""
    start()
    p = Tinted("sea", 120)
    # (The water that they stand in; whoever puts it into a real sea puts it under that.)
    water(p, 1.85, .59, .10)
    # The end of the mainland, high and green: it goes on beyond the edge.
    rng = Random(9)
    n, out = 8, (1.12, 1.0, .96, .80, .52, .20)
    rows = [(.09, "foam"), (.10, "lava"), (.24, "lava-lit"), (.33, "turf-deep"), (.44, "turf"), (.47, "moss")]
    places = []
    for f, (z, _) in zip(out, rows):
        for i in range(n):
            a = pi/2+pi*i/(n-1)
            w = f*(1+.10*sin(3*a+1)+(rng.uniform(-.06, .06) if .5 < f < 1 else 0))
            places.append((1.85+.52*w*cos(a), .58*min(1, w)*sin(a), z*(1+(rng.uniform(-.10, .10) if z > .2 else 0))))
    p.add(places, [(k*n+i, k*n+i+1, (k+1)*n+i+1, (k+1)*n+i) for k in range(5) for i in range(n-1)], [fauna.lit(OWN[c], rng.uniform(.9, 1.1)) for _, c in rows for _ in range(n)])
    for i, (x, y, r) in enumerate(ISLES):
        island(p, x, y, r, .09, .15, i+3)
        food(p, i, x+(.17, .24, .24)[i], y+(.10, .13, .13)[i], .245, 1.0, False)
        tuft(p, x-.27, y+.10, .235, .10, OWN["moss"], i, 2)
    # The colours that the labels of the drawer have.
    for (x, y, r), name in zip(ISLES, ("red", "blue", "gold")):
        p.add(*tube([(x-r*.80, y+.13, .20), (x-r*.80, y+.13, .62)], .008, 4), "beak-dark")
        both(p, [(x-r*.80, y+.13, .62), (x-r*.80, y+.13, .49), (x-r*.80+.19, y+.13, .555)], [(0, 1, 2)], f"isle-{name}")
    comes, more = Tinted("comes-0", 120), []
    fauna.flier(comes, turned(180) @ Matrix.Scale(.30, 4), beaked=FIRST[:2], plain=True)
    more.append(("comes", [move(*at) for at in [(-.10, -.10, .56), (.16, .05, .66), (.34, -.16, .54), (-.36, .06, .62), (.56, .04, .60)]]))
    # Twelve that are the same but for their beaks.
    s = .30
    body, beak = Tinted("bird-0", 120), Tinted("beak-0", 100)
    # (They are seen from the near side alone.)
    fauna.finch(body, Matrix.Scale(s, 4), rich=False, seen=(1,), many=9, n=8)
    fauna.beak(beak, Matrix(), many=7, n=6, nose=False)
    bodies, beaks = [], []
    root = Vector(fauna.ROOT[False])
    for i, (x, y, _) in enumerate(ISLES):
        late = BEAKS[(0, 2, 3)[i]]
        for g in range(4):
            # (The later ones do not stand where the first ones stood.)
            at = (x+(-.17, .12, -.07, .20)[g], y-(.06, .09, .12, .05)[g], .247)
            k = (0, .10, 1, .93)[g]
            # The young one is smaller, and stands on the same ground.
            f = (1, .76, 1, .76)[g]
            to = move(*at) @ Matrix.Scale(f, 4)
            bodies.append(to)
            beaks.append(to @ move(*root*s) @ Matrix.Scale(s, 4) @ fauna.billed(*between(FIRST, late, k)))
    # Over each island a round window on the head of those that are there, large: first of the first ones, then of the later.
    head = Tinted("head-0", 100)
    ring = [[(r*cos(2*pi*i/18), y, r*sin(2*pi*i/18)) for i in range(18)] for r, y in ((.29, .08), (.282, .075), (.306, .075))]
    head.add(ring[0], [tuple(range(18))], "lining")
    head.add([*ring[1], *ring[2]], [(i, 18+i, 18+(i+1) % 18, (i+1) % 18) for i in range(18)], "beak-dark")
    big = move(-.185, -.02, -.425) @ Matrix.Scale(.70, 4)
    fauna.bust(head, big, seen=(1,), many=10, n=11, plain=True, paper=OWN["lining"])
    more.append(("head", [move(x, .10, .93) for x, _, _ in ISLES]))
    for shapes in ([FIRST]*3, [BEAKS[0], BEAKS[2], BEAKS[3]]):
        beaks += [move(x, .10, .93) @ big @ move(*root) @ fauna.billed(*shape) for (x, _, _), shape in zip(ISLES, shapes)]
    more += [("bird", bodies), ("beak", beaks)]
    fauna.done("islandbirds", [p, comes, body, beak, head], more)


BRANCHES, ROWS = 3, 5


def beaktree():
    """Heads of birds on a sheet: from the first ones three branches, each row from long after that before. Every one is another bird; those next to each other are all but the same."""
    start()
    p = Tinted("sheet", 20)
    box(p, (0, .06, 1.0), (3.70, .04, 2.0), "page-edge", .010)
    box(p, (0, .038, 1.0), (3.60, .02, 1.90), "lining", .004)
    head, bill, eats = Tinted("head-0", 100), Tinted("bill-0"), Tinted("food", 80)
    fauna.bust(head, Matrix(), {k: fauna.lit(c, 1.22) for k, c in fauna.BROWN.items()}, seen=(1,), many=11, n=16, paper=OWN["lining"])
    fauna.beak(bill, Matrix(), many=8, n=9)
    root = Vector(fauna.ROOT[False])
    s = .80
    centre = Vector((.20, 0, .60))
    lines = [Part(f"line-{k}") for k in range(ROWS)]
    heads, bills = [], []

    def put(x, z, shape):
        to = move(x, .012, z) @ Matrix.Diagonal((s, s*.38, s, 1)) @ move(*-centre)
        heads.append(to)
        bills.append(to @ move(*root) @ fauna.billed(*shape))

    def at(i, k):
        """Row `k` (0: the first ones) of a branch."""
        if k == 0:
            return Vector((-1.53, 0, 1.0))
        spread = (0, .50, .60, .64, .66, .66)[k]
        return Vector((-1.53+.547*k, 0, 1.0+(1-i)*spread))

    first = at(0, 0)
    put(first.x, first.z, FIRST)
    for i, late in enumerate((BEAKS[0], BEAKS[2], BEAKS[3])):
        for k in range(1, ROWS+1):
            q = at(i, k)
            put(q.x, q.z, between(FIRST, late, k/ROWS))
            before = at(i, k-1)
            # A line from before each beak to the next head, that is there with that one.
            tip = .11+s*between(FIRST, late, (k-1)/ROWS)[0]
            a, b = before+Vector((tip+.035, 0, .02)), q+Vector((-.135, 0, .02))
            if k == 1:
                a, b = before+Vector((.13, 0, .15*(1-i))) if i != 1 else a, q+Vector((-.135, 0, -.05*(1-i)+.02))
            bar(lines[k-1], (a.x, a.z), (b.x, b.z), .020, .024, "inkline")
    for i in range(BRANCHES):
        q = at(i, ROWS)
        food(eats, i, q.x+(.43, .45, .42)[i], -.03, q.z-(.10, .20, .12)[i], (.92, .82, .92)[i])
    fauna.done("beaktree", [p, head, bill, *lines, eats], [("head", heads), ("bill", bills)])


# --- 7 ---
# Where the six stand, and how they are turned; src/props/modelled/darwin.ts has the same places.
STAND = [(-1.42, .10, -8), (-.86, .20, 7), (-.30, .08, -11), (.26, .19, 5), (.82, .09, -7), (1.38, .18, 9)]


def dryyear():
    """Six birds, whose beaks are each a little deeper than that before; soft small seeds, and hard large ones, of which one gets broken."""
    start()
    small, large, straw = Tinted("small", 180), Tinted("large", 120), Tinted("straw")
    rng = Random(6)
    for k, (x, y) in enumerate([(-1.64, .30), (-.58, .42), (.54, .40), (1.68, .28)]):
        tuft(straw, x, y, 0, .19, (.72, .62, .40), k, 5)
    for i in range(24):
        x, y = -1.55+3.10*((i*.618) % 1), rng.uniform(-.42, -.10)
        small.add(*ball(.024, (x, y, .018), (1.35, 1, .7), 5, 2), fauna.mixed(OWN["seed-soft"], (.60, .64, .34), rng.random()))
    for i in range(6):
        bur(large, -1.30+2.72*i/5+rng.uniform(-.04, .04), -.28+.10*(i % 2), .044, .052, i, 6, 3)
    s = .50
    body, legs, beak = Tinted("bird-0", 120), Tinted("legs-0", 180), Tinted("beak-0", 120)
    to = move(0, 0, .006) @ Matrix.Scale(s, 4)
    fauna.finch(body, to, rich=False, legs=False, many=14, n=10)
    fauna.standing(legs, to)
    fauna.beak(beak, Matrix(), many=6, n=8, nose=False)
    places = [move(x, y) @ turned(a) for x, y, a in STAND]
    beaks = [at @ to @ move(*fauna.ROOT[False]) @ fauna.billed(.150+.010*i, .100+.027*i) for i, at in enumerate(places)]
    # What the last of them takes up, and what is left of that.
    held, halves = Tinted("held", 120), Tinted("halves", 180)
    x, y, a = STAND[-1]
    tip = places[-1] @ to @ Vector((fauna.ROOT[False][0]+.205, 0, fauna.ROOT[False][2]-.055))
    bur(held, tip.x, tip.y, tip.z, .050, 3, 6, 3)
    for k, (dx, dy, lean) in enumerate([(.30, -.13, 24), (.43, -.22, -30)]):
        half = move(x+dx, y+dy, .038) @ turned(lean, "Y") @ turned(70*k)
        halves.add(*kit.lathe([(.004, -.034), (.040, -.018), (.052, .010), (.044, .012), (.004, .004)], 7, False, False), [OWN["seed-hard"]]*21+[OWN["seed-lit"]]*7+[(.90, .84, .66)]*7, half)
    fauna.done("dryyear", [small, large, straw, body, legs, beak, held, halves], [("bird", places), ("legs", places), ("beak", beaks)])


# How deep each of the six beaks of a row is; the row after it has them so many times as deep.
DEEP, MORE = [.080+.022*i for i in range(6)], 1.40
COLUMN, UPPER, LOWER = [-1.06+.49*i for i in range(6)], 1.43, .50


def beaksizes():
    """A sheet with two rows of six heads each. A line beside each beak says how deep it is; where a head goes away, there is still a shadow of it on the sheet."""
    start()
    p = Tinted("sheet", 20)
    box(p, (0, .06, 1.0), (3.70, .04, 2.0), "page-edge", .010)
    box(p, (0, .038, 1.0), (3.60, .02, 1.90), "lining", .004)
    bar(p, (-1.70, .97), (1.70, .97), .010, .026, "page-edge")
    head, bill, gone = Tinted("head-0", 100), Tinted("bill-0"), Part("gone-0")
    paper = OWN["lining"]
    fauna.bust(head, Matrix(), {k: fauna.lit(c, 1.22) for k, c in fauna.BROWN.items()}, seen=(1,), many=11, n=16, paper=paper)
    fauna.beak(bill, Matrix(), many=8, n=9)
    root = Vector(fauna.ROOT[False])
    s = .78
    centre = Vector((.20, 0, .60))
    line = [(-.02, .49), (.055, .60), (.112, .69), *[(q[0], q[1]) for q in fauna.PERCHED[6:]], (.42, .70), (.545, .625), (.42, .625), *[(q[2], q[3]) for q in reversed(fauna.PERCHED[6:9])], (.333, .448), (.32, .42)]
    gone.add([(x, 0, z) for x, z in line], [tuple(range(len(line)))[::-1]], "gone")
    marks = [Part("marks-0"), Part("marks-1")]
    heads, bills, shades = [], [], []
    for row, (z, more) in enumerate([(UPPER, 1), (LOWER, MORE)]):
        for i, x in enumerate(COLUMN):
            deep = DEEP[i]*more
            long = .165+.10*(deep-.10)
            to = move(x, .012, z) @ Matrix.Diagonal((s, s*.38, s, 1)) @ move(*-centre)
            heads.append(to)
            shades.append(move(x, .0265, z) @ Matrix.Diagonal((s, 1, s, 1)) @ move(*-centre))
            bills.append(to @ move(*root) @ fauna.billed(long, deep))
            # So deep is it: a line with an end to either side, just before its tip.
            at, foot = x+(root.x+long-centre.x)*s+.055, z+(root.z-centre.z)*s
            low, high = foot-.50*deep*s, foot+.44*deep*s
            for a, b, w in [((at, low), (at, high), .026), ((at-.034, low), (at+.034, low), .016), ((at-.034, high), (at+.034, high), .016)]:
                bar(marks[row], a, b, w, .018, "isle-red")
    hard, soft = Tinted("hard"), Tinted("soft")
    bur(hard, -1.52, -.01, UPPER-.02, .095, 2, 9, 6)
    for dx, dz in [(-.08, -.03), (.03, .05), (.09, -.05), (-.03, -.10), (-.11, .07)]:
        soft.add(*ball(.036, (-1.52+dx, .0, LOWER+dz), (1.35, .7, .8), 8, 4), OWN["seed-soft"])
    fauna.done("beaksizes", [p, head, bill, hard, soft], [("head", heads), ("bill", bills), ("gone", shades)], pictures=[gone, *marks])


# --- 8, 16 ---
def card(p, x, z, y, c, deep, sign, wide=.40, high=.30):
    """A card with a small picture on it, in the plane of the page."""
    flat(p, [(x-wide/2, z-high/2), (x+wide/2, z-high/2), (x+wide/2, z+high/2), (x-wide/2, z+high/2)], y, deep)
    flat(p, [(x-wide/2+.018, z-high/2+.018), (x+wide/2-.018, z-high/2+.018), (x+wide/2-.018, z+high/2-.018), (x-wide/2+.018, z+high/2-.018)], y-.003, c)
    if sign == "tortoise":
        for a in (-.075, .045):
            flat(p, [(x+a-.022, z-.085), (x+a+.022, z-.085), (x+a+.022, z-.02), (x+a-.022, z-.02)], y-.006, "hide-deep")
        disc(p, x+.130, z+.020, .034, y-.006, "hide-deep", 8)
        disc(p, x+.140, z+.028, .008, y-.012, "eyewhite", 5)
        dome = [(x-.015+.115*cos(pi*k/8), z-.035+.120*sin(pi*k/8)) for k in range(9)]
        flat(p, dome, y-.009, "shell-deep")
        for k in (-.055, .025):
            flat(p, [(x+k-.028, z-.020), (x+k+.028, z-.020), (x+k+.018, z+.040), (x+k-.018, z+.040)], y-.012, "shell-lit")
    elif sign == "bird":
        disc(p, x-.02, z+.015, .075, y-.006, "finch", 12, .62)
        disc(p, x+.065, z+.060, .038, y-.007, "finch", 9)
        flat(p, [(x+.095, z+.075), (x+.095, z+.045), (x+.150, z+.050)], y-.008, "blank")
        flat(p, [(x-.080, z+.035), (x-.165, z+.050), (x-.160, z+.018), (x-.080, z+.0)], y-.008, "finch-lit")
        disc(p, x+.075, z+.068, .008, y-.010, "eyewhite", 5)
        # Its label says nothing.
        flat(p, [(x-.080, z-.105), (x+.050, z-.105), (x+.085, z-.075), (x+.050, z-.045), (x-.080, z-.045)], y-.009, "blank")
    elif sign == "grass":
        for k in range(5):
            w = -.7+.35*k
            flat(p, [(x-.018+.012*(k-2), z-.095), (x+.018+.012*(k-2), z-.095), (x+.21*sin(w), z-.095+(.21-.02*abs(k-2))*cos(w))], y-.006-.0006*k, "sprout" if k % 2 else "fits-deep")
        bar(p, (x-.12, z-.098), (x+.12, z-.098), .014, y-.010, "misfit-deep")
    elif sign == "cup":
        flat(p, [(x-.062, z-.105), (x+.062, z-.105), (x+.095, z+.095), (x-.095, z+.095)], y-.006, "blank")
        flat(p, [(x-.062, z-.105), (x+.062, z-.105), (x+.074, z-.035), (x-.074, z-.035)], y-.009, "mud")
        bar(p, (x-.105, z+.095), (x+.105, z+.095), .016, y-.009, "misfit-deep")
    elif sign == "bottle":
        flat(p, [(x-.075, z-.110), (x+.075, z-.110), (x+.075, z+.020), (x+.030, z+.060), (x+.030, z+.110), (x-.030, z+.110), (x-.030, z+.060), (x-.075, z+.020)], y-.006, "blank")
        flat(p, [(x-.062, z-.098), (x+.062, z-.098), (x+.062, z+.005), (x-.062, z+.005)], y-.009, "isle-blue")
        for k in range(4):
            disc(p, x-.042+.028*k, z-.084+.010*(k % 2), .013, y-.012, "mud", 5)
    elif sign == "teacup":
        flat(p, [(x-.120, z-.110), (x+.120, z-.110), (x+.085, z-.088), (x-.085, z-.088)], y-.006, "blank")
        ring = [(x+.085+.050*cos(-pi/2+pi*k/6), z+.015+.048*sin(-pi/2+pi*k/6)) for k in range(7)]
        flat(p, ring, y-.006, "blank")
        flat(p, [(x+.080+(u-x-.080)*.55, z+.015+(v-z-.015)*.55) for u, v in ring], y-.008, "misfit")
        flat(p, [(x-.055, z-.088), (x+.055, z-.088), (x+.095, z-.030), (x+.100, z+.070), (x-.100, z+.070), (x-.095, z-.030)], y-.009, "blank")
        flat(p, [(x-.098, z+.040), (x+.098, z+.040), (x+.100, z+.070), (x-.100, z+.070)], y-.012, "mud")
        for a in (-.055, .005, .060):
            bar(p, (x+a, z+.070), (x+a, z+.105), .010, y-.012, "fits-deep")
            flat(p, [(x+a-.026, z+.120), (x+a, z+.100), (x+a+.026, z+.120), (x+a, z+.112)], y-.013, "fits-deep")
    else:
        for k in range(2+sign % 2):
            bar(p, (x-.13, z+.06-.055*k), (x+.13-.07*(k == 1), z+.06-.055*k), .016, y-.006, deep)


def running_legs(p, x, z, y, high=.30):
    for i in range(4):
        a, way = x-.135+.09*i, 1 if i % 2 else -1
        low = z-high/2
        stroke(p, [(a, low+.04), (a+.030*way+.012, low-.050), (a+.050*way-.018, low-.115), (a+.050*way+.030, low-.115)], .024, y, "inkline")


def notebook(p, wide=3.3, high=1.75):
    """Open, as it stands before one."""
    for s in (-1, 1):
        flat(p, [(min(0, s*wide/2), 0), (max(0, s*wide/2), 0), (max(0, s*wide/2), high), (min(0, s*wide/2), high)], 0, "cover")
        a, b = sorted((s*.012, s*(wide/2-.05)))
        flat(p, [(a, .045), (b, .045), (b, high-.045), (a, high-.045)], -.006, "notepage")
        for k in range(9):
            z = .22+.165*k
            bar(p, (a+.10, z), (b-.10, z), .007, -.009, "ruled")
    flat(p, [(-.05, .045), (.05, .045), (.05, high-.045), (-.05, high-.045)], -.008, "page-edge")
    bar(p, (0, .045), (0, high-.045), .014, -.011, "cover")


def factpage():
    """Notes on two pages. Those that fit sit still; those that do not have legs."""
    start()
    page, mind, fits = Part("page"), Part("mind"), Part("fits")
    notebook(page)
    # Not on paper yet: what is only in his head, as in a cloud.
    for grown, y, c in [(1, 0, "page-edge"), (.975, -.006, "notepage")]:
        rim = []
        for k in range(72):
            a = 2*pi*k/72
            out = grown*(.955+.045*abs(sin(6*a)))
            rim.append((1.66*out*(abs(cos(a))**.55)*(1 if cos(a) >= 0 else -1), .955+.945*out*(abs(sin(a))**.55)*(1 if sin(a) >= 0 else -1)))
        flat(mind, rim, y, c)
    for x, z, r in [(1.49, .115, .070), (1.605, .040, .036)]:
        disc(mind, x, z, r, 0, "page-edge", 12)
        disc(mind, x, z, r-.022, -.006, "notepage", 12)
    for k, (x, z) in enumerate([(-1.25, 1.35), (-.62, 1.40), (-1.18, .86), (-.55, .50), (.55, 1.36), (1.20, 1.38), (1.25, .46)]):
        card(fits, x, z, -.016, "fits", "fits-deep", k)
    runs = []
    # (The last two are never there together: the grass on an island, and what those who watch may find.)
    for i, (x, z) in enumerate([(-1.05, .36), (-.42, .95), (.62, .72), (.62, .72)]):
        one, legs = Part(f"runs-{i}"), Part(f"legs-{i}")
        card(one, x, z, -.030, "misfit", "misfit-deep", ["tortoise", "bird", "grass", "cup"][i])
        running_legs(legs, x, z, -.022)
        runs += [one, legs]
    pen = Part("pen")
    # Its point is on the edge of the last of them.
    x, z = .62, .80
    flat(pen, [(x, z), (x+.035, z+.06), (x+.09, z+.11), (x+.05, z+.13), (x+.01, z+.07)], -.050, "inkline")
    stroke(pen, [(x+.05, z+.10), (x+.24, z+.42), (x+.40, z+.86)], .028, -.052, "quill-low")
    vane = [(x+.17, z+.26), (x+.30, z+.34), (x+.46, z+.60), (x+.52, z+.90), (x+.42, z+.96), (x+.28, z+.70), (x+.19, z+.44)]
    flat(pen, vane, -.049, "quill")
    pencil = Part("pencil")
    a = 64*pi/180
    way = lambda along, side: (x+along*cos(a)-side*sin(a), z+along*sin(a)+side*cos(a))
    for (b, w), (c, v), of in [((0, .0), (.045, .016), "inkline"), ((.045, .016), (.13, .046), "quill-low"), ((.13, .046), (.80, .046), "isle-gold"), ((.80, .046), (.86, .046), "beak-dark"), ((.86, .046), (.95, .040), "coral")]:
        flat(pencil, [way(b, -w), way(c, -v), way(c, v)]+([way(b, w)] if w else []), -.050, of)
    bar(pencil, way(.14, .012), way(.79, .012), .010, -.053, "quill-low")
    measuring.done("factpage", [], [page, mind, fits, *runs, pen, pencil])
