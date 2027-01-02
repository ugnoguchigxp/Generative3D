"""『次の一点と、手紙の猫』。bun scripts/quantum-cat/make.ts から作る。
正面は -Y、上は Z。机上に寝かせる紙、時計、ペンは紙面を正面に向けて作る。
"""
import sys
from math import cos, sin, pi
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "stage-props"))
import kit
from kit import Part, ball, block, lathe, rings, rounded, tube
from mathutils import Matrix

COLORS = {
    "teal": "386266", "dark": "223237", "shade": "11252c", "panel": "789292",
    "key": "c1c3ad", "linen": "d3ceba", "wire": "dfa95c", "rim": "986341",
    "seal": "98534b", "rose": "c0876b", "sea": "7eb8ae", "pearl": "eadcb8",
    "page": "e9d7af", "fold": "c4ab83", "navy": "304454", "edge": "93684c",
    "darkwood": "614536", "brown": "7c533c", "lightwood": "ba855c", "fox": "c17c47",
    "stripe": "714332", "nose": "a05b4c", "pupil": "293238", "brow": "dc9f5c",
}
kit.STUFFS.update({k: (tuple(c / 255 for c in bytes.fromhex(v)), 0) for k, v in COLORS.items()})
FRONT = Matrix.Rotation(pi / 2, 4, "X")


def center(x, y, z):
    return Matrix.Translation((x, y, z))


def rect(p, x, y, z, w, d, h, color, bevel=0, angle=0):
    p.add(*block((w, d, h), bevel=bevel), color, center(x, y, z) @ Matrix.Rotation(angle, 4, "Y"))


def disc(p, x, y, z, radius, depth, color, n=20):
    p.add(*lathe([(radius, 0), (radius, depth)], n), color, center(x, y, z) @ FRONT)


def bezel(p, y, w, h, r, width, depth, color):
    loops = [[(x, level, z) for x, z in rounded(w - 2 * inset, h - 2 * inset, r - inset, 3)]
             for level, inset in [(y + depth, 0), (y, 0), (y, width), (y + depth, width), (y + depth, 0)]]
    p.add(*rings(loops, False, False), color)


def sheet(p, outline, y, thickness, color):
    p.add(*rings([[(x, level, z) for x, z in outline] for level in [y, y - thickness]]), color)


def made(name, *parts):
    items = [p.built(38) for p in parts]
    kit.opened(items, far=0.04, least=0.69, steps=4)
    kit.mixed(items)
    kit.told(name, items, name)


def monitor():
    # The display plane lies at y = 0. Overlay the spot field just inside the inset.
    p = Part("cabinet")
    rect(p, 0, .265, -.045, 1.14, .43, .77, "panel", .036)
    rect(p, 0, .054, -.045, 1.2, .096, .806, "linen", .016)
    rect(p, 0, .01, 0, 1.096, .02, .65, "shade", .006)
    bezel(p, -.01, 1.13, .674, .043, .036, .02, "dark")
    bezel(p, -.003, 1.064, .61, .026, .012, .009, "teal")
    rect(p, .255, -.001, -.39, .578, .026, .077, "dark", .005)
    for x in [.476, .393, .31]:
        disc(p, x, -.014, -.39, .029, .013, "panel")
        disc(p, x, -.027, -.39, .024, .012, "key")
        rect(p, x, -.04, -.376, .004, .003, .014, "shade")
    for i in range(4):
        rect(p, .02 + i * .064, -.022, -.39, .051, .022, .029, "seal" if i == 0 else "key", .003)
    for i in range(13):
        rect(p, -.508 + i * .025, -.001, -.39, .011, .017, .045, "dark")
    disc(p, -.09, -.007, -.39, .014, .006, "sea")
    for sign in [-1, 1]:
        for y in [.07, .405]:
            rect(p, sign * .5, y, -.46, .1, .08, .064, "dark", .01)
        for i in range(8):
            rect(p, sign * .57, .16 + i * .032, .135, .004, .014, .172, "dark")
    made("monitor", p)


def microscope():
    p = Part("column")
    rect(p, 0, 0, -.564, .53, .425, .068, "dark", .012)
    rect(p, 0, 0, -.473, .49, .408, .13, "panel", .014)
    rect(p, 0, -.208, -.47, .41, .018, .084, "teal", .006)
    for i in range(4):
        disc(p, .035 + .044 * i, -.22, -.47, .016, .019, "linen", 12)
    rect(p, -.089, -.222, -.47, .148, .02, .052, "shade")
    for i in range(7):
        rect(p, -.14 + .016 * i, -.233, -.47, .008, .006, .027, "sea")
    for side in [-1, 1]:
        x = side * .192
        p.add(*lathe([(.021, -.41), (.021, .33), (.026, .33), (.026, .36)], 12), "panel", center(x, .045, 0))
        for z in [-.32, .013, .282]:
            rect(p, x / 2, .045, z, .228, .094, .036, "teal", .004)
        p.add(*tube([(x, .055, .35), (x, .095, .414), (x * .56, .115, .473), (.042 * side, .03, .492)], .008, 6), "dark")
    p.add(*lathe([(.152, -.41), (.152, -.33), (.115, -.24), (.08, -.21),
                  (.08, .28), (.104, .31), (.104, .39), (.06, .432), (.06, .494),
                  (.04, .51), (.04, .56), (.024, .571)], 24), "key")
    for z, r, h in [(-.345, .16, .022), (-.235, .11, .038), (-.147, .117, .065),
                    (-.038, .105, .061), (.096, .125, .05), (.244, .112, .034),
                    (.312, .119, .027), (.448, .068, .018)]:
        p.add(*lathe([(r - .006, z), (r, z + .005), (r, z + h - .005), (r - .006, z + h)], 16), "teal")
        p.add(*lathe([(r + .001, z + h * .26), (r + .001, z + h * .39)], 16), "wire")
    for z, y, r in [(-.283, -.115, .042), (.056, -.061, .025), (.194, -.056, .024)]:
        disc(p, 0, y, z, r, .06, "dark", 12)
        disc(p, 0, y - .06, z, r * .78, .004, "sea", 12)
    made("microscope", p)


def biprism():
    # Two parallel metal plates, with one thin vertical electrode between them.
    # The electron beam passes from back to front. Supports clear the gaps.
    p = Part("holder")
    for s in [-1, 1]:
        rect(p, 0, 0, .304 * s, .96, .238, .078, "teal", .008)
        rect(p, 0, -.004, .348 * s, .67, .179, .016, "panel", .004)
        rect(p, .373 * s, 0, 0, .038, .22, .534, "key", .005)
        rect(p, .403 * s, 0, 0, .022, .19, .532, "panel")
        for t in [-1, 1]:
            disc(p, .402 * s, -.12, .304 * t, .021, .006, "wire", 10)
            rect(p, .402 * s, -.127, .304 * t, .03, .003, .006, "dark", angle=.57)
        p.add(*lathe([(.023, .231), (.046, .244), (.046, .266)], 12), "linen", Matrix.Rotation(pi if s < 0 else 0, 4, "X"))
    p.add(*lathe([(.005, -.232), (.005, .232)], 10), "wire")
    made("biprism", p)


def slate():
    p = Part("waveboard")
    rect(p, 0, .023, 0, 1.38, .043, .69, "brown", .012)
    rect(p, 0, .004, 0, 1.32, .009, .65, "dark")
    bezel(p, -.009, 1.345, .657, .016, .013, .012, "wire")
    for side in [-1, 1]:
        for t in [-1, 1]:
            disc(p, .676 * side, -.001, .331 * t, .008, .004, "wire", 10)
        for i in range(41):
            rect(p, (i - 20) * .031, -.003, side * .306, .002, .004, .017 if i % 5 == 0 else .008, "key")
    made("slate", p)


def letter():
    p = Part("letter")
    rect(p, 0, .036, 0, 1.32, .044, .746, "navy", .009)
    rect(p, -.007, .014, .002, 1.25, .011, .679, "fold", angle=.021)
    rect(p, 0, .006, 0, 1.24, .012, .67, "page", .002)
    # Two creases and a blind-embossed double rule.
    for s in [-1, 1]:
        rect(p, s * .204, -.0004, 0, .001, .001, .66, "fold")
        rect(p, 0, -.0004, s * .304, 1.17, .001, .002, "edge")
        rect(p, 0, -.0004, s * .297, 1.17, .001, .001, "fold")
    for i in range(6):
        rect(p, -.518 + .032 * i, -.001, .256, .024, .003, .024, "seal" if i % 2 else "navy", angle=pi / 4)
    # Corner mountings keep the sheet on the writing pad.
    for s in [-1, 1]:
        for t in [-1, 1]:
            tri = [(s * x, t * z) for x, z in [(.522, .37), (.652, .24), (.652, .37)]]
            sheet(p, tri[::s * t], .014, .02, "teal")
    made("letter", p)


def pen():
    p = Part("fountain")
    # Point at the local origin, pen pointing downwards on the blotter.
    p.add(*lathe([(.014, .078), (.017, .09), (.014, .129), (.022, .145), (.022, .438),
                  (.02, .482), (.016, .497), (.007, .501)], 16), "dark")
    for z, r in [(.077, .016), (.139, .021), (.163, .023), (.447, .022), (.479, .021)]:
        p.add(*lathe([(r, z), (r, z + .007)], 16), "wire")
    sheet(p, [(0, 0), (.019, .047), (.012, .081), (-.012, .081), (-.019, .047)], 0, .006, "wire")
    disc(p, 0, -.006, .052, .004, .001, "dark", 10)
    rect(p, 0, -.007, .028, .001, .001, .042, "dark")
    rect(p, 0, -.026, .41, .009, .01, .13, "wire", .002)
    made("pen", p)


def cat():
    # A ginger tabby built up in layers of card, all detail cut from the same side.
    p = Part("cutout")
    def paper(poly, layer, color):
        area = sum(a * d - b * c for (a, b), (c, d) in zip(poly, poly[1:] + poly[:1]))
        sheet(p, poly if area > 0 else poly[::-1], -.003 * layer, .003, color)

    def oval(x, z, w, h, layer, color, n=16):
        paper([(x + w * cos(i * 2 * pi/n), z + h * sin(i * 2 * pi/n)) for i in range(n)], layer, color)

    paper([(.05, -.19), (.155, -.192), (.193, -.169), (.204, -.137), (.194, -.11),
           (.169, -.106), (.154, -.085), (.159, -.062), (.18, -.053), (.221, -.067),
           (.249, -.103), (.254, -.148), (.239, -.193), (.197, -.227), (.151, -.24), (.052, -.24)], 0, "fox")
    for poly in [[(.183,-.176),(.214,-.183),(.231,-.21),(.211,-.222)],[(.202,-.126),(.251,-.111),(.253,-.139)],
                 [(.137,-.193),(.162,-.193),(.159,-.239)]]:
        paper(poly, 1, "stripe")
    paper([(-.119,-.23),(-.108,-.151),(-.098,-.048),(-.068,.035),(.058,.051),
           (.109,-.032),(.143,-.116),(.141,-.185),(.125,-.235)], 1, "fox")
    paper([(-.077,.01),(.035,.016),(.043,-.055),(.012,-.116),(-.028,-.15),(-.069,-.082)], 2, "pearl")
    for i in range(3):
        paper([(.095+i*.016,-.018-i*.043),(.056+i*.008,-.036-i*.043),(.109+i*.015,-.05-i*.043)], 2, "stripe")
    for s in [-1, 1]:
        oval(-.022 + .052 * s,-.223,.046,.021,3,"pearl")
        for k in [-1,1]:
            rect(p,-.022 + .052*s + k*.009,-.012,-.235,.002,.002,.014,"fold")
        paper([(s*.129,.088),(s*.136,.239),(s*.039,.181)],3,"fox")
        paper([(s*.117,.142),(s*.123,.209),(s*.069,.175)],4,"nose")
    oval(0,.09,.149,.109,5,"brow",24)
    for s in [-1,1]:
        paper([(s*.148,.098),(s*.103,.08),(s*.142,.065)],6,"stripe")
        paper([(s*.14,.059),(s*.112,.046),(s*.126,.037)],6,"stripe")
        paper([(s*.051,.19),(s*.028,.134),(s*.025,.195)],6,"stripe")
        oval(s*.059,.105,.033,.027,6,"pearl")
        oval(s*.056,.105,.018,.025,7,"pupil")
        oval(s*.056-.006,.115,.006,.006,8,"linen",9)
        oval(s*.028,.047,.039,.027,7,"pearl")
        for i in range(3):
            rect(p,s*.119,-.025,.053-i*.014,.113,.002,.003,"stripe",angle=s*(i-1)*.2)
    paper([(-.012,.198),(0,.151),(.012,.198)],6,"stripe")
    paper([(-.016,.07),(.016,.07),(0,.052)],8,"nose")
    rect(p,0,-.026,.046,.002,.002,.016,"stripe")
    for s in [-1,1]:
        rect(p,s*.012,-.026,.036,.026,.002,.003,"stripe",angle=-s*.13)
    made("cat", p)


def box():
    p = Part("case")
    rect(p, 0, .144, -.031, .635, .287, .337, "teal", .008)
    rect(p, 0, .144, .175, .661, .304, .077, "panel", .009)
    rect(p, 0, .144, .137, .665, .306, .011, "dark")
    for s in [-1, 1]:
        x = s * .228
        rect(p, x, .144, -.031, .048, .302, .335, "dark", .004)
        rect(p, x, .144, .176, .05, .314, .082, "teal", .004)
        for z in [-.161,.078,.179]:
            disc(p, x, -.014, z, .009, .004, "wire", 10)
        rect(p, s * .297, .144, -.188, .048, .304, .038, "rim", .005)
        rect(p, s * .293, .144, .193, .08, .318, .048, "wire", .004)
    rect(p, 0, -.012, .108, .081, .022, .12, "wire", .007)
    disc(p, 0, -.023, .09, .013, .006, "shade")
    rect(p, 0, -.028, .077, .009, .004, .021, "shade")
    made("box", p)


def watch():
    # Both hands pivot about the centre. One turn of the long hand advances the short one by 30 degrees.
    p = Part("dial")
    p.add(*lathe([(.148, 0), (.16, .009), (.16, .025), (.149, .031), (.133, .032), (.128, .026)], 40, True, False), "wire", FRONT)
    disc(p, 0, -.023, 0, .131, .004, "pearl", 40)
    for i in range(60):
        angle = i * pi / 30
        major = i % 5 == 0
        rect(p,.115*sin(angle),-.028,.115*cos(angle),.006 if major else .002,.002,
             .021 if major else .008,"navy",angle=angle)
    disc(p, 0, -.04, 0, .011, .006, "rim", 12)
    p.add(*lathe([(.012, .155), (.012, .166), (.023, .171), (.023, .19), (.012, .193)], 12), "rim", center(0,-.015,0))
    p.add(*tube([(.038*cos(i*pi/12),-.015,.193+.038*sin(i*pi/12)) for i in range(24)],.005,6,True),"wire")
    hands = []
    for name, y, r, w, color in [("minute",-.037,.107,.007,"seal"),("hour",-.032,.073,.011,"navy")]:
        hand = Part(name)
        sheet(hand,[(-w,-.019),(w,-.019),(w,r*.72),(0,r),(-w,r*.72)],y,.003,color)
        hands.append(hand)
    made("watch", p, *hands)


def sign():
    p = Part("marquee")
    rect(p, 0, .018, 0, .82, .036, .29, "navy", .009)
    rect(p, 0, -.003, 0, .78, .009, .25, "page", .003)
    bezel(p, -.009, .801, .27, .012, .008, .012, "wire")
    for s in [-1, 1]:
        x = .317 * s
        rect(p, x, .019, -.16, .022, .028, .076, "brown")
        rect(p, x, .019, -.194, .087, .19, .022, "darkwood", .004)
        for t in [-1, 1]:
            disc(p, .359 * s, -.008, .098 * t, .009, .003, "rim", 12)
    made("sign", p)


models = [sign, monitor, microscope, biprism, slate, letter, pen, cat, box, watch]
for key in sys.argv[sys.argv.index("--") + 2:]:
    kit.fresh()
    next(model for model in models if model.__name__ == key)()
