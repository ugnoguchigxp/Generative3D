"""Tabletop models for Röntgen's X-ray film. Z up, viewer at -Y. Run through make.ts."""
import os
import sys
from math import cos, pi, sin

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../stage-props"))
import kit
from kit import Part, block, lathe, tube
from measuring import move, turned

# Muted colours (greyed ~40% per repository rules).
colors = {
    "walnut": "564236",
    "oak": "7d634d",
    "pine": "a28969",
    "brass": "9e8355",
    "brass-deep": "6e5a3b",
    "copper": "8a5e48",
    "slate": "3f4b52",
    "card-black": "2d3135",
    "card-edge": "444a50",
    "glass": "7da3a8",
    "glass-hi": "b7cfd1",
    "fluo": "8bb392",
    "fluo-edge": "6c8f73",
    "paper": "c9c1ad",
    "paper-side": "b5ac98",
    "book-cloth": "4f5b63",
    "book-spine": "3c454c",
    "card-face": "cec7b4",
    "card-back": "754b49",
    "card-trim": "4e5c6b",
    "alu": "9aa2a6",
    "alu-side": "7e878c",
    "tin": "a7afb3",
    "lead": "4e545c",
    "lead-side": "393f47",
    "dryplate": "47545c",
    "dryplate-hi": "677882",
    "iron": "43484d",
    "teal": "3e777d",
    "binding": "acc7b9",
    "enamel": "aa5447",
    "pole": "c9c3aa",
}
kit.STUFFS.update({k: (tuple(c / 255 for c in bytes.fromhex(v)), 0) for k, v in colors.items()})


def box(p, at, size, paint, bevel=0, rot=None):
    xf = move(*at) @ rot if rot is not None else move(*at)
    if rot is not None:
        p.add(*block(size, (0, 0, 0), bevel), paint, xf)
    else:
        p.add(*block(size, at, bevel), paint)


def round_at(p, at, profile, paint, sides=10, rot=None):
    xf = move(*at) @ rot if rot is not None else move(*at)
    p.add(*lathe(profile, sides), paint, xf)


def finish(name, *parts):
    objects = [p.built(38) for p in parts]
    kit.opened(objects, far=.07, least=.69, steps=4)
    kit.mixed(objects)
    kit.told(name, objects, name)


def build_tube():
    """Crookes-style discharge tube on walnut stand with removable black cardboard sleeve."""
    stand = Part("stand")
    # Stepped wooden base
    box(stand, (0, 0, 0.03), (0.86, 0.42, 0.06), "walnut", 0.01)
    box(stand, (0, 0, 0.075), (0.76, 0.34, 0.03), "oak")
    # Induction coil body tucked behind on the stand
    box(stand, (-0.18, 0.09, 0.17), (0.28, 0.14, 0.16), "card-black", 0.01)
    for x in (-0.31, -0.05):
        box(stand, (x, 0.09, 0.17), (0.025, 0.16, 0.18), "brass-deep")
    # Two brass terminals on coil
    for x in (-0.24, -0.12):
        round_at(stand, (x, 0.09, 0.25), [(0.018, 0), (0.018, 0.045), (0.012, 0.058)], "brass", 8)
    # Upright wooden clamp arms holding the tube
    for x in (-0.26, 0.24):
        box(stand, (x, -0.03, 0.27), (0.05, 0.06, 0.36), "walnut")
        box(stand, (x, -0.03, 0.45), (0.07, 0.09, 0.04), "brass-deep")
    # Wire arcs from coil to tube electrodes
    stand.add(*tube([(-0.24, 0.09, 0.30), (-0.30, 0.04, 0.39), (-0.36, -0.03, 0.46)], 0.008, 5), "copper")
    stand.add(*tube([(-0.12, 0.09, 0.30), (0.08, 0.08, 0.34), (0.28, -0.03, 0.46)], 0.008, 5), "copper")

    glass = Part("glass")
    # Horizontal pear-shaped vacuum tube along X axis (oriented with rotated lathe)
    prof = [
        (0.012, -0.36),
        (0.025, -0.34),
        (0.032, -0.26),
        (0.048, -0.16),
        (0.085, -0.06),
        (0.105, 0.06),
        (0.096, 0.17),
        (0.058, 0.24),
        (0.026, 0.27),
        (0.012, 0.28),
    ]
    round_at(glass, (0, -0.03, 0.46), prof, "glass", 12, turned(90, "Y"))
    # Subtle inner cathode stem and angled disc
    box(glass, (-0.24, -0.03, 0.46), (0.14, 0.014, 0.014), "iron")
    round_at(glass, (-0.15, -0.03, 0.46), [(0.032, -0.006), (0.032, 0.006)], "brass", 8, turned(90, "Y"))
    # Highlight stripe on front of bulb
    box(glass, (0.04, -0.132, 0.50), (0.15, 0.008, 0.018), "glass-hi")
    # Brass electrode caps
    round_at(glass, (-0.37, -0.03, 0.46), [(0.024, 0), (0.024, 0.035)], "brass", 8, turned(90, "Y"))
    round_at(glass, (0.28, -0.03, 0.46), [(0.024, 0), (0.024, 0.035)], "brass", 8, turned(90, "Y"))

    sleeve = Part("sleeve")
    # Tight-fitting cylindrical black cardboard shield wrapping the bulb
    round_at(
        sleeve,
        (0, -0.03, 0.46),
        [(0.125, -0.22), (0.125, 0.22), (0.112, 0.22), (0.112, -0.22)],
        "card-black",
        12,
        turned(90, "Y"),
    )
    # Two subtle fold bands to read as cardboard
    for x in (-0.16, 0.16):
        round_at(
            sleeve,
            (x, -0.03, 0.46),
            [(0.130, -0.012), (0.130, 0.012)],
            "card-edge",
            12,
            turned(90, "Y"),
        )
    finish("tube", stand, glass, sleeve)


def build_screen():
    """Barium platinocyanide fluorescent screen on a wooden easel stand."""
    frame = Part("frame")
    # Base feet
    box(frame, (0, 0, 0.025), (0.64, 0.30, 0.05), "walnut", 0.008)
    for x in (-0.25, 0.25):
        box(frame, (x, 0, 0.37), (0.05, 0.06, 0.66), "walnut")
        box(frame, (x, 0.05, 0.14), (0.04, 0.14, 0.04), "oak")
    # Top and bottom bars
    box(frame, (0, 0, 0.69), (0.58, 0.07, 0.05), "oak")
    box(frame, (0, 0, 0.12), (0.58, 0.07, 0.05), "oak")
    # Backing board
    box(frame, (0, 0.02, 0.405), (0.48, 0.02, 0.54), "walnut")

    paper = Part("paper")
    # Fluorescent coated paper facing -Y
    box(paper, (0, -0.002, 0.405), (0.45, 0.016, 0.51), "fluo")
    # Subtle rim strip
    for z in (0.16, 0.65):
        box(paper, (0, -0.012, z), (0.45, 0.005, 0.012), "fluo-edge")
    finish("screen", frame, paper)


def build_book():
    """A thick 1000-page hardcover book standing upright."""
    cover = Part("cover")
    # Back, front, and rounded spine
    box(cover, (0, 0.09, 0.31), (0.44, 0.022, 0.62), "book-cloth")
    box(cover, (0, -0.09, 0.31), (0.44, 0.022, 0.62), "book-cloth")
    box(cover, (-0.222, 0, 0.31), (0.032, 0.205, 0.625), "book-spine", 0.008)
    # Raised bands on spine
    for z in (0.14, 0.28, 0.42, 0.52):
        box(cover, (-0.239, 0, z), (0.008, 0.19, 0.018), "brass-deep")
    # Subtle front emblem bar
    box(cover, (0.01, -0.104, 0.43), (0.24, 0.006, 0.07), "brass-deep")

    pages = Part("pages")
    box(pages, (0.004, 0, 0.31), (0.415, 0.162, 0.585), "paper")
    # Shallow ridges to read as thick packed paper block
    for i in range(5):
        y = -0.064 + i * 0.032
        box(pages, (0.212, y, 0.31), (0.005, 0.010, 0.57), "paper-side")
    finish("book", cover, pages)


def build_cards():
    """Two packs of playing cards and a 2-3 cm wooden plank on a small display base."""
    deck_a, deck_b = Part("deckA"), Part("deckB")
    box(deck_a, (-0.15, 0, 0.025), (0.28, 0.36, 0.05), "walnut")
    for i, deck in enumerate((deck_a, deck_b)):
        z = .05 + i * .065
        box(deck, (-.15, 0, z+.031), (.23, .319, .062), "card-face", .003)
        box(deck, (-.15, 0, z+.0635), (.22, .31, .003), "card-back" if i else "card-trim")
        for k in range(4):
            box(deck, (-.15, -.16, z+.012*(k+1)), (.218, .002, .002), "paper-side")
    for size, paint, z in ((.13, "card-face", .181), (.10, "card-back", .183)):
        box(deck_b, (-.15, 0, z), (size, size, .002), paint, rot=turned(45))
    plank = Part("plank")
    # Upright thick wooden plank (2-3 cm scale compared to props)
    box(plank, (0.28, 0, 0.025), (0.26, 0.26, 0.05), "walnut")
    box(plank, (0.28, 0, 0.29), (0.22, 0.085, 0.48), "oak", 0.008)
    for x in (0.22, 0.34):
        box(plank, (x, -0.044, 0.29), (0.012, 0.004, 0.44), "pine")
    finish("cards", deck_a, deck_b, plank)


def build_plates():
    """Metal test plates: 15 mm aluminum vs 1.5 mm lead (10:1 thickness), plus single & stacked tinfoil."""
    holder = Part("holder")
    box(holder, (0, 0, 0.025), (1.10, 0.26, 0.05), "walnut", 0.008)
    for x in (-0.38, -0.12, 0.14, 0.40):
        box(holder, (x, 0.025, 0.06), (0.22, 0.08, 0.03), "oak")

    # 15 mm aluminum slab (visual scale: 0.10 thick = 10x of lead)
    alu = Part("alu")
    box(alu, (-0.38, 0, 0.29), (0.20, 0.10, 0.44), "alu", 0.006)
    box(alu, (-0.38, -0.051, 0.29), (0.18, 0.004, 0.40), "alu-side")

    # Single tinfoil sheet (very thin)
    foil1 = Part("foil1")
    box(foil1, (-0.12, 0, 0.29), (0.20, 0.008, 0.44), "tin")

    # Stacked tinfoil sheets (several layers visibly stepped)
    foil_stack = Part("foilStack")
    for i in range(5):
        y = -0.022 + i * 0.011
        box(foil_stack, (0.14 + (i - 2) * 0.004, y, 0.29 + i * 0.004), (0.19, 0.006, 0.42), "tin" if i % 2 == 0 else "alu-side")

    # 1.5 mm lead plate (visual scale: 0.010 thick = 1/10 of aluminum)
    lead = Part("lead")
    box(lead, (0.40, 0, 0.29), (0.20, 0.010, 0.44), "lead")
    box(lead, (0.40, -0.0051, 0.29), (0.18, 0.0004, 0.40), "lead-side")
    finish("plates", holder, alu, foil1, foil_stack, lead)


def build_weightbox():
    """Wooden box with hinged lid and five distinct metal weights inside."""
    box_part = Part("box")
    # Hollow box: floor + 4 walls (open at +Z)
    box(box_part, (0, 0, 0.02), (0.76, 0.34, 0.04), "oak")
    box(box_part, (0, -0.155, 0.13), (0.76, 0.03, 0.19), "oak")
    box(box_part, (0, 0.155, 0.13), (0.76, 0.03, 0.19), "walnut")
    box(box_part, (-0.365, 0, 0.13), (0.03, 0.31, 0.19), "walnut")
    box(box_part, (0.365, 0, 0.13), (0.03, 0.31, 0.19), "walnut")
    # Simple brass clasp on front
    box(box_part, (0, -0.175, 0.17), (0.08, 0.016, 0.045), "brass")

    lid = Part("lid")
    # Lid centered around its own geometry; rotated around back edge (y=0.17, z=0.225) in Three.js
    box(lid, (0, 0, 0.24), (0.78, 0.36, 0.035), "walnut", 0.006)
    box(lid, (0, 0, 0.262), (0.64, 0.24, 0.012), "oak")
    # Brass hinges on back edge
    for x in (-0.22, 0.22):
        box(lid, (x, 0.172, 0.225), (0.07, 0.022, 0.032), "brass")

    weights = Part("weights")
    # 5 graduated brass/lead weights sitting inside on z=0.04
    specs = [
        (-0.24, 0.056, 0.14),
        (-0.11, 0.048, 0.115),
        (0.01, 0.042, 0.095),
        (0.13, 0.036, 0.082),
        (0.24, 0.030, 0.068),
    ]
    for x, r, h in specs:
        round_at(
            weights,
            (x, 0, 0.04),
            [
                (r, 0),
                (r * 0.96, h * 0.78),
                (r * 0.42, h * 0.85),
                (r * 0.48, h * 1.0),
                (r * 0.18, h * 1.15),
            ],
            "brass",
            10,
        )
    finish("weightbox", box_part, lid, weights)


def build_cassette():
    """Wooden photographic dry-plate holder with dark slide and glass plate inside."""
    frame = Part("frame")
    box(frame, (0, 0, 0.025), (0.64, 0.28, 0.05), "walnut", 0.008)
    # Outer rectangular wooden frame
    box(frame, (0, 0, 0.11), (0.56, 0.10, 0.05), "walnut")
    box(frame, (0, 0, 0.65), (0.56, 0.10, 0.05), "walnut")
    box(frame, (-0.255, 0, 0.38), (0.05, 0.10, 0.54), "walnut")
    box(frame, (0.255, 0, 0.38), (0.05, 0.10, 0.54), "walnut")
    # Back board
    box(frame, (0, 0.032, 0.38), (0.48, 0.02, 0.50), "oak")

    plate = Part("plate")
    # Glass photographic dry plate facing -Y
    box(plate, (0, 0.004, 0.38), (0.45, 0.016, 0.48), "dryplate")
    box(plate, (-0.11, -0.006, 0.46), (0.14, 0.004, 0.06), "dryplate-hi")

    slide = Part("slide")
    # Thin dark slide that pulls out sideways or upward
    box(slide, (0, -0.025, 0.38), (0.46, 0.014, 0.50), "card-black")
    box(slide, (0, -0.025, 0.65), (0.18, 0.022, 0.036), "brass")
    finish("cassette", frame, plate, slide)


def build_magnet():
    """Horseshoe magnet, laid flat in the hands. The bare pole faces point to +Y."""
    magnet = Part("magnet")
    arc = []
    for i in range(25):
        angle = pi + pi * i / 24
        arc.append([(r*cos(angle), r*sin(angle)-.004, z)
                    for r, z in ((.063, -.017), (.107, -.017), (.111, -.013),
                                 (.111, .013), (.107, .017), (.063, .017),
                                 (.059, .013), (.059, -.013))])
    magnet.add(*kit.rings(arc, False, False), "enamel")
    for end in (arc[0], arc[-1]):
        def section(y):
            return [(x, y, z) for x, _, z in end]
        magnet.add(*kit.rings([end, section(.077)], False, False), "enamel")
        magnet.add(*kit.rings([section(.077), section(.084)], False, False), "brass")
        magnet.add(*kit.rings([section(.084), section(.12)], False, True), "pole")
    finish("magnet", magnet)


def build_apron():
    """A hanging protective apron. Separate facings for the exploded view."""
    back, sheet, front = Part("back"), Part("sheet"), Part("front")
    half = [(.22, 0), (.255, .025), (.234, .59), (.181, .67),
            (.173, .76), (.19, .89), (.12, .92), (.097, .91),
            (.076, .82), (.048, .79)]
    outline = half + [(-x, z) for x, z in reversed(half)]
    for part, y, stuff in ((back, .011, "teal"), (sheet, 0, "lead"), (front, -.011, "teal")):
        loops = [[(x, y+d, z) for x, z in outline] for d in (.004, -.004)]
        part.add(*kit.rings(loops), stuff)
        if part != sheet:
            part.add(*tube([(x, y, z) for x, z in outline], .007, 6, True), "binding")
    box(front, (0, -.023, .518), (.46, .015, .053), "slate")
    box(front, (.103, -.037, .518), (.075, .019, .063), "binding", .004)
    box(front, (.103, -.049, .518), (.054, .007, .038), "iron")
    box(front, (-.082, -.02, .67), (.105, .008, .10), "teal")
    box(front, (-.082, -.025, .723), (.115, .011, .013), "binding")
    back.add(*tube([(-.185, .018, .882), (0, .018, .964), (.185, .018, .882)], .009, 8), "oak")
    back.add(*tube([(0, .018, .964), (0, .018, 1.0), (.022, .018, 1.024),
                    (0, .018, 1.049), (-.021, .018, 1.028)], .005, 8), "iron")
    finish("apron", back, sheet, front)


models = {
    "magnet": build_magnet,
    "apron": build_apron,
    "tube": build_tube,
    "screen": build_screen,
    "book": build_book,
    "cards": build_cards,
    "plates": build_plates,
    "weightbox": build_weightbox,
    "cassette": build_cassette,
}
for name in sys.argv[sys.argv.index("--") + 2:]:
    kit.fresh()
    models[name]()
