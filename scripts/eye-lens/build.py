"""Tabletop museum-diorama models for the intraocular lens episode (eye-lens).
Z up, viewer at -Y. Run through scripts/eye-lens/make.ts."""
import os
import sys
from math import cos, pi, sin

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../stage-props"))
import kit
from kit import Part, block, lathe, tube
from mathutils import Matrix
from measuring import move

# Muted museum-diorama palette (~40% grey mixed in, no pure primaries).
colors = {
    "abyss": "233138",
    "slate": "425259",
    "iron": "4f5559",
    "steel": "828d93",
    "mist": "9ab0b3",
    "glass": "a6c1c4",
    "acrylic": "b7cfd0",
    "cloudy": "cacbc5",
    "gleam": "d8e1df",
    "cream": "d7cfc0",
    "paper": "cfc4ac",
    "sclera": "cec7ba",
    "retina": "a87166",
    "retina-deep": "7e534c",
    "iris": "566f76",
    "pupil": "2c353a",
    "choroid": "5f4844",
    "brass": "9e8558",
    "brass-deep": "736143",
    "coin": "a89878",
    "wood": "6d5444",
    "walnut": "4d3c33",
    "umber": "3b302b",
    "velvet": "3d4952",
    "velvet-warm": "5f4343",
    "olive": "5b624f",
    "earth": "6d5b49",
    "camo-dark": "495046",
    "roundel-blue": "4d5e72",
    "roundel-red": "8d5650",
    "haptic": "5d7d8e",
    "natural": "c6bda6",
    "natural-edge": "9e947f",
    "cover": "4d635d",
    "cover-red": "774f4c",
    "brass-glow": "b89f6d",
}
kit.STUFFS.update(
    {k: (tuple(c / 255 for c in bytes.fromhex(v)), 0) for k, v in colors.items()}
)


def box(p, at, size, paint, bevel=0.0):
    p.add(*block(size, at, bevel), paint)


def round_at(p, at, profile, paint, sides=12, rot=None):
    m = move(*at)
    if rot is not None:
        m = m @ rot
    p.add(*lathe(profile, sides), paint, m)


def rot_x(deg):
    return Matrix.Rotation(deg * pi / 180.0, 4, "X")


def rot_y(deg):
    return Matrix.Rotation(deg * pi / 180.0, 4, "Y")


def rot_z(deg):
    return Matrix.Rotation(deg * pi / 180.0, 4, "Z")


def biconvex_x(p, cx, cz, radius, half_thick, paint, n_seg=14, n_ring=4, y_shift=0.0):
    """Biconvex lens with optical axis along X, centered at (cx, y_shift, cz)."""
    # Build lathe around local Z then rotate +90 deg around Y so local Z -> +X.
    # For smooth low-poly lens: equator at z=0, front pole at z=-half_thick, back pole at z=+half_thick.
    profile = [(0.002, -half_thick)]
    for k in range(1, n_ring):
        t = k / n_ring
        r = radius * sin(t * pi * 0.5)
        z = -half_thick * cos(t * pi * 0.5)
        profile.append((r, z))
    profile.append((radius, 0.0))
    for k in range(n_ring - 1, 0, -1):
        t = k / n_ring
        r = radius * sin(t * pi * 0.5)
        z = half_thick * cos(t * pi * 0.5)
        profile.append((r, z))
    profile.append((0.002, half_thick))
    round_at(p, (cx, y_shift, cz), profile, paint, n_seg, rot_y(90))


def half_sphere_shell(p, center, r_in, r_out, paint_out, paint_in, paint_rim, n_u=16, n_v=8, y_cut=0.0):
    """Rear half (+Y side) hollow hemisphere cut open toward -Y (viewer)."""
    cx, cy, cz = center
    # Use polar angle alpha from +Y axis (0 at back wall, pi/2 at cut rim y=0)
    # and azimuth beta around Y axis (0 at +X retina, pi at -X cornea).
    alphas = [0.003 + (pi * 0.5 - 0.003) * k / (n_v - 1) for k in range(n_v)]
    betas = [-pi + 2 * pi * i / n_u for i in range(n_u)]

    def pt(r, alpha, beta):
        # y = cy + y_cut + r * cos(alpha)
        # x = cx + r * sin(alpha) * cos(beta)
        # z = cz + r * sin(alpha) * sin(beta)
        return (
            cx + r * sin(alpha) * cos(beta),
            cy + y_cut + r * cos(alpha),
            cz + r * sin(alpha) * sin(beta),
        )

    def keep(beta):
        return cos(beta) > -0.91

    for k in range(n_v - 1):
        a0, a1 = alphas[k], alphas[k + 1]
        for i in range(n_u):
            j = (i + 1) % n_u
            b0, b1 = betas[i], betas[j]
            bm = -pi + 2 * pi * (i + 0.5) / n_u
            if k == n_v - 2 and not keep(bm):
                continue
            p.add(
                [pt(r_out, a0, b0), pt(r_out, a0, b1), pt(r_out, a1, b1), pt(r_out, a1, b0)],
                [(0, 1, 2, 3)],
                paint_out,
            )
            p.add(
                [pt(r_in, a0, b0), pt(r_in, a1, b0), pt(r_in, a1, b1), pt(r_in, a0, b1)],
                [(0, 1, 2, 3)],
                paint_in,
            )
    # Cut edge rim at alpha = pi/2
    a_rim = alphas[-1]
    for i in range(n_u):
        j = (i + 1) % n_u
        bm = -pi + 2 * pi * (i + 0.5) / n_u
        if not keep(bm):
            continue
        b0, b1 = betas[i], betas[j]
        p.add(
            [pt(r_out, a_rim, b0), pt(r_out, a_rim, b1), pt(r_in, a_rim, b1), pt(r_in, a_rim, b0)],
            [(0, 1, 2, 3)],
            paint_rim,
        )


def finish(name, *parts):
    objects = [p.built(42) for p in parts]
    kit.opened(objects, far=0.08, least=0.68, steps=3)
    kit.mixed(objects)
    kit.told(name, objects, name)


def eye():
    """Cutaway museum eye model: cornea left (-X), lens at x=-0.26, retina right (+X), opened toward -Y."""
    stand = Part("stand")
    round_at(stand, (0, 0.08, 0), [(0.56, 0), (0.56, 0.05), (0.48, 0.08), (0.20, 0.11)], "walnut", 16)
    round_at(stand, (0, 0.08, 0.08), [(0.11, 0), (0.09, 0.18), (0.14, 0.21)], "brass", 10)
    # Cradle collar under the eyeball
    box(stand, (0, 0.08, 0.29), (0.52, 0.18, 0.05), "brass-deep", 0.01)

    cz = 0.86
    r_out = 0.58
    r_in = 0.50

    shell = Part("shell")
    # Cutaway sclera/choroid hemisphere facing -Y
    half_sphere_shell(shell, (0, 0, cz), r_in, r_out, "sclera", "choroid", "cream", n_u=16, n_v=5)
    # Small optic nerve stub on the right-back (+X)
    round_at(shell, (0.57, 0.10, cz - 0.08), [(0.085, 0), (0.075, 0.18)], "natural", 8, rot_y(90))
    for side in (-1, 1):
        box(shell, (-0.548, 0.02, cz + side * 0.217), (0.15, 0.078, 0.059), "sclera")

    cornea = Part("cornea")
    # Curved cornea arc cap protruding toward -X (viewer sees clean curved refractive front)
    pts_arc = []
    segs = 10
    for i in range(segs + 1):
        a = -0.78 + 1.56 * i / segs
        x_in = -0.44 - 0.22 * cos(a)
        z_in = cz + 0.35 * sin(a)
        x_out = x_in - 0.045 * cos(a)
        z_out = z_in + 0.03 * sin(a)
        pts_arc.append((x_in, z_in, x_out, z_out))
    for i in range(segs):
        xi0, zi0, xo0, zo0 = pts_arc[i]
        xi1, zi1, xo1, zo1 = pts_arc[i + 1]
        # Front face (y=-0.02) and recessed inner band (y=0.18)
        cornea.add([(xo0, -0.02, zo0), (xo1, -0.02, zo1), (xi1, -0.02, zi1), (xi0, -0.02, zi0)], [(0, 1, 2, 3)], "glass")
        cornea.add([(xo0, 0.18, zo0), (xo1, 0.18, zo1), (xo1, -0.02, zo1), (xo0, -0.02, zo0)], [(0, 1, 2, 3)], "acrylic")
        cornea.add([(xi0, -0.02, zi0), (xi1, -0.02, zi1), (xi1, 0.18, zi1), (xi0, 0.18, zi0)], [(0, 1, 2, 3)], "mist")

    iris = Part("iris")
    # Upper and lower iris diaphragm bars framing the pupil opening at x = -0.37
    box(iris, (-0.37, 0.04, cz + 0.265), (0.045, 0.16, 0.25), "iris", 0.008)
    box(iris, (-0.37, 0.04, cz - 0.265), (0.045, 0.16, 0.25), "iris", 0.008)
    # Thin brass-dark rim ring strips indicating pupil aperture edge
    box(iris, (-0.37, -0.02, cz + 0.145), (0.052, 0.05, 0.022), "pupil")
    box(iris, (-0.37, -0.02, cz - 0.145), (0.052, 0.05, 0.022), "pupil")

    retina = Part("retina")
    # Warm muted terracotta curved strip lining the back interior (+X wall)
    segs = 10
    for i in range(segs):
        a0 = -0.95 + 1.90 * i / segs
        a1 = -0.95 + 1.90 * (i + 1) / segs
        x0, z0 = 0.48 * cos(a0), cz + 0.48 * sin(a0)
        x1, z1 = 0.48 * cos(a1), cz + 0.48 * sin(a1)
        xb0, zb0 = 0.44 * cos(a0), cz + 0.44 * sin(a0)
        xb1, zb1 = 0.44 * cos(a1), cz + 0.44 * sin(a1)
        retina.add([(x0, -0.01, z0), (x1, -0.01, z1), (xb1, -0.01, zb1), (xb0, -0.01, zb0)], [(0, 1, 2, 3)], "retina")
        retina.add([(xb0, -0.01, zb0), (xb1, -0.01, zb1), (xb1, 0.22, zb1), (xb0, 0.22, zb0)], [(0, 1, 2, 3)], "retina-deep")

    # Five swappable lens states centered at x = -0.24, z = cz
    lx = -0.24
    natural = Part("natural")
    biconvex_x(natural, lx, cz, 0.175, 0.072, "natural", n_seg=12, n_ring=3, y_shift=0.02)

    cloudy = Part("cloudy")
    biconvex_x(cloudy, lx, cz, 0.175, 0.076, "cloudy", n_seg=12, n_ring=3, y_shift=0.02)

    thick_iol = Part("thick_iol")
    biconvex_x(thick_iol, lx, cz, 0.168, 0.078, "acrylic", n_seg=12, n_ring=3, y_shift=0.02)

    flat_iol = Part("flat_iol")
    biconvex_x(flat_iol, lx, cz, 0.168, 0.042, "glass", n_seg=12, n_ring=3, y_shift=0.02)

    modern_iol = Part("modern_iol")
    biconvex_x(modern_iol, lx, cz, 0.145, 0.026, "gleam", n_seg=12, n_ring=3, y_shift=0.02)
    # Subtle C-loop haptic struts top & bottom
    for s in (-1, 1):
        arc = [(lx + 0.02 * cos(t), 0.02, cz + s * (0.14 + 0.07 * sin(t))) for t in (0.0, 0.7, 1.4)]
        modern_iol.add(*tube(arc, 0.011, 5), "haptic")

    finish("eye", stand, shell, cornea, iris, retina, natural, cloudy, thick_iol, flat_iol, modern_iol)


def chart():
    """Reading / eye chart wooden easel board (text painted dynamically in 2D canvas)."""
    stand = Part("stand")
    box(stand, (0, 0.08, 0.03), (0.86, 0.34, 0.06), "walnut", 0.01)
    box(stand, (-0.30, 0.08, 0.24), (0.055, 0.06, 0.42), "wood")
    box(stand, (0.30, 0.08, 0.24), (0.055, 0.06, 0.42), "wood")
    box(stand, (0, 0.08, 0.16), (0.64, 0.045, 0.045), "brass-deep")

    frame = Part("frame")
    box(frame, (0, 0.02, 0.80), (1.06, 0.07, 0.82), "walnut", 0.012)
    # Inner brass corner trim pegs
    for sx in (-0.48, 0.48):
        for sz in (0.44, 1.16):
            box(frame, (sx, -0.02, sz), (0.05, 0.02, 0.05), "brass")

    board = Part("board")
    box(board, (0, -0.018, 0.80), (0.94, 0.018, 0.70), "cream")

    finish("chart", stand, frame, board)


def glasses():
    """Thick aphakic post-cataract spectacles resting on a museum display block."""
    blk = Part("block")
    box(blk, (0, 0, 0.05), (1.28, 0.56, 0.10), "walnut", 0.015)
    box(blk, (0, 0, 0.11), (1.16, 0.46, 0.03), "velvet", 0.006)
    # Two brass resting cradles
    for sx in (-0.28, 0.28):
        box(blk, (sx, -0.04, 0.18), (0.07, 0.12, 0.14), "brass-deep")

    frame = Part("frame")
    zc = 0.42
    # Left & right round rims (rings of boxes/tubes)
    for sx in (-0.29, 0.29):
        ring_pts = [(sx + 0.205 * cos(2 * pi * i / 14), -0.08, zc + 0.205 * sin(2 * pi * i / 14)) for i in range(14)]
        frame.add(*tube(ring_pts, 0.024, 6, closed=True), "umber")
        # Temple arm extending back (+Y)
        arm = [(sx + (0.205 if sx > 0 else -0.205), -0.08, zc + 0.03), (sx + (0.225 if sx > 0 else -0.225), 0.34, zc - 0.02), (sx + (0.225 if sx > 0 else -0.225), 0.40, zc - 0.10)]
        frame.add(*tube(arm, 0.014, 5), "umber")
    # Nose bridge
    bridge = [(-0.09, -0.08, zc + 0.03), (0.0, -0.095, zc + 0.08), (0.09, -0.08, zc + 0.03)]
    frame.add(*tube(bridge, 0.019, 5), "brass")

    thick_lenses = Part("thick_lenses")
    for sx in (-0.29, 0.29):
        # Thick bowed convex magnifying lenses (deep thickness along Y)
        profile = [(0.003, -0.072), (0.10, -0.062), (0.17, -0.034), (0.195, 0.0), (0.17, 0.034), (0.10, 0.062), (0.003, 0.072)]
        round_at(thick_lenses, (sx, -0.08, zc), profile, "glass", 14, rot_x(90))

    finish("glasses", blk, frame, thick_lenses)


def plane():
    """1940 RAF fighter model (Hurricane-inspired silhouette) with separate clear acrylic canopy."""
    fuselage = Part("fuselage")
    # Fuselage profile along X (nose at -X, tail at +X), oriented for clean side/3-4 diorama view
    profile = [
        (0.03, -0.82),
        (0.11, -0.74),
        (0.16, -0.45),
        (0.165, -0.05),
        (0.135, 0.35),
        (0.09, 0.72),
        (0.035, 0.90),
    ]
    round_at(fuselage, (0, 0, 0.42), profile, "olive", 10, rot_y(90))
    # Under-belly radiator scoop
    box(fuselage, (0.06, 0, 0.26), (0.28, 0.14, 0.09), "earth", 0.01)
    # Side roundel discs (muted RAF colors)
    for sy in (-0.155, 0.155):
        round_at(fuselage, (0.34, sy, 0.42), [(0.002, 0), (0.082, 0.008)], "roundel-blue", 10, rot_x(90 if sy < 0 else -90))
        round_at(fuselage, (0.34, sy + (0.009 if sy > 0 else -0.009), 0.42), [(0.002, 0), (0.045, 0.006)], "roundel-red", 8, rot_x(90 if sy < 0 else -90))
    for side in (-1, 1):
        for i in range(6):
            box(fuselage, (-0.66 + i * 0.05, side * (0.123 + i * 0.009), 0.46),
                (0.038, 0.034, 0.022), "iron")
        for i in range(3):
            box(fuselage, (0.71 + 0.043 * i, side * 0.02, 0.62),
                (0.043, 0.008, 0.142), ("roundel-red", "cream", "roundel-blue")[i])

    wings = Part("wings")
    for s in (-1, 1):
        # Swept low wing slab
        pts = [
            (-0.26, s * 0.12, 0.35),
            (0.16, s * 0.12, 0.35),
            (0.08, s * 0.96, 0.40),
            (-0.18, s * 0.96, 0.40),
            (-0.26, s * 0.12, 0.31),
            (0.16, s * 0.12, 0.31),
            (0.08, s * 0.96, 0.375),
            (-0.18, s * 0.96, 0.375),
        ]
        faces = [
            (0, 1, 2, 3), (7, 6, 5, 4),
            (0, 4, 5, 1), (2, 6, 7, 3),
            (1, 5, 6, 2), (3, 7, 4, 0),
        ]
        wings.add(pts, faces, "camo-dark" if s > 0 else "olive")
        # Muted wing roundel
        round_at(wings, (-0.04, s * 0.62, 0.396), [(0.002, 0), (0.11, 0.008)], "roundel-blue", 10)
        round_at(wings, (-0.04, s * 0.62, 0.408), [(0.002, 0), (0.052, 0.006)], "roundel-red", 8)

    tail = Part("tail")
    # Vertical fin
    fin = [(0.62, -0.018, 0.46), (0.86, -0.014, 0.46), (0.90, -0.012, 0.72), (0.72, -0.014, 0.76)]
    fin_b = [(x, -y, z) for x, y, z in fin]
    tail.add(fin + fin_b, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], "earth")
    # Horizontal tailplane
    for s in (-1, 1):
        box(tail, (0.76, s * 0.22, 0.46), (0.20, 0.36, 0.025), "olive")

    prop = Part("prop")
    round_at(prop, (-0.84, 0, 0.42), [(0.01, -0.10), (0.075, -0.02), (0.095, 0.04)], "umber", 8, rot_y(90))
    for k in range(3):
        a = k * 2 * pi / 3 + 0.3
        blade = [
            (-0.85, 0.02 * cos(a) - 0.025 * sin(a), 0.42 + 0.02 * sin(a) + 0.025 * cos(a)),
            (-0.85, 0.02 * cos(a) + 0.025 * sin(a), 0.42 + 0.02 * sin(a) - 0.025 * cos(a)),
            (-0.85, 0.34 * cos(a) + 0.016 * sin(a), 0.42 + 0.34 * sin(a) - 0.016 * cos(a)),
            (-0.85, 0.34 * cos(a) - 0.016 * sin(a), 0.42 + 0.34 * sin(a) + 0.016 * cos(a)),
        ]
        prop.add(blade, [(0, 1, 2, 3)], "pupil")

    # Separate prominent transparent acrylic cockpit canopy dome
    canopy = Part("canopy")
    round_at(canopy, (0.06, 0, 0.56), [(0.095, -0.22), (0.129, -0.08), (0.122, 0.14), (0.065, 0.26), (0.01, 0.30)], "acrylic", 10, rot_y(90))
    trim = Part("trim")
    # Subtle metallic canopy frame ribs
    for rx in (-0.06, 0.08, 0.22):
        r = 0.133 if rx < 0.2 else 0.118
        arc = [(rx, r * cos(a * pi / 10), 0.56 + r * sin(a * pi / 10)) for a in range(11)]
        trim.add(*tube(arc, 0.009, 5), "iron")
    box(trim, (0.01, 0, 0.687), (0.23, 0.016, 0.016), "iron")

    finish("plane", fuselage, wings, tail, prop, canopy, trim)


def tray():
    """Clean museum material comparison tray: acrylic, glass, metal disks in recessed velvet slots."""
    tr = Part("tray")
    box(tr, (0, 0, 0.045), (1.42, 0.62, 0.09), "walnut", 0.015)
    box(tr, (0, 0, 0.095), (1.30, 0.50, 0.02), "velvet")
    # Dividers & outer rim
    for sx in (-0.68, 0.68):
        box(tr, (sx, 0, 0.115), (0.06, 0.62, 0.06), "walnut", 0.006)
    for sy in (-0.28, 0.28):
        box(tr, (0, sy, 0.115), (1.36, 0.06, 0.06), "walnut", 0.006)
    for sx in (-0.22, 0.22):
        box(tr, (sx, 0, 0.115), (0.025, 0.48, 0.04), "brass-deep")

    acrylic = Part("acrylic")
    round_at(acrylic, (-0.44, 0, 0.105), [(0.15, 0), (0.15, 0.055), (0.135, 0.07)], "acrylic", 16)
    # Slight domed top sheen
    round_at(acrylic, (-0.44, 0, 0.175), [(0.13, 0), (0.01, 0.022)], "gleam", 12)

    glass = Part("glass")
    round_at(glass, (0.0, 0, 0.105), [(0.15, 0), (0.15, 0.055), (0.135, 0.07)], "glass", 16)
    round_at(glass, (0.0, 0, 0.175), [(0.13, 0), (0.01, 0.018)], "mist", 12)

    metal = Part("metal")
    round_at(metal, (0.44, 0, 0.105), [(0.15, 0), (0.15, 0.055), (0.135, 0.07)], "steel", 16)
    round_at(metal, (0.44, 0, 0.175), [(0.13, 0), (0.01, 0.014)], "iron", 12)

    finish("tray", tr, acrylic, glass, metal)


def lathe_prop():
    """Optical workshop precision lathe machining pure medical-grade acrylic + velvet lens case."""
    base = Part("base")
    box(base, (0, 0, 0.06), (1.36, 0.56, 0.12), "walnut", 0.015)
    # Cast-iron lathe bed & headstock pillar
    box(base, (-0.12, 0.04, 0.21), (0.96, 0.26, 0.18), "slate", 0.012)
    box(base, (-0.46, 0.04, 0.42), (0.26, 0.28, 0.30), "iron", 0.014)
    # Tailstock support
    box(base, (0.26, 0.04, 0.35), (0.16, 0.22, 0.18), "iron", 0.01)

    chuck = Part("chuck")
    round_at(chuck, (-0.28, 0.04, 0.44), [(0.13, -0.05), (0.13, 0.05), (0.08, 0.08)], "brass", 12, rot_y(90))
    for k in range(3):
        a = k * 2 * pi / 3
        box(chuck, (-0.23, 0.04 + 0.09 * cos(a), 0.44 + 0.09 * sin(a)), (0.08, 0.032, 0.032), "steel")

    blank = Part("blank")
    # Pure transparent acrylic cylinder rod being precision-turned
    round_at(blank, (-0.12, 0.04, 0.44), [(0.002, -0.105), (0.076, -0.105), (0.076, 0.09), (0.002, 0.09)], "acrylic", 14, rot_y(90))

    tool = Part("tool")
    box(tool, (0.06, -0.14, 0.34), (0.24, 0.20, 0.10), "brass-deep", 0.008)
    box(tool, (-0.059, -0.103, 0.43), (0.045, 0.135, 0.035), "steel")
    # Tiny handwheel crank
    round_at(tool, (0.06, -0.26, 0.34), [(0.065, -0.015), (0.065, 0.015)], "brass", 10, rot_x(90))

    case = Part("case")
    # Open velvet-lined jewel case holding a finished smooth acrylic lens
    box(case, (0.50, -0.12, 0.155), (0.28, 0.24, 0.07), "umber", 0.01)
    box(case, (0.50, -0.12, 0.195), (0.23, 0.19, 0.016), "velvet-warm")
    # Open lid tilted slightly back
    box(case, (0.50, 0.01, 0.29), (0.28, 0.03, 0.22), "umber", 0.01)
    # Finished polished disc lens inside case
    polished = Part("polished")
    biconvex_x(polished, 0.50, 0.27, 0.068, 0.024, "gleam", n_seg=12, n_ring=3, y_shift=-0.12)

    finish("lathe", base, chuck, tool, blank, case, polished)


def lenses():
    """Three-lens cutaway comparison rack & two material refraction blocks."""
    rack = Part("rack")
    box(rack, (0, 0, 0.05), (1.50, 0.52, 0.10), "walnut", 0.015)
    for sx in (-0.48, 0.0, 0.48):
        box(rack, (sx, 0, 0.17), (0.07, 0.14, 0.16), "brass-deep")

    natural_profile = Part("natural_profile")
    biconvex_x(natural_profile, -0.48, 0.50, 0.24, 0.095, "natural", n_seg=14, n_ring=4)

    early_acrylic = Part("early_acrylic")
    biconvex_x(early_acrylic, 0.0, 0.50, 0.24, 0.098, "acrylic", n_seg=14, n_ring=4)

    flat_acrylic = Part("flat_acrylic")
    biconvex_x(flat_acrylic, 0.48, 0.50, 0.24, 0.050, "glass", n_seg=14, n_ring=4)

    block_natural = Part("block_natural")
    box(block_natural, (-0.28, 0.14, 0.16), (0.36, 0.14, 0.12), "natural", 0.01)

    block_acrylic = Part("block_acrylic")
    box(block_acrylic, (0.28, 0.14, 0.16), (0.36, 0.14, 0.12), "acrylic", 0.01)

    finish("lenses", rack, natural_profile, early_acrylic, flat_acrylic, block_natural, block_acrylic)


def clinic():
    """St Thomas' Hospital consultation desk with brass lamp, ophthalmoscope, ledger, and calendar."""
    desk = Part("desk")
    box(desk, (0, 0, 0.54), (1.42, 0.72, 0.07), "walnut", 0.012)
    box(desk, (0, 0, 0.58), (1.28, 0.58, 0.016), "cover")
    for sx in (-0.60, 0.60):
        for sy in (-0.26, 0.26):
            box(desk, (sx, sy, 0.26), (0.09, 0.09, 0.52), "umber")

    lamp = Part("lamp")
    round_at(lamp, (-0.46, 0.14, 0.59), [(0.11, 0), (0.09, 0.03), (0.024, 0.06)], "brass", 10)
    arm = [(-0.46, 0.14, 0.65), (-0.44, 0.14, 0.94), (-0.30, 0.06, 0.98)]
    lamp.add(*tube(arm, 0.018, 6), "brass")
    round_at(lamp, (-0.28, 0.05, 0.92), [(0.11, 0), (0.06, 0.08), (0.03, 0.10)], "cover", 10)

    ophthalmoscope = Part("ophthalmoscope")
    round_at(ophthalmoscope, (-0.06, -0.14, 0.61), [(0.026, -0.16), (0.028, 0.06)], "iron", 8, rot_x(90))
    box(ophthalmoscope, (-0.06, -0.24, 0.625), (0.07, 0.08, 0.04), "brass", 0.008)

    ledger = Part("ledger")
    box(ledger, (0.28, 0.06, 0.61), (0.48, 0.34, 0.05), "cover-red", 0.008)
    box(ledger, (0.16, 0.06, 0.64), (0.21, 0.30, 0.016), "paper")
    box(ledger, (0.40, 0.06, 0.64), (0.21, 0.30, 0.016), "cream")

    calendar = Part("calendar")
    box(calendar, (-0.44, -0.14, 0.66), (0.26, 0.12, 0.15), "umber", 0.008)
    box(calendar, (-0.44, -0.195, 0.665), (0.22, 0.018, 0.12), "cream")
    box(calendar, (-0.44, -0.20, 0.715), (0.22, 0.02, 0.03), "roundel-red")

    finish("clinic", desk, lamp, ophthalmoscope, ledger, calendar)


def journal():
    """Academic lectern with open medical journal, stacked papers, and brass magnifier."""
    lectern = Part("lectern")
    box(lectern, (0, 0, 0.05), (0.86, 0.56, 0.10), "walnut", 0.015)
    box(lectern, (0, 0.04, 0.42), (0.24, 0.22, 0.68), "walnut", 0.01)
    # Tilted top reading slope
    m = move(0, 0.0, 0.79) @ rot_x(20)
    lectern.add(*block((1.06, 0.66, 0.05), (0, 0, 0), 0.01), "wood", m)
    lectern.add(*block((1.06, 0.04, 0.055), (0, -0.31, 0.035), 0.006), "brass-deep", m)

    book_open = Part("book_open")
    bm = move(0, -0.02, 0.84) @ rot_x(20)
    book_open.add(*block((0.76, 0.46, 0.04), (0, 0, 0), 0.008), "cover-red", bm)
    book_open.add(*block((0.35, 0.41, 0.025), (-0.185, 0, 0.024), 0.004), "cream", bm)
    book_open.add(*block((0.35, 0.41, 0.025), (0.185, 0, 0.024), 0.004), "paper", bm)

    papers = Part("papers")
    for k, ang in enumerate((-0.08, 0.05, -0.02)):
        pm = move(0.32, 0.10, 0.12 + k * 0.02) @ rot_z(ang * 180 / pi)
        papers.add(*block((0.28, 0.36, 0.016), (0, 0, 0)), "paper" if k % 2 else "cream", pm)

    magnifier = Part("magnifier")
    ring_pts = [(0.24 + 0.095 * cos(2 * pi * i / 12), -0.22 + 0.095 * sin(2 * pi * i / 12), 0.78) for i in range(12)]
    magnifier.add(*tube(ring_pts, 0.013, 5, closed=True), "brass")
    round_at(magnifier, (0.24, -0.22, 0.78), [(0.002, -0.015), (0.09, 0), (0.002, 0.015)], "glass", 10)
    magnifier.add(*tube([(0.32, -0.27, 0.78), (0.46, -0.36, 0.75)], 0.016, 5), "umber")

    finish("journal", lectern, book_open, papers, magnifier)


def modern():
    """Modern thin foldable intraocular lens with swept C-loop haptics next to a coin-sized scale disc."""
    stand = Part("stand")
    box(stand, (0, 0, 0.05), (1.94, 0.58, 0.10), "walnut", 0.015)
    box(stand, (0, 0, 0.11), (1.82, 0.46, 0.025), "velvet")
    # Small slanted support cradle behind optic
    box(stand, (-0.51, 0.06, 0.29), (0.048, 0.08, 0.36), "slate")

    optic = Part("optic")
    # Very thin, clean biconvex optic disk standing upright for silhouette clarity
    profile = [(0.002, -0.030), (0.14, -0.024), (0.22, -0.012), (0.24, 0.0), (0.22, 0.012), (0.14, 0.024), (0.002, 0.030)]
    round_at(optic, (-0.51, -0.02, 0.48), [(r * 0.575, z * 0.575) for r, z in profile], "gleam", 32, rot_x(90))

    haptics = Part("haptics")
    # Twin graceful C-loop supporting arms sweeping out from opposite edges
    for s in (-1, 1):
        pts = []
        for i in range(9):
            t = i / 8
            ang = t * 1.95
            r = 0.133 + 0.184 * t
            pts.append((
                -0.51 + s * r * cos(ang),
                -0.02,
                0.48 + s * r * sin(ang) * 0.85,
            ))
        haptics.add(*tube(pts, 0.009, 6), "haptic")

    coin = Part("coin")
    # 6 mm optic and a 20 mm scale disc. The individual holders stay on the same baseline.
    box(stand, (0.41, 0.06, 0.38), (0.06, 0.08, 0.53), "slate")
    for r, depth, paint in [(0.46, -0.02, "coin"), (0.414, -0.045, "brass"), (0.388, -0.052, "coin")]:
        round_at(coin, (0.41, depth, 0.59), [(0.001, -0.02), (r, -0.02), (r, 0), (0.001, 0)], paint, 36, rot_x(90))
    for i in range(28):
        a = 2 * pi * i / 28
        round_at(coin, (0.41 + 0.354 * cos(a), -0.054, 0.59 + 0.354 * sin(a)),
                 [(0.013, 0), (0.001, 0.009)], "brass", 6, rot_x(90))

    finish("modern", stand, optic, haptics, coin)


models = {
    "eye": eye,
    "chart": chart,
    "glasses": glasses,
    "plane": plane,
    "tray": tray,
    "lathe": lathe_prop,
    "lenses": lenses,
    "clinic": clinic,
    "journal": journal,
    "modern": modern,
}
for name in sys.argv[sys.argv.index("--") + 2 :]:
    kit.fresh()
    models[name]()
