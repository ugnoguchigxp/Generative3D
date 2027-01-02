"""Repeatable Blender meshes for loose rice and strands of pasta, in the caller's units."""
from math import cos, sin, tau
from random import Random

from mathutils import Vector
from kit import ball, curve, tube


def rice_grains(part, surface, *, count, length, width, colors, seed):
    """Scatter grains over (position, normal) pairs supplied by a mound or a sushi mould.

    The surface takes a radius and an angle on the unit disk. Grain length and width
    are full dimensions. The grain centers sit on the surface, with the underside buried.
    """
    rng = Random(seed)
    for i in range(count):
        radius = ((i + rng.uniform(0.12, 0.88)) / count) ** 0.5
        at, normal = surface(radius, i * 2.399963 + rng.uniform(-0.1, 0.1))
        across = normal.orthogonal().normalized()
        along = normal.cross(across)
        spin = rng.uniform(0, tau)
        axis = cos(spin) * across + sin(spin) * along
        side = normal.cross(axis)
        size = rng.uniform(0.8, 1.18)
        grain, faces = ball(0.5, scale=(length * size, width * size, width * 0.76), n=6, m=4)
        part.add(
            [at + x * axis + y * side + z * normal for x, y, z in grain],
            faces,
            rng.choice(colors),
        )


def noodle_strand(part, points, *, radius, color, steps=3, sides=5):
    """Sweep an open strand along a smooth path of control points.

    Callers choose the path, thickness and colour independently, including for parboiled
    ramen in broth or a thicker strand draped over a mound of spaghetti.
    """
    part.add(*tube(curve(points, steps), radius, sides), color)
