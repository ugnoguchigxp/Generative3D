"""Tabletop models of the discovery of anesthesia. Z up, viewer at -Y. Run through make.ts."""
import os
import sys
from math import cos, pi, sin
from random import Random

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../stage-props"))
import kit
from kit import Part, ball, block, lathe, rings, tube
from measuring import move, turned

# Muted museum-diorama palette (greyed down, no pure primaries).
colors = {
    "abyss": "24353d",
    "slate": "3f5158",
    "teal": "4a6b71",
    "mist": "8da5a8",
    "glass": "99bcb9",
    "gleam": "d8e2dc",
    "ether": "b8c9c2",
    "sponge": "a58d68",
    "sponge-deep": "7f6b4e",
    "amber": "9b734c",
    "brass": "9e8355",
    "ochre": "a87c4b",
    "sand": "c4ad86",
    "paper": "cfc3aa",
    "cream": "d8cfbc",
    "grain": "a68e74",
    "wood": "695042",
    "walnut": "4d3c34",
    "umber": "3c312e",
    "lacquer": "5a3430",
    "lacquer-rim": "8a5e4c",
    "wax": "945047",
    "clay": "a16552",
    "seal": "7b443e",
    "linen": "b8b4aa",
    "sheet": "c8c2b4",
    "coat": "465159",
    "vest": "645d56",
    "hair": "7c7368",
    "skin": "b59781",
    "bag": "7d6b60",
    "sea": "496870",
    "wave": "739398",
    "sail": "cbc4b4",
    "petal": "c7c2b2",
    "leaf": "5a6d56",
}
kit.STUFFS.update(
    {k: (tuple(c / 255 for c in bytes.fromhex(v)), 0) for k, v in colors.items()}
)


def box(p, at, size, paint, bevel=0):
    p.add(*block(size, at, bevel), paint)


def round_at(p, at, profile, paint, sides=12):
    p.add(*lathe(profile, sides), paint, move(*at))


def finish(name, *parts):
    objects = [p.built(38) for p in parts]
    kit.opened(objects, far=0.07, least=0.69, steps=4)
    kit.mixed(objects)
    kit.told(name, objects, name)


def figure(p, x, y, z, coat, vest, hair, s=1.0, yaw=0.0):
    """Stylized faceless wooden figurine — no invented portrait."""
    first = len(p.places)
    round_at(p, (0, 0, 0), [(0.085 * s, 0), (0.07 * s, 0.24 * s), (0.095 * s, 0.37 * s), (0.055 * s, 0.42 * s)], coat, 8)
    round_at(p, (0, 0, 0.37 * s), [(0.09 * s, 0), (0.05 * s, 0.04 * s)], vest, 8)
    p.add(*ball(0.068 * s, (0, 0, 0.49 * s), (0.95, 0.95, 1.08), 7, 4), "skin")
    round_at(p, (0, 0, 0.505 * s), [(0.072 * s, 0), (0.064 * s, 0.048 * s), (0.03 * s, 0.068 * s)], hair, 7)
    orient = move(x, y, z) @ turned(yaw)
    for j in range(first, len(p.places)):
        p.places[j] = orient @ p.places[j]


def dome():
    """Ether Dome diorama: tiered amphitheater, skylight frame, table, faceless patient & surgeons."""
    theater = Part("theater")
    # Semi-circular floor plinth
    round_at(theater, (0, 0, 0), [(1.42, 0), (1.42, 0.06), (1.38, 0.08)], "walnut", 20)
    round_at(theater, (0, 0, 0), [(1.34, 0.08), (1.34, 0.10)], "sand", 20)
    # Three tiered amphitheater benches arching behind the operating floor (+Y side)
    for tier, (r_in, r_out, h_base) in enumerate([(0.66, 0.86, 0.10), (0.86, 1.08, 0.30), (1.08, 1.32, 0.50)]):
        segs = 12
        pts_step = []
        for i in range(segs + 1):
            a = 0.08 * pi + 0.84 * pi * i / segs
            pts_step.append((cos(a), sin(a)))
        top = [(x * r_out, y * r_out, h_base + 0.20) for x, y in pts_step]
        front = [(x * r_in, y * r_in, h_base + 0.20) for x, y in pts_step]
        bot_f = [(x * r_in, y * r_in, h_base) for x, y in pts_step]
        bot_b = [(x * r_out, y * r_out, h_base) for x, y in pts_step]
        for i in range(segs):
            # Step deck
            theater.add(
                [front[i], front[i + 1], top[i + 1], top[i]],
                [(0, 1, 2, 3)],
                "wood" if tier % 2 else "grain",
            )
            # Step riser
            theater.add(
                [bot_f[i], bot_f[i + 1], front[i + 1], front[i]],
                [(0, 1, 2, 3)],
                "walnut",
            )
            # Low curved railing / bench back along outer rim
            if i < segs:
                mx = 0.5 * (top[i][0] + top[i + 1][0])
                my = 0.5 * (top[i][1] + top[i + 1][1])
                ang = (0.08 + 0.84 * (i + 0.5) / segs) * pi
                theater.add(
                    *block((0.035, 0.20, 0.16)),
                    "slate" if tier == 2 else "wood",
                    move(mx * 0.985, my * 0.985, h_base + 0.28) @ turned(ang * 180 / pi),
                )
        # Back wall drop for top tier
        if tier == 2:
            for i in range(segs):
                theater.add(
                    [bot_b[i + 1], bot_b[i], top[i], top[i + 1]],
                    [(0, 1, 2, 3)],
                    "slate",
                )
    # Tiny seated audience tokens along the benches (symbolic silhouettes, no faces)
    rng = Random(1846)
    for tier, (r, h) in enumerate([(0.76, 0.30), (0.97, 0.50), (1.19, 0.70)]):
        count = 5 + tier
        for i in range(count):
            a = 0.18 * pi + 0.64 * pi * i / max(1, count - 1)
            px, py = r * cos(a), r * sin(a)
            coat = ["slate", "coat", "walnut", "vest"][(i + tier) % 4]
            round_at(theater, (px, py, h), [(0.052, 0), (0.048, 0.17), (0.03, 0.20)], coat, 6)
            p_head_z = h + 0.245 + rng.uniform(-0.01, 0.01)
            theater.add(*ball(0.038, (px, py, p_head_z), (0.95, 0.95, 1.05), 5, 3), "hair")

    # Overhead skylight arch framing the operating floor (reminiscent of Ether Dome cupola)
    for side in (-1, 1):
        box(theater, (side * 1.18, 0.20, 0.76), (0.06, 0.06, 1.32), "cream")
    arch = [
        (1.18 * cos(pi * i / 12), 0.20, 1.40 + 0.36 * sin(pi * i / 12))
        for i in range(13)
    ]
    theater.add(*tube(arch, 0.038, 6), "cream")
    # Inner skylight glow bar
    box(theater, (0, 0.20, 1.72), (0.92, 0.26, 0.03), "gleam")

    # Operating table/chair at center front
    table = Part("table")
    box(table, (0, -0.10, 0.12), (0.76, 0.34, 0.04), "walnut")
    for sx in (-0.30, 0.30):
        for sy in (-0.22, 0.02):
            box(table, (sx, sy, 0.24), (0.045, 0.045, 0.28), "wood")
    # Cushioned wooden bed with raised headrest
    box(table, (0, -0.10, 0.39), (0.86, 0.38, 0.06), "wood", 0.01)
    box(table, (0, -0.10, 0.435), (0.82, 0.34, 0.04), "linen")
    table.add(
        *block((0.26, 0.33, 0.05)),
        "linen",
        move(-0.42, -0.10, 0.50) @ turned(-28, "Y"),
    )

    # Patient (movable slightly on its own pivot to represent movement during surgery)
    patient = Part("patient")
    # Draped blanket over lower body — no anatomy, no incision, no blood
    box(patient, (0.14, -0.10, 0.51), (0.48, 0.28, 0.11), "sheet", 0.02)
    box(patient, (-0.12, -0.10, 0.505), (0.24, 0.26, 0.10), "linen", 0.02)
    # Head on inclined rest
    patient.add(*ball(0.088, (-0.35, -0.10, 0.59), (1.05, 0.92, 0.96), 8, 5), "skin")
    patient.add(*ball(0.084, (-0.37, -0.10, 0.61), (1.0, 0.95, 0.85), 7, 4), "hair")
    # Arm resting slightly bent on blanket
    patient.add(*tube([(-0.08, -0.22, 0.51), (0.06, -0.25, 0.53), (0.16, -0.20, 0.55)], [0.036, 0.032, 0.026], 6), "linen")

    # Two standing wooden figures (surgeon & demonstrator) — NO instruments touching patient
    surgeons = Part("surgeons")
    figure(surgeons, -0.56, -0.32, 0.10, "coat", "cream", "hair", s=1.02, yaw=-65)
    figure(surgeons, 0.42, 0.22, 0.10, "walnut", "vest", "umber", s=0.98, yaw=160)

    finish("dome", theater, table, patient, surgeons)


def globe():
    """Morton-style two-neck glass ether globe shown in cutaway: sponge inside, breathing tube, vapor."""
    stand = Part("stand")
    round_at(stand, (0, 0, 0), [(0.34, 0), (0.34, 0.045), (0.28, 0.07), (0.22, 0.085)], "walnut", 16)
    round_at(stand, (0, 0, 0.085), [(0.08, 0), (0.06, 0.08), (0.11, 0.14), (0.14, 0.18)], "brass", 14)
    round_at(stand, (0, 0, 0.04), [(0.31, 0), (0.32, 0.01), (0.31, 0.02)], "brass", 16)

    # Cutaway glass sphere: back hemisphere + front rim ring so the sponge inside stays clearly visible
    shell = Part("shell")
    cx, cy, cz = 0.0, 0.0, 0.44
    r_out = 0.24
    # Back half-shell (y >= 0)
    meridians = []
    for k in range(7):
        phi = -0.45 * pi + 0.90 * pi * k / 6
        rr = r_out * cos(phi)
        zz = cz + r_out * sin(phi)
        if rr < 0.03:
            rr = 0.03
        meridians.append([(cx + rr * cos(pi * i / 10), cy + rr * sin(pi * i / 10), zz) for i in range(11)])
    shell.add(*rings(meridians), "glass")
    # Rim ring marking the cutaway opening
    rim = [(cx + r_out * cos(2 * pi * i / 16), cy - 0.004, cz + r_out * sin(2 * pi * i / 16)) for i in range(17)]
    shell.add(*tube(rim, 0.011, 5), "gleam")
    # Top inlet neck (air enters here)
    round_at(shell, (cx, cy, cz + 0.22), [(0.062, 0), (0.056, 0.09), (0.072, 0.115), (0.068, 0.135)], "glass", 12)
    round_at(shell, (cx, cy, cz + 0.34), [(0.052, 0), (0.046, 0.045), (0.062, 0.06)], "brass", 10)
    # Side brass collar (right side, where tube attaches)
    shell.add(
        *lathe([(0.058, 0), (0.058, 0.08), (0.07, 0.10)], 10),
        "brass",
        move(cx + 0.21, cy, cz) @ turned(90, "Y"),
    )

    # Sponge inside globe soaked with ether (calm tan/amber tones)
    sponge = Part("sponge")
    rng = Random(1016)
    sponge.add(*ball(0.125, (0.0, 0.05, cz - 0.02), (1.15, 0.85, 0.92), 9, 6), "sponge")
    for _ in range(6):
        ang = rng.uniform(0, 2 * pi)
        rad = rng.uniform(0.05, 0.10)
        sx, sy, sz = rad * cos(ang), 0.04 + rng.uniform(-0.04, 0.02), cz - 0.02 + rng.uniform(-0.05, 0.06)
        sponge.add(*ball(rng.uniform(0.036, 0.055), (sx, sy, sz), (1.1, 0.9, 1.0), 6, 4), "sponge-deep" if rng.random() < 0.4 else "sponge")
    # Shallow liquid pool hint beneath sponge
    round_at(sponge, (0, 0.04, cz - 0.16), [(0.13, 0), (0.145, 0.03), (0.12, 0.045)], "ether", 12)

    # Breathing tube & mouthpiece
    mp = Part("tube")
    path = [
        (0.28, 0.0, cz),
        (0.42, -0.02, cz - 0.02),
        (0.55, -0.06, cz - 0.09),
        (0.67, -0.08, cz - 0.10),
    ]
    mp.add(*tube(path, [0.036, 0.032, 0.032, 0.04], 8), "glass")
    # Leather/brass mouthpiece collar
    mp.add(
        *lathe([(0.044, 0), (0.055, 0.05), (0.064, 0.08)], 10),
        "walnut",
        move(0.66, -0.08, cz - 0.10) @ turned(90, "Y"),
    )

    # Vapor droplets (separately animated in viewer)
    vapor = Part("vapor")
    for i, (vx, vy, vz, vr) in enumerate([
        (0.0, -0.06, cz + 0.14, 0.022),
        (-0.06, -0.08, cz + 0.05, 0.018),
        (0.08, -0.06, cz + 0.04, 0.021),
        (0.18, -0.05, cz + 0.01, 0.020),
        (0.36, -0.05, cz - 0.01, 0.019),
        (0.50, -0.08, cz - 0.06, 0.017),
        (0.60, -0.10, cz - 0.08, 0.015),
    ]):
        vapor.add(*ball(vr, (vx, vy, vz), (1, 1, 1), 6, 4), "gleam" if i % 2 else "ether")

    finish("globe", stand, shell, sponge, mp, vapor)


def gasbag():
    """1845 nitrous-oxide demonstration symbol: wooden chair, leather gas bag with clear mouthpiece, escaping puff."""
    chair = Part("chair")
    # Simple wooden chair base
    box(chair, (0, 0, 0.34), (0.48, 0.42, 0.045), "wood", 0.01)
    for sx in (-0.20, 0.20):
        for sy in (-0.17, 0.17):
            box(chair, (sx, sy, 0.17), (0.048, 0.048, 0.34), "walnut")
    for sx in (-0.20, 0.20):
        box(chair, (sx, 0.17, 0.62), (0.048, 0.048, 0.56), "walnut")
    for z in (0.56, 0.72, 0.86):
        box(chair, (0, 0.17, z), (0.40, 0.03, 0.05), "wood")

    bag = Part("bag")
    # Teardrop-shaped pale canvas gas bag angled clearly upward to the right
    round_at(
        bag,
        (-0.04, -0.02, 0.38),
        [
            (0.08, 0.0),
            (0.22, 0.10),
            (0.24, 0.24),
            (0.18, 0.36),
            (0.09, 0.44),
            (0.05, 0.48),
        ],
        "cream",
        14,
    )
    # Stitched leather strap band around belly
    seam = [(0.242 * cos(2 * pi * i / 14), -0.02 + 0.242 * sin(2 * pi * i / 14), 0.60) for i in range(15)]
    bag.add(*tube(seam, 0.012, 4), "bag")
    # Prominent brass stopcock valve & nozzle leading right
    bag.add(
        *lathe([(0.046, 0), (0.036, 0.14), (0.058, 0.18)], 12),
        "brass",
        move(0.0, -0.02, 0.85) @ turned(62, "Y"),
    )

    puff = Part("puff")
    for i, (px, py, pz, pr) in enumerate([
        (0.26, -0.04, 0.96, 0.048),
        (0.37, -0.06, 1.03, 0.062),
        (0.49, -0.05, 1.11, 0.052),
        (0.44, -0.08, 1.19, 0.040),
    ]):
        puff.add(*ball(pr, (px, py, pz), (1.15, 0.9, 0.85), 6, 4), "mist" if i % 2 else "gleam")

    finish("gasbag", chair, bag, puff)


def notebook():
    """Two records side by side: 1846 contemporaneous journal & 1896 semi-centennial recollection."""
    journal = Part("journal")
    # Left open ledger (1846 contemporaneous)
    box(journal, (-0.38, 0, 0.025), (0.60, 0.44, 0.05), "walnut", 0.008)
    box(journal, (-0.38, 0, 0.058), (0.56, 0.40, 0.022), "cream")
    box(journal, (-0.38, 0, 0.07), (0.022, 0.40, 0.008), "umber")
    for page_x in (-0.52, -0.24):
        for i in range(6):
            w = 0.18 - (i % 3) * 0.025
            box(journal, (page_x, 0.12 - i * 0.048, 0.072), (w, 0.012, 0.003), "slate")

    anniversary = Part("anniversary")
    # Right closed/slightly taller commemorative volume (1896 recollection)
    box(anniversary, (0.38, 0, 0.035), (0.56, 0.44, 0.07), "coat", 0.008)
    box(anniversary, (0.38, 0, 0.073), (0.52, 0.40, 0.016), "paper")
    # Brass clasp band and title plate
    box(anniversary, (0.38, 0.05, 0.083), (0.28, 0.09, 0.005), "brass")
    box(anniversary, (0.38, -0.10, 0.083), (0.36, 0.014, 0.004), "sand")
    # Thin spine strip
    box(anniversary, (0.10, 0, 0.036), (0.04, 0.44, 0.072), "seal")

    marker = Part("marker")
    # Vermilion-muted ribbon bookmark on the 1846 journal
    box(marker, (-0.38, -0.24, 0.068), (0.045, 0.18, 0.008), "wax")
    box(marker, (-0.38, -0.32, 0.048), (0.045, 0.012, 0.048), "wax")

    finish("notebook", journal, anniversary, marker)


def bottle():
    """Patent bottle with removable mystery seal ('Letheon') vs clear 'ether' label beneath."""
    flask = Part("flask")
    # Wood plinth
    round_at(flask, (0, 0, 0), [(0.30, 0), (0.30, 0.04), (0.27, 0.055)], "walnut", 16)
    # Amber-tinted glass apothecary bottle
    round_at(
        flask,
        (0, 0, 0.055),
        [
            (0.18, 0),
            (0.19, 0.08),
            (0.19, 0.34),
            (0.14, 0.43),
            (0.065, 0.48),
            (0.065, 0.58),
            (0.082, 0.60),
            (0.075, 0.62),
        ],
        "amber",
        14,
    )
    # Glass stopper
    round_at(flask, (0, 0, 0.675), [(0.048, 0), (0.055, 0.06), (0.085, 0.095), (0.07, 0.125), (0.02, 0.135)], "glass", 12)
    # Inner liquid hint band
    round_at(flask, (0, 0, 0.09), [(0.165, 0), (0.165, 0.18)], "ether", 12)

    # Clear lower label plaque (revealed once the secret seal lifts)
    label = Part("label")
    curved = []
    for z in (0.17, 0.31):
        curved.append([(0.198 * cos(a), 0.198 * sin(a), z) for a in [-0.72 * pi + 0.44 * pi * i / 6 for i in range(7)]])
    label.add(*rings(curved), "cream")
    # Simple bar accent representing text (actual readable text drawn cleanly in 2D overlay)
    box(label, (0, -0.20, 0.24), (0.17, 0.008, 0.026), "slate")

    # Removable wax-sealed wrapper covering the label (secret "Letheon" phase)
    seal = Part("seal")
    wrap = []
    for z in (0.15, 0.33):
        wrap.append([(0.214 * cos(a), 0.214 * sin(a), z) for a in [-0.76 * pi + 0.52 * pi * i / 6 for i in range(7)]])
    seal.add(*rings(wrap), "walnut")
    round_at(seal, (0, -0.218, 0.24), [(0.068, 0), (0.074, 0.014), (0.062, 0.026)], "wax", 12)
    # Side cord ring
    seal.add(*tube([(0.214 * cos(a), 0.214 * sin(a), 0.33) for a in [2 * pi * i / 14 for i in range(15)]], 0.009, 4), "sand")

    finish("bottle", flask, label, seal)


def letter():
    """Holmes's Nov 21, 1846 letter naming 'anaesthesia', quill, and transatlantic packet ship."""
    paper = Part("paper")
    box(paper, (-0.12, 0, 0.022), (0.94, 0.68, 0.044), "walnut", 0.01)
    box(paper, (-0.12, 0, 0.05), (0.88, 0.62, 0.016), "cream")
    for y in (-0.10, 0.10):
        box(paper, (-0.12, y, 0.059), (0.86, 0.005, 0.002), "sand")
    # Stylized ink lines
    rng = Random(1121)
    for i in range(7):
        x = -0.47
        end = -0.10 + rng.uniform(0.05, 0.28)
        while x < end:
            w = min(end - x, rng.uniform(0.06, 0.14))
            box(paper, (x + w / 2, 0.22 - i * 0.07, 0.061), (w, 0.013, 0.002), "slate")
            x += w + 0.028
    # Wax seal
    round_at(paper, (-0.42, -0.21, 0.06), [(0.058, 0), (0.064, 0.014), (0.05, 0.028)], "wax", 12)

    quill = Part("quill")
    def shaft(t):
        return (0.14 + 0.24 * t, -0.16 + 0.44 * t, 0.068 + 0.26 * t)
    quill.add(*tube([shaft(i / 6) for i in range(7)], [0.004, 0.012, 0.012, 0.01, 0.008, 0.005, 0.003], 5), "ochre")
    for side in (-1, 1):
        for i in range(6):
            t = 0.28 + 0.10 * i
            x, y, z = shaft(t)
            x2, y2, z2 = shaft(t + 0.08)
            r = sin((t - 0.24) * pi / 0.72) * (0.065 if side > 0 else 0.048)
            quill.add([(x, y, z), (x2, y2, z2), (x2 + side * r, y2 - side * r * 0.2, z2), (x + side * r * 0.9, y - side * r * 0.2, z)], [(0, 1, 2, 3)], "paper" if side < 0 else "sand")

    # Small packet ship & wave ribbon representing news crossing the Atlantic
    packet = Part("packet")
    # Wave bar
    box(packet, (0.0, 0.48, 0.03), (0.86, 0.16, 0.06), "sea", 0.01)
    box(packet, (0.0, 0.42, 0.062), (0.86, 0.04, 0.014), "wave")
    # Hull
    hull = [(-0.14, 0.48, 0.06), (0.14, 0.48, 0.06), (0.19, 0.48, 0.13), (-0.17, 0.48, 0.13)]
    packet.add(hull, [(0, 1, 2, 3)], "walnut")
    box(packet, (0.0, 0.48, 0.095), (0.28, 0.08, 0.07), "wood")
    # Mast & square sails
    box(packet, (-0.02, 0.48, 0.28), (0.018, 0.018, 0.34), "walnut")
    box(packet, (-0.02, 0.46, 0.29), (0.18, 0.014, 0.15), "sail")
    box(packet, (0.09, 0.48, 0.24), (0.014, 0.014, 0.24), "walnut")
    box(packet, (0.09, 0.46, 0.25), (0.11, 0.012, 0.11), "cream")

    finish("letter", paper, quill, packet)


def bowl():
    """1804 Kishu medicine tray, wide open drinking teacup/bowl (clear visible liquid surface), large flower plaque."""
    tray = Part("tray")
    # Low square lacquer tray with raised rim and short feet
    box(tray, (0, 0, 0.052), (0.86, 0.56, 0.032), "lacquer", 0.006)
    for sx in (-0.34, 0.34):
        for sy in (-0.21, 0.21):
            box(tray, (sx, sy, 0.018), (0.065, 0.065, 0.036), "umber")
    for sy in (-0.27, 0.27):
        box(tray, (0, sy, 0.080), (0.86, 0.028, 0.038), "lacquer-rim")
    for sx in (-0.42, 0.42):
        box(tray, (sx, 0, 0.080), (0.028, 0.54, 0.038), "lacquer-rim")

    cup = Part("cup")
    # Wide open ceramic tea/medicine bowl (distinct flared rim, bright interior, clearly visible amber liquid)
    round_at(
        cup,
        (-0.14, 0.0, 0.068),
        [
            (0.085, 0),
            (0.085, 0.026),
            (0.16, 0.065),
            (0.22, 0.135),
            (0.245, 0.20),
            (0.228, 0.205),
            (0.205, 0.14),
            (0.15, 0.075),
        ],
        "cream",
        18,
    )
    # Subtle lacquer outer rim band
    round_at(cup, (-0.14, 0.0, 0.194), [(0.232, 0), (0.249, 0.012), (0.232, 0.022)], "lacquer", 18)
    # Flat clearly visible warm tea/medicine surface near top of bowl
    round_at(cup, (-0.14, 0.0, 0.172), [(0.005, 0), (0.212, 0.004)], "ochre", 16)
    # Small wooden spoon resting beside bowl
    box(cup, (0.12, -0.06, 0.084), (0.032, 0.26, 0.014), "brass")
    cup.add(*ball(0.042, (0.12, -0.19, 0.088), (1.05, 1.35, 0.35), 6, 4), "brass")

    # Larger wooden plaque with crisp 5-petal blossom motif (mandarage emblem)
    blossom = Part("blossom")
    box(blossom, (0.26, 0.08, 0.215), (0.28, 0.032, 0.30), "wood", 0.008)
    box(blossom, (0.26, 0.061, 0.215), (0.23, 0.009, 0.25), "slate")
    for k in range(5):
        a = k * 2 * pi / 5 + pi / 2
        px = 0.26 + 0.062 * cos(a)
        pz = 0.225 + 0.062 * sin(a)
        blossom.add(*ball(0.038, (px, 0.050, pz), (1.0, 0.32, 1.0), 6, 4), "cream")
    blossom.add(*ball(0.024, (0.26, 0.046, 0.225), (1.0, 0.32, 1.0), 6, 4), "brass")
    box(blossom, (0.26, 0.055, 0.135), (0.018, 0.009, 0.075), "leaf")

    finish("bowl", tray, cup, blossom)


models = {
    f.__name__: f for f in (dome, globe, gasbag, notebook, bottle, letter, bowl)
}
for name in sys.argv[sys.argv.index("--") + 2 :]:
    kit.fresh()
    models[name]()
