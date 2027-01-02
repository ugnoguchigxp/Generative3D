"""Food props for the kitchen, Z up. Each recipe has its own silhouette and plating."""
from math import cos, exp, pi, sin, sqrt, tau
from random import Random

from mathutils import Vector
from kit import Part, STUFFS, ball, curve, lathe, rings, swept, tube
from measuring import move, turned
from shapes import noodle_strand, rice_grains

COLORS = {
    "bread-base": "8c522f", "bread-side": "b97947", "bread-top": "cf9457",
    "bread-edge": "e1aa68", "bread-cut": "e5c496", "bread-deep": "a7673e", "flour": "d8b98b",
    "sesame": "e3cfa3", "rice-shade": "c8c3b0", "rice-cream": "e7decb", "rice-white": "f3eddf",
    "bowl-blue": "6d8594", "blue-rim": "506e7c", "blue-inside": "8cabb2",
    "ramen-clay": "5c7776", "ramen-rim": "486466", "ramen-glaze": "c1cec0",
    "soup": "a17144", "soup-edge": "855d3b", "oil": "c19151",
    "ramen-pale": "ead29b", "ramen-gold": "d5ad6c",
    "pork": "a66149", "pork-cut": "ba7a64", "pork-fat": "deb498", "pork-edge": "79533d",
    "yolk": "d09248", "yolk-mid": "e6ac58", "white": "e7dfc8",
    "nori": "394f42", "nori-fold": "53684e", "onion": "91aa66", "onion-inside": "bed09a",
    "fry-light": "ca9155", "fry": "b4773e", "fry-shade": "8e572f",
    "bone": "e5d9be", "salad-leaf": "7b9456", "salad-inner": "a6b973",
    "salad-shade": "536f44", "salad-vein": "adb878", "tomato-skin": "af564b",
    "tomato-flesh": "c87e66", "tomato-seed": "e3b28a", "cucumber": "849a67",
    "cucumber-flesh": "bac793", "cheese": "d6a355", "burger-char": "734b3a",
    "burger-brown": "8e5d47", "bun-crumb": "e5bc83", "sausage": "ae6350",
    "sausage-side": "965343", "mustard": "d4ad51", "sauce": "a65743",
    "pizza-cheese": "e2ba79", "pizza-pale": "e8cc92", "pizza-toast": "c08b50",
    "pepperoni": "a24e42", "pepperoni-edge": "84483b", "pepperoni-fleck": "ce8d73",
}
STUFFS.update({name: (tuple(c / 255 for c in bytes.fromhex(value)), 0) for name, value in COLORS.items()})


def turn(part, rows, color, sides, at=(0, 0, 0), low=True, high=True):
    part.add(*lathe(rows, sides, low, high), color, move(*at))


def oval(part, at, size, color, sides=10, rows=5, transform=None):
    part.add(*ball(1, at, size, sides, rows), color, transform)


def colored_rings(part, loops, color, low=True, high=True, transform=None):
    places, faces = rings(loops, low, high)
    first = len(part.faces)
    part.add(places, faces, color(0, 0), transform)
    sides = len(loops[0])
    for index in range((len(loops) - 1) * sides):
        part.stuffs[first + index] = color(*divmod(index, sides))
    if high:
        part.stuffs[-1] = color(len(loops) - 2, 0)


def scored_bread(name, half_length, half_width, thickness, score_offsets, detail=16):
    bread = Part(name)
    # The wall of each cut and its raised lip are sampled in the same mesh as the crust.
    rows = set(i / detail for i in range(1 - detail, detail)) | {-0.997, -0.98, 0.98, 0.997}
    for center in score_offsets:
        rows.update(center + d for d in (-0.066, -0.031, 0, 0.036, 0.089))
    rows = sorted(rows)
    sides = 2 * detail + 2

    def top(u, a):
        crown = max(0, sin(a))
        near = min((u - middle for middle in score_offsets), key=abs)
        taper = crown ** (2.5 + 0.7 * u)
        split = exp(-((near + 0.008) / 0.033) ** 2)
        lip = exp(-((near - 0.045) / 0.033) ** 2)
        return crown, near, taper * (0.025 * lip - 0.037 * split)

    def place(u, a):
        reach = sqrt(1 - u * u) ** 0.82
        crown, _, cut = top(u, a)
        bulge = 1 + 0.03 * sin(5 * a + 3 * u) + 0.022 * cos(9 * u - 2 * a)
        y = half_width * reach * cos(a) * bulge
        x = half_length * u + 0.16 * y + 0.016 * crown * cos(a) * reach
        z = 0.107 + reach * (0.144 * crown ** 0.88 + 0.078 * min(0, sin(a)))
        return (x, y + 0.013 * sin(3 * u), thickness * (z + cut + 0.004 * reach * sin(15 * u + 4 * a)))

    def crust(row, side):
        u = (rows[row] + rows[row + 1]) / 2
        a = tau * side / sides
        crown, near, _ = top(u, a)
        grain = sin(14 * u - 8 * a) + 0.55 * sin(29 * u + 5 * a)
        if crown > 0.56 and -0.04 < near < 0.015:
            return "bread-cut"
        if crown > 0.56 and near < 0.079 and near > 0.015:
            return "bread-edge"
        if crown > 0.66 and grain > 1.28:
            return "flour"
        if sin(a) < -0.44:
            return "bread-base"
        if crown > 0.48 + 0.12 * grain:
            return "bread-top"
        return "bread-deep" if grain < -1.0 else "bread-side"

    colored_rings(bread, [[place(u, tau * j / sides) for j in range(sides)] for u in rows], crust)
    return bread


def loaf(detail=16):
    return scored_bread("loaf", 0.226, 0.186, 1, (-0.49, -0.06, 0.38), detail)


def baguette():
    return scored_bread("baguette", 0.443, 0.103, 0.79, (-0.68, -0.35, -0.02, 0.31, 0.64))


def bowl(part, *, ramen=False):
    sides = 38
    height = 0.24 if ramen else 0.243
    radius = 0.34 if ramen else 0.298
    outer = "ramen-clay" if ramen else "bowl-blue"
    rim = "ramen-rim" if ramen else "blue-rim"
    inner = "ramen-glaze" if ramen else "blue-inside"
    foot = 0.14 if ramen else 0.12
    profile = [
        (foot, 0.029), (foot + 0.012, 0.042), (foot + 0.008, 0.065),
        (radius * 0.68, 0.092), (radius * 0.85, 0.145),
        (radius * 0.96, height - 0.04), (radius, height - 0.009),
        (radius, height), (radius - 0.009, height + 0.004),
        (radius - 0.018, height - 0.005), (radius * 0.87, height - 0.066),
        (radius * 0.64, 0.101), (0.09, 0.094),
    ]
    loops = [[(r * cos(tau * i / sides), r * sin(tau * i / sides), z) for i in range(sides)] for r, z in profile]
    colored_rings(part, loops, lambda row, _: rim if row in (0, 6, 7, 8) else inner if row >= 9 else outer)


def rice():
    part = Part("rice")
    bowl(part)

    def reach(a):
        return 1 + 0.042 * cos(3 * a + 0.5) + 0.028 * sin(7 * a)

    def surface(r, a):
        x, y = cos(a), sin(a)
        stretch = reach(a)
        dome = max(0, 1 - r * r) ** 0.65
        at = Vector((0.246 * r * x * stretch, 0.234 * r * y * stretch,
                     0.207 + 0.158 * dome + r * (0.008 * cos(4 * a) + 0.004 * sin(19 * a + r * 12))))
        return at, Vector((r * x, r * y, max(0.43, dome))).normalized()

    rows = (0.023, 0.22, 0.4, 0.58, 0.74, 0.85, 0.94, 1.0)
    loops = [[surface(r, tau * j / 24)[0] for j in range(24)] for r in reversed(rows)]
    colored_rings(part, loops, lambda row, j: "rice-shade" if row == 0 or (row * 3 + j * 5) % 13 == 0 else "rice-cream")
    rice_grains(part, surface, count=153, length=0.043, width=0.021,
                colors=("rice-cream", "rice-white", "rice-white", "rice-cream"), seed=23)
    return part


def ramen():
    part = Part("noodles")
    bowl(part, ramen=True)
    z = 0.207
    turn(part, [(0.304, z + 0.003), (0.282, z), (0.008, z)], "soup", 30, low=False)
    turn(part, [(0.304, z + 0.004), (0.293, z + 0.002)], "soup-edge", 30, low=False, high=False)
    paths = [
        [(-0.244, -0.109), (-0.173, -0.147), (-0.094, -0.123), (-0.026, -0.144), (0.018, -0.19)],
        [(-0.248, -0.046), (-0.181, -0.083), (-0.099, -0.068), (-0.033, -0.096), (0.013, -0.153)],
        [(-0.201, -0.026), (-0.163, 0.011), (-0.081, -0.015), (-0.014, 0.009), (0.025, 0.067)],
        [(-0.271, 0.066), (-0.216, 0.093), (-0.153, 0.068), (-0.083, 0.107), (-0.065, 0.156)],
        [(-0.195, 0.125), (-0.149, 0.145), (-0.10, 0.133), (-0.048, 0.168), (-0.01, 0.192)],
        [(-0.15, -0.19), (-0.087, -0.184), (-0.069, -0.121), (-0.083, -0.053), (-0.012, -0.031)],
        [(-0.252, 0.016), (-0.211, 0.043), (-0.173, 0.035), (-0.121, 0.052), (-0.105, 0.104)],
    ]
    rng = Random(37)
    for i, path in enumerate(paths):
        for j in range(2):
            noodle_strand(
                part, [(x + j * 0.015 + rng.uniform(-0.006, 0.006),
                        y + j * 0.012 + rng.uniform(-0.009, 0.009), z + h + rng.uniform(-0.004, 0.005))
                       for (x, y), h in zip(path, (-0.009, 0.014, 0.018, 0.011, -0.009))],
                radius=rng.uniform(0.006, 0.0088), color="ramen-pale" if (i + j) % 3 else "ramen-gold",
                steps=4, sides=6,
            )

    # Pork is cut across the roll. The fat curls on the cut face and around the browned rind.
    for i, (x, y, angle) in enumerate(((0.108, 0.131, 19), (0.181, 0.042, -10))):
        transform = move(x, y, z + 0.035 + 0.006 * i) @ turned(angle)
        tilt = 0.78
        loops = []
        for r, h in ((0.84, -0.022), (1, -0.012), (1.02, 0.007), (0.91, 0.025), (0.74, 0.029)):
            loops.append([(r * 0.105 * cos(a) * (1 + 0.12 * sin(3 * a)), r * 0.081 * sin(a), h + tilt * r * 0.081 * sin(a))
                          for a in (tau * k / 16 for k in range(16))])
        colored_rings(part, loops, lambda row, _: ("pork-edge", "pork", "pork-fat", "pork-cut")[row], transform=transform)
        swirls = []
        for k in range(19):
            r = 0.077 - k * 0.0035
            a = 0.7 + k * 0.38
            sy = 0.77 * r * sin(a)
            swirls.append((r * cos(a), sy, 0.031 + tilt * sy))
        part.add(*tube(swirls, 0.0045, 4), "pork-fat", transform)

    # A half egg with a flat cut face, tilted up above the broth.
    egg = move(0.116, -0.148, z + 0.049) @ turned(30, "X") @ turned(-15)
    egg_white, faces = lathe([(0.025, -0.046), (0.07, -0.032), (0.094, -0.002),
                              (0.1, 0.024), (0.091, 0.029), (0.004, 0.029)], 16)
    part.add([(x, 0.8 * y, h) for x, y, h in egg_white], faces, "white", egg)
    oval(part, (-0.016, 0.002, 0.029), (0.049, 0.041, 0.012), "yolk", 13, 4, egg)
    oval(part, (-0.021, 0.005, 0.036), (0.032, 0.025, 0.008), "yolk-mid", 10, 3, egg)
    part.add([(-0.12, 0.158, z - 0.015), (-0.053, 0.189, z - 0.013), (-0.078, 0.238, z + 0.061),
              (-0.126, 0.235, z + 0.145), (-0.223, 0.167, z + 0.145), (-0.177, 0.195, z + 0.069)],
             [(0, 1, 2, 5), (5, 2, 3, 4)], "nori")
    part.add([(-0.176, 0.196, z + 0.07), (-0.078, 0.239, z + 0.061), (-0.104, 0.222, z + 0.091),
              (-0.184, 0.186, z + 0.097)], [(0, 1, 2, 3)], "nori-fold")
    for i in range(14):
        a, r = i * 2.399963, 0.092 * sqrt(i / 14)
        x, y = -0.032 + r * cos(a), 0.036 + r * sin(a)
        turn(part, [(0.012, 0), (0.014, 0.009), (0.009, 0.011), (0.008, 0.002)],
             "onion" if i % 3 else "onion-inside", 6, (x, y, z + rng.uniform(0.016, 0.026)), False, False)
    for i, (x, y) in enumerate(((-0.21, -0.19), (-0.12, -0.215), (0.21, -0.105), (0.24, -0.036), (0.065, 0.18))):
        turn(part, [(rng.uniform(0.006, 0.016), 0.0), (0.002, 0.0004)], "oil", 7, (x, y, z + 0.002 + 0.0001 * i), False)
    return part


def chicken():
    part = Part("chicken")
    rng = Random(13)
    for x, y, angle in ((-0.16, 0.046, 13), (0.10, 0.073, 45)):
        at = move(x, y, 0.12) @ turned(angle)
        line = [(0, -0.143, -0.033), (0, -0.107, -0.014), (-0.007, -0.064, 0),
                (-0.008, -0.005, 0.018), (0.008, 0.06, 0.026), (0.021, 0.111, 0.02),
                (0.02, 0.143, 0.012)]
        path = list(reversed(curve(line, 2)))
        radii = list(reversed(curve([0.039, 0.050, 0.069, 0.105, 0.118, 0.102, 0.040], 2)))
        sides = 20
        ripples = [[rng.uniform(0.92, 1.12) for _ in range(sides)] for _ in path]
        surface, _ = swept(path, radii, (1, 0, 0), n=sides,
                           reach=lambda row, a: ripples[row][round(a / tau * sides) % sides])
        colored_rings(
            part, surface,
            lambda row, k: "fry-light" if (k + 7 * row) % 11 < 3 else "fry-shade" if (k * 5 + row) % 17 < 3 else "fry",
            transform=at,
        )
        part.add(*tube([(0, -0.123, -0.03), (0, -0.173, -0.044), (0.005, -0.213, -0.042)],
                       [0.029, 0.017, 0.020], 8), "bone", at)
        for dx in (-0.016, 0.023):
            oval(part, (dx, -0.216, -0.04), (0.022, 0.019, 0.023), "bone", 8, 4, at)
        for _ in range(60):
            row = rng.randrange(1, len(path) - 1)
            k = rng.randrange(sides)
            skin = surface[row][k]
            if skin.z < -0.003:
                continue
            raised = path[row].lerp(skin, 0.98)
            r = rng.uniform(0.009, 0.018)
            oval(part, raised, (r, r * 0.86, r * 0.62),
                 rng.choice(("fry-light", "fry-light", "fry", "fry-shade")), 5, 3, at)
    return part


def leaf(part, at, length, half_width, angle, lift, phase, color, edge, vein=None):
    """A folded leaf, narrow at both ends, with an optional raised center rib."""
    transform = move(*at) @ turned(angle)
    points = []
    steps = 11
    for i in range(steps):
        t = i / (steps - 1)
        width = half_width * (0.065 + 0.935 * sin(pi * t) ** 0.81)
        height = lift * (0.66 * sin(pi * t) + t * t)
        center = 0.16 * half_width * sin(pi * t * 1.6)
        for j in (-2, -1, 0, 1, 2):
            ripple = (0.62 * sin(i * 2.8 + j * 0.6 + phase) + 0.38 * cos(i * 1.9 - j))
            x = center + width * j / 2 * (1 + 0.15 * ripple)
            z = height + abs(j) / 2 * half_width * (0.17 + 0.32 * ripple)
            points.append((x, t * length, z))
    quads = [(i * 5 + j, i * 5 + j + 1, (i + 1) * 5 + j + 1, (i + 1) * 5 + j)
             for i in range(steps - 1) for j in range(4)]
    first = len(part.faces)
    part.add(points, quads, color, transform)
    for i in range(steps - 1):
        part.stuffs[first + i * 4 + (0 if i % 3 == 0 else 3)] = edge
    if vein:
        part.add(*tube([(x, y, z + 0.004) for x, y, z in points[2::5]],
                       [0.0045 - i * 0.00042 for i in range(steps)], 4), vein, transform)


def tomato(part, x, y, z, angle):
    transform = move(x, y, z) @ turned(angle) @ turned(-25, "X")
    rows = [(0.026, -0.027), (0.046, -0.019), (0.051, 0.005), (0.044, 0.014)]
    part.add(*lathe(rows, 12, True, False), "tomato-skin", transform)
    part.add(*lathe([(0.043, 0.013), (0.031, 0.017), (0.004, 0.012)], 12, False, True),
             "tomato-flesh", transform)
    for i in range(4):
        a = tau * i / 4 + 0.35
        oval(part, (0.021 * cos(a), 0.021 * sin(a), 0.016), (0.006, 0.004, 0.0026),
             "tomato-seed", 5, 3, transform)


def greens():
    part = Part("salad")
    rng = Random(17)
    for i in range(16):
        a = tau * i / 16
        r = rng.uniform(0.016, 0.073) if i < 13 else rng.uniform(-0.051, -0.019)
        leaf(part, (r * cos(a), r * sin(a), 0.048 + 0.004 * (i % 3)),
             rng.uniform(0.15, 0.195), rng.uniform(0.048, 0.073), a * 180 / pi - 90,
             rng.uniform(0.035, 0.072), 2 * i, ("salad-leaf", "salad-shade", "salad-inner")[i % 3],
             "salad-inner" if i % 3 != 2 else "salad-leaf", "salad-vein" if i % 2 == 0 else None)
    for x, y, turn_angle in ((-0.115, -0.083, -40), (0.102, -0.062, 18), (0.032, 0.064, -4)):
        tomato(part, x, y, 0.122, turn_angle)
    for x, y, angle in ((-0.072, 0.044, 19), (0.141, 0.089, 36), (0.04, -0.138, 4)):
        at = move(x, y, 0.122) @ turned(angle) @ turned(-15, "X")
        part.add(*lathe([(0.039, -0.006), (0.044, -0.004), (0.045, 0.006), (0.04, 0.009)], 16, True, False),
                 "cucumber", at)
        part.add(*lathe([(0.04, 0.009), (0.006, 0.011)], 16, False, True), "cucumber-flesh", at)
        for k in range(5):
            a = tau * k / 5
            oval(part, (0.016 * cos(a), 0.016 * sin(a), 0.011), (0.006, 0.003, 0.0015), "salad-inner", 5, 3, at)
    return part


def irregular_round(part, profile, shades, *, ripple=0.025, sides=28):
    loops = []
    for row, (r, z) in enumerate(profile):
        loop = []
        for k in range(sides):
            a = tau * k / sides
            outline = 1 + ripple * (sin(5 * a + row * 0.18) + 0.48 * cos(11 * a - row * 0.4))
            loop.append((r * outline * cos(a), r * outline * sin(a),
                         z + ripple * r * sin(7 * a + row * 0.75)))
        loops.append(loop)
    colored_rings(part, loops, shades)


def burger():
    part = Part("burger")
    irregular_round(part, [(0.176, 0.02), (0.204, 0.035), (0.214, 0.068), (0.199, 0.101), (0.174, 0.107)],
                    lambda row, _: ("bread-base", "bread-side", "bread-top", "bun-crumb")[row])
    irregular_round(part, [(0.184, 0.099), (0.206, 0.114), (0.204, 0.144), (0.185, 0.158)],
                    lambda row, j: "burger-char" if (j * 7 + row) % 9 < 3 else "burger-brown", ripple=0.045)
    part.add([(-0.205, 0.11, 0.14), (-0.103, -0.215, 0.125), (0.016, -0.164, 0.164), (0.188, -0.129, 0.159),
              (0.218, -0.102, 0.129), (0.114, 0.193, 0.146), (0.055, 0.149, 0.165), (-0.137, 0.142, 0.167),
              (0, 0, 0.17)], [(i, (i + 1) % 8, 8) for i in range(8)], "cheese")
    irregular_round(part, [(0.175, 0.163), (0.198, 0.168), (0.195, 0.186), (0.163, 0.193)],
                    lambda row, _: "tomato-flesh" if row == 2 else "tomato-skin")
    for i in range(7):
        a = i * tau / 7
        leaf(part, (0.092 * cos(a), 0.092 * sin(a), 0.182 - 0.004 * (i % 3)), 0.127, 0.059,
             a * 180 / pi - 90, 0.017, 2 * i, "salad-leaf", "salad-inner")
    profile = [(0.173, 0.195), (0.201, 0.201), (0.213, 0.216), (0.209, 0.238),
               (0.182, 0.272), (0.135, 0.296), (0.077, 0.309), (0.007, 0.315)]
    irregular_round(part, profile, lambda row, i: "bread-edge" if row > 3 and (i + row * 3) % 7 < 2
                    else "bread-top" if row > 1 else "bread-side")
    rng = Random(19)
    for i in range(24):
        r = 0.169 * sqrt((i + 0.5) / 24)
        a = i * 2.399963
        z = next(z0 + (z1 - z0) * (r - r0) / (r1 - r0)
                 for (r0, z0), (r1, z1) in zip(profile[3:], profile[4:]) if r1 <= r <= r0)
        oval(part, (0, 0, 0), (0.012, 0.005, 0.004), "sesame", 5, 3,
             move(r * cos(a), r * sin(a), z + 0.004) @ turned(rng.randrange(180)))
    return part


def hotdog():
    part = Part("hotdog")
    profile = [(0, -0.102), (0.044, -0.118), (0.108, -0.110), (0.159, -0.080), (0.167, -0.040),
               (0.145, 0.02), (0.118, 0.065), (0.087, 0.076), (0.047, 0.047),
               (0, -0.008), (-0.056, 0.043), (-0.094, 0.066), (-0.129, 0.054), (-0.154, 0.013),
               (-0.164, -0.045), (-0.143, -0.083), (-0.079, -0.111)]
    loops = []
    sections = 18
    for i in range(sections):
        u = -cos(pi * (i + 0.4) / (sections - 0.2))
        r = sqrt(1 - u ** 6)
        loops.append([(0.30 * u, r * y + 0.012 * u * u, 0.141 + r * z + 0.005 * sin(9 * u + j))
                      for j, (y, z) in enumerate(profile)])
    colored_rings(part, loops, lambda _, j: "bun-crumb" if 6 <= j <= 11 else "bread-top" if 3 <= j <= 5 or 12 <= j <= 14 else "bread-side")
    path = [(-0.317, 0.005, 0.158), (-0.257, -0.008, 0.161), (-0.146, -0.009, 0.177),
            (0, -0.001, 0.181), (0.16, 0.016, 0.179), (0.265, 0.028, 0.166), (0.318, 0.032, 0.156)]
    trace = curve(path, 3)
    radii = curve([0.016, 0.054, 0.058, 0.06, 0.057, 0.055, 0.016], 3)
    loops, frames = swept(trace, radii, (0, 1, 0), n=16)
    colored_rings(part, loops, lambda _, k: "sausage" if k < 6 else "sausage-side")
    mustard = []
    for i in range(2, len(trace) - 2):
        at, _, side, up = frames[i]
        wave = 0.51 * sin(i * 1.12)
        mustard.append(at + (radii[i] + 0.0015) * (sin(wave) * side + cos(wave) * up))
    part.add(*tube(curve(mustard, 3), 0.0068, 6), "mustard")
    return part


def pizza():
    part = Part("pizza")
    profile = [(0.333, 0.021), (0.372, 0.028), (0.397, 0.053), (0.399, 0.079),
               (0.376, 0.105), (0.346, 0.102), (0.324, 0.076), (0.281, 0.069),
               (0.215, 0.075), (0.144, 0.071), (0.067, 0.074), (0.008, 0.073)]
    def baked(row, k):
        if row < 6:
            return ("bread-base", "bread-side", "bread-top", "bread-edge", "bread-top", "bread-side")[row]
        if row == 6 and k % 7 != 1:
            return "sauce"
        if (row * 11 + k * 3) % 17 < 2:
            return "pizza-toast"
        return "pizza-pale" if (row * 7 + k) % 11 < 4 else "pizza-cheese"

    irregular_round(part, profile, baked, ripple=0.034, sides=36)
    rng = Random(44)
    for i in range(13):
        a = i * 2.399963 + rng.uniform(-0.24, 0.24)
        r = 0.283 * sqrt((i + 0.4) / 13) * rng.uniform(0.91, 1.08)
        x, y = r * cos(a), r * sin(a)
        width = rng.uniform(0.032, 0.047)
        at = move(x, y, 0.073) @ turned(rng.uniform(-16, 16), "X")
        part.add(*lathe([(width * 0.87, 0), (width, 0.006), (width * 0.92, 0.014)], 13, True, False),
                 "pepperoni-edge", at)
        part.add(*lathe([(width * 0.92, 0.014), (width * 0.62, 0.010), (0.003, 0.010)], 13, False, True),
                 "pepperoni", at)
        for j in range(2):
            theta = a + 1.9 * j
            oval(part, (0.019 * cos(theta), 0.016 * sin(theta), 0.011), (0.0045, 0.003, 0.002),
                 "pepperoni-fleck", 5, 3, at)
    for x, y, angle in ((-0.179, 0.071, -30), (0.102, -0.177, 48), (0.142, 0.119, 13), (-0.073, -0.067, 114)):
        leaf(part, (x, y, 0.076), 0.081, 0.019, angle, 0.016, 2, "salad-shade", "salad-leaf", "salad-vein")
    return part
