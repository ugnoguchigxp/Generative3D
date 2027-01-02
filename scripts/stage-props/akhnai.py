"""Clay, bread, masonry and the changes the sages see in the tale of the oven."""
from math import cos, pi, sin
from random import Random

import kit
from kit import Part, ball, block, lathe, rings, tube
from measuring import done


def finish(name, *parts):
    done(name, solid=parts, far=0.042, least=0.71)


def ceramic(part, radius, low, high, colour, inner=None, first=0, last=32):
    """A fired ring whose grain and shade vary round its circumference."""
    inner = inner or radius - 0.052
    profile = [
        (radius - 0.007, low), (radius, low + 0.012),
        (radius, high - 0.014), (radius - 0.008, high),
        (inner, high), (inner, low), (radius - 0.007, low),
    ]
    arcs = [[(r * cos(i * pi / 16), r * sin(i * pi / 16), z)
             for i in range(first, last + 1)] for r, z in profile]
    for j, (base, top) in enumerate(zip(arcs, arcs[1:])):
        for i in range(len(base) - 1):
            shade = "hollow" if j == 4 else colour
            part.add([base[i], base[i + 1], top[i + 1], top[i]], [(0, 1, 2, 3)], shade)
    if last - first != 32:
        for index, side in ((0, 1), (-1, -1)):
            part.add([points[index] for points in arcs[:-1]], [tuple(range(6))[::side]], colour)


def ringoven():
    kit.fresh()
    kit.STUFFS.update({
        "terracotta": ((0.59, 0.37, 0.27), 0.0),
        "clay-band": ((0.65, 0.43, 0.32), 0.0),
        "dry-sand": ((0.76, 0.66, 0.51), 0.0),
        "clay-foot": ((0.45, 0.32, 0.26), 0.0),
    })
    oven = Part("oven")
    oven.add(*lathe([(0.385, 0), (0.446, 0.02), (0.446, 0.07), (0.399, 0.077)], 32), "clay-foot")
    ceramic(oven, 0.46, 0.075, 0.266, "terracotta", 0.397, -5, 21)
    for index, (radius, low, high) in enumerate([
        (0.46, 0.264, 0.332), (0.446, 0.354, 0.474),
        (0.418, 0.496, 0.612), (0.373, 0.634, 0.750),
        (0.326, 0.772, 0.872),
    ]):
        if index:
            ceramic(oven, radius - 0.014, low - 0.024, low + 0.006, "dry-sand")
        ceramic(oven, radius, low, high, ("terracotta", "clay-band")[index % 2])
    finish("ringoven", oven)


def ovenloaves():
    kit.fresh()
    kit.STUFFS.update({
        "bread-flour": ((0.78, 0.66, 0.48), 0.0),
        "glow-ember": ((0.85, 0.36, 0.19), 0.0),
        "glow-flame": ((0.88, 0.54, 0.26), 0.0),
    })
    dish, bread, fuel, fire, ash = [Part(name) for name in ("dish", "loaves", "fuel", "flames", "ash")]
    dish.add(*lathe([(0.20, 0.012), (0.245, 0.035), (0.272, 0.059), (0.28, 0.078),
                     (0.264, 0.085), (0.25, 0.060), (0.19, 0.034)], 32), "sand-deep")
    for x, y, z, broad in [(-0.105, 0.035, 0.073, 0.126), (0.099, -0.065, 0.076, 0.122), (0.063, 0.06, 0.111, 0.109)]:
        bread.add(*ball(broad, (x, y, z), (1, 0.83, 0.26), n=20), "bread-flour")
        for dx, dy, r in [(-0.045, 0.022, 0.016), (0.040, -0.036, 0.022), (0.024, 0.035, 0.013)]:
            bread.add(*ball(r, (x + dx, y + dy, z + broad * 0.20), (1, 0.8, 0.2)), "roast")
    fuel.add(*lathe([(0.30, 0), (0.30, 0.036), (0.25, 0.061)], 24), "sand-deep")
    for i in range(6):
        a = i * pi / 3
        fuel.add(*tube([(.21 * cos(a), .21 * sin(a), .054),
                        (-.16 * cos(a), -.16 * sin(a), .077)], .025, n=6), "back")
    for i, (x, y, tall, wide) in enumerate([
        (-0.17, -0.061, 0.34, 0.062), (-0.058, -0.11, 0.50, 0.086),
        (0.074, -0.066, 0.41, 0.082), (0.147, 0.07, 0.29, 0.062),
        (0.016, 0.104, 0.37, 0.078), (-0.122, 0.087, 0.32, 0.069),
    ]):
        loops = [[(x + shift + r * cos(j * pi / 4), y + r * 0.66 * sin(j * pi / 4), z)
                  for j in range(8)] for z, r, shift in
                 [(0.09, wide * 0.7, 0), (tall * 0.48, wide, 0),
                  (tall * 0.78, wide * 0.47, 0.026), (tall, 0.002, -0.015)]]
        fire.add(*rings(loops), "glow-flame" if i % 2 else "glow-ember")
    for i in range(10):
        angle = i * 2.4
        ash.add(*ball(.014, (.19 * cos(angle), .19 * sin(angle), .09), (1.2, 0.8, 0.5)), "glow-ember")
    finish("ovenloaves", dish, bread, fuel, fire, ash)


def studywall():
    kit.fresh()
    wall = Part("masonry")
    wall.add(*block((1.90, 0.24, 2.10), (0, 0, 1.05)), "enamel-shade")
    rng = Random(812)
    for row in range(8):
        edges = [-0.95, -0.45, 0.05, 0.53, 0.95] if row % 2 else [-0.95, -0.67, -0.21, 0.28, 0.74, 0.95]
        for left, right in zip(edges, edges[1:]):
            fill = rng.choice(("stone", "stone", "sand", "enamel-shade"))
            for side in (-1, 1):
                wall.add(*block((right - left - 0.015, .037, .242),
                                ((left + right) / 2, side * .126, .133 + .26 * row), .009), fill)
    finish("studywall", wall)


def carobtree():
    kit.fresh()
    kit.STUFFS.update({
        "carob-leaf": ((0.34, 0.45, 0.29), 0.0),
        "carob-light": ((0.44, 0.52, 0.33), 0.0),
        "carob-dark": ((0.28, 0.36, 0.24), 0.0),
    })
    tree, ground = Part("tree"), Part("earth")
    tree.add(*tube([(0, 0, .25), (-.065, .025, 1.17), (.09, 0, 2.04), (.17, .05, 2.94)],
                   [.152, .127, .086, .049], n=10), "walnut")
    rng = Random(791)
    for i in range(8):
        a = i * pi / 4
        reach = .91 + .34 * rng.random()
        x, y, z = reach * cos(a), reach * sin(a), 2.74 + .66 * rng.random()
        tree.add(*tube([(0, 0, 1.65 + .18 * (i % 4)), (x * .64, y * .64, z - .5), (x, y, z)],
                       [.082, .059, .022], n=7), "walnut")
        tree.add(*ball(.70, (x, y, z), (1, .89, .68), n=12, m=6),
                 ("carob-leaf", "carob-light", "carob-dark")[i % 3])
        tree.add(*ball(.54, (x * .73, y * .73, z + .34), (1.12, .90, .80), n=10, m=5), "carob-light")
        for j in range(3):
            px, py, pz = x + .17 * (j - 1), y - .26 + .10 * (j % 2), z - .39
            tree.add(*tube([(px, py, pz + .16), (px + .04, py, pz), (px + .10, py, pz - .13)],
                           [.017, .028, .012], n=6), "roast-deep")
        tree.add(*tube([(0, 0, .37), (.27 * cos(a), .27 * sin(a), .17),
                        (.53 * cos(a), .53 * sin(a), .054)], [.09, .05, .016], n=7), "back")
    tree.add(*ball(.70, (.06, 0, 3.61), (1.18, .91, .65), n=12, m=6), "carob-leaf")
    rim = []
    for i in range(24):
        angle = i * pi / 12
        radius = rng.uniform(.56, .76)
        rim.append((radius * cos(angle), radius * sin(angle), .008))
    outer = [(x * .9, y * .9, .065 + rng.random() * .052) for x, y, _ in rim]
    inner = [(x * .62, y * .62, .038) for x, y, _ in rim]
    ground.add(*rings([rim, outer, inner], False, False), "sand")
    ground.add(*rings([[(x * .92, y * .92, 0) for x, y, _ in inner], inner], True, False), "sand-deep")
    finish("carobtree", tree, ground)


def backwater():
    kit.fresh()
    kit.STUFFS.update({"deep-water": ((.29, .48, .49), 0), "foam": ((.66, .74, .71), 0)})
    bed, drift = Part("current-bed"), Part("drift")
    bed.add(*block((3.20, 2.40, .026), (0, 0, .013)), "deep-water")
    for i in range(14):
        y = -.99 + .148 * i
        bed.add([(-1.59, y, .0264), (1.59, y + .057, .0264),
                 (1.59, y + .091, .0264), (-1.59, y + .012, .0264)],
                [(0, 1, 2, 3)], "enamel-teal")
    for i in range(5):
        bed.add(*ball(.17 + .02 * i, (-.55 + i * .25, .28 + (i % 2) * .31, .085),
                      (1.05, .68, .34), n=9), ("stone", "enamel-shade")[i % 2])
    drift.add(*tube([(-.62, -.18, .041), (-.44, -.15, .064), (-.29, -.20, .068)], .018), "walnut")
    drift.add(*ball(.088, (-.43, -.11, .053), (1.24, .53, .18), n=10), "leaf")
    for x, y in [(-.8, -.42), (-.95, .03), (-.31, -.68), (-1, -.2), (-.45, .19)]:
        drift.add(*tube([(x, y, .032), (x + .16, y + .024, .032),
                         (x + .34, y, .032)], .018), "foam")
    finish("backwater", bed, drift)


def breaker():
    """A steepening wave viewed from a small boat. The lip curls back over the hollow face."""
    kit.fresh()
    kit.STUFFS.update({
        "trough": ((.20, .34, .41), 0), "swell": ((.24, .45, .50), 0),
        "curl": ((.34, .57, .59), 0), "foam": ((.79, .89, .96), 0),
        "spindrift": ((.48, .65, .72), 0),
    })
    water, spray = Part("swell"), Part("spray")
    rng = Random(2859)
    # Front to back, (distance from the ridge, height, colour of strip to next row).
    section = [
        (-2.45, 0, "trough"), (-1.73, .20, "swell"), (-1.13, .54, "trough"),
        (-.54, 1.18, "swell"), (-.30, 1.91, "curl"), (-.47, 2.48, "curl"),
        (-.92, 2.79, "spindrift"), (-1.23, 2.66, "foam"), (-1.42, 2.45, "foam"),
        (-1.34, 2.92, "foam"), (-.85, 3.21, "foam"), (-.36, 3.28, "spindrift"),
        (.22, 3.06, "curl"), (1.21, 1.84, "swell"), (2.50, 0, "trough"),
    ]
    def point(x, y, h):
        peak = .82 + .13 * cos(1.27 * x) + .06 * sin(4 * x) + .04 * cos(9.1 * x)
        return (x, y + .18 * sin(1.4 * x) + .05 * cos(6 * x), h * peak)

    cols = 65
    for row, (y, h, colour) in enumerate(section[:-1]):
        band = []
        for k in range(cols):
            x = (k - 32) / 4
            for d, z, _ in section[row:row + 2]:
                band.append(point(x, d, z))
        water.add(band, [(k, k + 2, k + 3, k + 1) for k in range(0, cols * 2 - 2, 2)], colour)
    for k in range(64):
        x = (k - 31.5) / 4
        water.add(*ball(rng.uniform(.14, .24), point(x, -1.33, 2.59),
                        (1.22, .83, rng.uniform(.69, 1.51)), n=6, m=4), "foam")
        # Small ripples at the foot. Keep the spray separate so it can fall ahead of the crest.
        if rng.random() < .52:
            start = x + rng.uniform(-.21, .21)
            height = rng.uniform(.07, .20)
            run = rng.uniform(.07, .27)
            water.add(*tube([point(start - run, -2.38 + 3 * height, height),
                             point(start, -2.43 + 3 * height, height + .03),
                             point(start + run, -2.35 + 3 * height, height + .04)],
                            [.013, rng.uniform(.025, .055), .007], n=4), "spindrift")
        for _ in range(2):
            spray.add(*ball(rng.uniform(.025, .080),
                            point(x, rng.uniform(-1.98, -1.10), rng.uniform(2.84, 3.92)),
                            (1, 1, 1.36), n=4, m=2), "foam")
    finish("breaker", water, spray)


MADE = {build.__name__: build for build in (ringoven, ovenloaves, studywall, carobtree, backwater, breaker)}
