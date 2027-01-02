"""A wire that goes round a magnet, and what came of it. Metres, Z up, audience at -Y.
How the parts go, and about what, is in src/props/modelled/faraday.ts.
A current is amber where it flows. It always goes down the wire, and the red end of a magnet is its north: so all that goes
round, needles, arrows or the wire, goes with the clock as seen from above."""
from math import atan2, cos, hypot, pi, sin
from random import Random

from mathutils import Matrix, Vector

import kit
import measuring
from karakuri import Part, both
from kit import ball, block, lathe, tube
from measuring import arc, bar, disc, flat, move, stroke, turned
from whichlight import box, facing, rod

OWN = {
    "bench": (0.50, 0.36, 0.27), "bench-deep": (0.36, 0.25, 0.20), "bench-lit": (0.62, 0.47, 0.35),
    "wire": (0.72, 0.46, 0.31), "wire-deep": (0.52, 0.32, 0.23), "cotton": (0.82, 0.74, 0.58),
    "moss-wire": (0.42, 0.53, 0.45), "live": (0.99, 0.80, 0.42), "flash": (1.0, 0.95, 0.76),
    "north": (0.69, 0.33, 0.29), "north-deep": (0.52, 0.24, 0.22), "south": (0.34, 0.43, 0.56), "south-deep": (0.25, 0.32, 0.43),
    "quick": (0.76, 0.79, 0.82), "quick-lit": (0.89, 0.91, 0.92), "pane": (0.62, 0.72, 0.72), "pane-lit": (0.80, 0.87, 0.85), "pane-deep": (0.46, 0.56, 0.57),
    "ironwork": (0.35, 0.36, 0.41), "ironwork-lit": (0.49, 0.51, 0.56), "ironwork-deep": (0.24, 0.25, 0.30),
    "sheet-paper": (0.92, 0.88, 0.77), "sheet-low": (0.80, 0.74, 0.61), "inked": (0.27, 0.25, 0.31), "faint": (0.62, 0.58, 0.51), "redink": (0.68, 0.32, 0.28),
    "hide": (0.47, 0.27, 0.23), "hide-deep": (0.33, 0.19, 0.18), "gilding": (0.82, 0.66, 0.38), "thread": (0.93, 0.88, 0.74),
    "plate-copper": (0.74, 0.49, 0.36), "plate-copper-deep": (0.58, 0.36, 0.27), "zinc": (0.60, 0.64, 0.68),
    "boardnight": (0.18, 0.21, 0.29), "boardnight-lit": (0.27, 0.31, 0.41), "unseen": (0.55, 0.68, 0.74), "unseen-lit": (1.0, 0.86, 0.52),
    "wallstone": (0.70, 0.66, 0.59), "wallstone-lit": (0.80, 0.76, 0.68), "wallstone-deep": (0.55, 0.51, 0.46), "doorgreen": (0.28, 0.38, 0.37), "doorgreen-lit": (0.38, 0.49, 0.47), "darkness": (0.12, 0.12, 0.16),
    "sawdust": (0.80, 0.69, 0.50), "sawdust-deep": (0.68, 0.56, 0.39), "fence": (0.63, 0.30, 0.28), "fence-lit": (0.84, 0.76, 0.58),
    "bay": (0.52, 0.33, 0.24), "white-horse": (0.86, 0.83, 0.76), "mane": (0.24, 0.20, 0.21), "rider": (0.36, 0.45, 0.60), "skin": (0.80, 0.62, 0.51),
    "water": (0.32, 0.49, 0.56), "water-deep": (0.21, 0.35, 0.43), "water-lit": (0.68, 0.81, 0.83), "fishy": (0.60, 0.66, 0.68), "fishy-lit": (0.83, 0.84, 0.80), "fishy-deep": (0.42, 0.49, 0.54), "shade": (0.15, 0.25, 0.32), "corky": (0.74, 0.38, 0.30),
    "grassy": (0.46, 0.55, 0.38), "bank": (0.45, 0.37, 0.29), "roofing": (0.47, 0.31, 0.30), "housewall": (0.84, 0.78, 0.66), "unlit": (0.26, 0.29, 0.36),
    "dust": (0.24, 0.24, 0.28), "under": (0.83, 0.77, 0.67), "under-n": (0.83, 0.69, 0.60), "under-s": (0.74, 0.74, 0.71), "phone": (0.24, 0.25, 0.30), "tin": (0.64, 0.68, 0.69), "bagged": (0.80, 0.85, 0.84), "tray": (0.40, 0.52, 0.52),
    "ember": (0.90, 0.55, 0.26), "hot": (0.95, 0.60, 0.34),
}

MADE = (
    "wiredance", "bindery", "bottlespark", "drawnbook", "porterdoor", "needlering",
    "circlepage", "circlerises", "horsering", "swapcards", "coilneedle", "ringcoils",
    "threenotes", "tuggedline", "spundisc", "unseenlines", "wheelhouse", "irondust",
    "linestosigns", "hometray", "madeplain", "smallgear", "tablebook",
    "oneloaf", "threecrossed", "labshelf",
    "drawnround", "barmagnet", "woundtube", "followmagnet", "fantrain",
    "platelines", "tubelines", "ringlines", "radiowave", "sketchbook", "smithanvil",
)


def start():
    measuring.fresh()
    kit.STUFFS.update({key: (rgb, 0.0) for key, rgb in OWN.items()})


def laid(part, to, draw):
    """What is drawn upright, as on a board, laid down or leant: `draw` gets a part to draw it on."""
    own = Part("own")
    draw(own)
    first = len(part.places)
    part.places += [to @ p for p in own.places]
    part.faces += [[first + i for i in face] for face in own.faces]
    part.stuffs += own.stuffs


def leant(x, y, z, degrees):
    """So far from upright: 90 lies on its back."""
    return move(x, y, z) @ turned(-degrees, "X")


# --- what more than one of them has ---
def bench(p, wide=3.4, deep=1.1, y=0.0):
    """Its top is at z = .08."""
    box(p, (0, y, .04), (wide, deep, .08), "bench", .012)
    box(p, (0, y-deep/2-.004, .035), (wide-.06, .01, .03), "bench-deep")


def cell(p, x, y, foot=.08, n=7, wide=.62):
    """Plates of two metals in a trough: that is where the current comes from."""
    box(p, (x, y, foot+.11), (wide, .34, .22), "bench-deep", .01)
    for i in range(n):
        box(p, (x-wide/2+wide*(i+.7)/(n+.4), y, foot+.23), (.030, .28, .17), "plate-copper" if i % 2 else "zinc")


def dial(p, x, y, foot=.08, s=1.0):
    """A box with a needle that moves when there is a current. Its needle turns about (x, foot+.24s)."""
    box(p, (x, y, foot+.40*s), (.84*s, .20, .80*s), "bench-lit", .02)
    front = y-.104
    disc(p, x, foot+.42*s, .345*s, front, "sheet-paper", 26)
    pivot = foot+.24*s
    for k in range(-3, 4):
        a = k*18*pi/180
        r0, r1 = (.40 if k else .37)*s, .45*s
        bar(p, (x+r0*sin(a), pivot+r0*cos(a)), (x+r1*sin(a), pivot+r1*cos(a)), (.016 if k else .026)*s, front-.003, "inked" if k else "redink")


def wrapped(q, line, r, of, deep, thick=.022, n=7):
    """Wire that is wound close about a rod along a line, a turn for every second place of it."""
    places, faces = tube(line, [r+thick*(1 if k % 4 in (1, 2) else .25) for k in range(len(line))], n)
    for k in range(len(line)-1):
        side = faces[k*n:(k+1)*n]
        used = sorted({i for f in side for i in f})
        q.add([places[i] for i in used], [tuple(used.index(i) for i in f) for f in side], of if k % 4 in (0, 1) else deep)


def pointer(x, y, foot=.08, s=1.0, name="pointer"):
    q = Part(name)
    front, pivot = y-.114, foot+.24*s
    flat(q, [(x-.020*s, pivot-.05*s), (x+.020*s, pivot-.05*s), (x+.012*s, pivot+.30*s), (x, pivot+.40*s), (x-.012*s, pivot+.30*s)], front, "ironwork-deep")
    disc(q, x, pivot, .042*s, front-.004, "gilding", 12)
    return q


def magnet(p, a, b, wide, y=0.0, deep=None):
    """A bar that stands or lies in the plane of the picture; its red end is at `b`."""
    (ax, az), (bx, bz) = a, b
    mx, mz, long = (ax+bx)/2, (az+bz)/2, hypot(bx-ax, bz-az)
    upright = abs(bz-az) > abs(bx-ax)
    deep = deep or wide
    for (cx, cz), of in (((ax+mx)/2, (az+mz)/2), "south"), (((bx+mx)/2, (bz+mz)/2), "north"):
        box(p, (cx, y, cz), (wide, deep, long/2) if upright else (long/2, deep, wide), of, .008)


def field(a, first, far=2.2, step=.02):
    """A line of the force of a magnet with its poles at x = a, the red one, and x = -a: from the one to the other."""
    x, z = a+.05*cos(first), .05*sin(first)
    line = [(x, z)]
    for _ in range(900):
        gx = gz = 0.0
        for pole, sign in ((a, 1), (-a, -1)):
            r = hypot(x-pole, z)**3
            gx += sign*(x-pole)/r
            gz += sign*z/r
        g = hypot(gx, gz)
        x, z = x+step*gx/g, z+step*gz/g
        line.append((x, z))
        if hypot(x+a, z) < .05 or hypot(x, z) > far:
            break
    return line


def evenly(line, many):
    """So many places on it, as far from each other."""
    reach = [0.0]
    for a, b in zip(line, line[1:]):
        reach.append(reach[-1]+hypot(b[0]-a[0], b[1]-a[1]))
    out, k = [], 0
    for i in range(many):
        want = reach[-1]*i/(many-1)
        while k < len(line)-2 and reach[k+1] < want:
            k += 1
        t = (want-reach[k])/((reach[k+1]-reach[k]) or 1)
        out.append(tuple(u+(v-u)*min(1, max(0, t)) for u, v in zip(line[k], line[k+1])))
    return out


# Where the lines that are drawn leave the pole, in degrees up from straight on to the other one.
LEAVES = (28, 46, 60, 71, 82)
POLE = .52


def drawn(first, many=17):
    return evenly(field(POLE, pi-first*pi/180), many)


def capital(p, word, x, z, high, y, of, wide=.10):
    """Letters of straight strokes, each in a box .6 wide and 1 high."""
    shapes = {
        "E": [[(.52, 1), (0, 1), (0, 0), (.52, 0)], [(0, .52), (.42, .52)]], "L": [[(0, 1), (0, 0), (.5, 0)]],
        "C": [[(.56, .84), (.40, 1), (.16, 1), (0, .80), (0, .20), (.16, 0), (.40, 0), (.56, .16)]],
        "T": [[(0, 1), (.6, 1)], [(.3, 1), (.3, 0)]], "R": [[(0, 0), (0, 1), (.40, 1), (.54, .86), (.54, .64), (.40, .50), (0, .50)], [(.28, .50), (.56, 0)]],
        "I": [[(.12, 1), (.12, 0)]], "Y": [[(0, 1), (.3, .5), (.6, 1)], [(.3, .5), (.3, 0)]],
    }
    for letter in word:
        for k, line in enumerate(shapes[letter]):
            stroke(p, [(x+u*high, z+v*high) for u, v in line], wide*high, y-.0006*k, of)
        x += (.42 if letter == "I" else .80)*high


def scribble(p, x, z, wide, rows, gap, y, of="faint", seed=1):
    """Lines of writing that nobody can read."""
    rng = Random(seed)
    for k in range(rows):
        at, end = x, x+wide*(rng.uniform(.55, .95) if k == rows-1 else rng.uniform(.88, 1))
        while at < end-.03:
            long = min(rng.uniform(.07, .19), end-at)
            bar(p, (at, z-gap*k), (at+long, z-gap*k), gap*.24, y, of)
            at += long+.035


def ringed(p, x, z, r, y, of, wide=.018, n=30, a=90, b=450):
    stroke(p, arc(x, z, r, a, b, n), wide, y, of)


def arrowed(p, a, b, wide, y, of, head=.05):
    (ax, az), (bx, bz) = a, b
    w = atan2(bz-az, bx-ax)
    tip = (bx-head*cos(w), bz-head*sin(w))
    bar(p, a, tip, wide, y, of)
    flat(p, [(bx, bz), (tip[0]-head*.62*sin(w), tip[1]+head*.62*cos(w)), (tip[0]+head*.62*sin(w), tip[1]-head*.62*cos(w))], y-.001, of)


def around(x, z, r, k, many, half):
    """The ends of a short arrow that lies along a round, and goes with the clock."""
    a = pi/2-2*pi*k/many
    cx, cz, wx, wz = x+r*cos(a), z+r*sin(a), sin(a), -cos(a)
    return (cx-half*wx, cz-half*wz), (cx+half*wx, cz+half*wz)


def bowl(p, x, y, foot, r, high, lit="pane-lit", n=22):
    """Glass: its back is seen through its front, of which there are but edges."""
    half = n//2+1 if n < 22 else 12
    wall = [(x+r*cos(a), y+r*sin(a)) for a in (pi*i/half for i in range(half+1))]
    places = [(u, v, foot) for u, v in wall]+[(u, v, foot+high) for u, v in wall]
    p.add(places, [(i+1, i, half+1+i, half+2+i) for i in range(half)], "pane")
    for z, w in ((foot+high, .016), (foot+.01, .020)):
        p.add(*tube([(x+r*cos(2*pi*i/n), y+r*sin(2*pi*i/n), z) for i in range(n)], w, 4 if n == 22 else 3, True), lit)
    p.add(*lathe([(r, foot), (r, foot+.008)], n), "pane-deep", move(x, y))


def pool(p, x, y, z, r, n=22, foot=None):
    """Quicksilver in a glass, down to its foot if that is said."""
    p.add(*lathe([(r, z-.02 if foot is None else foot), (r, z)], n, False), "quick", move(x, y))
    p.add([(x+r*t*cos(a), y+r*t*sin(a), z+.004) for t in (.66, .84) for a in (pi*(.62+.06*i) for i in range(6))], [(i+1, i, 6+i, 7+i) for i in range(5)], "quick-lit")


# --- the wire that goes round (1, 14) ---
CUP_R, CUP_FOOT, CUP_HIGH, QUICK = .46, .08, .50, .40
HOOK = 1.62


def hung(name, r, of):
    """From the hook over the magnet to the quicksilver; it stands to the right in the file."""
    q = Part(name)
    q.add(*tube([(0, 0, HOOK), (.03, 0, HOOK-.10), (.20, 0, .82), (.30, 0, QUICK-.02)], r, 5), of)
    return q


def wiredance():
    start()
    p = Part("desk")
    bench(p, 3.5, 1.3)
    bowl(p, 0, 0, CUP_FOOT, CUP_R, CUP_HIGH)
    pool(p, 0, 0, QUICK, CUP_R-.012, foot=CUP_FOOT+.012)
    magnet(p, (0, CUP_FOOT+.01), (0, .84), .11)
    # A post behind it, with an arm to over its middle.
    p.add(*lathe([(.15, .08), (.15, .12), (.03, .15), (.026, 1.70)], 8), "gilding", move(0, .56))
    rod(p, (0, .58, 1.68), (0, -.02, 1.68), .022, "gilding", 6)
    p.add(*lathe([(.05, HOOK-.01), (.05, HOOK+.05), (.02, HOOK+.08)], 8), "gilding")
    cell(p, 1.22, .20)
    p.add(*tube([(1.50, .20, .30), (1.52, .34, .62), (1.0, .56, 1.30), (.30, .58, 1.62), (0, .56, 1.68)], .014, 4), "wire")
    p.add(*tube([(.44, -.06, .13), (.58, -.16, .10), (.70, -.16, .10)], .014, 4), "wire")
    rod(p, (.70, -.16, .08), (.70, -.16, .17), .03, "gilding", 6)

    # The notebook leans to those who watch; what is drawn on it is said to be a hint, and nothing more is said of it there.
    def notes(q):
        flat(q, [(-.62, 0), (.62, 0), (.62, .80), (-.62, .80)], .012, "hide")
        for s in (-1, 1):
            flat(q, [(s*.30-.285, .025), (s*.30+.285, .025), (s*.30+.285, .775), (s*.30-.285, .775)], 0, "sheet-paper")
        bar(q, (0, .02), (0, .78), .022, -.002, "sheet-low")
        scribble(q, -.53, .68, .45, 8, .075, -.004, seed=3)
        ringed(q, .30, .44, .19, -.004, "inked", .017, 22)
        disc(q, .30, .44, .026, -.005, "inked", 8)
        for k in range(3):
            arrowed(q, *around(.30, .44, .19, k+.5, 3, .035), .012, -.006, "redink", .05)
        scribble(q, .08, .15, .42, 2, .06, -.004, seed=5)

    laid(p, leant(-1.08, -.44, .10, 52), notes)
    box(p, (-1.08, -.02, .22), (.9, .10, .28), "bench-deep")
    lead = Part("lead")
    rod(lead, (.70, -.16, .165), (.96, .12, .36), .014, "wire", 5)
    rod(lead, (.90, .055, .315), (.98, .14, .375), .026, "gilding", 5)
    measuring.done("wiredance", [p, hung("wire", .020, "wire"), lead], [hung("wire-live", .027, "live")])


# --- the shop where books were bound (2) ---
def bindery():
    """Loose sheets become a book. Or one stands open, at what was in it of electricity."""
    start()
    p = Part("table")
    bench(p, 3.2, 1.0)
    # A frame with threads to sew the sheets on, behind them.
    frame = Part("frame")
    for s in (-1, 1):
        rod(frame, (s*.95, .42, .08), (s*.95, .42, 1.42), .034, "bench-lit", 6)
    rod(frame, (-1.02, .42, 1.36), (1.02, .42, 1.36), .030, "bench-lit", 6)
    for x in (-.30, 0, .30):
        rod(frame, (x, .42, .10), (x, .42, 1.36), .009, "thread", 4)
    sheets = []
    for k in range(5):
        q = Part(f"sheet-{k}")
        box(q, (0, -.02, .125+.052*k), (1.18, .74, .042), "sheet-paper" if k % 2 else "sheet-low", .004)
        sheets.append(q)
    sewn = Part("thread")
    for x in (-.30, 0, .30):
        for k in range(5):
            rod(sewn, (x-.05, -.398, .125+.052*k), (x+.05, -.398, .125+.052*k), .010, "redink", 4)
    # (What they are laid on is the one half of the cover, and is there from the first.)
    cover, under = Part("cover"), Part("under")
    box(cover, (0, -.02, .385), (1.28, .82, .036), "hide", .008)
    box(under, (0, -.02, .093), (1.28, .82, .022), "hide", .006)
    box(cover, (0, -.420, .242), (1.28, .030, .29), "hide-deep", .008)
    for x in (-.42, -.14, .14, .42):
        box(cover, (x, -.440, .242), (.035, .016, .29), "gilding")
    # The open one stands upright, so that a leaf goes round its back.
    stand, leaf = Part("open"), Part("leaf")
    foot, high, wide = .12, 1.42, 1.02
    for s in (-1, 1):
        box(stand, (s*wide/2, .055, foot+high/2), (wide+.04, .03, high+.06), "hide", .006)
        box(stand, (s*wide/2, .015, foot+high/2), (wide-.02, .055, high), "sheet-low", .004)
        flat(stand, [(s*wide/2-wide/2+.02, foot+.01), (s*wide/2+wide/2-.02, foot+.01), (s*wide/2+wide/2-.02, foot+high-.01), (s*wide/2-wide/2+.02, foot+high-.01)], -.016, "sheet-paper")
    scribble(stand, -.92, 1.36, .82, 12, .098, -.020, seed=8)
    capital(stand, "ELECTRICITY", .105, 1.31, .108, -.020, "inked", .15)
    bar(stand, (.10, 1.25), (.93, 1.25), .010, -.020, "inked")
    # A round glass that is turned by a wheel, as such books had them.
    ringed(stand, .36, .86, .165, -.020, "inked", .018, 20)
    ringed(stand, .36, .86, .10, -.021, "faint", .012, 10, 120, 200)
    ringed(stand, .74, .80, .125, -.020, "inked", .018, 18)
    for a, b in (((.36, 1.025), (.74, .925)), ((.36, .695), (.74, .675)), ((.20, .60), (.90, .60)), ((.36, .69), (.36, .60)), ((.74, .675), (.74, .60)), ((.74, .80), (.84, .87))):
        bar(stand, a, b, .015, -.0215, "inked")
    scribble(stand, .10, .48, .82, 4, .085, -.020, seed=9)
    front, back = [(.02, .13), (.99, .13), (.99, 1.52), (.02, 1.52)], -.030
    both(leaf, [(x, back, z) for x, z in front], [(0, 1, 2, 3)], "sheet-paper")

    def side(q, seed):
        scribble(q, .09, 1.36, .82, 12, .098, back-.004, seed=seed)

    side(leaf, 11)
    # What is on its back, for when it has gone over.
    laid(leaf, turned(180, "Z"), lambda q: scribble(q, -.91, 1.36, .82, 12, .098, -back-.004, seed=12))
    measuring.done("bindery", [p, frame, under, *sheets, sewn, cover, stand, leaf])


def bottlespark():
    """A bottle that is turned against a cushion; what gathers jumps from a ball to a ball."""
    start()
    p, bottle, wheel, spark = (Part(it) for it in ("table", "bottle", "wheel", "spark"))
    bench(p, 3.2, 1.0)
    bx, wx = -.22, .92
    bottle.add(*lathe([(.27, .34), (.30, .38), (.30, .95), (.24, 1.08), (.10, 1.18), (.09, 1.32), (.12, 1.36)], 14), "pane", move(bx))
    bottle.add(*lathe([(.075, 1.34), (.07, 1.46)], 8), "corky", move(bx))
    for a in (0, 120, 240):
        # Marks on the glass: it is seen to go round.
        w = a*pi/180
        places = [(bx+.306*cos(w+d), .306*sin(w+d), z) for z in (.46, .88) for d in (-.16, 0, .16)]
        bottle.add(places, [(0, 1, 4, 3), (1, 2, 5, 4)], "pane-lit")
    bottle.add(*lathe([(.12, .20), (.09, .24), (.12, .28), (.05, .29), (.05, .35)], 10), "gilding", move(bx))
    rod(p, (bx, 0, .08), (bx, 0, .22), .03, "ironwork", 6)
    wheel.add(*lathe([(.40, .19), (.36, .24), (.40, .29)], 18), "bench-lit", move(wx))
    for a in range(4):
        w = a*pi/2
        rod(wheel, (wx, 0, .30), (wx+.36*cos(w), .36*sin(w), .30), .020, "bench-deep", 4)
    rod(wheel, (wx+.28, 0, .29), (wx+.28, 0, .56), .036, "hide", 7)
    rod(p, (wx, 0, .08), (wx, 0, .20), .05, "ironwork", 6)
    for s in (-1, 1):
        rod(p, (bx, s*.095, .24), (wx, s*.365, .24), .012, "cotton", 4)
    # The cushion, on a spring.
    box(p, (bx, .36, .68), (.26, .12, .44), "hide", .03)
    rod(p, (bx, .44, .08), (bx, .42, .66), .024, "ironwork", 5)
    for x, r, z in ((-1.02, .125, .72), (-1.36, .085, .72)):
        p.add(*lathe([(.09, .08), (.09, .11), (.022, .13), (.022, z)], 8), "pane-lit" if r > .1 else "ironwork", move(x))
        p.add(*ball(r, (x, 0, z), n=12, m=8), "gilding")
    rod(p, (-.90, 0, .72), (-.56, 0, .72), .016, "gilding", 5)
    for z in (.64, .72, .80):
        rod(p, (-.56, 0, .72), (-.525, 0, z), .008, "gilding", 4)
    line = [(-1.145, .72), (-1.170, .79), (-1.20, .66), (-1.230, .77), (-1.275, .72)]
    stroke(spark, line, .030, -.135, "flash")
    for k in range(8):
        a = k*pi/4+.3
        bar(spark, (-1.21+.13*cos(a), .72+.14*sin(a)), (-1.21+.24*cos(a), .72+.26*sin(a)), .018, -.133, "live")
    measuring.done("bottlespark", [p, bottle, wheel], [spark])


# --- to draw, and to send it (3) ---
def sharp(q):
    """A pencil, with its point at (0, -.04, .50)."""
    rod(q, (.04, -.05, .56), (.32, -.12, .95), .030, "wire-deep", 6)
    rod(q, (.012, -.043, .521), (.04, -.05, .56), .017, "sheet-low", 6)
    rod(q, (0, -.040, .50), (.014, -.043, .522), .008, "inked", 4)


def drawnround():
    """A round about a dot, piece by piece, and arrows that tell which way it goes: there is no more to be drawn."""
    start()
    desk, sheet, pencil, y = Part("desk"), Part("paper"), Part("pencil"), -.006
    bench(desk, 3.4, .8, .10)
    box(sheet, (0, .02, .98), (3.0, .03, 1.76), "bench-lit", .01)
    flat(sheet, [(-1.42, .16), (1.42, .16), (1.42, 1.80), (-1.42, 1.80)], 0, "sheet-paper")
    middle, arcs, ways = Part("dot"), [], []
    disc(middle, 0, .98, .055, y, "redink", 14)
    # (Each but the first is as long as all before it, so it can come out from under those: the line ends where the pencil is.)
    for k in range(6):
        q = Part(f"arc-{k}")
        long = 360/2**(5 if k == 0 else 6-k)
        since = 0 if k == 0 else long
        many = max(2, round(long/11.25)+1)
        line = [(.56*sin(a), .98+.56*cos(a)) for a in ((since+long*i/(many-1))*pi/180 for i in range(many))]
        stroke(q, line, .030, y-.0002*k, "inked")
        arcs.append(q)
    for k in range(4):
        q = Part(f"way-{k}")
        a = (45-90*k)*pi/180
        x, v, tx, tv = .56*cos(a), .98+.56*sin(a), sin(a), -cos(a)
        flat(q, [(x+.13*tx, v+.13*tv), (x-.05*tx+.085*cos(a), v-.05*tv+.085*sin(a)), (x-.05*tx-.085*cos(a), v-.05*tv-.085*sin(a))], y-.003, "redink")
        ways.append(q)
    sharp(pencil)
    measuring.done("drawnround", [desk, sheet, middle, *arcs, *ways, pencil])


def drawnbook():
    """A box, a tube and a machine, drawn line by line as they stand in space. Then leaves with such pictures become a book."""
    start()
    desk, sheet, pencil = Part("desk"), Part("paper"), Part("pencil")
    bench(desk, 3.4, .8, .10)
    box(sheet, (0, .02, .98), (3.0, .03, 1.76), "bench-lit", .01)
    flat(sheet, [(-1.42, .16), (1.42, .16), (1.42, 1.80), (-1.42, 1.80)], 0, "sheet-paper")
    y, w = -.006, .020
    first, deeper, solid = Part("lines-0"), Part("lines-1"), Part("lines-2")

    def closed(q, places):
        for a, b in zip(places, [*places[1:], places[0]]):
            bar(q, a, b, w, y, "inked")

    # First all of it is flat: a square, a round, two rounds.
    closed(first, [(-1.18, .52), (-.66, .52), (-.66, 1.04), (-1.18, 1.04)])
    ringed(first, -.02, .62, .24, y, "inked", w, 20)
    ringed(first, .92, .74, .25, y, "inked", w, 20)
    for a, b in (((-1.18, 1.04), (-.94, 1.32)), ((-.66, 1.04), (-.42, 1.32)), ((-.66, .52), (-.42, .80)), ((-.94, 1.32), (-.42, 1.32)), ((-.42, 1.32), (-.42, .80))):
        bar(deeper, a, b, w, y-.001, "inked")
    up = atan2(.54, .16)
    for s in (-1, 1):
        a = up+s*pi/2
        bar(deeper, (-.02+.24*cos(a), .62+.24*sin(a)), (.14+.24*cos(a), 1.16+.24*sin(a)), w, y-.001, "inked")
    ringed(deeper, .14, 1.16, .24, y-.002, "inked", w, 20)
    for u, v in ((.92, .74),):
        ringed(deeper, u+.17, v+.22, .25, y-.002, "inked", w, 14, -37.7, 142.3)
        for d in (142.3, -37.7):
            a = d*pi/180
            bar(deeper, (u+.25*cos(a), v+.25*sin(a)), (u+.17+.25*cos(a), v+.22+.25*sin(a)), w, y-.001, "inked")
        disc(deeper, u, v, .045, y-.002, "inked", 10)
        bar(deeper, (u, v), (u-.14, v+.10), w, y-.003, "inked")
        bar(deeper, (u-.14, v+.10), (u-.26, v+.05), w*1.6, y-.003, "inked")
        bar(deeper, (u-.36, .36), (u+.50, .36), w, y-.001, "inked")
        for x in (u-.10, u+.10):
            bar(deeper, (x, .36), (u+(x-u)*.4, v-.05), w, y-.001, "inked")
    # What lies in the shade is hatched.
    for i in range(6):
        t = i/6
        bar(solid, (-.64+.22*t, .58+.24*t), (-.64+.22*t, 1.00+.24*t), .010, y-.002, "faint")
    for i in range(5):
        # (Along its right side, from where the near end hides nothing.)
        a, d = up-pi/2+.10+.17*i, (.03+.05*i, .30+.03*i)
        bar(solid, (-.02+.24*cos(a)+d[0]*.3+.01, .62+.24*sin(a)+d[0]+.03), (-.02+.24*cos(a)+.10, .62+.24*sin(a)+.36), .010, y-.004, "faint")
    for i in range(5):
        a = -.75+.30*i
        bar(solid, (.955+.25*cos(a), .785+.25*sin(a)), (1.06+.25*cos(a), .92+.25*sin(a)), .010, y-.004, "faint")
    sharp(pencil)

    # The leaves of the book, each with a picture, and what is round them.
    leaves = []
    for k in range(4):
        q = Part(f"leaf-{k}")
        yy = .17-.022*k
        box(q, (0, yy, .92), (1.12, .014, 1.56), "sheet-paper" if k % 2 else "sheet-low", 0)
        f = yy-.009
        scribble(q, -.46, 1.56, .92, 3, .085, f, seed=20+k)
        scribble(q, -.46, .46, .92, 3, .085, f, seed=30+k)
        if k % 2:
            ringed(q, 0, .92, .24, f, "inked", .018, 16)
            bar(q, (-.34, .62), (.34, .62), .018, f, "inked")
            bar(q, (0, .92), (0, .62), .018, f-.001, "inked")
        else:
            bar(q, (-.26, .66), (.26, .66), .018, f, "inked")
            for x in (-.18, .18):
                bar(q, (x, .66), (x*.5, 1.14), .018, f-.001, "inked")
            ringed(q, 0, 1.12, .10, f-.002, "inked", .018, 12)
        leaves.append(q)
    back, cover = Part("back"), Part("cover")
    box(back, (0, .205, .92), (1.24, .03, 1.68), "hide", .006)
    box(back, (-.62, .13, .92), (.035, .18, 1.68), "hide-deep", .006)
    box(cover, (0, .055, .92), (1.24, .03, 1.68), "hide", .006)
    for z in (.18, 1.66):
        bar(cover, (-.52, z), (.52, z), .022, .038, "gilding")
    for x in (-.52, .52):
        bar(cover, (x, .18), (x, 1.66), .022, .037, "gilding")
    flat(cover, [(-.32, 1.10), (.32, 1.10), (.32, 1.40), (-.32, 1.40)], .036, "sheet-paper")
    scribble(cover, -.24, 1.31, .48, 2, .10, .033, "inked", seed=40)
    measuring.done("drawnbook", [desk, sheet, first, deeper, solid, pencil, back, *leaves, cover])


def porterdoor():
    """A great door with a small shutter in it. It opens, nobody hands out anything, and it shuts."""
    start()
    p, shutter = Part("front"), Part("shutter")
    box(p, (0, .16, 1.06), (3.3, .20, 2.12), "wallstone")
    for x in (-1.36, -.86, .86, 1.36):
        p.add(*lathe([(.15, .10), (.15, .18), (.115, .22), (.10, 1.66), (.14, 1.72), (.14, 1.78)], 12), "wallstone-lit", move(x, -.10))
    box(p, (0, -.04, .05), (3.4, .56, .10), "wallstone-deep")
    box(p, (0, -.06, 1.84), (3.4, .46, .13), "wallstone-lit")
    p.add([(-1.72, -.26, 1.90), (1.72, -.26, 1.90), (0, -.26, 2.42), (-1.72, .06, 1.90), (1.72, .06, 1.90), (0, .06, 2.42)],
          [(0, 1, 2), (4, 3, 5), (1, 4, 5, 2), (3, 0, 2, 5)], "wallstone")
    flat(p, [(-1.30, 1.95), (1.30, 1.95), (0, 2.33)], -.264, "wallstone-deep")
    for s in (-1, 1):
        x = s*.325
        box(p, (x, .02, .88), (.64, .08, 1.56), "doorgreen", .008)
        for z, h in ((.40, .44), (1.42, .30)):
            box(p, (x, -.026, z), (.44, .02, h), "doorgreen-lit", .006)
        if s < 0:
            box(p, (x, -.026, .95), (.44, .02, .46), "doorgreen-lit", .006)
    flat(p, [(.13, .74), (.52, .74), (.52, 1.18), (.13, 1.18)], -.024, "darkness")
    for a, b in (((.11, .72), (.54, .72)), ((.11, 1.20), (.54, 1.20)), ((.11, .72), (.11, 1.20)), ((.54, .72), (.54, 1.20))):
        rod(p, (a[0], -.036, a[1]), (b[0], -.036, b[1]), .016, "gilding", 4)
    p.add(*ball(.036, (-.06, -.06, .86), n=8, m=5), "gilding")
    box(shutter, (.325, -.044, .96), (.39, .022, .44), "doorgreen-lit", .004)
    p.add(*ball(.022, (.06, -.06, .86), n=8, m=5), "gilding")
    shutter.add(*ball(.022, (.185, -.066, .96), n=6, m=4), "gilding")
    measuring.done("porterdoor", [p, shutter])


# --- needles round a wire (4) ---
ROUND, NEEDLES, TOP = .68, 8, .46
# Where north is, in degrees from the right, against the clock from above: not along any side of the round.
NORTH = 67.5


def needlering():
    start()
    p, live = Part("table"), Part("live")
    p.add(*lathe([(.42, 0), (.42, .05), (.10, .09), (.09, TOP-.09), (1.16, TOP-.05), (1.16, TOP)], 26), "bench")
    p.add(*lathe([(1.10, TOP+.001), (1.10, TOP+.004)], 26), "bench-lit")
    way = [(0, 0, .10), (0, 0, 1.78), (0, .16, 1.90), (0, 1.02, 1.90), (0, 1.18, 1.78), (0, 1.18, .40), (0, 1.0, .24)]
    p.add(*tube(way, .024, 6), "wire")
    cell(p, 0, .84, 0, 7, .9)
    live.add(*tube([(0, 0, TOP+.01), (0, 0, 1.74)], .036, 6), "live")
    for z in (.92, 1.36):
        # Down: that is which way it flows.
        live.add(*lathe([(.003, z-.10), (.085, z+.03)], 8), "live")
    # Two arrows round the wire, with the clock: how it was thought to spin, like a top.
    whirl = Part("whirl")
    for a in (0, 180):
        way = [(.20*cos((a-b)*pi/180), .20*sin((a-b)*pi/180), 1.16) for b in range(0, 121, 24)]
        whirl.add(*tube(way, .020, 4), "unseen")
        whirl.add(*lathe([(.080, 0), (.003, .17)], 7), "unseen", move(*way[-1]) @ turned(a-120, "Z") @ turned(90, "X"))
    # A magnet that is brought near to it, and the round way that the needles tell of, with a light that goes along it.
    near, path, lap = Part("near"), Part("path"), Part("lap")
    # A paper flag on the wire: that it does not turn is seen by this.
    flag = Part("flag")
    flag.add([(x, y, z) for y in (-.007, .007) for x, z in ((-.32, 1.32), (-.02, 1.32), (-.02, 1.49), (-.32, 1.49))], [(0, 1, 2, 3), (7, 6, 5, 4), (1, 0, 4, 5), (2, 1, 5, 6), (3, 2, 6, 7), (0, 3, 7, 4)], "sheet-paper")
    magnet(near, (.98, 1.0), (.36, 1.0), .15)
    # (It stands on the table by this, and is pushed along with it.)
    rod(near, (.67, 0, TOP+.01), (.67, 0, .92), .030, "bench-deep", 4)
    near.add(*lathe([(.16, TOP+.004), (.16, TOP+.030)], 6), "bench-deep", move(.67))
    path.add(*tube([(ROUND*cos(k*pi/10), ROUND*sin(k*pi/10), TOP+.13) for k in range(21)], .012, 3), "unseen")
    lap.add(*ball(.062, (0, -ROUND, TOP+.13), n=8, m=5), "unseen")
    case, needle = Part("case-0"), Part("needle-0")
    # Each at the origin, pointing to the right; faraday.ts turns them.
    case.add(*lathe([(.185, 0), (.185, .045), (.165, .052)], 14, False), "gilding")
    case.add(*lathe([(.160, .050), (.160, .053)], 14, False), "sheet-paper")
    needle.add([(.150, 0, .075), (0, .038, .075), (0, -.038, .075), (0, 0, .095)], [(0, 1, 3), (2, 0, 3)], "north")
    needle.add([(-.150, 0, .075), (0, -.038, .075), (0, .038, .075), (0, 0, .095)], [(0, 1, 3), (2, 0, 3)], "south")
    needle.add(*ball(.020, (0, 0, .092), n=6, m=4), "gilding")
    places = []
    for k in range(NEEDLES):
        a = -pi/2-2*pi*k/NEEDLES
        places.append(move(ROUND*cos(a), ROUND*sin(a), TOP+.004))
    measuring.done("needlering", [p, near, flag, case, needle], [live, whirl, path, lap], more=[("case", places), ("needle", [it @ turned(NORTH) for it in places])])


# --- a round that is drawn (5) ---
# As in the diary: a magnet lies there, seen from above, and round each of its ends goes a wire that stands.
PAGE_Z, END, SMALL, LARGE, MARKS = .98, .74, .44, .60, 10


def circlepage():
    """Which way a wire goes that stands beside a magnet, place by place: two rounds. In the way of either lies the magnet. Then that stands too, and nothing is."""
    start()
    p, lying, standing, small, large = (Part(it) for it in ("notebook", "lying", "standing", "runner-small", "runner-large"))
    z = PAGE_Z
    box(p, (0, .05, z), (3.3, .06, 2*z), "hide", .012)
    box(p, (0, .005, z), (3.16, .05, 1.80), "sheet-low", .006)
    flat(p, [(-1.56, z-.88), (1.56, z-.88), (1.56, z+.88), (-1.56, z+.88)], -.022, "sheet-paper")
    scribble(p, -1.40, 1.73, 2.7, 2, .11, -.026, seed=50)
    scribble(p, -1.40, .28, 2.7, 2, .11, -.026, seed=51)
    for s, of in ((-1, "south"), (1, "north")):
        flat(lying, [(min(0, s*END), z-.055), (max(0, s*END), z-.055), (max(0, s*END), z+.055), (min(0, s*END), z+.055)], -.027, of)
        disc(lying, s*END, z, .085, -.028, of, 16)
    marks, pieces = [], []
    for k in range(8):
        # First round the red end, with the clock, and then round the other, against it.
        s = 1 if k < 4 else -1
        q = Part(f"mark-{k}")
        tail, tip = around(s*END, z, SMALL, k % 4+.5, 4, .115)
        if s < 0:
            # (The one half is the other in a mirror.)
            tail, tip = ((2*s*END-u, v) for u, v in (tail, tip))
        arrowed(q, tail, tip, .024, -.032, "redink", .075)
        disc(q, *tail, .040, -.034, "wire", 9)
        marks.append(q)
    for k in range(12):
        s = 1 if k < 6 else -1
        piece = Part(f"piece-{k}")
        a = 90-60*(k % 6)
        line = arc(s*END, z, SMALL, a, a-61, 5)
        stroke(piece, line[::-1] if s > 0 else [(2*s*END-u, v) for u, v in line], .026, -.0315, "inked")
        pieces.append(piece)
    ringed(standing, 0, z, LARGE, -.031, "inked", .028, 30)
    for k in range(MARKS):
        arrowed(standing, *around(0, z, LARGE, k+.5, MARKS, .10), .024, -.032, "redink", .075)
    disc(standing, 0, z, .135, -.028, "north", 20)
    disc(standing, 0, z, .070, -.030, "north-deep", 12)
    for q, x, r in ((small, END, SMALL), (large, 0, LARGE)):
        disc(q, x, z+r, .068, -.040, "wire-deep", 14)
        disc(q, x, z+r, .054, -.042, "live", 14)
    # The wire as it stands there; faraday.ts makes it long, and lets it sink into the page.
    upright = Part("upright")
    facing(upright, (END, -.040, z+SMALL), .050, .008, "wire", 10)
    measuring.done("circlepage", [p, upright, lying, standing, *marks, *pieces, small, large])


def circlerises():
    """The same round, on a page that lies there, becomes the edge of a glass."""
    start()
    p = Part("notebook")
    box(p, (0, 0, .025), (3.0, 1.9, .05), "hide", .01)
    box(p, (0, 0, .065), (2.88, 1.8, .04), "sheet-low", .006)
    top = .088

    def page(q):
        flat(q, [(-1.42, -.88), (1.42, -.88), (1.42, .88), (-1.42, .88)], 0, "sheet-paper")
        scribble(q, -1.32, .70, .40, 9, .16, -.002, seed=50)
        scribble(q, .92, .70, .40, 9, .16, -.002, seed=51)
        ringed(q, 0, 0, .58, -.002, "inked", .022, 30)
        for k in range(MARKS):
            arrowed(q, *around(0, 0, .58, k+.5, MARKS, .09), .022, -.004, "redink", .07)
        disc(q, 0, 0, .13, -.004, "north", 16)

    laid(p, leant(0, 0, top, 90), page)
    rim, wall, quick, stands, wire, live = (Part(it) for it in ("rim", "wall", "quick", "stands", "wire", "wire-live"))
    rim.add(*tube([(.58*cos(2*pi*i/28), .58*sin(2*pi*i/28), top+.02) for i in range(28)], .020, 5, True), "pane-lit")
    edge = [(.58*cos(a), .58*sin(a)) for a in (pi*i/14 for i in range(15))]
    wall.add([(u, v, h) for h in (top, top+.52) for u, v in edge], [(i+1, i, 15+i, 16+i) for i in range(14)], "pane")
    quick.add(*lathe([(.565, top), (.565, top+.30)], 28, False), "quick")
    quick.add([(.565*t*cos(a), .565*t*sin(a), top+.304) for t in (.66, .84) for a in (pi*(.62+.06*i) for i in range(6))], [(i+1, i, 6+i, 7+i) for i in range(5)], "quick-lit")
    magnet(stands, (0, top), (0, top+.74), .12)
    for q, r, of in ((wire, .020, "wire"), (live, .028, "live")):
        q.add(*tube([(0, 0, 1.70), (.03, 0, 1.58), (.24, 0, .82), (.42, 0, top+.27)], r, 5), of)
    cup = Part("cup")
    cup.add(*lathe([(.075, 1.655), (.068, 1.72), (.030, 1.76)], 12, False), "quick-lit")
    # What holds the cup: a post behind the glass, with an arm.
    post = Part("post")
    post.add(*lathe([(.13, top), (.13, top+.03), (.028, top+.06), (.024, 1.74)], 8), "gilding", move(0, .78))
    rod(post, (0, .80, 1.735), (0, .03, 1.735), .018, "gilding", 6)
    # From the one end of the cell to the post, from the other into the glass.
    source = Part("cell")
    cell(source, 1.08, .56, top, 5, .50)
    source.add(*tube([(.84, .56, top+.24), (.60, .74, top+.06), (.06, .78, top+.05)], .014, 4), "wire")
    source.add(*tube([(1.31, .56, top+.24), (1.36, .10, top+.05), (.60, 0, top+.05)], .014, 4), "wire")
    measuring.done("circlerises", [p, rim, wall, quick, stands, post, cup, source, wire, live])


# --- horses, round and round (6) ---
def horse(p, of, x, y, foot, s=1.0, rider=False):
    """It gallops with the clock: seen from its right, or, here at the front, to the left."""
    to = move(x, y, foot) @ Matrix.Diagonal((-s, s, s, 1))
    p.add(*ball(.17, (0, 0, .50), (1.75, .78, .92), 8, 5), of, to)
    p.add(*tube([(.20, 0, .56), (.34, 0, .72), (.42, 0, .84)], [.115, .085, .070], 5), of, to)
    p.add(*tube([(.38, 0, .88), (.50, 0, .80), (.58, 0, .73)], [.066, .058, .040], 5), of, to)
    for a, b, c in (((.20, .06, .42), (.36, .06, .32), (.46, .06, .18)), ((.18, -.06, .42), (.30, -.06, .26), (.24, -.06, .10)), ((-.22, .06, .44), (-.36, .06, .28), (-.50, .06, .14)), ((-.20, -.06, .44), (-.26, -.06, .26), (-.42, -.06, .16))):
        p.add(*tube([a, b, c], [.052, .032, .024], 4), of, to)
    p.add(*tube([(-.28, 0, .54), (-.44, 0, .56), (-.60, 0, .44)], [.026, .046, .012], 4), "mane", to)
    p.add(*tube([(.24, 0, .68), (.36, 0, .85), (.40, 0, .94)], [.030, .040, .018], 3), "mane", to)
    for s_ in (-1, 1):
        p.add(*lathe([(.018, 0), (.002, .07)], 4), of, to @ move(.385, s_*.035, .92))
    p.add(*ball(.10, (-.03, 0, .645), (1.2, .9, .35), 6, 3), "fence", to)
    if rider:
        for s_ in (-1, 1):
            p.add(*tube([(-.03, s_*.045, .67), (.01, s_*.05, .84), (-.03, s_*.03, 1.0)], .030, 4), "fence-lit", to)
        p.add(*lathe([(.062, 1.0), (.085, 1.20), (.045, 1.28)], 7), "rider", to @ move(-.03))
        p.add(*ball(.062, (-.03, 0, 1.345), n=7, m=5), "skin", to)
        p.add(*ball(.066, (-.045, 0, 1.365), (1, 1, .8), 7, 4), "mane", to)
        for s_, up in ((1, 1.36), (-1, 1.30)):
            p.add(*tube([(-.03, s_*.07, 1.22), (-.03, s_*.22, 1.27), (-.03, s_*.33, up)], .022, 4), "rider", to)


def horsering():
    start()
    p = Part("ring")
    p.add(*lathe([(1.62, .039), (1.62, .04)], 26, False), "sawdust")
    p.add(*lathe([(.88, .041), (.88, .046)], 24, False), "sawdust-deep")
    p.add(*lathe([(.52, .047), (.52, .050)], 20, False), "sawdust")
    p.add(*lathe([(1.70, 0), (1.70, .20), (1.60, .20), (1.60, .03)], 26, False, False), "fence")
    p.add(*lathe([(1.72, .20), (1.72, .235), (1.58, .235), (1.58, .20)], 26, False, False), "fence-lit")
    for k in range(10):
        a = 2*pi*(k+.5)/10
        box(p, (0, 0, 0), (.10, .03, .11), "fence-lit", 0, move(1.70*cos(a), 1.70*sin(a), .10) @ turned(a*180/pi+90))
    # The one in front, with whoever rides it; the two others are alike.
    first, other = Part("horse"), Part("other-0")
    horse(first, "white-horse", 0, -1.16, .045, .92, True)
    horse(other, "bay", 0, -1.16, .045, .92)
    measuring.done("horsering", [p, first, other], more=[("other", [turned(-120), turned(-240)])])


# --- the other way round (7) ---
def swapcards():
    start()
    p, way = Part("board"), Part("way")
    box(p, (0, .05, .96), (3.4, .06, 1.92), "boardnight", .012)
    for x, of in ((-1.05, "boardnight-lit"), (1.05, "boardnight-lit")):
        disc(p, x, .96, .56, .014, of, 32)
        ringed(p, x, .96, .56, .010, "gilding", .022, 32)
    flat(p, [(-.93, 1.42), (-1.32, .90), (-1.09, .90), (-1.17, .50), (-.78, 1.05), (-1.01, 1.05)], .004, "live")
    magnet(p, (1.05, .56), (1.05, 1.36), .24, -.01, .05)
    bar(way, (-.32, .96), (.12, .96), .12, -.004, "sheet-paper")
    flat(way, [(.10, .76), (.36, .96), (.10, 1.16)], -.006, "sheet-paper")
    measuring.done("swapcards", [p, way])


# --- a magnet in a coil (7, 9, 10) ---
COIL, METER = -.72, .98


def coil(p, x, foot, high, r, turns, of="wire", wire=.020, n=16):
    for k in range(turns):
        z = foot+high*(k+.5)/turns
        p.add(*tube([(x+r*cos(2*pi*i/n), r*sin(2*pi*i/n), z) for i in range(n)], wire, 4, True), of)


def coilneedle():
    start()
    p, q = Part("table"), Part("bar")
    bench(p, 3.2, 1.0)
    p.add(*lathe([(.36, .08), (.36, .14), (.30, .16)], 18), "bench-lit", move(COIL))
    coil(p, COIL, .17, .74, .27, 10)
    for a in (35, 145, 270):
        w = a*pi/180
        rod(p, (COIL+.245*cos(w), .245*sin(w), .15), (COIL+.245*cos(w), .245*sin(w), .95), .014, "bench-deep", 4)
    dial(p, METER, .06, s=1.25)
    p.add(*tube([(COIL+.27, 0, .21), (COIL+.50, -.14, .11), (0, -.20, .10), (.38, -.12, .12), (.52, 0, .20)], .015, 4), "wire")
    p.add(*tube([(COIL+.27, .05, .87), (COIL+.58, .16, .80), (.10, .26, .34), (.50, .16, .30)], .015, 4), "wire")
    magnet(q, (COIL, .97), (COIL, .17), .17)
    measuring.done("coilneedle", [p, q, pointer(METER, .06, s=1.25)])


# --- two coils on one ring (8) ---
def ringcoils():
    start()
    p, live, lead, core = Part("table"), Part("live"), Part("lead"), Part("core-live")
    bench(p, 3.8, 1.0)
    cx, cz, big, r = 0, .86, .52, .075
    p.add(*tube([(cx+big*cos(2*pi*i/28), 0, cz+big*sin(2*pi*i/28)) for i in range(28)], r, 6, True), "ironwork")
    box(p, (0, .02, .17), (.44, .28, .18), "bench-deep")

    def wound(q, a0, a1, of, deep, thick):
        wrapped(q, [(x, 0, z) for x, z in arc(cx, cz, big, a0, a1, 24)], r, of, deep, thick, 6)

    # (The wire in which something comes to be is of the same orange in all of these; the one that the cell feeds is green.)
    wound(p, 118, 242, "moss-wire", "ironwork", .030)
    wound(p, -62, 62, "wire", "wire-deep", .030)
    wound(live, 118, 242, "live", "moss-wire", .038)
    for a in (102, 78, 282, 258):
        # The force that is in the ring for as long as there is a current on the left.
        a *= pi/180
        x, z = cx+big*cos(a), cz+big*sin(a)
        w = a-pi/2
        flat(core, [(x+.085*cos(w), z+.085*sin(w)), (x-.05*cos(w)-.055*sin(w), z-.05*sin(w)+.055*cos(w)), (x-.05*cos(w)+.055*sin(w), z-.05*sin(w)-.055*cos(w))], -.090, "unseen")
    cell(p, -1.42, .10, wide=.56)
    dial(p, 1.35, .06, s=1.2)
    a = 118*pi/180
    p.add(*tube([(cx+big*cos(a), -.09, cz+big*sin(a)), (-.60, -.10, 1.44), (-1.20, 0, 1.0), (-1.64, .10, .42)], .015, 4), "moss-wire")
    p.add(*tube([(cx+big*cos(a), -.09, cz-big*sin(a)), (-.42, -.18, .22), (-.76, -.20, .12)], .015, 4), "moss-wire")
    rod(p, (-.76, -.20, .08), (-.76, -.20, .19), .034, "gilding", 6)
    rod(lead, (-.76, -.20, .18), (-1.13, .02, .39), .018, "moss-wire", 5)
    rod(lead, (-1.04, -.035, .34), (-1.15, .03, .40), .030, "gilding", 5)
    for z0, up in ((1, 1.30), (-1, .22)):
        p.add(*tube([(cx+big*cos(a)*-1, -.09, cz+z0*big*sin(a)), (.56, -.12, up), (.88, -.06, .34 if z0 > 0 else .20)], .015, 4), "wire")
    measuring.done("ringcoils", [p, lead, pointer(1.35, .06, s=1.2)], [live, core])


def threenotes():
    """What the needle did, drawn thrice into the notebook: as the wire was joined, while the current went on, and as it was cut."""
    start()
    p, rounds = Part("notebook"), Part("rounds")
    z = .98
    box(p, (0, .05, z), (3.5, .06, 2*z), "hide", .012)
    box(p, (0, .005, z), (3.36, .05, 1.80), "sheet-low", .006)
    flat(p, [(-1.66, z-.88), (1.66, z-.88), (1.66, z+.88), (-1.66, z+.88)], -.022, "sheet-paper")
    notes = []
    for k, (flows, joined, leans) in enumerate(((True, True, 34), (True, True, 0), (False, False, -34))):
        q = Part(f"note-{k}")
        x = -1.08+1.08*k
        ringed(q, x, 1.42, .20, -.028, "inked", .050, 22)
        for s, of in ((1, "live" if flows else "moss-wire"), (-1, "wire")):
            for j in range(5):
                a = (90+s*(50+20*j))*pi/180
                bar(q, (x+.145*cos(a), 1.42+.145*sin(a)), (x+.255*cos(a), 1.42+.255*sin(a)), .030, -.030, of)
        # The wire to the cell: joined, or held away from it.
        bar(q, (x-.44, 1.02), (x-.27, 1.02), .11, -.029, "bench-deep")
        bar(q, (x-.36, 1.075), (x-.36, 1.15), .024, -.028, "inked")
        bar(q, (x-.36, 1.15) if joined else (x-.46, 1.25), (x-.24, 1.33), .020, -.0285, "inked")
        # The needle, large.
        fx, fz = x, .36
        ringed(q, fx, fz+.10, .40, -.028, "inked", .018, 14, 20, 160)
        bar(q, (fx, fz+.46), (fx, fz+.54), .022, -.029, "faint")
        a = leans*pi/180
        arrowed(q, (fx, fz), (fx+.42*sin(a), fz+.42*cos(a)), .034, -.031, "inked" if not leans else "redink", .11)
        disc(q, fx, fz, .040, -.033, "inked", 10)
        if leans:
            # It went there and came back.
            s = 1 if leans > 0 else -1
            stroke(q, arc(fx, fz, .24, 90-s*6, 90-s*27, 4)[::s], .014, -.030, "faint")
        notes.append(q)
    for x in (-1.08, 1.08):
        ringed(rounds, x, .54, .47, -.036, "redink", .030, 28)
    measuring.done("threenotes", [p, *notes, rounds])


# --- a fish, or weed (8, 9) ---
SEA = .92


def tuggedline():
    start()
    p, sea = Part("frame"), Part("sea")
    line, shade, fish, splash = Part("line"), Part("shade"), Part("fish"), Part("splash")
    box(p, (0, .16, .90), (3.4, .05, 1.80), "sheet-low", .01)
    flat(sea, [(-1.64, .06), (1.64, .06), (1.64, SEA-.16), (-1.64, SEA-.16)], .10, "water-deep")
    crest = [(-1.64+3.28*i/20, SEA+.022*sin(i*1.9)) for i in range(21)]
    sea.add([(x, .08, z) for x, z in crest]+[(x, .08, SEA-.36) for x, _ in crest], [(21+i, 22+i, i+1, i) for i in range(20)], "water")
    stroke(sea, crest, .020, .074, "water-lit")
    for x, z, w in ((-1.1, .62, .30), (1.0, .50, .26), (-.6, .30, .34), (.9, .24, .30)):
        bar(sea, (x, z), (x+w, z), .012, .076, "water")
    # A boat with whoever holds the rod is not seen: its tip comes in from the right.
    p.add(*tube([(1.66, .02, 1.34), (1.0, .02, 1.62), (.34, .02, 1.66)], [.030, .020, .009], 5), "bench-lit")
    line.add(*tube([(.34, .02, 1.66), (.05, .02, 1.28), (0, .02, SEA+.06)], .007, 3), "thread")
    line.add(*ball(.055, (0, .02, SEA+.03), (1, .7, 1.1), 9, 6), "corky")
    line.add(*lathe([(.054, SEA+.035), (.050, SEA+.075)], 9, False, False), "sheet-paper", move(0, .02))
    line.add(*tube([(0, .05, SEA), (.02, .05, .56)], .006, 3), "thread")
    # The line as it is once the fish is out of the water: from the tip of the rod straight down, one metre here.
    taut = Part("taut")
    taut.add(*tube([(.34, .02, 1.66), (.34, .02, .66)], .008, 3), "thread")
    # It might be either: a dark thing with edges that wave.
    n, edge = 26, []
    for i in range(n):
        a = 2*pi*i/n
        w = 1+.13*sin(5*a+.6)+.08*sin(9*a)
        edge.append((-.04+.56*w*cos(a), .40+.20*w*sin(a)))
    flat(shade, edge, .070, "shade")
    for k in range(5):
        x = -.44+.20*k
        stroke(shade, [(x, .50), (x-.05, .60+.03*(k % 2)), (x+.03, .70)], .040, .069, "shade")
    # The fish lies in the water in the file, and looks to the right.
    fx, fz = -.04, .45
    fish.add(*ball(.235, (fx, -.03, fz), (2.35, .52, .92), 16, 9), "fishy")
    fish.add(*ball(.215, (fx+.05, -.05, fz-.045), (2.2, .50, .74), 14, 7), "fishy-lit")
    for s in (-1, 1):
        both(fish, [(fx-.46, -.03, fz), (fx-.84, -.03, fz+s*.27), (fx-.70, -.03, fz+s*.02)], [(0, 1, 2)], "fishy-deep")
    both(fish, [(fx+.22, -.03, fz+.19), (fx-.10, -.03, fz+.37), (fx-.30, -.03, fz+.31), (fx-.24, -.03, fz+.15)], [(0, 1, 2, 3)], "fishy-deep")
    both(fish, [(fx+.12, -.165, fz-.04), (fx-.12, -.21, fz-.17), (fx-.16, -.20, fz-.02)], [(0, 1, 2)], "fishy-deep")
    fish.add(*ball(.036, (fx+.38, -.125, fz+.055), (1, .6, 1), 8, 5), "sheet-paper")
    fish.add(*ball(.020, (fx+.385, -.145, fz+.055), (1, .6, 1), 6, 4), "inked")
    fish.add(*tube([(fx+.26, -.155, fz+.13), (fx+.22, -.170, fz), (fx+.26, -.150, fz-.12)], .008, 3), "fishy-deep")
    for k in range(9):
        a = pi*(.12+.76*k/8)
        r = .34+.10*(k % 3)
        x, z = -.05+1.25*r*cos(a), SEA+r*sin(a)
        splash.add(*ball(.028+.012*(k % 2), (x, -.05, z), (.8, .8, 1.3), 6, 4), "water-lit")
    for s in (-1, 1):
        both(splash, [(-.05+s*.10, -.04, SEA-.04), (-.05+s*.52, -.04, SEA-.02), (-.05+s*.50, -.04, SEA+.26), (-.05+s*.30, -.04, SEA+.10)], [(0, 1, 2, 3)], "water-lit")
    measuring.done("tuggedline", [p, sea, line, taut, shade, fish, splash])


# --- a plate that turns between the poles (10) ---
# On a table, for somebody who stands at its left end and has the handle before their right hand: twelve inches are .50 here.
PLATE, TABLE = (-.40, 1.14), .72


def spundisc():
    start()
    p, plate = Part("magnet"), Part("plate")
    x, z = PLATE
    box(p, (.19, -.16, TABLE-.025), (1.62, .92, .05), "bench", .008)
    for u in (-.56, .94):
        for v in (-.56, .24):
            box(p, (u, v, (TABLE-.05)/2), (.06, .06, TABLE-.05), "bench-deep")
    # Hundreds of bars in a box, open so that they are seen, and the two ends that stand out of it.
    for k in range(6):
        for j in range(3):
            box(p, (.07+.264*(j+.5), 0, TABLE+.055+.104*k), (.258, .40, .097), "ironwork" if (k+j) % 2 else "ironwork-lit", .004)
    for u in (.05, .88):
        box(p, (u, 0, TABLE+.32), (.035, .44, .64), "bench-deep")
    for v in (.03, .625):
        box(p, (.465, -.21, TABLE+v), (.80, .03, .05), "bench-deep")
    for s, of in ((-1, "north"), (1, "south")):
        box(p, (-.035, s*.155, z-.04), (.14, .10, .46), of, .006)
        # Smaller pieces of iron, from there to near the plate.
        box(p, (-.155, s*.072, z), (.13, .10, .075), of+"-deep", .005)
    plate.add(*lathe([(.25, -.008), (.25, .008)], 30), "plate-copper", move(x, 0, z) @ turned(90, "X"))
    for k in range(6):
        a = k*pi/3+.2
        bar(plate, (x+.07*cos(a), z+.07*sin(a)), (x+.22*cos(a), z+.22*sin(a)), .014 if k else .032, -.010, "plate-copper-deep")
    facing(plate, (x, -.06, z), .026, .20, "gilding", 8)
    # The handle: whoever turns it has their fingers at (x-.06, z+.08), .20 before the plate.
    rod(plate, (x, -.150, z), (x-.06, -.150, z+.08), .012, "ironwork-lit", 6)
    rod(plate, (x-.06, -.150, z+.08), (x-.06, -.255, z+.08), .017, "hide", 7)
    for v in (-.075, .10):
        rod(p, (x, v, TABLE), (x, v, z), .014, "bench-lit", 6)
    # What takes it off, at the edge between the ends of the magnet and at the axle, goes to the needle.
    dial(p, .50, -.42, TABLE, .56)
    p.add(*tube([(-.19, -.02, z-.14), (-.23, -.12, .90), (-.16, -.40, TABLE+.015), (.10, -.47, TABLE+.015), (.28, -.44, .82)], .008, 4), "wire")
    rod(p, (-.19, -.030, z-.17), (-.19, -.015, z-.10), .013, "gilding", 5)
    p.add(*tube([(x, -.09, TABLE+.05), (x+.06, -.30, TABLE+.015), (.06, -.53, TABLE+.015), (.28, -.50, .77)], .008, 4), "wire")
    needle = pointer(.50, -.42, TABLE, .56)
    # (All of it is so far back that the arm of whoever stands at its left end goes all the way round with the handle.)
    for q in (p, plate, needle):
        q.places[:] = [Vector(it)+Vector((0, .36, 0)) for it in q.places]
    measuring.done("spundisc", [p, plate, needle])


# --- lines that nobody sees (11) ---
MIDDLE = .84


def unseenlines():
    start()
    p, rodding, meter, beyond = Part("board"), Part("rod"), Part("meter"), Part("beyond")
    box(p, (0, .06, MIDDLE), (3.6, .06, 1.68), "boardnight", .012)
    # Those that go farther than the board.
    for first in (104, 128, 152):
        whole = evenly(field(POLE, pi-first*pi/180, 2.4), 17)
        for piece in split([(x, z) for x, z in whole if abs(x) < 1.74 and z < .80], .2):
            for u in (1, -1):
                for s in (1, -1):
                    if first > 120 or u > 0:
                        stroke(beyond, [(u*x, MIDDLE+s*v) for x, v in piece][::u*s], .010, .024, "unseen")
    bar_, iron = Part("magnet"), Part("iron")
    magnet(bar_, (-.62, MIDDLE), (.62, MIDDLE), .17, -.01, .08)
    box(iron, (0, -.01, MIDDLE), (1.22, .07, .16), "ironwork-lit", .008)
    # (Iron that is made a magnet has a wire round it.)
    winding, current = Part("winding"), Part("current")
    for k in range(7):
        for q, y, of in ((winding, -.060, "moss-wire"), (current, -.064, "live")):
            bar(q, (.17*(k-3)-.03, MIDDLE-.10), (.17*(k-3)+.03, MIDDLE+.10), .056, y, of)
    lines, lit = [], []
    for k, first in enumerate(LEAVES):
        q, w = Part(f"line-{k}"), Part(f"lit-{k}")
        line = drawn(first, 13)
        for s in (1, -1):
            stroke(q, [(x, MIDDLE+s*v) for x, v in line], .016, .022-.0004*k, "unseen")
        stroke(w, [(x, MIDDLE+v) for x, v in line], .026, .014, "unseen-lit")
        lines.append(q)
        lit.append(w)
    # A piece of wire that points at whoever watches: it goes over the board, to the lines or along them.
    facing(rodding, (0, .0, MIDDLE), .040, .30, "wire", 8)
    facing(rodding, (0, -.302, MIDDLE), .028, .004, "live", 8)
    meterfoot = 0
    dial(meter, 1.38, .02, meterfoot, .74)
    # From either end of the wire a cord hangs to the foot of the board, and there it goes on to the box.
    cords = Part("cords")
    for y in (-.03, -.27):
        rod(cords, (0, y, .02), (0, y, MIDDLE), .007, "cotton", 3)
        rod(meter, (-.80, y, .02), (1.10, y if y < -.1 else -.04, .02), .010, "cotton", 4)
    signs_ = [Part(f"no-{k}") for k in (1, 2, 3)]
    for k, q in enumerate(signs_):
        numbered(q, k+1, .026)
    measuring.done("unseenlines", [p, bar_, iron, winding, current, rodding, cords, meter, pointer(1.38, .02, meterfoot, .74)], [beyond, *lines, *lit, *signs_])


def numbered(p, k, y):
    """Which of the three it is, in the upper left corner of the board."""
    measuring.figures(p, str(k), -1.66, MIDDLE+.46, .28, y, "sheet-paper")


def wheelhouse():
    """Water turns a wheel, the wheel a magnet between two coils, and there is light in a window."""
    start()
    p, wheel, falls, turns, lamp, live = (Part(it) for it in ("ground", "wheel", "falls", "magnet", "lamp", "live"))
    box(p, (0, .10, .05), (3.7, 1.2, .10), "grassy", .012)
    wx, wz, r = -1.10, .76, .54
    box(p, (wx, -.02, .075), (1.26, .62, .08), "water")
    for k in range(4):
        bar(p, (wx-.56+.14*k, .14), (wx-.30+.18*k, .14), .010, -.34, "water-lit")
    # The bank is behind the wheel, and the water comes from there to over it.
    box(p, (-1.50, .50, .74), (.62, .36, 1.28), "bank", .02)
    box(p, (-1.60, .27, 1.41), (.46, .60, .05), "water")
    for s in (-1, 1):
        q = arc(wx, wz, r, 0, 360, 16)
        wheel.add(*tube([(u, .10+s*.13, v) for u, v in q[:-1]], .026, 3, True), "bench-lit")
    for k in range(8):
        a = k*pi/4
        rod(wheel, (wx, .10, wz), (wx+r*cos(a), .10, wz+r*sin(a)), .020, "bench", 4)
        box(wheel, (0, 0, 0), (.20, .30, .022), "bench-deep", 0, move(wx+(r+.03)*cos(a), .10, wz+(r+.03)*sin(a)) @ turned(-a*180/pi, "Y"))
    # (The drum there is twice as wide as that of the magnet, which goes round twice as fast.)
    facing(wheel, (wx, -.02, wz), .144, .10, "gilding", 12)
    sheet = [(-1.40, 1.43), (-1.30, 1.41), (-1.26, 1.28), (-1.25, 1.10)]
    falls.add(*tube([(x, -.02, z) for x, z in sheet], [.035, .055, .060, .050], 5), "water-lit")
    for x, z in ((-1.72, .16), (-.62, .17), (-.52, .22)):
        falls.add(*ball(.035, (x, -.10, z), n=5, m=3), "water-lit")
    # The band goes from the axle of the wheel to that of the magnet.
    mx, mz = .16, .76
    for s in (-1, 1):
        rod(p, (wx, -.10, wz+s*.144), (mx, -.10, mz+s*.072), .012, "hide", 4)
    facing(turns, (mx, -.04, mz), .072, .14, "gilding", 10)
    magnet(turns, (mx-.25, mz), (mx+.25, mz), .13, -.23, .07)
    for s in (-1, 1):
        x = mx+s*.42
        wrapped(p, [(x+s*(.01+.24*k/12), -.23, mz) for k in range(13)], .15, "wire", "wire-deep", .034, 8)
        rod(p, (x+s*.12, -.10, .10), (x+s*.12, -.12, mz-.18), .030, "bench-deep", 5)
    rod(p, (mx, .06, .10), (mx, .06, mz), .036, "bench-deep", 6)
    hx = 1.30
    box(p, (hx, .14, .58), (.84, .70, .98), "housewall")
    p.add([(hx-.52, -.27, 1.04), (hx+.52, -.27, 1.04), (hx, -.27, 1.52), (hx-.52, .55, 1.04), (hx+.52, .55, 1.04), (hx, .55, 1.52)],
          [(0, 1, 2), (4, 3, 5), (1, 4, 5, 2), (3, 0, 2, 5), (0, 3, 4, 1)], "roofing")
    way = [(mx+.64, -.23, mz+.19), (mx+.68, -.31, .99), (hx-.36, -.31, .96), (hx-.30, -.23, .85)]
    p.add(*tube(way, .012, 4), "wire")
    live.add(*tube(way, .019, 4), "live")
    for x, w in ((hx-.17, .24), (hx+.20, .24)):
        flat(p, [(x-w/2, .52), (x+w/2, .52), (x+w/2, .84), (x-w/2, .84)], -.214, "unlit")
        flat(lamp, [(x-w/2, .52), (x+w/2, .52), (x+w/2, .84), (x-w/2, .84)], -.220, "unseen-lit")
        for a, b in (((x-w/2, .52), (x+w/2, .52)), ((x-w/2, .84), (x+w/2, .84)), ((x-w/2, .52), (x-w/2, .84)), ((x+w/2, .52), (x+w/2, .84)), ((x, .52), (x, .84))):
            bar(p, a, b, .022, -.226, "bench-deep")
    measuring.done("wheelhouse", [p, wheel, falls, turns], [lamp, live])


# --- iron dust (12, 14) ---
GROUPS = 5


def grains(q, line, y, of="dust", seed=1, wide=.010):
    """Along a line, each as it lies there: a sliver with three corners."""
    rng = Random(seed)
    for (ax, az), (bx, bz) in zip(line, line[1:]):
        w = atan2(bz-az, bx-ax)+rng.uniform(-.10, .10)
        t = rng.uniform(.2, .8)
        x, z = ax+(bx-ax)*t+rng.uniform(-.006, .006), az+(bz-az)*t+rng.uniform(-.006, .006)
        half = rng.uniform(.018, .027)
        flat(q, [(x-half*cos(w)+wide*.5*sin(w), z-half*sin(w)-wide*.5*cos(w)), (x+half*cos(w), z+half*sin(w)), (x-half*cos(w)-wide*.5*sin(w), z-half*sin(w)+wide*.5*cos(w))], y, of)


def strewn(q, many, y, wide, low, high, seed):
    rng = Random(seed)
    for _ in range(many):
        x, z, w = rng.uniform(-wide, wide), rng.uniform(low, high), rng.uniform(0, 2*pi)
        half = rng.uniform(.012, .020)
        flat(q, [(x+half*cos(w), z+half*sin(w)), (x+half*cos(w+2.5), z+half*sin(w+2.5)), (x+half*cos(w-2.5), z+half*sin(w-2.5))], y, "dust")


def irondust():
    """The dust lies anyhow, and then, from the magnet on, along lines. A sheet with gum on it is laid on that, and takes it up."""
    start()
    p, sheet = Part("under"), Part("paper")
    box(p, (0, .16, .98), (3.5, .06, 1.96), "bench", .012)
    magnet(p, (-.62, .98), (.62, .98), .20, .09, .06)
    box(sheet, (0, .03, .98), (3.04, .016, 1.74), "sheet-paper", 0)
    through, gummed = Part("through"), Part("gummed")
    box(gummed, (0, -.03, .98), (2.90, .012, 1.66), "sheet-low", 0)
    flat(through, [(-.62, .88), (0, .88), (0, 1.08), (-.62, 1.08)], .019, "under-s")
    flat(through, [(0, .88), (.62, .88), (.62, 1.08), (0, 1.08)], .019, "under-n")
    # In the order in which they come: those near the ends first.
    fan = ((14, 38), (22, 58), (30, 80), (102, 122), (140, 160))
    loose, lined = [], []
    for k in range(GROUPS):
        a, b = Part(f"loose-{k}"), Part(f"lined-{k}")
        strewn(a, 50, .012, 1.46, .16, 1.80, 60+k)
        for j, first in enumerate(fan[k]):
            whole = field(POLE, pi-first*pi/180, 1.9)
            long = sum(hypot(v[0]-u[0], v[1]-u[1]) for u, v in zip(whole, whole[1:]))
            line = evenly(whole, max(6, int(long/.064)))
            # (Those that go far away are but on the one side, and there are as many on the other.)
            for u in (1, -1) if first > 112 else (1,):
                for s in (1, -1):
                    kept = [(u*x, .98+s*z) for x, z in line if abs(x) < 1.46 and z < .82]
                    # (Those that leave the paper come back to it on the other side: that is no piece of a line.)
                    for piece in split(kept, .09):
                        grains(b, piece, .010, seed=100+10*k+2*j+(s > 0))
        loose.append(a)
        lined.append(b)
    measuring.done("irondust", [p, sheet, through, gummed, *loose, *lined])


def split(places, gap):
    pieces = [[]]
    for at in places:
        if pieces[-1] and hypot(at[0]-pieces[-1][-1][0], at[1]-pieces[-1][-1][1]) > gap:
            pieces.append([])
        pieces[-1].append(at)
    return pieces


# --- a picture, and signs (13) ---
SIGNS = {
    "=": [[(0, .62), (.46, .62)], [(0, .36), (.46, .36)]], "+": [[(0, .48), (.46, .48)], [(.23, .72), (.23, .24)]], "-": [[(.04, .48), (.44, .48)]],
    "x": [[(.03, .70), (.41, .20)], [(.41, .70), (.03, .20)]], ".": [[(.05, .52), (.05, .42)]], "/": [[(.02, -.04), (.40, 1.04)]],
    "v": [[(0, 1), (.24, .06), (.48, 1), (0, 1)]], "t": [[(.20, .95), (.20, .12), (.38, .02)], [(.02, .66), (.38, .66)]],
    "d": [[(.08, .84), (.24, .96), (.40, .74), (.42, .34), (.26, .02), (.08, .06), (.04, .30), (.18, .50), (.41, .44)]],
    "E": [[(.42, 1), (.04, 1), (.04, 0), (.42, 0)], [(.04, .52), (.36, .52)]], "J": [[(.38, 1), (.38, .20), (.20, 0), (.02, .16)]],
    "B": [[(.04, 0), (.04, 1), (.32, .96), (.36, .72), (.08, .53)], [(.08, .53), (.42, .42), (.38, .06), (.04, 0)]],
    "0": [[(.22, 1), (.06, .78), (.06, .22), (.22, 0), (.38, .22), (.38, .78), (.22, 1)]],
    "p": [[(.04, -.26), (.06, .52), (.24, .68), (.40, .46), (.32, .08), (.08, .10)]],
    "2": [[(0, 1.12), (.12, 1.22), (.22, 1.10), (0, .80), (.24, .80)]],
}
WIDE = {" ": .30, ".": .26, "2": .36, "J": .54, "t": .50}


def signs(q, text, x, z, high, y, of):
    for one in text:
        if one != " ":
            for k, line in enumerate(SIGNS[one]):
                stroke(q, [(x+u*high, z+v*high) for u, v in line], .10*high, y-.0005*k, of)
        x += WIDE.get(one, .62)*high


SHEETS = 1.0
# What the lines came to in the end, as it is written now: four laws of electricity and magnets, and the wave that follows from them.
ROWS = ("v.E = p", "v.B = 0", "vxE = -dB/dt", "vxB = J + dE/dt", "v2E = d2E/dt2")


def linestosigns():
    """The lines of the one page go over to the other, and are signs there. Then something goes out from those."""
    start()
    desk, left, right, phone, screen = (Part(it) for it in ("desk", "left", "right", "phone", "screen"))
    bench(desk, 3.9, .7, .14)
    z = .96
    for q, x in ((left, -SHEETS), (right, SHEETS)):
        box(q, (x, .03, z), (1.68, .04, 1.62), "bench-lit", .01)
        flat(q, [(x-.79, z-.76), (x+.79, z-.76), (x+.79, z+.76), (x-.79, z+.76)], .006, "sheet-paper")
    s = .58
    for sign, of in ((-1, "south"), (1, "north")):
        flat(left, [(-SHEETS+min(0, sign)*.62*s, z-.05), (-SHEETS+max(0, sign)*.62*s, z-.05), (-SHEETS+max(0, sign)*.62*s, z+.05), (-SHEETS+min(0, sign)*.62*s, z+.05)], .002, of)
    curves, rows, waves = [], [], []
    for k, first in enumerate(LEAVES):
        q = Part(f"curve-{k}")
        for up in (1, -1):
            stroke(q, [(-SHEETS+x*s, z+up*v*s) for x, v in drawn(first, 15)], .014, -.002-.0004*k, "inked")
        curves.append(q)
        row = Part(f"row-{k}")
        signs(row, ROWS[k], SHEETS-.64, z+.46-.27*k, .15, -.002, "inked")
        rows.append(row)
    # What goes out, wave after wave, to the other side.
    for k in range(5):
        q = Part(f"wave-{k}")
        r = .30+.30*k
        stroke(q, arc(.32, z, r, 148, 212, 10), .030, -.02, "live")
        waves.append(q)
    box(phone, (-SHEETS-.10, 0, z-.02), (.56, .05, 1.10), "phone", .02)
    # (It stands on something.)
    box(phone, (-SHEETS-.10, .06, .27), (.44, .30, .26), "bench-deep", .01)
    flat(phone, [(-SHEETS-.34, z-.46), (-SHEETS+.14, z-.46), (-SHEETS+.14, z+.42), (-SHEETS-.34, z+.42)], -.027, "unlit")
    flat(screen, [(-SHEETS-.34, z-.46), (-SHEETS+.14, z-.46), (-SHEETS+.14, z+.42), (-SHEETS-.34, z+.42)], -.030, "unseen-lit")
    flat(screen, [(-SHEETS-.28, z-.04), (-SHEETS+.08, z-.04), (-SHEETS+.08, z+.26), (-SHEETS-.28, z+.26)], -.032, "sheet-paper")
    scribble(screen, -SHEETS-.24, z+.16, .28, 2, .10, -.034, "inked", seed=71)
    measuring.done("linestosigns", [desk, left, right, phone, *curves, *rows], [screen, *waves])


def hometray():
    """At home: a magnet in a bag, a sheet of paper over it, and dust out of a small pot."""
    start()
    p, sheet, pot = Part("tray"), Part("paper"), Part("pot")
    box(p, (0, 0, .03), (3.0, 1.9, .06), "tray", .02)
    for x, y, w, d in ((0, -.94, 3.06, .05), (0, .94, 3.06, .05), (-1.52, 0, .05, 1.93), (1.52, 0, .05, 1.93)):
        box(p, (x, y, .07), (w, d, .14), "tin", .008)
    low = .068

    def inside(q):
        flat(q, [(-1.02, -.36), (1.02, -.36), (1.06, .36), (-1.06, .36)], 0, "bagged")
        # Its seams, how it is drawn tight about what is in it, and what it is shut with.
        for a, b in (((-1.02, -.35), (1.02, -.35)), ((-1.02, -.35), (-1.05, .30)), ((1.02, -.35), (1.05, .30))):
            bar(q, a, b, .014, -.002, "tin")
        for u in (1, -1):
            for v in (1, -1):
                bar(q, (u*.66, v*.12), (u*.92, v*.26), .012, -.002, "tin")

    laid(p, leant(0, 0, low, 90), inside)
    for s, of in ((-1, "south"), (1, "north")):
        box(p, (s*.31, 0, low+.045), (.62, .20, .08), of, .008)
    box(p, (0, .32, low+.018), (2.12, .050, .036), "water", .006)

    def shines(q):
        for x in (-.50, -.44, .22):
            bar(q, (x, -.07), (x+.10, .07), .020 if x != -.44 else .010, 0, "bagged")

    laid(p, leant(0, 0, low+.087, 90), shines)
    top = low+.115
    box(sheet, (0, 0, top), (2.66, 1.66, .012), "sheet-paper", 0)
    lined, loose = [], []
    fan = ((18, 44), (30, 70), (96, 118), (140, 158))
    for k, group in enumerate(fan):
        q = Part(f"lined-{k}")

        def dusted(own, group=group, k=k):
            for j, first in enumerate(group):
                whole = field(POLE, pi-first*pi/180, 1.8)
                long = sum(hypot(v[0]-u[0], v[1]-u[1]) for u, v in zip(whole, whole[1:]))
                line = evenly(whole, max(6, int(long/.062)))
                for u in (1, -1) if first > 112 else (1,):
                    for s in (1, -1):
                        for piece in split([(u*x, s*v) for x, v in line if abs(x) < 1.28 and v < .78], .10):
                            grains(own, piece, 0, seed=200+10*k+2*j+(s > 0), wide=.013)

        laid(q, leant(0, 0, top+.010, 90), dusted)
        lined.append(q)
        own = Part(f"loose-{k}")
        laid(own, leant(0, 0, top+.010, 90), lambda it, k=k: strewn(it, 46, 0, 1.15, -.70, .70, 260+k))
        loose.append(own)
    # What the paper is tapped with, at its corner.
    stick = Part("stick")
    rod(stick, (1.16, -.62, top+.012), (1.62, -.80, top+.42), .026, "corky", 5)
    # The pot is held upside down over the middle.
    up = .78
    pot.add(*lathe([(.115, up), (.125, up+.02), (.125, up+.34), (.115, up+.36)], 12), "tin")
    pot.add(*lathe([(.128, up+.10), (.128, up+.25)], 12, False, False), "corky")
    for k in range(8):
        x, y = .07*sin(k*2.4), .07*cos(k*2.4)
        rod(pot, (x, y, up-.06-.06*k), (x, y, up-.09-.06*k), .009, "dust", 3)
    measuring.done("hometray", [p, sheet, *lined, *loose, pot, stick])


# --- the ring and the plate, drawn so that the lines can be seen with them (11) ---
RING_R, RING_UP, LINKS = .42, .22, 18
LINK, NEAR = .17, (1.22-.17)/(LINKS-1)
HUB = (-.90, .30)


def madeplain():
    """The board of the lines before there are any: a ring of iron opens out to be a bar, or one place of a plate is all that is left of it."""
    start()
    p, rodding, meter = Part("board"), Part("rod"), Part("meter")
    box(p, (0, .06, MIDDLE), (3.6, .06, 1.68), "boardnight", .012)
    links = []
    for k in range(LINKS):
        q = Part(f"link-{k}")
        box(q, ((k-(LINKS-1)/2)*NEAR, -.01-.0015*(k % 2), MIDDLE), (LINK, .07, .16), "ironwork-lit")
        links.append(q)
    left, right = Part("coil-left"), Part("coil-right")
    for q, mid, of, deep in ((left, 180, "moss-wire", "ironwork"), (right, 0, "wire", "wire-deep")):
        for j in range(9):
            a = (mid-48+12*j)*pi/180
            bar(q, ((RING_R-.105)*cos(a), MIDDLE+RING_UP+(RING_R-.105)*sin(a)), ((RING_R+.105)*cos(a), MIDDLE+RING_UP+(RING_R+.105)*sin(a)), .056, -.052-.001*(j % 2), of if j % 2 else deep)
    bar_ = Part("magnet")
    magnet(bar_, (-.62, MIDDLE), (.62, MIDDLE), .17, -.01, .08)
    plate = Part("plate")
    x, z = HUB[0], MIDDLE+HUB[1]
    plate.add(*lathe([(.47, -.014), (.47, .014)], 36), "plate-copper", move(x, -.02, z) @ turned(90, "X"))
    for k in range(6):
        a = k*pi/3+.2
        bar(plate, (x+.12*cos(a), z+.12*sin(a)), (x+.41*cos(a), z+.41*sin(a)), .026, -.037, "plate-copper-deep")
    facing(plate, (x, -.03, z), .055, .05, "gilding", 12)
    facing(rodding, (0, .0, MIDDLE), .040, .30, "wire", 10)
    facing(rodding, (0, -.302, MIDDLE), .028, .004, "live", 10)
    dial(meter, 1.38, .02, 0, .74)
    cords = Part("cords")
    for y in (-.03, -.27):
        rod(cords, (0, y, .02), (0, y, MIDDLE), .007, "cotton", 3)
        rod(meter, (-.80, y, .02), (1.10, y if y < -.1 else -.04, .02), .010, "cotton", 4)
    signs_ = [Part("no-1"), Part("no-3")]
    for q, k in zip(signs_, (1, 3)):
        numbered(q, k, .026)
    measuring.done("madeplain", [p, *links, bar_, plate, rodding, cords, meter, pointer(1.38, .02, 0, .74)], [left, right, *signs_])


# --- as large as they are, for the table of somebody (6, 8, 9) ---
TABLED = .19


def smaller(*parts):
    for q in parts:
        q.places[:] = [TABLED*it for it in q.places]
    return parts


def smallgear():
    """What he had on his table, one at a time: the wire that goes round, the ring with two wires, the coil with the magnet."""
    start()
    glass, wound, tubed, powers = Part("glass"), Part("ringed"), Part("tubed"), Part("cell")
    cell(powers, -1.28, .10, 0, 4, .50)
    wide, high = .40, .52
    box(glass, (-.30, .13, .03), (1.60, .90, .06), "bench-deep")
    bowl(glass, 0, 0, .06, wide, high, n=14)
    pool(glass, 0, 0, .46, wide-.012, 14, .072)
    magnet(glass, (0, .07), (0, .86), .11)
    rod(glass, (0, .50, .06), (0, .50, 1.68), .026, "gilding", 4)
    rod(glass, (0, .52, 1.68), (0, -.02, 1.68), .022, "gilding", 4)
    glass.add(*tube([(-1.10, .10, .30), (-.90, .34, .80), (0, .50, 1.68)], .014, 3), "wire")
    live = hung("around", .026, "live")
    # The ring, joined to the needle on its right; what is on its left goes to the cell.
    r = .30
    wound.add(*tube([(-.52+r*cos(2*pi*i/14), 0, .40+r*sin(2*pi*i/14)) for i in range(14)], .06, 4, True), "ironwork")
    for mid, of, deep in ((180, "moss-wire", "ironwork"), (0, "wire", "wire-deep")):
        wrapped(wound, [(-.52+x, 0, .40+z) for x, z in arc(0, 0, r, mid-54, mid+54, 7)], .062, of, deep, .034, 4)
    box(wound, (-.52, .02, .05), (.34, .24, .10), "bench-deep")
    wound.add(*tube([(-.70, -.06, .62), (-.95, -.04, .60), (-1.20, .06, .26)], .014, 3), "moss-wire")
    wound.add(*tube([(-.34, -.06, .62), (.02, -.10, .52), (.36, 0, .30)], .014, 3), "wire")
    # The coil, joined to the same box.
    for k in range(4):
        z = .08+.62*(k+.5)/4
        tubed.add(*tube([(-.52+.20*cos(2*pi*i/9), .20*sin(2*pi*i/9), z) for i in range(9)], .052, 3, True), "wire-deep" if k % 2 else "wire")
    box(tubed, (-.52, 0, .025), (.50, .50, .05), "bench-lit")
    tubed.add(*tube([(-.32, 0, .14), (0, -.14, .03), (.36, 0, .16)], .014, 3), "wire")
    bar_, box_ = Part("bar"), Part("box")
    magnet(bar_, (-.52, .92), (-.52, .10), .14)
    dial(box_, .66, .02, 0)
    needle = pointer(.66, .02, 0)
    measuring.done("smallgear", list(smaller(glass, wound, powers, tubed, bar_, box_, live, needle)))


# --- a book on a table (3, 12) ---
def tablebook():
    """A book is wrapped in paper and tied; or a thick one lies open, and is read leaf after leaf."""
    start()
    book, tie = Part("book"), Part("string")
    wide, deep, high = .25, .19, .040
    box(book, (0, 0, .004+high/2), (wide, deep, high), "sheet-low", .002)
    for z in (.004, .004+high):
        box(book, (0, 0, z), (wide+.010, deep+.012, .004), "hide")
    box(book, (-wide/2-.004, 0, .004+high/2), (.005, deep+.012, high+.004), "hide-deep")
    box(book, (.02, 0, .0072+high), (.13, .06, .001), "gilding")
    under = Part("paper")
    box(under, (0, 0, .0008), (wide+.02, deep+.05, .0012), "sheet-paper")
    edge, top = wide/2+.010, .008+high
    flaps = []
    for s, long in ((-1, .165), (1, .158)):
        q = Part("flap-left" if s < 0 else "flap-right")
        # (It lies on the table, and goes over about a line half as high as the book.)
        box(q, (s*(edge+long/2), 0, .0010 if s < 0 else .0002), (long, deep+.05, .0010), "sheet-paper")
        flaps.append(q)
    # Its sides, that are seen once a flap has gone over.
    sides = [Part("side-left"), Part("side-right")]
    for q, s in zip(sides, (-1, 1)):
        box(q, (s*edge, 0, top/2), (.0012, deep+.05, top), "sheet-paper")
    up = top+.0045
    for a, b in (((0, -deep/2-.028, up), (0, deep/2+.028, up)), ((-edge-.002, 0, up), (edge+.002, 0, up)), ((0, -deep/2-.028, up), (0, -deep/2-.028, .001)), ((-edge-.002, 0, up), (-edge-.002, 0, .001)), ((edge+.002, 0, up), (edge+.002, 0, .001))):
        rod(tie, a, b, .0022, "redink", 4)
    for s in (-1, 1):
        tie.add(*tube([(.024*s+.020*cos(a), .012*sin(a), up+.004) for a in (2*pi*i/8 for i in range(8))], .0020, 3, True), "redink")
        rod(tie, (0, 0, up+.003), (.030*s, -.034, up+.002), .0020, "redink", 3)
    # The thick one: two heaps of leaves in a cover, and three that go over.
    thick, leaves = Part("thick"), []
    w, d = .20, .28
    for s in (-1, 1):
        box(thick, (s*(w/2+.004), 0, .003), (w+.016, d+.016, .005), "hide")
        box(thick, (s*w/2, 0, .006+(.016 if s < 0 else .024)), (w, d, .032 if s < 0 else .048), "sheet-low", .002)

    def page(q, at, side, seed, lined):
        """What is on a leaf, as it lies there: `side` is where its middle is."""
        def draw(own):
            flat(own, [(side-w/2+.001, -d/2+.001), (side+w/2-.001, -d/2+.001), (side+w/2-.001, d/2-.001), (side-w/2+.001, d/2-.001)], 0, "sheet-paper")
            if lined:
                scribble(own, side-.082, -.028, .164, 6, .017, -.0006, seed=seed)
                bar(own, (side-.030, .070), (side+.030, .070), .012, -.0008, "redink")
                for wide_, tall in ((.050, .022), (.066, .040), (.080, .058)):
                    stroke(own, [(side+wide_*cos(t), .070+tall*sin(t)) for t in (2*pi*i/16 for i in range(17))], .0024, -.0006, "inked")
            else:
                scribble(own, side-.082, .118, .164, 14, .017, -.0006, seed=seed)
        laid(q, leant(0, 0, at, 90), draw)

    page(thick, .0385, -w/2-.001, 31, False)
    page(thick, .0548, w/2+.001, 32, True)
    for k in range(3):
        q = Part(f"leaf-{k}")
        at = .0560+.0012*(2-k)
        page(q, at, w/2+.001, 33+k, k % 2 == 1)
        own = Part("back")
        page(own, -at, -w/2-.001, 40+k, k % 2 == 0)
        first = len(q.places)
        q.places += [turned(180, "Y") @ it for it in own.places]
        q.faces += [[first+i for i in face] for face in own.faces]
        q.stuffs += own.stuffs
        leaves.append(q)
    # It lies for whoever reads it, behind the table.
    for q in (thick, *leaves):
        q.places[:] = [turned(180) @ it for it in q.places]
    measuring.done("tablebook", [book, under, *flaps, *sides, tie, thick, *leaves])


def oneloaf():
    """All the bread that a boy had for a week (2)."""
    from kitchen import loaf

    start()
    board, bread = Part("board"), loaf(detail=9)
    box(board, (0, 0, .010), (.34, .24, .020), "bench", .004)
    bottom = min(v.z for v in bread.places)
    for v in bread.places:
        v.x, v.y, v.z = v.x * 0.51, v.y * 0.53, .020 + (v.z - bottom) * 0.32
    measuring.done("oneloaf", [board, bread], far=.018)


# --- what stands by the wall where he works ---
def labshelf():
    """Boards with bottles, jars, books and a reel of wire, as a room of 1820 had where somebody tried things out.

    They are open to the side of whoever they are turned to: against a wall, that is the room. (They stand a hand off the middle, clear of the
    frame of a window behind them.)"""
    start()
    p, of = Part("shelf"), Random(1821)
    wide, high, deep, off = 1.7, 2.0, .34, .12
    for x in (-wide/2, wide/2):
        box(p, (x, off, high/2), (.05, deep, high), "bench-deep")
    box(p, (0, off+.01-deep/2, high/2), (wide, .02, high), "bench-deep")
    floors = (.10, .58, 1.04, 1.48)
    for z in (*floors, high-.02):
        box(p, (0, off, z), (wide+.02, deep, .035), "bench")

    def bottle(x, z, r, h, stuff, lid):
        n = 7
        p.add(*lathe([(r*.96, 0), (r, h*.10), (r, h*.62), (r*.36, h*.80), (r*.34, h*.94)], n), stuff, move(x, off+.02, z))
        p.add(*lathe([(r*.42, h*.92), (r*.42, h)], n), lid, move(x, off+.02, z))

    def books(x, z, many):
        for _ in range(many):
            w, h = of.uniform(.035, .06), of.uniform(.24, .33)
            box(p, (x+w/2, off-.02, z+h/2), (w*.94, .22, h), of.choice(("hide", "hide-deep", "doorgreen", "sheet-low", "south-deep")))
            x += w

    up = [z+.018 for z in floors]
    for k, (stuff, lid) in enumerate((("pane", "corky"), ("doorgreen-lit", "corky"), ("pane-deep", "sheet-low"), ("pane-lit", "corky"), ("bay", "sheet-low"), ("pane", "sheet-low"), ("doorgreen", "corky"))):
        bottle(-.70+.232*k, up[3], of.uniform(.065, .090), of.uniform(.25, .36), stuff, lid)
    books(-.78, up[2], 9)
    for k, stuff in enumerate(("sheet-low", "wallstone", "sheet-low")):
        p.add(*lathe([(.085, 0), (.10, .05), (.10, .20), (.075, .24)], 8), stuff, move(-.12+.25*k, off, up[2]))
        p.add(*lathe([(.085, .235), (.085, .265)], 8), "bench-lit", move(-.12+.25*k, off, up[2]))
    bottle(.68, up[2], .085, .34, "pane-deep", "corky")
    # Wire on a reel, a bar magnet, a candle in its stick, and books.
    p.add(*lathe([(.16, 0), (.16, .03), (.09, .035), (.09, .20), (.16, .205), (.16, .235)], 10), "bench-lit", move(-.58, off, up[1]))
    p.add(*lathe([(.135, .04), (.135, .195)], 10, False), "wire", move(-.58, off, up[1]))
    box(p, (-.13, off+.04, up[1]+.035), (.22, .09, .07), "north")
    box(p, (.09, off+.04, up[1]+.035), (.22, .09, .07), "south")
    p.add(*lathe([(.075, 0), (.075, .02), (.020, .035), (.020, .12)], 8), "gilding", move(.36, off+.03, up[1]))
    p.add(*lathe([(.018, .12), (.018, .27)], 6), "thread", move(.36, off+.03, up[1]))
    books(.52, up[1], 5)
    box(p, (-.42, off, up[0]+.15), (.62, .28, .30), "bench-lit", .01)
    box(p, (-.42, off+.145, up[0]+.17), (.12, .012, .05), "ironwork-deep")
    p.add(*lathe([(.13, 0), (.16, .10), (.15, .24), (.10, .30), (.11, .33)], 9), "wallstone-deep", move(.22, off, up[0]))
    p.add(*lathe([(.12, 0), (.14, .08), (.13, .20), (.085, .26), (.095, .28)], 9), "bay", move(.60, off, up[0]))
    measuring.done("labshelf", [p])


def threecrossed():
    """All three on one board, small, each as it was seen before: what moved, what crossed what, and that the needle leant over each time."""
    start()
    p = Part("board")
    box(p, (0, .06, MIDDLE), (3.6, .06, 1.68), "boardnight", .012)
    low = .18
    cases, needles = [], []
    for k in range(3):
        q, n = Part(f"case-{k}"), Part(f"needle-{k}")
        x, z = -1.18+1.18*k, 1.02
        measuring.figures(q, str(k+1), x-.52, 1.44, .15, .020, "sheet-paper")
        if k == 0:
            # The plate from aside, between the two ends of the magnet: the lines go through its edge.
            for j in range(3):
                bar(q, (x-.36, z+.02+.11*(j-1)), (x+.44, z+.14+.11*(j-1)), .013, .016, "unseen")
            flat(q, [(x+.02+.21*cos(2*pi*i/20), z+.33*sin(2*pi*i/20)) for i in range(20)], .014, "plate-copper")
            disc(q, x+.02, z, .035, .012, "gilding", 8)
            for j in range(3):
                bar(q, (x-.36, z+.02+.11*(j-1)), (x+.10, z+.089+.11*(j-1)), .013, .010, "unseen")
            box(q, (x-.40, .012, z+.01), (.11, .024, .36), "north")
            box(q, (x+.48, .012, z+.15), (.11, .024, .36), "south")
            bar(q, (x+.07, z+.06), (x+.215, z+.085), .055, .008, "ember")
            arrowed(q, (x+.31, z-.06), (x+.24, z-.34), .024, .006, "corky", .08)
        elif k == 1:
            # The magnet over the tube, whose lines go down with it.
            s, up = .36, z+.10
            for j, first in enumerate(LEAVES[1:]):
                for side in (1, -1):
                    stroke(q, [(x+side*v*s, up-u*s) for u, v in drawn(first, 11)], .013, .018-.0004*j, "unseen")
            for side, of in ((1, "south"), (-1, "north")):
                box(q, (x, .012, up+side*.11), (.095, .024, .22), of)
            for j in range(3):
                flat(q, [(x+r*cos(a), z-.27+.085*j+r*.26*sin(a)) for r, a in [(.185, 2*pi*i/16) for i in range(17)]+[(.150, 2*pi*i/16) for i in range(16, -1, -1)]], .008-.001*j, "ember" if j == 1 else "wire-deep")
            for side in (1, -1):
                arrowed(q, (x+side*.36, z+.36), (x+side*.36, z+.08), .024, .006, "corky", .08)
        else:
            # The ring, and the lines that swell out from its left to its right.
            r = .29
            ringed(q, x, z, r, .016, "ironwork-lit", .085, 28)
            for at, of in ((180, "moss-wire"), (0, "wire-deep")):
                for j in range(5):
                    a = (at+20*(j-2))*pi/180
                    bar(q, (x+(r-.065)*cos(a), z+(r-.065)*sin(a)), (x+(r+.065)*cos(a), z+(r+.065)*sin(a)), .036, .013, "ember" if j == 2 and not at else of)
            for t in (.34, .62, .90):
                ringed(q, x-r+r*t, z, r*t, .010, "unseen", .013, 22)
            for u, v in ((.30, .20), (.34, 0), (.30, -.20)):
                arrowed(q, (x-r+.10+u*.55, z+v*.55), (x-r+.10+u*1.12, z+v*1.12), .018, .006, "corky", .06)
        # There was a current each time.
        ringed(q, x, low, .28, .020, "unseen", .014, 12, 35, 145)
        bar(q, (x, low+.25), (x, low+.31), .018, .018, "unseen")
        arrowed(n, (x, low), (x, low+.26), .026, .008, "live", .08)
        disc(n, x, low, .032, .005, "live", 10)
        cases.append(q)
        needles.append(n)
    measuring.done("threecrossed", [p, *cases, *needles])


# --- the day on which he pushed a magnet into a coil: as large as those are, for his own hands (9) ---
def barmagnet():
    """It lies there from the left, the red end, to the right."""
    start()
    p, long, wide = Part("bar"), .22, .024
    for s, of in ((-1, "north"), (1, "south")):
        box(p, (s*long/4, 0, wide/2), (long/2, wide, wide), of, .0015)
    measuring.done("barmagnet", [p])


TUBE, NEEDLED = -.115, .29


def woundtube():
    """Wire wound round a tube that is open from above, joined to a box with a needle."""
    start()
    p, high, wide = Part("tube"), .135, .024
    box(p, (TUBE, 0, .005), (.13, .11, .010), "bench-lit", .002)
    # A tube of paper: it is seen into from above.
    p.add(*lathe([(wide, .010), (wide, high)], 16, False, False), "sheet-low", move(TUBE))
    p.add(*lathe([(wide-.003, high), (wide-.003, .012)], 16, False, False), "sheet-low", move(TUBE))
    ring = [(r*cos(2*pi*i/16), r*sin(2*pi*i/16), high) for r in (wide-.003, wide) for i in range(16)]
    p.add([(TUBE+x, y, z) for x, y, z in ring], [(i, (i+1) % 16, 16+(i+1) % 16, 16+i) for i in range(16)][::1], "sheet-paper")
    for k in range(11):
        z = .018+.0098*k
        p.add(*tube([(TUBE+(wide+.004)*cos(2*pi*i/12), (wide+.004)*sin(2*pi*i/12), z) for i in range(12)], .0050, 4, True), "wire" if k % 2 else "wire-deep")
    # (The box is larger than those of his other things: its needle is what they look at.)
    box_, needle = Part("box"), pointer(.40, .02, 0)
    dial(box_, .40, .02, 0)
    for q in (box_, needle):
        q.places[:] = [NEEDLED*it for it in q.places]
    p.add(*tube([(TUBE+.028, -.012, .020), (-.045, -.030, .004), (.014, -.016, .020)], .0024, 4), "wire")
    p.add(*tube([(TUBE+.028, .010, .116), (-.040, .026, .080), (.014, .020, .060)], .0024, 4), "wire")
    measuring.done("woundtube", [p, box_, needle])


# --- the three of them again, with the lines that nobody sees laid over them (11) ---
# Degrees that the plate is turned aside, so that what goes from before it to behind it is seen; its middle, and where the ends of the magnet are.
ASIDE, HUBBED, EDGE, GAP = 36, (-.42, .98), .47, .58


def platelines():
    """The plate between the ends of the magnet, that are farther from it than they were: lines go from the one through its edge to the other."""
    start()
    p, hub, plate, spot, lit_, meter = (Part(it) for it in ("board", "hub", "plate", "spot", "spot-lit", "meter"))
    x, z = HUBBED
    to = move(x, 0, 0) @ turned(-ASIDE)
    bench(p, 3.4, 1.9)
    box(p, (0, .92, 1.0), (3.4, .05, 1.84), "boardnight", .012)
    for s, of in ((-1, "north"), (1, "south")):
        box(p, (EDGE, s*(GAP+.14), z), (.17, .28, .74), of, .010, to)
        box(p, (EDGE, s*(GAP+.17), (z-.37+.08)/2), (.10, .12, z-.45), "ironwork", 0, to)
    box(p, (0, .16, (z+.08)/2-.03), (.09, .07, z-.10), "bench-deep", 0, to)
    # (These lie straight in the file, and are turned aside by the stage, since they go round.)
    facing(hub, (x, .16, z), .045, .30, "gilding", 10)
    plate.add(*lathe([(.62, -.014), (.62, .014)], 36), "plate-copper", move(x, 0, z) @ turned(90, "X"))
    for k in range(5):
        a = 2*pi*(k+1)/6
        bar(plate, (x+.12*sin(a), z+.12*cos(a)), (x+.34*sin(a), z+.34*cos(a)), .034, -.016, "plate-copper-deep")
    for q, of, w, y in ((spot, "ember", .10, -.0165), (lit_, "live", .14, -.0185)):
        for s in (1, -1):
            flat(q, [(x-w/2, z+.34), (x+w/2, z+.34), (x+w/2, z+.60), (x-w/2, z+.60)][::s], s*y, of)
    lines, lit = [], []
    for k in range(5):
        up = z+.13*(2-k)
        for name, r, of, out in (("line", .011, "unseen", lines), ("lit", .017, "unseen-lit", lit)):
            q = Part(f"{name}-{k}")
            q.add(*tube([to @ Vector((EDGE, v, up)) for v in (-GAP, GAP)], r, 4), of)
            out.append(q)
    mx = 1.16
    dial(meter, mx, -.30, .08, 1.15)
    a, b = to @ Vector((0, -.14, z)), to @ Vector((EDGE+.17, 0, z-.05))
    meter.add(*tube([a, (a.x+.05, a.y-.14, .50), (a.x+.30, a.y-.10, .11), (mx-.50, -.42, .11), (mx-.42, -.32, .24)], .012, 4), "wire")
    meter.add(*tube([b, (b.x+.10, b.y, .60), (b.x+.16, b.y+.04, .12), (mx-.42, -.24, .20)], .012, 4), "wire")
    measuring.done("platelines", [p, hub, plate, meter, pointer(mx, -.30, .08, 1.15)], [spot, lit_, *lines, *lit])


HALF = .645


def tubelines():
    """The tube and the magnet of `coilneedle`: the lines of that go up and down with it, and cross the one turn of wire that is lit."""
    start()
    p, q, turn, lit_ = Part("table"), Part("bar"), Part("turn"), Part("turn-lit")
    bench(p, 3.2, 1.1)
    box(p, (0, .48, 1.02), (3.2, .05, 1.88), "boardnight", .012)
    p.add(*lathe([(.36, .08), (.36, .14), (.30, .16)], 14), "bench-lit", move(COIL))
    for k in range(9):
        up = .57+.082*(k-4)
        if k != 4:
            p.add(*tube([(COIL+.27*cos(2*pi*i/14), .27*sin(2*pi*i/14), up) for i in range(14)], .016, 3, True), "wire-deep")
    for a in (35, 145):
        w = a*pi/180
        rod(p, (COIL+.245*cos(w), .245*sin(w), .15), (COIL+.245*cos(w), .245*sin(w), .93), .014, "bench-deep", 4)
    for own, r, of in ((turn, .028, "ember"), (lit_, .036, "live")):
        own.add(*tube([(COIL+.27*cos(2*pi*i/16), .27*sin(2*pi*i/16), .57) for i in range(16)], r, 5, True), of)
    dial(p, METER, .06, s=1.25)
    p.add(*tube([(COIL+.27, 0, .21), (COIL+.50, -.14, .11), (.38, -.12, .12), (.52, 0, .20)], .015, 4), "wire")
    p.add(*tube([(COIL+.27, .05, .90), (COIL+.58, .16, .80), (.10, .26, .34), (.50, .16, .30)], .015, 4), "wire")
    magnet(q, (COIL, .97), (COIL, .17), .17)
    every, lit = Part("lines"), []
    for k, first in enumerate(LEAVES):
        line = drawn(first, 13)
        for s in (1, -1):
            stroke(every, [(COIL+s*v*HALF, .57-u*HALF) for u, v in line], .015, -.310-.0004*k, "unseen")
        if k > 1:
            own = Part(f"lit-{k}")
            for s in (1, -1):
                stroke(own, [(COIL+s*v*HALF, .57-u*HALF) for u, v in line], .028, -.314, "unseen-lit")
            lit.append(own)
    measuring.done("tubelines", [p, q, pointer(METER, .06, s=1.25)], [turn, lit_, every, *lit])


SWOLLEN = (.47, .52, .57)


def ringlines():
    """The ring of `ringcoils`: as its left wire is joined, lines swell out from there, and go over the one turn on its right that is lit."""
    start()
    p, live, lead, turn, lit_ = (Part(it) for it in ("table", "live", "lead", "turn", "turn-lit"))
    bench(p, 3.8, 1.1)
    box(p, (0, .48, .92), (3.8, .05, 1.68), "boardnight", .012)
    cx, cz, big, r = 0, .86, .52, .075
    p.add(*tube([(cx+big*cos(2*pi*i/24), 0, cz+big*sin(2*pi*i/24)) for i in range(24)], r, 5, True), "ironwork-lit")
    box(p, (0, .02, .17), (.44, .28, .18), "bench-deep")

    def wound(q, a0, a1, of, deep, thick, n):
        wrapped(q, [(x, 0, z) for x, z in arc(cx, cz, big, a0, a1, n)], r, of, deep, thick, 5)

    wound(p, 118, 242, "moss-wire", "ironwork", .030, 20)
    for s in (-1, 1):
        wound(p, s*9, s*61, "wire-deep", "hide-deep", .026, 8)
    wound(live, 122, 238, "live", "moss-wire", .038, 16)
    for q, of, thick in ((turn, "ember", .040), (lit_, "live", .050)):
        q.add(*tube([(cx+big*cos(a), 0, cz+big*sin(a)) for a in (-7*pi/180, 7*pi/180)], r+thick, 8), of)
    cell(p, -1.42, .10, n=6, wide=.56)
    dial(p, 1.35, .06, s=1.2)
    a = 118*pi/180
    p.add(*tube([(cx+big*cos(a), -.09, cz+big*sin(a)), (-.60, -.10, 1.44), (-1.20, 0, 1.0), (-1.64, .10, .42)], .015, 3), "moss-wire")
    p.add(*tube([(cx+big*cos(a), -.09, cz-big*sin(a)), (-.42, -.18, .22), (-.76, -.20, .12)], .015, 3), "moss-wire")
    rod(p, (-.76, -.20, .08), (-.76, -.20, .19), .034, "gilding", 6)
    rod(lead, (-.76, -.20, .18), (-1.13, .02, .39), .018, "moss-wire", 5)
    rod(lead, (-1.04, -.035, .34), (-1.15, .03, .40), .030, "gilding", 5)
    for z0, up in ((1, 1.30), (-1, .22)):
        p.add(*tube([(cx-big*cos(a), -.09, cz+z0*big*sin(a)), (.56, -.12, up), (.88, -.06, .34 if z0 > 0 else .20)], .015, 3), "wire")
    loops = []
    for k, wide in enumerate(SWOLLEN):
        q = Part(f"loop-{k}")
        ringed(q, cx, cz, wide, -.150-.0004*k, "unseen", .017, 32)
        loops.append(q)
    measuring.done("ringlines", [p, lead, pointer(1.35, .06, s=1.2)], [live, turn, lit_, *loops])


# --- what the signs foretold, and what comes of it now (12) ---
def radiowave():
    """A mast that waves go out from, and a telephone that they come to."""
    start()
    p, screen = Part("mast"), Part("screen")
    bench(p, 3.6, .9)
    box(p, (.72, 0, .11), (.62, .62, .06), "wallstone", .01)
    legs = [(.72+s*.22, t*.22) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    top = 1.62
    at = [[(.72+(x-.72)*(1-.84*k/5), y*(1-.84*k/5), .14+(top-.14)*k/5) for k in range(6)] for x, y in legs]
    for i in range(4):
        rod(p, at[i][0], at[i][5], .020, "tin", 4)
        for k in range(5):
            rod(p, at[i][k], at[(i+1) % 4][k+1], .011, "tin", 3)
    rod(p, (.72, 0, top-.04), (.72, 0, 1.86), .016, "ironwork-lit", 5)
    p.add(*ball(.05, (.72, 0, 1.86), n=8, m=5), "corky")
    waves = []
    for k in range(5):
        q = Part(f"wave-{k}")
        stroke(q, arc(.72, 1.55, .32+.30*k, 158, 214, 10), .030, -.02, "live")
        waves.append(q)
    x, z = -1.18, .72
    box(p, (x, .02, z), (.62, .07, 1.20), "phone", .02)
    box(p, (x, .14, .16), (.46, .30, .16), "bench-deep", .01)
    flat(p, [(x-.27, z-.52), (x+.27, z-.52), (x+.27, z+.52), (x-.27, z+.52)], -.017, "unlit")
    flat(screen, [(x-.27, z-.52), (x+.27, z-.52), (x+.27, z+.52), (x-.27, z+.52)], -.020, "sheet-paper")
    for up, of in ((.30, "doorgreen-lit"), (.06, "under-n"), (-.18, "doorgreen-lit")):
        side = -.05 if of == "under-n" else .05
        flat(screen, [(x+side-.19, z+up-.08), (x+side+.19, z+up-.08), (x+side+.19, z+up+.08), (x+side-.19, z+up+.08)], -.022, of)
        scribble(screen, x+side-.15, z+up+.03, .30, 2, .055, -.024, "inked", seed=int(100*up)+90)
    measuring.done("radiowave", [p], [screen, *waves])


# --- what he saw goes into the notebook, by his own hand (5) ---
# The leaf that is drawn on: its middle, and where the red end of the magnet is on it. The pen: how it leans, and how far up it is held.
LEAF, POLED, LEANS, GRIP = .145, (.165, -.012), (.050, -.045, .125), .036


def sketchbook():
    """A magnet that lies on the table with a wire upright at its end, and beside them a notebook, into which a quill draws which way that goes, place by place. (The stage turns all of it to whoever sits behind the table: `looksBack`.)"""
    start()
    p, pen = Part("table"), Part("pen")
    # What there is to be seen: the magnet, and the wire in its foot.
    for s, of in ((-1, "south"), (1, "north")):
        box(p, (-.190+s*.045, .02, .014), (.09, .022, .022), of, .0015)
    p.add(*lathe([(.026, .001), (.024, .010), (.006, .014)], 10), "bench-lit", move(-.082, .02))
    rod(p, (-.082, .02, .010), (-.082, .02, .190), .0030, "wire", 5)
    p.add(*tube([(-.082, .02, .188), (-.110, .05, .200), (-.190, .10, .100), (-.250, .12, .004)], .0022, 3), "wire")
    # The notebook: two leaves in a cover.
    w, d = .170, .235
    for s in (-1, 1):
        middle = LEAF-w/2+s*w/2
        box(p, (middle, 0, .003), (w+.012, d+.014, .005), "hide")
        box(p, (middle, 0, .009), (w, d, .010), "sheet-low", .0015)
    top = .0146

    def leaves(own):
        for s in (-1, 1):
            middle = LEAF-w/2+s*w/2
            flat(own, [(middle-w/2+.002, -d/2+.001), (middle+w/2-.002, -d/2+.001), (middle+w/2-.002, d/2-.001), (middle-w/2+.002, d/2-.001)], 0, "sheet-paper")
        scribble(own, LEAF-w-w/2+.014, .092, w-.028, 9, .0205, -.0004, seed=61)
        scribble(own, LEAF-w/2+.014, .098, w-.028, 2, .0165, -.0004, seed=62)
        x, y = POLED
        for a, b, of in ((-.110, -.055, "south"), (-.055, 0, "north")):
            flat(own, [(x+a, y-.007), (x+b, y-.007), (x+b, y+.007), (x+a, y+.007)], -.0004, of)

    laid(p, leant(0, 0, top, 90), leaves)
    marks = []
    for k in range(4):
        q = Part(f"mark-{k}")

        def one(own, k=k):
            tail, tip = around(*POLED, .042, k+.5, 4, .023)
            arrowed(own, tail, tip, .0042, -.0008, "inked", .013)

        laid(q, leant(0, 0, top, 90), one)
        marks.append(q)
    # The quill: its point is at the tail of the first arrow.
    tail, _ = around(*POLED, .042, .5, 4, .023)
    foot = Vector((*tail, top+.001))
    lean = Vector(LEANS).normalized()
    line = [foot+lean*t for t in (0, .010, .09, .19)]
    pen.add(*tube(line, [.0004, .0022, .0024, .0010], 5), "thread")
    side = lean.cross(Vector((0, -1, .4))).normalized()
    for s in (1, -1):
        shape = [foot+lean*t+side*(s*wide) for t, wide in ((.075, 0), (.100, .015), (.165, .017), (.205, .004), (.19, 0))]
        both(pen, shape, [(0, 1, 2, 3, 4)], "sheet-paper")
    measuring.done("sketchbook", [p, *marks, pen])


# --- where he was born (2) ---
def smithanvil():
    """An anvil on a block, a bar of hot iron on that, and a hammer that somebody swings: they stand at its left end."""
    start()
    p, hammer, sparks = Part("anvil"), Part("hammer"), Part("sparks")
    p.add(*lathe([(.21, 0), (.20, .51)], 12), "bench-deep")
    for z in (.10, .41):
        p.add(*lathe([(.216, z), (.216, z+.035)], 12, False, False), "ironwork-deep")
    p.add(*block((.30, .20, .07), (0, 0, .545)), "ironwork")
    p.add(*block((.17, .12, .10), (0, 0, .625)), "ironwork")
    p.add(*block((.40, .13, .10), (0, 0, .720), .008), "ironwork-lit")
    # Its horn is on the right.
    p.add(*tube([(.19, 0, .730), (.29, 0, .738), (.40, 0, .758)], [.050, .036, .006], 7), "ironwork-lit")
    top = .770
    # The iron lies across, its cold end toward whoever holds it.
    box(p, (-.13, .0, top+.012), (.20, .030, .024), "ironwork-deep", .003)
    box(p, (.045, .0, top+.012), (.15, .032, .024), "hot", .003)
    # The hammer as it strikes: held at its end, on the left and nearer to those who watch.
    rod(hammer, (-.300, -.10, top+.075), (.055, -.004, top+.075), .013, "bench-lit", 6)
    hammer.add(*block((.052, .050, .110), (.055, 0, top+.079), .008), "ironwork-lit")
    for k in range(7):
        a = pi*(k+.5)/7
        b = .7*sin(k*2.1)
        rod(sparks, (.05+.05*cos(a), -.03, top+.03+.03*sin(a)), (.05+.15*cos(a), -.03+.06*b, top+.03+(.11+.03*(k % 2))*sin(a)), .005, "live", 3)
    # (All of it is as near to whoever stands there as an arm is long.)
    for q in (p, hammer, sparks):
        q.places[:] = [Vector(it)+Vector((-.10, .42, 0)) for it in q.places]
    measuring.done("smithanvil", [p, hammer], [sparks])


# --- a plate of copper that a magnet goes after (10) ---
PLATTER = .60


def followmagnet():
    """A magnet hangs on a thread over a plate of copper: that is turned, and it goes round after it."""
    start()
    p, plate, wheel, bar_ = (Part(it) for it in ("frame", "plate", "wheel", "magnet"))
    bench(p, 3.0, 1.5)
    for s in (-1, 1):
        rod(p, (s*.86, .30, .08), (s*.86, .30, 1.70), .034, "bench-lit", 6)
    rod(p, (-.94, .30, 1.68), (.94, .30, 1.68), .034, "bench-lit", 6)
    rod(p, (0, .30, 1.70), (0, -.02, 1.70), .022, "gilding", 6)
    rod(p, (0, 0, .08), (0, 0, .30), .060, "ironwork", 8)
    plate.add(*lathe([(.040, .30), (.040, PLATTER-.02), (.60, PLATTER-.02), (.60, PLATTER)], 32), "plate-copper")
    plate.add(*lathe([(.11, .24), (.11, .29)], 12), "bench-deep")
    # (What is on it tells that it goes round.)
    for k in range(6):
        a = k*pi/3
        x, y, u, v = cos(a), sin(a), -sin(a), cos(a)
        plate.add([(.14*x-.016*u, .14*y-.016*v, PLATTER+.003), (.56*x-.030*u, .56*y-.030*v, PLATTER+.003), (.56*x+.030*u, .56*y+.030*v, PLATTER+.003), (.14*x+.016*u, .14*y+.016*v, PLATTER+.003)], [(0, 1, 2, 3)], "plate-copper-deep")
    # A wheel with a handle turns it by a band.
    wx = 1.20
    rod(p, (wx, 0, .08), (wx, 0, .22), .05, "ironwork", 6)
    wheel.add(*lathe([(.24, .23), (.21, .265), (.24, .30)], 16), "bench-lit", move(wx))
    rod(wheel, (wx+.15, 0, .30), (wx+.15, 0, .50), .030, "hide", 6)
    for s in (-1, 1):
        rod(p, (0, s*.112, .265), (wx, s*.215, .265), .010, "cotton", 4)
    up = PLATTER+.24
    bar_.add(*tube([(0, 0, 1.69), (0, 0, up+.06)], .007, 3), "thread")
    magnet(bar_, (-.42, up), (.42, up), .11)
    box(bar_, (0, 0, up), (.05, .125, .125), "gilding")
    measuring.done("followmagnet", [p, plate, wheel, bar_])


# --- what motors turn now (6) ---
RAILS = (.72, .56)


def fantrain():
    """A fan whose blades go round, and a train that goes round and round on its rails."""
    start()
    p, blades, train = Part("ground"), Part("blades"), Part("train")
    box(p, (0, 0, .04), (3.1, 1.5, .08), "bench-lit", .012)
    fx, fz, r = -.86, .98, .44
    p.add(*lathe([(.26, .08), (.25, .12), (.05, .15), (.035, fz-.10)], 14), "ironwork-lit", move(fx, .10))
    # The motor is behind the blades, and round those is a cage.
    facing(p, (fx, .20, fz), .13, .18, "ironwork", 12)
    for y in (-.13, .05):
        p.add(*tube([(fx+(r+.05)*cos(2*pi*i/18), y, fz+(r+.05)*sin(2*pi*i/18)) for i in range(18)], .014, 3, True), "tin")
    for k in range(6):
        a = pi*k/3+.3
        x, z = cos(a), sin(a)
        p.add(*tube([(fx+.07*x, -.15, fz+.07*z), (fx+(r+.05)*x, -.13, fz+(r+.05)*z), (fx+(r+.05)*x, .05, fz+(r+.05)*z)], .008, 3), "tin")
    facing(blades, (fx, -.04, fz), .075, .12, "unseen", 12)
    for k in range(3):
        a = 2*pi*k/3
        places = []
        for t, w in ((.06, -.30), (.24, -.55), (.42, -.46), (.42, .10), (.24, .34), (.06, .30)):
            places.append((fx+t*cos(a+w), -.04+(.035 if w > 0 else -.035), fz+t*sin(a+w)))
        both(blades, places, [(0, 1, 4, 5), (1, 2, 3, 4)], "unseen")
    # Rails, with what they lie on.
    x0, r = RAILS
    p.add(*lathe([(r+.15, .081), (r+.15, .086)], 20, False), "wallstone-deep", move(x0))
    p.add(*lathe([(r-.15, .087), (r-.15, .090)], 16, False), "grassy", move(x0))
    for k in range(16):
        # (Flat ones: their sides are not seen.)
        a = 2*pi*k/16
        x, y, u, v = cos(a), sin(a), -.024*sin(a), .024*cos(a)
        p.add([(x0+.44*x-u, .44*y-v, .098), (x0+.68*x-u, .68*y-v, .098), (x0+.68*x+u, .68*y+v, .098), (x0+.44*x+u, .44*y+v, .098)], [(0, 1, 2, 3)], "bench-deep")
    for d in (-.065, .065):
        p.add(*tube([(x0+(r+d)*cos(2*pi*i/20), (r+d)*sin(2*pi*i/20), .112) for i in range(20)], .011, 3, True), "tin")
    for a in (-112, -68):
        # The cars, one after the other; at the front they go to the left.
        to = move(x0+r*cos(a*pi/180), r*sin(a*pi/180), 0) @ turned(a+90)
        box(train, (0, 0, .27), (.37, .19, .24), "housewall", 0, to)
        box(train, (0, 0, .185), (.375, .195, .06), "doorgreen-lit", 0, to)
        box(train, (0, 0, .40), (.33, .15, .025), "ironwork-lit", 0, to)
        for s in (-1, 1):
            # Its windows, on either side and at either end.
            for u in (-.115, 0, .115):
                train.add([(u-s*.040, s*.0965, .265), (u-s*.040, s*.0965, .350), (u+s*.040, s*.0965, .350), (u+s*.040, s*.0965, .265)], [(0, 1, 2, 3)], "boardnight-lit", to)
            train.add([(s*.1865, s*.065, .265), (s*.1865, s*.065, .350), (s*.1865, -s*.065, .350), (s*.1865, -s*.065, .265)], [(0, 1, 2, 3)], "boardnight-lit", to)
            for u in (-.10, .10):
                box(train, (u, s*.065, .135), (.075, .02, .045), "ironwork-deep", 0, to)
    # What takes the current to them from above.
    to = move(x0+r*cos(-112*pi/180), r*sin(-112*pi/180), 0) @ turned(-22)
    train.add(*tube([(.05, 0, .41), (-.05, 0, .47), (.04, 0, .53)], .009, 3), "ironwork", to)
    measuring.done("fantrain", [p, blades, train])
