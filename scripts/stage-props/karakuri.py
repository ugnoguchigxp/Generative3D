"""The doll that shoots arrows, and what is in the box that it sits on. Metres, Z up, audience at -Y.
How the parts go, and about what, is in src/props/modelled/karakuri.ts."""
from math import cos, exp, pi, sin

from mathutils import Matrix, Vector

import kit
import measuring
from kit import ball, lathe, rings, tube
from measuring import bar, bent, disc, flat, move, stroke, turned
from whichlight import box, facing, rod

OWN = {
    "silk-light": (.218, .209, .25), "silk-dark": (.098, .089, .118),
    "rouge": (.60, .195, .205), "nostril": (.527, .387, .327),
    "brocade": (.314, .223, .19), "braid": (.58, .393, .218), "pine": (.242, .414, .319),
    "vermilion": (.693, .218, .169), "aubergine": (.304, .17, .253),
    "gofun": (0.95, 0.91, 0.85), "gofun-low": (0.80, 0.71, 0.64), "hair": (0.16, 0.15, 0.17), "brow": (0.42, 0.36, 0.35),
    "lip": (0.70, 0.30, 0.28),
    "lip-line": (.314, .103, .119), "blush": (0.91, 0.79, 0.71), "eye-white": (1.0, 1.0, 0.98),
    "kimono": (0.43, 0.30, 0.40), "kimono-deep": (0.32, 0.22, 0.31), "collar": (0.88, 0.80, 0.62),
    "hakama": (0.62, 0.33, 0.28), "sash": (0.78, 0.62, 0.34),
    "lacquer": (0.27, 0.17, 0.16), "lacquer-lit": (0.40, 0.24, 0.20), "gilt": (0.80, 0.64, 0.36), "gilt-deep": (0.60, 0.45, 0.24),
    "oak": (0.66, 0.42, 0.30), "oak-deep": (0.50, 0.30, 0.22), "cherry": (0.72, 0.55, 0.40), "cherry-deep": (0.56, 0.41, 0.29),
    "thread": (0.93, 0.88, 0.74), "thread-red": (0.72, 0.33, 0.29), "slate": (0.23, 0.25, 0.31), "slate-lit": (0.33, 0.36, 0.43),
    "straw": (0.76, 0.66, 0.44), "straw-deep": (0.60, 0.50, 0.33), "paperwhite": (0.93, 0.90, 0.82), "soot": (0.19, 0.17, 0.18),
    "plank": (0.58, 0.44, 0.32), "plank-deep": (0.42, 0.31, 0.24), "curtain": (0.35, 0.44, 0.45), "curtain-deep": (0.27, 0.35, 0.37),
    "teal": (0.33, 0.52, 0.53), "rust": (0.72, 0.43, 0.29), "rose": (0.72, 0.47, 0.50), "card": (0.72, 0.57, 0.40), "card-deep": (0.56, 0.42, 0.29),
    "timber": (0.45, 0.31, 0.23), "timber-deep": (0.32, 0.22, 0.18),
    "graphite": (0.27, 0.27, 0.30), "pencil": (0.78, 0.60, 0.30), "bark": (0.74, 0.60, 0.42),
}


class Part(kit.Part):
    """Rods of five sides and small balls look round: only what is as sharp as a box has edges, and fewer corners to write down."""

    def built(self, angle=40):
        return super().built(max(angle, 75))


def start():
    measuring.fresh()
    kit.STUFFS.update({key: (rgb, 0.0) for key, rgb in OWN.items()})


def scaled(at=(0, 0, 0), s=1.0, wide=1.0, deep=1.0, high=1.0):
    return move(*at) @ Matrix.Diagonal((s*wide, s*deep, s*high, 1))


def both(p, places, faces, of, to=None):
    """A sheet that is seen from either side. (Faces with the same corners would count as one, so each side has its own.)"""
    p.add(places, faces, of, to)
    p.add(places, [f[::-1] for f in faces], of, to)


# --- the head of the archer. The carving looks along +X, with its neck on the origin in plan. ---
# Profile and coiffure after the Toshiba Museum's replica and Hara's photographs of the bare carving.
# Height, half width, front and back. The chin is forward of the neck and the cheeks are widest below the eyes.
PROFILE = [
    (-.98, .105, .54, .20), (-.95, .25, .67, .02), (-.88, .425, .758, -.32),
    (-.77, .59, .797, -.57), (-.65, .695, .797, -.704), (-.52, .776, .819, -.79),
    (-.36, .83, .852, -.854), (-.19, .846, .877, -.90), (.02, .824, .889, -.96),
    (.25, .807, .905, -.98), (.49, .792, .897, -.95), (.67, .753, .845, -.874),
    (.81, .68, .74, -.779), (.93, .55, .545, -.63), (1.01, .385, .32, -.47),
    (1.07, .165, .116, -.285),
]


def small_head(p, to, dancer=False):
    """The same carved profile at the scale of the three tabletop models."""
    loops = []
    for i in (1, 3, 5, 7, 9, 11, 13, 14):
        z, w, x, back = PROFILE[i]
        loops.append([((x+back)/2+(x-back)*cos(a)/2, w*sin(a), z) for a in (k*pi/6 for k in range(12))])
    p.add(*rings(loops), "gofun", to)
    p.add(*lathe([(.855, .54), (.818, .72), (.609, .993), (.17, 1.112)], 12), "hair", to @ move(-.05))
    if dancer:
        p.add(*ball(1, (-.25, 0, 1.13), (.43, .39, .34), 8, 5), "hair", to)
        p.add(*lathe([(.41, 1.03), (.383, 1.11)], 9), "vermilion", to @ move(-.22))
    else:
        p.add(*tube([(-.1, 0, 1.03), (-.01, 0, 1.31), (.27, 0, 1.25)], [.12, .105, .04], 5), "hair", to)
    for side in (-1, 1):
        other = to @ Matrix.Diagonal((1, side, 1, 1))
        p.add(*rings([[(.57*cos(a), y+w*sin(a), z) for a in (k*pi/4 for k in range(8))]
                      for z, y, w in [(-.56, .834, .248), (-.03, .792, .20), (.50, .683, .158), (.702, .591, .138)]]), "hair", other)
        p.add(*tube([(.893, .155, .002), (.841, .323, .051), (.694, .532, -.01)], [.009, .032, .007], 4), "hair", other)
        p.add(*ball(1, (.827, .337, .012), (.036, .059, .058), 5, 3), "hair", other)
        p.add(*tube([(.889, .161, .272), (.831, .329, .357), (.69, .531, .278)], [.007, .032, .005], 4), "brow", other)
        if dancer:
            for i in range(3):
                a = 2*pi*i/3
                p.add(*ball(.124, (.60, .69+.106*cos(a), .55+.115*sin(a)), n=5, m=3), "gilt" if i==1 else "vermilion", other)
    p.add([(.853, 0, -.531), (.82, .182, -.443), (.868, 0, -.392), (.82, -.182, -.443)], [(0, 1, 2, 3)], "rouge", to)
    p.add([(.87, 0, .144), (.861, .096, -.228), (.861, -.096, -.228), (1.026, 0, -.174)],
          [(0, 3, 1), (0, 2, 3), (1, 3, 2)], "gofun", to)


def bump(q, at, wide):
    return exp(-((q-at)/wide)**2)


def carved(y, z):
    a = abs(y)
    # Bridge, rounded tip, wings of the nose and the small hollow under it.
    nose = (.122*bump(z, -.087, .24)*bump(a, 0, .095)
            +.112*bump(z, -.185, .069)*bump(a, 0, .119)
            +.056*bump(z, -.219, .047)*bump(a, .114, .055)
            -.024*bump(z, -.284, .032)*bump(a, 0, .124))
    lid = .048-.124*((a-.329)/.26)**2
    eyes = bump(a, .348, .196)*(-.071*bump(z, .064, .16)
                                +.044*bump(z, lid+.061, .055)-.022*bump(z, lid, .029)
                                +.034*bump(z, .239, .087))
    mouth = -.453+.014*(a/.18)**2
    lips = bump(a, 0, .165)*(.058*bump(z, mouth+.030, .047)
                             +.067*bump(z, mouth-.044, .038)-.025*bump(z, mouth, .016))
    return (nose+eyes+lips+.058*bump(a, .449, .22)*bump(z, -.263, .201)
            -.019*bump(a, .207, .055)*bump(z, -.427, .08)
            -.017*bump(a, 0, .23)*bump(z, -.58, .065)+.043*bump(a, 0, .28)*bump(z, -.76, .113))


def skin(near):
    # Sample the eyelids, nose and lips more closely than the crown and nape.
    aside = (0, .034, .071, .107, .14, .18, .23, .29, .36, .43, .50, .57, .64, .71, .79, .87, .935, .98, 1)
    if not near:
        aside = aside[::2]
    across = [-q for q in aside[:0:-1]]+list(aside)
    levels = sorted([row[0] for row in PROFILE]+[
        -.71, -.58, -.494, -.47, -.452, -.432, -.406, -.328, -.28, -.25, -.223, -.16,
        -.118, -.08, -.046, -.018, .048, .077, .11, .155, .20, .32, .41, .575,
    ])
    if not near:
        levels = [z for i, z in enumerate(levels) if i % 2 == 0 or z in (-.47, -.452, -.432, -.19, .02, .048, 1.07)]
    front, back = [], []
    for z in levels:
        lo, hi = next((a, b) for a, b in zip(PROFILE, PROFILE[1:]) if a[0] <= z <= b[0])
        t = (z-lo[0])/(hi[0]-lo[0])
        _, w, x, rear = [a+t*(b-a) for a, b in zip(lo, hi)]
        mid = (x+rear)/2
        front.append([(mid+(x-mid)*(1-abs(q)**2.33)**.5+carved(w*q, z)*(1-q**8), w*q, z) for q in across])
        back.append([(mid+(mid-rear)*cos(pi*i/12), w*sin(pi*i/12), z) for i in range(7 if near else 8, 18, 1 if near else 2)])
    # The first strips of each loop are the surface to which the painting is clipped.
    places, faces = rings([a+b for a, b in zip(front, back)])
    n = len(across)+len(back[0])
    # Give the exporter the same diagonals as paint(), even across the hollow of the eye.
    surface = [f for f in faces[:-2] if f[0] % n < len(across)-1]
    triangles = [tri for a, b, c, d in surface for tri in ((a, b, c), (a, c, d))]
    other = [f for f in faces[:-2] if f[0] % n >= len(across)-1]
    return (places, triangles+other+faces[-2:]), (places, triangles)


def hair(p, to, near):
    # The shaven forehead comes up between two stiff, flared locks. Return under the cut edge.
    for side in (-1, 1):
        mirror = to @ Matrix.Diagonal((1, side, 1, 1))
        rows = [(-.471, .59, .93, .31), (-.451, .66, 1.10, .35), (-.39, .67, 1.12, .355),
                (-.245, .70, 1.085, .343), (.045, .73, 1.006, .303), (.34, .693, .915, .249),
                (.535, .65, .835, .193), (.62, .623, .70, .073)]
        def lock(z, inner, outer, front, t):
            return (-.047+(front+.17)*cos(t), (inner+outer)/2+(outer-inner)*sin(t)/2, z+.052*cos(t))
        count = 20 if near else 10
        p.add(*rings([[lock(*row, 2*pi*i/count) for i in range(count)] for row in rows]), "hair", mirror)
        for i in range(7 if near else 0):
            line = [lock(*row, .17+i*.29) for row in rows[2:-1]]
            p.add(*tube(line, [.004, .008, .009, .008, .003], 4), "silk-light" if i % 3 == 1 else "silk-dark", mirror)
    # A shallow cap with a hand-shaped hairline, and the tied loop of the chasen-mage.
    loops = []
    for r, z, slope in [(.817, .448, .349), (.864, .481, .344), (.865, .55, .312),
                        (.811, .709, .204), (.709, .848, .119), (.50, 1.006, .051), (.244, 1.105, .022), (.092, 1.145, 0)]:
        loops.append([(-.088+r*1.095*cos(t), r*sin(t), z+slope*cos(t))
                      for t in (i*pi/20 for i in range(40))])
    p.add(*rings(loops), "hair", to)
    for i in range(-6, 7) if near else ():
        a = 2*i
        p.add(*tube([row[a] for row in loops[2:-1]], [.003, .011, .010, .008, .003], 4), "silk-dark", to)
    p.add(*lathe([(.096, 1.074), (.085, 1.167), (.061, 1.219)], 14), "hair", to @ move(-.105))
    for z in (1.143, 1.169):
        p.add(*lathe([(.094, z), (.097, z+.016)], 14, False, False), "paperwhite", to @ move(-.105))
    line = [(-.096, 0, 1.195), (-.175, 0, 1.274), (-.28, 0, 1.284), (-.356, 0, 1.231), (-.399, 0, 1.167)]
    p.add(*tube(kit.curve(line, 3), .049, 10), "hair", to)
    p.add(*tube([(-.276, 0, 1.284), (-.304, 0, 1.268)], .054, 10), "paperwhite", to)


def clipped(shape, a, b):
    """What of it lies to the left of the line from `a` to `b`."""
    out = []
    far = [(b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0]) for q in shape]
    for i, q in enumerate(shape):
        j = i-1
        if (far[i] >= 0) != (far[j] >= 0):
            t = far[j]/(far[j]-far[i])
            out.append(tuple(shape[j][k]+t*(q[k]-shape[j][k]) for k in (0, 1)))
        if far[i] >= 0:
            out.append(q)
    return out


def paint(p, to, wood, shapes, lift, of):
    """`shapes`: each without a hollow, against the clock as one sees them, (to the side, up). They lie on the wood as it goes in and out."""
    places, faces = wood
    seen, out = {}, []
    for shape in shapes:
        low, high = [[f(q[k] for q in shape) for k in (0, 1)] for f in (min, max)]
        for ids in faces:
            a, b, c = [Vector(places[i]) for i in ids]
            if any(max(a[k+1], b[k+1], c[k+1]) < low[k] or min(a[k+1], b[k+1], c[k+1]) > high[k] for k in (0, 1)):
                continue
            way = (b-a).cross(c-a).normalized()
            if way.x < .1:
                continue
            piece = list(shape)
            for f, t in ((a, b), (b, c), (c, a)):
                piece = piece and clipped(piece, f[1:], t[1:])
            face = []
            for y, z in piece:
                x = a.x-(way.y*(y-a.y)+way.z*(z-a.z))/way.x
                key = (round(y, 4), round(z, 4))
                if key not in seen:
                    seen[key] = (len(seen), (x+lift*way.x, y+lift*way.y, z+lift*way.z))
                if not face or seen[key][0] not in face:
                    face.append(seen[key][0])
            if len(face) > 2:
                out.append(tuple(face))
    p.add([at for _, at in seen.values()], out, of, to)


def between(low, high):
    """What lies between two lines of as many places, from the left to the right."""
    return [[low[i], low[i+1], high[i+1], high[i]] for i in range(len(low)-1)]


def brushed(line, wide, side=1, steps=2):
    """One stroke of a brush: thin where it is set down, and thin where it is taken off."""
    line = [tuple(q) for q in kit.curve([(a, b, 0) for a, b in line], steps)]
    wide = kit.curve(list(wide), steps)
    low, high = [[(side*a, b+s*w/2) for (a, b, _), w in zip(line, wide)] for s in (-1, 1)]
    return between(low, high) if side > 0 else between(low[::-1], high[::-1])


def round_(y, z, wide, tall, n=10):
    return [(y+wide*cos(2*pi*i/n), z+tall*sin(2*pi*i/n)) for i in range(n)]


def face(p, to, near=True):
    """One immutable head, both on the archer and on the two stands."""
    full, wood = skin(near)
    p.add(*full, "gofun", to)
    hair(p, to, near)
    for side in (1, -1):
        p.add(*ball(1, (.061, side*.813, -.155), (.142, .065, .19), 10, 7), "gofun", to)
        def brush(line, widths, colour, over=.003):
            paint(p, to, wood, brushed(line, widths, side, 3 if near else 1), over, colour)

        # A long, narrow painted eye. The pupil is trimmed to the opening between the lids.
        upper = [(.164, -.006), (.234, .036), (.313, .052), (.383, .042), (.454, .014), (.526, -.036)]
        lower = [(.164, -.006), (.234, -.015), (.313, -.017), (.383, -.019), (.454, -.024), (.526, -.036)]
        edges = lower+upper[-2:0:-1]
        eye = [(side*y, z) for y, z in edges][::side]
        paint(p, to, wood, [eye], .0024, "eye-white")
        pupil = round_(side*.334, .031, .056, .061, 22)
        for a, b in zip(eye, eye[1:]+eye[:1]):
            pupil = clipped(pupil, a, b)
        paint(p, to, wood, [pupil], .0048, "hair")
        brush(upper, (.004, .018, .024, .027, .021, .002), "hair", .007)
        brush(lower, (.002, .008, .010, .010, .009, .002), "brow", .006)
        brush([(.176, .072), (.288, .124), (.397, .111), (.519, .033)], (.003, .012, .013, .002), "gofun-low")
        brush([(.174, .302), (.256, .343), (.37, .344), (.483, .305), (.568, .234)], (.005, .027, .033, .022, .002), "brow")
        brush([(.05, -.244), (.094, -.232), (.133, -.243)], (.004, .019, .003), "nostril")
        brush([(.17, -.44), (.199, -.421), (.212, -.389)], (.003, .007, .002), "blush")
    top = [(-.169, -.441), (-.097, -.433), (-.05, -.395), (0, -.408), (.05, -.395), (.097, -.433), (.169, -.441)]
    middle = [(a, -.455+.014*(a/.169)**2) for a, _ in top]
    bottom = [(a, -.512+.071*(a/.169)**2) for a, _ in top]
    paint(p, to, wood, between(middle, top), .003, "rouge")
    paint(p, to, wood, between(bottom, middle), .003, "lip")
    paint(p, to, wood, brushed(middle, (.003, .014, .018, .021, .018, .014, .003)), .006, "lip-line")
    paint(p, to, wood, brushed([(-.042, -.483), (0, -.49), (.052, -.478)], (.002, .009, .002)), .005, "blush")


def brocade(p, place, u, v, r, c="collar", petals=5):
    """A plum flower and its calyx laid over a curved panel, in the panel's coordinates."""
    for i in range(petals):
        a = 2*pi*i/petals+.31
        lobe = [(.09, 0), (.48, -.33), (.86, -.34), (1, -.15), (.95, 0), (1, .15), (.86, .34), (.48, .33)]
        p.add([place(u+r*(x*cos(a)-y*sin(a)), v+r*(x*sin(a)+y*cos(a)), .002)
               for x, y in lobe], [tuple(range(8))], c)
    p.add([place(u+.29*r*cos(i*pi/4), v+.29*r*sin(i*pi/4), .0035) for i in range(8)],
          [tuple(range(8))], "gilt")


def coat(p, to, bust=False):
    """Z zero at the nape. Front panels overlap right under left, with a white undercollar and a red facing."""
    hem = -.277 if bust else -.39
    rows = [(hem, .221 if not bust else .325, .174), (-.215, .297, .188), (-.123, .322, .167),
            (-.075, .305, .147), (-.044, .236, .125), (-.021, .151, .096), (0, .092, .081)]
    p.add(*rings([[(w*cos(a*pi/16), d*sin(a*pi/16), z) for a in range(32)] for z, w, d in rows]), "kimono", to)
    p.add(*lathe([(.075, -.043), (.067, .041), (.061, .177)], 18), "gofun", to)

    def cloth(x, z, lift):
        # Interpolate along the seam at this height so that the pattern wraps round the shoulder.
        for (h, w, d), (k, wide, deep) in zip(rows, rows[1:]):
            if z <= k:
                part = max(0, (z-h)/(k-h))
                r = w+(wide-w)*part
                depth = d+(deep-d)*part
                break
        else:
            r, depth = .092, .081
        return to @ Vector((x, -depth*max(.02, 1-(x/r)**2)**.5-lift, z))

    for side in (-1, 1):
        # Flat bands fold round the back of the neck. Each has a separate edge.
        for a, b, c in [(-.032, -.011, "paperwhite"), (-.011, -.002, "vermilion"),
                        (-.002, .052, "aubergine"), (.052, .059, "sash")]:
            strip = []
            for i in range(19):
                t = i/18
                z = .024-((.30 if bust else .342) if side > 0 else .134)*t
                mid = .073-.83*(.024-z)**1.05
                for w in (a, b):
                    x = side*(mid+w*(.58+.65*t))
                    if side < 0:
                        x *= min(1, 6*(1-t))
                    strip.append(cloth(x, z, .005+.009*(side > 0)+.002*sin(pi*(w+.032)/.091)))
            p.add(strip, [(i, i+1, i+3, i+2)[::-side] for i in range(0, 36, 2)], c)
        for x, z, r, c in [(.169, -.086, .031, "collar"), (.228, -.138, .041, "blush"),
                            (.151, -.183, .032, "sash"), (.086 if side > 0 else .22, -.235, .031, "collar")]:
            brocade(p, cloth, side*x, z+.011*side, r, c)
        for x, z, a in [(.135, -.11, .41), (.203, -.187, -.48), (.214, -.211, .1), (.092, -.16, .73)]:
            shape = [(-.039, 0), (-.01, -.012), (.014, -.011), (.039, 0), (.01, .012), (-.01, .011)]
            p.add([cloth(side*(x+u*cos(a)-v*sin(a)), z+v*cos(a)+u*sin(a), .003) for u, v in shape],
                  [tuple(range(6))[::side]], "pine")
    # The back of the folded collar.
    back = [(r*cos(a*pi/12), r*sin(a*pi/12), z)
            for a in range(-2, 15) for r, z in [(.086, -.016), (.09, .023)]]
    p.add(back, [(i, i+2, i+3, i+1) for i in range(0, 32, 2)], "vermilion", to)
    under = []
    for i in range(11):
        for side in (-1, 1):
            under.append(cloth(side*(.065-.0064*i), -.01*i, .003))
    p.add(under, [(i, i+2, i+3, i+1) for i in range(0, 20, 2)], "paperwhite")


def seated(p):
    """Folded knees under dark figured hakama, with the silk tied over the waist."""
    to = move(DOLL, .018, HIGH+.024)
    for side in (-1, 1):
        p.add(*ball(1, (side*.167, 0, .121), (.246, .27, .123), 24, 12), "brocade", to)

        def knee(u, v, lift):
            return to @ Vector((side*.167+.246*sin(u/.246)*cos(v/.123),
                                -(.27+lift)*cos(u/.246)*cos(v/.123), .121+.123*sin(v/.123)))

        for i in range(5):
            brocade(p, knee, side*(.016+.053*i), .033 if i % 2 else -.026, .027, "braid")
    p.add(*lathe([(.315, .079), (.315, .14), (.266, .251), (.208, .349)], 26),
          "brocade", to @ scaled(deep=.82))
    for i in range(-5, 6):
        a = i*.237
        line = [(r*sin(a), -.82*r*cos(a), z) for r, z in [(.32, .123), (.28, .239), (.21, .348)]]
        p.add(*tube(line, [.006, .011, .005], 5), "braid", to)
    for z, r, c in [(.302, .246, "gilt"), (.32, .24, "sash"), (.356, .24, "braid")]:
        p.add(*lathe([(r, z), (r+.004, z+.012), (r, z+.023)], 24), c, to @ scaled(deep=.84))
    coat(p, to @ move(0, 0, .692))


def draped(p, a, b, length, cuff=True):
    """Sleeves hang from the moving arm. The bottom of each sleeve is a broad fold."""
    start, end = Vector(a), Vector(b)
    along = end-start
    front = Vector((along.y, -along.x, 0)).normalized()
    def silk(t, theta, lift=0):
        loose = .48+.52*sin(pi*t*.86)
        below = length*loose
        return (start+along*t + front*((.084-.017*t+.006*cos(t*4*pi))*cos(theta)+lift)
                + Vector((0, 0, .077-(.077+below)*(.5-.5*sin(theta)))))
    levels = [0, .065, .22, .39, .6, .84, .96, 1]
    # The cross section runs from the front towards the top, perpendicular to the arm.
    p.add(*rings([[silk(t, -i*pi/8) for i in range(16)] for t in levels]), "kimono")
    for t, col in [(.08, "aubergine"), (.14, "sash"), (.8, "pine"), (.9, "gilt")]:
        p.add(*rings([[silk(k, -i*pi/8, .002) for i in range(16)] for k in (t, t+.024)], False, False), col)
    def cloth(u, v, h):
        return silk(u/along.length, v*2/(.077+length), h)
    for t, z, r, c in [(.32, .017, .042, "collar"), (.55, -.032, .043, "blush"), (.67, .027, .028, "sash")]:
        brocade(p, cloth, t*along.length, z, r, c)
    if cuff:
        for t, k, c, r in [(.94, 1.015, "vermilion", .07), (1, 1.065, "paperwhite", .055)]:
            p.add(*tube([start+t*along, start+k*along], r, 12), c)


def grasp(p, x, y, z):
    p.add(*ball(1, (x-.016, y, z), (.056, .039, .046), 10, 6), "gofun")
    for k in range(4):
        h = z+.03-.019*k
        p.add(*tube([(x-.011, y-.019, h), (x+.012, y-.028, h), (x+.029, y-.016, h), (x+.032, y+.005, h)],
                    [.014, .013, .012, .009], 6), "gofun")
    p.add(*tube([(x-.04, y-.015, z+.021), (x-.022, y-.04, z+.036), (x+.009, y-.039, z+.019)],
                [.021, .019, .014], 7), "gofun")


def lapels(p, to):
    for side in (-1, 1):
        y = -.217-.011*side
        edge = [(side*.085, -.071, .735), (0, y, .575), (-side*.123, y, .395)]
        for w, h, c in [(.032, 0, "vermilion"), (.015, -.004, "paperwhite")]:
            strip = [(x+side*d, v+h, z) for x, v, z in edge for d in (0, w)]
            p.add(strip, [(0, 1, 3, 2)[::-side], (2, 3, 5, 4)[::-side]], c, to)


def body(p, x, foot, s, n=10):
    """It sits and looks at those who watch; its left is on the right."""
    to = scaled((x, 0, foot), s, deep=.82)
    p.add(*lathe([(.40, 0), (.43, .05), (.37, .20), (.21, .36)], n), "brocade", to)
    for a in (-40, 0, 40):
        w = a*pi/180
        line = [(r*sin(w), -r*cos(w)-.004, z) for r, z in [(.43, .05), (.372, .20), (.225, .345)]]
        p.add(*tube(line, .008, 3), "braid", to)
    p.add(*lathe([(.20, .34), (.235, .50), (.225, .64), (.10, .735)], n, False), "kimono", to)
    p.add(*lathe([(.216, .335), (.228, .40)], n, False, False), "sash", to)
    p.add(*lathe([(.062, .72), (.058, .80)], 6, False, False), "gofun", to)
    lapels(p, to)


def sleeve(p, a, b, r0, r1):
    """A short hanging sleeve on a moving lever, with its lining and plum pattern."""
    start, end = Vector(a), Vector(b)
    along = end-start
    def silk(t, theta, lift=0):
        r = r0+(r1-r0)*t
        below = (.095+.073*sin(pi*t))*(.55+.45*t)
        return start+t*along+Vector((0,-(r+lift)*cos(theta), r*sin(theta)-below*(1-sin(theta))/2))
    ts = (0, .12, .35, .68, .9, 1)
    side = 1 if along.x > 0 else -1
    def layer(lo, hi, c, w):
        p.add(*rings([[silk(t, -side*i*pi/6, w) for i in range(12)] for t in (lo,hi)],False,False), c)
    p.add(*rings([[silk(t, -side*i*pi/6) for i in range(12)] for t in ts]), "kimono")
    for lo,hi,c in [(.08,.12,"pine"),(.14,.159,"sash"),(.86,.924,"aubergine"),(.93,.958,"sash")]:
        layer(lo,hi,c,.004)
    def cloth(u, v, h):
        return silk(u/along.length, v*8, h+.003)
    for u,v,c in [(.32,.025,"collar"),(.52,-.032,"blush"),(.71,.012,"sash")]:
        brocade(p, cloth, u*along.length, v, .032, c)
    p.add(*tube([start+.98*along,start+1.029*along], r1*.93, 9), "vermilion")
    p.add(*tube([end,start+1.053*along], r1*.76, 9), "paperwhite")


def hand(p, at, r=.045):
    x,y,z = at
    p.add(*ball(r, at, (1.08, .8, 1), 10, 6), "gofun")
    for i in range(4):
        h = z+(.59-.39*i)*r
        p.add(*tube([(x-.012,y-.028,h),(x+.022,y-.036,h),(x+.041,y-.02,h)], [.012,.011,.008],5), "gofun")
    p.add(*tube([(x-.041,y-.022,z+.022),(x-.01,y-.043,z+.015)], [.018,.014],6), "gofun")


def trim(p, width, z, y, height, color="gilt"):
    """Inlaid lines and corner plates on the front of a panel."""
    for s in (-1,1):
        u, v = width*.5*s, z+height*.5*s
        bar(p,(-width/2,v),(width/2,v),.009,y,color)
        bar(p,(u,z-height/2),(u,z+height/2),.009,y,color)
        for j in (-1,1):
            x = j*width*.5
            flat(p, [(x-j*.082,v),(x,v),(x,v-s*.082)][::(-s*j)], y-.002,color)
            disc(p,x-j*.022,v-s*.022,.009,y-.005,"lacquer",8)


def boxed(p, x, wide, high, deep=.72):
    """Lacquered case, stepped feet, and the red lattice over the brocade door."""
    for side in (-1, 1):
        for edge in (-1, 1):
            at = move(x+side*(wide/2-.074), edge*(deep/2-.045))
            p.add(*kit.boxy([(0, .169, .132), (.016, .147, .121), (.061, .127, .114),
                             (.086, .16, .13)], .014, 1), "lacquer-lit", at)
    box(p, (x, 0, (high+.08)/2), (wide, deep, high-.08), "lacquer")
    for z, over, h, c in [(.079, .069, .031, "lacquer-lit"), (.103, .031, .014, "gilt-deep"),
                          (high-.03, .045, .026, "lacquer-lit"), (high-.014, .05, .009, "gilt"),
                          (high+.007, .074, .034, "lacquer-lit")]:
        box(p, (x, 0, z), (wide+over, deep+over, h), c, .003)
    front = -deep/2-.003
    left, right = x-.51, x+.51
    flat(p, [(left, .118), (right, .118), (right, .427), (left, .427)], front, "collar")
    for i in range(6):
        u = left+.085+i*.17
        for j in range(3):
            v = .17+j*.102
            if (i+j) % 2 == 0:
                brocade(p, lambda u, v, h: (u, front-h, v), u, v, .045, "pine" if i % 3 else "vermilion")
            else:
                for side in (-1, 1):
                    bar(p, (u-.043, v), (u, v+side*.032), .007, front-.002, "sash")
                    bar(p, (u, v+side*.032), (u+.043, v), .007, front-.002, "sash")
    for i in range(7):
        for offset in (-.009, .009):
            box(p, (left+.17*i+offset, front-.008, .274), (.009, .009, .336), "lacquer-lit")
    for i in range(4):
        box(p, (x, front-.012, .118+i*.103), (1.045, .012, .013), "vermilion")
    for side in (-1, 1):
        box(p, (x+side*.55, front-.013, .272), (.034, .017, .325), "lacquer-lit")
        for z in (.14, .404):
            facing(p, (x+side*.552, front-.018, z), .01, .01, "gilt", 8)


def target(p, at, r, turn, stand=True, post="timber"):
    """A round target; it looks to -x, and by `turn` degrees at those who watch."""
    to = move(*at) @ turned(turn) @ turned(-90, "Y")
    p.add(*lathe([(r, -.03), (r, 0)], 40), "plank-deep", to)
    for k, (q, c) in enumerate([(.95, "paperwhite"), (.72, "slate"), (.48, "paperwhite"), (.25, "slate")]):
        p.add([(r*q*cos(2*pi*i/40), r*q*sin(2*pi*i/40), .003+.003*k) for i in range(40)], [tuple(range(40))], c, to)
    if stand:
        x, y, z = at
        rod(p, (x+.03, y+.02, .03), (x+.03, y+.02, z), .022, post, 6)
        box(p, (x+.03, y+.02, .015), (.30, .26, .03), post)


def arrow(p, nock, y, z, long=.5, r=.008, k=1.0):
    """It lies level and goes to +x."""
    rod(p, (nock, y, z), (nock+long, y, z), r, "straw", 5)
    tip = nock+long
    p.add([(tip+.045*k, y, z), (tip-.015, y-.016*k, z), (tip-.015, y+.016*k, z), (tip-.015, y, z+.016*k), (tip-.015, y, z-.016*k)],
          [(0, 3, 1), (0, 1, 4), (0, 4, 2), (0, 2, 3)], "graphite")
    for up in (1, -1):
        quad = [(nock+.01, y, z), (nock+.12, y, z), (nock+.10, y, z+up*.032*k), (nock-.02, y, z+up*.032*k)]
        p.add(quad[::up], [(0, 1, 2, 3)], "thread-red")


DOLL, HIGH, SHOOT = -1.0, .48, -.34
SHOULDER = (DOLL-.215, HIGH+.62)
UPPER = FORE = .34
STRING, LEVEL = DOLL+.44, HIGH+.64
RACK = [(-1.50, HIGH+.085+.05*k) for k in range(4)]
GOAL = (1.30, -.34, HIGH+.60)


def bow(p, x, y, z, s=1.0):
    """Its string is at `x`; the hand has it `.13` farther on."""
    line = [(x, y, z+.50*s), (x+.055*s, y, z+.40*s), (x+.115*s, y, z+.20*s), (x+.13*s, y, z), (x+.115*s, y, z-.18*s), (x+.05*s, y, z-.35*s), (x, y, z-.42*s)]
    p.add(*tube(kit.curve(line, 3), kit.curve([.007, .011, .014, .016, .014, .011, .007], 3), 7), "gilt-deep")
    for i in (-2, -1, 1, 2):
        rod(p, (x+.13, y, z+i*.022), (x+.13, y, z+i*.022+.009), .017, "braid", 6)
    for k in (1, 5):
        a, b = line[k], line[k+1]
        rod(p, a, tuple(u+(v-u)*.35 for u, v in zip(a, b)), .017*s, "thread-red", 5)


def bowdoll():
    """Four arrows lie before it. The right hand brings each to the string; it is the left that pushes the bow away."""
    start()
    p = Part("box")
    boxed(p, DOLL, 1.22, HIGH)
    seated(p)
    # What the arrows lie on.
    for x in (-1.42, -1.06):
        rod(p, (x, SHOOT+.03, HIGH+.02), (x, SHOOT+.03, HIGH+.27), .011, "gilt", 4)
    for _, z in RACK:
        rod(p, (-1.44, SHOOT+.018, z-.012), (-1.04, SHOOT+.018, z-.012), .006, "gilt", 3)
    own = Part("head")
    face(own, scaled((DOLL, -.02, HIGH+.93), .158), near=False)
    upper, fore = Part("upper"), Part("fore")
    sx, sz = SHOULDER
    elbow = (sx+UPPER, -.24, sz)
    draped(upper, (sx, -.10, sz), elbow, .145, False)
    upper.add(*ball(.074, elbow, n=12, m=7), "kimono")
    draped(fore, elbow, (sx+UPPER+FORE-.062, SHOOT, sz), .133)
    grasp(fore, sx+UPPER+FORE, SHOOT, sz)
    left, string = Part("arm-left"), Part("string")
    draped(left, (DOLL+.051, -.06, sz), (STRING+.06, SHOOT+.03, LEVEL), .258)
    rod(left, (STRING+.03, SHOOT+.03, LEVEL), (STRING+.104, SHOOT, LEVEL), .03, "gofun", 8)
    grasp(left, STRING+.13, SHOOT, LEVEL)
    bow(left, STRING, SHOOT, LEVEL)
    # As far drawn as it is long here; it is made as much shorter.
    for z in (LEVEL+.50, LEVEL-.42):
        rod(string, (STRING, SHOOT, z), (STRING-.20, SHOOT, LEVEL), .0060, "thread", 3)
    one = Part("arrow-0")
    arrow(one, 0, 0, 0)
    aim = Part("target")
    target(aim, GOAL, .30, 30)
    # A curtain behind it, that keeps those that miss.
    folds, top, low = 3, [], []
    for i in range(folds*2+1):
        t = i/(folds*2)
        x, y = 1.34+.62*t, .22-.62*t+.035*(i % 2)
        top.append((x, y, 1.86))
        low.append((x, y, .10))
    aim.add([*top, *low], [(i, i+len(top), i+len(top)+1, i+1) for i in range(len(top)-1)], "curtain")
    rod(aim, (1.30, .28, 1.87), (2.0, -.42, 1.87), .018, "timber", 3)
    for f in (.09, .91):
        x, y = 1.34+.62*f-.045, .22-.62*f-.053
        rod(aim, (x+.045, y+.053, 1.866), (x, y, 1.774), .009, "gilt", 6)
        aim.add(*lathe([(.042, 1.506), (.029, 1.739), (.024, 1.764)], 9), "vermilion", move(x, y))
        aim.add(*ball(.033, (x, y, 1.771), n=10, m=6), "gilt")
    for x, y in [(1.32, .26), (1.98, -.40)]:
        rod(aim, (x, y, 0), (x, y, 1.90), .018, "timber", 3)
    box(p, (.25, .08, -.0), (3.6, 1.3, .02), "plank")
    for q in (p, aim, own, upper, fore, left, string):
        for place in q.places:
            place.z += .01
    measuring.done("bowdoll", [p, aim, own, upper, fore, left, string, one], more=[("arrow", [move(x, SHOOT, z+.01) for x, z in RACK])])


# --- the boards with bumps ---
# From where to where on their round each lifts, as a part of it: src/props/modelled/hisashige.ts has the same.
WINDOWS = [
    [(.05, .20), (.62, .90)], [(.12, .55)], [(.30, .60)], [(.68, .95)], [(.40, .66)], [(.18, .30)], [(.64, .72)],
]
ONE, TWO = [(.30, .50)], [(.10, .27), (.55, .72)]
RAMP = .045


def lift(windows, part):
    """How far up what lies on it is, 0 to 1, with `part` of the round past the top."""
    much = 0
    for a, b in windows:
        t = min((part-a)/RAMP, (b-part)/RAMP, 1)
        if t > 0:
            much = max(much, t*t*(3-2*t))
    return much


def board(p, x, z, y, windows, low, more, thick, of, rim, n=48, corners=4):
    """Turned with the clock by `part` of a round, it has the place `part` of its edge at the top. That lies against the clock from there."""
    loop = [((low+more*lift(windows, i/n)), pi/2+2*pi*i/n) for i in range(n)]
    # (Only as many corners as its shape needs.)
    kept = [q for i, q in enumerate(loop) if i % corners == 0 or abs(loop[i-1][0]-q[0]) > 1e-6 or abs(loop[(i+1) % n][0]-q[0]) > 1e-6]
    edge = [(x+r*cos(a), z+r*sin(a)) for r, a in kept]
    p.add(*rings([[(u, y+thick/2, v) for u, v in edge], [(u, y-thick/2, v) for u, v in edge]], low=False, high=False), rim)
    p.add([(u, y-thick/2, v) for u, v in edge], [tuple(range(len(edge)))], of)


def camline(p, x, z, y, r, of):
    """A mark, so that one sees it turn."""
    bent(p, x, z, r*.878, r*.906, 0, 360, y, "gilt-deep", 36)
    bent(p, x, z, r*.913, r*.93, 0, 360, y, "collar", 36)
    disc(p, x, z, r*.375, y, "oak-deep", 20)
    disc(p, x, z, r*.34, y-.0015, "gilt", 20)
    bar(p, (x-r*.10,z), (x+r*.10,z), r*.052, y-.006, "gilt")
    disc(p, x, z, r*.17, y-.003, "graphite", 10)
    for k in range(3):
        a = pi/2+2*pi*k/3
        u,v = x+r*.64*cos(a), z+r*.64*sin(a)
        disc(p,u,v,r*.167,y-.002,of,12)
        disc(p,u,v,r*.134,y-.004,"lacquer",12)


CAM, LOW, MORE = (.50, .62), .36, .13
PIVOT, NEAR, FAR = -.06, .56, .66
BAR = CAM[1]+LOW+.026
ELBOW = (PIVOT-FAR+.32, 1.92)


def onecam():
    """One board, the rod that lies on it, a string, and the arm of the doll at the end of that."""
    start()
    p = Part("frame")
    box(p, (.02, .10, .03), (2.3, .56, .06), "plank", .01)
    for x in (-1.007,1.088):
        box(p,(x,.299,.68),(.064,.054,1.26),"timber",.006)
        for z in (.09,1.255):
            box(p,(x,.299,z),(.088,.078,.034),"gilt-deep")
    for x,w in [(-.89,.19),(.3,1.688)]:
        bar(p,(x-w/2,1.32),(x+w/2,1.32),.009,-.162,"gilt")
    for x in (PIVOT, CAM[0]):
        top = BAR if x == PIVOT else CAM[1]
        box(p, (x, .20, top/2), (.10, .07, top), "cherry-deep")
        facing(p, (x, -.14 if x == PIVOT else .17, top), .030, .34 if x == PIVOT else .05, "gilt", 10)
    boards = []
    for name, windows in [("one", ONE), ("two", TWO)]:
        it = Part(f"cam-{name}")
        board(it, *CAM, .03, windows, LOW, MORE, .09, "oak", "gilt", 72, 3)
        camline(it, *CAM, -.017, LOW, "oak-deep")
        boards.append(it)
    lever, string, arm = Part("lever"), Part("string"), Part("arm")
    box(lever, ((PIVOT-FAR+PIVOT+NEAR+.12)/2, .03, BAR), (FAR+NEAR+.16, .07, .046), "cherry", .006)
    x = PIVOT-FAR
    rod(string, (x, -.01, BAR), (x, -.01, ELBOW[1]), .010, "thread-red", 5)
    # The doll is on a floor over all this.
    box(p, (.30, .10, 1.32), (1.70, .52, .05), "lacquer-lit", .008)
    box(p, (-.89, .10, 1.32), (.20, .52, .05), "lacquer-lit", .008)
    ex, ez = ELBOW
    body(p, ex+.10, 1.345, .92)
    small_head(p, scaled((ex+.10, -.02, 2.245), .165) @ turned(-52))
    sleeve(arm, (x, -.20, ez), (ex+.34, -.25, ez), .055, .080)
    rod(arm, (ex+.33, -.25, ez), (ex+.42, -.26, ez), .030, "gofun")
    hand(arm, (ex+.46, -.26, ez), .052)
    rod(arm, (x, -.20, ez), (x, .0, ez), .014, "gilt", 5)
    facing(p, (ex, -.10, ez), .04, .22, "gilt", 16)
    for x0 in (PIVOT, PIVOT-FAR, PIVOT+NEAR):
        facing(lever,(x0,.002,BAR),.031,.034,"gilt-deep",14)
        disc(lever,x0,BAR,.018,-.034,"gilt",12)
    disc(p,ex,ez,.025,-.324,"lacquer",12)
    disc(p,ex,ez,.014,-.328,"gilt",10)
    # An arrow, so that one sees at once how high the hand is.
    arrow(arm, ex+.42, -.28, ez, .5, .011, 1.5)
    measuring.done("onecam", [p, *boards, lever, string, arm])


ROW = [-1.5+.5*i for i in range(7)]
# One for the left arm; six for the head and the right arm.
HUES = ["gilt", "teal", "teal", "teal", "teal", "teal", "teal"]
SMALL, RISE = .165, .07


def sevencams():
    """All seven side by side on one board, each with what it lifts; the doll over them has the same colours."""
    start()
    p = Part("board")
    box(p, (0, .10, .03), (3.6, .44, .06), "plank", .01)
    box(p, (0, .16, 1.20), (3.6, .05, 2.28), "slate", .01)
    trim(p,3.53,1.202,.128,2.193)
    bar(p,(-1.743,1.303),(1.743,1.303),.011,.117,"slate-lit")
    for i, x in enumerate(ROW):
        facing(p, (x, .14, .36), .020, .16, "gilt-deep", 8)
        for z in (.76, .94):
            box(p, (x, .10, z), (.10, .10, .03), "slate-lit")
            upstand = move(x,.02,z)
            p.add(*lathe([(.041,-.023),(.045,-.009),(.045,.009),(.041,.023),(.022,.023)],10,False,False),"gilt-deep",upstand)
            p.add(*lathe([(.042,.009),(.042,.017)],10,False,False),HUES[i],upstand)
    cams, rods = [], []
    for i, x in enumerate(ROW):
        cam, up = Part(f"cam-{i}"), Part(f"rod-{i}")
        board(cam, x, .36, .02, WINDOWS[i], SMALL, RISE, .05, "oak" if i % 2 else "cherry", HUES[i])
        camline(cam, x, .36, -.008, SMALL, "oak-deep")
        rod(up, (x, .02, .36+SMALL+.012), (x, .02, 1.10), .013, "thread", 5)
        up.add(*ball(.022, (x, .02, .36+SMALL+.020), n=6, m=4), "gilt")
        up.add(*ball(.052, (x, .02, 1.12), n=8, m=5), HUES[i])
        cams.append(cam)
        rods.append(up)
    # The doll as a flat figure: a disc for its head, and its arms in the colours of what moves them.
    y = .12
    flat(p, [(-.36, 1.36), (.36, 1.36), (.15, 1.68), (-.15, 1.68)], y, "hakama")
    flat(p, [(-.16, 1.68), (.16, 1.68), (.20, 1.94), (.08, 2.0), (-.08, 2.0), (-.20, 1.94)], y-.002, "kimono")
    disc(p, 0, 2.13, .142, y-.004, "teal", 32)
    small_head(p, scaled((0,.054,2.115),.098) @ turned(-70))
    for side in (-1,1):
        bar(p,(side*.096,1.98),(-side*.072,1.715),.018,y-.007,"collar")
        for k in (1,2,3):
            bar(p,(side*.035*k,1.659),(side*.09*k,1.376),.01,y-.007,"gilt-deep")
    bar(p,(-.167,1.68),(.167,1.68),.042,y-.008,"sash")
    stroke(p, [(-.19, 1.90), (-.42, 1.78), (-.24, 1.72)], .085, y-.006, "teal")
    stroke(p, [(.19, 1.90), (.62, 1.86)], .085, y-.006, "gilt")
    disc(p, -.20, 1.71, .050, y-.010, "teal", 12)
    stroke(p, [(.62, 2.20), (.70, 2.06), (.72, 1.86), (.70, 1.66), (.62, 1.52)], .022, y-.008, "sash")
    stroke(p,[(.62,2.20),(-.19,1.71),(.62,1.52)],.008,.101,"thread")
    bar(p,(-.21,1.71),(.81,1.912),.012,.095,"straw")
    disc(p,.694,1.878,.048,.091,"gilt",14)
    measuring.done("sevencams", [p, *cams, *rods])


# --- the open box ---
AXLE = (.18, .50)
DRUM = (-.52, .50)


def springbox():
    """The box without its front and its right side. The boards sit on one axle, one behind the other: look at it from the right."""
    start()
    p, front = Part("box"), Part("front")
    box(p, (0, 0, .025), (2.0, 1.12, .05), "lacquer-lit")
    box(p, (0, .545, .55), (2.0, .03, 1.02), "lacquer")
    box(p, (-.985, 0, .55), (.03, 1.12, 1.02), "lacquer")
    box(p, (.975, .535, .55), (.05, .05, 1.02), "lacquer-lit")
    box(p, (0, .32, 1.075), (2.06, .54, .05), "lacquer-lit")
    flat(front, [(-.94, .06), (.94, .06), (.94, 1.05), (-.94, 1.05)], -.565, "collar")
    for i in range(1, 4):
        bar(front, (-.94+.47*i, .06), (-.94+.47*i, 1.03), .016, -.568, "gilt-deep")
    bar(front, (-.94, .55), (.94, .55), .016, -.570, "gilt-deep")
    trim(front,1.83,.553,-.579,.938,"lacquer-lit")
    for i in range(8):
        x, z = -.704+.47*(i%4), .304+.493*(i//4)
        def painted(u,v,h):
            return u,-.583-h,v
        brocade(front,painted,x,z,.109,"curtain" if i%2 else "hakama")
        bent(front,x,z,.138,.149,0,360,-.58,"braid",28)
    # The spring: a long strip of brass, rolled up.
    spring, axle, wheel, pivot = Part("spring"), Part("axle"), Part("wheel"), Part("pivot")
    turns, steps = 3, 112
    curl = [((.045+.235*i/steps), 2*pi*turns*i/steps) for i in range(steps+1)]
    facing(spring,(DRUM[0],-.344,DRUM[1]),.314,.055,"hollow",40)
    bent(spring,*DRUM,.298,.324,0,360,-.407,"gilt-deep",48)
    bent(spring,*DRUM,.294,.300,0,360,-.408,"collar",48)
    ribbon = [(DRUM[0]+q*cos(a), DRUM[1]+q*sin(a)) for r, a in curl for q in (r-.016, r+.016)]
    spring.add([(x, -.42, z) for x, z in ribbon], [(2*i, 2*i+1, 2*i+3, 2*i+2) for i in range(steps)], "gilt")
    disc(spring, *DRUM, .046, -.424, "gilt-deep", 16)
    facing(spring,(DRUM[0],-.421,DRUM[1]),.028,.029,"gilt",12)
    bar(spring,(-.538,.5),(-.502,.5),.009,-.453,"graphite")
    facing(wheel, (DRUM[0], .53, DRUM[1]), .030, .90, "gilt-deep", 4)

    def gear(part, x, z, y, r, teeth, of):
        edge = []
        for i in range(teeth):
            for off,scale in [(-.5,.937),(-.285,.937),(-.182,1.058),(.182,1.058),(.285,.937)]:
                a = 2*pi*(i+off+(.5 if x>0 else 0))/teeth
                edge.append((x+scale*r*cos(a),z+scale*r*sin(a)))
        for i in range(6):
            a = i*pi/3
            disc(part,x+.21*cos(a),z+.21*sin(a),.052,y-.024,"lacquer",12)
        bent(part,x,z,.266,.283,0,360,y-.023,"braid",32)
        part.add(*rings([[(u, y+.02, v) for u, v in edge], [(u, y-.02, v) for u, v in edge]], low=False), of)

    gear(wheel, *DRUM, .505, .35, 16, "gilt-deep")
    gear(axle, *AXLE, .505, .35, 16, "gilt")
    facing(axle, (AXLE[0], .53, AXLE[1]), .032, .82, "gilt", 5)
    boards, lever, string = Part("boards"), Part("lever-0"), Part("string-0")
    for i in range(7):
        y = -.14+.098*i
        board(boards, *AXLE, y, WINDOWS[i], .235, .085, .030, "oak" if i % 2 else "cherry", "gilt", 64, 2)
    camline(boards,*AXLE,-.158,.235,"oak-deep")
    box(lever, (.26, 0, 0), (.78, .030, .024), "cherry")
    for x, c in [(.58, "thread-red"), (.52, "thread")]:
        rod(string, (x, 0, 0), (x, 0, .53), .0065, c, 3)
    along = [move(AXLE[0], -.14+.098*i, AXLE[1]+.25) for i in range(7)]
    # What they turn about: the boards push one end up, and the other draws the strings down.
    rod(pivot, (AXLE[0]+.30, -.18, AXLE[1]+.25), (AXLE[0]+.30, .53, AXLE[1]+.25), .018, "gilt", 3)
    # The doll: the strings go up into its lap. The left hand has the bow; the right goes up and down.
    to = scaled((.66, .12, 1.10), 1.05, deep=.86)
    p.add(*lathe([(.412,.0),(.43,.048),(.37, .20),(.21,.36)], 16, False, False), "brocade", to)
    for i in range(-3,4):
        a = i*pi/8
        p.add(*tube([(r*sin(a),-r*cos(a),z) for r,z in [(.436,.04),(.375,.20),(.218,.359)]],.007,4),"braid",to)
    p.add(*lathe([(.439,.036),(.435,.059)],16,False,False),"sash",to)
    p.add(*lathe([(.20, .34), (.235, .50), (.225, .64), (.055, .745)], 8, False, False), "kimono", to)
    rod(p, (.66, .10, 1.84), (.66, .10, 1.94), .055, "gofun", 5)
    p.add(*lathe([(.218, .335), (.230, .40)], 7, False, False), "sash", to)
    lapels(p, to)
    small_head(p, scaled((.66, .10, 2.06), .17) @ turned(-70))
    arm = Part("arm")
    sleeve(arm, (.54, .02, 1.76), (.06, -.16, 1.76), .095, .062)
    rod(arm, (.07, -.16, 1.76), (.0, -.17, 1.76), .030, "gofun")
    hand(arm, (-.04, -.17, 1.76), .05)
    sleeve(p, (.78, .02, 1.76), (1.10, -.14, 1.80), .090, .060)
    hand(p, (1.17, -.15, 1.80), .050)
    p.add(*tube([(1.08, -.15, 2.26), (1.17, -.15, 2.02), (1.20, -.15, 1.80), (1.17, -.15, 1.60), (1.08, -.15, 1.42)], [.008, .013, .016, .013, .008], 3), "gilt-deep")
    rod(p, (1.08, -.15, 1.42), (1.08, -.15, 2.26), .005, "thread", 3)
    measuring.done("springbox", [p, front, spring, axle, wheel, pivot, boards, lever, string, arm], more=[("lever", along), ("string", along)])


# --- the face ---
SIDE, FACE = .82, 1.02


def dollface():
    """The same head twice, each with its target: one that is hit, and one that is not."""
    start()
    p = Part("stand")
    bust, own = Part("bust-0"), Part("head-0")
    coat(bust, scaled((0, .03, .60), 2.1), bust=True)
    face(own, scaled((0, 0, FACE), .345))
    twice = [move(-SIDE), move(SIDE)]
    marks = []
    for i, x in enumerate((-SIDE, SIDE)):
        mark = Part(f"mark-{i}")
        at = (x+.60*(-1 if i == 0 else 1), .22, 1.52)
        q = mark
        q.add(*lathe([(.27, -.03), (.27, 0)], 40), "plank-deep", move(*at) @ turned(90, "X"))
        for k, (r, c) in enumerate([(.255, "paperwhite"), (.195, "slate"), (.13, "paperwhite"), (.068, "slate")]):
            disc(q, at[0], at[2], r, at[1]-.004-.004*k, c, 40)
        rod(q, (at[0], at[1]+.02, .02), (at[0], at[1]+.02, at[2]), .022, "timber")
        if i == 0:
            # As by the other target: from the left, with its feathers at the end.
            tip, tail = (at[0], at[1]-.03, at[2]), (at[0]-.42, at[1]-.20, at[2]+.02)
            rod(q, tail, tip, .013, "straw", 5)
            for up in (1, -1):
                u, v = tail[0], tail[2]
                quad = [(u+.01, v), (u+.14, v-.006), (u+.11, v+up*.05), (u-.03, v+up*.05)]
                flat(q, quad[::up], tail[1]-.02, "thread-red")
        else:
            flat(q, [(at[0]-.34, .30), (at[0]+.34, .30), (at[0]+.34, 2.0), (at[0]-.34, 2.0)], at[1]+.06, "curtain")
            rod(q, (at[0]-.36, at[1]+.06, 2.0), (at[0]+.36, at[1]+.06, 2.0), .018, "timber")
        marks.append(mark)
    box(p, (0, .02, .01), (3.4, .90, .02), "plank")
    measuring.done("dollface", [p, bust, own, *marks], least=.70, more=[("bust", twice), ("head", twice)])


# --- the box for brushes ---
def lockdrawer():
    """The drawer opens only when its knob has been turned."""
    start()
    p, drawer, knob = Part("case"), Part("drawer"), Part("knob")
    wide, deep, foot, top = 1.5, 1.0, .06, .78
    box(p, (0, 0, foot/2), (wide+.08, deep+.06, foot), "oak-deep", .01)
    box(p, (0, 0, top), (wide+.06, deep+.05, .05), "oak", .012)
    for x in (-wide/2+.03, wide/2-.03):
        box(p, (x, 0, (foot+top)/2), (.06, deep, top-foot), "oak")
    box(p, (0, deep/2-.03, (foot+top)/2), (wide, .06, top-foot), "oak")
    box(p, (0, 0, .47), (wide-.12, deep, .04), "oak-deep")
    # Under the lid: a false front with the grain of its wood.
    box(p, (0, -deep/2+.03, .625), (wide-.12, .05, .27), "oak")
    for x, z, w in [(-.5, .66, .30), (-.1, .60, .42), (.32, .67, .26), (.1, .70, .2), (-.42, .57, .2)]:
        bar(p, (x, z), (x+w, z+.012), .007, -deep/2+.003, "oak-deep")
    for x in (-wide/2+.03, wide/2-.03):
        for z in (.12, .72):
            box(p, (x, -deep/2-.004, z), (.075, .012, .075), "gilt")
    box(drawer, (0, -deep/2+.03, .265), (wide-.14, .05, .355), "cherry", .006)
    for x, z, w in [(-.55, .33, .34), (.2, .35, .36), (-.4, .20, .26), (.24, .18, .32)]:
        bar(drawer, (x, z), (x+w, z-.010), .007, -deep/2+.003, "cherry-deep")
    box(drawer, (0, -.02, .10), (wide-.18, deep-.16, .02), "cherry-deep")
    for x in (-wide/2+.10, wide/2-.10):
        box(drawer, (x, -.02, .19), (.02, deep-.16, .19), "cherry-deep")
    box(drawer, (0, deep/2-.13, .19), (wide-.2, .02, .19), "cherry-deep")
    # Corner fittings, brass key plate and a pattern of plum branches on the lid.
    trim(drawer,1.306,.266,-.499,.307,"braid")
    trim(p,1.322,.623,-.499,.213,"gilt-deep")
    for x in (-.721,.721):
        for z in (.121,.72):
            for dx,dz in [(-.021,-.021),(.021,.021)]:
                facing(p,(x+dx,-.508,z+dz),.008,.006,"gilt-deep",8)
    def topcoat(x,y,h):
        return x,y,top+.025+h
    for a,b in [(-.735,.735),(-.713,.713)]:
        for side in (-1,1):
            box(p,(0,side*(b-.267),.806),(2*b,.006,.002),"braid")
            box(p,(side*b,0,.806),(.006,2*(b-.267),.002),"braid")
    for branch in [[(-.67,-.345),(-.45,-.103),(-.22,-.061),(.106,.24),(.375,.336)],
                   [(-.44,-.115),(-.34,.076),(-.39,.269)], [(-.25,-.07),(.089,.02),(.283,-.067),(.50,-.03)]]:
        p.add(*tube(kit.curve([(x,y,.809) for x,y in branch],4),.008,5),"lacquer")
    for i,(u,v,r) in enumerate([(-.54,-.13,.08),(-.38,.20,.075),(-.293,.096,.051),(-.245,-.05,.092),(-.026,.18,.078),
                                (.109,.217,.044),(.23,.328,.068),(.295,-.029,.084),(.426,-.082,.045),(.55,.0,.059)]):
        brocade(p,topcoat,u,v,r,"gilt" if i%2 else "collar")
    for x in [-.522,-.094,.44]:
        box(drawer,(x,-.015,.162),(.012,.824,.101),"cherry",.003)
    # What one writes with: brushes, a stone and a stick of ink.
    for k, (x, c) in enumerate([(-.42, "straw"), (-.30, "bark"), (-.18, "straw")]):
        rod(drawer, (x, -.36, .15), (x+.03, .20, .15), .018, c)
        drawer.add(*tube([(x-.004,-.442,.15),(x,-.398,.15),(x,-.36,.15)],[.002,.023,.018],10),"hair")
        for v in (-.36,.161):
            rod(drawer,(x+.05*(v+.36),v,.15),(x+.05*(v+.36),v+.025,.15),.019,"gilt",10)
    box(drawer, (.28, -.14, .15), (.34, .46, .07), "slate", .01)
    box(drawer, (.28, -.20, .186), (.24, .26, .006), "soot")
    box(drawer, (.54, -.14, .14), (.07, .26, .05), "soot")
    at = (0, -deep/2-.002, .265)
    for i in range(8):
        a = pi*i/4
        disc(drawer,.079*cos(a),.265+.079*sin(a),.04,-.502,"lacquer",18)
        disc(drawer,.094*cos(a),.265+.094*sin(a),.011,-.505,"gilt",10)
    bent(drawer,0,.265,.061,.081,0,360,-.505,"gilt",36)
    facing(knob, at, .070, .012, "gilt-deep", 16)
    facing(knob, (0, at[1]-.010, at[2]), .030, .035, "gilt", 10)
    box(knob, (0, at[1]-.060, at[2]), (.15, .034, .040), "gilt", .010)
    box(knob,(0,-.579,.265),(.10,.005,.014),"lacquer-lit",.002)
    for u in (-.058,.058):
        knob.add(*ball(.012,(u,-.578,.265),n=8,m=5),"gilt-deep")
    measuring.done("lockdrawer", [p, drawer, knob])


# --- what one can make at home ---
OFF, ROUND, HUB = .15, .40, (0, .60)


def papercam():
    """A round piece of card on a pencil that does not go through its middle; the stick of a paper bird stands on it."""
    start()
    p, wheel, pencil, bird, foot = Part("box"), Part("wheel"), Part("pencil"), Part("bird"), Part("foot")
    box(p, (0, .16, .02), (1.60, .92, .04), "card-deep")
    box(p, (0, .58, .62), (1.60, .04, 1.20), "card")
    for x in (-.78, .78):
        box(p, (x, .16, .62), (.04, .88, 1.20), "card")
    for x in (-.42, .42):
        box(p, (x, .16, 1.235), (.76, .92, .03), "card-deep")
    for y in (-.14, .46):
        box(p, (0, y+.0, 1.235), (.10, .30, .03), "card-deep")
    # Corrugated cut edges and a rolled-paper guide for the vertical stick.
    for x in (-.78,.78):
        strip = [(x+(.012 if i%2 else -.012),-.284,.043+i*.022) for i in range(54)]
        p.add(*tube(strip,.004,4),"straw")
        for z in (.145,1.119):
            box(p,(x,-.285,z),(.044,.012,.087),"straw")
    for u in (-.42,.42):
        for z in (.02,1.235):
            box(p,(u,-.303,z),(.753,.009,.007),"straw")
    p.add(*lathe([(.036,1.25),(.036,1.328),(.021,1.328),(.021,1.25)],14,False,False),"paperwhite",move(0,.13))
    disc(p, *HUB, .055, .555, "soot", 18)
    box(p, (0, -.27, (HUB[1]-.052)/2), (.20, .03, HUB[1]-.052), "card-deep")
    cx, cz = HUB[0], HUB[1]+OFF
    wheel.add(*lathe([(ROUND, -.02), (ROUND, .02)], 64), "paperwhite", move(cx, .13, cz) @ turned(90, "X"))
    disc(wheel,cx,cz,.019,.104,"rust",14)
    bent(wheel,*HUB,.052,.087,0,360,.101,"gilt-deep",32)
    for i in range(24):
        a = pi*i/12
        r = .36 if i%3 else .344
        bar(wheel,(cx+r*cos(a),cz+r*sin(a)),(cx+.384*cos(a),cz+.384*sin(a)),.008,.103,"teal")
    for r in (.34, .30):
        line = [(cx+r*cos(a*pi/24), cz+r*sin(a*pi/24)) for a in range(49)]
        stroke(wheel, line, .012, .106, "rust" if r > .32 else "teal")
    rod(pencil, (HUB[0], .56, HUB[1]), (HUB[0], -.42, HUB[1]), .052, "pencil", 6)
    pencil.add(*lathe([(.052, 0), (.018, .11)], 6), "bark", move(HUB[0], -.42, HUB[1]) @ turned(90, "X"))
    pencil.add(*lathe([(.018, .11), (.003, .16)], 6), "graphite", move(HUB[0], -.42, HUB[1]) @ turned(90, "X"))
    edge = HUB[1]+OFF+ROUND
    rod(bird, (0, .13, edge+.012), (0, .13, 1.72), .014, "straw", 6)
    box(foot, (0, .13, edge+.008), (.24, .12, .034), "teal")
    # A bird that is folded out of a sheet: two wings, a neck and a tail.
    z, y = 1.72, .13
    for side in (1,-1):
        def fold(vertices,c):
            both(bird,[(x,y+side*d,z+v) for x,d,v in vertices],[tuple(range(len(vertices)))],c)
        flank = (0,.09,.036)
        peak = (.068,0,.168)
        tail = (-.473,0,.324)
        neck = (.307,.016,.351)
        fold([tail,(-.131,.024,.048),flank],"paperwhite")
        fold([tail,flank,peak],"collar")
        fold([flank,peak,neck,(.159,.058,.046)],"paperwhite")
        fold([flank,(.159,.058,.046),(.014,.009,-.012),(-.131,.024,.048)],"teal")
        fold([neck,(.379,.013,.333),(.457,0,.245),(.289,.018,.289)],"vermilion")
        fold([neck,(.317,0,.375),(.379,.013,.333)],"paperwhite")
        tip=(-.219 if side<0 else -.044,.47,.308 if side<0 else .378)
        for j, c in enumerate(["curtain-deep","teal","enamel-cream","teal","curtain"]):
            fold([(-.14+j*.055,.075,.092),tip,(-.085+j*.055,.075,.092)],c)
        bird.add(*ball(.010,(.32,y+side*.019,z+.331),n=8,m=4),"hair")
    rod(bird,(0,.083,z+.015),(0,.18,z+.015),.024,"card-deep",8)
    measuring.done("papercam", [p, wheel, pencil, bird, foot])
