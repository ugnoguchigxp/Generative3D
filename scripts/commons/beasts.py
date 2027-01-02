"""A cow, a pig and a snake, each with bones and with clips that go on and on. They look at those who watch (-y), their
left on +x. A place is told as (f, s, z): how far forward, how far to the left, how high.

The body, the neck, the head and the legs are drawn out along lines, grown together into one skin and thinned; its picture is
seen from the side, once for the left and once for the right. The feet of a walk are put where they have to be, and the legs
bent to reach them, so that a foot on the ground stays there while the beast goes on by `stride` a round."""
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../creatures"))
import common
from common import curve, kit, swept
from lib import fbm, grid_mesh, join, nearest, new_object, pchip, positions, shade_smooth, smooth, with_modifier
from rig import Clip, Pose, Rig, build, follow, share, turn


def world(p):
    """(f, s, z) as Blender has it."""
    p = np.asarray(p, float)
    return np.stack([p[..., 1], -p[..., 0], p[..., 2]], axis=-1)


def beast(p):
    """And back."""
    return np.stack([-p[:, 1], p[:, 0], p[:, 2]], axis=1)


def drawn(rows, n=20, fine=8, side=0.0, square=2.2, out=None):
    """A round body along a line in the plane that parts left from right: rows of (f, z, half as wide, over the line, under
    it). For a leg, which goes down, over is before and under behind. `out`: how far aside each row lies."""
    rows = np.array(rows, float)
    t = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(rows[:, :2], axis=0).T))])
    at = np.unique(np.concatenate([np.linspace(a, b, fine) for a, b in zip(t, t[1:])]))
    f, z, w, over, under = (pchip(list(zip(t, rows[:, k])))(at) for k in range(5))
    aside = pchip(list(zip(t, out)))(at) if out else np.full(len(at), side)
    df, dz = np.gradient(f, at), np.gradient(z, at)
    long = np.hypot(df, dz)
    df, dz = df / long, dz / long
    a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    c, s = np.cos(a), np.sin(a)
    cx, sx = np.sign(c) * np.abs(c) ** (2 / square), np.sign(s) * np.abs(s) ** (2 / square)
    off = np.where(sx >= 0, over[:, None], under[:, None]) * sx
    return world(np.stack([f[:, None] - dz[:, None] * off, aside[:, None] + w[:, None] * cx, z[:, None] + df[:, None] * off], axis=-1))


def leaf(root, tip, wide, thick, face, n=8, many=6, cup=0.0):
    """An ear: from its root to its tip, broad across `face`."""
    root, tip, face = (np.asarray(v, float) for v in (root, tip, face))
    way = tip - root
    across = np.cross(way, face)
    across /= np.linalg.norm(across)
    face = np.cross(across, way)
    face /= np.linalg.norm(face)
    t = np.linspace(0, 1, many)
    w = wide * np.sin(np.pi * np.clip(0.16 + 0.84 * t, 0, 1)) ** 0.75
    w[-1] = wide * 0.08
    a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    middle = root + t[:, None] * way + face * (cup * np.sin(np.pi * t))[:, None]
    return world(middle[:, None] + across * (w[:, None] * np.cos(a))[..., None] + face * (thick * np.sin(a))[None, :, None])


class Skin:
    """Bodies that grow together, and small ones that are laid on at the end."""

    def __init__(self):
        self.bodies, self.names, self.laid = [], [], []

    def grow(self, name, points):
        verts, faces = grid_mesh(points)
        self.bodies.append(new_object(name, verts, faces, True))
        self.names.append(name)

    def lay(self, name, points, uv=None):
        """`points`, or what makes them once one can ask how far aside the skin is at a place (f, z) of a side."""
        self.laid.append((name, points if callable(points) else lambda _: points, uv))

    def made(self, name, voxel, triangles, rounds=6):
        """One mesh, and for each of its places which body it was of."""
        places = np.concatenate([positions(o) for o in self.bodies])
        part = np.concatenate([np.full(len(o.data.vertices), i) for i, o in enumerate(self.bodies)])
        whole = join(self.bodies, "whole")
        whole = with_modifier(whole, "REMESH", mode="VOXEL", voxel_size=voxel, adaptivity=0.0, use_smooth_shade=True)
        whole = with_modifier(whole, "SMOOTH", factor=0.5, iterations=rounds)
        have = sum(len(p.vertices) - 2 for p in whole.data.polygons)
        whole = with_modifier(whole, "DECIMATE", ratio=min(1, triangles / have))
        whole = with_modifier(whole, "TRIANGULATE")
        points = positions(whole)
        points[:, 2] = np.maximum(points[:, 2], 0)
        labels = [self.names[i] for i in part[nearest(places, points)]]
        faces = [tuple(p.vertices) for p in whole.data.polygons]
        verts, uvs = points.tolist(), [None] * len(points)
        tree = BVHTree.FromPolygons(verts, faces)

        def on(f, z, side):
            hit = tree.ray_cast(Vector((side * 2.0, -f, z)), Vector((-side, 0, 0)))[0]
            return hit.x

        for label, points_, uv in self.laid:
            more, own = grid_mesh(points_(on))
            more = np.array(more)
            first = len(verts)
            shell = new_object("laid", more.tolist(), own, True)
            faces += [tuple(first + i for i in p.vertices) for p in shell.data.polygons]
            bpy.data.objects.remove(shell)
            verts += more.tolist()
            labels += [label] * len(more)
            uvs += list(uv(beast(more))) if uv else [None] * len(more)
        bpy.data.objects.remove(whole)
        body = new_object(name, verts, faces)
        shade_smooth(body)
        return body, np.array(labels), uvs


class Coat:
    """The picture: what one sees from the left over what one sees from the right."""

    def __init__(self, name, box, wide, paint):
        self.name, self.box, self.wide = name, box, wide
        (f0, f1), (z0, z1) = box
        self.high = round(wide * (z1 - z0) / (f1 - f0))
        rows = []
        for side in (-1, 1):
            f, z = np.meshgrid(f0 + (np.arange(wide) + 0.5) / wide * (f1 - f0), z0 + (np.arange(self.high) + 0.5) / self.high * (z1 - z0))
            rgb = paint(f.ravel(), z.ravel(), side).reshape(self.high, wide, 3)
            self.eye(rgb)
            rows.append(rgb)
        self.pixels = np.clip(np.concatenate(rows), 0, 1)

    EYE = 14

    def eye(self, rgb):
        """An eye in the upper corner before, where nothing of the beast is."""
        e = self.EYE
        y, x = np.mgrid[0 : 2 * e, 0 : 2 * e] / e - 1 + 0.5 / e
        r = np.hypot(x, y)
        own = np.where((r < 0.60)[..., None], (0.10, 0.08, 0.08), (0.24, 0.17, 0.14))
        own = np.where((r > 0.80)[..., None], (0.17, 0.13, 0.12), own)
        own = np.where((np.hypot(x - 0.22, y - 0.32) < 0.20)[..., None], (0.86, 0.86, 0.84), own)
        rgb[-2 * e - 2 : -2, -2 * e - 2 : -2] = own

    def on_eye(self, centre, r):
        e, w, h = self.EYE, self.wide, self.high
        half = 0 if centre[1] < 0 else 0.5
        return lambda p: np.stack([(w - 2 - e + np.clip((p[:, 0] - centre[0]) / r, -1, 1) * (e - 1)) / w, half + (h - 2 - e + np.clip((p[:, 2] - centre[2]) / r, -1, 1) * (e - 1)) / h / 2], axis=1)

    def uv(self, p, left):
        (f0, f1), (z0, z1) = self.box
        return np.stack([(p[:, 0] - f0) / (f1 - f0), np.clip((p[:, 2] - z0) / (z1 - z0), 0.002, 0.998) / 2 + np.where(left, 0.5, 0)], axis=1)

    def lay(self, body, uvs):
        mesh = body.data
        layer = mesh.uv_layers.new(name="UVMap")
        p = beast(positions(body))
        for face in mesh.polygons:
            ids = list(face.vertices)
            left = np.full(len(ids), p[ids, 1].mean() > 0)
            for loop, i, uv in zip(face.loop_indices, ids, self.uv(p[ids], left)):
                layer.data[loop].uv = uvs[i] if uvs[i] is not None else uv
        self.wrap(body)

    def wrap(self, body, rough=0.8):
        image = bpy.data.images.new(self.name, self.pixels.shape[1], self.pixels.shape[0], alpha=False)
        image.pixels.foreach_set(np.concatenate([self.pixels, np.ones((*self.pixels.shape[:2], 1))], axis=2).astype(np.float32).ravel())
        image.filepath_raw = os.path.join(sys.argv[sys.argv.index("--") + 1], f"{self.name}.png")
        image.file_format = "PNG"
        image.save()
        image.pack()
        made = bpy.data.materials.new(self.name)
        made.use_nodes = True
        made.use_backface_culling = True
        nodes, links = made.node_tree.nodes, made.node_tree.links
        seen = nodes.new("ShaderNodeTexImage")
        seen.image = image
        links.new(seen.outputs["Color"], nodes["Principled BSDF"].inputs["Base Color"])
        nodes["Principled BSDF"].inputs["Roughness"].default_value = rough
        nodes["Principled BSDF"].inputs["Metallic"].default_value = 0
        body.data.materials.append(made)


def written(name, body, arm):
    for it in bpy.context.scene.objects:
        it.select_set(it in (body, arm))
    work = sys.argv[sys.argv.index("--") + 1]
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(work, f"{name}.glb"), export_format="GLB", use_selection=True, export_yup=True, export_apply=False,
        export_normals=True, export_texcoords=True, export_materials="EXPORT", export_image_format="AUTO", export_vertex_color="NONE",
        export_skins=True, export_influence_nb=4, export_def_bones=False, export_rest_position_armature=True, export_morph=False,
        export_animations=True, export_animation_mode="ACTIONS", export_force_sampling=False, export_optimize_animation_size=False)
    kit.saved(name, [body], name)


# --- how it goes ---


class Leg:
    """Three bones: from the shoulder or the hip to the knee or the hock, to the fetlock, and the hoof."""

    def __init__(self, name, side, joints, phase):
        self.name, self.side, self.phase = name, side, phase
        self.joints = np.array(joints, float)  # (f, z) of the hip, the knee and the fetlock
        h, k, a = self.joints
        self.l1, self.l2 = np.linalg.norm(k - h), np.linalg.norm(a - k)
        self.bend = math.copysign(1, (k - h)[0] * (a - h)[1] - (k - h)[1] * (a - h)[0])

    def bones(self, rig, body):
        parent = body
        for i, (f, z) in enumerate(self.joints):
            parent = rig.bone(f"{self.name}{i + 1}", parent, world((f, self.side, z)))

    def reach(self, fetlock, hip):
        """Turns of the two long bones that put the fetlock there: as seen from the left, down in front is more."""
        h, a = np.asarray(hip, float), np.asarray(fetlock, float)
        d = min(np.linalg.norm(a - h), (self.l1 + self.l2) * 0.9995)
        way = math.atan2(*(a - h)[::-1])
        c = np.clip((self.l1**2 + d * d - self.l2**2) / (2 * self.l1 * d), -1, 1)
        first = way - self.bend * math.acos(c)
        knee = h + self.l1 * np.array([math.cos(first), math.sin(first)])
        end = h + d * np.array([math.cos(way), math.sin(way)])
        second = math.atan2(*(end - knee)[::-1])
        rest = [math.atan2(*(q - p)[::-1]) for p, q in zip(self.joints, self.joints[1:])]
        return -(first - rest[0]), -(second - rest[1])

    def step(self, t, half, duty, lift, down, centre=0.0):
        """Its bones' turns at a moment (0..1) of a walk whose feet go `half` before and behind."""
        p = (t + self.phase) % 1
        h, _, a = self.joints
        if p < duty:
            on, up, fold = half - 2 * half * p / duty, 0.0, 0.0
        else:
            q = (p - duty) / (1 - duty)
            on = -half + 2 * half * (q * q * (3 - 2 * q))
            up, fold = lift * math.sin(math.pi * q) ** 0.8, 0.75 * math.sin(math.pi * min(1, q * 1.25)) if q < 0.8 else 0.0
        one, two = self.reach((a[0] + centre + on, a[1] + up), (h[0], h[1] + down))
        return self.turns(one, two, fold)

    def turns(self, one, two, fold=0.0):
        return {f"{self.name}1": Pose(rot=turn("x", one)), f"{self.name}2": Pose(rot=turn("x", two - one)), f"{self.name}3": Pose(rot=turn("x", fold - two))}


def carried(p, labels, legs, spine, tail, ears, low, high, near):
    """How much each bone carries each place. `spine`: (bone, where it begins), from the hips to the head."""
    out = {}
    names, joints = [n for n, _ in spine], np.array([j for _, j in spine], float)
    joints = np.vstack([joints, 2 * joints[-1] - joints[-2]])
    long = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(joints, axis=0), axis=1))])
    best, where = np.full(len(p), 9.0), np.zeros(len(p))
    q = p[:, [0, 2]]
    for a, b, s0 in zip(joints, joints[1:], long):
        e = b - a
        u = np.clip(((q - a) @ e) / (e @ e), 0, 1)
        d = np.linalg.norm(q - (a + u[:, None] * e), axis=1)
        nearer = d < best
        best, where = np.where(nearer, d, best), np.where(nearer, s0 + u * np.linalg.norm(e), where)
    head = np.isin(labels, ["head", "eye", "horn"])
    where = np.where(head, long[-2] + 0.2, where)
    left = np.ones(len(p))
    for leg in legs:
        h, k, a = leg.joints
        own = labels == leg.name
        axis = np.interp(p[:, 2], [k[1], h[1]], [k[0], h[0]])
        d = np.hypot(p[:, 0] - axis, p[:, 1] - leg.side)
        beside = np.where(own, 1.0, np.where(labels == "body", 1 - smooth(near * 0.8, near * 1.8, d), 0.0))
        share_ = beside * (1 - smooth(low, high, p[:, 2]))
        down = [h[1] - z for z in (h[1], k[1], a[1])]
        parts = share(h[1] - p[:, 2], down, 0.16)
        for i, w in enumerate(parts):
            out[f"{leg.name}{i + 1}"] = w * share_
        left = left * (1 - share_)
    if tail:
        names_t, stops = tail
        own = labels == "tail"
        along = np.where(own, -(p[:, 2] - stops[0]), 0)
        for n, w in zip(names_t, share(along, [stops[0] - z for z in stops], 0.4)):
            out[n] = np.where(own, w, 0)
        left = np.where(own, 0, left)
    for n in ears:
        own = labels == n
        out[n] = own.astype(float)
        left = np.where(own, 0, left)
    for n, w in zip(names, share(where, list(long[:-1]), 0.5)):
        out[n] = w * left
    return out


def lie(rgb, where, colour):
    """Lays a colour over another, as much as `where` says."""
    k = np.clip(np.asarray(where, float), 0, 1)[:, None]
    return rgb * (1 - k) + np.array(colour) * k


def off_line(f, z, a, b):
    """How far from a line between two places, and on which side (over it is more than 0)."""
    a, b, p = np.array(a, float), np.array(b, float), np.stack([f, z], axis=1)
    e = b - a
    u = np.clip(((p - a) @ e) / (e @ e), 0, 1)
    d = np.linalg.norm(p - (a + u[:, None] * e), axis=1)
    return d, np.sign(e[0] * (p[:, 1] - a[1]) - e[1] * (p[:, 0] - a[0]))


def ball(centre, r, scale=(1, 1, 1), n=9, m=5):
    a, b = np.linspace(0.12, np.pi - 0.12, m), np.linspace(0, 2 * np.pi, n, endpoint=False)
    at = np.stack([np.sin(a)[:, None] * np.cos(b) * scale[0], np.cos(a)[:, None] * np.ones(n) * scale[1], np.sin(a)[:, None] * np.sin(b) * scale[2]], axis=-1)
    return world(np.asarray(centre) + r * at)


def cow():
    skin = Skin()
    skin.grow("body", drawn([(-0.93, 1.12, 0.06, 0.08, 0.12), (-0.88, 1.13, 0.17, 0.20, 0.27), (-0.70, 1.12, 0.265, 0.265, 0.37), (-0.42, 1.08, 0.300, 0.285, 0.41), (-0.06, 1.03, 0.335, 0.315, 0.44), (0.28, 1.04, 0.300, 0.330, 0.42), (0.52, 1.08, 0.235, 0.325, 0.38), (0.70, 1.10, 0.165, 0.250, 0.30), (0.81, 1.11, 0.07, 0.12, 0.15)], 30))
    skin.grow("neck", drawn([(0.44, 1.13, 0.17, 0.25, 0.33), (0.70, 1.22, 0.125, 0.19, 0.30), (0.92, 1.34, 0.098, 0.130, 0.205), (1.08, 1.43, 0.082, 0.085, 0.12)], 22))
    skin.grow("head", drawn([(1.02, 1.455, 0.055, 0.045, 0.06), (1.05, 1.435, 0.104, 0.078, 0.095), (1.13, 1.375, 0.122, 0.098, 0.132), (1.23, 1.298, 0.098, 0.084, 0.120), (1.33, 1.220, 0.076, 0.068, 0.090), (1.41, 1.158, 0.082, 0.070, 0.080), (1.45, 1.127, 0.074, 0.058, 0.066), (1.466, 1.114, 0.042, 0.034, 0.038)], 24, square=2.4))
    skin.grow("body", drawn([(-0.62, 0.70, 0.10, 0.08, 0.06), (-0.44, 0.665, 0.155, 0.10, 0.125), (-0.27, 0.70, 0.10, 0.06, 0.07)], 18))
    legs = []
    for side, tag in ((1, "l"), (-1, "r")):
        fore = drawn([(0.46, 0.98, 0.075, 0.13, 0.12), (0.48, 0.80, 0.070, 0.095, 0.095), (0.495, 0.60, 0.050, 0.060, 0.062), (0.500, 0.44, 0.050, 0.052, 0.045), (0.500, 0.37, 0.043, 0.044, 0.040), (0.500, 0.23, 0.031, 0.031, 0.036), (0.505, 0.13, 0.040, 0.038, 0.044), (0.522, 0.075, 0.038, 0.036, 0.036), (0.535, 0.045, 0.050, 0.050, 0.044), (0.545, 0.0, 0.056, 0.064, 0.046)], 14, side=side * 0.155, out=[side * k for k in (0.17, 0.17, 0.158, 0.15, 0.15, 0.15, 0.15, 0.15, 0.152, 0.154)])
        skin.grow(f"f{tag}", fore)
        hind = drawn([(-0.60, 1.05, 0.10, 0.20, 0.20), (-0.55, 0.86, 0.098, 0.155, 0.175), (-0.585, 0.70, 0.072, 0.105, 0.110), (-0.665, 0.56, 0.046, 0.062, 0.060), (-0.725, 0.47, 0.042, 0.052, 0.050), (-0.715, 0.36, 0.036, 0.040, 0.042), (-0.695, 0.24, 0.033, 0.034, 0.038), (-0.680, 0.135, 0.041, 0.039, 0.045), (-0.660, 0.078, 0.038, 0.036, 0.036), (-0.645, 0.045, 0.050, 0.050, 0.044), (-0.635, 0.0, 0.055, 0.062, 0.046)], 14, side=side * 0.17, out=[side * k for k in (0.17, 0.19, 0.185, 0.17, 0.165, 0.165, 0.165, 0.165, 0.165, 0.167, 0.169)])
        skin.grow(f"h{tag}", hind)
        skin.lay(f"ear{tag}", leaf((1.045, side * 0.085, 1.425), (1.005, side * 0.265, 1.385), 0.062, 0.010, (1, 0, 0.35), cup=-0.02))
        horn = curve([Vector(p) for p in ((1.055, 0.060, 1.500), (1.055, 0.125, 1.522), (1.080, 0.165, 1.560), (1.105, 0.158, 1.605))], 2)
        skin.lay("horn", world(np.array(swept(horn, [0.026, 0.024, 0.021, 0.017, 0.012, 0.007, 0.002], (0, 0, 1), 6)[0]) * (1, side, 1)), lambda p: np.tile([0.985, 0.03], (len(p), 1)))
        skin.lay("body", ball((-0.38, side * 0.055, 0.535), 0.017, (1, 1, 2.0), 5, 3))
        skin.lay("body", ball((-0.50, side * 0.055, 0.540), 0.017, (1, 1, 2.0), 5, 3))
        skin.lay("eye", ball((1.457, side * 0.034, 1.146), 0.013, (0.7, 1.1, 0.8), 5, 3), lambda p: np.tile([0.985, 0.09], (len(p), 1)))
        legs += [Leg(f"f{tag}", side * 0.155, [(0.455, 1.10), (0.500, 0.405), (0.505, 0.125)], 0.25 if side > 0 else 0.75), Leg(f"h{tag}", side * 0.17, [(-0.55, 1.08), (-0.725, 0.47), (-0.680, 0.130)], 0.0 if side > 0 else 0.5)]
    skin.lay("tail", drawn([(-0.90, 1.30, 0.030, 0.03, 0.03), (-0.965, 1.22, 0.022, 0.022, 0.022), (-0.985, 1.00, 0.016, 0.016, 0.016), (-0.985, 0.74, 0.013, 0.013, 0.013), (-0.985, 0.66, 0.026, 0.024, 0.024), (-0.985, 0.54, 0.030, 0.028, 0.028), (-0.985, 0.44, 0.004, 0.004, 0.004)], 6, 2))
    box = ((-1.06, 1.52), (0.0, 1.64))

    def paint(f, z, side):
        # (Where left and right meet, over the back and below, they are of one mind.)
        aside = side * np.sqrt(np.clip(1 - ((z - 1.0) / 0.37) ** 2, 0, 1)) * (f < 1.0)
        at = np.stack([f, z, aside], axis=1)
        rgb = np.tile([0.835, 0.815, 0.765], (len(f), 1)) + 0.03 * fbm(at * 9, 5)[:, None]
        spots = fbm(at * (2.15, 2.4, 0.8) + (3.1, 0.7, 0), 31, 3, 0.35) + 0.035 * fbm(at * 22, 8)
        black = smooth(-0.004, 0.012, spots - 0.02 - 0.55 * (1 - smooth(0.56, 0.84, z)))
        black = black * smooth(0.40, 0.52, z)
        neck, _ = off_line(f, z, (0.66, 1.25), (0.98, 1.42))
        black = np.maximum(black, 1 - smooth(0.145, 0.165, neck + 0.05 * fbm(at * 6, 3)))
        head = smooth(0.985, 1.0, f) * smooth(1.0, 1.03, z)
        black = np.maximum(black, head)
        face, _ = off_line(f, z, (1.05, 1.53), (1.40, 1.235))
        black = black * (1 - head * (1 - smooth(0.026, 0.040, face + 0.008 * fbm(at * 14, 4))))
        rgb = lie(rgb, black, (0.165, 0.155, 0.155))
        rgb = lie(rgb, smooth(1.415, 1.435, f + 0.10 * (z - 1.13)) * (z > 0.9), (0.56, 0.47, 0.44))
        mouth, _ = off_line(f, z, (1.330, 1.140), (1.440, 1.085))
        rgb = lie(rgb, 1 - smooth(0.004, 0.009, mouth), (0.25, 0.19, 0.18))
        udder = smooth(-0.60, -0.55, f) * (1 - smooth(-0.24, -0.20, f)) * (1 - smooth(0.635, 0.675, z)) * smooth(0.46, 0.48, z)
        rgb = lie(rgb, udder, (0.76, 0.58, 0.53))
        rgb = lie(rgb, 1 - smooth(0.058, 0.066, z), (0.25, 0.225, 0.21))
        rgb = lie(rgb, (f < -0.94) & (z < 0.71), (0.20, 0.185, 0.18))
        rgb = rgb * (0.80 + 0.20 * smooth(0.50, 0.98, z) + 0.12 * (1 - smooth(0.42, 0.55, z)))[:, None]
        rgb[(f > 1.42) & (z < 0.10)] = (0.74, 0.69, 0.58)
        rgb[(f > 1.42) & (z >= 0.10) & (z < 0.24)] = (0.13, 0.11, 0.11)
        return rgb

    coat = Coat("cow", box, 320, paint)
    for side in (1, -1):
        centre = (1.150, side, 1.405)
        skin.lay("eye", lambda on, side=side: ball((1.150, on(1.150, 1.405, side) - side * 0.006, 1.405), 0.027, (1, 0.62, 0.86)), coat.on_eye(centre, 0.027))
    body, labels, uvs = skin.made("cow", 0.014, 1740)
    coat.lay(body, uvs)
    rig = Rig()
    rig.bone("body", None, world((0, 0, 1.05)))
    spine = [("body", (-0.6, 1.10)), ("neck1", (0.56, 1.14)), ("neck2", (0.78, 1.27)), ("head", (1.06, 1.42))]
    rig.bone("neck1", "body", world((0.56, 0, 1.14)))
    rig.bone("neck2", "neck1", world((0.78, 0, 1.27)))
    rig.bone("head", "neck2", world((1.06, 0, 1.42)))
    for side, tag in ((1, "l"), (-1, "r")):
        rig.bone(f"ear{tag}", "head", world((1.045, side * 0.085, 1.425)))
    for leg in legs:
        leg.bones(rig, "body")
    tail = rig.chain("tail", "body", [world((-0.90, 0, 1.30)), world((-0.98, 0, 1.08)), world((-0.985, 0, 0.80)), world((-0.985, 0, 0.44))][:3])

    def walk(a):
        t = a / (2 * math.pi)
        down = -0.034 + 0.010 * math.cos(2 * a)
        pose = {"body": Pose(loc=(0.012 * math.sin(a), 0, down)), "neck1": Pose(rot=turn("x", 0.05 + 0.045 * math.sin(2 * a))), "head": Pose(rot=turn("x", -0.04 - 0.03 * math.sin(2 * a)))}
        for leg in legs:
            pose |= leg.step(t, 0.25, 0.62, 0.10 if leg.name[0] == "f" else 0.075, down, 0.0 if leg.name[0] == "f" else 0.055)
        for i, n in enumerate(tail):
            pose[n] = Pose(rot=turn("y", 0.07 * math.sin(a - 0.7 * i)))
        return pose

    def idle(a):
        pose = {n: Pose(rot=turn("y", (0.10 + 0.17 * i) * math.sin(a - 0.7 * i)) @ turn("x", -0.05)) for i, n in enumerate(tail)}
        flick = max(0.0, math.sin(2 * a)) ** 3
        return pose | {"neck1": Pose(rot=turn("x", 0.03 * math.sin(a))), "head": Pose(rot=turn("z", 0.10 * math.sin(a))), "earl": Pose(rot=turn("z", 0.45 * flick)), "earr": Pose(rot=turn("z", -0.35 * max(0.0, -math.sin(2 * a)) ** 3))}

    def graze(a):
        pull = 0.05 * math.sin(2 * a)
        sway = 0.09 * math.sin(a)
        return {"neck1": Pose(rot=turn("z", sway) @ turn("x", 1.16), loc=(0, 0, -0.10)), "neck2": Pose(rot=turn("x", 0.86)), "head": Pose(rot=turn("x", -1.10 + pull)), "earl": Pose(rot=turn("z", 0.2 * math.sin(2 * a))), tail[0]: Pose(rot=turn("y", 0.12 * math.sin(a))), tail[1]: Pose(rot=turn("y", 0.22 * math.sin(a - 0.7)))}

    weights = carried(beast(positions(body)), labels, legs, spine, (tail, [1.30, 1.08, 0.80]), ["earl", "earr"], 0.74, 1.02, 0.15)
    arm = build(rig, [Clip("walk", 1.4, 16, walk), Clip("idle", 5, 12, idle), Clip("graze", 4, 8, graze)], [(body, weights)], "cow")
    written("cow", body, arm)


def pig():
    skin = Skin()
    skin.grow("body", drawn([(-0.60, 0.47, 0.05, 0.06, 0.07), (-0.565, 0.475, 0.135, 0.155, 0.16), (-0.42, 0.465, 0.205, 0.235, 0.225), (-0.10, 0.435, 0.225, 0.255, 0.255), (0.18, 0.445, 0.210, 0.250, 0.245), (0.36, 0.470, 0.175, 0.220, 0.205), (0.48, 0.485, 0.125, 0.155, 0.145), (0.56, 0.49, 0.06, 0.08, 0.08)], 28))
    skin.grow("head", drawn([(0.36, 0.50, 0.145, 0.175, 0.170), (0.50, 0.505, 0.128, 0.135, 0.150), (0.59, 0.472, 0.106, 0.102, 0.128), (0.665, 0.442, 0.076, 0.070, 0.088), (0.715, 0.427, 0.061, 0.057, 0.063), (0.742, 0.420, 0.065, 0.063, 0.062), (0.760, 0.416, 0.063, 0.061, 0.060), (0.763, 0.415, 0.040, 0.038, 0.038)], 22))
    legs = []
    for side, tag in ((1, "l"), (-1, "r")):
        skin.grow(f"f{tag}", drawn([(0.27, 0.42, 0.075, 0.105, 0.095), (0.28, 0.30, 0.062, 0.075, 0.070), (0.285, 0.21, 0.044, 0.048, 0.046), (0.285, 0.13, 0.034, 0.036, 0.036), (0.290, 0.075, 0.037, 0.036, 0.040), (0.298, 0.040, 0.036, 0.038, 0.034), (0.304, 0.0, 0.041, 0.050, 0.036)], 13, out=[side * k for k in (0.12, 0.125, 0.12, 0.118, 0.118, 0.118, 0.118)]))
        skin.grow(f"h{tag}", drawn([(-0.38, 0.46, 0.09, 0.140, 0.145), (-0.36, 0.34, 0.080, 0.115, 0.120), (-0.40, 0.24, 0.050, 0.062, 0.062), (-0.435, 0.175, 0.036, 0.040, 0.042), (-0.425, 0.115, 0.033, 0.034, 0.036), (-0.415, 0.070, 0.037, 0.036, 0.040), (-0.405, 0.038, 0.036, 0.038, 0.034), (-0.398, 0.0, 0.041, 0.050, 0.036)], 13, out=[side * k for k in (0.12, 0.135, 0.13, 0.125, 0.125, 0.125, 0.125, 0.125)]))
        skin.lay(f"ear{tag}", leaf((0.465, side * 0.085, 0.605), (0.625, side * 0.165, 0.615), 0.078, 0.008, (0.45, side * 0.75, 0.45), cup=0.018))
        skin.lay("eye", ball((0.7625, side * 0.023, 0.420), 0.0135, (0.35, 0.72, 1.0), 6, 3), lambda p: np.tile([0.985, 0.09], (len(p), 1)))
        legs += [Leg(f"f{tag}", side * 0.12, [(0.265, 0.47), (0.285, 0.185), (0.288, 0.075)], 0.25 if side > 0 else 0.75), Leg(f"h{tag}", side * 0.125, [(-0.34, 0.46), (-0.435, 0.178), (-0.415, 0.070)], 0.0 if side > 0 else 0.5)]
    # A tail with a turn in it.
    t = np.linspace(0, 1, 15)
    a = 2 * np.pi * 1.25 * t
    r = 0.030 * np.sin(np.pi * np.clip(t * 1.15, 0, 1)) ** 0.7
    line = np.stack([-0.585 - 0.085 * t, r * np.sin(a), 0.565 + 0.030 * t + r * (np.cos(a) - 0.4)], axis=1)
    thick = 0.0125 * (1 - 0.75 * t)
    c = np.linspace(0, 2 * np.pi, 6, endpoint=False)
    along = np.gradient(line, axis=0)
    along /= np.linalg.norm(along, axis=1)[:, None]
    one = np.cross(along, (0.3, 1, 0.2))
    one /= np.linalg.norm(one, axis=1)[:, None]
    two = np.cross(along, one)
    skin.lay("curl", world(line[:, None] + thick[:, None, None] * (one[:, None] * np.cos(c)[None, :, None] + two[:, None] * np.sin(c)[None, :, None])))
    box = ((-0.70, 0.88), (0.0, 0.78))

    def paint(f, z, side):
        at = np.stack([f, z, np.full(len(f), side * 5.0)], axis=1)
        rgb = np.tile([0.775, 0.645, 0.590], (len(f), 1)) + (0.030 * fbm(at * 7, 3) + 0.016 * fbm(at * (20, 60, 1), 9))[:, None]
        rgb = lie(rgb, 0.45 * smooth(0.60, 0.72, z) * (f < 0.42), (0.84, 0.72, 0.64))
        rgb = lie(rgb, 0.55 * smooth(0.715, 0.740, f), (0.69, 0.50, 0.47))
        cheek = np.hypot(f - 0.585, z - 0.415)
        rgb = lie(rgb, 0.35 * (1 - smooth(0.02, 0.075, cheek)), (0.76, 0.50, 0.46))
        ear, _ = off_line(f, z, (0.50, 0.615), (0.60, 0.64))
        rgb = lie(rgb, 0.45 * (1 - smooth(0.01, 0.035, ear)) * (z > 0.60), (0.70, 0.46, 0.43))
        mouth, _ = off_line(f, z, (0.600, 0.378), (0.728, 0.374))
        rgb = lie(rgb, 1 - smooth(0.0025, 0.0065, mouth), (0.42, 0.25, 0.24))
        for x in (0.640, 0.664, 0.688):
            fold, _ = off_line(f, z, (x, 0.488 - (x - 0.640) * 0.45), (x + 0.010, 0.460 - (x - 0.640) * 0.45))
            rgb = lie(rgb, 0.35 * (1 - smooth(0.0025, 0.007, fold)), (0.55, 0.36, 0.33))
        rgb = lie(rgb, 1 - smooth(0.030, 0.036, z), (0.36, 0.29, 0.265))
        rgb = lie(rgb, 0.30 * (1 - smooth(0.05, 0.16, z)), (0.55, 0.42, 0.36))
        rgb = rgb * (0.84 + 0.16 * smooth(0.20, 0.42, z) + 0.10 * (1 - smooth(0.14, 0.22, z)))[:, None]
        rgb[(f > 0.835) & (z < 0.12)] = (0.24, 0.15, 0.15)
        return rgb

    coat = Coat("pig", box, 288, paint)
    for side in (1, -1):
        centre = (0.592, side, 0.520)
        skin.lay("eye", lambda on, side=side: ball((0.592, on(0.592, 0.520, side) - side * 0.003, 0.520), 0.0145, (1, 0.62, 0.9)), coat.on_eye(centre, 0.0145))
    body, labels, uvs = skin.made("pig", 0.0085, 1950)
    coat.lay(body, uvs)
    rig = Rig()
    rig.bone("body", None, world((0, 0, 0.45)))
    spine = [("body", (-0.4, 0.46)), ("neck", (0.33, 0.49)), ("head", (0.47, 0.505))]
    rig.bone("neck", "body", world((0.33, 0, 0.49)))
    rig.bone("head", "neck", world((0.47, 0, 0.505)))
    for side, tag in ((1, "l"), (-1, "r")):
        rig.bone(f"ear{tag}", "head", world((0.475, side * 0.085, 0.600)))
    for leg in legs:
        leg.bones(rig, "body")
    rig.bone("curl", "body", world((-0.585, 0, 0.565)))

    def walk(a):
        down = -0.014 + 0.006 * math.cos(2 * a)
        pose = {"body": Pose(loc=(0.008 * math.sin(a), 0, down)), "neck": Pose(rot=turn("x", 0.06 + 0.05 * math.sin(2 * a))), "head": Pose(rot=turn("x", 0.03 * math.sin(2 * a + 0.8))), "earl": Pose(rot=turn("x", 0.13 * math.sin(2 * a))), "earr": Pose(rot=turn("x", 0.13 * math.sin(2 * a))), "curl": Pose(rot=turn("z", 0.30 * math.sin(2 * a)))}
        for leg in legs:
            pose |= leg.step(a / (2 * math.pi), 0.115, 0.60, 0.045, down, 0.0 if leg.name[0] == "f" else 0.035)
        return pose

    def idle(a):
        return {"neck": Pose(rot=turn("z", 0.10 * math.sin(a)) @ turn("x", 0.04 * math.sin(2 * a))), "head": Pose(rot=turn("z", 0.12 * math.sin(a - 0.5))), "earl": Pose(rot=turn("x", 0.4 * max(0.0, math.sin(2 * a)) ** 3)), "earr": Pose(rot=turn("x", 0.4 * max(0.0, math.sin(2 * a + 2)) ** 3)), "curl": Pose(rot=turn("z", 0.45 * math.sin(3 * a)))}

    def root(a):
        push = 0.09 * math.sin(2 * a)
        return {"neck": Pose(rot=turn("z", 0.16 * math.sin(a)) @ turn("x", 0.66 + push)), "head": Pose(rot=turn("x", 0.34 - push * 1.4)), "earl": Pose(rot=turn("x", 0.12 * math.sin(2 * a))), "earr": Pose(rot=turn("x", 0.12 * math.sin(2 * a))), "curl": Pose(rot=turn("z", 0.4 * math.sin(2 * a)))}

    weights = carried(beast(positions(body)), labels, legs, spine, None, ["earl", "earr", "curl"], 0.29, 0.43, 0.10)
    arm = build(rig, [Clip("walk", 0.9, 16, walk), Clip("idle", 4, 12, idle), Clip("root", 3, 12, root)], [(body, weights)], "pig")
    written("pig", body, arm)


def snake():
    long, many, wave = 1.5, 15, 0.52
    amp = lambda x: 0.085 * (0.45 + 0.55 * smooth(0.0, 0.35, long * 0.86 - x)) * (0.5 + 0.5 * smooth(-0.05, 0.3, x))

    def line(phase, n=400):
        """The body along its waves, from the tail to the head, as many places evenly apart as asked."""
        x = np.linspace(0, long, 3000)
        y = amp(x) * np.sin(2 * np.pi * x / wave + phase)
        s = np.concatenate([[0], np.cumsum(np.hypot(np.diff(x), np.diff(y)))])
        at = np.linspace(0, long, n)
        return np.stack([np.interp(at, s, x), np.interp(at, s, y)], axis=1)

    middle = line(0.0)[:, 0].max() / 2
    radius = pchip([(0, 0.0012), (0.10, 0.0070), (0.35, 0.0165), (0.70, 0.0235), (1.05, 0.0220), (1.30, 0.0165), (1.375, 0.0140), (1.415, 0.0190), (1.445, 0.0215), (1.475, 0.0165), (1.494, 0.0095), (1.5, 0.0025)])
    flat = pchip([(0, 1.0), (1.30, 0.94), (1.375, 0.92), (1.44, 0.66), (1.5, 0.70)])
    at = np.unique(np.concatenate([np.linspace(0, 1.33, 62), np.linspace(1.33, 1.5, 17)]))
    n = 12
    rest = line(0.0, 3001)
    centre = np.stack([np.interp(at, np.linspace(0, long, 3001), rest[:, k]) for k in (0, 1)], axis=1)
    way = np.stack([np.interp(at, np.linspace(0, long, 3001), np.gradient(rest[:, k])) for k in (0, 1)], axis=1)
    way /= np.linalg.norm(way, axis=1)[:, None]
    a = np.linspace(0, 2 * np.pi, n, endpoint=False) + np.pi / 2
    r, up = radius(at), radius(at) * flat(at)
    # (Its belly is flat where it lies.)
    lift = np.where(np.sin(a) < 0, 0.72, 1.0) * np.sin(a)
    f = centre[:, 0:1] - middle - way[:, 1:2] * r[:, None] * np.cos(a)
    s = centre[:, 1:2] + way[:, 0:1] * r[:, None] * np.cos(a)
    z = 0.72 * up[:, None] + up[:, None] * lift
    verts, faces = grid_mesh(world(np.stack([f, s, z], axis=-1)))
    where = np.concatenate([np.repeat(at, n), [0, long]])
    round_ = np.concatenate([np.tile(np.arange(n), len(at)), [0, 0]])
    parts = [(np.array(verts), faces, where, None)]
    wide, high = 512, 64

    def head_at(x, y, h):
        """A place told from the head: along it, aside, up."""
        i = int(np.searchsorted(at, x))
        i = min(i, len(at) - 1)
        c, w = centre[i], way[i]
        extra = x - at[i]
        return (c[0] - middle + w[0] * extra - w[1] * y, c[1] + w[1] * extra + w[0] * y, h)

    for side in (1, -1):
        spot = np.array(head_at(1.452, side * 0.0165, 0.0200))
        parts.append((ball(spot, 0.0046, (1, 1, 1), 8, 5), None, np.full(8 * 5 + 2, 1.452), (0.995, 0.5)))
    tongue = [(1.488, 0, 0.0016), (1.512, 0, 0.0014), (1.528, 0, 0.0012)]
    forks = [[*tongue, (1.545, side * 0.006, 0.0006)] for side in (1, -1)]
    for fork in forks:
        loops = [[head_at(x, y + t * math.cos(b), 0.0085 + 0.5 * t * math.sin(b)) for b in np.linspace(0, 2 * np.pi, 4, endpoint=False)] for x, y, t in fork]
        parts.append((world(np.array(loops)), None, np.full(4 * 4 + 2, 9.0), (0.995, 0.05)))
    verts, faces, whole, rounds, fixed = [], [], [], [], []
    for points, own, along, uv in parts:
        if own is None:
            points, own = grid_mesh(points)
            points = np.array(points)
        shell = new_object("part", points.tolist(), own, True)
        first = len(verts)
        verts += points.tolist()
        faces += [tuple(first + i for i in p.vertices) for p in shell.data.polygons]
        bpy.data.objects.remove(shell)
        whole += list(along)
        rounds += list(round_) if uv is None else [0] * len(points)
        fixed += [uv] * len(points)
    body = new_object("snake", verts, faces)
    shade_smooth(body)
    whole, rounds = np.array(whole, float), np.array(rounds)
    mesh = body.data
    layer = mesh.uv_layers.new(name="UVMap")
    for face in mesh.polygons:
        ids = list(face.vertices)
        turn_ = rounds[ids].astype(float)
        if turn_.max() - turn_.min() > n / 2:
            turn_ = np.where(turn_ < n / 2, turn_ + n, turn_)
        for loop, i, k in zip(face.loop_indices, ids, turn_):
            layer.data[loop].uv = fixed[i] if fixed[i] else (0.985 * whole[i] / long, k / n)
    # Seen from its back (0 and 1) round to its belly (the middle).
    x, v = np.meshgrid((np.arange(wide) + 0.5) / wide / 0.985 * long, (np.arange(high) + 0.5) / high)
    x, v = x.ravel(), v.ravel()
    down = 1 - np.abs(2 * v - 1)
    tiled = np.stack([x * 1.0, np.cos(2 * np.pi * v) * 0.05, np.sin(2 * np.pi * v) * 0.05], axis=1)
    rgb = np.tile([0.55, 0.50, 0.365], (len(x), 1)) + 0.05 * fbm(tiled * 40, 2)[:, None]
    saddle = np.abs((x / 0.074) % 1 - 0.5) * 2
    dark = 1 - smooth(-0.05, 0.05, saddle - (0.86 - down * 1.45))
    edge = 1 - smooth(-0.05, 0.05, np.abs(saddle - (0.86 - down * 1.45)) - 0.10)
    on = (x < 1.37).astype(float)
    rgb = lie(rgb, dark * on, (0.375, 0.285, 0.205))
    rgb = lie(rgb, edge * on * (down < 0.62), (0.205, 0.165, 0.135))
    flank = np.hypot((((x / 0.074 + 0.5) % 1) - 0.5) * 0.074 / 0.013, (down - 0.60) / 0.13)
    rgb = lie(rgb, (1 - smooth(0.8, 1.1, flank)) * on, (0.30, 0.235, 0.175))
    rgb = lie(rgb, smooth(0.74, 0.80, down), (0.735, 0.685, 0.545))
    rgb = lie(rgb, 0.35 * smooth(0.78, 0.82, down) * (np.sin(2 * np.pi * x / 0.0125) > 0.55), (0.53, 0.47, 0.36))
    # A dark band goes back from the eye.
    rgb = lie(rgb, smooth(1.36, 1.39, x) * (1 - smooth(1.462, 1.470, x)) * (1 - smooth(0.055, 0.085, np.abs(down - 0.45))), (0.20, 0.16, 0.13))
    rgb = lie(rgb, 0.7 * smooth(1.385, 1.40, x) * (1 - smooth(0.06, 0.14, down)), (0.36, 0.28, 0.20))
    rgb = lie(rgb, smooth(1.425, 1.43, x) * (1 - smooth(0.012, 0.026, np.abs(down - 0.68))), (0.23, 0.18, 0.15))
    scales = 0.5 + 0.5 * np.sin(2 * np.pi * (x / 0.0105 + 11 * v)) * np.sin(2 * np.pi * (x / 0.0105 - 11 * v))
    rgb = rgb * (0.90 + 0.14 * scales * (down < 0.76))[:, None]
    rgb = rgb.reshape(high, wide, 3)
    rgb[: high // 4, -5:] = (0.42, 0.17, 0.17)
    rgb[high // 4 :, -5:] = (0.12, 0.10, 0.08)
    coat = Coat.__new__(Coat)
    coat.name, coat.pixels = "snake", np.clip(rgb, 0, 1)
    coat.wrap(body, 0.42)

    stops = np.linspace(0, 1.40, many)
    joint = lambda phase: np.stack([np.interp(np.append(stops, long), np.linspace(0, long, 3001), line(phase, 3001)[:, k]) for k in (0, 1)], axis=1)
    # (To Blender's own axes, where a turn about z is a turn on the ground.)
    ground = lambda p: world(np.stack([p[:, 0] - middle, p[:, 1], np.full(len(p), 0.016)], axis=1))
    still = ground(joint(0.0))
    rig = Rig()
    rig.bone("body", None, still[0])
    names = rig.chain("b", "body", list(still[:-1]))
    rig.bone("tongue", names[-1], world(head_at(1.488, 0, 0.0085)))
    weights = dict(zip(names, share(np.where(whole > 5, 0, whole), list(stops), 0.5)))
    lick = whole > 5
    weights = {k: np.where(lick, 0, w) for k, w in weights.items()}
    weights["tongue"] = lick.astype(float)
    ahead = world(np.array([[*way[-3], 0.0]]))[0]
    inside = lambda out: Pose(loc=tuple(-0.052 * (1 - out) * ahead))

    def slither(a):
        here = ground(joint(a))
        pose = {n: Pose(rot=q) for n, q in zip(names, follow(still, here, "z"))}
        pose["body"] = Pose(loc=tuple(here[0] - still[0]))
        pose["tongue"] = inside(max(0.0, math.sin(2 * a)) ** 0.5)
        return pose

    def idle(a):
        """It holds up its head and looks about."""
        pose = {}
        for i, up_ in zip(range(many - 5, many), (0.42, 0.40, -0.10, -0.32, -0.36)):
            d = still[i + 1] - still[i]
            aside = np.cross(d, (0, 0, 1))
            pose[names[i]] = Pose(rot=turn("z", 0.10 * math.sin(a - 0.4 * (i - many))) @ turn(aside, up_ + 0.025 * math.sin(2 * a)))
        pose["tongue"] = inside(max(0.0, math.sin(3 * a)) ** 0.5)
        return pose

    arm = build(rig, [Clip("slither", 1.6, 16, slither), Clip("idle", 4, 16, idle)], [(body, weights)], "snake")
    written("snake", body, arm)
