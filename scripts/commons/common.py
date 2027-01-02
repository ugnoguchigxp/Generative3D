"""What the models here share: the kit of the theatre's props (../stage-props/kit.py), colours of their own, places and
turns, and how a thing is written down that has pieces which move. Metres; the foot is at z = 0 and -y looks at those who
watch, which is +z in the file."""
import json
import math
import os
import sys

import bpy
from mathutils import Matrix, Quaternion, Vector

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../stage-props"))
import kit
from kit import Part, ball, block, boxy, curve, lathe, rings, rounded, swept, tube  # noqa: F401 (for those who read this)

COLOURS = {
    "lacquer": ("2b2c30", 0), "lacquer-edge": ("3b3c41", 0), "ebony": ("35302e", 0), "ivory": ("d9d3c3", 0),
    "spruce": ("c09a64", 0), "spruce-pale": ("cbb184", 0), "maple": ("93592f", 0), "maple-deep": ("70432a", 0),
    "rosewood": ("533a30", 0), "beech": ("a98a63", 0), "oak": ("876a4b", 0), "oak-deep": ("664f3a", 0),
    "weathered": ("85796a", 0), "weathered-deep": ("665c51", 0), "thatch": ("8f8061", 0), "thatch-deep": ("6d614b", 0),
    "brick": ("84695d", 0), "ashlar": ("979184", 0), "ashlar-deep": ("77736a", 0), "limewash": ("c9c4b6", 0),
    "canvas": ("c3b99f", 0), "pane": ("3d474d", 0), "moss-paint": ("4f6253", 0), "hollow": ("231f1d", 0),
    "hide": ("cdbb99", 0), "hide-worn": ("b9a57f", 0), "oxblood": ("77403a", 0), "navy": ("3d4a60", 0), "cord": ("bfb08d", 0),
    "horsehair": ("d8d2c2", 0), "felt": ("6d3a3c", 0), "gut": ("cfc7b4", 0), "earthy": ("6f6857", 0),
    "brassy": ("b8975a", 1), "brassy-deep": ("8f7343", 1), "silvery": ("bcbfc3", 1), "silvery-deep": ("92969b", 1),
    "ironwork": ("5d6063", 1), "ironwork-deep": ("434548", 1), "steely": ("a3a7ab", 1), "frame-gold": ("a98c55", 1),
    "water": ("8fa9ad", 0),
}
kit.STUFFS.update({name: (tuple(c / 255 for c in bytes.fromhex(it)), metal) for name, (it, metal) in COLOURS.items()})


def to(x=0.0, y=0.0, z=0.0):
    return Matrix.Translation((x, y, z))


def rx(degrees):
    return Matrix.Rotation(math.radians(degrees), 4, "X")


def ry(degrees):
    return Matrix.Rotation(math.radians(degrees), 4, "Y")


def rz(degrees):
    return Matrix.Rotation(math.radians(degrees), 4, "Z")


def bar(a, b, wide, thick, up=(0, 0, 1)):
    """A squared beam from one place to another, for `Part.add`: places, faces."""
    a, b = Vector(a), Vector(b)
    way = (b - a).normalized()
    side = way.cross(Vector(up))
    side = (side if side.length > 1e-6 else way.orthogonal()).normalized() * (wide / 2)
    over = side.cross(way).normalized() * (thick / 2)
    loops = [[p - side - over, p + side - over, p + side + over, p - side + over] for p in (a, b)]
    places, faces = rings(loops)
    middle = (a + b) / 2
    first = faces[0]
    normal = (places[first[1]] - places[first[0]]).cross(places[first[2]] - places[first[1]])
    if normal.dot(places[first[0]] + places[first[2]] - 2 * middle) < 0:
        faces = [tuple(reversed(it)) for it in faces]
    return places, faces


def hollow(rows, n):
    """Turned, and open where the rows begin and end: (radius, z), the outside on the right of the way they go up."""
    return lathe(rows, n, False, False)


def hoop(inner, outer, low, high, n):
    """A flat ring that lies about the z axis."""
    return hollow([(inner, low), (outer, low), (outer, high), (inner, high), (inner, low)], n)


def slab(loop, rows, low=True, high=True, centre=(0.0, 0.0)):
    """Plates of one outline over each other: `loop` against the clock from above, rows of (z, how large)."""
    cx, cy = centre
    return rings([[(cx + (x - cx) * k, cy + (y - cy) * k, z) for x, y in loop] for z, k in rows], low, high)


def gltf(q):
    """A turn as the file has it, whose y is up."""
    return [q.x, q.z, -q.y, q.w]


def place(v):
    return [v[0], v[2], -v[1]]


class Thing:
    """The pieces of a thing, each about its own bearing, and how they go."""

    def __init__(self, name):
        self.name, self.pieces, self.clips = name, [], []

    def piece(self, part, at=(0, 0, 0), turn=None, inside=None, copies=None):
        """`part` is told in the places of its own bearing. `copies`: turns, at each of which the same shape stands again."""
        self.pieces.append((part, Vector(at), turn or Quaternion(), inside, copies))
        return part

    def clip(self, name, seconds, tracks):
        """tracks: (piece, "rotation" | "translation" | "scale", what it is at each of the times, evenly apart)."""
        said = []
        for piece, path, values in tracks:
            write = {"rotation": gltf, "translation": place, "scale": lambda v: [v[0], v[2], v[1]]}[path]
            rows = [write(v) for v in values]
            if path == "rotation":
                for a, b in zip(rows, rows[1:]):
                    if sum(p * q for p, q in zip(a, b)) < 0:
                        b[:] = [-q for q in b]
            said.append({"node": piece, "path": path, "values": rows})
        self.clips.append({"name": name, "seconds": seconds, "tracks": said})

    def write(self, angle=38, far=0.1, least=0.6):
        """The file, its original, and beside them how it moves. `far`: how near something has to be to darken a corner."""
        made = {}
        for part, at, turn, inside, copies in self.pieces:
            made[part.name] = part.built(angle)
        objects = list(made.values())
        kit.opened(objects, far=far, least=least, steps=5)
        kit.mixed(objects, apart="water")
        for part, at, turn, inside, copies in self.pieces:
            it = made[part.name]
            it.rotation_mode = "QUATERNION"
            it.location, it.rotation_quaternion = at, turn
            if inside:
                it.parent = made[inside]
            for i, again in enumerate(copies or []):
                other = bpy.data.objects.new(f"{part.name}-{i + 2}", it.data)
                bpy.context.scene.collection.objects.link(other)
                other.rotation_mode = "QUATERNION"
                other.location, other.rotation_quaternion = at, again
                other.parent = it.parent
        work = sys.argv[sys.argv.index("--") + 1]
        with open(os.path.join(work, f"{self.name}.json"), "w") as file:
            json.dump(self.clips, file)
        kit.told(self.name, objects, self.name)


def turns(axis, base=None, back=False):
    """Once round, in thirds, for a clip that goes on and on."""
    sign = -1 if back else 1
    return [(base or Quaternion()) @ Quaternion(axis, sign * 2 * math.pi * k / 3) for k in range(4)]
