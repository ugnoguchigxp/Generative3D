"""One Drop: what its people hold and have on their tables, and what they saw in the water.
The motions live in src/props/modelled/one-drop-life.ts."""
import os
import sys
from math import cos, pi, radians, sin
from random import Random

import bpy

import kit
import measuring
from kit import Part, ball, block, lathe, tube
from bees import PALETTE as OF_BEES, bee
from measuring import bar, disc, flat, move, stroke, turned
from onedrop import box, spindle, start

MADE = (
    "handlens", "silverlens", "lakephial", "vinegarphial", "cheesemite", "raindish", "sheepflock",
    "councilscope", "clothtable", "eightletters", "signedsheet", "silvermedal", "lenscabinet", "pepperbowl",
    "saltdish", "beestem",
)


def begin():
    start()
    kit.STUFFS.update({key: (rgb, 0.0) for key, rgb in {
        "alga": (0.40, 0.55, 0.30), "alga-pale": (0.62, 0.74, 0.46), "vinegar": (0.55, 0.36, 0.22),
        "fleece": (0.86, 0.82, 0.72), "fleece-deep": (0.72, 0.67, 0.56), "muzzle": (0.40, 0.34, 0.30),
        "cheese": (0.86, 0.72, 0.42), "rind": (0.66, 0.46, 0.27), "mite": (0.90, 0.85, 0.74),
        "leg": (0.70, 0.52, 0.38), "stave": (0.55, 0.40, 0.27), "stave-deep": (0.42, 0.30, 0.21),
        "pearl": (0.94, 0.93, 0.89), "delft": (0.25, 0.36, 0.55), "rainwater": (0.60, 0.71, 0.73),
        "leather": (0.44, 0.20, 0.17), "tooling": (0.80, 0.63, 0.34), "corn": (0.20, 0.17, 0.15),
        "moss": (0.36, 0.44, 0.31), "wine": (0.52, 0.22, 0.27), "box-black": (0.16, 0.15, 0.17),
        "tawny": (0.72, 0.61, 0.42), "gold-cloth": (0.78, 0.62, 0.32), "gold-fold": (0.60, 0.45, 0.22), "seal": (0.62, 0.22, 0.19), "silver": (0.90, 0.91, 0.90), "silver-deep": (0.62, 0.64, 0.65),
    }.items()})


def lying(profile, color, p, z, n=12, x=0.0):
    """Turned about a line along x: rows of (radius, x), at a height."""
    p.add(*lathe(profile, n), color, move(x, 0, z) @ turned(90, "Y"))


def silverlens():
    """The same of silver, as those were that came to London in a cabinet."""
    handlens("silverlens", "silver", "silver-deep")


def handlens(name="handlens", plate="brass", deep="gold-deep"):
    """It lies on the long edge of its plates; the lens end is to the left of whoever holds it. The eye comes from +y.
    Larger than they were, and longer: the fist that has it by its screw is as low as a chin, and hides no face."""
    begin()
    p = Part("lens")
    wide = 0.044
    mid = wide/2
    for y in (-0.0019, 0.0019):
        p.add(*block((0.074, 0.0031, wide), (0.055, y, mid), 0.001), plate)
    for s in (-1, 1):
        # The bulge round the hole, and in it the lens, no larger than a pinhead.
        spindle(p, (0.066, 0, mid), [(0.0125, 0), (0.0115, 0.0056), (0.0058, 0.0062)], deep, 14, 90*s)
        p.add(*ball(0.0052, (0.066, 0.0046*s, mid), (1, 0.8, 1), 8, 5), "mist")
        for x, z in ((0.024, 0.0065), (0.024, wide-0.0065), (0.086, 0.0065), (0.086, wide-0.0065)):
            p.add(*ball(0.0026, (x, 0.0038*s, z), (1, 0.6, 1), 6, 4), deep)
    # The long screw with its wings, the block that it moves, and the pin that holds what is looked at.
    lying([(0.0034, -0.078), (0.0034, 0.046)], "steel", p, mid, 7)
    p.places[-14:] = [type(q)((q.x, q.y-0.0098, q.z)) for q in p.places[-14:]]
    box(p, (0.022, -0.0076, mid), (0.014, 0.011, 0.019), deep, 0.001)
    box(p, (0.046, -0.0108, mid), (0.012, 0.0085, 0.012), plate, 0.001)
    p.add(*tube([(0.05, -0.0115, mid), (0.06, -0.0122, mid), (0.0655, -0.0078, mid)], [0.0019, 0.0016, 0.0004], 6), "steel")
    p.add(*ball(0.011, (-0.08, -0.0098, mid), (0.78, 0.36, 1.25), 9, 6), plate)
    measuring.done(name, [p])


def lakephial():
    """It stands; whoever carries it has it by its neck, from above."""
    begin()
    p = Part("phial")
    spindle(p, (0, 0, 0), [(0.022, 0), (0.0275, 0.005), (0.028, 0.05), (0.028, 0.086)], "alga-pale", 16)
    p.add(*lathe([(0.028, 0.086), (0.0282, 0.098), (0.02, 0.112), (0.0128, 0.12), (0.0128, 0.134), (0.0168, 0.136), (0.0168, 0.142)], 16, False, True), "mist")
    spindle(p, (0, 0, 0), [(0.0112, 0.138), (0.013, 0.158)], "pine", 10)
    for a, z, big in ((-100, 0.03, 1.1), (-62, 0.055, 0.8), (-128, 0.062, 1.2), (-85, 0.076, 0.7), (-30, 0.028, 0.9), (-160, 0.036, 0.8)):
        p.add(*ball(0.0062*big, (0.0232*cos(radians(a)), 0.0232*sin(radians(a)), z), (1.3, 1.3, 0.7), 7, 4), "alga")
    p.add(*ball(0.0042, (-0.0135, -0.0242, 0.055), (1, 0.6, 7), 6, 4), "pearl")
    measuring.done("lakephial", [p])


def vinegarphial():
    begin()
    p = Part("flask")
    spindle(p, (0, 0, 0), [(0.02, 0), (0.034, 0.008), (0.04, 0.026), (0.0365, 0.044)], "vinegar", 16)
    p.add(*lathe([(0.0365, 0.044), (0.024, 0.062), (0.0115, 0.076), (0.0105, 0.108), (0.0142, 0.11), (0.0142, 0.115)], 16, False, True), "mist")
    spindle(p, (0, 0, 0), [(0.0092, 0.112), (0.0108, 0.13)], "pine", 10)
    p.add(*ball(0.0042, (-0.018, -0.034, 0.028), (1.2, 0.6, 3.4), 6, 4), "ginger")
    # (Larger than it need be, to be seen for what it is in a hand.)
    measuring.done("vinegarphial", [measuring.smaller(p, 1.6)])


def cheesemite():
    """The mite is as long as ten of the animal in the ring before it: a thousand of those would fill it."""
    begin()
    p = Part("cheese")
    rng = Random(9)
    n, rows = 22, []
    for z, grow in ((0, 0.95), (0.05, 0.97), (0.13, 0.97), (0.17, 0.94)):
        rows.append([(0.745*grow*cos(2*pi*i/n)*(1+0.018*sin(i*3)), 0.43*grow*sin(2*pi*i/n)*(1+0.02*cos(i*2)), z) for i in range(n)])
    p.add(*kit.rings(rows), "rind")
    for i in range(14):
        x, y = rng.uniform(-0.62, 0.62), rng.uniform(-0.33, 0.33)
        if (x/0.66)**2+(y/0.36)**2 < 1:
            p.add(*ball(0.03+0.02*rng.random(), (x, y, 0.166), (1.3, 1, 0.3), 6, 3), "cheese" if i % 3 else "rind")
    m = Part("mite")
    x, z = 0.1, 0.5
    m.add(*ball(0.3, (x+0.09, 0.06, z), (1.18, 0.86, 0.86), 14, 8), "mite")
    m.add(*ball(0.17, (x-0.29, 0.06, z-0.03), (1.05, 0.95, 0.85), 12, 6), "mite")
    for s in (-1, 1):
        m.add(*ball(0.05, (x-0.46, 0.06+0.04*s, z-0.07), (1.7, 0.7, 0.8), 8, 5), "leg")
        for i, (a, out) in enumerate([(-0.33, -0.17), (-0.2, -0.05), (0.03, 0.05), (0.16, 0.16)]):
            foot = (x+a+out, 0.06+0.35*s, 0.17)
            m.add(*tube([(x+a, 0.06+0.14*s, z-0.12), (x+a+out*0.5, 0.06+0.31*s, z-0.02), (x+a+out*0.9, 0.06+0.35*s, z-0.2), foot],
                        [0.04, 0.036, 0.024, 0.012], 5), "leg")
    for i in range(7):
        a, b = i*2.4, 0.5+0.42*(i % 3)
        at = (x+0.09+0.33*cos(a)*sin(b), 0.06+0.24*sin(a)*sin(b), z+0.25*cos(b))
        m.add(*tube([at, (at[0]+0.09*cos(a)+0.07, at[1]+0.05*sin(a), at[2]+0.11), (at[0]+0.12*cos(a)+0.17, at[1]+0.07*sin(a), at[2]+0.14)],
                    [0.007, 0.005, 0.001], 3), "leg")
    small = Part("small")
    small.add(*ball(0.036, (-0.38, -0.3, 0.215), (1.4, 0.95, 0.9), 12, 7), "reed")
    small.add(*ball(0.014, (-0.385, -0.328, 0.225), (1.2, 0.5, 0.8), 7, 4), "pearl")
    small.add(*tube([(-0.38+0.115*cos(i*pi/9), -0.3, 0.215+0.115*sin(i*pi/9)) for i in range(18)], 0.009, 4, True), "sun")
    small.add(*tube([(-0.38, -0.3, 0.1), (-0.38, -0.3, 0.15)], 0.008, 6), "sun")
    measuring.done("cheesemite", [p, m, small])


def raindish():
    begin()
    p = Part("tub")
    n = 26
    for low, high, of in ((0, 0.41, None),):
        for i in range(20):
            a, b = 2*pi*i/20, 2*pi*(i+0.94)/20
            pts = [(r*cos(t), r*sin(t), z) for z, r in ((low, 0.232), (high, 0.27)) for t in (a, (a+b)/2, b)]
            p.add(pts, [(0, 1, 4, 3), (1, 2, 5, 4)], "stave" if i % 3 else "stave-deep")
    spindle(p, (0, 0, 0), [(0.224, 0), (0.26, 0.405)], "stave-deep", 20)
    for z, r in ((0.07, 0.241), (0.3, 0.262)):
        spindle(p, (0, 0, z), [(r, 0), (r+0.004, 0.003), (r+0.006, 0.028), (r, 0.031)], "iron", 16)
    dish = [(0.12, 0.405), (0.13, 0.425), (0.2, 0.44), (0.262, 0.474), (0.302, 0.524), (0.31, 0.53), (0.308, 0.535),
            (0.294, 0.528), (0.252, 0.482), (0.19, 0.452), (0.04, 0.446)]
    spindle(p, (0, 0, 0), dish, "pearl", n)
    for r, z, w in ((0.283, 0.5165, 0.008), (0.274, 0.507, 0.003)):
        p.add(*lathe([(r-w/2, z-w*0.6), (r+w/2, z+w*0.6)], n, False, False), "delft", move(0, 0, 0.0016))
    for i in range(10):
        a = 2*pi*i/10
        stroke_on(p, a)

    def water(name, z, r):
        w = Part(name)
        spindle(w, (0, 0, z), [(r, -0.004), (r, 0)], "rainwater", 26)
        for x, y, big in ((0.06, -0.07, 0.05), (-0.1, 0.03, 0.035), (-0.03, -0.14, 0.028)):
            for part in (1, 0.52):
                w.add(*lathe([(big*part-0.004, 0.001), (big*part, 0.0022)], 11, False, False), "mist", move(x, y, z))
        w.add(*ball(0.008, (0.06, -0.07, z+0.02), (0.8, 0.8, 1.4), 6, 4), "mist")
        return w
    measuring.done("raindish", [p, water("water", 0.47, 0.262), water("full", 0.504, 0.262)])


def stroke_on(p, a):
    """A little blue sprig on the outside of the dish."""
    for t, r, z, s in ((0, 0.29, 0.505, 0.012), (0.12, 0.281, 0.494, 0.008)):
        p.add(*ball(s, (r*cos(a+t), r*sin(a+t), z), (0.5, 0.5, 0.9), 5, 3), "delft", None)


def sheep(p, x, y, rng, fleece="fleece", face="muzzle", back=1):
    """It looks to -y, those who watch; `back`: -1 for one that looks the other way."""
    w = 0.2*rng.uniform(0.95, 1.06)
    p.add(*ball(1, (x, y, 0.56), (w, 0.43, 0.25), 6, 4), fleece)
    p.add(*ball(1, (x, y-0.33*back, 0.7), (w*0.68, 0.17, 0.17), 5, 3), fleece)
    p.add(*ball(1, (x, y-0.52*back, 0.74), (0.074, 0.155, 0.095), 5, 3), face)
    for s in (-1, 1):
        p.add([(x+0.05*s, y-0.4*back, 0.8), (x+0.185*s, y-0.43*back, 0.79), (x+0.05*s, y-0.46*back, 0.77)], [(0, 1, 2), (2, 1, 0)], face)
        for b in (-0.26, 0.24):
            # (Open at both ends: the one is in the body, the other on the ground.)
            p.add(*lathe([(0.034, 0), (0.034, 0.38)], 3, False, False), face, move(x+0.1*s, y+b, 0))


def written(p, text, x, y, high, of):
    """Figures that lie on the grass, to be read from above."""
    for i, one in enumerate(text):
        for line in measuring.FIGURES[one]:
            for a, b in zip(line, line[1:]):
                (ax, ay), (bx, by) = ((x+(u+0.82*i)*high, y+v*high) for u, v in (a, b))
                far = ((bx-ax)**2+(by-ay)**2)**0.5
                nx, ny = -(by-ay)/far*0.2, (bx-ax)/far*0.2
                p.add([(ax-nx, ay-ny, 0.12), (bx-nx, by-ny, 0.12), (bx+nx, by+ny, 0.12), (ax+nx, ay+ny, 0.12)], [(0, 1, 2, 3)], of)


def stepping(made, far=0.1):
    """A shape key of a row of sheep in which their feet are `far` before or behind where they stand: at 0 the two feet of
    a sheep that are across from each other are the one way and the other two the other, at 1 the other way about."""
    rest = [v.co.copy() for v in made.data.vertices]
    way = []
    for p in rest:
        side = 1 if p.x > (round(p.x/0.7+4.5)-4.5)*0.7 else -1
        # (Only the feet: the legs are still where they go into the body.)
        way.append(far*side*(1 if p.y < 0 else -1) if p.z < 0.05 else 0)
    for v, p, d in zip(made.data.vertices, rest, way):
        v.co.y = p.y-d
    made.shape_key_add(name="Basis")
    key = made.shape_key_add(name="step")
    # (Till they walk they stand straight.)
    key.value = 0.5
    for point, p, d in zip(key.data, rest, way):
        point.co = (p.x, p.y+d, p.z)


def sheepflock():
    begin()
    rng = Random(600)
    row = Part("row-0")
    for i in range(10):
        sheep(row, (i-4.5)*0.7, rng.uniform(-0.12, 0.12), rng, "fleece-deep" if i in (3, 8) else "fleece")
    # (In eighths of a metre, which a file writes short. Thirty rows of twenty, two tens to a row, every other ten somewhat higher. Not mirrored: what is mirrored is lit from its wrong side.)
    places = [move((0.125 if i % 2 else -0.125)+(j-0.5)*7, -16.875+i*1.1875+0.125*((i+j) % 3-1), 0) @ kit.Matrix.Diagonal((1, 1, 1.125 if (i+j) % 2 else 1, 1))
              for i in range(30) for j in range(2)]
    # On the grass, along the first row and along one side: how many wide, and how many deep.
    front, side = Part("front"), Part("side")
    box(front, (0, -17.75, 0.05), (14.2, 0.22, 0.1), "ocher")
    box(side, (7.35, 0.4, 0.05), (0.22, 36.5, 0.1), "ocher")
    written(front, "20", -2.3, -21.4, 2.9, "ocher")
    written(side, "30", 8.3, -11, 2.9, "ocher")
    # (As measuring.done makes a model, with the step between: a shape key is of the corners that are left at last.)
    made = [it.built(80) for it in (row, front, side)]
    kit.opened(made, far=0.4, least=0.62, steps=4)
    kit.mixed(made, apart="glow-")
    stepping(made[0])
    made[0].matrix_world = places[0]
    for i, to in enumerate(places[1:], 1):
        measuring.again(f"row-{i}", made[0], to)
    # (As kit.told writes it down, but without the turning of its faces in the step: that is not to be seen.)
    bpy.ops.export_scene.gltf(filepath=os.path.join(sys.argv[sys.argv.index("--")+1], "sheepflock.glb"), export_format="GLB", export_yup=True,
                              export_vertex_color="ACTIVE", export_normals=True, export_animations=False, export_image_format="AUTO", export_morph_normal=False)
    kit.saved("sheepflock", made, "sheepflock")


def councilscope():
    begin()
    p = Part("scope")
    spindle(p, (0, 0, 0), [(0.1, 0), (0.1, 0.014), (0.085, 0.024), (0.05, 0.028)], "rosewood", 14)
    p.add(*tube([(0.075, 0.0, 0.02), (0.075, 0.0, 0.3)], 0.008, 8), "brass")
    for z in (0.09, 0.29):
        p.add(*ball(0.013, (0.075, 0, z), (1, 1, 1), 6, 4), "brass")
    # From the small lens over the pin, up to the eye of whoever sits at +y.
    foot, head = (0, -0.045, 0.105), (0, 0.095, 0.455)
    def at(t):
        return tuple(a+(b-a)*t for a, b in zip(foot, head))
    for a, b, r, of in ((0, 0.12, (0.008, 0.017), "brass"), (0.12, 0.17, (0.029, 0.029), "tooling"), (0.17, 0.52, (0.0275, 0.0275), "leather"),
                        (0.52, 0.56, (0.031, 0.031), "tooling"), (0.56, 0.88, (0.0315, 0.0325), "leather"), (0.88, 0.92, (0.036, 0.036), "tooling"),
                        (0.92, 1.0, (0.033, 0.024), "rosewood")):
        p.add(*tube([at(a), at(b)], list(r), 9), of)
    for t in (0.72,):
        p.add(*tube([at(t), at(t+0.012)], 0.0334 if t > 0.56 else 0.0288, 6), "tooling")
    p.add(*tube([(0.075, 0, 0.29), at(0.54)], 0.007, 6), "brass")
    # The thin pipes of glass: one under the lens, others in a tray.
    box(p, (0, -0.055, 0.07), (0.11, 0.05, 0.012), "brass", 0.002)
    p.add(*tube([(-0.052, -0.055, 0.082), (0.052, -0.055, 0.082)], 0.004, 6), "mist")
    box(p, (0.16, -0.12, 0.006), (0.15, 0.07, 0.012), "walnut", 0.002)
    for i in range(2):
        p.add(*tube([(0.095, -0.143+i*0.015, 0.0145), (0.225, -0.141+i*0.014, 0.0145)], 0.0028, 4), "mist")
    # A lamp, and before it the globe full of water that gathers its light.
    spindle(p, (-0.265, 0.02, 0), [(0.05, 0), (0.045, 0.012), (0.012, 0.02), (0.011, 0.11), (0.036, 0.125), (0.04, 0.15), (0.03, 0.165), (0.011, 0.172)], "brass", 9)
    p.add(*ball(0.014, (-0.265, 0.02, 0.202), (0.8, 0.8, 2.1), 7, 5), "glow-lit")
    spindle(p, (-0.155, -0.005, 0), [(0.042, 0), (0.036, 0.01), (0.009, 0.02), (0.009, 0.125), (0.02, 0.135)], "brass", 9)
    p.add(*ball(0.05, (-0.155, -0.005, 0.18), (1, 1, 1), 10, 6), "mist")
    p.add(*ball(0.012, (-0.172, -0.043, 0.2), (1, 0.5, 1.3), 7, 4), "pearl")
    def cup(name, corns):
        c = Part(name)
        spindle(c, (0.24, 0.03, 0), [(0.026, 0), (0.028, 0.006), (0.047, 0.05), (0.05, 0.066), (0.046, 0.066), (0.043, 0.05), (0.01, 0.046)], "pearl", 12)
        c.add(*lathe([(0.0478, 0.052), (0.0497, 0.06)], 12, False, False), "delft", move(0.24, 0.03, 0.0005))
        spindle(c, (0.24, 0.03, 0), [(0.0435, 0.05), (0.0445, 0.058)], "ginger" if corns else "rainwater", 12)
        if corns:
            for i in range(5):
                r = 0.034*((i+0.4)/5)**0.5
                c.add(*ball(0.0068, (0.24+r*cos(i*2.4), 0.03+r*sin(i*2.4), 0.059), n=5, m=3), "corn")
        return c
    measuring.done("councilscope", [p, cup("plain", False), cup("corns", True)])


def clothtable():
    begin()
    p = Part("cloth")
    # Rolls that lie side by side, their ends toward those who watch.
    for i, (of, deep, r, x) in enumerate([("delft", "denim", 0.062, -0.47), ("wine", "mulberry", 0.055, -0.35), ("moss", "leaf", 0.058, -0.235),
                                          ("ginger", "ocher", 0.05, -0.415), ("reed", "tidal", 0.05, -0.29)]):
        z = r if i < 3 else 0.14
        p.add(*lathe([(r, -0.35), (r, 0)], 14), of, move(x, -0.16, z) @ turned(90, "X"))
        for k in (0.7, 0.36):
            # (Laid on the end that is toward those who watch.)
            p.add(*lathe([(r*k, 0.0005), (r*k-0.006, 0.0015)], 12, False, False), deep, move(x, -0.16, z) @ turned(90, "X"))
    # A striped piece, spread out, with one yellow thread in it.
    box(p, (0.06, 0.0, 0.006), (0.4, 0.42, 0.012), "denim", 0.004)
    for i in range(7):
        box(p, (0.06, -0.18+i*0.06, 0.0125), (0.396, 0.007, 0.002), "warp")
    box(p, (0.06, -0.105, 0.0135), (0.396, 0.004, 0.002), "ocher")
    box(p, (0.05, 0.11, 0.022), (0.46, 0.024, 0.012), "pine", 0.002)
    for i in range(6):
        box(p, (-0.12+i*0.07, 0.105, 0.029), (0.002, 0.012, 0.002), "mark")
    for x, y, of in ((0.36, 0.1, "wine"), (0.44, 0.06, "delft"), (0.37, 0.005, "ocher"), (0.46, 0.15, "moss")):
        spindle(p, (x, y, 0), [(0.032, 0), (0.032, 0.005), (0.024, 0.007), (0.024, 0.043), (0.032, 0.045), (0.032, 0.05)], "pine", 10)
        spindle(p, (x, y, 0), [(0.03, 0.008), (0.03, 0.042)], of, 10)
    p.add(*tube([(0.392, 0.0, 0.028), (0.43, -0.04, 0.004), (0.47, -0.03, 0.003), (0.5, -0.09, 0.003)], 0.006, 4), "ocher")
    box(p, (0.42, -0.14, 0.006), (0.24, 0.13, 0.012), "walnut", 0.003)
    for i in range(10):
        x, y = 0.334+0.043*(i % 5), -0.17+0.06*(i//5)
        spindle(p, (x, y, 0.012), [(0.017, 0), (0.017, 0.004), (0.011, 0.0055)], ("brass", "pearl", "seal")[i % 3], 9)
    measuring.done("clothtable", [p])


def eightletters():
    """Eight sheets in two rows, each written by another hand, with another name under it, and a seal."""
    begin()
    from onedrop_desk import written
    p, rng = Part("sheets"), Random(8)
    for i in range(8):
        to = move(-0.3+0.2*(i % 4)+(0.02 if i > 3 else -0.02), (0.15 if i < 4 else -0.15)+0.012*(-1)**i, 0.004+(i % 2)*0.003) @ turned((5, -4, 3, -6, -5, 4, -3, 6)[i])
        p.add(*block((0.19, 0.27, 0.003), (0, 0, 0), 0.0008), "paper" if i % 2 else "milk", to)
        # (One writes much and close, another hardly anything.)
        rows, apart, tall = (8, 6, 9, 7, 5, 8, 7, 9)[i], (0.019, 0.024, 0.017, 0.021, 0.027, 0.0185, 0.022, 0.0165)[i], (3, 5, 2.4, 4, 6, 3, 4.4, 2.2)[i]*0.001
        for row in range(rows):
            wide = 0.15*(rng.uniform(0.9, 1) if row < rows-1 else rng.uniform(0.35, 0.7))
            n = 9
            line = [(-0.075+wide*j/n, 0.112-row*apart+tall*(0.5 if j % 2 else -0.5)*rng.uniform(0.4, 1)) for j in range(n+1)]
            p.add([(x, y+s*0.0011, 0.0018) for x, y in line for s in (-1, 1)], [(2*j, 2*j+2, 2*j+3, 2*j+1) for j in range(n)], "mark", to)
        # (Two ministers, a notary, a physician, and four more; the eighth is Petrie.)
        name, high, lean = ("Haan", "Cordes", "Boogert", "Poitevin", "Burch", "Hodenpijl", "Gordon", "Petrie")[i], (0.036, 0.028, 0.024, 0.026, 0.034, 0.021, 0.029, 0.031)[i], (0.2, 0.5, 0.1, 0.35, -0.1, 0.3, 0.55, 0.15)[i]
        written(p, name, -0.076, -0.09, high, "mark", to, 0.0022, 0.11, lean)
        p.add(*lathe([(0.0115, 0), (0.0115, 0.002), (0.007, 0.0036)], 10), "seal", to @ move(0.062-0.006*(i % 3), -0.07-0.012*(i % 2), 0.0016))
    measuring.done("eightletters", [p])


def signedsheet():
    """One sheet out of the eight, near by: lines of writing, a name that somebody has signed, and a red seal."""
    begin()
    p, rng = Part("sheet"), Random(1677)
    to = move()
    p.add(*block((0.21, 0.29, 0.003), (0, 0, 0.0015), 0.0008), "milk", to)
    for row in range(9):
        x = -0.085
        while x < (0.07 if row < 8 else -0.02):
            wide = rng.uniform(0.012, 0.034)
            wide = min(wide, 0.085-x)
            line = [(x+wide*j/3, 0.12-row*0.0185+0.0022*sin(j*2.4+row), 0.0034) for j in range(4)]
            p.add(*tube(line, 0.0008, 3), "mark", to)
            x += wide+0.007
    # The name, large and with a flourish: of the first of the two ministers.
    from onedrop_desk import laid, written
    end = written(p, "B. Haan", -0.084, -0.088, 0.044, "mark", to, 0.0036, 0.085)
    laid(p, [(end-0.012, -0.086), (end, -0.1), (-0.03, -0.107), (-0.078, -0.102)], 0.0026, "mark", to, 0.0036)
    p.add(*lathe([(0.019, 0), (0.019, 0.003), (0.0125, 0.0052), (0.012, 0.0045)], 18), "seal", to @ move(0.072, -0.112, 0.003))
    measuring.done("signedsheet", [p])


def silvermedal():
    begin()
    p = Part("gift")
    # The open box, lined, and the medal that leans in it.
    box(p, (0, 0, 0.011), (0.17, 0.15, 0.022), "box-black", 0.004)
    box(p, (0, -0.002, 0.021), (0.15, 0.13, 0.004), "velvet-navy")
    box(p, (0, 0.079, 0.064), (0.17, 0.014, 0.108), "box-black", 0.004)
    box(p, (0, 0.0715, 0.064), (0.15, 0.002, 0.09), "velvet-navy")
    lean = move(0, 0.045, 0.064) @ turned(76, "X")
    p.add(*lathe([(0.049, 0), (0.05, 0.002), (0.05, 0.005), (0.047, 0.0065), (0.044, 0.005)], 28), "silver", lean)
    # The head of a man in a long wig, from the side; dots stand for the words round it.
    face = [(0.016, 0.026), (0.0205, 0.018), (0.0195, 0.013), (0.0255, 0.006), (0.0205, 0.003), (0.0215, -0.001), (0.0205, -0.004), (0.02, -0.0095),
            (0.012, -0.013), (0.011, -0.021), (0.02, -0.029), (-0.018, -0.031), (-0.022, -0.012), (-0.02, 0.012), (-0.008, 0.027), (0.006, 0.031)]
    solid = [(x, y, z) for z in (0.0048, 0.0085) for x, y in face]
    n = len(face)
    p.add(solid, [tuple(range(n, 2*n))[::-1]]+[(i, i+n, (i+1) % n+n, (i+1) % n) for i in range(n)], "silver-deep", lean)
    for i in range(13):
        a = i*1.1
        r = 0.4+0.6*(i % 4)/3
        p.add(*ball(0.0052, (-0.009+0.0115*r*cos(a), 0.004+0.029*sin(i*0.5-3.0), 0.0088), (1, 1, 0.5), 5, 3), "silver", lean)
    for i in range(18):
        a = pi*0.8+i*pi*1.4/17-pi*0.55
        p.add(*block((0.0026, 0.0045, 0.0016), (0.0395*cos(a+pi/2), 0.0395*sin(a+pi/2), 0.0056)), "silver-deep", lean)
    # The purse of cloth-of-gold that it came in, and the sheet with the poem.
    rows = [(0.034, 0), (0.05, 0.012), (0.052, 0.034), (0.034, 0.056), (0.014, 0.066), (0.027, 0.084), (0.02, 0.086)]
    loops = [[((r*(1+0.09*cos(6*a)))*cos(a), (r*(1+0.09*cos(6*a)))*sin(a)*0.8, z) for a in (2*pi*i/18 for i in range(18))] for r, z in rows]
    p.add(*kit.rings(loops), "gold-cloth", move(-0.158, -0.02, 0))
    p.add(*lathe([(0.017, 0.062), (0.019, 0.066), (0.017, 0.07)], 12, False, False), "wine", move(-0.158, -0.02, 0))
    p.add(*tube([(-0.145, -0.03, 0.066), (-0.12, -0.055, 0.02), (-0.105, -0.075, 0.004), (-0.125, -0.1, 0.003)], 0.0025, 4), "wine")
    sheet = move(0.15, -0.01, 0.003) @ turned(-7)
    p.add(*block((0.13, 0.22, 0.003), (0, 0, 0), 0.0008), "milk", sheet)
    for row in range(9):
        p.add(*block((0.085-0.014*(row % 2), 0.0028, 0.0008), (-0.004-0.007*(row % 2), 0.084-row*0.018, 0.0017)), "mark", sheet)
    measuring.done("silvermedal", [p])


def lid(p, size, at, color, to, walls=True):
    """A block that nobody sees from below: its top, and its four sides if it has a height worth seeing."""
    (w, d, h), (x, y, z) = size, at
    around = [(x-w/2, y-d/2), (x+w/2, y-d/2), (x+w/2, y+d/2), (x-w/2, y+d/2)]
    places = [(u, v, z-h/2) for u, v in around]+[(u, v, z+h/2) for u, v in around]
    p.add(places if walls else places[4:], [(4, 5, 6, 7)]+[(i, (i+1) % 4, (i+1) % 4+4, i+4) for i in range(4)] if walls else [(0, 1, 2, 3)], color, to)


def lenscabinet():
    """What he left to the Royal Society: thirteen cases with two microscopes each, out of the five drawers of a small black cabinet."""
    begin()
    p = Part("cabinet")
    # The cabinet, black and gilded, with its lowest drawer drawn out.
    lid(p, (0.25, 0.13, 0.17), (0, 0.115, 0.093), "box-black", move(0, 0, 0))
    box(p, (0, 0.115, 0.1815), (0.266, 0.146, 0.009), "tooling", 0.002)
    lid(p, (0.254, 0.134, 0.002), (0, 0.115, 0.187), "box-black", move(0, 0, 0))
    box(p, (0, 0.115, 0.0045), (0.266, 0.146, 0.009), "tooling", 0.002)
    for i in range(5):
        out = 0.075 if i == 0 else 0
        z = 0.026+i*0.0325
        lid(p, (0.226, 0.008, 0.028), (0, 0.049-out, z), "tooling", move(0, 0, 0))
        lid(p, (0.216, 0.008, 0.021), (0, 0.0465-out, z), "box-black", move(0, 0, 0))
        p.add(*ball(0.0055, (0, 0.039-out, z), (1, 1, 1), 5, 3), "gold-deep")
        if out:
            for s in (-1, 1):
                lid(p, (0.004, out, 0.022), (0.107*s, 0.049-out/2, z), "walnut", move(0, 0, 0))
            lid(p, (0.21, out, 0), (0, 0.049-out/2, z-0.011), "walnut", move(0, 0, 0), False)
    # The cases, open, toward those who watch; in each of them two microscopes of silver.
    many = 0
    for row, (y, n) in enumerate([(-0.105, 6), (-0.2, 7)]):
        for i in range(n):
            to = move((i-(n-1)/2)*0.094, y, 0) @ turned(((i*7+row*3) % 5-2)*1.4)
            lid(p, (0.084, 0.076, 0.009), (0, 0, 0.0045), "box-black", to)
            lid(p, (0.076, 0.068, 0), (0, 0, 0.0095), "velvet-navy", to, False)
            for x in (-0.019, 0.019):
                many += 1
                lid(p, (0.03, 0.044, 0.008), (x, 0.009, 0.014), "silver-deep", to)
                p.add(*lathe([(0.0098, 0), (0.0055, 0.004)], 5, False, False), "silver", to @ move(x, 0.018, 0.018))
                p.add([(x+0.0055*cos(k*pi*0.4), 0.018+0.0055*sin(k*pi*0.4), 0.022) for k in range(5)], [tuple(range(5))], "tidal", to)
                lid(p, (0.0045, 0.034, 0), (x, -0.012, 0.0195), "gold-deep", to, False)
                lid(p, (0.017, 0.009, 0), (x, -0.028, 0.0195), "gold-deep", to, False)
    assert many == 26
    # The list, in his own hand, of what stands before each of them.
    sheet = move(0.215, 0.075, 0.002) @ turned(-9)
    lid(p, (0.13, 0.19, 0.002), (0, 0, 0), "milk", sheet)
    for row in range(10):
        lid(p, (0.1-0.022*(row % 3 == 1), 0.0026, 0), (-0.004-0.011*(row % 3 == 1), 0.074-row*0.016, 0.0014), "mark", sheet, False)
    measuring.done("lenscabinet", [p])


def pepperbowl():
    """A white bowl with a blue rim; whole black corns of pepper lie in its water, and some beside it."""
    begin()
    p, rng = Part("bowl"), Random(1676)
    spindle(p, (0, 0, 0), [(0.052, 0), (0.056, 0.008), (0.112, 0.042), (0.128, 0.074), (0.124, 0.077), (0.118, 0.074), (0.104, 0.046), (0.05, 0.02)], "milk", 24)
    p.add(*lathe([(0.1262, 0.066), (0.1285, 0.0735)], 24, False, False), "delft")
    spindle(p, (0, 0, 0), [(0.1115, 0.0585), (0.112, 0.0592)], "tawny", 24)
    corns = [(0.022*i**0.5*cos(i*2.4), 0.022*i**0.5*sin(i*2.4), 0.0575, 1) for i in range(1, 17)]
    corns += [(0.17+rng.uniform(-0.03, 0.03), 0.05*k-0.07, 0.0085, 1) for k in range(4)]
    for x, y, z, big in corns:
        points, faces = ball(0.0098*big, n=7, m=5)
        p.add([tuple(c*rng.uniform(0.86, 1.12) for c in q) for q in points], faces, "husk" if rng.random() < 0.35 else "corn", move(x, y, z))
    # The light on the water: a thin bow along the far rim, little paler than the water, thin at both its ends.
    kit.STUFFS["glint"] = ((0.80, 0.72, 0.56), 0.0)
    bow = [(radians(105+55*k/8), 0.0028*sin(pi*k/8)+0.0003) for k in range(9)]
    edges = [((0.103+side*wide)*cos(a), (0.103+side*wide)*sin(a), 0.0595) for side in (-1, 1) for a, wide in bow]
    p.add(edges, [(k, 9+k, 10+k, k+1) for k in range(8)], "glint")
    measuring.done("pepperbowl", [p])


def saltdish():
    """What he cleans his teeth with: coarse salt in a dish of Delft, a toothpick cut from a quill, and a folded cloth."""
    begin()
    p, rng = Part("dish"), Random(1683)
    spindle(p, (0, 0, 0), [(0.04, 0), (0.043, 0.007), (0.082, 0.024), (0.094, 0.044), (0.091, 0.047), (0.084, 0.044), (0.07, 0.026), (0.03, 0.014)], "milk", 24)
    for r, z in ((0.0905, 0.038), (0.085, 0.028)):
        p.add(*lathe([(r, z), (r+0.0025, z+0.005)], 24, False, False), "delft")
    # A heap of salt: a low hill, and large grains on it and beside it.
    spindle(p, (0, 0, 0), [(0.078, 0.036), (0.06, 0.048), (0.034, 0.058), (0.012, 0.0625)], "fleece", 16)
    for i in range(34):
        r, a = 0.074*((i+0.5)/34)**0.5, 2.4*i
        big = rng.uniform(0.0035, 0.0062)
        p.add(*block((big, big, big), (r*cos(a), r*sin(a), 0.0635-3.4*r*r*(1+0.1/(0.02+r))*0.62)), "pearl" if i % 3 else "milk", None)
    for x, y in ((0.105, -0.05), (0.117, -0.028), (0.098, -0.069), (0.126, -0.052)):
        p.add(*block((0.005, 0.005, 0.005), (x, y, 0.0026)), "pearl")
    # The toothpick lies before the dish; its feather is cut away and its end is a point.
    p.add(*tube([(-0.075, -0.112, 0.004), (0.02, -0.12, 0.005), (0.058, -0.123, 0.0045), (0.078, -0.1245, 0.004)], [0.0034, 0.0032, 0.0024, 0.0004], 7), "kernel")
    p.add(*tube([(-0.075, -0.112, 0.004), (-0.05, -0.114, 0.0042)], [0.0036, 0.0035], 7), "husk")
    # The cloth: three folds, one on the other, with a blue line along its hem.
    for k in range(3):
        p.add(*block((0.15-0.006*k, 0.11-0.005*k, 0.008), (-0.18+0.003*k, 0.004*k, 0.005+0.0088*k), 0.003), "pearl" if k % 2 else "fleece")
    for y in (-0.04, -0.034):
        p.add(*block((0.137, 0.0022, 0.0006), (-0.174, y+0.008, 0.0269)), "delft")
    measuring.done("saltdish", [p])


def beestem():
    """One clover among the grass, and on its flower a honeybee, both twice as large as they are."""
    begin()
    kit.STUFFS.update({key: (OF_BEES[key], 0.0) for key in ("fur", "umber", "honey", "eye", "wingtip", "vein", "linen")})
    kit.STUFFS.update({"clover": ((0.73, 0.49, 0.60), 0.0), "clover-pale": ((0.87, 0.73, 0.76), 0.0)})
    p = Part("stem")
    p.add(*tube([(0, 0, 0), (0.005, 0, 0.02), (-0.002, 0, 0.045), (0, 0, 0.07)], [0.0042, 0.004, 0.0036, 0.0034], 4), "moss")
    # Its leaves: three round leaflets at the end of a stalk, each notched at its end and with a pale bow on it.
    leaflet = [(0.001, 0), (0.014, 0.012), (0.027, 0.0125), (0.022, 0), (0.027, -0.0125), (0.014, -0.012)]
    bow = [(0.0095, 0.0075), (0.0165, 0), (0.0095, -0.0075), (0.0135, -0.009), (0.0205, 0), (0.0135, 0.009)]
    for x, y, z, a in ((0.029, -0.017, 0.03, -28), (-0.031, -0.005, 0.042, 172), (0.005, 0.033, 0.022, 80)):
        p.add(*tube([(0, 0, 0.004), (x, y, z)], [0.0024, 0.0016], 3), "moss")
        for off in (0, 120, 240):
            c, s = cos(radians(a+off)), sin(radians(a+off))
            put = lambda u, v, up: (x+u*c-v*s, y+u*s+v*c, z+0.2*u+up)
            p.add([put(u, v, 0) for u, v in leaflet], [(3, 2, 1, 0), (5, 4, 3, 0)], "alga")
            p.add([put(u, v, 0.0005) for u, v in bow], [(1, 4, 5, 0), (2, 3, 4, 1)], "alga-pale")
    # Its flower: a round head crowded with small florets, each a little longer than it is thick, pink and some paler.
    p.add(*ball(0.02, (0, 0, 0.087), (1, 1, 1), 7, 4), "clover")
    for i in range(22):
        up = 1-1.6*(i+0.5)/22
        r, a = (1-up*up)**0.5, 2.4*i
        out = kit.Vector((0, 0, 1)).rotation_difference(kit.Vector((r*cos(a), r*sin(a), up))).to_matrix().to_4x4()
        p.add(*ball(0.0075, (0, 0, 0.0205), (1, 1, 1.05), 5, 2), "clover-pale" if i % 4 == 0 else "clover", move(0, 0, 0.087) @ out)
    small = Part("bee")
    bee(small, small, detail=True, tag=False)
    small.places = [move(0.002, 0, 0.1135) @ turned(62, "Z") @ turned(14, "X") @ kit.Matrix.Scale(0.0016, 4) @ q for q in small.places]
    # (Twice as large as it is: else nobody sees that there is a bee on it.)
    for part in (p, small):
        part.places = [kit.Matrix.Scale(2, 4) @ q for q in part.places]
    measuring.done("beestem", [p, small], angle=65)
