"""Individual foods, in metres with Z up. The same shapes also dress larger sets."""
import json
from math import cos, pi, sin, tau
from pathlib import Path

from kit import Part, STUFFS, rings


def egg(sides=28, rows=16):
    STUFFS["eggshell"] = ((0.91, 0.84, 0.73), 0)
    part = Part("egg")
    loops = []
    for i in range(1, rows):
        a = i * pi / rows
        radius = 0.0215 * sin(a) * (1 + 0.17 * cos(a))
        loops.append([(radius * cos(k * tau / sides), radius * sin(k * tau / sides),
                       0.0295 * (1 - cos(a))) for k in range(sides)])
    part.add(*rings(loops), "eggshell")
    return part


def cheese(cut=False, detail=32):
    for name, color in (
        ("wheel-rind", (0.62, 0.40, 0.23)), ("wheel-rind-light", (0.72, 0.52, 0.29)),
        ("wheel-top", (0.82, 0.64, 0.39)), ("wheel-paste", (0.91, 0.79, 0.53)),
        ("wheel-eyes", (0.69, 0.54, 0.33)),
    ):
        STUFFS[name] = (color, 0)
    part = Part("cheese")
    profile = ((0.176, 0), (0.194, 0.012), (0.204, 0.044), (0.203, 0.108),
               (0.192, 0.14), (0.171, 0.15))
    sweep = 1.69 * pi if cut else tau
    start = -pi / 2 + (tau - sweep) / 2
    count = detail + int(cut)
    angles = [start + sweep * i / detail for i in range(count)]
    loops = [[(r * (1 + 0.013 * sin(5 * a)) * cos(a),
               r * (1 + 0.013 * sin(5 * a)) * sin(a), z + (0.002 * sin(4 * a) if row > 2 else 0))
              for a in angles] for row, (r, z) in enumerate(profile)]
    if cut:
        for row, (_, z) in enumerate(profile):
            loops[row].extend([(0, 0, z)])
    places, faces = rings(loops)
    stride = len(loops[0])
    part.add(places, faces, "wheel-rind")
    for i in range(len(faces)):
        row, side = divmod(i, stride)
        if i == len(faces) - 1:
            color = "wheel-top"
        elif cut and side >= detail and row < len(loops) - 1:
            color = "wheel-paste"
        else:
            color = "wheel-rind" if row in (0, 2) and (side + row) % 7 < 4 else "wheel-rind-light"
        part.stuffs[i] = color
    if cut:
        for side, a in enumerate((angles[0], angles[-1])):
            outward = 1 if side else -1
            for r, z, wide, high in ((0.055, 0.077, 0.009, 0.013), (0.107, 0.113, 0.014, 0.008),
                                     (0.148, 0.061, 0.017, 0.011), (0.09, 0.037, 0.008, 0.007)):
                points = []
                for j in range(12):
                    b = j * tau / 12
                    along = r + wide * cos(b)
                    points.append((along * cos(a) - outward * 0.0009 * sin(a),
                                   along * sin(a) + outward * 0.0009 * cos(a), z + high * sin(b)))
                part.add(points, [tuple(range(12))[::-outward]], "wheel-eyes")
    return part


def pickled_radish(detail=16, rows=11):
    """A salted daikon after it has bent and drawn in, with a pale cut end."""
    for name, color in (
        ("takuan-skin", (.70, .55, .27)), ("takuan-gold", (.80, .65, .33)),
        ("takuan-fold", (.62, .46, .24)), ("takuan-cut", (.87, .74, .45)),
    ):
        STUFFS[name] = (color, 0)
    part = Part("pickled-radish")
    loops = []
    radii = (.038, .045, .045, .042, .039, .036, .032, .028, .023, .014, .004)
    for i in range(rows):
        t = i / (rows - 1)
        r = radii[round(t * 10)]
        loops.append([(-.135 + .266*t, .043*sin(a) * (r/.045) + .036*t*t,
                       .046 + r*cos(a) * (1 + .08*sin(5*a + i*.72)))
                      for a in (k*tau/detail for k in range(detail))])
    points, faces = rings(loops)
    part.add(points, [tuple(reversed(f)) for f in faces], "takuan-skin")
    for i in range(len(faces) - 2):
        row, k = divmod(i, detail)
        if row == 1 and k % 5 == 0 or (row * 9 + k * 13) % 31 < 2:
            part.stuffs[i] = "takuan-fold"
        elif cos(k * tau / detail) > .21:
            part.stuffs[i] = "takuan-gold"
    part.stuffs[-2] = "takuan-cut"
    return part


def carob():
    STUFFS["carob-pod"] = ((105 / 255, 65 / 255, 46 / 255), 0)
    STUFFS["carob-pod-warm"] = ((131 / 255, 85 / 255, 53 / 255), 0)
    data = Path(__file__).resolve().parents[2] / "src/things/kit/carob-pod.json"
    rows = json.loads(data.read_text())
    part = Part("carob")
    sides = 22
    angles = [k * tau / sides for k in range(sides)]
    loops = [[(x, bend + wide * cos(a),
               0.01 + thick * sin(a) * (1 + .16 * sin(i * 2.1) * abs(sin(a)))) for a in angles]
             for i, (x, bend, wide, thick) in enumerate(rows)]
    places, faces = rings(loops)
    part.add(places, faces, "carob-pod")
    for i in range(len(faces) - 2):
        row, k = divmod(i, sides)
        if abs(sin(angles[k])) < .33 or (row + k * 3) % 29 < 2:
            part.stuffs[i] = "carob-pod-warm"
    return part
