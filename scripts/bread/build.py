"""Models of the film about bread out of the air. Z up, the viewer at -Y; what is of the laboratory and the works is in
metres, what is of the kitchen and the field in lengths of its own. Run through make.ts."""
import os
import sys
from math import cos, exp, pi, radians, sin, sqrt
from random import Random

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../stage-props"))
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../food"))
import kit
import kitchen
import baking
import drinks
import produce
import servings
import small_plates
from table_food import carob, cheese, egg
from kit import Part, ball, block, curve, lathe, rings, tube
from mathutils import Matrix
from measuring import move, turned

COLORS = {
    # kitchen
    "crust": "a3734a", "crust-deep": "7f5638", "crumb": "dccbaa", "pore": "b9a27d", "board": "8d6c50",
    "board-deep": "694f3c", "chalkline": "c9b48f", "china": "d5d0c2", "china-deep": "a9a99f",
    "rice-lit": "ebe6d8", "corn": "cba557", "potato": "b99a6b",
    "flatbread": "cfb389",
    # field
    "straw": "c2a566", "straw-deep": "9c8149", "awn": "d6c08a", "leaf": "7d8a5c", "leaf-deep": "5f6e4b",
    "root": "cdbd9b", "loam": "5b4839", "loam-deep": "46382f", "clay": "7d614a", "gravel": "93806a", "turf": "6f7850",
    "nodule": "b98a78", "bran": "a57f50", "starch": "e4dabf", "gluten": "bd9a58", "germ": "c9ad6a",
    # weather, water, desert
    "cloud": "68767f", "cloud-deep": "4c5a64", "bolt": "e6d49a", "sea": "456670", "wave": "7f9ea1", "hull": "4a4540",
    "bank": "918a68", "sail": "d3cab4", "sail-deep": "b3a88f", "desert": "b08f6b", "desert-deep": "8a6c50", "nitre": "ded8c8",
    "water": "5d8389", "algae": "6a7d4c", "algae-deep": "55673f",
    # iron, laboratory
    "steel": "8b949a", "steel-lit": "a9b1b5", "steel-deep": "5f686f", "iron": "4a5157", "inside": "2c2f33",
    "brass": "a88c58", "brass-deep": "7a653f", "copper": "996a51", "enamel": "d9d4c5", "ink": "2b2e33",
    "glass": "b9cfcd", "oak": "7a5e48", "oak-deep": "57443a",
    "concrete": "8f918d", "concrete-deep": "6e726f", "concrete-lit": "a5a6a0", "liner": "c8ced0", "liner-deep": "9aa6ab",
    "velvet": "4f4a5c", "osmium": "56626c",
    # people
    "skin": "c39c81", "coat": "444e57", "coat-b": "5a4f47", "coat-c": "66706d", "trouser": "363c43", "shirt": "d8d3c6",
    "tie": "6b3f3c", "hair": "4a3c33", "hair-grey": "77716a", "shoe": "292827", "hat": "bfa268", "apron": "77836f",
    # works, sacks, crate
    "brick": "8a5b4b", "brick-deep": "6b463c", "roof": "4b5258", "window": "c6b583", "yard": "6d6a61", "burlap": "a48d6c",
    "burlap-deep": "806c52", "salt": "e2ddcf", "crate": "6c6553", "crate-deep": "4f4a3e", "cylinder": "566058",
}
kit.STUFFS.update({k: (tuple(c / 255 for c in bytes.fromhex(v)), 0) for k, v in COLORS.items()})


def box(p, at, size, of, bevel=0.0, turn=None):
    p.add(*block(size, (0, 0, 0), bevel), of, move(*at) @ turn if turn else move(*at))


def lat(p, at, rows, of, n=16, turn=None, low=True, high=True):
    p.add(*lathe(rows, n, low, high), of, move(*at) @ turn if turn else move(*at))


def orb(p, at, r, of, scale=(1, 1, 1), n=8, m=5, turn=None):
    p.add(*ball(r, (0, 0, 0), scale, n, m), of, move(*at) @ turn if turn else move(*at))


def rod(p, line, r, of, n=6, closed=False):
    p.add(*tube(line, r, n, closed), of)


def prism(p, poly, back, front, of):
    """A shape in x and z, against the clock as it is seen, from `back` to `front` (the smaller y)."""
    p.add(*rings([[(x, back, z) for x, z in poly], [(x, front, z) for x, z in poly]]), of)


def face(p, poly, y, of):
    p.add([(x, y, z) for x, z in poly], [tuple(range(len(poly)))], of)


def spot(p, x, z, r, y, of, n=6, tall=1.0, lean=0.0):
    face(p, [(x + r * cos(2 * pi * i / n + lean), z + r * tall * sin(2 * pi * i / n + lean)) for i in range(n)], y, of)


def finish(name, *parts, far=0.09, least=0.66):
    objects = [p.built(38) for p in parts]
    kit.opened(objects, far=far, least=least, steps=4)
    kit.mixed(objects)
    kit.told(name, objects, name)


# --- kitchen ---


def loaf_edge(high):
    """The outline of a slice, against the clock: straight sides, a brow, a round top."""
    side = high * 0.66
    right = curve([(0.40, 0.0, 0), (0.455, 0.05, 0), (0.46, side * 0.55, 0), (0.455, side, 0), (0.52, side + 0.085, 0),
                   (0.475, side + (high - side) * 0.68, 0), (0.26, high * 0.985, 0), (0.0, high, 0)], 3)
    half = [(q[0], q[1]) for q in right]
    return half + [(-x, z) for x, z in reversed(half[:-1])]


def slice_of(name, at, high, seed):
    p = Part(name)
    edge = loaf_edge(high)
    mid = high * 0.5
    small = [(x * 0.915, mid + (z - mid) * 0.925) for x, z in edge]
    loops = [[(at + x, y, z) for x, z in line] for y, line in [(0.085, small), (0.066, edge), (-0.066, edge), (-0.085, small)]]
    p.add(*rings(loops[:2], False, False), "crust")
    p.add(*rings(loops[1:3], False, False), "crust-deep")
    p.add(*rings(loops[2:], False, False), "crust")
    face(p, [(at + x, z) for x, z in small], -0.085, "crumb")
    face(p, [(at + x, z) for x, z in reversed(small)], 0.085, "crumb")
    rng = Random(seed)
    # (The one that rose more has the larger holes.)
    grow = 1.0 + (high - 1.0) * 3.2
    done = []
    while len(done) < 30:
        x, z = rng.uniform(-0.36, 0.36), rng.uniform(0.09, high - 0.12)
        if any((x - a) ** 2 + (z - b) ** 2 < 0.0075 for a, b in done):
            continue
        done.append((x, z))
        spot(p, at + x, z, rng.uniform(0.009, 0.02) * grow, -0.0865, "pore", 6, rng.uniform(1.0, 1.9), rng.uniform(0, 1))
    return p


def toast():
    """Two slices of the same width and thickness: 4.0 and 4.6 millilitres to the gram, so 1 to 1.15 in height."""
    b = Part("board")
    box(b, (0, 0.02, -0.045), (3.0, 1.25, 0.09), "board", 0.02)
    for y in (-0.36, -0.12, 0.13, 0.36):
        box(b, (0, y, 0.0005), (2.9, 0.007, 0.002), "board-deep")
    for x in (-1.32, 1.32):
        lat(b, (x, 0.02, 0.0), [(0.055, 0), (0.055, 0.002)], "board-deep", 12)
    plate = Part("plate")
    lat(plate, (0, 0, 0), [(0.24, 0), (0.27, 0.015), (0.42, 0.05), (0.43, 0.06), (0.41, 0.06), (0.26, 0.028)], "china", 20)
    lat(plate, (0, 0, 0.0285), [(0.255, 0), (0.25, 0.001)], "china-deep", 20)
    orb(plate, (0, 0, 0.115), 0.2, "crust", (1.0, 0.8, 0.52), 12, 7)
    for x in (-0.08, 0.0, 0.08):
        box(plate, (x, -0.008, 0.211 - abs(x) * 0.16), (0.016, 0.17, 0.012), "crumb", 0.004, turned(24))
    finish("toast", b, slice_of("low", -0.68, 1.0, 40), slice_of("high", 0.68, 1.15, 46), plate, least=0.74)


def foods():
    """The shared plate, which can be shown empty."""
    dish = Part("dish")
    lat(dish, (0, 0, 0), [(0.24, 0), (0.27, 0.015), (0.42, 0.05), (0.43, 0.06), (0.41, 0.06), (0.26, 0.028)], "china", 18)
    lat(dish, (0, 0, 0.0285), [(0.255, 0), (0.25, 0.001)], "china-deep", 18)
    finish("foods", dish, far=0.1, least=0.74)


def meals():
    rng = Random(11)
    potato = Part("potato")
    for x, y, z, k in ((-0.13, -0.04, 0.1, 1.0), (0.12, -0.08, 0.1, 0.95), (0.0, 0.11, 0.1, 1.05), (0.0, 0.0, 0.2, 0.9)):
        orb(potato, (x, y, z), 0.115 * k, "potato", (1.2, 0.9, 0.78), 9, 6, turned(rng.uniform(0, 180)))
    egg = Part("egg")
    lat(egg, (0, 0, 0.04), [(0.27, 0), (0.25, 0.014), (0.0, 0.022)], "rice-lit", 14)
    orb(egg, (0.03, -0.02, 0.06), 0.085, "corn", (1, 1, 0.6), 12, 6)
    flat = Part("flat")
    for i in range(4):
        lat(flat, (0.01 * (-1) ** i, 0.012 * i - 0.02, 0.045 + 0.022 * i), [(0.27, 0), (0.28, 0.008), (0.26, 0.017), (0.0, 0.02)], "flatbread", 14)
    for x, y, r in ((0.08, 0.06, 0.035), (-0.1, 0.02, 0.045), (0.0, -0.12, 0.03), (0.15, -0.06, 0.025)):
        lat(flat, (x, y, 0.1305), [(r, 0), (0.0, 0.0015)], "crust", 8)
    finish("meals", potato, egg, flat, far=0.1, least=0.74)


# --- field ---


def wheat():
    p = Part("plant")

    def way(t):
        return (0.02 * sin(2.6 * t) + 0.10 * t**4, 0.03 * sin(1.7 * t), 1.74 * t)

    rod(p, [way(i / 9) for i in range(8)], [0.017, 0.016, 0.015, 0.014, 0.0135, 0.013, 0.012, 0.012], "leaf", 5)
    for z in (0.30, 0.66, 1.0):
        x, y, z = way(z / 1.74)
        orb(p, (x, y, z), 0.021, "leaf-deep", (1, 1, 0.8), 5, 3)
    for t, side, long, lift in [(0.17, 1, 0.52, 0.34), (0.37, -1, 0.62, 0.46), (0.56, 1, 0.55, 0.40)]:
        x, y, z = way(t)
        mid = [(x + side * long * u, y - 0.05 * sin(3 * u), z + lift * 1.9 * u - 1.5 * lift * u * u * 1.25) for u in [i / 6 for i in range(7)]]
        wide = [0.012, 0.03, 0.036, 0.034, 0.027, 0.016, 0.002]
        places = [q for (a, b, c), w in zip(mid, wide) for q in ((a, b - w, c + 0.006), (a, b, c - 0.008), (a, b + w, c + 0.006))]
        faces = [f for i in range(6) for f in ((3 * i, 3 * i + 3, 3 * i + 4, 3 * i + 1), (3 * i + 1, 3 * i + 4, 3 * i + 5, 3 * i + 2))]
        p.add(places, faces, "leaf")
    # The ear: spikelets to the left and to the right in turn, each of three, with awns.
    for k in range(11):
        t = 0.735 + 0.021 * k
        x, y, z = way(t)
        side = 1 if k % 2 else -1
        size = 1.0 - 0.035 * abs(k - 4)
        for turn, off in ((side * 24, side * 0.032), (side * -9, -side * 0.014)):
            to = move(x + off, y - 0.012 * (1 if turn * side < 0 else -0.6), z) @ turned(turn, "Y")
            p.add(*ball(0.034 * size, (0, 0, 0.03), (0.72, 0.72, 1.42), 6, 4), "straw" if turn * side > 0 else "straw-deep", to)
        tip = (x + side * (0.045 + 0.02 * size), y, z + 0.055)
        rod(p, [tip, (tip[0] + side * 0.035, y - 0.01, z + 0.25), (tip[0] + side * 0.085, y - 0.02, z + 0.42)], [0.0034, 0.0026, 0.001], "awn", 3)
    x, y, z = way(0.97)
    p.add(*ball(0.03, (x, y, z), (0.7, 0.7, 1.5), 6, 4), "straw")

    r = Part("roots")
    rng = Random(9)
    for a, long in [(-0.95, 0.62), (-0.55, 0.85), (-0.22, 1.02), (0.12, 1.06), (0.42, 0.9), (0.8, 0.74), (1.15, 0.5)]:
        line = []
        for i in range(8):
            u = i / 7
            line.append((sin(a) * long * u * (1 - 0.28 * u) + 0.02 * sin(9 * u + a * 5), 0.0, -cos(a * 0.8) * long * u - 0.0))
        rod(r, line, [0.016 * (1 - 0.8 * i / 7) + 0.002 for i in range(8)], "root", 4)
        for i in (2, 3, 4, 5, 6):
            for side in (-1, 1):
                x, _, z = line[i]
                b = a + side * rng.uniform(0.7, 1.15)
                s = rng.uniform(0.07, 0.15)
                rod(r, [(x, 0, z), (x + sin(b) * s, 0, z - cos(b) * s)], [0.0055, 0.0014], "root", 3)
    finish("wheat", p, r, far=0.06, least=0.7)


def grain():
    """A kernel cut through its length. Starch grains lie in what the gluten is made of."""
    p = Part("grain")

    def edge(k, n=28):
        out = []
        for i in range(n):
            a = 2 * pi * i / n
            x, z = cos(a), sin(a)
            out.append((k * (1.12 * x - 0.05 * z * z), k * 0.52 * z * (1 - 0.13 * x) - 0.035 * k * (1 if z < -0.9 else 0)))
        return out

    loops = []
    for y, k in [(0.0, 1.0), (0.18, 0.96), (0.33, 0.83), (0.43, 0.6), (0.48, 0.3)]:
        loops.append([(x, y, z) for x, z in edge(k)])
    p.add(*rings(loops[::-1], True, False), "bran")
    outer, inner = edge(1.0), edge(0.945)
    n = len(outer)
    p.add([(x, 0, z) for x, z in outer] + [(x, -0.012, z) for x, z in inner], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], "bran")
    face(p, inner, -0.012, "gluten")
    rng = Random(3)
    got = []
    tries = 0
    while len(got) < 74 and tries < 9000:
        tries += 1
        r = rng.choice([0.082, 0.068, 0.05, 0.036])
        x, z = rng.uniform(-1.0, 0.98), rng.uniform(-0.48, 0.48)
        if (x / 1.03) ** 2 + (z / 0.475) ** 2 > (1 - r * 1.55) ** 2 or x > 0.72:
            continue
        if any((x - a) ** 2 + (z - b) ** 2 < (r + c + 0.013) ** 2 for a, b, c in got):
            continue
        got.append((x, z, r))
        lat(p, (x, -0.011, z), [(r, 0), (r * 0.72, 0.013)], "starch", 8, turned(90, "X"), low=False)
    g = [(0.93 + 0.13 * cos(2 * pi * i / 12), 0.03 + 0.25 * sin(2 * pi * i / 12)) for i in range(12)]
    face(p, [(x - 0.03 * (abs(z - 0.03) / 0.25), z) for x, z in g], -0.016, "germ")
    finish("grain", p, far=0.05, least=0.76)


def wavy(x0, x1, z, by, seed, n=12):
    rng = Random(seed)
    return [(x0 + (x1 - x0) * i / n, z + (rng.uniform(-by, by) if 0 < i < n else 0)) for i in range(n + 1)]


def soil():
    p = Part("soil")
    lines = [wavy(-1.9, 1.9, 0.0, 0.02, 1), wavy(-1.9, 1.9, -0.5, 0.05, 2), wavy(-1.9, 1.9, -0.92, 0.05, 3), wavy(-1.9, 1.9, -1.3, 0.0, 4)]
    for k, of in enumerate(["loam", "clay", "gravel"]):
        prism(p, lines[k + 1] + lines[k][::-1], 0.85, -0.42, of)
    rng = Random(12)
    for _ in range(26):
        z = -rng.uniform(0.1, 1.2)
        orb(p, (rng.uniform(-1.8, 1.8), -0.42, z), rng.uniform(0.018, 0.045), "gravel" if z > -0.9 else "clay", (1.3, 0.35, 0.8), 6, 3)
    for i in range(34):
        orb(p, (rng.uniform(-1.8, 1.8), rng.uniform(-0.36, 0.78), 0.0), rng.uniform(0.035, 0.075), "loam-deep" if i % 3 else "loam", (1.3, 1.1, 0.5), 6, 3)
    b = Part("bean")
    way = lambda t: (0.06 * sin(3 * t), 0, 0.86 * t)
    rod(b, [way(i / 6) for i in range(7)], [0.021, 0.019, 0.017, 0.015, 0.012, 0.009, 0.006], "leaf-deep", 5)
    for t, side in [(0.28, 1), (0.42, -1), (0.58, 1), (0.74, -1), (0.92, 1)]:
        x, y, z = way(t)
        far = (x + side * 0.2, -0.03, z + 0.1)
        rod(b, [(x, y, z), far], [0.008, 0.006], "leaf-deep", 4)
        for lean in (-62, 0, 62):
            s = 0.15 * (1.1 - 0.4 * t)
            shape = [(0, 0), (s * 0.55, s * 0.55), (s * 0.42, s * 1.15), (0, s * 1.6), (-s * 0.42, s * 1.15), (-s * 0.55, s * 0.55)]
            b.add([(q, -0.02 * (i % 3), w) for i, (q, w) in enumerate(shape)], [(0, 1, 2, 3), (0, 3, 4, 5)], "leaf", move(*far) @ turned(side * 48 + lean, "Y"))
    for a, long in [(-0.8, 0.6), (-0.3, 0.8), (0.12, 0.92), (0.5, 0.72), (0.95, 0.52)]:
        line = [(sin(a) * long * u * (1 - 0.25 * u), 0, -cos(a * 0.8) * long * u) for u in [i / 6 for i in range(7)]]
        rod(b, line, [0.016 * (1 - 0.8 * i / 6) + 0.002 for i in range(7)], "root", 4)
        for i in (1, 2, 3, 4, 5):
            x, _, z = line[i]
            side = 1 if i % 2 else -1
            orb(b, (x + side * 0.032, -0.012, z), 0.03 - 0.002 * i, "nodule", (1, 1, 1), 6, 4)
    finish("soil", p, b, far=0.08, least=0.7)


def thunder():
    c = Part("cloud")
    rng = Random(5)
    for i in range(17):
        a = 2 * pi * i / 17
        r = rng.uniform(0.3, 0.48)
        orb(c, (1.12 * cos(a) * rng.uniform(0.45, 1), 0.42 * sin(a), 0.12 * rng.uniform(-1, 1) + 0.2 * (1 - abs(cos(a)))), r, "cloud" if i % 3 else "cloud-deep", (1.25, 1.0, 0.72), 9, 6)
    b = Part("bolt")
    prism(b, [(0.06, 0.0), (-0.12, -0.5), (0.03, -0.46), (-0.16, -1.02), (0.02, -0.96), (-0.13, -1.62), (0.2, -0.8), (0.06, -0.85), (0.24, -0.32), (0.1, -0.36), (0.26, 0.0)][::-1], 0.02, -0.02, "bolt")
    finish("thunder", c, b, far=0.2, least=0.6)


def cart():
    b = Part("body")
    box(b, (0, 0, 0.62), (1.9, 0.9, 0.07), "oak", 0.01)
    for y in (-0.45, 0.45):
        for z in (0.76, 0.9):
            box(b, (0, y, z), (1.94, 0.04, 0.07), "oak-deep")
        for x in (-0.9, -0.3, 0.3, 0.9):
            box(b, (x, y, 0.8), (0.05, 0.055, 0.36), "oak")
        rod(b, [(-0.95, y * 0.8, 0.6), (-1.6, y * 0.72, 0.68), (-2.1, y * 0.7, 0.78)], 0.03, "oak-deep", 5)
    rod(b, [(0, -0.5, 0.46), (0, 0.5, 0.46)], 0.035, "iron", 6)
    # Sheaves, their ears to the back.
    rng = Random(7)
    for k in range(9):
        y = [-0.29, 0.0, 0.29][k % 3]
        z = 0.76 + 0.24 * (k // 3)
        x = rng.uniform(-0.1, 0.1)
        lat(b, (x - 0.75, y * (1 - 0.17 * (k // 3)), z), [(0.16, 0), (0.085, 0.62), (0.085, 0.76), (0.17, 1.3), (0.1, 1.42)], "straw" if k % 2 else "straw-deep", 8, turned(90, "Y"))
        for i in range(7 if k % 3 == 2 or k > 5 else 0):
            # Ears, spread over the end of the sheaves that are seen.
            a, r = 2 * pi * i / 6, 0.16 if i < 6 else 0.02
            to = turned(90, "Y") @ turned(20 * cos(a) if i < 6 else 0, "Y") @ turned(-20 * sin(a) if i < 6 else 0, "X")
            orb(b, (x + 0.68 + 0.05 * (i % 2), y * (1 - 0.17 * (k // 3)) + r * sin(a), z - r * cos(a)), 0.05, "awn", (0.75, 0.75, 3.0), 4, 4, to)
        lat(b, (x - 0.08, y * (1 - 0.17 * (k // 3)), z), [(0.1, 0), (0.1, 0.07)], "burlap-deep", 8, turned(90, "Y"))
    w = Part("wheels")
    for y in (-0.53, 0.53):
        rod(w, [(0.46 * cos(2 * pi * i / 20), y, 0.46 * sin(2 * pi * i / 20)) for i in range(20)], 0.035, "oak-deep", 5, True)
        lat(w, (0, y + 0.06, 0), [(0.075, 0), (0.075, 0.12)], "iron", 8, turned(90, "X"))
        for i in range(10):
            a = 2 * pi * i / 10
            rod(w, [(0.05 * cos(a), y, 0.05 * sin(a)), (0.45 * cos(a), y, 0.45 * sin(a))], 0.018, "oak", 4)
    finish("cart", b, w, far=0.12)


def saltpeter():
    d = Part("desert")
    rng = Random(21)
    n = 26
    loops = []
    for z, r in [(-0.16, 1.5), (0.0, 1.62), (0.05, 1.5), (0.09, 1.1)]:
        loops.append([(r * cos(2 * pi * i / n) * (1 + 0.05 * sin(3 * 2 * pi * i / n)), 0.62 * r * sin(2 * pi * i / n), z) for i in range(n)])
    d.add(*rings(loops), "desert")
    for x, y, r, h in [(-0.85, 0.5, 0.55, 0.62), (-0.1, 0.66, 0.7, 0.86), (0.75, 0.55, 0.6, 0.55), (-1.15, 0.2, 0.3, 0.27)]:
        lat(d, (x, y, 0.02), [(r, 0), (r * 0.72, h * 0.42), (r * 0.34, h * 0.86), (r * 0.12, h)], "desert-deep", 9)
    for _ in range(24):
        orb(d, (-0.62 + rng.gauss(0, 0.2), -0.3 + rng.gauss(0, 0.13), 0.09 + rng.uniform(0, 0.12)), rng.uniform(0.05, 0.11), "nitre" if rng.random() < 0.72 else "desert", (1.2, 1, 0.8), 6, 4)
    rod(d, [(-0.35, -0.52, 0.1), (-0.12, -0.3, 0.6)], 0.017, "oak", 5)
    rod(d, [(-0.33, -0.36, 0.55), (-0.2, -0.33, 0.615), (-0.12, -0.3, 0.61), (0.02, -0.27, 0.56), (0.1, -0.25, 0.47)], [0.006, 0.02, 0.024, 0.02, 0.006], "steel", 5)
    s = Part("sacks")
    # Open sacks on their ends, what was dug to be seen in them.
    for x, y, of, k in [(0.32, -0.42, "burlap", 1.0), (0.74, -0.46, "burlap-deep", 0.94), (1.12, -0.3, "burlap", 1.0), (0.55, -0.1, "burlap-deep", 1.08), (0.94, -0.02, "burlap", 1.04)]:
        lat(s, (x, y, 0.07), [(0.13 * k, 0), (0.175 * k, 0.05), (0.185 * k, 0.2), (0.15 * k, 0.33), (0.175 * k, 0.4), (0.15 * k, 0.385)], of, 11, high=False)
        orb(s, (x, y, 0.07 + 0.36), 0.155 * k, "nitre", (1, 1, 0.55), 9, 5)
    finish("saltpeter", d, s, far=0.12)


def ship():
    s = Part("ship")
    rows = []
    for x, w, low, high in [(-1.42, 0.05, 0.2, 0.42), (-1.2, 0.17, 0.02, 0.38), (-0.7, 0.24, -0.1, 0.33), (0.1, 0.25, -0.12, 0.31), (0.85, 0.2, -0.1, 0.35), (1.25, 0.09, 0.02, 0.42), (1.5, 0.012, 0.3, 0.48)]:
        rows.append([(x, w, high), (x, w * 0.92, (low + high) / 2), (x, w * 0.35, low), (x, -w * 0.35, low), (x, -w * 0.92, (low + high) / 2), (x, -w, high)])
    s.add(*rings(rows), "hull")
    deck = [(q[0][0], q[0][1] * 0.96, q[0][2] - 0.015) for q in rows] + [(q[5][0], q[5][1] * 0.96, q[5][2] - 0.015) for q in rows][::-1]
    s.add(deck, [tuple(range(len(deck)))], "oak")
    for y in (-1, 1):
        rod(s, [(q[0][0], y * (q[0][1] * 0.95 + 0.006), q[0][2] - 0.07) for q in rows], 0.012, "sail", 4)
    box(s, (-0.95, 0, 0.41), (0.3, 0.24, 0.12), "oak-deep")
    rod(s, [(1.3, 0, 0.45), (1.98, 0, 0.62)], [0.022, 0.01], "oak-deep", 5)
    bc, bs = cos(radians(56)), sin(radians(56))
    for m, x in enumerate([-0.86, -0.08, 0.7]):
        top = [1.75, 2.05, 1.95][m]
        rod(s, [(x, 0, 0.3), (x, 0, top)], [0.024, 0.009], "oak-deep", 5)
        at = 0.56
        for k in range(4):
            h = (top - 0.62) * [0.31, 0.26, 0.23, 0.17][k]
            w0, w1 = 0.42 - 0.055 * k, 0.38 - 0.06 * k
            places, n = [], 4
            for v in range(3):
                for u in range(n + 1):
                    q = u / n * 2 - 1
                    belly = 0.12 * (1 - q * q) * (1 - (v - 0.7) ** 2 * 0.5) + 0.03
                    wide = q * (w0 + (w1 - w0) * v / 2)
                    # The yards are braced round, as with the wind on the quarter.
                    places.append((x + belly * bc - wide * bs, belly * bs + wide * bc, at + h * v / 2))
            faces = [(v * (n + 1) + u, v * (n + 1) + u + 1, (v + 1) * (n + 1) + u + 1, (v + 1) * (n + 1) + u) for v in range(2) for u in range(n)]
            s.add(places, faces, "sail" if k % 2 else "sail-deep")
            rod(s, [(x + (w1 + 0.02) * bs, -(w1 + 0.02) * bc, at + h), (x - (w1 + 0.02) * bs, (w1 + 0.02) * bc, at + h)], 0.009, "oak-deep", 4)
            at += h + 0.035
    for a, b, c in [((1.9, 0, 0.6), (0.95, 0, 0.62), (0.76, 0, 1.55)), ((1.65, 0, 0.56), (0.9, 0, 0.55), (0.74, 0, 1.15))]:
        s.add([a, b, c], [(0, 1, 2)], "sail")
    s.add([(-0.9, 0, 0.55), (-1.55, 0, 0.6), (-1.45, 0, 1.05), (-0.88, 0, 1.3)], [(0, 1, 2, 3)], "sail-deep")
    w = Part("sea")
    n = 28
    w.add(*rings([[(2.35 * k * cos(2 * pi * i / n), 1.15 * k * sin(2 * pi * i / n), z) for i in range(n)] for z, k in [(-0.3, 0.95), (-0.02, 1.0), (0.02, 0.97)]]), "sea")
    rng = Random(4)
    for _ in range(26):
        a, r = rng.uniform(0, 2 * pi), rng.uniform(0.35, 0.92)
        x, y = 2.35 * r * cos(a), 1.15 * r * sin(a)
        if abs(y) < 0.3 and abs(x) < 1.5:
            continue
        s_ = rng.uniform(0.08, 0.2)
        rod(w, [(x - s_, y, 0.02), (x, y - 0.03, 0.035), (x + s_, y, 0.02)], [0.003, 0.014, 0.003], "wave", 4)
    for y in (-1, 1):
        rod(w, [(1.35, y * 0.1, 0.03), (0.6, y * 0.3, 0.04), (-0.6, y * 0.36, 0.03), (-1.7, y * 0.3, 0.02)], [0.006, 0.02, 0.018, 0.004], "wave", 4)
    finish("ship", s, w, far=0.12)


# --- laboratory ---


def flange(p, z, r, of="steel-deep", n=18, bolts=8, thick=0.03, at=(0, 0)):
    lat(p, (*at, z), [(r, 0), (r, thick)], of, n)
    for i in range(bolts):
        a = 2 * pi * (i + 0.5) / bolts
        lat(p, (at[0] + r * 0.8 * cos(a), at[1] + r * 0.8 * sin(a), z + thick), [(r * 0.11, 0), (r * 0.11, thick * 0.5)], "brass", 6)


def bench():
    t = Part("table")
    box(t, (0, 0, 0.83), (1.9, 0.74, 0.055), "oak", 0.008)
    box(t, (0, 0, 0.76), (1.76, 0.62, 0.09), "oak-deep")
    for x in (-0.84, 0.84):
        for y in (-0.27, 0.27):
            box(t, (x, y, 0.36), (0.07, 0.07, 0.72), "oak-deep")
    top = 0.858
    r = Part("rig")
    f = Part("force")
    # A pump, a wheel to turn it; a pipe over the hot vessel; a coil in its bath.
    box(f, (-0.62, 0.03, top + 0.03), (0.34, 0.26, 0.06), "iron", 0.008)
    lat(f, (-0.62, 0.03, top + 0.06), [(0.07, 0), (0.07, 0.17), (0.05, 0.19), (0.05, 0.25)], "steel", 14)
    rod(f, [(-0.80 + 0.105 * cos(2 * pi * i / 12) * 0.0, 0.03 + 0.115 * cos(2 * pi * i / 12), top + 0.17 + 0.115 * sin(2 * pi * i / 12)) for i in range(12)], 0.011, "iron", 4, True)
    for i in range(3):
        a = pi * i / 3
        rod(f, [(-0.80, 0.03 + 0.11 * cos(a), top + 0.17 + 0.11 * sin(a)), (-0.80, 0.03 - 0.11 * cos(a), top + 0.17 - 0.11 * sin(a))], 0.007, "iron", 4)
    rod(f, [(-0.80, 0.03, top + 0.17), (-0.68, 0.03, top + 0.17)], 0.014, "steel-deep", 6)
    flange(r, top, 0.13)
    flange(r, top + 0.44, 0.115)
    lat(r, (0, 0, top + 0.47), [(0.04, 0), (0.035, 0.05), (0.018, 0.06), (0.018, 0.1)], "steel-lit", 12)
    rod(f, curve([(-0.62, 0.03, top + 0.3), (-0.6, 0.03, top + 0.52), (-0.35, 0.02, top + 0.6), (-0.08, 0, top + 0.6), (0, 0, top + 0.55)], 4), 0.011, "copper", 6)
    rod(r, curve([(0.1, 0, top + 0.05), (0.2, 0, top + 0.07), (0.27, 0.02, top + 0.2), (0.32, 0.03, top + 0.36), (0.45, 0.04, top + 0.38)], 4), 0.011, "copper", 6)
    rod(r, [(0.45 + 0.085 * cos(2 * pi * i / 8), 0.04 + 0.085 * sin(2 * pi * i / 8), top + 0.38 - 0.0075 * i) for i in range(33)], 0.0105, "copper", 4)
    rod(r, curve([(0.535, 0.04, top + 0.14), (0.61, -0.01, top + 0.16), (0.64, -0.035, top + 0.31), (0.695, -0.076, top + 0.35), (0.7, -0.08, top + 0.262)], 3), 0.0085, "copper", 5)
    for x in (0.36, 0.54):
        rod(r, [(x, 0.13, top), (x, 0.13, top + 0.42)], 0.008, "iron", 5)
    # The dial of what the gas is pressed with. (Its hand is a part of its own.)
    rod(f, [(-0.3, 0.01, top + 0.597), (-0.3, -0.02, top + 0.44)], 0.009, "copper", 5)
    lat(f, (-0.3, -0.03, top + 0.37), [(0.092, -0.022), (0.096, 0.0), (0.096, 0.02), (0.086, 0.024)], "brass", 16, turned(90, "X"))
    lat(f, (-0.3, -0.0545, top + 0.37), [(0.084, 0), (0.084, 0.001)], "enamel", 16, turned(90, "X"))
    for i in range(9):
        a = radians(225 - 270 * i / 8)
        box(f, (-0.3 + 0.068 * cos(a), -0.0565, top + 0.37 + 0.068 * sin(a)), (0.02, 0.001, 0.005), "ink", 0, turned(-(225 - 270 * i / 8), "Y"))
    hot = Part("hot")
    lat(hot, (0, 0, top + 0.03), [(0.085, 0), (0.085, 0.41)], "steel", 16)
    for z in (0.12, 0.2, 0.28):
        lat(hot, (0, 0, top + 0.03 + z), [(0.09, 0), (0.09, 0.014)], "steel-deep", 16)
    needle = Part("needle")
    prism(needle, [(-0.022, -0.004), (0.062, -0.0012), (0.062, 0.0012), (-0.022, 0.004)], -0.058, -0.0605, "tie")
    lat(needle, (0, -0.057, 0), [(0.008, 0), (0.006, 0.005)], "brass-deep", 8, turned(90, "X"))
    glass = Part("glass")
    lat(glass, (0.7, -0.08, top), [(0.055, 0), (0.055, 0.008), (0.036, 0.016), (0.036, 0.23), (0.041, 0.236)], "glass", 10, high=False)
    marks = Part("marks")
    for i in range(9):
        box(marks, (0.7, -0.1165, top + 0.045 + 0.02 * i), (0.026 if i % 2 else 0.04, 0.0015, 0.0022), "ink")
    finish("bench", t, r, f, hot, needle, glass, marks, far=0.05, least=0.66)


def osmium():
    c = Part("case")
    box(c, (0, 0, 0.05), (0.92, 0.56, 0.1), "oak-deep", 0.012)
    for y, w in [(-0.26, 0.92), (0.26, 0.92)]:
        box(c, (0, y, 0.15), (w, 0.04, 0.12), "oak", 0.006)
    for x in (-0.44, 0.44):
        box(c, (x, 0, 0.15), (0.04, 0.5, 0.12), "oak", 0.006)
    box(c, (0, 0, 0.12), (0.84, 0.48, 0.05), "velvet", 0.012)
    box(c, (0, 0.3, 0.41), (0.92, 0.035, 0.5), "oak", 0.008, turned(-9, "X"))
    box(c, (0, 0.277, 0.405), (0.82, 0.02, 0.41), "velvet", 0.004, turned(-9, "X"))
    for x in (-0.3, 0.3):
        box(c, (x, 0.275, 0.2), (0.09, 0.02, 0.05), "brass")
    box(c, (0, -0.285, 0.16), (0.09, 0.02, 0.07), "brass", 0.004)
    v = Part("vials")
    for i in range(5):
        x = -0.31 + 0.155 * i
        lat(v, (x, 0.0, 0.14), [(0.046, 0), (0.05, 0.01), (0.05, 0.1), (0.046, 0.115)], "osmium", 12)
        lat(v, (x, 0.0, 0.26), [(0.05, 0), (0.05, 0.05), (0.028, 0.08), (0.028, 0.105)], "glass", 12)
        lat(v, (x, 0.0, 0.36), [(0.034, 0), (0.034, 0.045)], "brass-deep", 10)
    finish("osmium", c, v, far=0.08)


def person(p, coat, trouser, hair, at, yaw, arms, tall=1.76, bald=False, hat=False, apron=None, moustache=None):
    """A figure with a head, hair and clothes of its time, and no face: whose likeness is not claimed."""
    first = len(p.places)
    k = tall / 1.76

    def oval(rows, of, n=12, y=0.0, **caps):
        p.add(*rings([[(w * cos(2 * pi * i / n), y + d * sin(2 * pi * i / n), z) for i in range(n)] for z, w, d in rows], **caps), of)

    for x in (-0.095, 0.095):
        rod(p, [(x, 0, 0.05), (x * 1.02, -0.005, 0.46), (x * 0.95, 0, 0.88)], [0.062, 0.073, 0.092], trouser, 8)
        orb(p, (x, -0.055, 0.045), 0.075, "shoe", (0.72, 1.7, 0.6), 8, 4)
    oval([(0.72, 0.2, 0.135), (0.82, 0.195, 0.13), (1.04, 0.172, 0.112), (1.25, 0.205, 0.122), (1.38, 0.195, 0.105), (1.455, 0.1, 0.07)], coat, 14)
    if apron:
        oval([(0.55, 0.19, 0.142), (0.86, 0.198, 0.142), (1.04, 0.176, 0.124), (1.2, 0.12, 0.13)], apron, 14, -0.006)
    else:
        prism(p, [(0, 1.1), (0.062, 1.415), (-0.062, 1.415)], -0.095, -0.1235, "shirt")
        prism(p, [(0, 1.12), (0.017, 1.36), (-0.017, 1.36)], -0.1, -0.1285, "tie")
    lat(p, (0, 0, 1.43), [(0.062, 0), (0.058, 0.035)], "shirt", 10)
    lat(p, (0, 0, 1.45), [(0.05, 0), (0.05, 0.09)], "skin", 8)
    orb(p, (0, -0.012, 1.625), 0.112, "skin", (0.84, 0.98, 1.16), 12, 8)
    orb(p, (0, -0.122, 1.612), 0.018, "skin", (0.8, 1, 1.4), 6, 4)
    for x in (-0.094, 0.094):
        orb(p, (x, 0.0, 1.615), 0.022, "skin", (0.5, 1, 1.4), 6, 4)
    if bald:
        n = 12
        loop = lambda z, r: [(r * 0.88 * cos(pi * i / n), r * sin(pi * i / n) - 0.008, z) for i in range(n + 1)]
        # From behind it reads as hair, and not as a band, only if it goes down to the neck.
        rows = [loop(z, r) for z, r in ((1.52, 0.078), (1.56, 0.112), (1.625, 0.121), (1.672, 0.112))]
        p.add([v for row in rows for v in row], [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(3) for i in range(n)], hair)
    elif not hat:
        orb(p, (0, 0.012, 1.655), 0.118, hair, (0.87, 0.98, 1.0), 12, 7)
    if moustache:
        orb(p, (0, -0.113, 1.578), 0.03, moustache, (1.35, 0.55, 0.42), 8, 4)
    if hat:
        lat(p, (0, 0, 1.68), [(0.225, 0), (0.23, 0.012), (0.115, 0.03), (0.105, 0.11), (0.07, 0.135)], "hat", 14)
        lat(p, (0, 0, 1.707), [(0.117, 0), (0.114, 0.026)], "coat-b", 14)
    for side, (elbow, hand) in zip((-1, 1), arms):
        rod(p, [(side * 0.18, 0, 1.385), (side * 0.215, 0.0, 1.34), elbow, tuple(e + (h - e) * 0.9 for e, h in zip(elbow, hand))], [0.05, 0.062, 0.052, 0.042], coat if not hat else "shirt", 8)
        orb(p, hand, 0.044, "skin", (0.8, 1.0, 1.1), 7, 5)
    to = move(*at) @ turned(yaw)
    for j in range(first, len(p.places)):
        p.places[j] = to @ (p.places[j] * k)


def chemists():
    a, b, c = Part("haber"), Part("rossignol"), Part("bosch")
    person(a, "coat", "trouser", "hair-grey", (0, 0, 0), 0, [((-0.27, -0.03, 1.1), (-0.2, -0.27, 1.05)), ((0.28, -0.06, 1.13), (0.2, -0.33, 1.2))], 1.74, bald=True, moustache="hair-grey")
    person(b, "coat-c", "trouser", "hair", (0, 0, 0), 0, [((-0.27, -0.05, 1.1), (-0.13, -0.3, 1.12)), ((0.27, -0.05, 1.1), (0.13, -0.3, 1.0))], 1.7)
    person(c, "coat-b", "trouser", "hair", (0, 0, 0), 0, [((-0.27, -0.09, 1.12), (0.02, -0.2, 1.13)), ((0.2, -0.15, 1.14), (0.045, -0.165, 1.45))], 1.78, moustache="hair")
    finish("chemists", a, b, c, far=0.06, least=0.72)


def bosch():
    """The same man again: a hand laid on what stands beside him; and with his arms down."""
    a, b = Part("touch"), Part("calm")
    down = ((-0.25, 0.01, 1.1), (-0.235, -0.05, 0.84))
    person(a, "coat-b", "trouser", "hair", (0, 0, 0), 0, [((-0.34, -0.16, 1.24), (-0.52, -0.36, 1.32)), (tuple(v * s for v, s in zip(down[0], (-1, 1, 1))), tuple(v * s for v, s in zip(down[1], (-1, 1, 1))))], 1.78, moustache="hair")
    person(b, "coat-b", "trouser", "hair", (0, 0, 0), 0, [down, (tuple(v * s for v, s in zip(down[0], (-1, 1, 1))), tuple(v * s for v, s in zip(down[1], (-1, 1, 1))))], 1.78, moustache="hair")
    finish("bosch", a, b, far=0.06, least=0.72)


def farmer():
    p, t = Part("farmer"), Part("spade")
    person(p, "shirt", "coat-b", "hair", (0, 0, 0), 0, [((-0.3, -0.06, 1.12), (-0.33, -0.23, 0.98)), ((0.28, 0.02, 1.1), (0.25, -0.05, 0.86))], 1.72, hat=True, apron="apron")
    rod(t, [(-0.335, -0.235, 0.16), (-0.335, -0.235, 1.28)], 0.015, "oak", 6)
    rod(t, [(-0.4, -0.235, 1.29), (-0.27, -0.235, 1.29)], 0.016, "oak-deep", 5)
    prism(t, [(-0.42, 0.22), (-0.42, 0.06), (-0.335, 0.0), (-0.25, 0.06), (-0.25, 0.22)], -0.225, -0.24, "steel")
    finish("farmer", p, t, far=0.06, least=0.72)


# 21 cm across: the figure of the lecture has one scale for its height and another for its width.
TUBE = [(0.05, 0.0), (0.05, 0.62), (0.06, 0.68), (0.105, 0.8), (0.105, 2.02), (0.06, 2.14), (0.05, 2.2), (0.05, 2.5)]


def contact():
    """What was tried first: two and a half metres of steel, three centimetres thick. Whole, and after eighty hours."""
    c = Part("stand")
    box(c, (0, 0.3, 0.04), (0.9, 0.9, 0.08), "iron", 0.01)
    for x in (-0.3, 0.3):
        box(c, (x, 0.36, 1.2), (0.07, 0.07, 2.3), "iron")
    for z in (0.5, 2.27):
        box(c, (0, 0.33, z), (0.68, 0.06, 0.09), "steel-deep")
        box(c, (0, 0.18, z), (0.1, 0.27, 0.07), "steel-deep")
        lat(c, (0, 0, z - 0.045), [(0.1, 0), (0.1, 0.09)], "steel-deep", 14)
    rod(c, curve([(0, 0, 0.1), (0, 0.0, -0.0), (0.2, 0.0, 0.11), (0.5, 0.0, 0.11), (0.56, 0.0, 0.0)], 3), 0.022, "copper", 6)
    rod(c, curve([(0, 0, 2.45), (0, 0, 2.62), (0.16, 0.03, 2.7), (0.42, 0.12, 2.68), (0.52, 0.2, 2.5), (0.52, 0.2, 1.3), (0.52, 0.2, 0.0)], 3), 0.022, "copper", 6)
    whole = Part("whole")
    lat(whole, (0, 0, 0), TUBE, "steel", 26)
    for z in (0.86, 1.94):
        lat(whole, (0, 0, z), [(0.108, 0), (0.108, 0.02)], "steel-lit", 26)

    burst = Part("burst")
    zs = [0.0, 0.62, 0.68, 0.8, 0.95, 1.06, 1.15, 1.24, 1.32, 1.4, 1.48, 1.56, 1.65, 1.75, 1.87, 2.02, 2.14, 2.2, 2.5]
    n = 22
    rng = Random(80)

    def radius(z):
        for (r0, z0), (r1, z1) in zip(TUBE, TUBE[1:]):
            if z0 <= z <= z1:
                return r0 + (r1 - r0) * (z - z0) / (z1 - z0)
        return 0.05

    outer, inner = [], []
    for z in zs:
        near = exp(-(((z - 1.4) / 0.27) ** 2))
        gap = radians(62) * near + (radians(rng.uniform(-6, 6)) if near > 0.1 else 0) if near > 0.03 else 0.0
        o, s = [], []
        for i in range(n + 1):
            u = i / n
            a = -pi / 2 + max(gap, 0) + (2 * pi - 2 * max(gap, 0)) * u
            edge = max(0.0, 1 - min(u, 1 - u) * 5.5)
            r = radius(z) * (1 + 0.42 * near) + 0.19 * near * edge**1.6
            lean = (0.07 * edge * near) * (1 if z > 1.4 else -1)
            o.append((r * cos(a), r * sin(a), z + lean))
            t = 0.03 * (1 - 0.45 * near * edge)
            s.append(((r - t) * cos(a), (r - t) * sin(a), z + lean))
        outer.append(o)
        inner.append(s)
    m = n + 1
    grid = [(k * m + i, k * m + i + 1, (k + 1) * m + i + 1, (k + 1) * m + i) for k in range(len(zs) - 1) for i in range(n)]
    burst.add([q for loop in outer for q in loop], grid, "steel")
    mid = range(3, len(zs) - 4)
    burst.add([q for loop in inner for q in loop], [f[::-1] for f in grid if f[0] // m in range(3, len(zs) - 3)], "inside")
    for i in (0, n):
        strip = [q for k in range(len(zs)) for q in (outer[k][i], inner[k][i])]
        faces = [(2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2) for k in mid]
        burst.add(strip, faces if i == 0 else [f[::-1] for f in faces], "steel-lit")
    finish("contact", c, whole, burst, far=0.12, least=0.62)


def bunker():
    w = Part("walls")
    box(w, (0, 0, -0.1), (4.8, 3.6, 0.2), "concrete-deep")
    box(w, (0, 1.55, 1.65), (4.8, 0.5, 3.3), "concrete")
    box(w, (-2.15, -0.25, 1.65), (0.5, 3.1, 3.3), "concrete")
    box(w, (2.15, 0.45, 1.65), (0.5, 1.7, 3.3), "concrete")
    for x in (-1.2, -0.4, 0.4, 1.2):
        box(w, (x, 1.297, 1.65), (0.012, 0.008, 3.28), "concrete-deep")
    for z in (0.8, 1.6, 2.4):
        box(w, (0, 1.297, z), (3.8, 0.008, 0.012), "concrete-deep")
    # Rods in the cut ends of the walls: there is iron in them.
    for k in range(9):
        z = 0.25 + 0.35 * k
        for x in (-2.3, -2.0):
            lat(w, (x, -1.8, z), [(0.028, 0), (0.028, 0.012)], "steel-deep", 7, turned(90, "X"))
        for x in (2.0, 2.3):
            lat(w, (x, -0.4, z), [(0.028, 0), (0.028, 0.012)], "steel-deep", 7, turned(90, "X"))
    # A steel door in the thick wall on the left, and a slit to look through.
    box(w, (-1.885, 0.25, 1.05), (0.05, 0.95, 2.1), "steel-deep", 0.01)
    for z in (0.35, 1.05, 1.75):
        box(w, (-1.855, 0.25, z), (0.03, 0.9, 0.1), "iron")
    rod(w, [(-1.83, 0.0 + 0.09 * cos(2 * pi * i / 12) - 0.02, 1.2 + 0.09 * sin(2 * pi * i / 12)) for i in range(12)], 0.014, "steel-lit", 5, True)
    box(w, (-1.895, -1.0, 1.62), (0.02, 0.5, 0.14), "inside")
    box(w, (-1.89, -1.0, 1.72), (0.05, 0.62, 0.05), "steel-deep")
    box(w, (-1.89, -1.0, 1.52), (0.05, 0.62, 0.05), "steel-deep")
    d = Part("dial")
    lat(d, (0, 0, 0), [(0.3, 0), (0.31, 0.02), (0.31, 0.05), (0.285, 0.055)], "brass", 24, turned(90, "X"))
    lat(d, (0, -0.052, 0), [(0.28, 0), (0.28, 0.005)], "enamel", 24, turned(90, "X"))
    for i in range(12):
        a = 2 * pi * i / 12
        box(d, (0.235 * sin(a), -0.0585, 0.235 * cos(a)), (0.014, 0.002, 0.06 if i % 3 == 0 else 0.032), "ink", 0, turned(30 * i, "Y"))
    h = Part("hand")
    prism(h, [(-0.012, -0.05), (0.012, -0.05), (0.005, 0.2), (-0.005, 0.2)], -0.062, -0.068, "ink")
    lat(h, (0, -0.06, 0), [(0.024, 0), (0.02, 0.014)], "brass-deep", 10, turned(90, "X"))
    finish("bunker", w, d, h, far=0.35, least=0.6)


def microscope():
    p = Part("scope")
    for x in (-0.1, 0.1):
        box(p, (x, -0.04, 0.03), (0.075, 0.36, 0.06), "iron", 0.012)
    box(p, (0, 0.12, 0.03), (0.27, 0.1, 0.06), "iron", 0.012)
    lat(p, (0, 0.12, 0.06), [(0.04, 0), (0.032, 0.02), (0.032, 0.2), (0.045, 0.22), (0.045, 0.28)], "brass", 12)
    rod(p, curve([(0, 0.12, 0.3), (0, 0.17, 0.42), (0, 0.15, 0.56), (0, 0.06, 0.64)], 4), [0.032] * 13, "iron", 8)
    box(p, (0, -0.02, 0.27), (0.25, 0.25, 0.024), "iron", 0.006)
    for x in (-0.07, 0.07):
        box(p, (x, 0.02, 0.288), (0.018, 0.13, 0.008), "steel-lit")
    lat(p, (0, -0.02, 0.375), [(0.015, 0), (0.03, 0.03), (0.03, 0.08), (0.045, 0.085), (0.045, 0.12), (0.037, 0.125), (0.037, 0.36), (0.05, 0.365), (0.05, 0.385), (0.034, 0.39), (0.034, 0.47), (0.046, 0.475), (0.046, 0.5), (0.028, 0.505)], "brass", 16)
    lat(p, (0, -0.02, 0.845), [(0.044, 0), (0.05, 0.025), (0.046, 0.035)], "ink", 14)
    for x in (-0.06, 0.06):
        lat(p, (x * 1.0, 0.09, 0.56), [(0.035, -0.012), (0.035, 0.012)], "brass-deep", 12, turned(90, "Y"))
    rod(p, [(-0.06, 0.09, 0.56), (0.06, 0.09, 0.56)], 0.01, "brass-deep", 6)
    lat(p, (0, -0.05, 0.15), [(0.06, 0), (0.06, 0.012)], "steel-lit", 14, turned(35, "X"))
    s = Part("sample")
    lat(s, (0, -0.02, 0.284), [(0.045, 0), (0.045, 0.045), (0.042, 0.049)], "steel-lit", 16)
    finish("microscope", p, s, far=0.05, least=0.62)


# The new vessel. works/bread/stage.json knows the same numbers: the holes are filled there until they are drilled.
ROWS, COLUMNS = 5, 5
OPEN = 62  # degrees cut away to either side of the front
OUT, BETWEEN, IN = 0.42, 0.30, 0.268
FOOT, HIGH = 0.2, 1.96


def twowall():
    j = Part("jacket")
    n = COLUMNS * 3
    start, whole = -90 + OPEN, 360 - 2 * OPEN
    rows = ROWS * 2 + 1
    at = lambda r, i, z: (r * cos(radians(start + whole * i / n)), r * sin(radians(start + whole * i / n)), z)
    step = HIGH / rows
    holes = {(1 + 3 * c, 1 + 2 * k) for c in range(COLUMNS) for k in range(ROWS)}
    for r, of, inward in [(OUT, "steel", False), (BETWEEN, "steel-deep", True)]:
        places, faces, known = [], [], {}

        def put(i, k):
            if (i, k) not in known:
                known[(i, k)] = len(places)
                places.append(at(r, i, FOOT + step * k))
            return known[(i, k)]

        for i in range(n):
            for k in range(rows):
                corner = [put(i, k), put(i + 1, k), put(i + 1, k + 1), put(i, k + 1)]
                if (i, k) not in holes:
                    faces.append(tuple(corner))
                    continue
                first = len(places)
                places += [at(r, i + 0.5 + 0.27 * cos(pi / 8 + pi * q / 4) * (OUT / r), FOOT + step * (k + 0.5) + 0.026 * sin(pi / 8 + pi * q / 4)) for q in range(8)]
                # corners against the clock from below on the left; places of the hole from the right on
                a, b, c, d = corner
                h = [first + q for q in range(8)]
                faces += [(a, b, h[6], h[5]), (b, h[7], h[6]), (b, c, h[0], h[7]), (c, h[1], h[0]), (c, d, h[2], h[1]), (d, h[3], h[2]), (d, a, h[4], h[3]), (a, h[5], h[4])]
        j.add(places, [f[::-1] for f in faces] if inward else faces, of)
    for i, k in sorted(holes):
        ring = [[at(r, i + 0.5 + 0.27 * cos(pi / 8 + pi * q / 4) * (OUT / r), FOOT + step * (k + 0.5) + 0.026 * sin(pi / 8 + pi * q / 4)) for q in range(8)] for r in (BETWEEN, OUT)]
        j.add([*ring[0], *ring[1]], [(q, 8 + q, 8 + (q + 1) % 8, (q + 1) % 8) for q in range(8)], "inside")
    # The cut faces. The channels that lie in them are a part of their own: they are not there until they are drilled.
    c = Part("channels")
    for i, turn in ((0, False), (n, True)):
        for to, off, z0, z1, of in [(j, 0, FOOT, FOOT + HIGH, "steel"), *[(c, -0.06 if i == 0 else 0.06, FOOT + step * (k + 0.5) - 0.026, FOOT + step * (k + 0.5) + 0.026, "inside") for k in range(1, rows, 2)]]:
            f = [at(BETWEEN, i + off, z0), at(OUT, i + off, z0), at(OUT, i + off, z1), at(BETWEEN, i + off, z1)]
            to.add(f, [(3, 2, 1, 0) if turn else (0, 1, 2, 3)], of)
    for z, up in ((FOOT, False), (FOOT + HIGH, True)):
        loop = [at(BETWEEN, i, z) for i in range(n + 1)] + [at(OUT, i, z) for i in range(n + 1)]
        f = [(i, n + 1 + i, n + 2 + i, i + 1) for i in range(n)]
        j.add(loop, f if up else [q[::-1] for q in f], "steel-lit")

    l = Part("liner")
    open_l, m, turns = 58, 12, 10
    where = lambda r, i, z: (r * cos(radians(-90 + open_l + (360 - 2 * open_l) * i / m)), r * sin(radians(-90 + open_l + (360 - 2 * open_l) * i / m)), z)
    zs = [FOOT + 0.02 + (HIGH - 0.04) * k / (2 * turns) for k in range(2 * turns + 1)]
    out = [where(BETWEEN - 0.004 - (0.012 if k % 2 else 0), i, z) for k, z in enumerate(zs) for i in range(m + 1)]
    l.add(out, [(k * (m + 1) + i, k * (m + 1) + i + 1, (k + 1) * (m + 1) + i + 1, (k + 1) * (m + 1) + i) for k in range(2 * turns) for i in range(m)], "liner-deep")
    inside = [where(IN, i, z) for z in (zs[0], zs[-1]) for i in range(m + 1)]
    l.add(inside, [(m + 1 + i, m + 2 + i, i + 1, i) for i in range(m)], "liner")
    for i, turn in ((0, False), (m, True)):
        side = [where(IN, i, zs[0]), *[where(BETWEEN - 0.004 - (0.012 if k % 2 else 0), i, z) for k, z in enumerate(zs)], where(IN, i, zs[-1])]
        l.add(side, [tuple(range(len(side)))[::-1] if turn else tuple(range(len(side)))], "liner")

    h = Part("heads")
    for z in (0.06, FOOT + HIGH):
        lat(h, (0, 0, z), [(0.52, 0), (0.53, 0.015), (0.53, 0.125), (0.52, 0.14)], "steel-deep", 20)
        for i in range(10):
            a = 2 * pi * (i + 0.5) / 10
            lat(h, (0.46 * cos(a), 0.46 * sin(a), z + (0.14 if z > 1 else 0.14)), [(0.034, 0), (0.034, 0.035)], "brass", 6)
    lat(h, (0, 0, FOOT + HIGH + 0.14), [(0.12, 0), (0.12, 0.05), (0.055, 0.06), (0.055, 0.24)], "steel", 10)
    lat(h, (0, 0, 0), [(0.46, 0), (0.46, 0.06)], "iron", 14)
    finish("twowall", j, c, l, h, far=0.1, least=0.62)


def factory():
    p = Part("works")
    box(p, (0, 0, -0.06), (5.0, 2.5, 0.12), "yard", 0.02)
    box(p, (0, -1.08, 0.004), (4.9, 0.05, 0.012), "steel-deep")
    box(p, (0, -0.96, 0.004), (4.9, 0.05, 0.012), "steel-deep")

    def hall(x, y, w, d, h, of="brick", n=5):
        box(p, (x, y, h / 2), (w, d, h), of)
        prism(p, [(x - w / 2 - 0.03, h), (x + w / 2 + 0.03, h), (x + w / 2 + 0.03, h + 0.03), (x, h + 0.03 + w * 0.0 + 0.2), (x - w / 2 - 0.03, h + 0.03)], y + d / 2 + 0.03, y - d / 2 - 0.03, "roof")
        for i in range(n):
            a = x - w / 2 + w * (i + 0.5) / n
            box(p, (a, y - d / 2 - 0.004, h * 0.48), (w / n * 0.5, 0.01, h * 0.55), "window")

    hall(-1.75, 0.35, 1.05, 1.1, 0.62)
    hall(-0.62, 0.35, 1.05, 1.1, 0.62)
    hall(0.51, 0.35, 1.05, 1.1, 0.62)
    hall(1.75, 0.55, 1.1, 0.7, 0.45, "brick-deep", 4)
    for x in (-2.2, -1.2, -0.05, 1.3, 2.3):
        lat(p, (x, 0.98, 0), [(0.1, 0), (0.095, 0.1), (0.062, 1.75), (0.075, 1.77), (0.075, 1.83)], "brick" if x < 1 else "brick-deep", 12)
    for x in (1.35, 1.95):
        lat(p, (x, -0.35, 0), [(0.27, 0), (0.27, 0.42), (0.2, 0.47), (0.02, 0.5)], "steel", 16)
        for z in (0.14, 0.28):
            lat(p, (x, -0.35, z), [(0.275, 0), (0.275, 0.02)], "steel-deep", 16)
    # A row of the tall vessels, in the open so that they are seen.
    t = Part("vessels")
    for i in range(6):
        x = -2.1 + 0.44 * i
        lat(t, (x, -0.55, 0), [(0.1, 0), (0.1, 0.05), (0.072, 0.06), (0.072, 0.78), (0.1, 0.79), (0.1, 0.85), (0.03, 0.87), (0.03, 0.93)], "steel-lit", 12)
        rod(t, [(x, -0.55, 0.9), (x, -0.55, 0.98), (x, -0.2, 0.98)], 0.014, "copper", 5)
    rod(t, [(-2.2, -0.2, 0.98), (0.4, -0.2, 0.98)], 0.024, "copper", 6)
    finish("factory", p, t, far=0.2, least=0.62)


def sack():
    s = Part("bag")
    n = 20
    loops = []
    for z, w, d in [(0.0, 0.3, 0.21), (0.03, 0.36, 0.26), (0.26, 0.4, 0.3), (0.55, 0.37, 0.27), (0.72, 0.33, 0.24), (0.78, 0.36, 0.27), (0.83, 0.37, 0.28), (0.8, 0.335, 0.245), (0.72, 0.31, 0.22)]:
        loops.append([(w * cos(2 * pi * i / n) * (1 + 0.025 * sin(5 * 2 * pi * i / n + z * 9)), d * sin(2 * pi * i / n) * (1 + 0.03 * cos(4 * 2 * pi * i / n + z * 5)), z + 0.012 * sin(3 * 2 * pi * i / n)) for i in range(n)])
    s.add(*rings(loops[:7], True, False), "burlap")
    s.add(*rings(loops[6:], False, False), "burlap-deep")
    prism(s, [(-0.13, 0.2), (0.13, 0.2), (0.13, 0.46), (-0.13, 0.46)], -0.25, -0.314, "enamel")
    h = Part("heap")
    h.add(*lathe([(0.29, 0), (0.24, 0.05), (0.13, 0.11), (0.02, 0.14)], 16), "salt", move(0, 0, 0.76) @ Matrix.Diagonal((1, 0.72, 1, 1)))
    rng = Random(8)
    for _ in range(34):
        a, r = rng.uniform(0, 2 * pi), rng.uniform(0, 0.25)
        orb(h, (r * cos(a), r * sin(a) * 0.7, 0.895 - 0.5 * r), rng.uniform(0.014, 0.024), "salt" if rng.random() < 0.7 else "nitre", (1, 1, 0.8), 5, 3)
    finish("sack", s, h, far=0.1, least=0.66)


def crate():
    c = Part("crate")
    box(c, (0, 0, 0.23), (1.1, 0.52, 0.42), "crate", 0.008)
    for z in (0.1, 0.24, 0.38):
        box(c, (0, -0.262, z), (1.08, 0.008, 0.008), "crate-deep")
    for x in (-0.42, 0.42):
        box(c, (x, -0.268, 0.23), (0.09, 0.022, 0.42), "crate-deep")
        box(c, (x, 0, 0.462), (0.09, 0.56, 0.022), "crate-deep")
    box(c, (0, 0, 0.45), (1.14, 0.56, 0.03), "crate", 0.006)
    for x in (-0.56, 0.56):
        rod(c, [(x, -0.12, 0.3), (x * 1.12, -0.08, 0.22), (x * 1.12, 0.08, 0.22), (x, 0.12, 0.3)], 0.014, "burlap", 5)
    for x in (-0.2, 0.2):
        box(c, (x, -0.275, 0.42), (0.05, 0.015, 0.09), "iron")
    g = Part("cylinders")
    for i in range(3):
        lat(g, (-0.36 + 0.36 * i, 0, 0), [(0.13, 0), (0.135, 0.02), (0.135, 1.0), (0.11, 1.1), (0.045, 1.16), (0.045, 1.2), (0.07, 1.21), (0.07, 1.36), (0.03, 1.39)], "cylinder", 16)
        lat(g, (-0.36 + 0.36 * i, 0, 0.86), [(0.137, 0), (0.137, 0.05)], "crate-deep", 16)
    finish("crate", c, g, far=0.12, least=0.62)


def river():
    l = Part("land")
    bank = lambda y: 0.42 + 0.14 * sin(2.2 * y)
    ys = [1.1 - 0.2 * i for i in range(12)]
    for side, of in ((-1, "loam"), (1, "bank")):
        loops = []
        for y in ys:
            b = bank(y)
            loops.append([(-2.2, y, -0.45), (b, y, -0.45), (b, y, -0.14), (b - 0.1, y, 0.0), (-2.2, y, 0.0)] if side < 0 else [(b, y, -0.45), (2.2, y, -0.45), (2.2, y, 0.0), (b + 0.82, y, 0.0), (b + 0.7, y, -0.14), (b, y, -0.14)])
        l.add(*rings(loops), of)
    for i in range(9):
        x = -2.05 + 0.25 * i
        rod(l, [(min(x, bank(y) - 0.18), y, 0.0) for y in (1.08, 0.4, -0.3, -1.08)], [0.07] * 4, "loam-deep", 6)
    rng = Random(6)
    for _ in range(16):
        y = rng.uniform(-1, 1)
        orb(l, (bank(y) + 0.95 + rng.uniform(0, 0.75), y, 0.02), rng.uniform(0.05, 0.11), "leaf-deep", (1, 1, 0.8), 6, 4)
    w = Part("water")
    w.add([(bank(y) - 0.06, y, -0.07) for y in ys] + [(bank(y) + 0.78, y, -0.07) for y in ys], [(i + 1, 12 + i + 1, 12 + i, i) for i in range(11)], "water")
    a = Part("algae")
    a.add([(bank(y) - 0.05, y, -0.062) for y in ys] + [(bank(y) + 0.77, y, -0.062) for y in ys], [(i + 1, 12 + i + 1, 12 + i, i) for i in range(11)], "algae")
    for _ in range(12):
        y = rng.uniform(-0.72, 0.72)
        orb(a, (bank(y) + rng.uniform(0.12, 0.6), y, -0.062), rng.uniform(0.09, 0.19), "algae-deep", (0.8, 1.9, 0.02), 9, 3)
    finish("river", l, w, a, far=0.14, least=0.68)


MODELS = [toast, foods, meals, wheat, grain, soil, thunder, cart, saltpeter, ship, bench, osmium, chemists, bosch, farmer, contact, bunker, microscope, twowall, factory, sack, crate, river]
FOOD_MODELS = {
    "loaf": kitchen.loaf, "rice": kitchen.rice, "ramen": kitchen.ramen,
    "fried-chicken": kitchen.chicken, "salad": kitchen.greens, "burger": kitchen.burger,
    "hotdog": kitchen.hotdog, "pizza": kitchen.pizza,
    "crackers": baking.crackers, "biscuits": baking.biscuits, "cookies": baking.cookies,
    "cake": baking.cake, "cream-puff": baking.cream_puff,
    "sandwich": servings.sandwich, "curry": servings.curry, "naan": servings.naan,
    "baguette": kitchen.baguette, "kebab": servings.kebab, "tacos": servings.tacos,
    "wine-bottle": drinks.bottle, "wine-glass": drinks.wine, "beer-mug": drinks.beer,
    "tea": drinks.tea, "dango": servings.dango, "steak": servings.steak, "lamb-chop": servings.lamb,
    "baked-potato": servings.baked_potato, "fries": servings.fries, "chips": servings.chips,
    "cola": drinks.cola, "shot-glass": drinks.shot, "coffee-server": drinks.server,
    "grilled-fish": servings.grilled_fish,
    "corn": produce.corn, "broccoli": produce.broccoli, "asparagus": produce.asparagus,
    "cabbage": produce.cabbage, "lettuce": produce.lettuce,
    "bean-soup": small_plates.bean_soup, "sushi": small_plates.sushi,
    "spaghetti": small_plates.spaghetti, "cheese": lambda: cheese(cut=True), "egg": egg,
    "wine-cup": drinks.wine_cup, "carob": carob,
}
for name in sys.argv[sys.argv.index("--") + 2 :]:
    kit.fresh()
    if name in FOOD_MODELS:
        finish(name, FOOD_MODELS[name](), far=0.045, least=0.72)
    else:
        next(m for m in MODELS if m.__name__ == name)()
