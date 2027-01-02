"""Shop goods and fittings, in metres. Called by make.ts through the workshop."""
import json
import math
import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "megacity"))
from kit import Mesh, Stuff, ink, shade, dump, openness

wood = ink(173, 122, 78, stuff=Stuff.WOOD_UP)
bamboo = ink(107, 81, 48, stuff=Stuff.WOOD)
twine = ink(137, 97, 54)
black = ink(55, 42, 35)
washi = ink(234, 218, 179)


def paper(m, far):
    if far:
        m.box((-.24, 0, -.16), (.24, .19, .16), washi)
        return
    for i in range(10):
        y = i * .018
        x = .237 - (i * 7 % 4) * .002
        m.slab((-x, y, -.16), (x, y + .018, .16), shade(washi, .83 + .05 * (i % 4)),
               .009, steps=2, edge=.002)
    for x in (-.129, .129):
        for a in (-.003, .003):
            m.tube([(x+a, .004, -.158), (x+a, .004, -.164), (x+a, .174, -.164),
                    (x+a, .184, -.154), (x+a, .184, .154), (x+a, .174, .164),
                    (x+a, .004, .164), (x+a, .004, .158)], .0035, 6, twine)
        m.tube([(x-.034, .185, .13), (x, .189, .09), (x+.025, .185, .15)], .004, 6, twine)


def silk(m, far):
    for x, y, color in [(-.14, .093, (68, 103, 122)), (.14, .093, (151, 72, 55)),
                                       (0, .093, (207, 169, 93)), (-.07, .248, (104, 82, 106)),
                                       (.07, .248, (95, 123, 110))]:
        # Three bolts below, two in their hollows.
        x *= 1.3
        cloth = ink(*color, stuff=Stuff.CLOTH)
        if far:
            m.tube([(x,y,-.2),(x,y,.2)], .091, 6, cloth, True, True)
            continue
        m.turned((x,y,0), [(.022,-.2),(.088,-.2),(.091,-.194),(.091,.194),(.088,.2),
                          (.022,.2),(.022,-.2)], 20, cloth, axis=(0,0,1))
        for r in (.026,.045,.065,.081):
            m.disc((x,y,.201), r, 20, shade(cloth,.68), inner=r-.003)
        for z in (-.13,.12):
            m.tube([(x,y,z),(x,y,z+.024)], .092, 20, washi)


def pail(m, far):
    m.turned((0,0,0), [(.153,0),(.184,.34),(.164,.34),(.136,.03),(0,.03)],
             9 if far else 28, wood)
    if not far:
        for y in (.04,.237,.278):
            r = .157 + y * .09
            m.turned((0,0,0), [(r-.006,y),(r,y+.004),(r+.002,y+.021),(r-.005,y+.025)],
                     28,bamboo)
        for i in range(16):
            a = math.tau * i / 16
            m.tube([(r*math.cos(a), y, r*math.sin(a)) for r,y in ((.153,.002),(.184,.34))],
                   .0019,4,shade(wood,.52))


def bucket(m, far):
    # Square drawing bucket. Two stiles carry the crosspiece the rope knots round.
    m.box((-.13,0,-.13),(.13,.26 if far else .018,.13),wood if far else bamboo)
    for s in (-1,1):
        z = s*.12
        m.box((s*.14-.01,.04,-.026),(s*.14+.01,.42,.026),wood)
        if not far:
            m.box((-.11,0,z-.01),(.11,.26,z+.01),wood)
            m.box((z-.01,0,-.13),(z+.01,.26,.13),wood)
            for y in (.04,.19):
                m.box((-.134,y,s*.134-.004),(.134,y+.019,s*.134+.004),bamboo,chamfer=.002)
                m.box((s*.134-.004,y,-.134),(s*.134+.004,y+.019,.134),bamboo,chamfer=.002)
    m.tube([(-.15,.39,0),(.15,.39,0)],.019,6 if far else 14,bamboo,True,True)
    if not far:
        for x in (-.012,0,.012):
            m.turned((0,.39,0),[(.018,x-.006),(.028,x-.004),(.028,x+.004),(.018,x+.006)],
                     16,twine,axis=(1,0,0))


def lantern(m, far):
    radius = lambda t: .096 + .071 * math.sin(math.pi*t)**.54
    n = 6 if far else 24
    m.turned((0,0,0),[(radius(i/n),.045+.48*i/n) for i in range(n+1)],
             8 if far else 24,ink(226,149,93,glow=.32))
    for y in (0,.52):
        m.lathe((0,y,0),[(.102,0),(.102,.05)],8 if far else 24,black,top=black)
    if not far:
        for i in range(1,18):
            t = i/18
            m.lathe((0,.045+.48*t,0),[(radius(t)+.002,-.002),(radius(t)+.002,.002)],24,
                    ink(168,86,54))


makers = {"paper": paper, "silk": silk, "pail": pail, "bucket": bucket, "lantern": lantern}
args = sys.argv[sys.argv.index("--")+1:]
for name in args[1:]:
    data = {"pieces": []}
    for distance in ("near","far"):
        mesh = Mesh()
        makers[name.removeprefix("edo-")](mesh,distance=="far")
        data[distance] = dump(mesh,*openness(mesh,[],.15))
    (Path(args[0]) / (name+".json")).write_text(json.dumps(data))
