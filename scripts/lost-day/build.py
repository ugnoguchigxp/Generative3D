"""Tabletop models for the lost day of the Victoria. Z up, the viewer at -Y. Run through make.ts."""
import os
import sys
from math import cos, pi, radians, sin
from random import Random

from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../stage-props"))
import kit
from kit import Part, ball, block, lathe, rings, tube
from measuring import move, turned

colors = {
    "abyss": "17303b", "slate": "33505b", "sea": "3b6f7b", "wave": "6fa3a6", "foam": "e9ecdf",
    "timber": "7a5340", "timber-deep": "523a30", "deck": "b48f68", "wale": "3f2f2a", "ochre": "a8713f",
    "canvas": "ecdfc0", "canvas-shade": "cdbb95", "rope": "9b8263", "pennant": "b0604a",
    "brass": "c8a05c", "brass-deep": "8d6a3e", "honey": "f2d190", "sand": "dcb878",
    "leather": "8f4b3e", "leather-deep": "6b372f", "indigo": "45617a", "indigo-deep": "31475a",
    "page": "f0e2c2", "page-edge": "cdb88f", "ink": "33424b", "quill": "f4ead2",
    "rock": "87745f", "rock-deep": "645648", "turf": "95a06d", "turf-deep": "6e8159", "beach": "d9c08e",
    "plaster": "ecd9b4", "roof": "b9694b", "roof-deep": "94503c", "door": "4a3830",
    "tower-pale": "d9a284",
    "skin": "c89673", "robe": "3b444e", "robe-fold": "56616b", "wine": "7d3f44", "wine-fold": "9a5a59",
    "hair": "b5ab9b", "beard": "5a463b", "linen": "d8c9a8", "tunic": "6c8189", "tunic-warm": "a27a58",
    "crust": "8c5a3a", "crumb": "edcb7c", "crumb-side": "e2b965", "tray": "6d5040",
    "metal": "c6ced0", "metal-shade": "95a4aa", "window": "3a5361", "engine": "6e7f88",
}
kit.STUFFS.update({k: (tuple(c / 255 for c in bytes.fromhex(v)), 0) for k, v in colors.items()})

def box(p, at, size, paint, bevel=0, spin=0):
    if spin:
        p.add(*block(size, (0, 0, 0), bevel), paint, move(*at) @ turned(spin))
    else:
        p.add(*block(size, at, bevel), paint)


def round_at(p, at, profile, paint, sides=12, to=None):
    p.add(*lathe(profile, sides), paint, move(*at) @ to if to else move(*at))


def finish(name, *parts, far=.07):
    objects = [p.built(38) for p in parts]
    kit.opened(objects, far=far, least=.7, steps=4)
    kit.mixed(objects)
    kit.told(name, objects, name)


def bell():
    """A bell between two posts. The bell swings about its axle, 1.04 over the foot."""
    frame, swing = Part("frame"), Part("bell")
    box(frame, (0, 0, .035), (1.02, .4, .07), "timber-deep", .012)
    for x in (-.41, .41):
        box(frame, (x, 0, .58), (.075, .11, 1.05), "timber")
        box(frame, (x, 0, .13), (.12, .24, .1), "timber-deep")
    box(frame, (0, 0, 1.13), (1.0, .13, .085), "timber", .012)
    for x in (-.41, .41):
        round_at(frame, (x, 0, 1.17), [(.045, 0), (.05, .03), (.012, .08)], "brass-deep", 6)
    round_at(swing, (0, 0, .4), [(.265, 0), (.272, .03), (.222, .09), (.176, .22), (.158, .4), (.132, .5), (.05, .55)], "brass", 16)
    round_at(swing, (0, 0, .4), [(.275, .008), (.283, .024), (.272, .044)], "honey", 16)
    round_at(swing, (0, 0, .4), [(.166, .36), (.172, .375), (.164, .39)], "honey", 16)
    box(swing, (0, 0, 1.0), (.1, .06, .11), "brass-deep")
    swing.add(*tube([(0, 0, .78), (0, 0, .4)], .016, 5), "wale")
    swing.add(*ball(.052, (0, 0, .375), n=8, m=5), "wale")
    finish("bell", frame, swing)


def rack():
    """A rail with five pegs, .94 apart from the left, and one plaque that hangs from a peg."""
    rail, plaque = Part("rail"), Part("plaque")
    box(rail, (1.88, .05, 0), (4.86, .1, .1), "timber", .016)
    box(rail, (1.88, -.006, .034), (4.8, .012, .012), "ochre")
    for x in (-.52, 4.28):
        round_at(rail, (x, .05, -.075), [(.03, 0), (.085, .03), (.085, .12), (.03, .15)], "brass-deep", 8)
    for i in range(5):
        round_at(rail, (.94 * i, -.012, 0), [(.026, 0), (.026, .1), (.04, .11), (.04, .135)], "brass", 7, turned(90, "X"))
    plaque.add(*tube([(-.17, -.07, -.2), (0, -.07, .035), (.17, -.07, -.2)], .013, 4), "rope")
    # The front face, a little sunk, carries the day.
    outline = kit.rounded(.8, .86, .09, 3)
    for y0, y1, grow, paint in ((-.045, -.115, 0, "deck"), (-.115, -.122, -.055, "page")):
        n = len(outline)
        at = [(x * (1 + grow), y, z * (1 + grow) - .62) for y in (y0, y1) for x, z in outline]
        plaque.add(at, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n, 2 * n)), tuple(reversed(range(n)))], paint)
    finish("rack", rail, plaque)


def castella():
    """A sponge cake in slices. One slice is one unit long; the film stretches it."""
    tray, piece = Part("tray"), Part("slice")
    box(tray, (2, 0, -.05), (4.36, 1.0, .06), "tray", .015)
    box(tray, (2, 0, -.02), (4.26, .9, .03), "timber", .01)
    for y in (-.47, .47):
        box(tray, (2, y, 0), (4.36, .05, .07), "tray", .012)
    box(piece, (.5, 0, .3), (1, .72, .5), "crumb", .0)
    box(piece, (.5, 0, .03), (1, .72, .06), "crust", .012)
    box(piece, (.5, 0, .585), (1, .73, .09), "crust", .024)
    rng = Random(4)
    for i in range(11):
        box(piece, (rng.uniform(.08, .92), -.361, rng.uniform(.11, .5)), (rng.uniform(.02, .05), .004, .014), "crumb-side")
    finish("castella", tray, piece)


def jet():
    """Nose at +x."""
    p = Part("jet")
    p.add(*lathe([(.012, -.92), (.05, -.8), (.105, -.5), (.12, -.2), (.12, .5), (.1, .7), (.06, .84), (.015, .9)], 12), "metal",
          turned(90, "Y"))
    for s in (-1, 1):
        def wing(x0, y0, x1, y1, deep0, deep1, z0, z1, thick, paint):
            rows = [[(x0 + deep0 / 2, s * y0, z0), (x0, s * y0, z0 + thick), (x0 - deep0 / 2, s * y0, z0), (x0, s * y0, z0 - thick / 2)],
                    [(x1 + deep1 / 2, s * y1, z1), (x1, s * y1, z1 + thick / 3), (x1 - deep1 / 2, s * y1, z1), (x1, s * y1, z1 - thick / 5)]]
            p.add(*rings(rows if s > 0 else rows[::-1]), paint)
        wing(.12, .07, -.3, .96, .46, .13, -.045, .06, .026, "metal-shade")
        wing(-.72, .03, -.88, .33, .22, .09, .03, .06, .014, "metal-shade")
        p.add(*lathe([(.03, -.13), (.056, -.06), (.06, .1), (.045, .13)], 8), "engine", move(.12, s * .35, -.08) @ turned(90, "Y"))
        for i in range(15):
            box(p, (.62 - i * .072, s * .114, .042), (.03, .012, .026), "window")
    p.add([(-.6, -.012, .09), (-.6, .012, .09), (-.93, .012, .05), (-.93, -.012, .05), (-.88, -.008, .4), (-.88, .008, .4), (-1.0, .008, .4), (-1.0, -.008, .4)],
          [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], "pennant")
    box(p, (.79, 0, .055), (.07, .11, .034), "window", .008)
    finish("jet", p)


def logbook():
    """An open book, its spine along y. One leaf turns about the spine. Two covers: the diary's and the pilot's."""
    red, blue, pages, leaf, quill = Part("red"), Part("blue"), Part("pages"), Part("leaf"), Part("quill")
    for p, cloth, deep in ((red, "leather", "leather-deep"), (blue, "indigo", "indigo-deep")):
        for s in (-1, 1):
            box(p, (s * .475, 0, .018), (.93, 1.3, .036), cloth, .01)
            for t in (-1, 1):
                box(p, (s * .9, t * .6, .022), (.09, .09, .04), "brass", .008)
        box(p, (0, 0, .02), (.09, 1.3, .04), deep, .01)
    for s in (-1, 1):
        for i in range(4):
            box(pages, (s * (.452 - .006 * i), 0, .048 + .016 * i), (.86 - .012 * i, 1.2 - .008 * i, .014), "page" if i % 2 else "page-edge")
    box(pages, (0, 0, .066), (.03, 1.19, .05), "page-edge")
    pages.add(*tube([(.05, .6, .1), (.06, -.2, .108), (.07, -.62, .1), (.09, -.76, .02)], [.011] * 4, 4), "pennant")
    leaf.add([(0, -.59, .106), (.42, -.59, .118), (.845, -.59, .107), (.845, .59, .107), (.42, .59, .118), (0, .59, .106)],
             [(0, 1, 4, 5), (1, 2, 3, 4)], "page")
    def shaft(t):
        return Vector((.3 * t + .1 * t * t, .5 * t, .75 * t + .05 * t * t))
    quill.add(*tube([shaft(i / 8) for i in range(9)], [.003, .012, .012, .011, .01, .009, .007, .005, .002]), "ochre")
    for s in (-1, 1):
        for i in range(9):
            t = .3 + .072 * i
            def tip(t):
                wide = sin((min(t, .98) - .26) * pi / .74) * (.1 if s > 0 else .075)
                return shaft(t) + Vector((s * wide, -s * wide * .3, wide * .15))
            quill.add([shaft(t - .07), shaft(t), tip(t + .06), tip(t - .005)], [(0, 1, 2, 3)], "quill" if s > 0 else "canvas-shade")
    finish("logbook", red, blue, pages, leaf, quill)


def astrolabe():
    """A mariner's astrolabe hung from a cord: a heavy ring, open so that the wind goes through. The rule turns in its middle."""
    ring, rule = Part("ring"), Part("rule")
    n = 40
    def hoop(outer, inner, y0, y1, paint):
        at = [(r * sin(2 * pi * i / n), y, r * cos(2 * pi * i / n)) for r, y in ((outer, y0), (inner, y0), (inner, y1), (outer, y1)) for i in range(n)]
        ring.add(at, [(k * n + i, ((k + 1) % 4) * n + i, ((k + 1) % 4) * n + (i + 1) % n, k * n + (i + 1) % n) for k in range(4) for i in range(n)], paint)
    hoop(.5, .385, -.035, .035, "brass")
    hoop(.505, .492, -.04, .04, "honey")
    hoop(.392, .38, -.04, .04, "brass-deep")
    box(ring, (0, 0, 0), (.8, .05, .062), "brass")
    box(ring, (0, 0, .2), (.062, .05, .4), "brass")
    ring.add([(-.24, -.03, -.32), (.24, -.03, -.32), (.05, -.03, -.03), (-.05, -.03, -.03), (-.24, .03, -.32), (.24, .03, -.32), (.05, .03, -.03), (-.05, .03, -.03)],
             [(0, 1, 2, 3), (7, 6, 5, 4), (0, 3, 7, 4), (1, 5, 6, 2)], "brass-deep")
    for i in range(37):
        a = radians(-90 + i * 5)
        far = .487 if i % 2 else .489
        near = .456 if i % 2 else .43
        out, side = Vector((sin(a), 0, cos(a))), Vector((cos(a), 0, -sin(a))) * .0035
        ring.add([out * near - side + Vector((0, -.037, 0)), out * near + side + Vector((0, -.037, 0)), out * far + side + Vector((0, -.037, 0)), out * far - side + Vector((0, -.037, 0))],
                 [(3, 2, 1, 0)], "wale")
    ring.add(*tube([(.05 * sin(2 * pi * i / 12), 0, .545 + .055 * cos(2 * pi * i / 12)) for i in range(12)], .013, 5, True), "brass-deep")
    ring.add(*tube([(0, 0, .59), (.004, 0, .8), (-.004, 0, 1.06)], .009, 5), "rope")
    box(rule, (0, -.06, 0), (.92, .016, .05), "honey", .004)
    for x in (-.46, .46):
        rule.add([(x - .05, -.068, -.025), (x + .05, -.068, -.025), (x, -.068, .035 if x > 0 else -.03), (x, -.052, 0)], [(0, 1, 2), (0, 2, 3), (1, 3, 2), (0, 3, 1)], "honey")
    for x in (-.29, .29):
        box(rule, (x, -.1, 0), (.02, .075, .1), "brass-deep")
    round_at(rule, (0, -.05, 0), [(.05, 0), (.05, .025), (.02, .05)], "brass-deep", 10, turned(90, "X"))
    finish("astrolabe", ring, rule)


def person(p, at, face, tall, coat, fold, head="cap", hat="beard", beard=None, long=True, load=None, seated=False):
    """A token figure without a likeness. `face`: degrees it is turned from the viewer towards +x."""
    first = len(p.places)
    s = tall
    if long:
        round_at(p, (0, 0, 0), [(.17 * s, 0), (.15 * s, .1 * s), (.1 * s, .42 * s), (.135 * s, .57 * s), (.075 * s, .64 * s)], coat, 9)
    else:
        for d in () if seated else (-1, 1):
            round_at(p, (d * .06 * s, 0, 0), [(.042 * s, 0), (.036 * s, .12 * s), (.058 * s, .32 * s)], "linen", 6)
            box(p, (d * .06 * s, -.03 * s, .02 * s), (.07 * s, .14 * s, .04 * s), "skin")
        round_at(p, (0, 0, 0), [(.135 * s, .26 * s), (.1 * s, .42 * s), (.13 * s, .57 * s), (.07 * s, .64 * s)], coat, 9)
        round_at(p, (0, 0, .4 * s), [(.107 * s, 0), (.107 * s, .03 * s)], "wale", 9)
    for d in (-1, 1):
        p.add(*tube([(d * .115 * s, 0, .56 * s), (d * .16 * s, -.03 * s, .44 * s), (d * .1 * s, -.13 * s, .4 * s)], [.052 * s, .046 * s, .04 * s], 6), fold)
        p.add(*ball(.034 * s, (d * .09 * s, -.15 * s, .4 * s), n=6, m=4), "skin")
    p.add(*ball(.088 * s, (0, 0, .73 * s), (.95, .98, 1.12), 9, 6), "skin")
    p.add(*ball(.02 * s, (0, -.088 * s, .72 * s), n=5, m=3), "skin")
    if beard:
        p.add(*ball(.07 * s, (0, -.035 * s, .67 * s), (.95, .85, .8), 7, 4), beard)
    if head == "cap":
        round_at(p, (0, 0, .755 * s), [(.095 * s, 0), (.108 * s, .035 * s), (.1 * s, .07 * s), (.02 * s, .085 * s)], hat, 9)
    elif head == "scarf":
        p.add(*ball(.096 * s, (0, .012 * s, .765 * s), (1, 1.02, .8), 8, 5), hat)
        p.add(*ball(.03 * s, (0, .1 * s, .73 * s), (1, 1, 1.5), 5, 4), hat)
    elif head == "hair":
        p.add(*ball(.098 * s, (0, .02 * s, .76 * s), (1, 1, .85), 8, 5), hat)
    if load:
        box(p, (0, -.17 * s, .43 * s), (.2 * s, .05 * s, .15 * s), load, .008)
    turn = move(*at) @ turned(face)
    for i in range(first, len(p.places)):
        p.places[i] = turn @ p.places[i]


def court():
    """The scholar at his desk and the ambassador. Token figures, not portraits."""
    floor, desk, scholar, envoy = Part("floor"), Part("desk"), Part("scholar"), Part("envoy")
    box(floor, (0, 0, .035), (3.1, 1.22, .07), "abyss", .02)
    box(floor, (0, 0, .085), (3.04, 1.16, .03), "sand")
    box(floor, (0, 0, .115), (3.0, 1.12, .04), "deck")
    for i in range(1, 6):
        box(floor, (-1.5 + i * .5, 0, .136), (.012, 1.1, .004), "timber")
    # (The scholar stands behind the desk's left end.)
    box(desk, (-.62, -.04, .5), (.86, .5, .05), "timber", .01)
    for x in (-.98, -.26):
        for y in (-.23, .15):
            box(desk, (x, y, .3), (.055, .055, .36), "timber-deep")
    # (A front board: whoever stands behind the desk is not seen below it.)
    box(desk, (-.62, -.25, .305), (.7, .02, .34), "timber-deep")
    for i, (x, y, spin) in enumerate(((-.8, -.06, 8), (-.76, -.03, -5))):
        box(desk, (x, y, .532 + i * .012), (.24, .3, .012), "page" if i else "page-edge", 0, spin)
    round_at(desk, (-.38, .04, .525), [(.06, 0), (.06, .015), (.018, .03), (.018, .1)], "brass", 8)
    round_at(desk, (-.38, .04, .625), [(.022, 0), (.02, .16), (.004, .18)], "canvas", 7)
    desk.add(*ball(.02, (-.38, .04, .83), (1, 1, 1.9), 6, 4), "honey")
    person(scholar, (-1.18, .02, .135), 62, .98, "robe", "robe-fold", "cap", "robe", None, True)
    person(envoy, (-.62, .34, .135), 12, 1.0, "wine", "wine-fold", "cap", "wine", "beard", True)
    finish("court", floor, desk, scholar, envoy)


def crew():
    """Three of those who came back, on the scholar's floor; each can step forward. Token figures, not portraits."""
    crew = [Part(f"crew-{i}") for i in range(3)]
    person(crew[0], (.4, .1, .135), -68, .93, "tunic", "tunic", "scarf", "pennant", "beard", False)
    person(crew[1], (.82, .3, .135), -58, 1.0, "tunic-warm", "linen", "hair", "beard", None, False, "leather")
    person(crew[2], (1.24, -.1, .135), -74, .97, "robe-fold", "tunic", "cap", "indigo", "hair", False)
    finish("crew", *crew)


def prayerbook():
    """The book of the day's prayers, shut, on its stand."""
    prayer = Part("prayer")
    lean = turned(-14, "X")
    def put(at, size, paint, bevel=0):
        prayer.add(*block(size, at, bevel), paint, lean)
    put((0, 0, .42), (.62, .2, .82), "page-edge")
    for y in (-.115, .115):
        put((0, y, .42), (.68, .035, .88), "leather", .01)
    put((-.335, 0, .42), (.045, .25, .88), "leather-deep", .012)
    for z in (.2, .42, .64):
        put((-.36, 0, z), (.02, .25, .035), "brass-deep")
    for z in (.24, .62):
        put((.335, 0, z), (.035, .27, .07), "brass", .008)
        put((.29, -.138, z), (.12, .014, .06), "brass")
    for x, z in ((-.25, .08), (.26, .08), (-.25, .77), (.26, .77)):
        put((x, -.138, z), (.09, .012, .09), "brass-deep")
    for size in ((.05, .014, .3), (.2, .014, .05)):
        put((0, -.139, .47 if size[2] < .1 else .43), size, "honey")
    prayer.add(*tube([(.1, .0, .05), (.12, -.02, -.02), (.15, -.12, -.05)], .013, 4), "pennant", lean)
    box(prayer, (0, .04, -.05), (.95, .62, .06), "timber", .012)
    finish("prayerbook", prayer)


def hull(p, rows, paint, inside, n=9):
    """A hull through its frames: rows of (x, half its beam, sheer, keel)."""
    loops = []
    for x, b, top, keel in rows:
        loop = []
        for i in range(n):
            a = pi * i / (n - 1)
            y, z = -b * cos(a), sin(a) ** .72
            loop.append((x, y, top - (top - keel) * z))
        loops.append(loop)
    places, faces = rings(loops)
    # The strake over the open side is the deck.
    deck = [f for f in faces if len(f) == 4 and {i % n for i in f} == {0, n - 1}]
    p.add(places, [f for f in faces if f not in deck], paint)
    p.add(places, deck, inside)


def sail(p, at, wide, high, belly, brace, paint="canvas", taper=.86, n=5, m=5):
    """A square sail full of wind, its yard over it; it draws towards -x. `brace`: degrees its yard is swung round the mast."""
    turn = move(*at) @ turned(brace)
    grid = []
    for j in range(m + 1):
        v = j / m
        w = wide * (taper + (1 - taper) * v) / 2
        for i in range(n + 1):
            u = 2 * i / n - 1
            grid.append((-belly * (1 - u * u * .8) * sin(pi * (.12 + .8 * v)), u * w, -high * v))
    for k, tone in enumerate((paint, "canvas-shade")):
        faces = [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(m) for i in range(n)
                 if (j == m - 1) == bool(k)]
        p.add(grid, faces, tone, turn)
    p.add(*tube([(0, -wide * .5, .012), (0, 0, .02), (0, wide * .5, .012)], [.011, .02, .011], 5), "timber-deep", turn)


def victoria():
    """A small carrack, bow at -x: high castles, two square-rigged masts and a slanting sail aft. The foremast is a part of its own,
    as is the same mast after it was sprung."""
    body, canvas, fore, jury = Part("hull"), Part("sails"), Part("foremast"), Part("jury")
    hull(body, [(-.84, .02, .5, .4), (-.72, .11, .46, .2), (-.5, .2, .41, .06), (-.18, .245, .37, .01), (.18, .25, .37, .01),
                (.48, .22, .43, .05), (.72, .18, .52, .16)], "timber", "deck")
    for lift, paint in ((.0, "wale"), (-.1, "ochre"), (-.19, "wale")):
        for s in (-1, 1):
            body.add(*tube([(-.8, s * .05, .47 + lift * .5), (-.62, s * .172, .435 + lift * .8), (-.4, s * .232, .4 + lift), (0, s * .262, .372 + lift), (.35, s * .25, .4 + lift), (.72, s * .186, .515 + lift)],
                           .013, 4), paint)
    # Castles: the bow's leans out over the sea; the stern's is in two steps.
    body.add(*rings([[(-1.0, -.03, .53), (-.5, -.2, .5), (-.5, .2, .5), (-1.0, .03, .53)], [(-1.05, -.045, .66), (-.5, -.215, .62), (-.5, .215, .62), (-1.05, .045, .66)]]), "ochre")
    box(body, (.5, 0, .56), (.5, .42, .2), "timber", .012)
    box(body, (.5, 0, .665), (.54, .46, .03), "ochre")
    box(body, (.63, 0, .74), (.26, .37, .14), "timber", .01)
    box(body, (.63, 0, .815), (.31, .41, .026), "ochre")
    for s in (-1, 1):
        for x in (.33, .47, .61):
            box(body, (x, s * .212, .565), (.05, .012, .07), "door")
        for x in (-.28, -.1, .08):
            box(body, (x, s * .256, .3), (.052, .016, .05), "door")
        body.add(*tube([(-.46, s * .2, .47), (-.12, s * .245, .45), (.22, s * .245, .46)], .011, 4), "wale")
    body.add(*tube([(-.9, 0, .62), (-1.34, 0, .9)], [.026, .012], 6), "timber-deep")
    box(body, (.74, 0, .3), (.045, .03, .42), "timber-deep")
    # Masts, tops and shrouds.
    body.add(*tube([(0, 0, .3), (0, 0, 1.68)], [.032, .016], 6), "timber-deep")
    round_at(body, (0, 0, 1.27), [(.045, 0), (.085, .05), (.085, .08)], "ochre", 8)
    body.add(*tube([(.56, 0, .75), (.57, 0, 1.36)], [.022, .011], 6), "timber-deep")
    for s in (-1, 1):
        for x in (-.02, .1, .2):
            body.add(*tube([(x, s * .245, .42), (.0, s * .02, 1.28)], .0055, 3), "rope")
        for h in (.62, .82, 1.02):
            t = (h - .42) / .86
            body.add(*tube([(-.02 * (1 - t), s * (.245 - .225 * t), h), (.2 * (1 - t), s * (.245 - .225 * t), h)], .004, 3), "rope")
    canvas_brace = 34
    sail(canvas, (-.045, 0, 1.2), .92, .66, .2, canvas_brace, n=6)
    sail(canvas, (-.04, 0, 1.57), .46, .25, .08, canvas_brace, n=4, m=3)
    canvas.add([(.4, -.05, .98), (.78, -.03, 1.46), (.92, -.03, .92), (.68, -.13, 1.12)], [(0, 3, 1), (0, 2, 3), (1, 3, 2)], "canvas")
    canvas.add(*tube([(.33, -.02, .9), (.82, -.02, 1.52)], .012, 5), "timber-deep")
    for at, long in (((0, 0, 1.68), .3), ((.57, 0, 1.36), .18)):
        canvas.add([(at[0], 0, at[2]), (at[0], 0, at[2] - .07), (at[0] - long, -.05, at[2] - .015), (at[0] - long * .55, .03, at[2] - .03)], [(0, 1, 3), (1, 2, 3), (2, 0, 3)], "pennant")
    fore.add(*tube([(-.56, 0, .5), (-.57, 0, 1.36)], [.026, .013], 6), "timber-deep")
    sail(fore, (-.6, 0, 1.18), .62, .46, .14, canvas_brace, n=5)
    fore.add([(-.57, 0, 1.36), (-.57, 0, 1.3), (-.78, -.04, 1.34), (-.7, .02, 1.33)], [(0, 1, 3), (1, 2, 3), (2, 0, 3)], "pennant")
    for s in (-1, 1):
        fore.add(*tube([(-.46, s * .19, .62), (-.565, s * .015, 1.2)], .0055, 3), "rope")
    # The mast was sprung, not lost: here it stands with a splint lashed to it and carries less sail.
    jury.add(*tube([(-.56, 0, .5), (-.57, 0, 1.36)], [.026, .013], 6), "timber-deep")
    jury.add(*tube([(-.54, -.03, .6), (-.548, -.024, 1.02)], [.016, .013], 6), "ochre")
    for z in (.68, .8, .92):
        round_at(jury, (-.556, -.008, z), [(.046, 0), (.046, .022)], "rope", 7)
    sail(jury, (-.6, 0, 1.18), .5, .3, .08, canvas_brace, "canvas-shade", n=4, m=3)
    finish("victoria", body, canvas, fore, jury)


def boat():
    """The ship's boat with two at the oars, bow at -x. The sacks of rice are a part of their own."""
    p, sacks, rowers = Part("boat"), Part("sacks"), Part("rowers")
    hull(p, [(-.6, .02, .22, .15), (-.44, .13, .19, .05), (-.1, .19, .165, .01), (.25, .185, .165, .01), (.52, .12, .19, .05)], "timber", "timber-deep", 7)
    for s in (-1, 1):
        p.add(*tube([(-.6, 0, .225), (-.44, s * .135, .195), (-.1, s * .195, .17), (.25, s * .19, .17), (.52, s * .122, .195)], .013, 4), "ochre")
    for x in (-.24, .16):
        box(p, (x, 0, .165), (.07, .36, .02), "deck")
    for x, coat, hat in ((-.2, "tunic", "pennant"), (.2, "tunic-warm", "beard")):
        person(rowers, (x, 0, .01), 90, .62, coat, coat, "scarf", hat, "beard" if x < 0 else None, False, None, True)
        for s in (-1, 1):
            p.add(*tube([(x + .1, s * .09, .24), (x + .06, s * .46, .05)], .009, 4), "deck")
            box(p, (x + .055, s * .49, .036), (.05, .12, .012), "deck", 0, 0)
    for x, y, z in ((-.42, .02, .17), (.0, -.07, .17), (.0, .08, .17), (.38, -.04, .17), (.4, .07, .19), (-.02, 0, .27)):
        sacks.add(*ball(.075, (x, y, z + .02), (1.05, .8, .9), 8, 5), "canvas")
        round_at(sacks, (x, y, z + .075), [(.026, 0), (.016, .02), (.032, .045)], "canvas-shade", 6)
    finish("boat", p, sacks, rowers)


def tray(p, wide, deep, n=32):
    def loop(k, z):
        return [(wide * k * cos(2 * pi * i / n), deep * k * sin(2 * pi * i / n), z) for i in range(n)]
    p.add(*rings([loop(.97, 0), loop(1, .03), loop(1, .09)], True, False), "abyss")
    p.add(*rings([loop(1, .09), loop(1.005, .1), loop(.985, .115)], False, False), "sand")
    p.add(*rings([loop(.985, .115), loop(.5, .116)], False, True), "sea")
    rng = Random(1522)
    for _ in range(26):
        a, r = rng.uniform(0, 2 * pi), rng.uniform(.18, .9)
        x, y, w = wide * r * cos(a), deep * r * sin(a), rng.uniform(.07, .17)
        p.add([(x - w, y, .119), (x, y - .017, .119), (x + w, y, .119), (x, y + .006, .119)], [(0, 1, 2, 3)], "wave")


def house(p, x, y, z, w, d, h, roof="roof", spin=0):
    to = move(x, y, z) @ turned(spin)
    p.add(*block((w, d, h), (0, 0, h / 2)), "plaster", to)
    p.add([(-w * .56, -d * .6, h), (w * .56, -d * .6, h), (w * .56, d * .6, h), (-w * .56, d * .6, h), (-w * .56, 0, h + d * .42), (w * .56, 0, h + d * .42)],
          [(0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5), (3, 2, 1, 0)], roof, to)
    p.add(*block((w * .2, .01, h * .5), (-w * .2, -d / 2 - .004, h * .25)), "door", to)
    p.add(*block((w * .17, .01, h * .24), (w * .22, -d / 2 - .004, h * .6)), "door", to)


def shrub(p, x, y, z, s):
    p.add(*ball(s, (x, y, z + s * .7), (1, 1, .82), 6, 4), "turf-deep")


def rocky(p, layers, rng, x0, y0, n=20):
    loops = []
    for z, w, d, x, y in layers[0]:
        loops.append([(x0 + x + w * cos(2 * pi * i / n) * (1 + rng.uniform(-.07, .07)), y0 + y + d * sin(2 * pi * i / n) * (1 + rng.uniform(-.07, .07)), z) for i in range(n)])
    for k, paint in enumerate(layers[1]):
        p.add(*rings(loops[k:k + 2], False, k == len(layers[1]) - 1), paint)


def harbor():
    """The sea on its tray, and the island on its right side, with a landing."""
    sea, isle = Part("sea"), Part("isle")
    tray(sea, 1.95, 1.02)
    rng = Random(9)
    rocky(isle, ([(.11, .74, .56, 0, 0), (.135, .7, .52, 0, 0), (.2, .62, .46, .02, .02), (.3, .57, .42, .04, .05), (.33, .5, .36, .06, .08), (.5, .4, .27, .12, .14), (.72, .28, .17, .18, .18), (.9, .13, .09, .22, .2), (.95, .05, .04, .22, .2)],
                 ["foam", "beach", "rock", "turf", "rock", "turf-deep", "rock-deep", "turf-deep"]), rng, 1.0, .1)
    for x, y, w, h, roof, spin in ((.7, -.12, .2, .15, "roof", 8), (.93, -.17, .22, .17, "roof-deep", -4), (1.17, -.13, .19, .14, "roof", 12), (.82, .06, .18, .16, "roof", -8), (1.36, .0, .17, .14, "roof-deep", 5)):
        house(isle, x, y, .3, w, .15, h, roof, spin)
    for x, y, s in ((.56, .02, .05), (1.05, -.02, .045), (1.3, -.17, .05), (1.44, .12, .05), (.66, .2, .055)):
        shrub(isle, x, y, .3, s)
    for i in range(7):
        box(isle, (.36 - i * .065, -.2, .165), (.056, .17, .018), "deck" if i % 2 else "ochre")
    for x in (.3, .1, -.04):
        for y in (-.275, -.125):
            round_at(isle, (x, y, .1), [(.012, 0), (.012, .1)], "timber-deep", 5)
    for i in range(4):
        box(isle, (.44 + i * .045, -.19 + i * .012, .15 + i * .042), (.05, .16, .04), "rock")
    finish("harbor", sea, isle)


def quay():
    """The port in Spain: a quay to the right of the sea's tray, with houses and a crane."""
    p = Part("quay")
    p.add(*rings([[(.28, -.78, .1), (1.7, -.5, .1), (1.72, .5, .1), (.3, .82, .1)], [(.3, -.74, .29), (1.66, -.47, .29), (1.68, .47, .29), (.32, .78, .29)]]), "rock")
    p.add([(.3, -.74, .293), (1.66, -.47, .293), (1.68, .47, .293), (.32, .78, .293)], [(0, 1, 2, 3)], "beach")
    for i in range(6):
        y = -.62 + i * .25
        round_at(p, (.36, y, .29), [(.026, 0), (.022, .06), (.034, .08)], "wale", 6)
        box(p, (.285, y + .1, .19), (.02, .2, .012), "rock-deep")
    for x, y, w, h, roof, spin in ((.86, .42, .3, .3, "roof", -4), (1.2, .34, .27, .38, "roof-deep", 3), (1.48, .22, .25, .28, "roof", -6), (.62, .55, .23, .24, "roof-deep", 5), (1.32, -.12, .24, .22, "roof", 10)):
        house(p, x, y, .29, w, .22, h, roof, spin)
    # A church tower over the roofs, no particular one.
    box(p, (1.02, .56, .62), (.2, .2, .68), "plaster")
    box(p, (1.02, .56, .97), (.24, .24, .03), "tower-pale")
    round_at(p, (1.02, .56, .98), [(.15, 0), (.01, .24)], "roof-deep", 4, turned(45))
    for x in (.98, 1.06):
        box(p, (x, .455, .84), (.045, .02, .12), "door")
    # Crane, barrels and bales on the quay.
    p.add(*tube([(.58, -.22, .29), (.58, -.22, .74)], .028, 6), "timber")
    p.add(*tube([(.72, -.22, .62), (.58, -.22, .74), (.2, -.22, .86)], .02, 5), "timber-deep")
    p.add(*tube([(.21, -.22, .855), (.21, -.22, .56)], .006, 3), "rope")
    box(p, (.21, -.22, .52), (.11, .1, .09), "canvas-shade", .012)
    for x, y in ((.78, -.4), (.91, -.36), (.84, -.27)):
        round_at(p, (x, y, .29), [(.048, 0), (.06, .06), (.048, .125)], "ochre", 8)
    for x, y in ((1.1, -.38), (1.24, -.36)):
        box(p, (x, y, .345), (.12, .11, .1), "linen", .012)
    finish("quay", p)


models = {f.__name__: f for f in (bell, rack, castella, jet, logbook, astrolabe, court, crew, prayerbook, victoria, boat, harbor, quay)}
for name in sys.argv[sys.argv.index("--") + 2:]:
    kit.fresh()
    models[name]()
