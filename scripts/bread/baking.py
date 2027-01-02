"""Baked sweets and crackers. Each prop rests on its own base, Z up."""
from math import cos, exp, pi, sin, sqrt, tau
from random import Random

from kit import Part, STUFFS, lathe, rings, tube
from measuring import move, turned
from kitchen import colored_rings, oval

COLORS = {
    "wafer-shadow": "8d613f", "wafer-edge": "be8b55", "wafer": "d7ac70", "wafer-light": "e7c790",
    "salt-flake": "eee0bf", "biscuit-darker": "a46a40", "biscuit-toasted": "bf8c55",
    "biscuit-butter": "dcb47a", "biscuit-stamp": "e2c28f", "biscuit-hole": "9c7149",
    "cookie-base": "926040", "cookie-crack": "a8754e", "cookie-top": "bd8b5d",
    "cookie-crumb": "d4a77c", "choc-dark": "563b32", "choc-light": "745045",
    "cake-gold": "d2ab73", "cake-sponge": "e9cd9b", "cake-pore": "c7a471",
    "icing-shadow": "d6cab5", "icing": "f1e5d3", "icing-top": "f6edde",
    "whipped": "ebdbc0", "berry": "a44b47", "berry-tip": "b66356",
    "berry-flesh": "ce8375", "berry-core": "e7bda3", "berry-seed": "e3bb88",
    "berry-top": "667d4b", "puff-base": "936143", "puff-crust": "b98450",
    "puff-gold": "d0a063", "puff-sugar": "e6cfaa", "puff-cut": "e3bf8b",
    "vanilla": "ecd6ac", "vanilla-shade": "d4b68c",
}
STUFFS.update({name: (tuple(c / 255 for c in bytes.fromhex(value)), 0) for name, value in COLORS.items()})


def crackers():
    part = Part("crackers")
    rng = Random(210)
    across, down = 4, 3
    w, h = 0.095, 0.083
    outline = [(-1, -1), (0, -1), (1, -1), (1, 0), (1, 1), (0, 1), (-1, 1), (-1, 0)]
    for x, y, z, turn in ((-0.07, -0.04, 0.014, -19), (0.069, 0.05, 0.049, 14)):
        transform = move(x, y, z) @ turned(turn)
        for i in range(across):
            for j in range(down):
                at_x, at_y = (i - (across - 1) / 2) * w, (j - (down - 1) / 2) * h
                dent = rng.uniform(0.007, 0.011)
                loops = [[(at_x + ox * w / 2, at_y + oy * h / 2, 0.011) for ox, oy in outline]]
                for radius, face in ((dent * 1.22, 0.017), (dent, 0.012), (dent * 0.55, 0.007)):
                    loops.append([(at_x + radius * cos(tau * k / 8 - 3 * pi / 4),
                                   at_y + radius * sin(tau * k / 8 - 3 * pi / 4), face) for k in range(8)])
                colored_rings(part, loops, lambda row, k: ("wafer" if (i + 2 * j + k) % 5 < 3 else "wafer-light")
                              if row == 0 else ("wafer-edge" if row == 1 else "wafer-shadow"), low=False, transform=transform)
                for k in range(2):
                    corner_x = at_x + rng.choice((-1, 1)) * rng.uniform(0.019, 0.036)
                    corner_y = at_y + rng.choice((-1, 1)) * rng.uniform(0.015, 0.032)
                    oval(part, (corner_x, corner_y, 0.015), (0.005, 0.004, 0.0026), "salt-flake", 5, 3, transform)
        side = []
        for x0, y0, dx, dy, count in ((-2*w, -1.5*h, w/2, 0, 8), (2*w, -1.5*h, 0, h/2, 6),
                                      (2*w, 1.5*h, -w/2, 0, 8), (-2*w, 1.5*h, 0, -h/2, 6)):
            side.extend((x0 + dx * k, y0 + dy * k) for k in range(count))
        colored_rings(part, [[(px * scale, py * scale, hz) for px, py in side]
                             for scale, hz in ((0.98, -0.012), (1.012, -0.007), (1, 0.011))],
                      lambda row, k: "wafer-edge" if row == 0 or k % 4 == 1 else "wafer",
                      high=False, transform=transform)
    return part


def biscuits():
    part = Part("biscuits")
    sides = 66
    for x, y, z, angle in ((-0.107, -0.086, 0.019, -12), (0.075, 0.071, 0.055, 17)):
        transform = move(x, y, z) @ turned(angle)
        profile = [(0.147, -0.016), (0.17, -0.01), (0.177, 0.003), (0.174, 0.019),
                   (0.156, 0.024), (0.147, 0.020), (0.135, 0.026), (0.122, 0.019),
                   (0.104, 0.017), (0.007, 0.019)]
        loops = []
        for row, (r, h) in enumerate(profile):
            loop = []
            for k in range(sides):
                a = tau * k / sides
                lobes = 0.0075 * cos(22 * a) * min(1, max(0, (r - 0.129) / 0.029))
                loop.append(((r + lobes) * cos(a), (r + lobes) * sin(a), h + 0.0015 * cos(5 * a + row) * r / 0.177))
            loops.append(loop)
        shades = ("biscuit-darker", "biscuit-toasted", "biscuit-butter", "biscuit-stamp",
                  "biscuit-toasted", "biscuit-stamp", "biscuit-butter", "biscuit-toasted", "biscuit-butter")
        colored_rings(part, loops, lambda row, _: shades[row], transform=transform)
        for k in range(9):
            a = tau * k / 8
            stem = 0.075 if k < 8 else 0
            positions, faces = lathe([(0.009, 0.019), (0.007, 0.0205), (0.003, 0.021)], 8, False)
            part.add([(xx + stem * cos(a), yy + stem * sin(a), zz) for xx, yy, zz in positions],
                     faces, "biscuit-hole", transform)
        for k in range(8):
            a = tau * (k + 0.5) / 8
            path = [(r * cos(a + bend), r * sin(a + bend), 0.0198)
                    for r, bend in ((0.038, -0.15), (0.058, -0.08), (0.085, 0.025), (0.099, 0.05))]
            part.add(*tube(path, 0.0029, 5), "biscuit-stamp", transform)
    return part


def cookies():
    part = Part("cookies")
    rng = Random(49)
    sides = 52
    for x, y, z, angle, size in ((-0.124, -0.073, 0.020, -14, 1.05), (0.096, 0.068, 0.048, 17, 0.99)):
        transform = move(x, y, z) @ turned(angle)
        cracks = [(i * tau / 9 + rng.uniform(-0.19, 0.19), rng.uniform(0.052, 0.175))
                  for i in range(9)]

        def skin(r, a):
            crack = max(0, max((cos(a - start - 0.26 * sin(30 * r + start)) - 0.993) / 0.007
                               * exp(-((r - near) / 0.056) ** 2) for start, near in cracks))
            edge = 1 + 0.043 * sin(9 * a) + 0.025 * cos(5 * a + 1)
            h = 0.017 + 0.021 * max(0, 1 - (r / 0.185) ** 2) - crack * 0.008
            h += 0.0035 * sin(52 * r + 6 * a) * sin(6 * a + 1)
            return edge, h, crack

        radii = (0.153, 0.174, 0.18, 0.177, 0.15, 0.122, 0.093, 0.067, 0.039, 0.006)
        loops = []
        for row, r in enumerate(radii):
            loop = []
            for k in range(sides):
                a = tau * k / sides
                edge, h, _ = skin(r, a)
                if row < 3:
                    h = (-0.014, -0.007, 0.004)[row] + 0.003 * sin(5 * a)
                loop.append((r * edge * cos(a) * size, r * edge * sin(a) * size, h))
            loops.append(loop)

        def shade(row, k):
            a = tau * k / sides
            _, _, crack = skin(radii[row], a)
            if row <= 1:
                return "cookie-base"
            if crack > 0.43 or (k * 3 + row) % 17 < 2:
                return "cookie-crack"
            return "cookie-crumb" if (k * 7 + row * 3) % 19 < 4 else "cookie-top"

        colored_rings(part, loops, shade, transform=transform)
        for i in range(17):
            r, a = 0.154 * sqrt((i + 0.35) / 17), i * 2.399963 + rng.uniform(-0.12, 0.12)
            edge, h, _ = skin(r, a)
            chunk = rng.uniform(0.009, 0.021)
            oval(part, (r * edge * cos(a) * size, r * edge * sin(a) * size, h),
                 (chunk * 1.2, chunk * 0.82, chunk * 0.57),
                 "choc-light" if i % 4 == 0 else "choc-dark", 6, 4, transform)
    return part


def cream_swirl(part, at, size, high, color, shade, phase=0):
    sides = 32
    loops = []
    for row, (r, h) in enumerate(((0.82, 0), (1, 0.13), (0.86, 0.32), (0.63, 0.58), (0.38, 0.79), (0.065, 1))):
        loop = []
        for k in range(sides):
            a = tau * k / sides
            radius = size * r * (1 + 0.14 * cos(8 * a + row * 0.83 + phase))
            loop.append((at[0] + radius * cos(a) + h * h * size * 0.14,
                         at[1] + radius * sin(a), at[2] + high * h))
        loops.append(loop)
    colored_rings(part, loops, lambda row, k: shade if row < 3 and cos(tau * k / 4 + row * 0.83 + phase) < -0.4 else color)


def strawberry(part, at, size, turn):
    transform = move(*at) @ turned(turn) @ turned(24, "X")
    profile = [(0.09, -0.78), (0.28, -0.61), (0.53, -0.34), (0.68, -0.06),
               (0.72, 0.24), (0.56, 0.42), (0.22, 0.46)]
    sides = 20
    loops = [[(r * size * cos(a) * (1 + 0.06 * cos(3 * a)), r * size * sin(a), h * size)
              for a in (tau * k / sides for k in range(sides))] for r, h in profile]
    colored_rings(part, loops, lambda row, k: "berry-tip" if (row * 5 + k) % 11 < 3 else "berry", transform=transform)
    for row in range(1, 5):
        r, h = profile[row]
        for j in range(6):
            a = tau * (j + row * 0.52) / 6
            rd = size * r * (1 + 0.06 * cos(3 * a))
            oval(part, (rd * cos(a), rd * sin(a), size * h), (0.040 * size, 0.033 * size, 0.036 * size),
                 "berry-seed", 5, 3, transform)
    leaves = [(0, 0.0, size * 0.492)]
    for k in range(10):
        r = size * (0.40 if k % 2 else 0.14)
        a = tau * k / 10
        leaves.append((r * cos(a), r * sin(a), size * (0.432 + 0.032 * cos(a))))
    part.add(leaves, [(0, i + 1, (i + 1) % 10 + 1) for i in range(10)], "berry-top", transform)


def cake():
    part = Part("cake")
    rng = Random(74)
    # The curved back and two cut faces follow the same layered slice.
    edge = [(-0.26, -0.09), (-0.219, -0.119)]
    edge += [(0.249 * cos(a) + 0.065, 0.249 * sin(a) + 0.035)
             for a in (-0.69 + k * 1.64 / 15 for k in range(16))]
    edge += [(0.167, 0.225), (0.123, 0.211), (-0.256, -0.059)]
    profile = [(0.98, 0.024), (1, 0.038), (1, 0.090), (1.005, 0.103), (1, 0.129),
               (0.997, 0.142), (0.994, 0.192), (0.997, 0.205), (1.005, 0.220), (0.97, 0.233), (0.73, 0.234)]
    shades = ("cake-gold", "cake-sponge", "icing-shadow", "icing", "cake-gold", "cake-sponge",
              "icing-shadow", "icing", "icing-top", "icing-top")
    loops = [[(x * shrink, y * shrink, z + 0.0018 * cos(i * 3.2 + row)) for i, (x, y) in enumerate(edge)]
             for row, (shrink, z) in enumerate(profile)]
    colored_rings(part, loops, lambda row, _: shades[row])
    for first, last in ((edge[1], edge[2]), (edge[-2], edge[-1])):
        dx, dy = last[0] - first[0], last[1] - first[1]
        for i in range(18):
            u = rng.uniform(0.04, 0.96)
            z = rng.uniform(0.044, 0.089) + (0.10 if i % 2 else 0)
            x, y = first[0] + u * dx, first[1] + u * dy
            oval(part, (x + 0.005 * dy, y - 0.005 * dx, z), (0.006, 0.006, 0.003),
                 "cake-pore", 5, 3)
        for i in range(4):
            u = (i + 0.83) / 5
            x, y = first[0] + u * dx, first[1] + u * dy
            oval(part, (x + 0.010 * dy, y - 0.010 * dx, 0.116),
                 (0.024, 0.014, 0.010), "berry-flesh", 9, 4)
    for i, (x, y) in enumerate(((-0.109, -0.048), (0.015, -0.028), (0.151, -0.065), (0.181, 0.102))):
        cream_swirl(part, (x, y, 0.224), 0.042 if i != 0 else 0.034, 0.051, "icing-top", "whipped", i)
    for x, y, angle, scale in ((0.078, 0.033, 22, 0.073), (0.217, 0.018, -21, 0.067), (0.094, 0.101, 48, 0.057)):
        strawberry(part, (x, y, 0.275), scale, angle)
    return part


def cream_puff():
    part = Part("cream-puff")
    sides = 52
    def crust(profile, top):
        loops = []
        for row, (r, h) in enumerate(profile):
            loop = []
            for k in range(sides):
                a = tau * k / sides
                flute = min(1, r / 0.09) * (0.066 * sin(7 * a - row * 0.59) + 0.047 * sin(13 * a + row * 0.97))
                z = h + min(0.017, r / 9) * (0.65 * sin(4 * a + row) + 0.35 * cos(9 * a - row * 0.7))
                loop.append(((r * (1 + flute)) * cos(a) + (0.013 if top else 0), (r * (1 + flute)) * sin(a), z))
            loops.append(loop)

        def shade(row, k):
            a = tau * k / sides
            if row == 0:
                return "puff-cut" if top else "puff-base"
            if top and row >= 3 and cos(a * 9 + row * 0.9) + 0.53 * sin(a * 24 - row) > 0.36:
                return "puff-sugar"
            return "puff-crust" if sin(a * 7 - row * 0.4) < -0.47 else "puff-gold"

        colored_rings(part, loops, shade)

    crust(((0.12, 0.023), (0.16, 0.041), (0.183, 0.076), (0.18, 0.109), (0.163, 0.132), (0.121, 0.13)), False)
    filling = []
    for row, (r, z) in enumerate(((0.141, 0.111), (0.163, 0.123), (0.174, 0.138),
                                  (0.167, 0.155), (0.151, 0.167), (0.124, 0.177))):
        loop = []
        for k in range(64):
            a = tau * k / 64
            radius = r + 0.010 * cos(12 * a - 0.38 * row) + 0.004 * cos(5 * a + row * 0.22)
            loop.append((radius * cos(a), radius * sin(a), z + 0.006 * sin(5 * a + row * 0.31)))
        filling.append(loop)
    colored_rings(part, filling, lambda row, k: "vanilla-shade" if row == 0 or (row == 1 and k % 5 == 0) else "vanilla")
    crust(((0.12, 0.167), (0.166, 0.177), (0.187, 0.204), (0.174, 0.234), (0.154, 0.267),
           (0.121, 0.288), (0.077, 0.302), (0.036, 0.308), (0.006, 0.308)), True)
    return part
