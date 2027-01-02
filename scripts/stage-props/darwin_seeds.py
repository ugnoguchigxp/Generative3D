"""How a seed may cross the sea: bottles, pots, a tank, a cup of mud and the foot of a bird. Metres, Z up, audience at -Y.
How the parts go, and about what, is in src/props/modelled/darwin-seeds.ts."""
from math import atan2, cos, hypot, pi, radians, sin
from random import Random

from mathutils import Matrix, Vector

import darwin
import fauna
import kit
import measuring
from darwin import both, card, tuft
from fauna import Tinted
from karakuri import Part
from kit import ball, lathe, rings, tube
from measuring import bar, disc, figures, flat, move, stroke, turned
from whichlight import box, rod

OWN = {
    **darwin.OWN,
    "glassy": (0.74, 0.82, 0.81), "glass-lit": (0.88, 0.93, 0.92), "glow-clear": (0.66, 0.82, 0.86), "brine": (0.62, 0.75, 0.77), "brine-lit": (0.76, 0.86, 0.86), "murky": (0.57, 0.58, 0.39), "murky-lit": (0.68, 0.68, 0.47),
    "stink": (0.80, 0.72, 0.52), "shelf": (0.52, 0.37, 0.27), "shelf-deep": (0.38, 0.27, 0.21),
    "clay": (0.72, 0.45, 0.33), "clay-deep": (0.55, 0.33, 0.25), "clay-lit": (0.77, 0.51, 0.38), "earth": (0.31, 0.24, 0.20), "earth-lit": (0.42, 0.33, 0.26),
    "petal": (0.90, 0.90, 0.76), "husk-dry": (0.70, 0.55, 0.36), "nut": (0.66, 0.43, 0.27), "nut-lit": (0.80, 0.60, 0.40), "twig": (0.48, 0.36, 0.28),
    "egg": (0.88, 0.77, 0.64),
    "china": (0.92, 0.91, 0.87), "china-blue": (0.35, 0.48, 0.63), "cloth": (0.42, 0.50, 0.57), "cloth-line": (0.53, 0.61, 0.67),
    "sky": (0.58, 0.69, 0.73), "sky-low": (0.72, 0.77, 0.75), "fluff": (0.95, 0.94, 0.90), "gilt": (0.90, 0.71, 0.36),
    "parchment": (0.83, 0.78, 0.66), "parchment-low": (0.72, 0.62, 0.45), "chart-sea": (0.55, 0.69, 0.72), "chart-land": (0.77, 0.70, 0.52), "chart-edge": (0.55, 0.48, 0.36), "path": (0.72, 0.30, 0.26),
    "cloth-green": (0.29, 0.41, 0.35), "table": (0.56, 0.41, 0.31), "table-lit": (0.66, 0.50, 0.37),
    "leather": (0.38, 0.28, 0.24), "sole": (0.46, 0.36, 0.29), "sole-lit": (0.58, 0.47, 0.37), "tin": (0.60, 0.66, 0.67), "tin-deep": (0.44, 0.50, 0.53),
}


def start():
    measuring.fresh()
    kit.STUFFS.update({key: (rgb, 0.0) for key, rgb in OWN.items()})


def smoothly(t):
    return fauna.smooth(0, 1, t)


def seedling(p, x, y, z, h, way, of="sprout", lit="sprout-lit", wide=.5, to=None, small=False):
    """A stem and two leaves, as tall as `h`. `small`: for one of many that are seen from afar."""
    c, s = cos(way), sin(way)
    top = (x+h*.05*c, y+h*.05*s, z+h*.74)
    if small:
        p.add([(x-h*.05, y, z), (x+h*.05, y, z), top], [(0, 1, 2)], "stem", to)
    else:
        line = kit.curve([Vector(q) for q in [(x, y, z), (x-h*.03*c, y-h*.03*s, z+h*.36), top]], 3)
        p.add(*tube([tuple(q) for q in line], [h*(.036-.016*i/(len(line)-1)) for i in range(len(line))], 4 if isinstance(p, Tinted) else 3), "stem", to)
    for k, m in ((1, of), (-1, lit)):
        # A leaf that is broad near its end, bent along its rib, and hangs down again at its tip.
        at = lambda far, out, up: (top[0]+k*wide*h*far*c-h*out*s, top[1]+k*wide*h*far*s+h*out*c, top[2]+h*up)
        if small:
            both(p, [at(0, 0, 0), at(.62, .16, .20), at(.62, 0, .13), at(.62, -.16, .20), at(1.02, .09, .17), at(1.02, -.09, .17)], [(0, 1, 2), (0, 2, 3), (1, 4, 2), (2, 4, 5), (2, 5, 3)], m, to)
            continue
        # (Rows across it: how far out, how wide, how high its edge and its rib.)
        rows = [(.16, .035, .09, .075), (.38, .125, .19, .135), (.62, .175, .235, .165), (.84, .160, .225, .165), (1.02, .085, .180, .150)]
        leaf = [at(0, 0, 0)]+[q for far, wide_, edge, rib in rows for q in (at(far, wide_, edge), at(far, 0, rib), at(far, -wide_, edge))]+[at(1.08, 0, .125)]
        faces = [(0, 1, 2), (0, 2, 3)]+[(3*r+1+d, 3*r+4+d, 3*r+5+d, 3*r+2+d) for r in range(4) for d in (0, 1)]+[(13, 16, 14), (14, 16, 15)]
        if isinstance(p, Tinted):
            m = [fauna.lit(OWN[m], .72)]+[fauna.lit(OWN[m], v) for r in range(5) for v in (1.10, .80, 1.02)]+[OWN[m]]
        both(p, leaf, faces, m, to)


def flowerpot(p, x, y, foot, s=1.0, n=14):
    """Of red clay, with a rim, and full of earth with crumbs in it."""
    to = move(x, y, foot) @ Matrix.Scale(s, 4)
    c, deep = OWN["clay"], OWN["clay-deep"]
    p.add(*lathe([(.140, 0), (.150, .012), (.196, .262)], n, True, False), [q for k in (.72, .9, 1.0) for q in [fauna.lit(c, k)]*n], to)
    p.add(*lathe([(.196, .250), (.222, .250), (.232, .262), (.236, .330), (.226, .340), (.200, .336), (.192, .290)], n, False, False), [q for v in (fauna.lit(deep, .7), deep, c, fauna.lit(c, 1.1), fauna.lit(c, 1.16), c, fauna.lit(deep, .6)) for q in [v]*n], to)
    rng = Random(n)
    rows = [(.194, .296), (.12, .306), (.05, .312)]
    p.add(*lathe(rows, n, False, True), [fauna.mixed(OWN["earth"], OWN["earth-lit"], rng.random()) for _ in range(3*n)], to)


def blade(p, x, y, z, h, way):
    """Of grass: one leaf that bends."""
    c, s = cos(way), sin(way)
    r = h*.07
    both(p, [(x-r*s, y+r*c, z), (x+r*s, y-r*c, z), (x+h*.12*c+r*s, y+h*.12*s-r*c, z+h*.65), (x+h*.12*c-r*s, y+h*.12*s+r*c, z+h*.65), (x+h*.42*c, y+h*.42*s, z+h)], [(0, 1, 2, 3), (3, 2, 4)], "sprout-lit")


def lump_of_mud(p, x, y, z, r, seed, wide=1.0, high=1.0, n=9, m=6, rough=.07, of="mud"):
    rng = Random(seed)
    shape, faces = ball(r, scale=(wide, 1, high), n=n, m=m)
    p.add([(x+a*(1+rng.uniform(-rough, rough)), y+b*(1+rng.uniform(-rough, rough)), max(.0, z+c*(1+rng.uniform(-rough, rough)))) for a, b, c in shape], faces, of)


# --- 9, 15 ---
SEA = .12


def slope(a, t):
    """A place on the side of the island: `t` is 0 at the shore and 1 at the top."""
    # (Steep near its top and flat at the shore, with spurs that run down.)
    r = 1.16*(1-t)**1.5+.15
    spur = 1+.13*sin(5*a+.6)*(1-t)*(.35+t)+.06*sin(9*a+2)*(1-t)
    return (r*spur*cos(a), r*spur*sin(a)*.62, SEA+.88*t**1.08)


def bareisle():
    """An island of black rock in the middle of the sea, on which nothing grows; and what comes there."""
    start()
    sea, isle = Tinted("sea", 90), Tinted("isle", 50)
    water, foam = OWN["sea"], OWN["foam"]
    rng = Random(4)
    n = 19
    shore = [slope(2*pi*i/n, 0) for i in range(n)]
    rows = [[(1.76*cos(2*pi*i/n), 1.06*sin(2*pi*i/n), 0) for i in range(n)], [(1.76*cos(2*pi*i/n), 1.06*sin(2*pi*i/n), SEA) for i in range(n)]]
    rows += [[(x*f, y*f, SEA) for x, y, _ in shore] for f in (1.15, 1.07, 1.0)]
    c = [OWN["sea-deep"], water, fauna.mixed(water, OWN["sea-lit"], .6), foam, foam]
    sea.add([q for row in rows for q in row], [(k*n+i, k*n+(i+1) % n, (k+1)*n+(i+1) % n, (k+1)*n+i) for k in range(4) for i in range(n)], [q for q in c for _ in range(n)])
    loops, tints = [], []
    steps = (0, .06, .17, .33, .52, .72, .90, 1)
    for k, t in enumerate(steps):
        for i in range(n):
            a = 2*pi*(i+.5*(k % 2))/n
            x, y, z = slope(a, t)
            f = 1+rng.uniform(-.05, .05)*(1-t*.6)
            loops.append((x*f, y*f, z+(rng.uniform(-.025, .025) if 0 < k < 7 else 0) if t else SEA-.02))
            dry = .5+.5*sin(5*a+.6)
            tints.append(fauna.lit(fauna.mixed(OWN["lava"], fauna.mixed(OWN["lava-lit"], (.47, .37, .32), t), .25+.75*dry), rng.uniform(.88, 1.12)))
    m = len(loops)
    loops += [(x*.62, y*.62, z-.12) for x, y, z in loops[m-n:]]
    tints += [OWN["burrow"]]*n
    faces = []
    for k in range(len(steps)-1):
        for i in range(n):
            p0, p1, q0, q1 = k*n+i, k*n+(i+1) % n, (k+1)*n+i, (k+1)*n+(i+1) % n
            faces += [(p0, p1, q0), (p1, q1, q0)] if k % 2 == 0 else [(p0, p1, q1), (p0, q1, q0)]
    faces += [(m-n+i, m-n+(i+1) % n, m+(i+1) % n, m+i) for i in range(n)]+[tuple(range(m, m+n))]
    isle.add(loops, faces, tints)
    # What grows there in the end, each many times over: grass first, then low bushes, and a few trees; all of it goes down
    # into the rock, as steep as that is.
    grass, bush, tree, more = Tinted("grass-0", 180), Tinted("bush-0", 75), Tinted("tree-0", 75), []
    for k in range(14):
        a, far = k*2.39996, .150*((k+.5)/14)**.5
        x, y, h = far*cos(a), far*sin(a), rng.uniform(.050, .092)
        w, bow = rng.uniform(0, 2*pi), rng.uniform(.25, .7)*h
        c = fauna.mixed(OWN["turf"], OWN["sprout"], rng.random())
        dx, dy = cos(w), sin(w)
        both(grass, [(x-.0085*dy, y+.0085*dx, -.035), (x+.0085*dy, y-.0085*dx, -.035), (x+bow*.4*dx+.006*dy, y+bow*.4*dy-.006*dx, h*.62), (x+bow*dx, y+bow*dy, h)], [(0, 1, 2), (0, 2, 3)], [fauna.lit(c, .62)]*2+[c, fauna.lit(c, 1.2)])

    def leafy(p, x, y, z, r, low, high, seed, n=6, m=4, tall=.80):
        """A heap of leaves: rough, dark below and light above."""
        own = Random(seed)
        shape, faces = ball(1, (0, 0, 0), (1, 1, 1), n, m)
        shape = [tuple(v*own.uniform(.84, 1.14) for v in q) for q in shape]
        p.add([(x+a*r*1.1, y+b*r, z+c*r*tall) for a, b, c in shape], faces, [fauna.mixed(low, high, .5+.5*c+own.uniform(-.18, .18)) for a, b, c in shape])
    for x, y, z, r, k in [(-.045, .02, .006, .058, 1), (.045, .025, .012, .066, 2), (.004, -.040, .000, .050, 3)]:
        leafy(bush, x, y, z, r, (.24, .31, .20), (.52, .60, .36), k)
    tree.add(*tube([(0, 0, -.05), (.014, 0, .055), (-.004, 0, .125), (.004, 0, .17)], [.016, .011, .009, .006], 5), [fauna.mixed(OWN["bark-deep"], (.62, .56, .48), (i % 5)/4) for i in range(20)])
    tree.add(*tube([(.004, 0, .085), (.055, -.012, .150)], [.007, .004], 3), OWN["bark"])
    tree.add(*tube([(-.002, 0, .100), (-.052, .012, .155)], [.007, .004], 3), OWN["bark"])
    for x, y, z, r, k in [(.002, .0, .200, .058, 4), (-.058, .010, .172, .046, 5), (.060, -.012, .168, .048, 6), (.010, -.036, .166, .042, 7)]:
        leafy(tree, x, y, z, r, (.20, .28, .19), (.47, .57, .33), k, tall=.72)
    for name, many, low, high, turns in (("grass", 8, .03, .48, .7549), ("bush", 9, .05, .52, .6180), ("tree", 4, .07, .34, .3819)):
        places = []
        for i in range(many):
            # (Most of them on the side that one sees.)
            a, t = -3.05+2.95*((i*turns+.13) % 1), low+(high-low)*((i*.5698+.2) % 1)
            x, y, z = slope(a, t)
            places.append(move(x, y, z-.004) @ turned(47*i) @ Matrix.Scale(.80+.45*((i*.27) % 1), 4))
        more.append((name, places))
    q = Tinted("bird")
    # (Any bird of the land: nobody knows which it was.)
    to = move(-.46, -.52, .72) @ Matrix.Scale(.28, 4)
    fauna.flier(q, to, beaked=(.13, .08), many=7)
    for side in (1, -1):
        q.add(*tube([(-.04, side*.05, -.09), (-.09, side*.05, -.17), (-.05, side*.05, -.26)], [.018, .014, .012], 4), "shank", to)
    lump, sprout = Part("lump"), Tinted("sprout", 180)
    lump_of_mud(lump, -.476, -.532, .655, .013, 2, n=5, m=3)
    x, y, z = -.49, -.60, .205
    seedling(sprout, x, y, z, .24, .3)
    seedling(sprout, x+.09, y-.02, z, .17, 1.0)
    fauna.done("bareisle", [sea, isle, grass, bush, tree, q, lump, sprout], more)


def threeways():
    """Three pictures side by side: a seed on the waves, seeds on the wind, and a bird."""
    start()
    p = Part("frames")
    moving = []
    for i in range(3):
        x = -1.17+1.17*i
        a, b = x-.54, x+.54
        flat(p, [(a-.03, .0), (b+.03, .0), (b+.03, 1.58), (a-.03, 1.58)], .0, "hull")
        flat(p, [(a, .05), (b, .05), (b, 1.55), (a, 1.55)], -.004, "sky")
        flat(p, [(a, .05), (b, .05), (b, .70), (a, .70)], -.006, "sky-low")
        disc(p, a+.15, 1.40, .095, -.012, "gilt", 14)
        figures(p, "123"[i], a+.15-.030, 1.345, .11, -.016, "inkline")
        q = Tinted(f"goes-{i}")
        if i == 0:
            for k, (c, z, y) in enumerate([("sea-deep", .62, -.008), ("sea", .46, -.026), ("sea-lit", .24, -.030)]):
                m = 14
                line = [(a+(b-a)*j/m, z+.045*sin(j*1.35+k*2)) for j in range(m+1)]
                p.add([(px, y, pz) for px, pz in line]+[(px, y, .05) for px, _ in line], [(j, m+1+j, m+2+j, j+1) for j in range(m)], c)
            # Three small seeds, each with its point to one side.
            for dx, z in [(-.17, .635), (.02, .655), (.20, .630)]:
                flat(q, [(x+dx+.085, z+.012), (x+dx+.030, z+.052), (x+dx-.035, z+.050), (x+dx-.065, z+.005), (x+dx-.035, z-.040), (x+dx+.030, z-.036)], -.018, "nut")
                flat(q, [(x+dx+.045, z+.020), (x+dx+.010, z+.036), (x+dx-.030, z+.030), (x+dx+.005, z+.014)], -.021, "nut-lit")
        elif i == 1:
            flat(p, [(a, .05), (b, .05), (b, .22), (x, .30), (a, .24)], -.010, "moss")
            for dx, dz, r in [(-.26, .62, .13), (.02, .96, .16), (.27, .72, .11)]:
                bar(q, (x+dx, dz-r*1.15), (x+dx, dz), .014, -.020, "twig")
                q.add(*ball(.022, (x+dx, -.022, dz-r*1.3), (.7, .3, 1.5), 5, 3), "nut")
                for j in range(9):
                    w = pi*(j/8)
                    bar(q, (x+dx, dz), (x+dx+r*cos(w), dz+r*sin(w)*.95), .011, -.018, "fluff")
                    disc(q, x+dx+r*cos(w), dz+r*sin(w)*.95, .020, -.022, "fluff", 6)
            for z0, w in [(1.18, .5), (.50, .4), (.36, .55)]:
                stroke(p, [(x-w/2, z0), (x-w/6, z0+.03), (x+w/6, z0-.01), (x+w/2, z0+.03)], .013, -.010, "fluff")
        else:
            flat(p, [(a, .05), (b, .05), (b, .30), (a, .30)], -.010, "sea")
            flat(p, [(x+.10, .30), (x+.50, .30), (x+.40, .46), (x+.24, .50)], -.012, "lava")
            # On the wing, as one sees it from beside.
            fauna.flier(q, move(x-.02, -.075, .98) @ Matrix.Diagonal((.80, .10, .80, 1)) @ turned(-16, "X"), beaked=(.13, .09))
            for d in (0, .045):
                stroke(q, [(x-.03+d, .90), (x-.075+d, .855), (x-.050+d, .775)], .014, -.150, "beak-dark")
                for w in (-.030, 0, .030):
                    bar(q, (x-.050+d, .780), (x-.020+d+w, .748), .010, -.151, "beak-dark")
            q.add(*ball(.034, (x-.050, -.155, .800), (1.1, .12, 1), 8, 5), "mud")
        # Bars about it that light up.
        lit = Part(f"lit-{i}")
        for one, two in [((a-.015, .0225), (b+.015, .0225)), ((a-.015, 1.565), (b+.015, 1.565)), ((a-.015, .0125), (a-.015, 1.58)), ((b+.015, .0125), (b+.015, 1.58))]:
            bar(lit, one, two, .045, -.040, "gilt")
        moving += [q, lit]
    fauna.done("threeways", [], pictures=[p, *moving])


# --- 10 ---
def saltbottles():
    """Small bottles of salt water on a shelf, with a few seeds in each. The water goes bad."""
    start()
    p, seeds, stays, clear, murky, stink = (Part(it) for it in ("shelf", "seeds", "stays", "clear", "murky", "stink"))
    box(p, (0, .02, .06), (3.3, .62, .12), "shelf", .012)
    box(p, (0, .30, .72), (3.3, .04, 1.32), "shelf-deep")
    box(p, (0, .16, .74), (3.2, .36, .05), "shelf")
    glass, places = Part("glass-0"), []
    row = [(.115, .27), (.104, .315), (.070, .345), (.050, .365), (.048, .43), (.064, .437), (.064, .462)]
    glass.add(*lathe(row, 10, False, False), "glassy")
    glass.add(*lathe([(.105, 0), (.118, .015), (.118, .03)], 10, True, False), "glassy")
    w = -122*pi/180
    glass.add(*tube([(.119*cos(w), .119*sin(w), .05), (.119*cos(w), .119*sin(w), .20)], .008, 3), "glass-lit")
    for k, (y, foot) in enumerate([(-.10, .12), (.13, .765)]):
        for i in range(8 if k == 0 else 7):
            x = -1.40+.40*i+(.20 if k else 0)
            places.append(move(x, y, foot))
            # (Of radishes and of cabbage: these two go bad.)
            bad = k == 1 and i in (3, 4)
            for q, c, lit in [(stays, "brine", "brine-lit")] if not bad else [(clear, "brine", "brine-lit"), (murky, "murky", "murky-lit")]:
                q.add(*lathe([(.108, .012), (.110, .255)], 9, False, False), c, move(x, y, foot))
                q.add([(.110*cos(2*pi*j/9), .110*sin(2*pi*j/9), .255) for j in range(9)], [tuple(range(9))], lit, move(x, y, foot))
            for j in range(4):
                seeds.add(*ball(.015, (x-.06+.04*j, y-.112, foot+.045+.012*(j % 2)), n=4, m=2), "seed-hard" if (i+j) % 2 else "seed-lit")
    for i in (3, 4):
        x = -1.20+.40*i
        for d in (-.10, 0, .10):
            line = [(x+d+.028*sin(j*1.57), .02, 1.255+.038*j) for j in range(9)]
            stink.add(*tube(line, [.004, .009, .012, .013, .013, .013, .012, .009, .004], 4), "stink")
    measuring.done("saltbottles", [p, seeds, stays, clear, murky, stink, glass], [], more=[("glass", places)])


POTS = [11]*7+[10]


def pot_place(row, i):
    return (-1.55+.31*i+(.0 if POTS[row] == 11 else .155), .98-.28*row, .06+.075*(7-row))


# In which pot of the front row something comes up before all others.
FIRST = 4


def seedpots():
    """Eighty-seven small pots on steps, one for each kind of seed. In sixty-four of them something comes up."""
    start()
    p = Part("steps")
    for row in range(8):
        _, y, z = pot_place(row, 0)
        box(p, (0, y, z/2), (3.52, .28, z), "shelf" if row % 2 else "shelf-deep")
    pots = Tinted("row-0", 75)
    last = Tinted("row-last", 75)
    for q, many in ((pots, 11), (last, 10)):
        for i in range(many):
            at = move(.31*i)
            m = 9
            q.add(*lathe([(.075, 0), (.098, .118)], m, False, False), "clay", at)
            q.add(*lathe([(.098, .112), (.117, .118), (.117, .155), (.100, .146)], m, False, False), "clay-lit", at)
            q.add([(.101*cos(2*pi*j/m), .101*sin(2*pi*j/m), .143) for j in range(m)], [tuple(range(m))], "earth", at)
    rows = [move(*pot_place(row, 0)) for row in range(7)]
    lies = Matrix.Translation(pot_place(7, 0))
    last.places = [lies @ v for v in last.places]
    # Eight in each of the eight rows: the same eight, further on by one in some rows and the other way round in others.
    rng = Random(87)
    comes, first = Tinted("comes-0", 180), Tinted("first", 180)
    for i in (0, 1, 3, 4, 5, 7, 8, 9):
        high, way = rng.uniform(.17, .24), rng.uniform(-.7, .7)
        for q in (comes, first) if i == FIRST else (comes,):
            seedling(q, .31*i, 0, .145, high, way, small=q is comes)
    # (The very one that the front row has there later, so that nobody sees that it is another.)
    first.places = [lies @ v for v in first.places]
    ways = [move(*pot_place(row, 0)) @ (move() if row in (0, 3, 7) else move(.31) if row in (1, 4, 6) else move(3.1) @ turned(180)) for row in range(8)]
    fauna.done("seedpots", [p, pots, last, comes, first], [("row", rows), ("comes", ways)])


# --- 11 ---
def tank(p, wide, high, deep=.62, foot=.06):
    """A tank of water that is open in front."""
    box(p, (0, 0, foot/2), (wide+.16, deep+.12, foot), "shelf")
    back = deep/2
    p.add([(-wide/2, back, foot), (wide/2, back, foot), (wide/2, back, high*.86), (-wide/2, back, high*.86)], [(0, 1, 2, 3)], "brine")
    p.add([(-wide/2, back, high*.86), (wide/2, back, high*.86), (wide/2, -back, high*.86), (-wide/2, -back, high*.86)], [(3, 2, 1, 0)], "brine-lit")
    p.add([(-wide/2, back+.004, high*.86), (wide/2, back+.004, high*.86), (wide/2, back+.004, high), (-wide/2, back+.004, high)], [(0, 1, 2, 3)], "glass-lit")
    p.add([(-wide/2, back, foot+.004), (wide/2, back, foot+.004), (wide/2, -back, foot+.004), (-wide/2, -back, foot+.004)], [(3, 2, 1, 0)], "sea-deep")
    for x in (-wide/2, wide/2):
        for y in (-back, back):
            box(p, (x, y, (foot+high)/2), (.035, .035, high-foot), "glassy")
        rod(p, (x, -back, high), (x, back, high), .018, "glassy", 4)
    for y in (-back, back):
        rod(p, (-wide/2, y, high), (wide/2, y, high), .018, "glassy", 4)
    bar_ = [(-wide/2, -back, high*.86), (wide/2, -back, high*.86)]
    p.add(*tube(bar_, .010, 4), "foam")


def hazelnut(p, x, y, z, r, shell, tilt=0, husk=False, n=11):
    """A round nut with a small point, faint lines down its sides and a pale foot; `husk`: in what is left of its leafy cup."""
    # (Its foot is turned a little to those who watch.)
    to = move(x, y, z) @ turned(24) @ turned(tilt, "Y")
    rows = [(.66, -.78), (.96, -.42), (1.01, .04), (.82, .56), (.46, .92), (.15, 1.05), (.02, 1.13)]
    c, dark = OWN[shell], fauna.lit(OWN[shell], .74)
    places = [(r*w*(1+.012*(i % 2))*cos(2*pi*i/n), r*w*(1+.012*(i % 2))*sin(2*pi*i/n), r*h) for w, h in rows for i in range(n)]
    tints = [fauna.mixed(c if i % 2 else dark, OWN["husk-dry"], .75*(h > .9)+.25*(h < -.6)) for w, h in rows for i in range(n)]
    p.add(places, [(k*n+i, k*n+(i+1) % n, (k+1)*n+(i+1) % n, (k+1)*n+i) for k in range(len(rows)-1) for i in range(n)], tints, to)
    p.add(*lathe([(r*.02, -r*.90), (r*.44, -r*.87), (r*.68, -r*.76)], n, True, False), OWN["husk-dry"], to)
    if husk:
        # What is left of its cup, torn into points, about its lower half.
        m = 15
        line, tints = [], []
        for up, wide, c in [(-.96, .34, (.36, .38, .24)), (-.52, 1.00, (.46, .49, .30)), (-.05, 1.13, (.57, .58, .36)), (.30, 1.20, (.67, .61, .40))]:
            for i in range(m):
                rim = (.30, -.16, .06)[i % 3]+.10*sin(2.4*i) if up == .30 else 0
                w = 2*pi*i/m
                line.append((r*(wide+.18*rim)*cos(w), r*(wide+.18*rim)*sin(w), r*(up+rim)))
                tints.append(fauna.lit(c, (1.08, .84, .98)[i % 3]))
        both(p, line, [(k*m+i, k*m+(i+1) % m, (k+1)*m+(i+1) % m, (k+1)*m+i) for k in range(3) for i in range(m)], tints, to)


def sinkfloat():
    """A tank of salt water. What is fresh sinks; what is dry floats, and goes on floating."""
    start()
    p, small, fresh, dry = Part("tank"), [Tinted(f"small-{i}", 180) for i in range(4)], Tinted("fresh", 180), Tinted("dry", 180)
    tank(p, 2.6, 1.42)
    # On the floor of it, where they come to lie.
    rng = Random(9)
    for i in range(13):
        r = rng.uniform(.034, .046)
        # (A seed: round at the one end, with a point at the other, and a pale scar.)
        to = move(-1.0+2.0*((i*.618) % 1), rng.uniform(-.22, .02), .064+r*.62) @ turned(rng.uniform(0, 360)) @ turned(86, "Y") @ Matrix.Diagonal((.72, 1, 1, 1))
        c = OWN["seed-hard" if i % 2 else "seed-lit"]
        small[i % 4].add(*lathe([(.02*r, -1.0*r), (.72*r, -.72*r), (r, -.05*r), (.60*r, .80*r), (.04*r, 1.5*r)], 6, True, False), [fauna.mixed(c, (.86, .76, .58), .8*(k == 0)+.25*(j % 3 == 0)) for k in range(5) for j in range(6)], to)
    # (It is fresh: it is still in its leaves.)
    hazelnut(fresh, -.62, -.10, .215, .13, "nut", 64, True)
    # They lie on the water, half in it: its edge goes across them.
    for x, tilt in [(.10, 74), (.55, 101), (.98, 66)]:
        hazelnut(dry, x, -.12, 1.43*.86-.045, .125, "nut-lit", tilt)
    # Beside it, the pot in which the dry one was planted afterwards.
    pot, up = Tinted("pot", 40), Tinted("up", 180)
    x = 1.66
    flowerpot(pot, x, -.05, 0, 1.0, 14)
    seedling(up, x, -.05, .31, .46, .15, wide=.42)
    fauna.done("sinkfloat", [p, *small, fresh, dry, pot, up])


# --- 12 ---
STRIP, STRIPS = 24, 22


def strip_place(i):
    """Three across and nine rows; the cup stands in the middle of the first three."""
    free = [(c, r) for r in range(9) for c in range(3) if not (c == 1 and r < 3)]
    c, r = free[i]
    return (-1.145+1.145*c, .80-.215*r)


def mudcup():
    """A cup of mud, and all that came up out of it, laid out in rows: twenty-two of twenty-four, and one of nine."""
    start()
    p, inside, up, spoon = Part("cup"), Part("mud"), Part("up"), Part("spoon")
    box(p, (0, 0, .02), (3.62, 2.30, .04), "cloth", .01)
    for x in (-1.72, 1.72):
        box(p, (x, 0, .0415), (.03, 2.2, .003), "cloth-line")
    for y in (-1.06, 1.06):
        box(p, (0, y, .0415), (3.5, .03, .003), "cloth-line")
    at = move(0, .68, .04)
    p.add(*lathe([(.14, 0), (.32, .03), (.36, .065), (.33, .062), (.13, .035)], 20), "china", at)
    p.add(*lathe([(.12, .04), (.17, .07), (.225, .20), (.25, .36), (.235, .36), (.21, .22)], 18, True, False), "china", at)
    p.add(*lathe([(.236, .255), (.247, .325)], 18, False, False), "china-blue", at)
    p.add(*tube([(.235, 0, .30), (.34, 0, .31), (.37, 0, .22), (.31, 0, .14), (.215, 0, .15)], .022, 6), "china", at)
    inside.add(*lathe([(.215, .27), (.226, .30), (.12, .318), (.01, .312)], 14, False), "mud", at)
    for a, r in [(.3, .1), (2.2, .14), (4.0, .12), (5.2, .06)]:
        inside.add(*ball(.035, (r*cos(a), r*sin(a), .312), (1.3, 1, .5), 6, 3), "mud-lit", at)
    # The spoon, with what was the third of three.
    bowl = move(-.62, .62, .075) @ turned(24)
    spoon.add(*lathe([(.02, -.030), (.085, -.018), (.115, .010)], 12, True, False), "tin", bowl @ Matrix.Diagonal((1.35, 1, 1, 1)))
    spoon.add(*ball(.088, (0, 0, .012), (1.35, 1, .42), 9, 4), "mud", bowl)
    spoon.add(*tube([(-.15, 0, .010), (-.30, 0, .035), (-.56, 0, .012)], [.016, .012, .020], 5), "tin", bowl)
    rng = Random(12)
    for i in range(16):
        a, r = i*2.4, .20*((i+.5)/16)**.5
        seedling(up, r*cos(a), .68+r*sin(a), .345, rng.uniform(.13, .19), rng.uniform(0, 3), small=True)
    # What has been pulled up and counted, lying on the cloth.
    def laid(q, many, seed):
        rng = Random(seed)
        for k in range(many):
            x, h, lean = .044*k, rng.uniform(.125, .165), rng.uniform(-.018, .018)
            c = ("sprout", "sprout-lit", "moss", "stem")[rng.randrange(4)]
            q.add([(x-.005, -.07, .004), (x+.005, -.07, .004), (x+lean, -.07+h*.72, .008)], [(0, 1, 2)], "stem")
            for s in (1, -1):
                top = (x+lean, -.07+h*.70, .008)
                q.add([top, (top[0]+s*.010, top[1]+h*.30, .010), (top[0]+s*.030, top[1]+h*.22, .010)] if s < 0 else [top, (top[0]+s*.030, top[1]+h*.22, .010), (top[0]+s*.010, top[1]+h*.30, .010)], [(0, 1, 2)], c)
    many, few = Part("strip-0"), Part("strip-last")
    laid(many, STRIP, 5)
    laid(few, 9, 6)
    places = [strip_place(i) for i in range(STRIPS+1)]
    few.places = [move(places[-1][0]-.506, places[-1][1], .042) @ v for v in few.places]
    measuring.done("mudcup", [p, inside, up, spoon, many, few], [], more=[("strip", [move(x-.506, y, .042) for x, y in places[:-1]])])


# --- 13 ---
SIDE = .92


def palm(p, x, z, high):
    """Drawn on a paper: a trunk that leans, with the rings of its old leaves, and leaves with a rib and a comb of narrow ones."""
    way = [(x+.16*high*(t*t-t*.4), z+.72*high*t) for t in (0, .2, .4, .6, .8, 1)]
    for k, ((ax, az), (bx, bz)) in enumerate(zip(way, way[1:])):
        w, v = high*(.055-.006*k), high*(.044-.006*k)
        flat(p, [(ax-w, az), (ax+w, az), (bx+v, bz), (bx-v, bz)], -.008-.0002*k, (.50, .40, .30) if k % 2 else (.42, .33, .25))
    tx, tz = way[-1]
    for n, (a, long) in enumerate([(-25, .46), (205, .46), (12, .55), (168, .55), (48, .50), (132, .50), (90, .36)]):
        a = radians(a)
        rib = [(tx+high*long*t*cos(a), tz+high*(long*t*sin(a)-.30*long*t*t*(1.4-abs(sin(a))))) for t in (0, .2, .4, .6, .8, 1)]
        c = [(.30, .42, .26), (.38, .50, .30), (.45, .57, .34)][n % 3]
        for k in range(1, 6):
            (ax, az), (bx, bz) = rib[k-1], rib[k]
            long_ = hypot(bx-ax, bz-az)
            ux, uz = (bx-ax)/long_, (bz-az)/long_
            wide = high*.13*(1-.13*k)
            for s in (1, -1):
                flat(p, [(ax, az), (bx, bz), (bx+ux*wide*.6-s*uz*wide, bz+uz*wide*.6+s*ux*wide-.03*high)][::s], -.012-.0003*n, c if s > 0 else fauna.lit(c, .84))


def samepages():
    """Two papers by two people. What the one has written is in the other as well."""
    start()
    papers, lines = [], []
    for i, s in enumerate((-1, 1)):
        q = Tinted(f"paper-{i}", 80)
        x = s*SIDE
        flat(q, [(x-.66, .02), (x+.66, .0), (x+.67, 1.78), (x-.65, 1.80)], 0, "parchment-low")
        flat(q, [(x-.64, .04), (x+.64, .02), (x+.65, 1.76), (x-.63, 1.78)], -.004, "parchment")
        if i == 0:
            # A beak of each kind, for the one; a beetle and a palm for the other.
            for k, shape in enumerate((darwin.BEAKS[0], darwin.BEAKS[2], darwin.BEAKS[3])):
                to = move(x-.42+.39*k, -.030, 1.55) @ Matrix.Diagonal((.56, .10, .56, 1)) @ move(-.22, 0, -.60)
                fauna.bust(q, to, {n: fauna.lit(c, 1.15) for n, c in fauna.BROWN.items()}, seen=(1,), many=8, n=10)
                fauna.beak(q, to @ move(*fauna.ROOT[False]) @ fauna.billed(*shape), many=6, n=6)
        else:
            # Seen from above, its head up.
            fauna.beetle(q, move(x-.30, -.008, 1.535) @ Matrix.Diagonal((.36, .08, .36, 1)) @ turned(-90, "Y") @ turned(90, "X"), fauna.BEETLES[2])
            palm(q, x+.24, 1.385, .29)
        papers.append(q)
    for k in range(5):
        z = 1.22-.255*k
        q, lit = Part(f"line-{k}"), Part(f"lit-{k}")
        rows = [[(-.52, .20), (-.26, .16), (-.04, .26), (.28, .22)], [(-.52, .30), (-.16, .18), (.08, .16), (.30, .20)], [(-.52, .12), (-.34, .34), (.06, .20), (.32, .12)], [(-.52, .40), (-.06, .14), (.14, .36)]]
        for s in (-1, 1):
            for a, w in rows[k % 4]:
                bar(q, (s*SIDE+a, z), (s*SIDE+a+w, z), .044, -.010, "inkline")
            flat(lit, [(s*SIDE-.59, z-.085), (s*SIDE+.59, z-.085), (s*SIDE+.59, z+.085), (s*SIDE-.59, z+.085)], -.007, "gilt")
        bar(lit, (-SIDE+.59, z), (SIDE-.59, z), .034, -.012, "gilt")
        lines += [q, lit]
    fauna.done("samepages", [], pictures=[*papers, *lines])


def lettermap():
    """A chart from Europe to Australia, and the way of a letter from the islands of spice to England."""
    start()

    def at(east, north):
        return (-1.62+3.24*(east+22)/176, .86+(north-8)*.0188)
    p = Part("chart")
    flat(p, [(-1.72, .0), (1.72, .0), (1.72, 1.90), (-1.72, 1.90)], .0, "chart-edge")
    flat(p, [(-1.67, .05), (1.67, .05), (1.67, 1.85), (-1.67, 1.85)], -.004, "chart-sea")
    lands = [
        # Africa; Europe and Asia; India; what lies to the south-east of it; Arabia.
        [(-6, 35), (-17, 21), (-17, 14), (-8, 4), (8, 4), (10, -2), (13, -13), (18, -34), (26, -34), (34, -24), (40, -14), (40, -4), (51, 12), (43, 11), (37, 20), (33, 30), (20, 31), (10, 37)],
        [(-9, 38), (-9, 43), (-1, 44), (-2, 48), (3, 51), (8, 54), (12, 56), (20, 55), (28, 60), (60, 60), (152, 60), (150, 59), (140, 54), (135, 44), (127, 39), (122, 40), (121, 31), (117, 23), (108, 21), (92, 22), (80, 28), (68, 25), (57, 26), (48, 30), (36, 36), (27, 37), (26, 40), (20, 41), (17, 40), (12, 44), (3, 43), (0, 39), (-5, 36)],
        [(68, 25), (80, 28), (90, 22), (80, 14), (78, 8), (74, 14), (72, 21)],
        [(92, 22), (108, 21), (109, 12), (105, 9), (100, 13), (103, 2), (101, 3), (98, 10), (97, 17)],
        [(35, 29), (48, 30), (56, 26), (59, 22), (52, 16), (44, 13), (39, 21)],
        [(114, -22), (114, -34), (124, -33), (138, -34), (147, -38), (153, -29), (146, -19), (142, -11), (140, -17), (136, -12), (129, -15), (122, -18)],
        [(95, 5), (105, -5), (103, -5), (97, 1)], [(105, -6), (114, -7), (114, -9), (106, -7)], [(109, 1), (117, 6), (119, 1), (115, -4), (110, -2)],
        [(119, 0), (125, 1), (122, -1), (122, -5), (120, -4)], [(131, -1), (141, -3), (147, -7), (143, -9), (138, -8), (134, -4)],
        [(130, 31), (131, 34), (140, 36), (142, 43), (145, 43), (141, 36), (136, 33)], [(121, 18), (125, 12), (126, 7), (122, 8), (120, 15)], [(44, -16), (50, -15), (47, -25), (44, -23)],
        [(-5, 50), (1, 51), (1, 53), (-2, 56), (-5, 58), (-5, 55), (-3, 53)], [(-10, 52), (-6, 52), (-6, 55), (-9, 54)],
    ]
    for k, land in enumerate(lands):
        places = [(x, max(z, .06)) for x, z in (at(e, n) for e, n in land)]
        turn = sum(a[0]*b[1]-b[0]*a[1] for a, b in zip(places, places[1:]+places[:1]))
        flat(p, places if turn > 0 else places[::-1], -.010-.0002*k, "chart-land")
    way = [(127.4, .8), (118, -2), (106, -4), (104, 1), (96, 6), (80, 5), (62, 11), (50, 12.5), (43, 12.5), (37, 21), (32.6, 29.5), (32, 32), (24, 34), (12, 37), (0, 37), (-7, 36), (-10, 42), (-7, 48), (.0, 51.3)]
    places = [at(e, n) for e, n in way]
    long = [0]
    for a, b in zip(places, places[1:]):
        long.append(long[-1]+((a[0]-b[0])**2+(a[1]-b[1])**2)**.5)
    dots = 36
    parts = [Part(f"dots-{i}") for i in range(6)]
    for i in range(dots):
        s = long[-1]*i/(dots-1)
        k = next((j for j in range(len(long)-1) if s <= long[j+1]+1e-9), len(long)-2)
        t = (s-long[k])/(long[k+1]-long[k])
        x, z = [u+(v-u)*t for u, v in zip(places[k], places[k+1])]
        disc(parts[i//6], x, z, .017, -.020, "path", 7)
    ends = Part("ends")
    for x, z in (places[0], places[-1]):
        disc(ends, x, z, .046, -.018, "eyewhite", 14)
        disc(ends, x, z, .030, -.022, "path", 12)
    letter = Part("letter")
    x, z = places[0]
    z += .13
    flat(letter, [(x-.13, z-.085), (x+.13, z-.085), (x+.13, z+.085), (x-.13, z+.085)], -.040, "bark")
    flat(letter, [(x-.12, z-.075), (x+.12, z-.075), (x+.12, z+.075), (x-.12, z+.075)], -.043, "blank")
    stroke(letter, [(x-.12, z+.075), (x, z-.005), (x+.12, z+.075)], .014, -.046, "bark")
    disc(letter, x, z-.008, .024, -.049, "path", 10)
    measuring.done("lettermap", [], [p, ends, *parts, letter])


# --- 14 ---
def hardbook():
    """A thick book. In the middle of it is a chapter of what does not fit."""
    start()
    p, cover, leaf, notes, pins = (Part(it) for it in ("book", "cover", "leaf", "notes", "pins"))
    wide, high = 1.16, 1.70
    # It is shut at first: its back is at x = 0, and its cover opens to the left.
    box(p, (wide/2, .16, high/2), (wide, .03, high), "cloth-green")
    box(p, (wide/2+.02, .075, high/2), (wide-.09, .15, high-.07), "leafpage")
    for k in range(5):
        rod(p, (wide-.024, .012+.030*k, .05), (wide-.024, .012+.030*k, high-.05), .004, "page-edge", 3)
    box(p, (-.012, .08, high/2), (.045, .19, high), "cloth-green")
    box(cover, (wide/2, -.016, high/2), (wide, .028, high), "cloth-green")
    for z in (.10, high-.10):
        box(cover, (wide/2, -.032, z), (wide-.14, .006, .018), "gilt")
    for x in (.07, wide-.07):
        box(cover, (x, -.032, high/2), (.018, .006, high-.20), "gilt")
    for k, w in enumerate((.62, .78, .50)):
        box(cover, (wide/2, -.033, 1.18-.13*k), (w, .006, .050), "gilt")
    box(cover, (wide/2, .0, high/2), (wide-.10, .006, high-.12), "leafpage")
    # The first pages, that go over with it: they tell of what fits.
    leaf.add([(.02, -.001, .05), (wide-.06, -.001, .05), (wide-.06, -.001, high-.05), (.02, -.001, high-.05)], [(0, 1, 2, 3)], "leafpage")
    leaf.add([(.02, .001, .05), (wide-.06, .001, .05), (wide-.06, .001, high-.05), (.02, .001, high-.05)], [(3, 2, 1, 0)], "leafpage")
    for k in range(8):
        z = 1.44-.16*k
        bar(leaf, (.14, z), (wide-.16-.1*(k % 3 == 1), z), .026, -.004, "fits")
        leaf.add([(.14, .004, z-.013), (wide-.18, .004, z-.013), (wide-.18, .004, z+.013), (.14, .004, z+.013)], [(3, 2, 1, 0)], "ruled")
    # Those that are spoken of have pictures; one more has only words.
    big = 1.28
    for k, sign in enumerate(["grass", "bottle", "teacup", 1]):
        x, z = (.33+.53*(k % 2))/big, (1.22-.56*(k//2))/big
        card(notes, x, z, -.0006, "misfit", "misfit-deep", sign)
        disc(pins, x-.170, z+.120, .028, -.020, "tin-deep", 10)
        disc(pins, x-.178, z+.128, .010, -.022, "eyewhite", 6)
    for q in (notes, pins):
        q.places = [Matrix.Diagonal((big, 1, big, 1)) @ Vector(v) for v in q.places]
    measuring.done("hardbook", [p, cover], [leaf, notes, pins])


def fish(p, x, z, clear):
    """The same fish as each of them sees it: only that it is dark there, its shape, or all of it."""
    disc(p, x, z, .245, -.008, "shelf-deep", 20)
    disc(p, x, z, .225, -.010, "sky-low", 20)
    if clear == 0:
        disc(p, x, z, .185, -.012, "sky", 14, .80)
        disc(p, x, z, .135, -.014, "tin", 12, .80)
        return
    of, dim = ("tin", "tin") if clear == 1 else ("coral", "misfit-deep")
    disc(p, x+.03, z, .125, -.012, of, 9 if clear == 1 else 18, .60)
    flat(p, [(x-.07, z), (x-.185, z+.085), (x-.155, z), (x-.185, z-.085)], -.013, dim)
    if clear == 2:
        flat(p, [(x-.03, z+.062), (x+.07, z+.062), (x+.0, z+.130)], -.013, dim)
        for k in (-.03, .025):
            bar(p, (x+k, z-.055), (x+k, z+.055), .013, -.014, dim)
        disc(p, x+.095, z+.014, .023, -.014, "eyewhite", 8)
        disc(p, x+.100, z+.014, .012, -.016, "inkline", 6)


def eyesteps():
    """A limpet, a nautilus and an octopus side by side, none above another; over each, a fish as it may look to it."""
    start()
    stand, eyes = Part("stand"), []
    high = .12
    for i in range(3):
        x = -1.12+1.12*i
        q = Part(f"eye-{i}")
        if i == 0:
            # Its shell like a hat, and under the edge a head whose eyes are two specks.
            flat(q, [(x-.10, high), (x+.36, high), (x+.40, high+.050), (x+.34, high+.085), (x-.10, high+.070)], -.004, "breast")
            stroke(q, [(x+.33, high+.075), (x+.385, high+.130), (x+.43, high+.145)], .022, -.004, "breast")
            flat(q, [(x-.34, high+.035), (x+.28, high+.035), (x+.05, high+.36), (x-.02, high+.38)], -.008, "shell-lit")
            for a in (-.24, -.12, .02, .15):
                flat(q, [(x+a-.022, high+.035), (x+a+.022, high+.035), (x+.015+a*.10, high+.33)], -.012, "shell")
            at, r = (x+.350, high+.062), .016
            disc(q, *at, r, -.012, "soot", 8)
        elif i == 1:
            # Rolled up, with stripes; an eye that is a mere hole, and arms.
            for k, (dz, long) in enumerate([(.0, .20), (.045, .26), (.09, .27), (.135, .22)]):
                stroke(q, [(x+.12, high+.075+dz), (x+.12+long*.6, high+.055+dz*1.05), (x+.12+long, high+.075+dz*.9)], .030, -.004-.0005*k, "breast")
            disc(q, x-.10, high+.235, .230, -.008, "throat", 20)
            for a in (100, 135, 170, 205, 240):
                w0, w1 = a*pi/180, (a+17)*pi/180
                flat(q, [(x-.10+.075*cos(w0), high+.235+.075*sin(w0)), (x-.10+.228*cos(w0), high+.235+.228*sin(w0)), (x-.10+.228*cos(w1), high+.235+.228*sin(w1)), (x-.10+.085*cos(w1), high+.235+.085*sin(w1))], -.012, "rufous")
            flat(q, [(x+.0, high+.055), (x+.15, high+.050), (x+.19, high+.150), (x+.13, high+.290), (x+.0, high+.270)], -.014, "breast")
            at, r = (x+.085, high+.185), .055
            disc(q, *at, r, -.018, "throat", 12)
            disc(q, *at, .020, -.020, "soot", 8)
        else:
            for k, a in enumerate((-.30, -.19, -.07, .06, .18, .29)):
                stroke(q, [(x+a*.35, high+.16), (x+a*.8, high+.07), (x+a, high+.028), (x+a*1.25, high+.05)], .050, -.004-.0005*k, "coral" if k % 2 else "misfit-deep")
            flat(q, [(x-.13, high+.10), (x+.13, high+.10), (x+.15, high+.21), (x+.17, high+.35), (x+.10, high+.45), (x-.03, high+.47), (x-.15, high+.40), (x-.18, high+.29), (x-.14, high+.20)], -.010, "coral")
            at, r = (x+.075, high+.235), .068
            disc(q, x-.075, high+.235, r, -.014, "eyewhite", 12)
            disc(q, x-.065, high+.235, .034, -.016, "soot", 9)
            disc(q, *at, r, -.014, "eyewhite", 12)
            disc(q, x+.085, high+.235, .034, -.016, "soot", 9)
        # From its eye up to what it sees.
        c = (x+(.10 if i < 2 else 0), high+.78)
        for s in (-1, 1):
            bar(q, (at[0]+r*.8*s, at[1]+r), (c[0]+.17*s, c[1]-.17), .009, -.006, "gilt")
        fish(q, *c, i)
        eyes.append(q)
    flat(stand, [(-1.68, 0), (1.68, 0), (1.68, high), (-1.68, high)], 0, "shelf-deep")
    bar(stand, (-1.68, high-.012), (1.68, high-.012), .024, -.010, "table-lit")
    measuring.done("eyesteps", [], [stand, *eyes])


# --- 15 ---
def table(p, wide=3.3, deep=1.2):
    box(p, (0, 0, .03), (wide, deep, .06), "table")
    for y in (-.30, .08, .40):
        box(p, (0, y, .0605), (wide-.1, .012, .002), "table-lit")


def footrush():
    """The foot of a woodcock with a crumb of dry earth on its shank, and the one rush that came up out of that."""
    start()
    p, foot, crumb, pot, rush, bloom, ends = Part("table"), Tinted("foot", 60), Tinted("crumb", 180), Tinted("pot", 40), Tinted("rush", 180), Tinted("bloom-0", 180), []
    table(p)
    skin, dark, claw = (.60, .53, .43), (.44, .37, .30), (.22, .19, .18)
    # It lies on its side, from its feathers on the left to its toes. The feathers: rows that lie over one another, each with a torn edge.
    line = [Vector(q) for q in [(-1.46, .06, .20), (-1.20, .05, .19), (-1.02, .03, .165), (-.90, .015, .142)]]
    m = 12
    for k in range(5):
        t0, t1 = .17*k, .17*k+.44
        at = lambda t: line[0].lerp(line[1], t*3) if t < 1/3 else line[1].lerp(line[2], t*3-1) if t < 2/3 else line[2].lerp(line[3], min(1.25, t*3-2))
        thick = lambda t: (.150*(1-smoothly(t))+.040)*(.62+.38*smoothly(t*5))
        places, tints = [], []
        for t, wide, row in ((t0, .96, 0), ((t0+t1)/2, 1.06, 1), (t1, 1.10, 2)):
            for i in range(m):
                a = 2*pi*(i+.5*k)/m
                jag = (.055 if i % 2 else -.055) if row == 2 else 0
                q, r = at(t+jag), thick(t)*wide*(1 if row < 2 or i % 2 == 0 else .92)
                places.append((q.x, q.y-r*cos(a), max(.062, q.z+r*sin(a)*.86)))
                tints.append([(.50, .37, .26), (.66, .46, .30), (.30, .22, .17) if i % 2 else (.82, .69, .50)][row] if k % 2 else [(.42, .31, .22), (.58, .41, .27), (.80, .66, .46) if i % 2 else (.36, .26, .19)][row])
        foot.add(places, [(row*m+i, (row+1)*m+i, (row+1)*m+(i+1) % m, row*m+(i+1) % m) for row in range(2) for i in range(m)]+([tuple(range(m))] if k == 0 else []), tints)

    def scaled(line, radii, each, n=7):
        """A bare stem whose skin is in rings: each second one stands out a little and is paler."""
        fine, round_ = kit.curve([Vector(q) for q in line], each), kit.curve([float(r) for r in radii], each)
        loops, _ = kit.swept(fine, round_, (0, 0, 1), n, lambda i, a: 1.05 if i % 2 else .95)
        c = [fauna.mixed(skin, dark, 0 if i % 2 else .75) for i in range(len(loops)) for _ in range(n)]
        foot.add([q for loop in loops for q in loop], [(i*n+k, i*n+(k+1) % n, (i+1)*n+(k+1) % n, (i+1)*n+k) for i in range(len(loops)-1) for k in range(n)]+[tuple(reversed(range(n))), tuple(range((len(loops)-1)*n, len(loops)*n))], c)

    scaled([(-1.00, .02, .145), (-.70, -.005, .128), (-.40, -.04, .115), (-.12, -.06, .112)], [.033, .027, .026, .036], 7)
    # Three long toes, apart from one another as they lie there, and a short one behind.
    for a, long, up in [(-30, .40, .0), (0, .47, .012), (29, .41, .0)]:
        c, q = cos(a*pi/180), sin(a*pi/180)
        spot = lambda d, z: (-.12+d*c, -.06+d*q*(1-.12*d/long), z+up)
        scaled([spot(0, .108), spot(long*.30, .105), spot(long*.62, .096), spot(long, .082)], [.030, .024, .022, .016], 3, 6)
        foot.add(*tube([spot(long*.97, .084), spot(long+.045, .088), spot(long+.095, .066)], [.017, .012, .002], 5), claw)
    scaled([(-.14, -.06, .112), (-.20, -.115, .120), (-.245, -.150, .100)], [.022, .018, .012], 3, 6)
    foot.add(*tube([(-.238, -.145, .102), (-.275, -.168, .100), (-.300, -.180, .082)], [.011, .008, .002], 4), claw)
    # The dry earth on it: one crumb, and what has come off that and still sticks there.
    for (x, y, z), r, c, seed, n, m in [((-.52, -.062, .150), .050, (.40, .30, .22), 5, 10, 6), ((-.462, -.082, .134), .032, (.50, .39, .28), 8, 8, 5), ((-.565, -.050, .128), .026, (.46, .35, .25), 11, 7, 4), ((-.50, -.095, .118), .020, (.36, .27, .20), 14, 6, 4)]:
        rng = Random(seed)
        shape, faces = ball(r, scale=(1.25, 1, .86), n=n, m=m)
        shape = [(x+a*w, y+b*w, z+c_*w) for a, b, c_ in shape for w in [1+rng.uniform(-.16, .16)]]
        crumb.add(shape, faces, [fauna.lit(c, rng.uniform(.84, 1.16)) for _ in shape])
    x, y = 1.12, -.08
    flowerpot(pot, x, y, .06, 1.04, 16)
    # Thin stems that fork, with a small flower where they do.
    foot_ = .37
    stems = [([(x, y, foot_), (x-.018, y, .66), (x+.004, y, .96), (x+.052, y, 1.17)], .0095), ([(x, y, foot_), (x+.045, y-.01, .58), (x+.120, y-.02, .80), (x+.165, y-.02, .98)], .0085), ([(x-.013, y, .74), (x-.055, y, .88), (x-.115, y, 1.02)], .0065), ([(x+.085, y-.015, .70), (x+.175, y-.02, .80), (x+.250, y-.02, .86)], .0060)]
    for way, r in stems:
        rush.add(*tube(way, [r]*(len(way)-1)+[r*.6], 5), [fauna.mixed(OWN["moss-deep"], OWN["sprout"], i/(5*len(way))) for i in range(5*len(way))])
    for a, h in [(-.75, .34), (.55, .30), (.95, .22), (-.35, .40)]:
        c = [OWN["moss-deep"]]*4+[OWN["moss"]]*4+[OWN["sprout-lit"]]*4
        rush.add(*tube([(x, y, foot_), (x+h*.40*a, y-.02, foot_+h*.62), (x+h*1.10*a, y-.03, foot_+h*.92)], [.012, .009, .002], 4), c)
    for k, (at, a) in enumerate([(stems[0][0][-1], 6), (stems[1][0][-1], 24), (stems[2][0][-1], -26), (stems[3][0][-1], 48), ((x+.004, y-.012, .955), -14)]):
        ends.append(move(*at) @ turned(a, "Y") @ turned(17*k, "Y") @ Matrix.Scale((1.0, .92, .84, .80, .72)[k], 4))
    # One of its small flowers: six leaves as narrow as grass, three of them longer, green along their middle; and yellow in the middle.
    for j in range(6):
        w, r = 2*pi*j/6, .074 if j % 2 else .060
        rib = (.62, .72, .44)
        spots = [(0, -.004, 0), (.028*cos(w-.42), -.010, .028*sin(w-.42)), (.050*cos(w-.13), -.011, .050*sin(w-.13)), (r*cos(w), -.004, r*sin(w)), (.050*cos(w+.13), -.011, .050*sin(w+.13)), (.028*cos(w+.42), -.010, .028*sin(w+.42)), (.030*cos(w), -.016, .030*sin(w))]
        both(bloom, spots, [(0, 1, 6), (1, 2, 6), (2, 3, 6), (3, 4, 6), (4, 5, 6), (5, 0, 6)], [rib, OWN["petal"], OWN["petal"], (.84, .82, .62), OWN["petal"], OWN["petal"], rib])
    bloom.add(*ball(.014, (0, -.018, 0), n=7, m=4), OWN["gilt"])
    fauna.done("footrush", [p, foot, crumb, pot, rush, bloom], [("bloom", ends)])


# Under the glass: seven, and three times twenty-five.
FEW, MANY = 7, 25


def mudleg():
    """The leg of a bird with a ball of earth on it, beside eggs that weigh as much."""
    start()
    p, legs, eggs = (Part(it) for it in ("table", "leg", "egg-0"))
    table(p)
    z = .34
    lump_of_mud(legs, -.42, -.06, z-.01, .275, 7, 1.12, 1, 11, 7, .11)
    # What has stuck to it, and bits of straw.
    for i, (a, y, b, r) in enumerate([(-.62, -.17, .43, .12), (-.24, -.20, .27, .13), (-.48, -.22, .15, .11), (-.36, -.12, .54, .10)]):
        lump_of_mud(legs, a, y, b, r, 20+i, 1.2, .8, 8, 5, .12, "mud-lit" if i % 2 else "mud")
    for a, b, c in [((-.60, -.33, .30), (-.50, -.345, .36), (-.40, -.33, .37)), ((-.36, -.33, .46), (-.27, -.33, .43), (-.20, -.30, .36))]:
        legs.add(*tube([a, b, c], [.006, .009, .004], 4), "stem")
    # The leg, lying: from its feathers on the right to the toes on the left.
    legs.add(*tube([(1.02, .02, .40), (.62, .0, .32), (.20, -.03, .30), (-.10, -.05, .33)], [.12, .062, .036, .036], 7), "coral")
    legs.add(*tube([(1.16, .03, .42), (.98, .02, .395), (.74, .01, .335)], [.15, .165, .085], 9), "feather")
    for dy, dz in [(-.14, .06), (.0, .0), (.13, .07)]:
        legs.add(*tube([(-.66, -.06+dy, z-.02+dz), (-.90, -.06+dy*1.6, z-.04+dz), (-1.04, -.06+dy*1.9, z-.13+dz)], [.034, .028, .010], 5), "coral")
    eggs.add(*ball(.125, (0, 0, .165), (1.28, 1, 1), 10, 6), "egg")
    measuring.done("mudleg", [p, legs, eggs], [], more=[("egg", [move(x, y) for x, y in ((.62, -.40), (.90, -.36), (1.18, -.40))])])


def mudglass():
    """That earth, broken up and watered, under a bell of glass; and the one rush that a crumb from the foot of another bird gave."""
    start()
    p, dish = Part("table"), Part("dish")
    table(p)
    c = (.0, -.02)
    dish.add(*lathe([(.40, .06), (.58, .09), (.64, .17), (.60, .17), (.55, .13)], 15), "clay", move(*c))
    dish.add(*lathe([(.60, .145), (.30, .185), (.01, .195)], 11, False), "earth", move(*c))
    for a, r in [(3.7, .42), (5.2, .40)]:
        dish.add(*ball(.045, (c[0]+r*cos(a), c[1]+r*sin(a), .175), (1.3, 1, .6), 5, 3), "earth-lit")
    # A bell: only its lines are to be seen.
    r = .72
    for z0, k in [(.075, 1.0), (.97, .90)]:
        dish.add(*tube([(c[0]+r*k*cos(2*pi*i/16), c[1]+r*k*sin(2*pi*i/16), z0) for i in range(16)], .014 if z0 < .5 else .006, 3, True), "glassy")
    for a in (0, 180, 232):
        w = a*pi/180
        side = [(k*r, h) for k, h in [(1, .08), (.98, .60), (.90, .97), (.62, 1.22), (.04, 1.37)]]
        dish.add(*tube([(c[0]+q*cos(w), c[1]+q*sin(w), h) for q, h in side], [.012, .012, .012, .012, .006] if a in (0, 180) else [.004, .010, .014, .008, .003], 3), "glass-lit" if 180 < a else "glassy")
    dish.add(*ball(.062, (c[0], c[1], 1.40), n=6, m=3), "glassy")
    # What a crumb from the foot of another bird gave: one rush, that flowered.
    pot, rush, bloom, ends = Part("pot"), Part("rush"), Part("bloom-0"), []
    x, y = 1.22, -.22
    lump_of_mud(pot, x-.42, y-.10, .085, .034, 5, n=7, m=4)
    pot.add(*lathe([(.13, .06), (.18, .30)], 11), "clay", move(x, y))
    pot.add(*lathe([(.20, .28), (.20, .35), (.17, .35), (.17, .32), (.01, .325)], 11, True), "clay-deep", move(x, y))
    stem = [(x, y, .32), (x-.01, y, .62), (x+.015, y, .90), (x+.05, y, 1.10)]
    rush.add(*tube(stem, [.014, .012, .010, .004], 3), "sprout")
    for a, h in [(-.55, .34), (.62, .28)]:
        rush.add(*tube([(x, y, .32), (x+h*.45*a, y, .32+h*.6), (x+h*1.15*a, y, .32+h*.95)], [.010, .008, .003], 3), "moss")
    for k, (at, a) in enumerate([(stem[3], .1), (stem[2], -.9), ((x, y, .76), .9)]):
        tip = at if k == 0 else (at[0]+.11*sin(a), y, at[2]+.11*cos(a))
        if k:
            rush.add(*tube([at, tip], [.006, .003], 3), "sprout")
        ends.append(move(*tip) @ turned(25*k, "Y") @ Matrix.Scale(.72, 4))
    # One of its small flowers, of six leaves as narrow as grass.
    for j in range(6):
        w = 2*pi*j/6
        both(bloom, [(0, -.012, 0), (.030*cos(w-.45), -.014, .030*sin(w-.45)), (.075*cos(w), -.012, .075*sin(w)), (.030*cos(w+.45), -.014, .030*sin(w+.45))], [(0, 1, 2, 3)], "fluff")
    bloom.add(*ball(.022, (0, -.02, 0), n=5, m=2), "gilt")
    few, many = Part("few"), Part("many-0")
    rng = Random(82)
    # (Twelve are grasses, four of each twenty-five; the others have two leaves.)
    for i in range(MANY):
        a, q = i*2.39996+.7, .13+.42*((i+.5)/MANY)**.5
        x, y, h, z0 = q*cos(a), q*sin(a), rng.uniform(.17, .27), .195-.05*(q/.6)
        if i % 7 == 3:
            blade(many, x, y, z0, h*1.7, rng.uniform(0, 6))
        else:
            seedling(many, x, y, z0, h, rng.uniform(-.9, .9), small=True)
    for i in range(FEW):
        a = i*2.39996
        seedling(few, .12*(i/FEW)**.5*cos(a), .12*(i/FEW)**.5*sin(a), .193, rng.uniform(.2, .28), rng.uniform(-.9, .9), small=True)
    few.places = [move(*c) @ v for v in few.places]
    measuring.done("mudglass", [p, dish, few, many, pot, rush, bloom], [], more=[("many", [move(*c) @ turned(k) for k in (0, 128, 236)]), ("bloom", ends)])


# --- 16 ---
def solecup():
    """A pair of boots that have walked through grass, and what was on the sole of one in a clear cup."""
    start()
    table, p, clods, cup, earth, water = (Part(it) for it in ("table", "shoe-0", "clods", "cup", "earth", "water"))
    box(table, (0, 0, .03), (3.3, 1.1, .06), "table-lit", .012)
    # A pair of short boots: the one stands there as one knows them; the other lies on its side, its sole to those who watch.
    outline = [(-.09, .015), (.05, .0), (.145, .05), (.185, .16), (.175, .32), (.145, .48), (.165, .66), (.215, .84), (.215, 1.00), (.16, 1.15), (.06, 1.24), (-.05, 1.24), (-.145, 1.15), (-.19, 1.00), (-.185, .82), (-.13, .62), (-.12, .46), (-.165, .30), (-.18, .15), (-.15, .06)]
    n = len(outline)
    # (In its own frame y is along the sole and z is away from it.)
    small = Matrix.Scale(.80, 4)
    lying = move(-.98, -.40, .06+.215*.80) @ turned(14) @ turned(90, "Y") @ turned(90, "X") @ small
    standing = move(-1.62, .34, .06+.055*.80) @ turned(-6) @ Matrix(((0, 1, 0, 0), (1, 0, 0, 0), (0, 0, -1, 0), (0, 0, 0, 1))) @ small
    p.add([(x*.97, y, -.075) for x, y in outline]+[(x, y, 0.0) for x, y in outline], [(i, (i+1) % n, n+(i+1) % n, n+i) for i in range(n)], "sole-lit")
    p.add([(x, y, .0) for x, y in outline], [tuple(range(n))], "sole")
    ankle = []
    for x, y in outline:
        w = atan2((y-.62)/.62, x/.20)
        ankle.append((.165*cos(w), .27+.25*sin(w)))
    upper = [[(x*.95, y, -.07) for x, y in outline], [(x*.93, y*.97+.01, -.19) for x, y in outline], [(x*.80, y*.80+.02, -.30) for x, y in outline], [(x, y, -.44) for x, y in ankle], [(x*1.04, y+.015, -.70) for x, y in ankle]]
    p.add(*rings([list(reversed(loop)) for loop in upper], False, True), "leather")
    p.add(*rings([[(x*k, .285+(y-.27)*k, z) for x, y in reversed(ankle)] for k, z in [(1.05, -.60), (1.16, -.61), (1.16, -.70), (1.05, -.72)]], False, False), "sole")
    # Its laces.
    for k in range(3):
        z = -.455-.05*k
        p.add(*tube([(-.115, .455, z), (-.06, .515, z), (.06, .515, z), (.115, .455, z)], .013, 4), "blank")
    # Its heel, and the bars it treads with.
    m = [(x*.96, y+.01) for x, y in outline if y < .4]
    k = len(m)
    p.add([(x, y, .0) for x, y in m]+[(x, y, .055) for x, y in m], [(i, (i+1) % k, k+(i+1) % k, k+i) for i in range(k)]+[tuple(range(k, 2*k))], "sole-lit")
    for y, w, z in [(.08, .11, .058), (.17, .13, .058), (.26, .12, .058), (.60, .10, .012), (.70, .12, .012), (.80, .15, .012), (.90, .16, .012), (1.00, .16, .012), (1.10, .11, .012)]:
        p.add([(-w, y, z), (w, y, z), (w, y+.045, z), (-w, y+.045, z)], [(0, 1, 2, 3)], "sole" if z > .05 else "sole-lit")
    rng = Random(16)
    for i in range(9):
        x, y = rng.uniform(-.12, .13), [.10, .20, .31, .66, .76, .86, .95, 1.05, .56][i]
        up = .05 if y < .4 else 0
        shape, faces = ball(rng.uniform(.045, .075), (x, y, .03+up), (1.3, 1, .55), 6, 4)
        clods.add(shape, faces, "mud" if i % 3 else "mud-lit", lying)
    for i in range(5):
        x, y = rng.uniform(-.1, .1), .2+.19*i
        up = .05 if y < .4 else 0
        clods.add([(x-.008, y, .06+up), (x+.008, y, .06+up), (x+rng.uniform(-.1, .1), y+.10, .075+up)], [(0, 1, 2)], "sprout", lying)
    at = (.42, -.02)
    earth.add(*lathe([(.245, .075), (.249, .09), (.258, .16), (.18, .178), (.01, .182)], 14), "earth", move(*at))
    for a in (3.6, 4.4, 5.3):
        earth.add(*ball(.028, (at[0]+.16*cos(a), at[1]+.16*sin(a), .180), (1.3, 1, .6), 5, 3), "earth-lit")
    # A clear cup, seen through as water is from wherever one looks: its wall, its edges and where the light runs down it.
    m = 24
    wall = [(at[0]+r*cos(2*pi*i/m), at[1]+r*sin(2*pi*i/m), z0) for r, z0 in [(.258, .08), (.366, .87)] for i in range(m)]
    cup.add(wall, [(i, (i+1) % m, m+(i+1) % m, m+i) for i in range(m)], "glow-clear")
    for z0, r, w in [(.075, .262, .016), (.88, .372, .022)]:
        cup.add(*tube([(at[0]+r*cos(2*pi*i/16), at[1]+r*sin(2*pi*i/16), z0) for i in range(16)], w, 4, True), "glassy")
    for a in (215, 228, 310):
        w = a*pi/180
        cup.add(*tube([(at[0]+r*cos(w), at[1]+r*sin(w), z0) for r, z0 in [(.262, .08), (.372, .88)]], .007, 4), "glass-lit")
    # A small can to water it with.
    x = 1.25
    water.add(*lathe([(.20, .06), (.215, .08), (.19, .42), (.20, .44)], 12), "tin", move(x, .02))
    water.add([(x+.185*cos(2*pi*i/12), .02+.185*sin(2*pi*i/12), .4405) for i in range(12)], [tuple(range(12))], "tin-deep")
    water.add(*tube([(x-.17, .0, .17), (x-.36, -.04, .36), (x-.44, -.05, .50)], [.045, .028, .024], 6), "tin-deep")
    water.add(*ball(.052, (x-.455, -.055, .52), (1.0, 1, .6), 7, 4), "tin")
    water.add(*tube([(x+.10, .02, .43), (x+.24, .02, .56), (x+.34, .02, .40), (x+.20, .02, .16)], .020, 5), "tin-deep")
    measuring.done("solecup", [table, p, clods, cup, earth, water], [], more=[("shoe", [lying, standing])])
