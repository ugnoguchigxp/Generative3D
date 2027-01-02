"""One Drop: more of what is seen through the glass: a hair as thick as a thumb, the sting of a bee, a louse on a hair
(`seenclose`), and a mite of a cheese that is filled by a thousand of the smallest animals (`mitefill`).
src/props/modelled/one-drop-seen.ts says when what goes."""
from math import cos, pi, sin
from random import Random

import kit
import measuring
from kit import Part
from measuring import bar, disc, figures, flat, stroke
from onedrop_views import MID, STAY, around, begin as begun, hair, round_of, shaded, water

MADE = ("seenclose", "mitefill")


def begin():
    begun()
    kit.STUFFS.update({key: (rgb, 0.0) for key, rgb in {
        "skin-edge": (0.55, 0.36, 0.28), "skin": (0.80, 0.60, 0.49), "skin-lit": (0.90, 0.74, 0.63), "nail": (0.90, 0.76, 0.69), "nail-lit": (0.96, 0.87, 0.81), "crease": (0.64, 0.44, 0.35),
        "strand-edge": (0.20, 0.13, 0.09), "strand": (0.42, 0.28, 0.18), "strand-lit": (0.66, 0.48, 0.32),
        "horn-edge": (0.22, 0.12, 0.07), "horn": (0.52, 0.32, 0.17), "horn-lit": (0.80, 0.58, 0.33),
        "louse-edge": (0.34, 0.25, 0.18), "louse": (0.71, 0.61, 0.46), "louse-lit": (0.89, 0.82, 0.67), "blood": (0.52, 0.27, 0.21),
        "mite-edge": (0.34, 0.23, 0.16), "mite": (0.86, 0.79, 0.64), "mite-lit": (0.94, 0.90, 0.79), "mite-leg": (0.84, 0.70, 0.50), "speck": (0.20, 0.40, 0.36), "ring": (0.72, 0.30, 0.22),
    }.items()})


def strand(part, a, b, wide, y, scales=0, seed=1):
    """A hair as it looks when it is as wide as that: dark at its edges, scales all along it."""
    for k, of in ((1, "strand-edge"), (0.84, "strand"), (0.36, "strand-lit")):
        bar(part, a, b, wide*k, y-0.001*(1-k), of)
    rng = Random(seed)
    (ax, az), (bx, bz) = a, b
    dx, dz = bx-ax, bz-az
    long = (dx*dx+dz*dz)**0.5
    ux, uz = dx/long, dz/long
    for i in range(scales):
        t = (i+0.5)/scales*long
        line = []
        for k in range(5):
            s = (k/4-0.5)*0.86*wide
            lift = 0.05*wide*(1-(2*k/4-1)**2)+rng.uniform(-0.02, 0.02)*wide
            line.append((ax+ux*(t+lift)-uz*s, az+uz*(t+lift)+ux*s))
        stroke(part, line, 0.012, y-0.0015, "strand-edge")


def seenclose():
    begin()
    # A thumb, as large as it is, and beside it one hair, which then is seen through the glass.
    thumb = Part("thumb")
    half = [(0.24, -1.3), (0.24, -0.5), (0.262, -0.28), (0.25, 0.0), (0.262, 0.2), (0.24, 0.42), (0.17, 0.58), (0.07, 0.655)]
    line = half+[(-x, z) for x, z in half[::-1]]
    shaded(thumb, line, [(1, "skin-edge"), (0.955, "skin"), (0.62, "skin-lit", -0.02, 0.0)], -0.05, 0.42)
    nail = [(0.13, 0.12), (0.15, 0.3), (0.13, 0.46), (0.07, 0.55), (-0.07, 0.55), (-0.13, 0.46), (-0.15, 0.3), (-0.13, 0.12), (0, 0.07)]
    shaded(thumb, nail, [(1, "crease"), (0.92, "nail")], -0.056, 0.42)
    flat(thumb, [(0.42+0.6*x-0.02, MID+0.32+0.6*(z-0.32)) for x, z in nail], -0.058, "nail-lit")
    for z, w in ((-0.2, 0.3), (-0.25, 0.36), (-0.3, 0.3)):
        stroke(thumb, [(0.42-w/2, MID+z), (0.42, MID+z-0.02), (0.42+w/2, MID+z)], 0.011, -0.057, "crease")
    one = Part("hair")
    strand(one, (-0.42, MID-1.2), (-0.42, MID+1.2), 0.5, -0.06, 11, 3)
    # The sting of a bee: a sheath, and out of it two lancets with barbs.
    sting = Part("sting")
    shaded(sting, [(-0.2, -1.1), (0.2, -1.1), (0.215, -0.72), (0.15, -0.42), (0.085, -0.1), (0.055, 0.26), (-0.055, 0.26), (-0.085, -0.1), (-0.15, -0.42), (-0.215, -0.72)], [(1, "horn-edge"), (0.9, "horn"), (0.4, "horn-lit", -0.02, -0.06)], -0.05)
    shaded(sting, [(0.052, 0.1), (0.043, 0.42), (0.0, 0.86), (-0.043, 0.42), (-0.052, 0.1)], [(1, "horn-edge"), (0.82, "horn"), (0.4, "horn-lit", -0.004, 0.02)], -0.06)
    for i in range(8):
        z, w = 0.68-0.075*i, 0.018+0.0043*i
        for s in (-1, 1):
            line = [(s*w*0.75, MID+z+0.012), (s*(w+0.052+0.003*i), MID+z-0.052), (s*w*0.95, MID+z-0.03)]
            flat(sting, line[::-1] if s > 0 else line, -0.061, "horn-edge")
    # A louse that holds on to a hair.
    held = Part("held")
    strand(held, (-0.98, MID-0.98), (0.9, MID+1.12), 0.2, -0.04, 15, 5)
    louse, turn = Part("louse"), 0.84
    c, s = cos(turn), sin(turn)
    to = lambda pts: [(c*x-s*z, s*x+c*z) for x, z in pts]
    at = lambda x, z: (c*x-s*z, MID+s*x+c*z)
    belly = [(-0.06, 0.1), (-0.14, 0.165), (-0.21, 0.17), (-0.25, 0.205), (-0.32, 0.2), (-0.37, 0.23), (-0.44, 0.212), (-0.5, 0.225), (-0.56, 0.18), (-0.61, 0.165), (-0.66, 0.09), (-0.675, 0.03)]
    shaded(louse, to(belly+[(x, -z) for x, z in belly[::-1]]), [(1, "louse-edge"), (0.93, "louse"), (0.5, "louse-lit", -0.12, -0.13)], -0.075)
    gut = [(-0.2, 0.05), (-0.34, 0.085), (-0.5, 0.06), (-0.56, 0.0), (-0.48, -0.05), (-0.32, -0.07), (-0.2, -0.04)]
    flat(louse, [(x, MID+z) for x, z in to(gut)], -0.08, "blood")
    for k in range(5):
        x, w = -0.2-0.095*k, (0.15, 0.17, 0.185, 0.17, 0.13)[k]
        stroke(louse, [at(x, -w), at(x-0.018, 0), at(x, w)], 0.009, -0.081, "louse-edge")
    shaded(louse, to([(0.14, 0.08), (0.08, 0.135), (-0.04, 0.135), (-0.1, 0.1), (-0.1, -0.1), (-0.04, -0.135), (0.08, -0.135), (0.14, -0.08)]), [(1, "louse-edge"), (0.88, "louse"), (0.4, "louse-lit")], -0.083)
    shaded(louse, to([(0.38, 0.0), (0.345, 0.05), (0.25, 0.085), (0.15, 0.06), (0.13, 0.0), (0.15, -0.06), (0.25, -0.085), (0.345, -0.05)]), [(1, "louse-edge"), (0.86, "louse"), (0.4, "louse-lit")], -0.086)
    for z in (0.062, -0.062):
        disc(louse, *at(0.24, z), 0.014, -0.09, "louse-edge", 7)
        hair(louse, [at(0.29, z), at(0.34, 1.9*z), at(0.43, 2.2*z)], 0.02, -0.084, "louse-edge")
    legs = []
    for k, (x, out) in enumerate(((0.1, 0.13), (0.01, 0.02), (-0.06, -0.1))):
        for side, s_ in (("up", 1), ("down", -1)):
            p = Part(f"grip-{side}-{k}")
            line = [at(x, 0.1*s_), at(x+out*0.7, 0.21*s_), at(x+out*1.5, 0.245*s_), at(x+out*1.9+0.03, 0.15*s_)]
            for wide, of, y in ((0.062, "louse-edge", -0.07), (0.04, "louse", -0.0705)):
                stroke(p, line, wide, y, of)
            hair(p, [line[-1], at(x+out*2+0.05, 0.1*s_), at(x+out*1.9, 0.04*s_)], 0.034, -0.0715, "louse-edge")
            legs.append(p)
    measuring.done("seenclose", [], [water("day", "corn"), around(), thumb, one, sting, held, louse, *legs])


def mitefill():
    """The mite from above; then the smallest that swim in water, side by side in its body: a thousand and more."""
    begin()
    mite = Part("mite")
    a, b = 0.72, 0.5
    for s in (-1, 1):
        for x, out, far in ((0.5, 0.3, 0.26), (0.3, 0.12, 0.33), (-0.16, -0.14, 0.34), (-0.4, -0.28, 0.3)):
            base = 0.84*b*(1-(x/a)**2)**0.5
            line = [(x, MID+s*base), (x+0.5*out, MID+s*(base+0.55*far)), (x+out, MID+s*(base+far))]
            # (All of one piece: thin towards its foot, and that is a claw.)
            foot = lambda t: (x+t*out, MID+s*(base+t*far))
            for wides, of, y in (((0.1, 0.092, 0.078, 0.02), "mite-edge", -0.04), ((0.064, 0.058, 0.044, 0.004), "mite-leg", -0.0405)):
                points = [*line, foot(1.3 if of == "mite-edge" else 1.12)]
                for (p, q), (v, w) in zip(zip(points, points[1:]), zip(wides, wides[1:])):
                    dx, dz = q[0]-p[0], q[1]-p[1]
                    n = (dx*dx+dz*dz)**0.5
                    nx, nz = -dz/n/2, dx/n/2
                    flat(mite, [(p[0]-nx*v, p[1]-nz*v), (q[0]-nx*w, q[1]-nz*w), (q[0]+nx*w, q[1]+nz*w), (p[0]+nx*v, p[1]+nz*v)], y, of)
                for at, wide in ((points[1], wides[1]), (points[2], wides[2])):
                    disc(mite, *at, wide/2, y, of, 8)
    # Long bristles behind, and a snout with two jaws before.
    for x, z, dx, dz in ((-0.62, 0.22, -0.3, 0.2), (-0.69, 0.08, -0.36, 0.05), (-0.69, -0.08, -0.36, -0.07), (-0.62, -0.22, -0.3, -0.2), (0.05, 0.47, -0.16, 0.24), (0.05, -0.47, -0.16, -0.24)):
        hair(mite, [(x, MID+z), (x+0.55*dx, MID+z+0.75*dz), (x+dx, MID+z+dz)], 0.016, -0.045, "mite-edge")
    snout = [(0.0, -0.18), (0.15, -0.14), (0.27, -0.075), (0.33, -0.045), (0.29, 0.0), (0.33, 0.045), (0.27, 0.075), (0.15, 0.14), (0.0, 0.18)]
    shaded(mite, snout, [(1, "mite-edge"), (0.86, "mite-leg"), (0.45, "mite")], -0.05, 0.6)
    shaded(mite, [(a*x*(1+0.04*x), b*z*(1-0.1*x)) for x, z in round_of(30)], [(1, "mite-edge"), (0.95, "mite"), (0.55, "mite-lit", -0.04, 0.05)], -0.055)
    # The furrow between its fore part and its hind part.
    stroke(mite, [(0.33+0.035*(1-(k/4-1)**2), MID-0.36+0.09*k) for k in range(9)], 0.014, -0.0565, "mite-edge")
    # Lumps of seven and thirty side by side, each beside the next as honeycombs lie.
    step, r = 0.0284, 0.0116
    to = lambda i, j: (step*(i+0.5*j), step*0.8660254*j)
    lump = Part("lump-0")
    own = [(i, j) for i in range(-3, 4) for j in range(-3, 4) if abs(i+j) <= 3]
    for i, j in own:
        x, z = to(i, j)
        flat(lump, [(x-r, MID+z), (x, MID+z-0.85*r), (x+r, MID+z), (x, MID+z+0.85*r)], -0.07, "speck")
    places = sorted((to(4*m-3*n, 3*m+7*n) for m in range(-6, 7) for n in range(-6, 7)), key=lambda q: -q[0])
    # (The eight and twenty nearest to its middle: a thousand and thirty-six.)
    near = sorted(places, key=lambda q: ((q[0]+0.02)/a)**2+(q[1]/b)**2)[:28]
    places = [it for it in places if it in near]
    assert len(places)*len(own) == 1036
    lone, ring = Part("one"), Part("ring")
    disc(lone, 0.0, MID, 0.0135, -0.072, "speck", 8, 0.8)
    r = 0.062
    stroke(ring, [(r*cos(2*pi*i/20), MID+r*sin(2*pi*i/20)) for i in range(21)], 0.013, -0.072, "ring")
    # (It stands on its tail: lying, with its legs along both sides, it is taken for an eye with lashes.)
    for part, mid in ((mite, MID), (lump, MID)):
        part.places[:] = [type(q)((mid-q.z, q.y, mid+q.x)) for q in part.places]
    measuring.done("mitefill", [], [water("day", "corn"), around(), mite, lump, lone, ring], more=[("lump", [kit.Matrix.Translation((-z, 0, x)) for x, z in places])])
