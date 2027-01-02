"""Birds and tortoises out of numbers: the line of a back, the line of a belly and how wide it is between them, with a
colour of its own on every corner. Birds are one long from beak to tail and stand at z = 0; all look to +x, and those who
watch are on the side of -y. What a kind is, is said by tables (`PERCHED`, `SKIN` …) and by the numbers of its beak."""
from math import acos, atan2, cos, hypot, pi, radians, sin
from random import Random

from mathutils import Matrix, Vector

import kit
import measuring
from kit import ball, tube
from maternity import again

DARK = (.13, .12, .13)
LIGHT = (.94, .92, .86)


def mixed(a, b, t):
    t = max(0.0, min(1.0, t))
    return tuple(p+(q-p)*t for p, q in zip(a, b))


def lit(c, by):
    return tuple(max(0.0, min(1.0, v*by)) for v in c)


def smooth(a, b, x):
    t = max(0.0, min(1.0, (x-a)/(b-a)))
    return t*t*(3-2*t)


class Tinted(kit.Part):
    """A part whose colours are on its corners: `of` is the name of a stuff, a colour, or one colour for each place."""

    def __init__(self, name, angle=55):
        super().__init__(name)
        self.tints, self.angle = [], angle

    def add(self, places, faces, of, to=None, uv=None):
        places = list(places)
        if isinstance(of, str):
            of = kit.STUFFS[of][0]
        if not isinstance(of, list):
            of = [of]*len(places)
        self.tints += of
        super().add(places, faces, "mixed", to)

    def built(self, angle=None):
        # (Places that are the same in all are one: the skins on either side of it go over into one another there.)
        at, found, places, tints = [], {}, [], []
        for place, rgb in zip(self.places, self.tints):
            key = (*(round(v, 5) for v in place), *(round(c, 3) for c in rgb))
            if key not in found:
                found[key] = len(places)
                places.append(place)
                tints.append(rgb)
            at.append(found[key])
        faces = [[at[i] for i in face] for face in self.faces]
        faces = [[i for k, i in enumerate(face) if i != face[k-1]] for face in faces]
        kept = [k for k, face in enumerate(faces) if len(set(face)) > 2]
        self.places, self.tints = places, tints
        self.faces, self.stuffs = [faces[k] for k in kept], [self.stuffs[k] for k in kept]
        return super().built(angle or self.angle)


def done(name, solid, more=(), pictures=(), far=.06, least=.66):
    """As measuring.done, with the colours of `Tinted`."""
    objects, flats = [it.built() if isinstance(it, Tinted) else it.built(40) for it in solid], [it.built(100) for it in pictures]
    kit.opened(objects, far=far, least=least, steps=5)
    kit.opened(flats, far=.001, rays=1, least=1.0)
    kit.mixed(objects+flats, apart="glow-")
    for made in flats:
        for i, of in enumerate(made.data.materials):
            if of.name == "mixed":
                made.data.materials[i] = kit.stuff("glow-picture")
    for made, part in zip(objects+flats, [*solid, *pictures]):
        if isinstance(part, Tinted):
            layer = made.data.color_attributes["Color"].data
            for it, rgb in zip(layer, part.tints):
                seen = [c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4 for c in rgb]
                it.color = (*(a*b for a, b in zip(seen, it.color)), 1)
    byname = {it.name: it for it in objects+flats}
    for first, places in more:
        # (A list is of parts that have a number; else they have names of their own.)
        named = places if isinstance(places, dict) else {f"{first}-{i}": to for i, to in enumerate(places)}
        shape = byname[first if isinstance(places, dict) else f"{first}-0"]
        for name_, to in named.items():
            if name_ == shape.name:
                shape.matrix_world = to
            else:
                again(name_, shape, to)
    kit.told(name, objects+flats, name)


# --- skins ---
def between(rows, many):
    """As many rows, evenly far from one another, on the smooth lines through those that are given."""
    fine = kit.curve([Vector(r[:3]) for r in rows], 12), kit.curve([Vector((*r[3:], 0, 0)[:3]) for r in rows], 12)
    fine = [(*a, *b) for a, b in zip(*fine)]
    middle = [((r[0]+r[2])/2, (r[1]+r[3])/2) for r in fine]
    way = [0.0]
    for (a, b), (c, d) in zip(middle, middle[1:]):
        way.append(way[-1]+hypot(c-a, d-b))
    out, k = [], 0
    for i in range(many):
        at = way[-1]*i/(many-1)
        while k < len(way)-2 and way[k+1] < at:
            k += 1
        t = (at-way[k])/max(1e-9, way[k+1]-way[k])
        out.append([p+(q-p)*t for p, q in zip(fine[k], fine[k+1])])
    return out


class Skin:
    """Rings along a body. Rows: where its back is (x, z), where its belly is (x, z), and half as wide as it is."""

    def __init__(self, rows, many=20, n=14, full=1.0):
        self.rows, self.n, self.full = between(rows, many), n, full

    def at(self, i, a):
        """On the ring `i` (a number between two is there too), so far round: 0 is the near side, a quarter the back."""
        k = max(0, min(len(self.rows)-2, int(i)))
        t = i-k
        bx, bz, kx, kz, w = (p+(q-p)*t for p, q in zip(self.rows[k][:5], self.rows[k+1][:5]))
        s, c = sin(a), cos(a)
        up = abs(s)**self.full*(1 if s >= 0 else -1)
        out = abs(c)**self.full*(1 if c >= 0 else -1)
        return Vector(((bx+kx)/2+(bx-kx)/2*up, -w*out, (bz+kz)/2+(bz-kz)/2*up))

    def put(self, p, colour, to=None, low=True, high=True):
        many, n = len(self.rows), self.n
        places = [self.at(i, 2*pi*k/n) for i in range(many) for k in range(n)]
        tints = [colour(i/(many-1), 2*pi*k/n, places[i*n+k], k) for i in range(many) for k in range(n)]
        faces = [(i*n+k, (i+1)*n+k, (i+1)*n+(k+1) % n, i*n+(k+1) % n) for i in range(many-1) for k in range(n)]
        if low:
            faces.append(tuple(range(n)))
        if high:
            faces.append(tuple(reversed(range((many-1)*n, many*n))))
        p.add(places, faces, tints, to)

    def side(self, x, z, off=0.0):
        """Where its near side is, seen from there."""
        if not hasattr(self, "seen"):
            self.seen = [self.at(i*(len(self.rows)-1)/70, -pi/2+pi*k/40) for i in range(71) for k in range(41)]
        found = min(self.seen, key=lambda q: (q.x-x)**2+(q.z-z)**2)
        return Vector((x, found.y-off, z))


def feather(p, skin, line, wide, of, edge, to, off, side=1, tip=.5, least=.02):
    """One that lies on a skin: along `line` (x, z), pale at its edge. `side`: -1 on the far side."""
    n = len(line)
    places, tints = [], []
    for i, (x, z) in enumerate(line):
        a, b = line[max(0, i-1)], line[min(n-1, i+1)]
        long = hypot(b[0]-a[0], b[1]-a[1]) or 1
        ux, uz = -(b[1]-a[1])/long, (b[0]-a[0])/long
        t = i/(n-1)
        w = wide*(.62+.38*sin(pi*min(1, t*1.25+.12)))*(1 if t < .75 else 1-(1-tip)*((t-.75)/.25)**2)
        for s in (-1, 0, 1):
            q = skin.side(x+ux*w*s, z+uz*w*s, off+(.004 if s == 0 else 0))
            q.y = min(q.y, -least-off)
            places.append((q.x, q.y*side, q.z))
            tints.append(mixed(of, edge, .15*t) if s == 0 else mixed(of, edge, .35+.65*t if s < 0 else .15+.3*t))
    faces = []
    for i in range(n-1):
        for s in (0, 1):
            f = (3*i+s, 3*i+s+1, 3*i+s+4, 3*i+s+3)
            faces.append(f if side < 0 else f[::-1])
    p.add(places, faces, tints, to)


def eye(p, at, r, to, ring=None, side=1, plain=False):
    """A bright dark eye on the near side (or on the far one). `plain`: for one that is seen from afar."""
    x, y, z = at
    y *= side
    if plain:
        if ring:
            p.add(*ball(r*1.32, (x, y+.35*r*side, z), (1, .5, 1), 7, 2), ring, to)
        p.add(*ball(r, (x, y, z), (1, .62, 1), 7, 3), DARK, to)
        a, b, c = x+r*.35, y-.62*r*side, z+r*.40
        glint = [(a-r*.26, b, c), (a, b, c-r*.26), (a+r*.26, b, c), (a, b, c+r*.26)]
        p.add(glint, [(0, 1, 2, 3) if side > 0 else (3, 2, 1, 0)], LIGHT, to)
        return
    if ring:
        p.add(*ball(r*1.32, (x, y+.35*r*side, z), (1, .5, 1), 8, 3), ring, to)
    p.add(*ball(r, (x, y, z), (1, .62, 1), 8, 4), DARK, to)
    p.add(*ball(r*.30, (x+r*.32, y-.55*r*side, z+r*.40), (1, .5, 1), 4, 3), LIGHT, to)


# --- the beak ---
def beak(p, to, dark=(.25, .22, .21), pale=(.47, .41, .36), arch=.10, hook=.05, many=7, n=6, nose=True, slim=1.0):
    """One long, one deep and one wide where it begins at x = 0: whoever puts it somewhere says how long, wide and deep.
    `arch`: how far its upper line bulges; `hook`: how far its point hangs down; `slim`: over 1 it is thin early on."""
    gape = lambda s: -.17+.13*smooth(0, .35, s)-hook*s*s
    top = lambda s: gape(s)+(.60*(1-s**slim)+arch*sin(pi*s))*(1-s**6)
    low = lambda s: gape(s)-(.33*(1-s**(.9*slim))+.03*sin(pi*s))*(1-s**5)
    half = lambda s: .47*(1-s**(1.25*slim))+.004
    # (It goes on into the head and gets narrower there: so its edge is not to be seen, and it grows out of the face.)
    ways = [-1]+[(i/(many-1))**.85 for i in range(many)]
    rooted = lambda s, y, z: (-.60, y*.45, -.03+(z+.03)*.40) if s < 0 else (s, y, z)
    places, tints = [], []
    for t in ways:
        s = max(0, t)
        for k in range(n+1):
            a = pi*k/n
            places.append(rooted(t, -half(s)*cos(a)*1.04, gape(s)+(top(s)-gape(s))*sin(a)**.85))
            tints.append(mixed(dark, pale, (.75 if k in (0, n) else .25)*(1-.6*s)+(.25 if k == n//2 else 0)))
    m = n+1
    faces = [(i*m+k, (i+1)*m+k, (i+1)*m+k+1, i*m+k+1) for i in range(many) for k in range(n)]
    faces += [(i*m+n, (i+1)*m+n, (i+1)*m, i*m) for i in range(many)]
    p.add(places, faces, tints, to)
    # What is under it, a little narrower: between them is a dark line.
    places, tints = [], []
    for t in ways:
        s = min(max(0, t), .96)
        for k in range(n):
            a = pi*k/(n-1)
            x, y, z = rooted(t, -half(s)*cos(a)*.90, gape(s)-.012+(low(s)-gape(s))*sin(a)**.8)
            places.append((x*.97, y, z))
            tints.append(lit(dark, .55) if k in (0, n-1) else mixed(dark, pale, .75-.5*s))
    faces = [(i*n+k+1, (i+1)*n+k+1, (i+1)*n+k, i*n+k) for i in range(many) for k in range(n-1)]
    p.add(places, faces, tints, to)
    if nose:
        for side in (1, -1):
            p.add(*ball(.045, (.13, -side*.37, .20), (1.5, .5, 1), 5, 3), lit(dark, .5), to)


# --- birds ---
# Where the back is, where the belly is, half as wide. From the tail to the brow.
PERCHED = [(-.27, .335, -.265, .290, .030), (-.17, .395, -.15, .230, .098), (-.05, .478, .00, .175, .155), (.05, .566, .135, .190, .174), (.105, .640, .235, .270, .166),
           (.128, .702, .300, .375, .146), (.160, .755, .345, .470, .136), (.235, .793, .372, .540, .130), (.318, .776, .388, .583, .110), (.376, .724, .402, .612, .078), (.408, .684, .415, .640, .032)]
# Lying straight, as they lie in a drawer.
SKIN = [(-.26, .035, -.26, -.035, .030), (-.16, .085, -.16, -.095, .090), (-.03, .125, -.03, -.145, .140), (.08, .140, .09, -.155, .150), (.17, .128, .19, -.125, .128),
        (.23, .118, .25, -.095, .108), (.29, .115, .30, -.085, .102), (.342, .098, .342, -.078, .088), (.378, .064, .378, -.054, .060), (.398, .024, .398, -.022, .024)]
# A long slim one on long legs, with a long tail.
MOCKING = [(-.18, .405, -.17, .372, .022), (-.10, .440, -.08, .335, .062), (.00, .500, .035, .305, .098), (.09, .570, .135, .330, .112), (.150, .632, .215, .410, .104),
           (.185, .690, .262, .510, .084), (.215, .738, .300, .590, .076), (.265, .768, .325, .640, .074), (.322, .754, .346, .670, .060), (.356, .724, .362, .682, .040), (.374, .706, .375, .696, .014)]
# Plump, with hardly a neck and its eyes far back.
SNIPE = [(-.40, .375, -.40, .345, .030), (-.32, .430, -.30, .275, .110), (-.18, .500, -.12, .185, .185), (-.02, .540, .05, .155, .205), (.12, .570, .185, .200, .188),
         (.205, .630, .285, .300, .142), (.255, .690, .345, .405, .112), (.315, .722, .385, .480, .102), (.385, .706, .425, .540, .078), (.440, .655, .447, .588, .042)]


def tail(p, to, root, end, wide, of, edge, many=5, plain=False):
    """Feathers in a fan from `root` to `end` (x, z), over one another."""
    (x0, z0), (x1, z1) = root, end
    if plain:
        # One skin whose end is as jagged as three feathers.
        line = [(0, -.30), (0, .30), (.93, 1.30), (1, .92), (.95, .42), (.98, 0), (.95, -.42), (1, -.92), (.93, -1.30)]
        for off, by in ((.004, 1), (-.004, .8)):
            places = [(x0+(x1-x0)*s, wide*d, z0+(z1-z0)*s+off+(.012 if d == 0 else 0)) for s, d in line]
            faces = [(0, 5, 4), (0, 4, 1), (1, 4, 3), (1, 3, 2), (0, 6, 5), (0, 7, 6), (0, 8, 7)]
            p.add(places, faces if off > 0 else [f[::-1] for f in faces], [lit(of if s < .5 or d == 0 else edge if abs(d) < 1 else mixed(of, edge, .4), by) for s, d in line], to)
        return
    for k in range(many):
        t = k/(many-1)*2-1
        lift = .010*(1-abs(t))
        w = wide*.42
        y0, y1 = t*wide*.38, t*wide
        long = 1-.10*(abs(t) < .4)
        ex, ez = x0+(x1-x0)*long, z0+(z1-z0)*long
        places, tints = [], []
        for s in (0, .55, .93, 1):
            for d in (-1, 0, 1):
                half = w*(.55+.45*s)*(1 if s < .95 else .45)
                places.append((x0+(ex-x0)*s, y0+(y1-y0)*s+d*half, z0+(ez-z0)*s+lift+(.006 if d == 0 else 0)))
                tints.append(mixed(of, edge, .1 if d == 0 else .25+.5*s))
        faces = [(3*i+d, 3*i+d+1, 3*i+d+4, 3*i+d+3) for i in range(3) for d in (0, 1)]
        p.add(places, faces, tints, to)
        p.add([(x, y, z-.007) for x, y, z in places], [f[::-1] for f in faces], [lit(c, .8) for c in tints], to)


def wing(p, skin, to, of, edge, spots, side, rich=True, cover=None):
    """A folded one: `spots` say where its feathers begin and end, from the lowest to those that lie over them."""
    off = .006
    for lines, wide, c in spots:
        for a, b, bow in lines:
            mid = ((a[0]+b[0])/2-(b[1]-a[1])*bow, (a[1]+b[1])/2+(b[0]-a[0])*bow)
            line = [a, mid, (b[0]*.75+mid[0]*.25, b[1]*.75+mid[1]*.25), b] if rich else [a, mid, b]
            feather(p, skin, line, wide, mixed(of, cover or of, c), edge, to, off, side)
            off += .0011
        off += .004


def fan(a, b, c, d, many, bow=.06):
    """`many` feathers side by side: the first from a to b, the last from c to d."""
    out = []
    for k in range(many):
        t = k/max(1, many-1)
        out.append(((a[0]+(c[0]-a[0])*t, a[1]+(c[1]-a[1])*t), (b[0]+(d[0]-b[0])*t, b[1]+(d[1]-b[1])*t), bow))
    return out


def shanks(p, to, of, at, knee, foot, r, toes, claw=DARK, up=0.0, sides=(1, -1), y=.05, thigh=None, heel=.72, plain=False):
    """Its legs with their toes and claws."""
    for side in sides:
        s = -side
        if plain:
            if thigh:
                p.add(*tube([(at[0], s*y, at[1]+.03), (knee[0]-.004, s*y*1.05, knee[1]+.015)], [thigh[0], r*1.5], 6), thigh[1], to)
            p.add(*tube([(knee[0], s*y*1.05, knee[1]+.02), (foot, s*y*1.1, r)], [r*1.2, r], 4), of, to)
            for a, long in ((-30, toes), (0, toes*1.12), (30, toes), (180, toes*heel)):
                w = radians(a)
                p.add(*tube([(foot, s*y*1.1, r*.9), (foot+long*1.08*cos(w), s*y*1.1+long*1.08*sin(w), r*.3)], [r*.9, r*.25], 3), [of]*3+[claw]*3, to)
            continue
        line = [(at[0], s*y, at[1]), (knee[0], s*y*1.05, knee[1]), (foot, s*y*1.1, r*1.2+up)]
        if thigh:
            p.add(*tube([(at[0], s*y, at[1]+.03), (knee[0]-.004, s*y*1.05, knee[1]+.015)], [thigh[0], r*1.5], 7), thigh[1], to)
        p.add(*tube(line, [r*1.2, r*1.15, r], 6), of, to)
        for a, long in ((-26, toes), (0, toes*1.12), (26, toes), (180, toes*heel)):
            w = radians(a)
            c, q = cos(w), sin(w)
            root = (foot, s*y*1.1, r+up)
            spot = lambda d, z: (root[0]+d*c, root[1]+d*q, z+up)
            p.add(*tube([root, spot(long*.45, r*1.35), spot(long*.85, r*.75)], [r*.95, r*.82, r*.6], 4), of, to)
            p.add(*tube([spot(long*.82, r*.9), spot(long*1.10, r*.05)], [r*.6, r*.08], 3), claw, to)


BROWN = dict(back=(.45, .37, .30), streak=(.30, .245, .21), belly=(.82, .75, .62), breast=(.66, .56, .44), brow=(.74, .65, .51), cheek=(.50, .41, .33), wing=(.33, .275, .24), edge=(.68, .57, .43))
BLACK = dict(back=(.215, .21, .225), streak=(.165, .16, .175), belly=(.27, .265, .275), breast=(.225, .22, .235), brow=(.235, .23, .245), cheek=(.20, .195, .21), wing=(.175, .165, .175), edge=(.36, .34, .33))
PALE = dict(back=(.57, .53, .42), streak=(.47, .43, .34), belly=(.86, .82, .70), breast=(.80, .74, .60), brow=(.80, .75, .60), cheek=(.62, .57, .45), wing=(.40, .36, .29), edge=(.72, .66, .52))


def finch(p, to, coat=BROWN, lying=False, rich=True, legs=True, seen=(1, -1), many=20, n=14):
    """A small bird with a round head; its beak begins at `ROOT`."""
    rows = SKIN if lying else PERCHED
    skin = Skin(rows, many, n)

    def colour(t, a, at, k):
        up = sin(a)
        c = mixed(coat["belly"], coat["back"], smooth(-.15, .35, up))
        # Streaks along its back and on its breast.
        if up > .25 and .12 < t < .86:
            c = mixed(c, coat["streak"], .65 if k % 2 else 0)
        if -.98 < up <= .25 and .34 < t < .74:
            c = mixed(c, coat["breast"], .45)
            c = mixed(c, coat["streak"], .55*(k % 2))
        if t > .74:
            # Its head: a dark crown, a pale brow, a dark cheek, a pale throat.
            c = coat["streak"] if up > .80 else coat["brow"] if up > .52 else coat["cheek"] if up > -.45 else mixed(coat["belly"], coat["breast"], .4)
        return c

    skin.put(p, colour, to)
    if lying:
        top, low = (.10, .085), (.12, -.045)
        spots = [(fan((-.02, -.030), (-.40, -.045), (-.02, .035), (-.42, .010), 3), .026, 0), (fan((.06, -.045), (-.17, -.075), (.02, .075), (-.20, .055), 4 if rich else 3), .034, .25),
                 (fan((.13, -.035), (.00, -.075), (.10, .085), (-.04, .085), 3), .040, .6)]
        tail(p, to, (-.22, .0), (-.55, -.012), .050, coat["wing"], coat["edge"], plain=not rich)
        eyes = (.318, .030)
    else:
        spots = [(fan((-.02, .355), (-.365, .262), (-.03, .415), (-.38, .300), 3 if rich else 2), .025 if rich else .032, 0), (fan((.075, .325), (-.17, .250), (.00, .455), (-.215, .360), 4 if rich else 2), .036 if rich else .048, .2),
                 (fan((.165, .390), (.045, .270), (.075, .540), (-.060, .410), 4 if rich else 3), .043, .5)]
        tail(p, to, (-.22, .325), (-.500, .228), .058, coat["wing"], coat["edge"], plain=not rich)
        eyes = (.300, .690)
    for side in seen:
        wing(p, skin, to, coat["wing"], coat["edge"], spots, side, rich, coat["back"])
        eye(p, skin.side(*eyes, .001), .0215, to, coat["brow"], side, not rich)
    if legs and not lying:
        shanks(p, to, (.26, .235, .23), (.045, .215), (.02, .130), .045, .0115, .085, y=.055, thigh=(.045, coat["breast"]), plain=not rich)
    return skin


def standing(p, to, coat=BROWN):
    """The legs of `finch` by themselves, for one that bends down over them."""
    shanks(p, to, (.26, .235, .23), (.045, .215), (.02, .130), .045, .0115, .085, y=.055, thigh=(.045, coat["breast"]))


# Where a beak begins on it, and how wide it is there for its depth.
ROOT = {False: (.378, 0, .668), True: (.372, 0, .006)}


def billed(long, deep, wide=None):
    """To where `beak` goes on a finch that is one long. A deep one begins further back, where the head is as deep."""
    back = max(0, deep-.10)*.42
    return Matrix.Translation((-back, 0, 0)) @ Matrix.Diagonal((long+back, wide or deep*.92, deep, 1))


# --- tortoises ---
class Shell:
    """It looks to +x, is one half as long, and its edge is about z = 0. `saddle`: 0 a dome, 1 turned up in front."""

    def __init__(self, saddle=0.0):
        self.saddle = saddle

    def at(self, p, q, off=0.0):
        """Over the place (p, q) of a round disc: p to the front, q to the far side."""
        r = min(1.0, hypot(p, q))
        a = atan2(q, p)
        s = self.saddle
        front, back = max(0, cos(a)), max(0, -cos(a))
        flat = sin(r*pi/2)**(.94+.04*s)
        high = max(0.0, cos(r*pi/2))**(.94-.12*s)
        x = cos(a)*flat*(1+.05*s*front**3)+.03*back**4*r**6
        y = sin(a)*flat*(.76-.13*s*smooth(-.2, .9, cos(a))-.03*s)
        z = (.80-.14*s)*high+s*.55*front**2.6*r**1.7
        # Its edge goes up over its legs and flares out there, and hangs down between them.
        over = max(0, sin(2*abs(a)-.12))**2 if abs(a) < pi/2 else max(0, sin(2*abs(a)+.10))**2
        rim = r**5
        z += rim*(.075*over-.045*(1-over)*(1-front)+.05*front**6)
        x *= 1+.03*rim+.035*rim*over
        y *= 1+.03*rim+.045*rim*over
        if off:
            d = .02
            u = self.at(p+d, q)-self.at(p-d, q)
            v = self.at(p, q+d)-self.at(p, q-d)
            way = u.cross(v)
            if way.length < 1e-9:
                way = Vector((0, 0, 1))
            return Vector((x, y, z))+way.normalized()*off
        return Vector((x, y, z))


SEAMS = [.855, .50, .14, -.23, -.60, -.865]
RING = .865


def plates(many=22):
    """All of them, `many` at its edge, each a line round it on the disc, against the clock from above: the five of its back, four to either side, and those of its edge."""
    out = []
    for k in range(5):
        a, b = SEAMS[k], SEAMS[k+1]
        m = (a+b)/2
        w0, w1, wide = (.19 if k == 0 else .185), (.17 if k == 4 else .185), (.285 if 0 < k < 4 else .205)
        out.append(("back", [(a, -w0), (a, w0), (m, wide), (b, w1), (b, -w1), (m, -wide)]))
    # The seams between those of its sides run out from the middle of those of its back.
    turns = [.24, .92, 1.52, 2.14, 2.92]
    inner = [(SEAMS[0], .19)]+[((SEAMS[k]+SEAMS[k+1])/2, .285 if 0 < k < 4 else .205) for k in range(5)]+[(SEAMS[5], .17)]
    corner = [(SEAMS[k], (.19, .185, .185, .185, .185, .17)[k]) for k in range(6)]
    for k in range(4):
        a0, a1 = turns[k], turns[k+1]
        start = corner[0] if k == 0 else inner[k+1]
        end = corner[5] if k == 3 else inner[k+2]
        middle = ([inner[1], corner[1]] if k == 0 else [corner[k+1]] if k < 3 else [corner[4], inner[5]])
        rim = [(RING*cos(a0+(a1-a0)*i/4), RING*sin(a0+(a1-a0)*i/4)) for i in range(5)]
        line = [start, *rim, end, *reversed(middle)]
        out.append(("side", line))
        out.append(("side", [(p, -q) for p, q in reversed(line)]))
    for k in range(many):
        a, b = 2*pi*(k+.0)/many, 2*pi*(k+1)/many
        out.append(("edge", [(RING*cos(a), RING*sin(a)), (cos(a), sin(a)), (cos((a+b)/2), sin((a+b)/2)), (cos(b), sin(b)), (RING*cos(b), RING*sin(b)), (RING*cos((a+b)/2), RING*sin((a+b)/2))]))
    return out


def evenly(line, many):
    """As many places on a closed line; all its corners stay."""
    lines = list(zip(line, line[1:]+line[:1]))
    long = [hypot(b[0]-a[0], b[1]-a[1]) for a, b in lines]
    parts = [1]*len(lines)
    while sum(parts) < many:
        k = max(range(len(lines)), key=lambda i: long[i]/parts[i])
        parts[k] += 1
    return [(a[0]+(b[0]-a[0])*i/m, a[1]+(b[1]-a[1])*i/m) for (a, b), m in zip(lines, parts) for i in range(m)]


HORN = dict(seam=(.20, .185, .17), low=(.355, .325, .28), high=(.52, .475, .385), old=(.62, .575, .47), under=(.30, .275, .24))


def shell(p, to, form, horn=HORN, many=10, steps=((1, 0, 0), (.90, .020, .75), (.66, .024, .2), (.40, .040, .95)), edges=22):
    """`steps`: how far each ring of a plate is from its middle, how high it lies, and how pale it is: they grow by such rings."""
    rng = Random(8)
    for kind, line in plates(edges):
        if kind == "edge":
            c = [sum(v)/6 for v in zip(*line)]
            shade = rng.uniform(-.12, .12)
            places, tints = [], []
            for f, off, pale in ((1, 0, 0), (.80, .022, .55+shade)):
                for q in (line if f == 1 else line[:2]+line[3:5]):
                    at = [c[i]+(q[i]-c[i])*f for i in (0, 1)]
                    places.append(form.at(*at, off))
                    tints.append(mixed(mixed(horn["seam"], horn["low"], min(1, pale*2)), horn["high"], pale-.3))
            faces = [(0, 1, 7, 6), (1, 2, 7), (2, 8, 7), (2, 3, 8), (3, 4, 9, 8), (4, 5, 9), (5, 6, 9), (5, 0, 6), (6, 7, 8, 9)]
            p.add(places, faces, tints, to)
            continue
        round_ = evenly(line, many)
        n = len(round_)
        cx, cz = (sum(v)/n for v in zip(*round_))
        # The oldest part of a plate is nearer to the top.
        cx, cz = cx*.96, cz*(.90 if kind == "side" else 1)
        shade = rng.uniform(-.10, .10)
        places, tints = [], []
        for f, off, pale in steps:
            for i, (x, z) in enumerate(round_):
                places.append(form.at(cx+(x-cx)*f, cz+(z-cz)*f, off))
                rough = .10*((i*7+len(places)) % 3-1)
                tints.append(horn["seam"] if pale == 0 else mixed(horn["low"], horn["old"], pale+shade+rough))
        places.append(form.at(cx, cz, steps[-1][1]+.004))
        tints.append(horn["old"])
        faces = [(k*n+i, k*n+(i+1) % n, (k+1)*n+(i+1) % n, (k+1)*n+i) for k in range(len(steps)-1) for i in range(n)]
        last = (len(steps)-1)*n
        faces += [(last+i, last+(i+1) % n, len(places)-1) for i in range(n)]
        p.add(places, faces, tints, to)
    # Its edge has a thickness, and goes in under it; below is its belly plate.
    n = 16 if edges > 18 else 12
    outer = [form.at(cos(2*pi*i/n), sin(2*pi*i/n)) for i in range(n)]
    loops = [outer, [Vector((q.x*.98, q.y*.98, q.z-.045)) for q in outer], [Vector((q.x*.74, q.y*.74, q.z+.06)) for q in outer]]
    places = [q for loop in loops for q in loop]
    tints = [c for c in (horn["seam"], horn["low"], lit(horn["under"], .6)) for _ in range(n)]
    faces = [(k*n+(i+1) % n, k*n+i, (k+1)*n+i, (k+1)*n+(i+1) % n) for k in range(2) for i in range(n)]
    p.add(places, faces, tints, to)
    if edges <= 18:
        p.add(*ball(1, (0, 0, .06), (.86, .60, .20), 8, 2), HIDE["skin"], to)
        return
    p.add(*ball(1, (0, 0, .06), (.86, .60, .20), 12, 4), HIDE["skin"], to)
    m = 12
    plate = [(.80*cos(2*pi*i/m), .50*sin(2*pi*i/m)*(1-.25*abs(cos(2*pi*i/m))**3), z) for z, in ((-.005,), (-.075,)) for i in range(m)]
    plate = [(x*(1 if k < m else .93), y*(1 if k < m else .90), z) for k, (x, y, z) in enumerate(plate)]
    p.add(plate, [(i, m+i, m+(i+1) % m, (i+1) % m) for i in range(m)]+[tuple(reversed(range(m, 2*m)))], [horn["under"]]*m+[lit(horn["low"], .95)]*m, to)


HIDE = dict(skin=(.40, .37, .325), pale=(.545, .505, .43), deep=(.27, .25, .225), claw=(.60, .54, .43), mouth=(.17, .15, .14))


def limb(p, to, line, radii, hide=HIDE, claws=5, n=9, ahead=1.0, wide=1.0, steps=2):
    """A leg like a pillar, with scales on it: from its foot up. `ahead`: to where its claws look."""
    rng = Random(len(radii)*7+claws)
    fine = kit.curve([Vector(q) for q in line], steps)
    round_ = kit.curve([float(r) for r in radii], steps)
    loops, _ = kit.swept(fine, round_, (1, 0, 0), n)
    places, tints = [], []
    for i, loop in enumerate(loops):
        middle = fine[i]
        for k, q in enumerate(loop):
            bump = 1+.03*((i+k) % 2)+rng.uniform(-.012, .012)
            at = middle+(q-middle)*bump
            at.y = middle.y+(at.y-middle.y)*wide
            if i == 0:
                at.z = 0
            places.append(at)
            # (Pale scales before, one row of them between those of the next; darker behind.)
            before = max(0, cos(2*pi*k/n))
            tints.append(mixed(mixed(hide["deep"], hide["skin"], .85 if (i+k) % 2 else .45), hide["pale"], before if (i+k) % 2 else .15*before))
    faces = [(i*n+k, i*n+(k+1) % n, (i+1)*n+(k+1) % n, (i+1)*n+k) for i in range(len(loops)-1) for k in range(n)]
    p.add(places, faces, tints, to)
    foot, r = Vector(line[0]), radii[0]
    for k in range(claws):
        a = radians(-62+124*k/(claws-1))*ahead
        out = Vector((cos(a), sin(a)*wide, 0))
        at = foot+out*r*.92
        p.add(*tube([(at.x, at.y, .038), (at.x+out.x*.062, at.y+out.y*.062, .006)], [.026, .007], 4), hide["claw"], to)


# Its head, from where the neck comes in to its mouth; the neck ends at x = 0, z = 0.
HEAD = [(-.13, .035, -.12, -.050, .045), (-.05, .092, -.04, -.088, .094), (.05, .118, .06, -.096, .116), (.13, .112, .14, -.090, .108), (.205, .080, .205, -.082, .086), (.255, .030, .250, -.072, .058), (.268, -.010, .262, -.055, .034)]


def head(p, to, hide=HIDE, plain=False):
    skin = Skin(HEAD, 7 if plain else 9, 8 if plain else 11, .92)

    def colour(t, a, at, k):
        up = sin(a)
        c = mixed(hide["skin"], hide["pale"], .55*(k % 2)*(t < .8)+.25*(up > .5))
        if t > .82:
            c = mixed(hide["deep"], hide["skin"], .35)
        return c if up > -.4 else mixed(c, hide["pale"], .6)

    skin.put(p, colour, to, False)
    mouth = [(.272, -.030), (.235, -.044), (.17, -.038), (.10, -.046), (.055, -.030)][::2 if plain else 1]
    # (A plain one is seen from the near side alone.)
    for side in (1,) if plain else (1, -1):
        line = []
        for x, z in mouth:
            q = skin.side(min(x, .262), z, -.002)
            line.append((x if x > .262 else q.x, q.y*side if x < .27 else 0, z))
        p.add(*tube(line, [.007, .008, .003] if plain else [.007, .008, .008, .007, .003], 3 if plain else 4), hide["mouth"], to)
        at = skin.side(.150, .038, -.006)
        p.add(*ball(.036, (at.x-.004, (at.y+.012)*side, at.z+.004), (1.15, .6, 1), 7 if plain else 8, 2 if plain else 3), mixed(hide["deep"], hide["skin"], .5), to)
        eye(p, at, .0235, to, None, side, plain)
        if not plain:
            p.add(*ball(.008, (.262, -.016*side, .012), (1, 1, 1), 4, 2), hide["mouth"], to)


def neck(p, to, line, radii, hide=HIDE, steps=3, n=10, tilt=0.0, size=1.0, plain=False):
    """A wrinkled neck along a line and the head at its end, which looks up by `tilt` degrees."""
    fine = kit.curve([Vector(q) for q in line], steps)
    round_ = kit.curve([float(r) for r in radii], steps)
    loops, _ = kit.swept(fine, round_, (0, -1, 0), n, lambda i, a: 1+(.035 if i % 2 else -.03)+.03*cos(3*a))
    places = [q for loop in loops for q in loop]
    tints = [mixed(hide["pale"] if i % 2 else hide["deep"], hide["skin"], .45) for i in range(len(loops)) for _ in range(n)]
    faces = [(i*n+k, i*n+(k+1) % n, (i+1)*n+(k+1) % n, (i+1)*n+k) for i in range(len(loops)-1) for k in range(n)]
    p.add(places, faces, tints, to)
    end = fine[-1]
    head(p, to @ Matrix.Translation(end) @ Matrix.Rotation(-radians(tilt), 4, "Y") @ Matrix.Scale(size, 4), hide, plain)


# --- more birds ---
def bust(p, to, coat=BROWN, seen=(1, -1), many=9, n=12, plain=False, paper=None):
    """The head of a finch down to its breast, as in a round window: its beak begins at `ROOT[False]`. On `paper` of that
    colour it is drawn so that its breast runs out into that."""
    # (Cut off level at its shoulders: its rings turn about its throat.)
    # (On paper it is drawn out to nothing: the lowest ring is as thin as that.)
    skin = Skin([(-.085, .415, .300, .325, .004), (-.03, .490, .312, .372, .066), (.045, .580, .325, .425, .130), (.112, .682, .333, .450, .147), *PERCHED[6:]] if paper else
                [(-.040, .470, .312, .400, .160), (.045, .575, .322, .425, .158), (.112, .680, .333, .448, .147), *PERCHED[6:]], many, n)

    def colour(t, a, at, k):
        up = sin(a)
        if t < .38:
            c = mixed(coat["belly"], coat["back"], smooth(-.15, .35, up))
            c = mixed(c, coat["streak"], .55*(k % 2)*(up > -.9))
            return mixed(paper, c, smooth(.06, .34, t)) if paper else c
        return coat["streak"] if up > .80 else coat["brow"] if up > .52 else coat["cheek"] if up > -.45 else mixed(coat["belly"], coat["breast"], .4)

    skin.put(p, colour, to)
    for side in seen:
        eye(p, skin.side(.300, .690, .001), .0215, to, coat["brow"], side, plain)


MOCK = dict(back=(.47, .44, .40), streak=(.33, .305, .28), belly=(.88, .85, .78), breast=(.76, .72, .64), brow=(.84, .80, .71), cheek=(.36, .33, .30), wing=(.31, .285, .265), edge=(.72, .68, .60))


def mocker(p, to, coat=MOCK, many=15, n=12):
    """A slim bird on long legs, with a long tail and a pale brow. Gives its skin, for the marks on its breast."""
    skin = Skin(MOCKING, many, n)

    def colour(t, a, at, k):
        up = sin(a)
        if t > .74:
            return coat["streak"] if up > .80 else coat["brow"] if up > .50 else coat["cheek"] if up > -.25 else coat["belly"]
        c = mixed(coat["belly"], coat["back"], smooth(-.05, .30, up))
        return mixed(c, coat["streak"], .55*(k % 2)) if up > .3 else c

    skin.put(p, colour, to)
    spots = [(fan((.02, .415), (-.26, .335), (.00, .465), (-.27, .365), 3), .022, 0), (fan((.085, .385), (-.10, .325), (.03, .505), (-.13, .425), 4), .028, .25),
             (fan((.150, .440), (.055, .350), (.090, .570), (-.020, .465), 4), .032, .6)]
    tail(p, to, (-.13, .385), (-.60, .300), .058, coat["wing"], coat["edge"])
    for side in (1, -1):
        wing(p, skin, to, coat["wing"], coat["edge"], spots, side, False, coat["back"])
        eye(p, skin.side(.272, .690, .001), .0165, to, coat["cheek"], side)
    shanks(p, to, (.17, .16, .16), (.02, .345), (.045, .195), .015, .0095, .075, y=.045, thigh=(.036, coat["breast"]))
    return skin


# (Where its beak begins.)
MOCK_ROOT = (.352, 0, .702)
SNIPES = dict(back=(.47, .34, .23), dark=(.24, .185, .15), rufous=(.63, .42, .26), buff=(.80, .67, .48), belly=(.74, .62, .46), bar=(.50, .39, .28), shank=(.60, .50, .42), beak=(.62, .48, .40), tip=(.30, .25, .23))
SNIPE_ROOT = (.432, 0, .620)


def snipe(p, to, many=27, n=14):
    """A plump bird of the wood floor, whose feathers look like dead leaves, with a long straight beak and its eyes far back."""
    c = SNIPES
    skin = Skin(SNIPE, many, n)

    def colour(t, a, at, k):
        up, i = sin(a), round(t*(many-1))
        if t > .70:
            # Dark bars across its crown, a dark line from its beak to its eye, a pale throat.
            if up > .72:
                return c["dark"] if i % 3 != 0 else c["buff"]
            if up > .25:
                return mixed(c["buff"], c["rufous"], .35)
            if up > .0 and t > .84:
                return c["dark"]
            return mixed(c["buff"], (.88, .80, .64), .5)
        if up > .30:
            leaf = c["dark"] if (i+2*(k % 2)) % 4 == 0 else c["rufous"] if (i+k) % 3 else c["back"]
            # Two pale lines along either side of its back.
            return c["buff"] if k in (2, 5) and i % 4 else leaf
        # Fine bars across its breast and its belly.
        return c["bar"] if i % 2 else c["belly"]

    skin.put(p, colour, to)
    spots = [(fan((-.10, .325), (-.40, .330), (-.12, .390), (-.42, .370), 3), .034, 0), (fan((.05, .270), (-.24, .285), (-.02, .430), (-.30, .420), 5), .042, .35), (fan((.15, .330), (-.02, .265), (.09, .500), (-.12, .440), 5), .046, .75)]
    tail(p, to, (-.33, .375), (-.50, .335), .085, c["dark"], c["buff"])
    for side in (1, -1):
        wing(p, skin, to, c["dark"], c["buff"], spots, side, True, c["rufous"])
        # Its large eye stands far back and high.
        eye(p, skin.side(.300, .640, .001), .0255, to, c["buff"], side)
    x, _, z = SNIPE_ROOT
    for f, half, high, low in ((0, .030, .024, -.030),):
        line = [Vector((x-.03+.46*t, 0, z-.125*t)) for t in (0, .12, .35, .7, .93, 1)]
        wide = [1, .82, .52, .40, .44, .12]
        for up in (1, -1):
            places, tints = [], []
            for q, w, t in zip(line, wide, (0, .12, .35, .7, .93, 1)):
                for a in range(5):
                    b = pi*a/4
                    places.append((q.x, -half*w*cos(b)*(1 if up > 0 else .86), q.z+(high if up > 0 else low)*w*sin(b)))
                    tints.append(lit(c["tip"], .8) if a in (0, 4) and up < 0 else mixed(c["beak"], c["tip"], smooth(.35, .95, t)+(.25 if up > 0 else 0)))
            faces = [(5*i+a, 5*i+5+a, 5*i+6+a, 5*i+1+a) for i in range(5) for a in range(4)]
            p.add(places, faces if up > 0 else [f_[::-1] for f_ in faces], tints, to)
    return skin


def flier(p, to, coat=BROWN, beaked=(.15, .13), plain=False, many=9):
    """A finch on the wing, its wings half up."""
    skin = Skin(SKIN, 6 if plain else many, 6 if plain else 8)
    skin.put(p, lambda t, a, at, k: coat["streak"] if t > .72 and sin(a) > .5 else mixed(coat["belly"], coat["back"], smooth(-.3, .3, sin(a))), to)
    for side in (1, -1):
        if plain:
            p.add(*ball(.020, [v*w for v, w in zip(skin.side(.318, .030, .001), (1, side, 1))], (1, .6, 1), 5, 2), DARK, to)
        else:
            eye(p, skin.side(.318, .030, .001), .021, to, None, side, True)
        # One skin from its shoulder to its tip: before the bone and its short covering feathers, behind them the long ones,
        # whose round ends lie side by side; only the last few of them stand a little apart.
        root = kit.curve([Vector(q) for q in [(.13, .08, .05), (.175, .24, .13), (.150, .40, .19), (.060, .54, .24)]], 6)
        many = 6 if plain else many
        rows = [[], [], [], []]
        for k in range(many+1):
            t = k/many
            at = root[round(t*(len(root)-1))]
            w = radians(186-112*smooth(.30, 1.0, t))
            long = .30+.05*sin(pi*t)+.10*smooth(.45, .85, t)
            way = Vector((cos(w), sin(w), .32*sin(w)-.10*t))
            for row, far in zip(rows, (0, .34, .62, .94-.16*smooth(.62, 1, t))):
                row.append(at+way*long*far+Vector((0, 0, .022*sin(pi*far))))
        n = many+1
        line = [q for row in rows for q in row]
        tints = [mixed(coat["back"], coat["wing"], .2)]*n+[mixed(coat["edge"], coat["wing"], .35)]*n+[coat["wing"]]*n+[mixed(coat["wing"], coat["edge"], .25)]*n
        faces = [(r*n+k, r*n+k+1, (r+1)*n+k+1, (r+1)*n+k) for r in range(3) for k in range(many)]
        for k in range(many):
            # The end of one feather.
            a, b = rows[3][k], rows[3][k+1]
            out = ((a-rows[2][k])+(b-rows[2][k+1]))*.5
            i = len(line)
            line += [a.lerp(b, .22)+out*.22, a.lerp(b, .68)+out*.30]
            tints += [coat["edge"], mixed(coat["wing"], coat["edge"], .5)]
            faces += [(3*n+k, 3*n+k+1, i+1, i)]
        for under in (0, 1):
            places = [(q.x, -q.y*side, q.z-.005*under) for q in line]
            turned = (side > 0) != bool(under)
            p.add(places, faces if turned else [f[::-1] for f in faces], [mixed(q, coat["belly"], .45*under) for q in tints], to)
    tail(p, to, (-.20, .0), (-.52, .0), .10, coat["wing"], coat["edge"], plain=True)
    beak(p, to @ Matrix.Translation(ROOT[True]) @ billed(*beaked), many=3 if plain else 4, n=4, nose=False)


# --- beetles ---
# Its wing cases: in the grooves, on the ribs and where it shines.
BEETLES = [((.36, .13, .10), (.62, .27, .20), (.84, .56, .45)), ((.42, .29, .12), (.70, .52, .26), (.88, .76, .52)), ((.08, .23, .24), (.20, .42, .42), (.52, .70, .66))]


def beetle(p, to, coat, chest=(.15, .14, .16)):
    """A ground beetle, one long from its jaws to its tail, seen from above: it looks to +x and stands at z = 0."""
    groove, rib, shine = coat
    # Its two wing cases, with ribs along them and the line where they meet.
    rows = [(-.50, .02, .02), (-.44, .115, .09), (-.27, .212, .165), (-.04, .224, .175), (.105, .13, .11)]
    n = 12
    places, tints = [], []
    for i, (x, w, h) in enumerate(rows):
        for k in range(n+1):
            a = pi*k/n
            seam = k == n//2
            r = 1.0 if k % 2 else .965
            places.append((x, -w*r*cos(a), .055+h*(r if not seam else .93)*sin(a)**.8))
            c = groove if k % 2 == 0 or k in (0, n) else rib
            c = mixed(c, shine, .75*(k in (7, 8, 9))*smooth(.02, .10, h)*(1-smooth(.0, .10, x))*(1 if k % 2 else .35))
            tints.append(lit(groove, .55) if seam else c)
    p.add(places, [(i*(n+1)+k, (i+1)*(n+1)+k, (i+1)*(n+1)+k+1, i*(n+1)+k+1) for i in range(len(rows)-1) for k in range(n)], tints, to)
    # Its chest is a shield, broadest before its middle, with a pale rim.
    dome = [(.095, .115, .09), (.20, .168, .135), (.29, .135, .115), (.32, .09, .085)]
    places, tints = [], []
    for x, w, h in dome:
        for k in range(9):
            a = pi*k/8
            places.append((x, -w*cos(a), .06+h*sin(a)**.8))
            tints.append(mixed(rib, chest, .35) if k in (0, 8) else mixed(chest, (.55, .55, .58), .55*(k in (5, 6))*(.12 < x < .3)))
    p.add(places, [(i*9+k, (i+1)*9+k, (i+1)*9+k+1, i*9+k+1) for i in range(3) for k in range(8)], tints, to)
    # Its head, with eyes that stand out, its jaws and its feelers.
    p.add(*ball(1, (.375, 0, .115), (.080, .082, .062), 7, 3), chest, to)
    for side in (1, -1):
        p.add(*ball(.026, (.385, side*.074, .130), (1.1, .8, 1), 5, 2), (.42, .34, .24), to)
        p.add(*tube([(.43, side*.045, .10), (.485, side*.050, .095), (.515, side*.012, .09)], [.020, .014, .003], 3), (.30, .20, .16), to)
        p.add(*tube([(.425, side*.055, .14), (.51, side*.15, .20), (.63, side*.33, .15)], [.012, .011, .006], 3), (.33, .23, .18), to)
        # Six legs: a thick thigh, a thin shin and a foot that lies on the ground.
        for x, out, ahead, long in [(.25, .13, .15, .90), (.06, .15, -.04, .95), (-.06, .15, -.20, 1.15)]:
            hip = (x, side*out*.6, .06)
            knee = (x+ahead*.55, side*(out+.13*long), .19)
            ankle = (x+ahead*1.15, side*(out+.25*long), .025)
            toe = (x+ahead*1.15+(.07 if ahead > 0 else -.08), side*(out+.31*long), .008)
            p.add(*tube([hip, ((hip[0]+knee[0])/2, (hip[1]+knee[1])/2, .15), knee], [.022, .034, .018], 4), chest, to)
            p.add(*tube([knee, ankle, toe], [.016, .012, .005], 3), mixed(chest, (.46, .30, .20), .45), to)
