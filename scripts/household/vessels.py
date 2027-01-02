"""What is turned on a wheel, blown or moulded round: jars, bottles and containers."""
import math

from kit import TAU, V, Shape, cornered, curve, ease, empty, fit, lathe, line, mix, oval, rounds, steps, turned_to


# ---- For cooking -------------------------------------------------------------------------------------------

def oil_bottle():
    """A bottle of dark glass, a cork, and the bent steel pipe that the oil comes out of."""
    root = empty("oil")
    lathe("bottle", [(curve([(0, 6), (13, 5), (24, 0.8), (27.6, 0), (30.6, 1.6), (32, 7), (32, 70), (32, 128), (30.6, 148), (24, 166), (15.8, 178), (13.4, 189), (13, 212), (15.2, 214), (15.4, 222), (13.4, 225.4), (10.6, 225), (9.8, 214), (10, 191), (12.6, 180), (21.4, 167), (27.8, 148), (29.2, 128), (29.2, 70), (29, 13), (24, 8.4), (0, 10)], 30, even=0.1), "glass-green")], 32, 4, root)
    s = Shape()
    s.spun(rounds([(0, 208), (8.8, 208), (9.7, 224), (11, 224.6, 1), (11, 233, 1.4), (0, 233)]), 14, "cork")
    pipe = line([(0, 0, 231), (0, 0, 243), (0, -1.6, 254), (0, -8, 265), (0, -18, 274)])
    s.rod(pipe, fit(pipe, 6, even=0.4), oval(lambda t: 8.4 - 2.4 * t, lambda t: 8.4 - 2.4 * t), 10, "polished", up=(1, 0, 0), ends=(False, False))
    s.rod(pipe, [1, 0.62], oval(lambda t: 4.6, lambda t: 4.6), 10, "polished", up=(1, 0, 0), ends=(False, True))
    s.object("pourer", V(0, 0, 208), root)


def pepper_mill():
    """A turned mill: the head turns on the body, a nut holds it, the mill itself is under the foot."""
    root = empty("mill")
    lathe("body", [(rounds([(0, 6), (11, 2.4), (15, 2.4), (15, 5.4), (18, 5.4)]), "tin"), (rounds([(18, 5.4), (18, 0), (25, 0, 1.6), (26.6, 6, 2), (26.6, 12, 3), (25, 15)]), "walnut-up"), (curve([(25, 15), (22.4, 24), (18, 40), (16.6, 57), (19, 75), (22.8, 89), (24, 97), (23, 100.6), (19, 101.4), (7, 101.4)], 11), "walnut-up")], 28, 4, root)
    lathe("head", [(curve([(7, 102.2), (20, 102.2), (23.4, 103.6), (24, 107), (22, 112.6), (16.4, 118.4), (15, 123.6), (18.4, 132), (21.8, 144), (19.6, 154.6), (11.6, 161.2), (0, 162.4)], 14), "walnut-up")], 28, 4, root)
    lathe("nut", [(rounds([(4.6, 160), (6, 163.4, 0.6), (6, 167, 1.6), (3, 169.4, 1.5), (0, 169.4)]), "polished")], 12, 1, root, V(0, 0, 162))


def threaded(s, r, z, rise, turns, mat):
    """The raised thread of a screw, round the upright axis."""
    way = lambda t: V(r * math.cos(t * TAU * turns), r * math.sin(t * TAU * turns), z + rise * turns * t)
    def ridge(t, k):
        out = 1.25 * (1 - abs(k - 1)) * ease(min(t, 1 - t), 0, 0.09)
        p = way(t)
        return V(p.x * (1 + out / r), p.y * (1 + out / r), p.z + (k - 1) * 1.25)
    s.grid(ridge, steps(round(20 * turns)), [0, 1, 2], mat)


def jar(ribbed):
    """A glass jar with a screwed lid. The ribbed one is round-bellied and has 24 ribs, the plain one is straight."""
    root = empty("jar")
    if ribbed:
        belly = [(38, 5.6), (47, 16), (52.6, 32), (53.6, 50), (49.6, 68), (41, 81), (35.4, 86.4)]
        inner = [(33, 86), (38.6, 79.4), (46.6, 67), (50.4, 50), (49.6, 33), (44, 18.4), (33, 9.6), (0, 8.4)]
    else:
        belly = [(38, 3.4), (39.8, 9), (40, 30), (40, 66), (38.6, 78), (35.4, 85.4)]
        inner = [(33, 85), (36, 77), (37.2, 66), (37.2, 30), (37, 13), (33, 8.6), (0, 7.6)]
    foot = [(0, 2), (27, 2), (28.6, 0, 1), (35, 0, 1.8), belly[0]]
    side = line(belly)
    s = Shape()
    parts = 8 if ribbed else 4
    s.spun(rounds(foot), 48 // parts, "glass", TAU / parts)
    def wall(t, a):
        r, z = side(t)
        swell = ease(min(t, 1 - t), 0, 0.22)
        # (Between two ribs is a sharp furrow.)
        r += (1.5 * abs(math.sin(a * 12)) ** 0.7 - 0.9) * swell if ribbed else 0
        return V(r * math.cos(a), r * math.sin(a), z)
    around = [k * TAU / 24 + d * TAU / 24 for k in range(3) for d in (0, 0.13, 0.5, 0.87)] + [TAU / 8] if ribbed else steps(12, 0, TAU / 4)
    s.grid(wall, fit(side, 9 if ribbed else 7, even=0.5), around, "glass", flip=True)
    neck = [(35.4, belly[-1][1]), (34.6, 88.6), (34.6, 106), (33.8, 107.4), (32, 107), (31.8, 92), inner[0]]
    s.spun(curve(neck, 6), 48 // parts, "glass", TAU / parts)
    s.spun(curve(inner, 9), 48 // parts, "glass", TAU / parts)
    s.many("glass", [(V(), turned_to((0, 0, 1), k * TAU / parts)) for k in range(parts)], root)
    screw = Shape()
    threaded(screw, 34.5, 95, 5, 1.6, "glass")
    screw.object("thread", parent=root)
    top = 120
    lathe("lid", [(rounds([(35.9, 107.8), (35.9, 92.4), (38.2, 92.4, 0.8), (38.2, top - 1, 2.2), (31, top, 0.8), (29.6, top - 1, 0.8), (0, top - 1)], 1), "tin"), (rounds([(0, 107.8), (35.9, 107.8)]), "tin")], 40, 4, root)


def jar_ribbed():
    jar(True)


def jar_plain():
    jar(False)


def soap_pump():
    """A bottle of washing-up soap: the bottle, the collar that is screwed on it, and the head that is pressed."""
    root = empty("soap")
    lathe("bottle", [(rounds([(0, 1.6), (24, 1.6), (26, 0, 1), (32, 0, 3), (33, 116, 14), (16, 128, 5), (14, 134)], 3), "white-plastic")], 32, 4, root)
    c = Shape()
    c.spun(rounds([(16.4, 131), (16.8, 142, 1), (9, 143.6, 1), (8.6, 148, 0.8), (4, 148)]), 24, "dark-plastic")
    c.object("collar", V(0, 0, 131), root)
    rib = Shape()
    rib.grid(lambda t, k: V((16.4, 17.3, 16.4)[int(k)], (k - 1) * 0.8, 132 + 8.6 * t), [0, 1], [0, 1, 2], "dark-plastic", flip=True)
    rib.many("rib", [(V(), turned_to((0, 0, 1), k * TAU / 24)) for k in range(24)], root)
    p = Shape()
    p.spun(rounds([(4, 146), (4, 164)]), 10, "dark-plastic")
    p.spun(rounds([(4, 164), (12.6, 164, 1), (13.2, 173.4, 3), (0, 174.6)]), 20, "dark-plastic")
    spout = line([(0, -6, 169.4), (0, -20, 169.6), (0, -33, 168.4), (0, -39, 163.4), (0, -40, 159)])
    p.rod(spout, fit(spout, 6, even=0.4), oval(lambda t: 10 - 3.4 * t, lambda t: 7 - 1.4 * t), 8, "dark-plastic", ends=(False, True))
    p.object("pump", V(0, 0, 146), root)


def measuring_cup():
    """A clear jug with a lip and an ear. Its scale is lines, and nothing to read."""
    root = empty("jug")
    out = curve([(0, 1.6), (34, 1.6), (38, 0), (42, 0.6), (44, 5), (45.4, 40), (47, 104), (46.4, 106), (45, 106), (44.2, 103), (42.8, 40), (41.4, 11), (37, 6.4), (0, 5.4)], 20, even=0.06)
    turns = [math.pi + a for a in (-math.pi, -2.7, -2.25, -1.8, -1.35, -0.95, -0.62, -0.4, -0.2, 0, 0.2, 0.4, 0.62, 0.95, 1.35, 1.8, 2.25, 2.7, math.pi)]
    turns = sorted({*turns, *[(a + b) / 2 for a, b in zip(turns, turns[1:]) if b - a > 0.3]})
    def pulled(p):
        a = math.atan2(p.y, -p.x)
        k = ease(p.z, 68, 106) * math.exp(-((a / 0.3) ** 2))
        d = V(p.x, p.y).normalized()
        return p + d * 15 * k + V(0, 0, 3 * k)
    # (The lip is drawn from both walls alike: rows at the same heights on either.)
    lip = [68, 84]
    rows = out[:1]
    for one, two in zip(out, out[1:]):
        between = [(z - one[1]) / (two[1] - one[1]) for z in (lip if two[1] > one[1] else lip[::-1]) if min(one[1], two[1]) + 3 < z < max(one[1], two[1]) - 3]
        rows += [tuple(mix(a, b, t) for a, b in zip(one, two)) for t in between] + [two]
    s = Shape()
    ids = [[s.put(V(r * math.cos(a), r * math.sin(a), z), V(nr * math.cos(a), nr * math.sin(a), nz)) for a in turns] for r, z, nr, nz in rows]
    for low, high in zip(ids, ids[1:]):
        for i in range(len(turns) - 1):
            s.face((low[i], low[i + 1], high[i + 1], high[i]), "glass")
    s.bent(pulled)
    ear = line([(44, 0, 90), (54, 0, 93), (68, 0, 90), (74, 0, 78), (72, 0, 56), (62, 0, 36), (52, 0, 30), (44, 0, 31)])
    s.rod(ear, fit(ear, 17, even=0.45), oval(13, 7), 8, "glass", up=(0, 1, 0), ends=(False, False))
    s.object("jug", parent=root)
    marks = Shape()
    for k in range(9):
        z, wide = 18 + 9 * k, 0.24 if k % 2 else 0.4
        r = mix(44.4, 46.9, (z - 10) / 95) + 0.15
        middle = -math.pi / 2
        marks.grid(lambda a, h, r=r, z=z: V(r * math.cos(a), r * math.sin(a), z + h), [middle - 0.2, middle - 0.2 + wide / 2, middle - 0.2 + wide], [-0.45, 0.45], "enamel-edge")
    marks.object("scale", parent=root)


def container():
    """A box for food with round corners: its lid, and the seal that is in the lid, come off. Another stands on it."""
    root = empty("container")
    wide, deep = 160.0, 110.0
    out = cornered(wide, deep, 18, 3)
    b = Shape()
    b.boxed(out, rounds([(-16, 0), (-9, 0, 3), (-4, 48, 0), (-1.5, 49, 0.6), (-1.5, 52), (-5.8, 52), (-10.6, 2.4, 4), (-16, 2.4)]), "clear")
    b.object("box", parent=root)
    g = Shape()
    g.boxed(out, rounds([(-8.6, 52), (-1.8, 52), (-1.8, 54), (-8.6, 54), (-8.6, 52)]), "gasket", foot=False, head=False)
    g.object("seal", V(0, 0, 52), root)
    l = Shape()
    l.boxed(out, rounds([(-1.2, 54.6), (-1.2, 47), (0, 47, 0.5), (0, 58, 2.4), (-6, 58, 1), (-8, 55.6, 0.8), (-16, 55.6)]), "blue-plastic", foot=False)
    l.flat(out(1.2)[0], 54.6, "blue-plastic", down=True)
    l.object("lid", V(0, 0, 47), root)
