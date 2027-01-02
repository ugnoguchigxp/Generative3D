"""Models of Episode 5 (148-year-old voice on soot paper).
Z up, the viewer at -Y, foot at z = 0. Run exclusively through scripts/paper-voice/make.ts."""
import os
import sys
from math import cos, pi, radians, sin

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../stage-props"))
import kit
from kit import Part, ball, block, lathe, tube
from measuring import move, turned

# Muted colours (~40% greyed, matching repository guidelines).
COLORS = {
    "walnut": "6c523f",
    "walnut-deep": "4c3b2f",
    "oak": "836a50",
    "oak-deep": "5e4c3b",
    "brass": "a88e58",
    "brass-deep": "7c6841",
    "steel": "8c9499",
    "steel-deep": "5d656a",
    "iron": "43484c",
    "soot": "282a2c",
    "soot-deep": "1e2022",
    "trace": "d9d4c6",
    "paper": "d6cebc",
    "paper-deep": "b2a894",
    "cover": "4d5c66",
    "cover-red": "7c4c47",
    "ribbon": "94665c",
    "ink": "2d3034",
    "glass": "a6bbb9",
    "flame": "d4b26b",
    "ear-skin": "b99982",
    "ear-inner": "8d665c",
    "ear-drum": "d4cbb8",
    "ear-bone": "d9d3c3",
    "foil": "adb2b0",
    "cabinet": "454c51",
    "cone": "383e42",
    "cone-ring": "697277",
    "monitor": "33393e",
    "screen": "4f6770",
    "scan-light": "bfd4cf",
    "cloth": "586266",
}
kit.STUFFS.update({k: (tuple(c / 255 for c in bytes.fromhex(v)), 0) for k, v in COLORS.items()})


def box(p, at, size, of, bevel=0.0, turn=None):
    p.add(*block(size, (0, 0, 0), bevel), of, move(*at) @ turn if turn else move(*at))


def lat(p, at, rows, of, n=12, turn=None, low=True, high=True):
    p.add(*lathe(rows, n, low, high), of, move(*at) @ turn if turn else move(*at))


def orb(p, at, r, of, scale=(1, 1, 1), n=8, m=5, turn=None):
    p.add(*ball(r, (0, 0, 0), scale, n, m), of, move(*at) @ turn if turn else move(*at))


def rod(p, line, r, of, n=6, closed=False):
    p.add(*tube(line, r, n, closed), of)


def finish(name, *parts, far=0.08, least=0.68):
    objects = [p.built(40) for p in parts]
    kit.opened(objects, far=far, least=least, steps=3)
    kit.mixed(objects)
    kit.told(name, objects, name)


# 1. Phonautograph (1859-1860 cylinder model with barrel horn, membrane, bristle stylus, crank, fork mount)
def phonautograph():
    base = Part("base")
    box(base, (0, 0, 0.04), (1.35, 0.62, 0.08), "walnut", 0.015)
    for sx in (-0.56, 0.56):
        for sy in (-0.23, 0.23):
            box(base, (sx, sy, 0.01), (0.10, 0.10, 0.02), "brass-deep")
    # Support posts for drum
    for x in (0.02, 0.58):
        box(base, (x, 0, 0.26), (0.05, 0.08, 0.36), "brass-deep", 0.008)
    # Threaded rod across drum
    rod(base, [(0, 0, 0.40), (0.64, 0, 0.40)], 0.016, "steel", 6)

    horn = Part("horn")
    # Acoustic barrel/horn pointing -X toward speaker
    rows = [(0.05, 0.0), (0.07, 0.14), (0.13, 0.30), (0.19, 0.48), (0.18, 0.60), (0.16, 0.60)]
    lat(horn, (-0.06, 0, 0.40), rows, "brass", 14, turned(-90, "Y"), low=False, high=False)
    # Cradle post
    box(horn, (-0.34, 0, 0.20), (0.07, 0.10, 0.24), "walnut-deep", 0.01)
    # Collar ring
    lat(horn, (-0.06, 0, 0.40), [(0.048, -0.015), (0.065, -0.015), (0.072, 0.0), (0.055, 0.02)], "brass-deep", 16, turned(-90, "Y"), low=False, high=False)
    lat(horn, (-0.06, 0, 0.40), [(0.176, 0.598), (0.183, 0.604), (0.178, 0.61), (0.16, 0.61), (0.16, 0.598)], "brass-deep", 24, turned(-90, "Y"), low=False, high=False)

    membrane = Part("membrane")
    # Circular eardrum membrane at end of horn
    lat(membrane, (-0.05, 0, 0.40), [(0.052, -0.005), (0.052, 0.005)], "ear-drum", 12, turned(-90, "Y"))

    stylus = Part("stylus")
    # Boar bristle arm reaching from membrane center to drum surface
    rod(stylus, [(-0.045, 0, 0.40), (-0.01, -0.138, 0.425), (0.04, -0.17, 0.42), (0.16, -0.146, 0.40)], [0.009, 0.007, 0.005, 0.002], "paper", 7)
    orb(stylus, (-0.042, 0, 0.40), 0.014, "brass-deep", n=6, m=4)

    drum = Part("drum")
    # Soot-covered paper drum cylinder
    lat(drum, (0.30, 0, 0.40), [(0.145, -0.22), (0.145, 0.22)], "soot", 40, turned(90, "Y"))
    # Brass end caps
    for x in (0.07, 0.53):
        lat(drum, (x, 0, 0.40), [(0.15, -0.012), (0.15, 0.012)], "brass-deep", 14, turned(90, "Y"))
    # The shot draws the groove from the tip as the drum turns.

    crank = Part("crank")
    rod(crank, [(0.62, 0, 0.40), (0.68, 0, 0.40), (0.68, -0.13, 0.40), (0.76, -0.13, 0.40)], 0.014, "steel", 6)
    lat(crank, (0.76, -0.13, 0.40), [(0.024, -0.05), (0.024, 0.05)], "walnut", 8, turned(90, "Y"))

    forkMount = Part("forkMount")
    box(forkMount, (0.28, -0.26, 0.16), (0.06, 0.06, 0.18), "brass-deep")
    # Small tuning fork resting beside drum with stylus touching drum
    rod(forkMount, [(0.28, -0.26, 0.25), (0.28, -0.26, 0.36)], 0.009, "steel", 5)
    rod(forkMount, [(0.25, -0.26, 0.36), (0.31, -0.26, 0.36)], 0.009, "steel", 5)
    rod(forkMount, [(0.25, -0.26, 0.36), (0.25, -0.22, 0.46)], 0.008, "steel", 5)
    rod(forkMount, [(0.31, -0.26, 0.36), (0.31, -0.22, 0.46)], 0.008, "steel", 5)
    rod(forkMount, [(0.31, -0.22, 0.46), (0.31, -0.144, 0.424)], [0.0045, 0.002], "paper", 5)

    finish("phonautograph", base, horn, membrane, stylus, drum, crank, forkMount)


# 2. Soot-blackened paper sheet (flat display tilted slightly or flat on board)
def sheet():
    board = Part("board")
    box(board, (0, 0, 0.39), (1.36, 0.04, 0.78), "walnut", 0.01)
    # Stand ledge behind so sheet sits upright on a table
    box(board, (0, 0.16, 0.015), (0.80, 0.28, 0.03), "walnut-deep")
    box(board, (0, 0.12, 0.20), (0.08, 0.04, 0.36), "walnut-deep", turn=turned(24, "X"))
    box(board, (-0.30, 0.12, 0.20), (0.05, 0.04, 0.36), "walnut-deep", turn=turned(24, "X"))
    box(board, (0.30, 0.12, 0.20), (0.05, 0.04, 0.36), "walnut-deep", turn=turned(24, "X"))

    paper = Part("paper")
    # Cream margin backing + inner soot strip
    box(paper, (0, -0.025, 0.40), (1.24, 0.012, 0.68), "paper")
    box(paper, (0, -0.033, 0.42), (1.16, 0.008, 0.56), "soot")

    traces = Part("traces")
    # Voice wavy band (irregular)
    v_pts = []
    for i in range(44):
        x = -0.52 + i * 0.024
        amp = 0.055 * (0.35 + 0.65 * abs(sin(i * 0.31)))
        z = 0.52 + amp * sin(i * 1.45) + 0.018 * cos(i * 2.7)
        v_pts.append((x, -0.040, z))
    rod(traces, v_pts, 0.0055, "trace", 4)
    # Tuning-fork reference band (very regular)
    f_pts = []
    for i in range(52):
        x = -0.52 + i * 0.0205
        z = 0.28 + 0.026 * sin(i * 1.65)
        f_pts.append((x, -0.040, z))
    rod(traces, f_pts, 0.0045, "brass", 4)

    finish("sheet", board, paper, traces)


# 3. Brass/steel tuning fork on wooden resonance box
def fork():
    rbox = Part("box")
    box(rbox, (0, 0, 0.09), (0.48, 0.24, 0.18), "oak", 0.01)
    # Hollow opening on -Y face (dark inset)
    box(rbox, (0, -0.118, 0.09), (0.38, 0.015, 0.12), "soot-deep")

    stem = Part("stem")
    lat(stem, (0, 0, 0.23), [(0.026, -0.05), (0.018, 0.05)], "brass", 10)
    rod(stem, [(-0.075, 0, 0.29), (0, 0, 0.275), (0.075, 0, 0.29)], 0.017, "steel", 6)

    prongL = Part("prongL")
    box(prongL, (-0.075, 0, 0.48), (0.028, 0.036, 0.38), "steel", 0.006)
    prongR = Part("prongR")
    box(prongR, (0.075, 0, 0.48), (0.028, 0.036, 0.38), "steel", 0.006)
    tip = Part("tip")
    rod(tip, [(0.088, 0, 0.65), (0.19, 0, 0.66)], 0.0055, "brass", 4)
    orb(tip, (0.19, 0, 0.66), 0.009, "paper", n=6, m=4)

    finish("fork", rbox, stem, prongL, prongR, tip)


# 4. Magnifying loupe
def loupe():
    handle = Part("handle")
    lat(handle, (0, 0, 0.16), [(0.025, -0.16), (0.032, -0.04), (0.022, 0.12)], "walnut", 10)
    lat(handle, (0, 0, 0.30), [(0.028, -0.025), (0.028, 0.025)], "brass", 10)

    rim = Part("rim")
    pts = [(0.16 * cos(2 * pi * i / 18), 0, 0.47 + 0.16 * sin(2 * pi * i / 18)) for i in range(18)]
    rod(rim, pts, 0.018, "brass", 6, closed=True)

    lens = Part("lens")
    lat(lens, (0, 0, 0.47), [(0.001, -0.024), (0.148, -0.005), (0.148, 0.005), (0.001, 0.024)], "glass", 14, turned(90, "X"))

    finish("loupe", handle, rim, lens)


# 5. Open Physiology book (Traite de Physiologie)
def book():
    cover = Part("cover")
    box(cover, (-0.28, 0, 0.02), (0.52, 0.66, 0.03), "cover-red", 0.008, turned(6, "Y"))
    box(cover, (0.28, 0, 0.02), (0.52, 0.66, 0.03), "cover-red", 0.008, turned(-6, "Y"))
    box(cover, (0, 0, 0.008), (0.08, 0.67, 0.025), "cover-red")

    pages = Part("pages")
    box(pages, (-0.26, 0, 0.048), (0.48, 0.62, 0.036), "paper", 0.008, turned(6, "Y"))
    box(pages, (0.26, 0, 0.048), (0.48, 0.62, 0.036), "paper", 0.008, turned(-6, "Y"))
    # Printed text lines on left page
    for i in range(6):
        box(pages, (-0.26, -0.18 + i * 0.072, 0.068), (0.34, 0.016, 0.004), "ink", turn=turned(6, "Y"))

    earDiagram = Part("earDiagram")
    # Stylized ear diagram embossed on right page
    pts = [(0.26 + 0.13 * cos(t), 0.16 * sin(t), 0.072 + 0.012 * sin(t)) for t in [i * 0.45 for i in range(13)]]
    rod(earDiagram, pts, 0.011, "ear-inner", 5)
    rod(earDiagram, [(0.26, 0, 0.074), (0.36, -0.02, 0.078)], 0.012, "ear-skin", 5)
    orb(earDiagram, (0.37, -0.02, 0.078), 0.030, "brass", (0.5, 1.0, 0.5), n=8, m=5)

    finish("book", cover, pages, earDiagram)


# 6. Human ear pedagogical cutaway (outer horn -> canal -> eardrum -> ossicles)
def ear():
    shell = Part("shell")
    # The concha flares to an asymmetric, rolled helix. Leave its centre open to the canal.
    def rim(t, scale, offset):
        return (offset + 0.02 * scale * sin(t),
                scale * (0.15 + 0.034 * cos(t)) * sin(t),
                0.36 + 0.24 * scale * cos(t))
    loops = [[rim(i*pi/12, r, x) for i in range(24)]
             for r, x in [(0.31, 0.018), (0.48, 0.003), (0.74, -0.018), (1, -0.094)]]
    shell.add(*kit.rings(loops, False, False), "ear-inner")
    rod(shell, loops[-1], 0.024, "ear-skin", 8, closed=True)
    rod(shell, [rim(0.06+i*0.19, 0.7, -0.052) for i in range(19)], 0.021, "ear-skin", 7)
    orb(shell, (-0.071, 0.03, 0.15), 0.056, "ear-skin", (1, 1.24, 1.05))
    box(shell, (0.19, 0, 0.038), (0.80, 0.35, 0.076), "walnut-deep", 0.015)
    for x, top in [(0.125, 0.31), (0.474, 0.32)]:
        lat(shell, (x, 0, 0), [(0.045, 0.072), (0.045, 0.094), (0.012, 0.108), (0.012, top)], "brass-deep", 10)

    canal = Part("canal")
    # Horizontal ear canal tube
    lat(canal, (0, 0, 0.36), [(0.066, 0.005), (0.055, 0.13), (0.052, 0.27)], "ear-inner", 16, turned(90, "Y"), low=False, high=False)

    eardrum = Part("eardrum")
    # Thin angled membrane (like the phonautograph!)
    lat(eardrum, (0.28, 0, 0.36), [(0.072, -0.006), (0.072, 0.006)], "ear-drum", 12, turned(-72, "Y"))

    bones = Part("bones")
    # Three simplified ossicles linking eardrum to spiral cochlea hint
    rod(bones, [(0.285, 0, 0.36), (0.328, -0.015, 0.425), (0.365, -0.015, 0.415), (0.39, 0, 0.37), (0.423, 0.01, 0.36)], [0.012,0.02,0.018,0.009,0.013], "ear-bone", 7)
    cochlea = [(0.48 - 0.06 * (1 - i * 0.037) * cos(i * 0.53), 0.01, 0.36 + 0.06 * (1 - i * 0.037) * sin(i * 0.53)) for i in range(21)]
    rod(bones, cochlea, 0.016, "brass", 5)

    finish("ear", shell, canal, eardrum, bones)


# 7. 19th-century workshop desk + soot oil lamp + inkwell + papers
def desk():
    table = Part("table")
    box(table, (0, 0, 0.72), (1.80, 0.88, 0.06), "walnut", 0.015)
    for sx in (-0.78, 0.78):
        for sy in (-0.34, 0.34):
            box(table, (sx, sy, 0.35), (0.09, 0.09, 0.70), "walnut-deep", 0.01)
    # Apron rails
    box(table, (0, -0.34, 0.64), (1.52, 0.04, 0.10), "walnut-deep")
    box(table, (0, 0.34, 0.64), (1.52, 0.04, 0.10), "walnut-deep")

    lamp = Part("lamp")
    lat(lamp, (-0.64, 0.18, 0.75), [(0.09, 0.0), (0.08, 0.04), (0.05, 0.09), (0.09, 0.14), (0.04, 0.22)], "brass", 12)
    lat(lamp, (-0.64, 0.18, 0.99), [(0.042, 0.0), (0.058, 0.08), (0.036, 0.22)], "glass", 10, low=False, high=False)
    orb(lamp, (-0.64, 0.18, 1.03), 0.025, "flame", (0.7, 0.7, 1.6), n=6, m=4)

    inkwell = Part("inkwell")
    box(inkwell, (0.64, 0.16, 0.77), (0.09, 0.09, 0.05), "iron", 0.01)
    lat(inkwell, (0.64, 0.16, 0.80), [(0.025, 0.0), (0.025, 0.03)], "brass-deep", 8)
    # Dip pen resting beside
    rod(inkwell, [(0.52, 0.12, 0.76), (0.72, -0.02, 0.76)], 0.008, "oak", 5)

    papers = Part("papers")
    box(papers, (0.14, 0.10, 0.756), (0.42, 0.30, 0.012), "paper", turn=turned(6, "Z"))
    box(papers, (0.20, 0.08, 0.768), (0.36, 0.26, 0.010), "paper-deep", turn=turned(-9, "Z"))

    finish("desk", table, lamp, inkwell, papers)


# 8. Academie des sciences archive shelf + tied dossier box
def archive():
    shelf = Part("shelf")
    for sx in (-0.68, 0.68):
        box(shelf, (sx, 0, 0.86), (0.08, 0.44, 1.72), "walnut-deep", 0.01)
    for z in (0.12, 0.62, 1.12, 1.66):
        box(shelf, (0, 0, z), (1.36, 0.46, 0.06), "walnut", 0.01)
    # Backboard
    box(shelf, (0, 0.20, 0.88), (1.36, 0.04, 1.62), "oak-deep")
    # Background bound volumes on upper shelf
    for i, c in enumerate(["cover", "cover-red", "walnut", "cover", "oak", "cover-red"]):
        box(shelf, (-0.50 + i * 0.12, 0.02, 1.32), (0.09, 0.28, 0.34), c, 0.008)

    dbox = Part("box")
    box(dbox, (0, -0.04, 0.78), (0.62, 0.38, 0.24), "paper-deep", 0.01)
    box(dbox, (0, -0.23, 0.78), (0.22, 0.012, 0.10), "paper")

    lid = Part("lid")
    box(lid, (0, -0.04, 0.91), (0.64, 0.40, 0.05), "cover", 0.008)

    ribbon = Part("ribbon")
    box(ribbon, (0, -0.04, 0.94), (0.045, 0.41, 0.012), "ribbon")
    box(ribbon, (0, -0.04, 0.78), (0.045, 0.40, 0.25), "ribbon")

    finish("archive", shelf, dbox, lid, ribbon)


# 9. 1877 Edison tinfoil phonograph
def phonograph():
    base = Part("base")
    box(base, (0, 0, 0.05), (0.98, 0.48, 0.10), "iron", 0.015)
    for x in (-0.34, 0.34):
        box(base, (x, 0, 0.22), (0.06, 0.12, 0.26), "iron", 0.01)
    # Flywheel
    pts = [(0.44, 0.18 * cos(2 * pi * i / 16), 0.32 + 0.18 * sin(2 * pi * i / 16)) for i in range(16)]
    rod(base, pts, 0.022, "iron", 5, closed=True)
    rod(base, [(-0.40, 0, 0.32), (0.48, 0, 0.32)], 0.016, "steel", 6)

    cylinder = Part("cylinder")
    lat(cylinder, (0, 0, 0.32), [(0.11, -0.24), (0.11, 0.24)], "foil", 14, turned(90, "Y"))
    for i in range(5):
        lat(cylinder, (-0.16 + i * 0.08, 0, 0.32), [(0.114, -0.004), (0.114, 0.004)], "steel-deep", 12, turned(90, "Y"))

    crank = Part("crank")
    rod(crank, [(0.46, 0, 0.32), (0.54, 0, 0.32), (0.54, -0.14, 0.32), (0.62, -0.14, 0.32)], 0.014, "steel", 5)
    lat(crank, (0.62, -0.14, 0.32), [(0.022, -0.05), (0.022, 0.05)], "walnut", 8, turned(90, "Y"))

    horn = Part("horn")
    box(horn, (0, -0.18, 0.20), (0.08, 0.08, 0.22), "brass-deep")
    rows = [(0.025, 0.0), (0.045, 0.16), (0.11, 0.36), (0.19, 0.56), (0.18, 0.56)]
    lat(horn, (0, -0.15, 0.36), rows, "brass", 14, turned(78, "X"), low=False, high=False)

    finish("phonograph", base, cylinder, crank, horn)


# 10. Modern optical high-resolution scanner + monitor
def scanner():
    bed = Part("bed")
    box(bed, (-0.30, 0, 0.80), (0.94, 0.60, 0.12), "cabinet", 0.012)
    box(bed, (-0.30, 0, 0.862), (0.84, 0.50, 0.012), "glass")
    # Sheet lying on glass bed
    box(bed, (-0.30, 0, 0.872), (0.72, 0.42, 0.008), "soot")
    rod(bed, [(-0.62 + i * 0.032, 0.07 + 0.025 * sin(i * 1.4), 0.880) for i in range(21)], 0.004, "trace", 4)
    rod(bed, [(-0.62 + i * 0.028, -0.07 + 0.018 * sin(i * 1.9), 0.880) for i in range(23)], 0.0035, "brass", 4)

    bar = Part("bar")
    box(bar, (-0.52, 0, 0.92), (0.08, 0.56, 0.05), "steel", 0.008)
    box(bar, (-0.52, 0, 0.892), (0.03, 0.52, 0.012), "scan-light")

    monitor = Part("monitor")
    box(monitor, (0.54, 0.10, 0.76), (0.28, 0.22, 0.03), "cabinet")
    box(monitor, (0.54, 0.14, 0.93), (0.06, 0.05, 0.34), "steel-deep")
    box(monitor, (0.54, 0.08, 1.12), (0.68, 0.04, 0.44), "monitor", 0.012)
    box(monitor, (0.54, 0.058, 1.12), (0.62, 0.008, 0.38), "screen")
    # Wave graphic on screen
    rod(monitor, [(0.28 + i * 0.026, 0.050, 1.15 + 0.045 * sin(i * 1.3)) for i in range(21)], 0.005, "trace", 4)

    finish("scanner", bed, bar, monitor)


# 11. Cutaway speaker cabinet + magnet + pulsing cone
def speaker():
    cabinet = Part("cabinet")
    box(cabinet, (0, 0, 0.36), (0.54, 0.42, 0.72), "cabinet", 0.02)
    # The front of the magnet and the paper cone sit clear of the baffle.
    lat(cabinet, (0, -0.21, 0.40), [(0.19, 0.0), (0.21, 0.005), (0.21, 0.04), (0.19, 0.05)], "iron", 24, turned(90, "X"), False, False)
    # Stand plinth
    box(cabinet, (0, 0, 0.02), (0.60, 0.48, 0.04), "walnut-deep")

    magnet = Part("magnet")
    lat(magnet, (0, -0.14, 0.40), [(0.085, -0.04), (0.085, 0.04)], "steel-deep", 12, turned(90, "X"))
    lat(magnet, (0, -0.18, 0.40), [(0.045, -0.025), (0.045, 0.025)], "brass", 10, turned(90, "X"))

    cone = Part("cone")
    rows = [(0.042, 0.0), (0.16, 0.035), (0.175, 0.044), (0.195, 0.037)]
    lat(cone, (0, -0.221, 0.40), rows, "cone", 24, turned(90, "X"), low=False, high=False)
    orb(cone, (0, -0.224, 0.40), 0.046, "cone-ring", (1.0, 0.4, 1.0), n=10, m=5)

    finish("speaker", cabinet, magnet, cone)


# 12. 2008 newspaper broadsheet
def newspaper():
    page = Part("page")
    box(page, (0, 0, 0.38), (0.62, 0.014, 0.76), "paper", 0.005)
    for i in range(9):
        for x in (-0.14, 0.14):
            box(page, (x, -0.009, 0.04 + i * 0.032), (0.21 if i % 3 else 0.18, 0.005, 0.01), "ink")

    banner = Part("banner")
    box(banner, (0, -0.011, 0.65), (0.54, 0.008, 0.08), "ink")
    box(banner, (0, -0.011, 0.55), (0.50, 0.008, 0.035), "cover-red")

    graphic = Part("graphic")
    box(graphic, (0, -0.011, 0.42), (0.48, 0.008, 0.12), "soot")
    rod(graphic, [(-0.20 + i * 0.022, -0.016, 0.42 + 0.025 * sin(i * 1.4)) for i in range(19)], 0.004, "trace", 4)

    finish("newspaper", page, banner, graphic)


# 13. Aminta 1860 sheet with bottom handwritten margin strip + dip pen
def aminta():
    paper = Part("paper")
    box(paper, (0, 0, 0.36), (1.16, 0.014, 0.72), "paper")
    box(paper, (0, -0.010, 0.42), (1.06, 0.008, 0.48), "soot")
    # Regular Italian speech trace lines
    for k in range(2):
        pts = [(-0.46 + i * 0.032, -0.018, 0.50 - k * 0.16 + 0.032 * sin(i * 1.55 + k)) for i in range(30)]
        rod(paper, pts, 0.005, "trace", 4)

    noteStrip = Part("noteStrip")
    # Cream margin band at the bottom where Scott wrote his apology note
    box(noteStrip, (0, -0.012, 0.09), (1.06, 0.010, 0.14), "paper-deep")
    # The handwritten correction is set on this strip in the film.

    pen = Part("pen")
    rod(pen, [(0.36, -0.06, 0.08), (0.62, -0.14, 0.24)], 0.010, "walnut", 5)
    rod(pen, [(0.34, -0.05, 0.068), (0.36, -0.06, 0.08)], 0.008, "brass", 4)

    ink = Part("ink")
    lat(ink, (0.68, -0.12, 0.04), [(0.06, 0.0), (0.06, 0.06), (0.035, 0.09)], "iron", 10)

    finish("aminta", paper, noteStrip, pen, ink)


# 14. Brass pendulum metronome / steady-beat time ruler
def clock():
    base = Part("base")
    box(base, (0, 0, 0.05), (0.44, 0.28, 0.10), "walnut", 0.012)
    # Tapered metronome body
    box(base, (0, 0.02, 0.38), (0.28, 0.18, 0.56), "walnut-deep", 0.015)

    scale = Part("scale")
    box(scale, (0, -0.074, 0.42), (0.12, 0.012, 0.42), "paper")
    for i in range(7):
        box(scale, (0, -0.082, 0.24 + i * 0.058), (0.08, 0.005, 0.009), "ink")

    arm = Part("arm")
    # Pivot near bottom (z = 0.18)
    rod(arm, [(0, -0.098, 0.18), (0, -0.098, 0.66)], 0.009, "brass", 5)
    box(arm, (0, -0.104, 0.44), (0.068, 0.028, 0.068), "brass-deep", 0.008)
    orb(arm, (0, -0.098, 0.18), 0.022, "brass", n=6, m=4)

    finish("clock", base, scale, arm)


ALL = {
    "phonautograph": phonautograph,
    "sheet": sheet,
    "fork": fork,
    "loupe": loupe,
    "book": book,
    "ear": ear,
    "desk": desk,
    "archive": archive,
    "phonograph": phonograph,
    "scanner": scanner,
    "speaker": speaker,
    "newspaper": newspaper,
    "aminta": aminta,
    "clock": clock,
}


def main():
    names = sys.argv[sys.argv.index("--") + 2:] or list(ALL)
    for name in names:
        kit.fresh()
        ALL[name]()


if __name__ == "__main__":
    main()
