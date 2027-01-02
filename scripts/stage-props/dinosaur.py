"""Props for the tale of the dinosaur's thumb: a large worn tooth, a small iguana jaw for comparison,
three ways of putting an iguanodon together, and the golden bones from the mine at Bernissart.
Each is kept low so that its file stays under twenty thousand bytes."""
import math

from mathutils import Matrix, Vector

import kit
from kit import Part, ball, block, lathe, tube


def _scale(sx, sy, sz, at=(0, 0, 0)):
    return Matrix.Translation(at) @ Matrix.Diagonal((sx, sy, sz, 1.0))


def _done(name, part, far=0.03, angle=50, steps=0, grown=1.0):
    objects = [part.built(angle)]
    for v in objects[0].data.vertices:
        v.co *= grown
    kit.opened(objects, far=far, least=0.6, steps=steps)
    kit.mixed(objects)
    kit.told(name, objects, name)


def fossiltooth():
    kit.fresh()
    still = Part("still")
    # A worn, ridged tooth: a tapered turned shape, flattened, with five low ridges down its face.
    places, faces = lathe([(0.001, 0.0), (0.045, 0.01), (0.052, 0.06), (0.042, 0.12), (0.02, 0.165), (0.001, 0.185)], n=10)
    still.add(places, faces, "teeth", _scale(1.35, 0.72, 1.0))
    for i in range(5):
        x = -0.032 + i * 0.016
        still.add(*tube([(x, -0.036, 0.02), (x * 0.8, -0.03, 0.09), (x * 0.5, -0.016, 0.15)], 0.0035, 5), "enamel-shade")
    still.add(*block((0.11, 0.07, 0.018), (0, 0, 0.009), 0.004), "sand-deep")
    _done("fossiltooth", still)


def iguanatooth():
    kit.fresh()
    still = Part("still")
    # A piece of iguana jaw, as in a museum tray: a curved bone with a row of small teeth.
    still.add(*tube([(-0.07, 0, 0.025), (0, 0.01, 0.02), (0.07, 0, 0.025)], 0.011, 6), "bone")
    for i in range(6):
        x = -0.05 + i * 0.02
        places, faces = lathe([(0.001, 0.0), (0.006, 0.004), (0.004, 0.014), (0.001, 0.02)], n=6)
        still.add(places, faces, "teeth", Matrix.Translation((x, 0, 0.032)))
    still.add(*block((0.19, 0.09, 0.012), (0, 0, 0.006), 0.003), "walnut")
    _done("iguanatooth", still)


def _bone(part, line, r=0.022, n=6):
    part.add(*tube(line, r, n), "bone")


def _knob(part, at, r):
    """A joint."""
    part.add(*ball(r, at, (1, 1, 1), 5, 3), "bone")


def _column(part, line, fat, thin, spines):
    """A row of backbones along a line: thick and thin by turns, so that one sees each; `spines`: how high what stands
    up from every other one is, from the first to the last."""
    radii = [fat[i] if i % 2 == 0 else fat[i] * thin for i in range(len(line))]
    _bone(part, line, radii, 4)
    tops = list(range(0, len(line), 2))
    for count, i in enumerate(tops):
        x, y, z = line[i]
        high = spines[0] + (spines[1] - spines[0]) * count / max(1, len(tops) - 1)
        _bone(part, [(x, y, z), (x - high * 0.35, y, z + fat[i] + high)], [0.012, 0.006], 3)


def _skull(part, at, nod):
    """Long and narrow as a horse's, ending in a beak, with a hole on each side for an eye; `nod`: degrees down."""
    to = Matrix.Translation(at) @ Matrix.Rotation(math.radians(nod), 4, "Y")
    # (How far along, how high its middle, and half of how wide and how high it is there.)
    rows = [(0.0, 0.0, 0.042, 0.050), (0.07, 0.004, 0.070, 0.074), (0.14, -0.004, 0.056, 0.058), (0.25, -0.020, 0.036, 0.040), (0.32, -0.032, 0.048, 0.022), (0.35, -0.042, 0.024, 0.010)]
    loops = [[(x, w * math.cos(math.tau * i / 8), z + h * math.sin(math.tau * i / 8)) for i in range(8)] for x, z, w, h in rows]
    part.add(*kit.rings(loops), "bone", to)
    _bone(part, [to @ Vector(p) for p in ((0.04, 0, -0.060), (0.13, 0, -0.108), (0.26, 0, -0.092), (0.33, 0, -0.066))], [0.020, 0.022, 0.017, 0.012], 4)
    for side in (-1, 1):
        part.add(*ball(0.024, (0, 0, 0), (1, 0.4, 1), 6, 4), "hollow", to @ Matrix.Translation((0.10, side * 0.060, 0.018)))
        part.add(*ball(0.014, (0, 0, 0), (1.4, 0.5, 0.8), 5, 3), "hollow", to @ Matrix.Translation((0.27, side * 0.033, -0.004)))


def _spike(part, at, way, length=0.20, wide=0.038):
    """The claw as large as a horn, of another colour than the rest, to be told from all the fingers."""
    at, way = Vector(at), Vector(way).normalized()
    part.add(*tube([at, at + way * length * 0.45, at + way * length + Vector((0.016, 0, -0.004))], [wide, wide * 0.6, 0.002], 6), "roast")


def _leg(part, hip, knee, ankle, ball_of_foot):
    _bone(part, [hip, knee], [0.042, 0.032], 5)
    _knob(part, knee, 0.042)
    _bone(part, [knee, ankle], [0.032, 0.022], 5)
    _bone(part, [ankle, ball_of_foot], [0.026, 0.022], 5)
    x, y, z = ball_of_foot
    for turn in (-1, 0, 1):
        _bone(part, [ball_of_foot, (x + 0.13 - 0.025 * abs(turn), y + turn * 0.062, 0.040)], [0.022, 0.006], 4)


def _arm(part, shoulder, elbow, wrist, reach, thumb):
    """`reach`: the way the fingers go; `thumb`: that of the spike."""
    _bone(part, [shoulder, elbow], [0.028, 0.022], 5)
    _knob(part, elbow, 0.027)
    _bone(part, [elbow, wrist], [0.022, 0.018], 5)
    _knob(part, wrist, 0.027)
    wrist, reach = Vector(wrist), Vector(reach).normalized()
    for turn in (-1, 0, 1):
        middle = wrist + reach * 0.07 + Vector((0, turn * 0.028, 0))
        _bone(part, [wrist, middle, middle + reach * 0.05 + Vector((0, turn * 0.012, -0.022))], [0.011, 0.010, 0.004], 3)
    if thumb:
        _spike(part, wrist, thumb)


def _skeleton(part, posture):
    if posture == "nose":
        # As it was first put together: low, on all four, its tail on the ground.
        tail = [(-0.30, 0, 0.76), (-0.44, 0, 0.70), (-0.56, 0, 0.60), (-0.68, 0, 0.48), (-0.80, 0, 0.35), (-0.90, 0, 0.22), (-1.00, 0, 0.12), (-1.08, 0, 0.07)]
        back = [(-0.30, 0, 0.76), (-0.18, 0, 0.82), (-0.06, 0, 0.85), (0.06, 0, 0.85), (0.18, 0, 0.83), (0.30, 0, 0.80), (0.40, 0, 0.78)]
        neck = [(0.40, 0, 0.78), (0.48, 0, 0.82), (0.55, 0, 0.87), (0.62, 0, 0.90)]
        head, nod = (0.62, 0, 0.91), 6
        for s in (-1, 1):
            _leg(part, (-0.26, s * 0.11, 0.72), (-0.08, s * 0.16, 0.45), (-0.28, s * 0.16, 0.17), (-0.20, s * 0.16, 0.07))
            _arm(part, (0.36, s * 0.11, 0.66), (0.28, s * 0.17, 0.38), (0.42, s * 0.16, 0.10), (1, 0, -0.25), None)
        # The one claw that had been found was put on its nose, and none on its hands.
        _spike(part, Vector(head) + Vector((0.27, 0, 0.0)), (0.25, 0, 1), 0.22, 0.040)
        hips, chest = (-0.28, 0, 0.74), (0.36, 0, 0.74)
    elif posture == "kangaroo":
        tail = [(-0.10, 0, 0.82), (-0.22, 0, 0.66), (-0.33, 0, 0.48), (-0.44, 0, 0.30), (-0.56, 0, 0.15), (-0.70, 0, 0.08), (-0.86, 0, 0.065), (-1.04, 0, 0.055)]
        back = [(-0.10, 0, 0.82), (-0.04, 0, 0.93), (0.02, 0, 1.04), (0.08, 0, 1.14), (0.14, 0, 1.23), (0.19, 0, 1.31), (0.23, 0, 1.38)]
        neck = [(0.23, 0, 1.38), (0.25, 0, 1.47), (0.30, 0, 1.54), (0.37, 0, 1.56)]
        head, nod = (0.37, 0, 1.56), 14
        for s in (-1, 1):
            _leg(part, (-0.08, s * 0.12, 0.78), (0.16, s * 0.14, 0.50), (-0.10, s * 0.13, 0.19), (-0.02, s * 0.13, 0.07))
            _arm(part, (0.18, s * 0.11, 1.18), (0.19, s * 0.18, 0.92), (0.42, s * 0.17, 0.95), (1, 0, -0.35), (0.25, s * 0.25, 1))
        hips, chest = (-0.08, 0, 0.80), (0.19, 0, 1.20)
    else:
        # As it is put together now: the back level, the tail held out, and light on its hands.
        tail = [(-0.26, 0, 1.00), (-0.40, 0, 0.99), (-0.52, 0, 0.96), (-0.64, 0, 0.93), (-0.76, 0, 0.89), (-0.87, 0, 0.85), (-0.98, 0, 0.81), (-1.08, 0, 0.78)]
        back = [(-0.26, 0, 1.00), (-0.15, 0, 1.04), (-0.04, 0, 1.06), (0.07, 0, 1.05), (0.18, 0, 1.03), (0.28, 0, 1.01), (0.38, 0, 1.01)]
        neck = [(0.38, 0, 1.01), (0.46, 0, 1.08), (0.52, 0, 1.17), (0.60, 0, 1.24)]
        head, nod = (0.60, 0, 1.25), 14
        for s in (-1, 1):
            _leg(part, (-0.22, s * 0.11, 0.96), (-0.02, s * 0.14, 0.59), (-0.24, s * 0.13, 0.22), (-0.15, s * 0.13, 0.07))
            _arm(part, (0.34, s * 0.11, 0.90), (0.28, s * 0.17, 0.62), (0.52, s * 0.17, 0.50), (1, 0, -0.55), (0.45, s * 0.3, 1))
        hips, chest = (-0.22, 0, 0.98), (0.34, 0, 0.96)
    _column(part, tail, [0.040, 0.038, 0.034, 0.031, 0.027, 0.023, 0.018, 0.012], 0.6, (0.09, 0.02))
    _column(part, back, [0.042] * 7, 0.65, (0.08, 0.09))
    _column(part, neck, [0.032] * 4, 0.65, (0.02, 0.01))
    _skull(part, head, nod)
    # The ribs hang from the back, each a little shorter toward the hips.
    for i, long in zip((1, 2, 3, 4, 5, 6), (0.24, 0.29, 0.33, 0.34, 0.31, 0.24)):
        at = Vector(back[i])
        way = (Vector(back[min(i + 1, len(back) - 1)]) - Vector(back[i - 1])).normalized()
        down = Vector((way.z, 0, -way.x))
        for s in (-1, 1):
            line = [at, at + down * long * 0.22 + Vector((0, s * 0.13, 0)), at + down * long * 0.66 + Vector((-0.02, s * 0.165, 0)), at + down * long + Vector((-0.045, s * 0.11, 0))]
            _bone(part, line, [0.015, 0.014, 0.011, 0.007], 3)
    # The hips: a blade on each side, with two rods that go down from it; and the shoulder blades.
    hips, chest = Vector(hips), Vector(chest)
    for s in (-1, 1):
        part.add(*block((0.28, 0.022, 0.085), (0, 0, 0), 0.0), "bone", Matrix.Translation(hips + Vector((0.02, s * 0.075, 0.025))))
        _bone(part, [hips + Vector((0, s * 0.07, 0)), hips + Vector((-0.20, s * 0.04, -0.24))], [0.022, 0.012], 4)
        _bone(part, [hips + Vector((0.02, s * 0.07, 0)), hips + Vector((0.17, s * 0.05, -0.17))], [0.018, 0.010], 4)
        _bone(part, [chest + Vector((-0.12, s * 0.12, 0.10)), chest + Vector((0.02, s * 0.115, -0.07))], [0.034, 0.020], 4)
    # A low stand, and the irons that hold it up, as in a museum.
    part.add(*block((2.3, 0.46, 0.03), (0, 0, 0.015), 0.0), "sand-deep")
    for at in (hips, chest):
        part.add(*tube([(at.x, 0, 0.03), (at.x, 0, at.z - 0.03)], 0.011, 4), "iron")


def iguanodon(does):
    kit.fresh()
    still = Part("still")
    _skeleton(still, does)
    # (Larger than drawn here: it stands as tall as a person.)
    _done(f"iguanodon-{does}", still, far=0.05, angle=75, steps=4, grown=1.2)


def _thigh(part, line, r):
    """A long bone: waisted in its shaft, broad at both ends, a ball turned in at one and two knuckles at the other."""
    a, b = Vector(line[0]), Vector(line[-1])
    way = (b - a).normalized()
    side = way.cross(Vector((0, 0, 1))).normalized()
    points = [Vector(p) for p in kit.curve(line, 2)]
    last = len(points) - 1
    shape = [1.5, 1.0, 0.72, 0.62, 0.64, 0.76, 1.3]
    radii = [r * shape[round(k * (len(shape) - 1) / last)] for k in range(last + 1)]
    part.add(*tube(points, radii, 6), "bone")
    part.add(*ball(r * 1.15, a + side * r * 1.2, (1, 1, 0.85), 6, 4), "bone")
    for s in (-1, 1):
        part.add(*ball(r, b + side * s * r * 0.85, (1, 1, 0.85), 6, 4), "bone")
    return points, radii


def _fleck(part, at, r, turn):
    """A chip of the mineral, with flat faces tipped each its own way: some take the light and some do not."""
    to = Matrix.Translation(at) @ Matrix.Rotation(turn * 2.4, 4, "Z") @ Matrix.Rotation(0.5 * math.sin(turn * 1.7), 4, "X")
    # (Three faces and no underside, which is sunk.)
    places = [(r * 1.5, 0, 0), (-r * 0.8, r * 0.9, 0), (-r * 0.6, -r * 0.9, 0), (r * 0.1, r * 0.15, r * 0.75)]
    part.add(places, [(0, 1, 3), (1, 2, 3), (2, 0, 3)], "gold" if turn % 3 else "gold-deep", to)


def _glint(part, at, r):
    """Where the light is caught: a small star."""
    at = Vector(at)
    for way in ((1, 0, 0), (0, 1, 0), (0, 0, 1)):
        way = Vector(way) * r
        part.add(*tube([at - way, at, at + way], [0.0004, r * 0.14, 0.0004], 3), "glow-lit")


def goldenbones():
    kit.fresh()
    still = Part("still")
    # The slab of coal and stone: its edge broken, not sawn.
    edge = [(math.cos(math.tau * i / 14), math.sin(math.tau * i / 14), 1 - 0.10 * ((i * 5) % 4) / 3) for i in range(14)]
    loops = [
        [(max(-0.45, min(0.45, x * 0.54 * k * much)), max(-0.275, min(0.275, y * 0.34 * k * much)), z + (0.012 * math.sin(i * 2.3) if z > 0.02 else 0)) for i, (x, y, much) in enumerate(edge)]
        for k, z in ((0.97, 0.0), (1.0, 0.045), (0.86, 0.078))
    ]
    still.add(*kit.rings(loops), "hollow")
    for x, y, r in ((-0.33, 0.13, 0.055), (0.34, -0.13, 0.065), (0.31, 0.15, 0.045), (-0.36, -0.12, 0.040)):
        still.add(*ball(r, (x, y, 0.066), (1.2, 0.9, 0.55), 6, 3), "cloth-dark")
    # Two long bones, one across the other, half sunk.
    long = [
        _thigh(still, [(-0.33, -0.13, 0.098), (-0.14, -0.06, 0.104), (0.10, 0.04, 0.110)], 0.033),
        _thigh(still, [(-0.22, 0.14, 0.095), (0.04, 0.085, 0.092), (0.29, 0.10, 0.095)], 0.025),
    ]
    # Ribs, curved and thinning.
    for i, x in enumerate((0.07, 0.15, 0.23)):
        line = kit.curve([(x, 0.05 - i * 0.012, 0.095), (x + 0.085, -0.05, 0.115), (x + 0.09, -0.15, 0.108), (x + 0.04, -0.21 + i * 0.01, 0.088)], 3)
        still.add(*tube(line, [0.015 - 0.010 * k / (len(line) - 1) for k in range(len(line))], 4), "bone")
    # Three backbones in a row, each with what stands up from it.
    for x, y in ((-0.20, -0.19), (-0.125, -0.195), (-0.05, -0.19)):
        still.add(*tube([(x - 0.028, y, 0.095), (x, y, 0.095), (x + 0.028, y, 0.095)], [0.032, 0.021, 0.032], 6), "bone")
        still.add(*tube([(x, y, 0.105), (x - 0.012, y - 0.055, 0.092)], [0.010, 0.006], 4), "bone")
    # The mineral: over the bones, and in the stone about them.
    turn = 1
    for points, radii in long:
        for k, t in enumerate((0.08, 0.14, 0.33, 0.55, 0.60, 0.86, 0.93)):
            n = int(t * (len(points) - 1))
            lean = math.sin(k * 2.9 + turn) * 0.75
            at = points[n] + Vector((0, math.sin(lean), math.cos(lean))) * radii[n]
            _fleck(still, at, 0.011 if k % 2 else 0.016, turn)
            turn += 1
    for i in range(22):
        x = -0.37 + (i * 0.173) % 0.74
        y = -0.21 + ((i * 29) % 42) / 100
        # (None out over the broken edge of the slab.)
        out = max(1.0, math.hypot(x / 0.40, y / 0.23))
        x, y = x / out, y / out
        _fleck(still, (x, y, 0.084), 0.007 + 0.003 * (i % 3), turn)
        turn += 1
    for at, r in (((-0.30, -0.12, 0.155), 0.030), ((0.02, 0.01, 0.142), 0.020), ((0.17, 0.09, 0.128), 0.026), ((0.24, -0.11, 0.128), 0.018))[:3]:
        _glint(still, at, r)
    _done("goldenbones", still, far=0.04, angle=35, steps=4)
