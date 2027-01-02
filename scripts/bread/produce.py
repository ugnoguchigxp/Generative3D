"""Whole vegetables for the kitchen. The cuts, stalks and leaves are geometric."""
from math import cos, exp, pi, sin, sqrt, tau
from random import Random

from mathutils import Vector
from kit import Part, STUFFS, curve, rings, tube
from measuring import move, turned
from kitchen import colored_rings, oval, turn

COLORS = {
    "cob-core": "bda16a", "corn-shadow": "af854a", "corn-gold": "d9ad59",
    "corn-sun": "e6c175", "corn-pale": "ecd28e", "corn-stem": "9a9d69",
    "husk": "869553", "husk-dark": "657546", "husk-rib": "adac72", "corn-silk": "beaa77",
    "broccoli-cut": "c5cfa4", "broccoli-fiber": "a7ba83", "broccoli-stem": "8ca568",
    "broccoli-branch": "688650", "broccoli-leaf": "62804f", "broccoli-midvein": "9bb278",
    "broccoli-shade": "3c5840", "broccoli-green": "4d7049", "broccoli-buds": "628553",
    "broccoli-light": "75925d",
    "asparagus-cut": "c0c797", "asparagus-stalk": "83995f", "asparagus-deep": "596e46",
    "asparagus-sun": "9dab6d", "asparagus-bract": "677748",
    "asparagus-tip": "526545", "asparagus-purple": "807167",
    "cabbage-core": "c9ce9c", "cabbage-pale": "b8c490", "cabbage-green": "97a972",
    "cabbage-edge": "85975e", "cabbage-shadow": "718458", "cabbage-rib": "c8cfa0",
    "lettuce-dark": "526e43", "lettuce-green": "67874e", "lettuce-lime": "8fa962",
    "lettuce-heart": "aabd7c", "lettuce-rib": "b3c583",
}
STUFFS.update({name: (tuple(channel / 255 for channel in bytes.fromhex(color)), 0) for name, color in COLORS.items()})


def patch(part, rows, shade, *, reverse=False):
    """An open surface, with colour chosen for each of its quads."""
    width = len(rows[0])
    faces = [(i * width + j, i * width + j + 1, (i + 1) * width + j + 1, (i + 1) * width + j)
             for i in range(len(rows) - 1) for j in range(width - 1)]
    if reverse:
        faces = [face[::-1] for face in faces]
    first = len(part.faces)
    part.add([point for row in rows for point in row], faces, shade(0, 0))
    for i, _ in enumerate(faces):
        part.stuffs[first + i] = shade(*divmod(i, width - 1))


def corn():
    part = Part("corn")
    rng = Random(73)
    # The centre runs along X. Its small cylindrical tip and thick base are visible past the kernels.
    axis_z = 0.128
    def cob_radius(x):
        t = (x + 0.28) / 0.56
        return 0.094 * (0.86 + 0.23 * sin(pi * t) - 0.19 * t - 0.40 * t ** 5)

    def on_cob(x, angle, shell):
        r = cob_radius(x) * shell
        return x, r * cos(angle) + 0.017 * sin(pi * (x + 0.28) / 0.56), axis_z + r * sin(angle)

    core_rows = [(-0.301, 0.43), (-0.28, 0.92), (-0.255, 1), (-0.16, 1), (0.0, 1),
                 (0.14, 1), (0.232, 1), (0.268, 0.81), (0.288, 0.42), (0.298, 0.10)]
    colored_rings(part, [[on_cob(x, tau * k / 24, reach) for k in range(24)] for x, reach in core_rows],
                  lambda row, _: "corn-stem" if row == 0 else "cob-core")
    # Separate rounded crowns meet just at the shoulders. The recessed grooves read in an end or overhead view.
    columns, rows = 12, 15
    pitch = 0.535 / rows
    turn_pitch = tau / columns
    chamfer = [(-1, -0.56), (-0.55, -1), (0.55, -1), (1, -0.56),
               (1, 0.56), (0.55, 1), (-0.55, 1), (-1, 0.56)]
    for col in range(columns):
        a = (col + 0.5) * turn_pitch
        for row in range(rows):
            t = (row + 0.5) / rows
            x = -0.27 + (row + 0.5) * pitch + 0.0058 * sin(a * 2 + t * 2)
            angle = a + 0.037 * sin(row * 0.42 + col * 0.48)
            width = pitch * rng.uniform(0.463, 0.5)
            span = turn_pitch * rng.uniform(0.454, 0.49)
            swell = rng.uniform(0.155, 0.245)
            outline = [[on_cob(x + u * width * size, angle + v * span * size, radius)
                        for u, v in reversed(chamfer)]
                       for size, radius in ((1, 1), (0.87, 1 + swell))]
            places, faces = rings(outline, False, False)
            n = len(chamfer)
            crown = on_cob(x, angle, 1 + swell + 0.082)
            cap = [(n + i, n + (i + 1) % n, 2 * n) for i in range(n)]
            hue = rng.choices(("corn-gold", "corn-sun", "corn-pale"), (6, 10, 3))[0]
            first = len(part.faces)
            part.add([*places, crown], [*faces, *cap], hue)
            if col % 3 == 1:
                part.stuffs[first:first+n] = ["corn-shadow"] * n

    for i, (width, angle, spread, belly) in enumerate(((0.078, 1.92, 0.16, 0.053),
                                                        (0.067, 3.15, -0.16, 0.022),
                                                        (0.072, 0.63, 0.17, 0.042))):
        strip = []
        for row in range(11):
            t = row / 10
            blade = width * (0.13 + 0.87 * sin(pi * t) ** 0.81) * (1 - 0.94 * t ** 5)
            x = -0.252 - 0.227 * t + 0.076 * t * t
            curve_y = 0.068 * cos(angle) + spread * t
            lift = 0.084 + belly * sin(pi * t) - 0.043 * t + (0.034 if i == 0 else -0.014) * t * t
            strip.append([(x + 0.010 * across * sin(pi * t), curve_y + across * blade,
                           lift + 0.015 * abs(across) ** 1.7 * sin(pi * t) + 0.009 * across * t * t)
                          for across in (-1, -0.71, -0.36, -0.08, 0.08, 0.36, 0.71, 1)])
        patch(part, strip, lambda row, col: "husk-rib" if col == 3 else "husk-dark" if col in (0, 6) else "husk")
    for i in range(5):
        x, y, z = on_cob(0.264, 0.29 + i * 0.59, 0.83)
        path = curve([(x, y, z), (0.285, y + 0.008, z + 0.008), (0.309, y - 0.003 * i, z + 0.008),
                      (0.318 + 0.004 * i, y - 0.011, z + 0.004)], 2)
        part.add(*tube(path, 0.0015, 4), "corn-silk")
    return part


def broccoli():
    part = Part("broccoli")
    rng = Random(39)

    # The cut is a separate face of the stalk, with pale pith and a fibrous outer ring.
    sides = 20
    stalk = [(0.048, 0.010), (0.055, 0.015), (0.058, 0.036), (0.056, 0.081),
             (0.052, 0.119), (0.060, 0.157), (0.069, 0.181)]
    trunk = []
    for r, z in stalk:
        t = z / stalk[-1][1]
        trunk.append([(-0.052 + 0.050 * t ** 1.4 + r * cos(a) * (1 + 0.07 * cos(5*a)),
                       -0.024 + 0.041 * t + r * sin(a) * (0.87 + 0.082 * sin(4*a + t)),
                       z + 0.073 * r * cos(a) * (1 - t))
                      for a in (tau*k/sides for k in range(sides))])
    colored_rings(part, trunk, lambda row, k: "broccoli-fiber" if row < 4 and (k+1)%6 < 2 else "broccoli-stem")
    cuts = [[(cx + (x-cx)*reach, cy+(y-cy)*reach, z - 0.0014*(1-reach))
             for x,y,z in reversed(trunk[0])] for cx, cy, reach in ((-0.052, -0.024, 0.97), (-0.052, -0.024, 0.12))]
    colored_rings(part, cuts, lambda *_: "broccoli-cut", low=False)

    # Four broad forks carry smaller branchlets, each ending directly under a flower cluster.
    forks = ((-0.063, -0.049, 0.187), (0.050, -0.057, 0.202),
             (0.076, 0.044, 0.213), (-0.035, 0.057, 0.216))
    for x,y,z in forks:
        path = curve([(-0.021,0.005,0.131),(0.45*x,0.54*y,0.175),(x,y,z)],3)
        part.add(*tube(path, curve((0.037,0.035,0.023),3), 8), "broccoli-stem")
    # The smallest, shaded clusters close the spaces where the main florets meet.
    shadow_crown = []
    for row,(r,z) in enumerate(((0.28,0.179),(0.72,0.212),(0.96,0.246),
                                (1,0.274),(0.75,0.300),(0.04,0.314))):
        shadow_crown.append([(0.010+r*0.177*cos(a)*(1+0.11*sin(6*a)),
                              0.005+r*0.126*sin(a),
                              z+0.009*r*sin(5*a+row*0.54))
                             for a in (tau*k/16 for k in range(16))])
    colored_rings(part,shadow_crown,lambda row,k: "broccoli-shade" if row < 2 else
                  "broccoli-buds" if (row*3+k)%13 < 3 else "broccoli-green")
    florets = [
        (0,-0.158,-0.042,0.252,0.055), (0,-0.091,-0.104,0.262,0.060),
        (1,-0.006,-0.117,0.274,0.061), (1,0.083,-0.101,0.273,0.056),
        (1,0.159,-0.062,0.286,0.060), (2,0.183,0.018,0.291,0.053),
        (2,0.135,0.093,0.292,0.060), (2,0.054,0.128,0.309,0.057),
        (3,-0.039,0.126,0.294,0.057), (3,-0.124,0.088,0.281,0.063),
        (3,-0.169,0.034,0.273,0.060), (0,-0.073,-0.018,0.302,0.064),
        (1,0.014,-0.041,0.312,0.061), (2,0.071,0.035,0.313,0.063),
        (3,-0.031,0.045,0.332,0.061),
    ]
    for index,(fork,x,y,z,r) in enumerate(florets):
        bx,by,bz = forks[fork]
        path = curve([(bx,by,bz),((bx+x)*0.51,(by+y)*0.51,z-0.058),(x,y,z-0.019)],2)
        part.add(*tube(path, curve((0.020,0.018,0.011),2), 6), "broccoli-branch")
        phase = rng.uniform(0,tau)

        def cap(d,a):
            rim = 1 + 0.073*sin(4*a + phase) + 0.061*cos(7*a - phase*0.7)
            px = x+r*d*rim*cos(a)
            py = y+r*d*rim*sin(a)*0.9
            h = r*(0.048 + 0.61*max(0,1-d*d)**0.62)
            h += r*d*(0.049*sin(5*a+phase)+0.026*cos(8*a+phase))
            return px,py,z+h

        # Joined domes fill the shadowed volume. Their surfaces carry hundreds of raised closed buds.
        bands = [0.31, 0.79, 1.0, 0.83, 0.50, 0.019]
        crown = []
        for j,d in enumerate(bands):
            ring = [cap(d,tau*k/12) for k in range(12)]
            if j < 2:
                ring = [(px,py,z-r*(0.54-0.22*j)) for px,py,_ in ring]
            crown.append(ring)
        colored_rings(part,crown,lambda row,k: "broccoli-shade" if row == 0 else
                      "broccoli-green" if (row*7+k+index)%13 < 9 else "broccoli-buds")

        buds = 23
        for j in range(buds):
            a = j*2.399963 + phase + rng.uniform(-0.13,0.13)
            d = sqrt((j+0.4)/buds)*rng.uniform(0.89,1.01)
            center = Vector(cap(d,a))
            outward = Vector((0.86*d*cos(a),0.94*d*sin(a),1.04)).normalized()
            u = outward.orthogonal().normalized()
            v = outward.cross(u)
            radius = rng.uniform(0.0074,0.0124)*(r/0.060)
            height = rng.uniform(0.46,0.72)*radius
            below = center - outward * (radius * 0.18)
            rim = [below + radius*(1+0.10*sin(k*2.9+j))*(cos(k*tau/5)*u+sin(k*tau/5)*v) for k in range(5)]
            point = center + outward * height + u * (radius*0.13*sin(j+phase))
            colors = ("broccoli-green", "broccoli-buds", "broccoli-buds", "broccoli-light")
            part.add([*rim,point], [(k,(k+1)%5,5) for k in range(5)], rng.choice(colors))

    # Two small leaves remain below the crown rather than hiding the taper of the stalk.
    for sign in (-1, 1):
        strip = []
        for i in range(11):
            t = i / 10
            breadth = 0.049 * (0.03 + 0.97*sin(pi*t)**0.77)
            x = -0.016 + sign*(0.023 + 0.135*t)
            y = -0.009 - 0.056*t + 0.032*sin(3*t)
            z = 0.101 + (0.107 if sign == -1 else 0.152)*t + 0.017*sin(3*t)
            strip.append([(x+0.016*side*t,y+breadth*side,
                           z+0.015*side**2*sin(pi*t)+0.004*cos(17*t+sign)*side)
                          for side in (-1,-0.61,-0.25,0,0.25,0.61,1)])
        patch(part, strip,lambda _,k: "broccoli-midvein" if k == 2 else "broccoli-leaf",
              reverse=sign == 1)
    return part


def asparagus():
    part = Part("asparagus")
    rng = Random(98)
    poses = ((-0.015, -0.092, 0.036, 9, 1.02), (0.020, -0.041, 0.042, -7, 0.97),
             (-0.026, 0.006, 0.037, 11, 0.90), (0.035, 0.055, 0.048, 5, 1.01),
             (-0.020, 0.087, 0.038, 21, 0.93))
    for index, (x, y, z, yaw, length) in enumerate(poses):
        at = move(x, y, z) @ turned(yaw)
        # The shaft runs under the overlapping bracts and narrows to a soft point.
        def place(u, a, r):
            return ((u - 0.51) * 0.615 * length, 0.012 * sin(pi * u + index * 0.7) + r * cos(a),
                    0.023 * u * u + 0.008 * sin(pi * u) + r * sin(a))
        profile = [(0.000, 0.023), (0.014, 0.027), (0.091, 0.027), (0.30, 0.025),
                   (0.53, 0.024), (0.73, 0.023), (0.81, 0.029), (0.87, 0.028),
                   (0.925, 0.022), (0.966, 0.014), (0.998, 0.002)]
        crown = [[place(u, k * tau / 14, r) for k in range(14)] for u, r in profile]
        colored_rings(part, crown, lambda band, k: "asparagus-cut" if band == 0 else
                      "asparagus-tip" if band >= 6 else "asparagus-sun" if k in (2,3,4) else "asparagus-stalk",
                      transform=at)
        for n in range(17):
            a = n * 2.399963 + index
            top = n >= 4
            u = (0.11 + n * 0.168) if not top else (0.719 + (n - 4) * 0.019)
            radius = 0.025 if not top else 0.029 * (1 - max(0, u - 0.87) * 6.4)
            span = 0.29 if not top else 0.36
            back = u - (0.041 if top else 0.024)
            tip = u + (0.049 if top else 0.031)
            cp = [place(back, a - span * 0.61, radius * 0.91),
                  place(u, a - span, radius * 1.03), place(tip, a, radius * 0.81),
                  place(u, a + span, radius * 1.03),
                  place(back, a + span * 0.61, radius * 0.91),
                  place(u + 0.006, a, radius * rng.uniform(1.11, 1.22))]
            hue = "asparagus-purple" if (n + index) % 5 == 0 else "asparagus-bract" if top else "asparagus-deep"
            part.add(cp, [(j, (j+1)%5, 5) for j in range(5)], hue, at)
    return part


def cabbage():
    part = Part("cabbage")
    oval(part, (0, 0, 0.191), (0.213, 0.209, 0.173), "cabbage-core", 32, 15)
    # The wraps are radially nested, so an overlap shows the edge of a leaf.
    leaves = [
        (0.68, 0.99, 1.44, "cabbage-pale"),
        (2.78, 1.01, 1.49, "cabbage-core"),
        (4.86, 0.98, 1.44, "cabbage-pale"),
        (0.04, 1.12, 0.91, "cabbage-green"),
        (1.12, 1.08, 0.97, "cabbage-pale"),
        (2.17, 1.13, 0.79, "cabbage-green"),
        (3.24, 1.14, 0.90, "cabbage-edge"),
        (4.31, 1.08, 0.97, "cabbage-green"),
        (5.32, 1.12, 0.89, "cabbage-green"),
    ]
    branches = (0.21, 0.36, 0.50, 0.64, 0.77)
    for i, (yaw, broad, curl, shade) in enumerate(leaves):
        def surface(t, side):
            vertical = -1.22 + (1.22 + curl) * t - 0.17 * t ** 4 * side * side
            wave = sin(7 * side + i) + 0.53 * cos(12 * side - i * 0.7)
            vertical += 0.037 * t ** 4 * wave
            reach = broad * (0.54 + 0.46 * sin(pi * t) ** 0.68)
            a = yaw + reach * side + 0.11 * t * t
            bend = 0.012 * t ** 4 * (1 + 0.39 * abs(side) * wave)
            scale = 1.035 + 0.031 * i + 0.018 * cos(vertical) + bend
            ribs = min(abs(t - root - 0.18 * abs(side) ** 1.25) for root in branches)
            rib = (0.003 * exp(-(side / 0.115) ** 2) + 0.0016 * exp(-(ribs / 0.020) ** 2)) * sin(pi * t)
            return (cos(a) * (0.211 * scale * cos(vertical) + rib),
                    sin(a) * (0.208 * scale * cos(vertical) + rib),
                    0.198 + 0.159 * scale * sin(vertical))

        def color(row, column):
            t = (row + 0.5) / 18
            side = abs(column + 0.5 - 9) / 9
            branch = min(abs(t - root - 0.18 * side ** 1.25) for root in branches)
            if t < 0.84 and (side < 0.08 or side < 0.71 and branch < 0.023):
                return "cabbage-rib" if side < 0.09 else "cabbage-pale"
            return "cabbage-shadow" if i >= 5 and t < 0.43 and side > 0.75 else shade

        loop = [[surface(row / 18, (col - 9) / 9) for col in range(19)] for row in range(19)]
        patch(part, loop, color)
    return part


def lettuce():
    part = Part("lettuce")
    turn(part, [(0.063, 0.011), (0.088, 0.026), (0.090, 0.059), (0.038, 0.121)],
         "lettuce-heart", 18)
    rng = Random(17)
    for i in range(15):
        a = i * 2.399963
        layer = 0 if i < 6 else 1 if i < 11 else 2
        long = (0.265, 0.181, 0.117)[layer] * rng.uniform(0.90, 1.10)
        broad = (0.103, 0.080, 0.058)[layer] * rng.uniform(0.91, 1.05)
        tall = (0.083, 0.177, 0.204)[layer] * rng.uniform(0.88, 1.11)
        p0 = (0.047, 0.029, 0.014)[layer]
        def surface(t, side):
            leaf_width = broad * sin(pi * t ** 0.82) ** 0.53 + 0.010 * t
            margin = abs(side) ** 2.85
            waves = sin(12 * pi * t + i * 0.53 + side * 1.3) + 0.39 * cos(23 * pi * t - side * 2.8)
            across = side * leaf_width * (1 + 0.111 * margin * waves) + 0.012 * sin(pi * t + i) * t
            out = p0 + long * t * (1 - 0.09 * side * side) - 0.018 * t ** 4 * margin * waves
            lift = (0.037 + tall * (t + 0.23 * sin(pi * t))) + 0.050 * side * side * sin(pi * t)
            z = lift + (0.009 + 0.006 * t) * margin * waves * t - 0.022 * t ** 4
            return (out * cos(a) - across * sin(a), out * sin(a) + across * cos(a), z)

        points = [[surface(row / 16, (col - 5) / 5) for col in range(11)] for row in range(17)]
        inner = ("lettuce-green", "lettuce-lime", "lettuce-heart")[layer]
        patch(part, points, lambda row, col: "lettuce-rib" if col in (4, 5) and row < 12 else
              "lettuce-dark" if col in (0, 9) and layer == 0 and (row + i) % 6 < 2 else inner,
              reverse=True)
        rib = [surface(t, 0) for t in (0.04, 0.16, 0.29, 0.43, 0.56, 0.70, 0.84, 0.92)]
        part.add(*tube([(x, y, z + 0.002) for x, y, z in rib],
                       (0.007, 0.007, 0.006, 0.005, 0.004, 0.003, 0.0015, 0.0007), 5), "lettuce-rib")
    return part
