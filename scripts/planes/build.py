"""Builds an aeroplane and paints it in all its liveries: -- <where to> <name>. Run by ./make.ts."""
import importlib
import os
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(__file__))
import bmesh
import bpy
import numpy as np
from paint import painter, rgb
from sheet import SIDE, corner, pack, picture, shade, swatch

work, name = sys.argv[sys.argv.index("--") + 1:][:2]
plane = importlib.import_module(name)
bpy.ops.wm.read_factory_settings(use_empty=True)

# What the small parts are of, whichever aeroplane they are on.
STUFFS = {
    "dark": "26282a", "metal": "777c7e", "wire": "55585a", "cockpit": "5d6653", "seat": "54584f", "leather": "5a4335", "suit": "545a4c",
    "skin": "c39f86", "goggle": "2f3436", "visor": "2d3338", "mask": "4b4e4a", "tyre": "333332", "hub": "8a8d88", "exhaust": "5b4a41",
    "wood": "7c5a3c", "spruce": "a88a5e", "frame": "565b5c", "burnt": "56524e", "duct": "8f9496",
}


def outward(points, faces, colour):
    """Turns the faces of a small part to its outside; what one looks into looks in."""
    bm = bmesh.new()
    verts = [bm.verts.new(p) for p in points]
    for face in faces:
        bm.faces.new([verts[k] for k in face])
    bm.verts.index_update()
    if colour == "cockpit":
        middle = np.mean(points, 0)
        for face in bm.faces:
            face.normal_update()
            if np.dot(np.array(face.calc_center_median()) - middle, face.normal) > 0:
                face.normal_flip()
    else:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    made = [tuple(v.index for v in face.verts) for face in bm.faces]
    bm.free()
    return points, made, colour


nodes = plane.shape()
for node in nodes:
    node.solids = [outward(*solid) for solid in node.solids]
sheets = [sheet for node in nodes for sheet in node.sheets]
fine = pack(sheets)
shade(nodes)
stuffs = list(dict.fromkeys(solid[2] for node in nodes for solid in node.solids))
assert len(stuffs) <= SIDE // 32

skin = bpy.data.materials.new("skin")
skin.use_nodes = True
shader = skin.node_tree.nodes["Principled BSDF"]
shader.inputs["Roughness"].default_value = getattr(plane, "ROUGH", 0.62)
shown = skin.node_tree.nodes.new("ShaderNodeTexImage")
skin.node_tree.links.new(shown.outputs["Color"], shader.inputs["Base Color"])
clear = bpy.data.materials.new("glass")
clear.use_nodes = True
pane = clear.node_tree.nodes["Principled BSDF"]
pane.inputs["Base Color"].default_value = (*getattr(plane, "GLASS", (0.55, 0.68, 0.70)), 1)
pane.inputs["Alpha"].default_value = getattr(plane, "CLEAR", 0.30)
pane.inputs["Roughness"].default_value = 0.08
clear.surface_render_method = "BLENDED"

middle = np.array(plane.AT, float)
# On a page ahead is +z and up is +y: for Blender, ahead is -y.
placed = lambda p, at: (-(p[1] - at[1]), p[0] - at[0], p[2] - at[2])
count = 0


def object_of(own, points, faces, uvs, material, at, small=0):
    """`small`: from this face on they are of small parts, whose rounds are of few sides and smooth nevertheless."""
    global count
    mesh = bpy.data.meshes.new(own)
    mesh.from_pydata([placed(p, at) for p in points], [], faces)
    if uvs:
        layer = mesh.uv_layers.new(name="UVMap")
        layer.data.foreach_set("uv", [v for uv in uvs for v in uv])
    mesh.materials.append(material)
    mesh.shade_smooth()
    bm = bmesh.new()
    bm.from_mesh(mesh)
    for edge in bm.edges:
        most = 74 if all(face.index >= small for face in edge.link_faces) else 42
        edge.smooth = bool(len(edge.link_faces) == 2 and edge.calc_face_angle(0) < np.radians(most))
    bm.to_mesh(mesh)
    bm.free()
    count += sum(len(p.vertices) - 2 for p in mesh.polygons)
    thing = bpy.data.objects.new(own, mesh)
    thing.location = placed(at, middle)
    bpy.context.scene.collection.objects.link(thing)
    return thing


things = {}
for node in nodes:
    points, faces, uvs = [], [], []
    for sheet in node.sheets:
        index = {}
        m, n = sheet.P.shape[:2]
        def number(i, j):
            key = tuple(np.round(sheet.P[i, j], 5))
            if key not in index:
                index[key] = len(points)
                points.append(sheet.P[i, j])
            return index[key]
        for i in range(m - 1):
            for j in range(n - 1):
                if not sheet.keep[i, j]:
                    continue
                # (The two triangles its picture is painted for: Sheet.at.)
                for three in ([(i, j), (i + 1, j), (i + 1, j + 1)], [(i, j), (i + 1, j + 1), (i, j + 1)]):
                    if sheet.flip:
                        three.reverse()
                    face = [number(*at) for at in three]
                    if len(set(face)) == 3:
                        faces.append(tuple(face))
                        uvs += [corner(sheet, *at) for at in three]
    large = len(faces)
    for own, some, colour, light in node.solids:
        at = len(points)
        points += list(own)
        faces += [tuple(at + k for k in face) for face in some]
        uvs += [swatch(stuffs.index(colour), light[k]) for face in some for k in face]
    if points:
        things[node.name] = object_of(node.name, points, faces, uvs, skin, middle if node.at is None else node.at, large)
    for own, some in node.glass:
        object_of(node.name, own, some, None, clear, middle)
for child, parent in getattr(plane, "ON", {}).items():
    things[child].parent = things[parent]
    things[child].matrix_parent_inverse = things[parent].matrix_world.inverted()

def homeless():
    """Takes the paths of this machine, which have its owner's name in them, out of what is saved."""
    # (A shorter path leaves the end of the longer one behind it in the file.)
    for screen in bpy.data.screens:
        for area in screen.areas:
            for space in area.spaces:
                if space.type == "FILE_BROWSER" and space.params:
                    space.params.directory = b"//" + b"-" * 900
                    space.params.directory = b"//"
    for image in bpy.data.images:
        for holder in [image, *image.packed_files]:
            holder.filepath = "//" + "-" * 900
            holder.filepath = f"//{name}.png"


# Only these, while one tries something out: names with commas between them.
wanted = os.environ.get("LIVERIES")
wanted = list(plane.LIVERIES) if wanted is None else wanted.split(",")
if unknown := set(wanted) - set(plane.LIVERIES):
    sys.exit(f"{name} has no livery {', '.join(sorted(unknown))}: there are {', '.join(it or '(plain)' for it in plane.LIVERIES)}")
for livery, (coats, own) in plane.LIVERIES.items():
    # (The plain one is in the original in any case.)
    if livery and livery not in wanted:
        continue
    palette = {**STUFFS, **own}
    flat = picture(sheets, [rgb(palette[stuff]) for stuff in stuffs], painter(coats))
    image = bpy.data.images.new(livery or "plain", SIDE, SIDE)
    image.pixels.foreach_set(np.concatenate([flat[::-1], np.ones((SIDE, SIDE, 1), np.float32)], 2).astype(np.float32).ravel())
    if livery in wanted:
        image.filepath_raw = os.path.join(work, f"{name}{'-' + livery if livery else ''}.png")
        image.file_format = "PNG"
        image.save()
    if livery:
        bpy.data.images.remove(image)
    else:
        image.pack()
        shown.image = image
bpy.ops.export_scene.gltf(filepath=os.path.join(work, f"{name}.glb"), export_format="GLB", export_yup=True, export_animations=False, export_normals=True)
homeless()
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(work, f"{name}.blend"), compress=True)
print(f"[{name}] {count} triangles, {fine:.0f} px to a metre, {len(stuffs)} stuffs")
