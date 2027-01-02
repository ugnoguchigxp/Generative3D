"""One Drop. Enlarged objects for the table and three views through glass.
The motions and alternative views live in src/props/modelled/one-drop.ts."""
from math import cos, pi, sin
from random import Random

import kit
import measuring
from kit import Part, ball, block, boxy, lathe, rings, tube
from measuring import move, turned


def start():
    measuring.fresh()
    kit.STUFFS.update({key: (rgb, 0.0) for key, rgb in {
        "denim": (0.22, 0.36, 0.48), "warp": (0.36, 0.54, 0.64),
        "tidal": (0.12, 0.25, 0.30), "lagoon": (0.17, 0.36, 0.41),
        "reed": (0.48, 0.75, 0.69), "mist": (0.74, 0.89, 0.83),
        "milk": (0.95, 0.94, 0.85), "ginger": (0.84, 0.56, 0.28),
        "ocher": (0.93, 0.72, 0.35), "mulberry": (0.48, 0.22, 0.20),
        "rosewood": (0.32, 0.20, 0.17), "gum": (0.76, 0.45, 0.43),
        "husk": (0.40, 0.29, 0.21), "kernel": (0.66, 0.55, 0.41),
    }.items()})


def box(p, at, size, color, bevel=0):
    p.add(*block(size, at, bevel), color)


def spindle(p, at, profile, color, n=16, angle=0):
    # A closed radial profile is a ring. Capping its ends would fill the aperture.
    cap = profile[0] != profile[-1]
    p.add(*lathe(profile, n, cap, cap), color, move(*at) @ turned(angle, "X"))


def linenpool():
    """The drop sits on a glass slip in front of a shallow Delft bowl."""
    start()
    p = Part("linen")
    for i, color in enumerate(("denim", "warp", "denim")):
        box(p, (0, 0, 0.011 + 0.021*i), (0.64, 0.48, 0.022), color, 0.008)
    for x in (-0.29, -0.27, 0.27, 0.29):
        box(p, (x, 0, 0.064), (0.008, 0.46, 0.002), "paper")
    for i in range(17):
        box(p, (0, -0.216 + i*0.027, 0.064), (0.51, 0.004, 0.002), "warp")
    box(p, (0, -0.145, 0.066), (0.51, 0.012, 0.003), "ocher")
    # Preserve the over/under pattern for the matching close-up in threadfinder.
    for x in (-0.204, -0.068, 0.068, 0.204):
        box(p, (x, -0.145, 0.068), (0.018, 0.022, 0.002), "warp")
    spindle(p, (0, 0.084, 0.064), [(0.084, 0), (0.094, 0.012), (0.14, 0.052),
        (0.148, 0.079), (0.144, 0.084), (0.136, 0.084), (0.123, 0.049), (0.072, 0.015)], "milk", 24)
    p.add(*lathe([(0.146, 0.067), (0.148, 0.073)], 24, False, False), "denim", move(0, 0.084, 0.064))
    spindle(p, (0, 0.084, 0.064), [(0.129, 0.06), (0.13, 0.066)], "reed", 24)
    rng = Random(24)
    for x, y in [(-0.057, 0.073), (0.004, 0.129), (0.066, 0.068)]:
        points, faces = ball(0.032, n=10, m=6)
        points = [tuple(c * rng.uniform(0.86, 1.09) for c in row) for row in points]
        p.add(points, faces, "mark", move(x, y, 0.135))
        p.add(*ball(0.006, (x, y, 0.163)), "stone")
    for x in (-0.19, 0.19):
        box(p, (x, -0.145, 0.075), (0.011, 0.15, 0.012), "mist")
    for y in (-0.22, -0.07):
        box(p, (0, y, 0.075), (0.39, 0.008, 0.012), "mist")
    spindle(p, (0, -0.145, 0.081), [(0.068, 0), (0.058, 0.021), (0.039, 0.036), (0.02, 0.043)], "reed", 24)
    # The yellow thread widens as it crosses the convex surface of the drop.
    arc = [(-0.067,0.084),(-0.056,0.104),(-0.036,0.12),(-0.018,0.126),
           (0.018,0.126),(0.036,0.12),(0.056,0.104),(0.067,0.084)]
    p.add([(x,-0.145+s*(0.015-abs(x)*0.13),z) for x,z in arc for s in (-1,1)],
          [(i,i+2,i+3,i+1) for i in range(0,14,2)],"ocher")
    p.add(*ball(0.011, (-0.022, -0.166, 0.118), (1.4, 0.7, 0.46)), "milk")
    p.add(*ball(0.005, (0.002, -0.18, 0.119)), "milk")
    measuring.done("linenpool", [p])


def pinlens():
    """The two plates have an actual aperture. Adjustable pin, threaded post and focus screw."""
    start()
    p = Part("microscope")
    kit.STUFFS["patina"] = ((0.62, 0.48, 0.27), 0.0)
    spindle(p, (0, 0, 0), [(0.145, 0), (0.145, 0.022), (0.12, 0.032), (0.095, 0.04)], "rosewood", 16)
    spindle(p, (0, 0, 0), [(0.142, 0.021), (0.142, 0.025)], "ocher", 16)
    box(p, (0, 0.044, 0.114), (0.075, 0.05, 0.156), "walnut", 0.008)
    box(p, (0, 0, 0.18), (0.17, 0.052, 0.03), "brass", 0.004)
    for y in (0, 0.014):
        # Match a round opening to the bevelled corners of the long plate.
        outline = [(0.11,0.478),(0.11,0.533),(0.099,0.544),(0.05,0.544),(0,0.544),
                   (-0.05,0.544),(-0.099,0.544),(-0.11,0.533),(-0.11,0.478),
                   (-0.11,0.2),(-0.098,0.188),(-0.04,0.188),(0,0.188),
                   (0.04,0.188),(0.098,0.188),(0.11,0.2)]
        circle = [(0.026*cos(i*pi/8), 0.478 + 0.026*sin(i*pi/8)) for i in range(16)]
        loops = [[(x, depth, z) for x, z in shape] for shape, depth in
                 ((circle,y+0.013),(outline,y+0.013),(outline,y),(circle,y),(circle,y+0.013))]
        p.add(*rings(loops, False, False), "brass")
    for x in (-0.084, 0.084):
        for z in (0.223, 0.516):
            spindle(p, (x, 0.03, z), [(0.011,0),(0.011,0.034),(0.008,0.039)], "patina", 6, 90)
    p.add(*ball(0.025, (0, 0.01, 0.478), (1,0.85,1), 8, 5), "lagoon")
    p.add(*ball(0.006, (-0.008,-0.01,0.488),n=6,m=3), "mist")
    spindle(p, (0, 0.002, 0.478), [(0.034,0),(0.034,0.008),(0.026,0.008),(0.026,0),(0.034,0)], "patina", 16, 90)
    box(p, (0,-0.055,0.235), (0.129,0.115,0.045), "patina", 0.006)
    box(p, (0,-0.075,0.349), (0.086,0.075,0.066), "brass", 0.006)
    spindle(p, (0,-0.075,0), [(0.026,0.07),(0.026,0.131),(0.017,0.15),(0.017,0.323),
        (0.012,0.37),(0.012,0.421),(0.002,0.478)], "brass", 8)
    for sign in (-1,1):
        p.add(*ball(0.032,(sign*0.033,-0.075,0.092),(1.1,0.32,0.82),7,4), "brass")
    p.add(*tube([(0.017*cos(i*pi/3),-0.075+0.017*sin(i*pi/3),0.147+0.0031*i)
                 for i in range(55)],0.003,3), "patina")
    spindle(p,(0,-0.073,0.348),[(0.012,0),(0.012,0.056),(0.023,0.061),(0.023,0.068)],"patina",8,90)
    measuring.done("pinlens", [p])


def mouldbook():
    """Ink on the left, the little red leather book on the right, each a separate object."""
    start()
    p, ink = Part("books"), Part("plate")
    box(p, (-0.145,0,0.008),(0.32,0.414,0.016),"rosewood",0.004)
    box(p, (-0.145,0,0.043),(0.307,0.401,0.059),"paper",0.005)
    box(p, (-0.145,0,0.077),(0.32,0.414,0.012),"rosewood",0.004)
    box(p, (-0.145,0,0.085),(0.3,0.39,0.004),"milk")
    for z, r in ((0.089,0.125),(0.09,0.119)):
        ink.add(*tube([(-0.145+r*cos(i*pi/20),0.006+r*sin(i*pi/20),z) for i in range(40)],0.0014,4,True),"mark")
    for i in range(9):
        x=-0.145+(i-4)*0.02
        h=0.06+0.031*sin(i*3.8)
        a=x+0.008*cos(i)
        b=-0.082+0.007*abs(i-4)
        ink.add(*tube([(x,b,0.09),(x-0.008*sin(i),0,0.09),(a,h,0.09)],0.002,4),"mark")
        ink.add(*ball(0.011,(a,h,0.091),(1,1,0.16),8,4),"mark")
        ink.add(*ball(0.005,(a-0.003,h+0.002,0.093),(1,1,0.17),6,3),"sheet-deep")
    for i in range(4):
        box(ink,(-0.145,-0.14-i*0.009,0.09),(0.19-0.01*(i%3),0.003,0.001),"mark")
    for s in (-1,1):
        box(ink,(-0.145,0.15+0.009*s,0.09),(0.13 if s==1 else 0.21,0.004,0.001),"mark")
    box(p, (0.167,0,0.034),(0.23,0.29,0.054),"paper",0.004)
    for z in (0.006,0.066):
        box(p, (0.167,0,z),(0.244,0.307,0.012),"mulberry",0.004)
    box(p, (0.05,0,0.036),(0.028,0.307,0.072),"mulberry",0.011)
    for y in (-0.119,-0.086,0.086,0.119):
        box(p,(0.051,y,0.036),(0.031,0.01,0.074),"rosewood",0.003)
    for s in (-1,1):
        box(ink,(0.174+s*0.094,0,0.073),(0.003,0.265,0.001),"ocher")
        box(ink,(0.174,s*0.132,0.073),(0.19,0.003,0.001),"ocher")
    for i in range(15):
        ink.add(*ball(0.009,(0.163+0.019*cos(2.2*i),0.01+0.016*sin(3.8*i),0.073),(1,1,0.44),6,3),"milk")
    measuring.done("mouldbook", [p], [ink])


def ivorygap():
    """Within a mouth: back teeth in their gum, the dark behind them, and in the gap between two of them something white."""
    start()
    kit.STUFFS.update({"tooth": ((0.89, 0.80, 0.60), 0.0), "plaque": ((0.97, 0.96, 0.91), 0.0), "gum": ((0.80, 0.45, 0.43), 0.0),
        "throat-1": ((0.50, 0.21, 0.21), 0.0), "throat-2": ((0.37, 0.13, 0.14), 0.0), "throat-3": ((0.25, 0.08, 0.09), 0.0)})
    p = Part("mouth")
    # (Beyond the picture on all sides.)
    for of, low, high in (("throat-1", 0, 0.2), ("throat-2", 0.2, 0.36), ("throat-3", 0.36, 1.1)):
        box(p, (0, 0.44, (low+high)/2), (2.4, 0.02, high-low), of)
    p.add(*boxy([(0, 2.4, 0.44), (0.066, 2.4, 0.44), (0.112, 2.36, 0.37)], 0.075, 4), "gum")
    own = [-0.447, -0.149, 0.149, 0.447]
    for x in own:
        p.add(*tube([(x+0.12*cos(a), 0.136*sin(a), 0.112) for a in (2*pi*i/16 for i in range(16))], 0.024, 5, True), "gum")
    # Crown narrows near the gum and ends in four rounded cusps around a shallow fissure.
    tooth, loops = Part("tooth-0"), []
    for z, r, peak in [(0.077, 0.105, 0), (0.134, 0.112, 0), (0.229, 0.131, 0),
                       (0.283, 0.132, 0.006), (0.31, 0.128, 0.008), (0.336, 0.116, 0.012), (0.352, 0.094, 0.019), (0.352, 0.081, 0.019),
                       (0.337, 0.042, 0.015), (0.322, 0.014, 0)]:
        ring = []
        for i in range(32):
            a = i*pi/16
            t = r*(1-0.053*cos(4*a))
            ring.append((t*cos(a), 1.16*t*sin(a), z-peak*cos(4*a)))
        loops.append(ring)
    tooth.add(*rings(loops), "tooth")
    # Soft as batter, it fills the gap from the gum up and swells a little out of it.
    line = [(0.006*sin(i*1.7), -0.108+0.011*i, 0.118+0.0215*i) for i in range(9)]
    p.add(*tube(line, [0.016, 0.034, 0.041, 0.036, 0.043, 0.037, 0.041, 0.031, 0.012], 10), "plaque")
    measuring.done("ivorygap", [p, tooth], more=[("tooth", [move(x, 0, 0) for x in own])])


def threadfinder():
    """A plain weave. The magnifier frames the same gold weft at three successive crossings."""
    start()
    cloth, glass = Part("weave"), Part("finder")
    box(cloth,(0,0,0.022),(0.84,0.45,0.044),"rosewood",0.012)
    box(cloth,(0,0,0.046),(0.819,0.43,0.01),"tidal")
    # Broad, flat threads with a raised centre. Each warp and weft bends at every crossing.
    def yarn(across, index, span, color):
        verts, faces = [], []
        for k in range(-span, span+1):
            base = len(verts)
            z = 0.087 + (1 if across else -1)*0.017*(-1)**(index+k)
            for offset in (-0.023,0,0.023):
                x,y = (0.062*k,0.061*index+offset) if across else (0.062*index-offset,0.061*k)
                verts.append((x,y,z+(0.008 if not offset else 0)))
            if base:
                faces.extend([(base+d-3,base+d,base+d+1,base+d-2) for d in (0,1)])
        cloth.add(verts,faces,color)

    for i in range(-6,7):
        yarn(False, i, 3, "warp")
    for j in range(-3,4):
        yarn(True, j, 6, "ocher" if j==0 else "denim")
    spindle(glass,(0,0,0.156),[(0.052,0),(0.061,0),(0.061,0.026),(0.052,0.026),
                              (0.052,0)],"brass",20)
    spindle(glass,(0,-0.056,0.169),[(0.009,0),(0.012,0.028),(0.017,0.034),
            (0.017,0.117),(0.021,0.127),(0.012,0.139)],"walnut",8,90)
    for y in (-0.098,-0.171):
        spindle(glass,(0,y,0.169),[(0.018,0),(0.018,0.008)],"brass",8,90)
    glass.add(*tube([(0.046*cos(a*0.1),0.046*sin(a*0.1),0.176) for a in range(14,24)],0.002,4),"mist")
    measuring.done("threadfinder",[cloth,glass])


def inkpost():
    """One tabletop portfolio. Its other page is a diagram of the two towns, not a map to scale."""
    from onedrop_hands import begin as hands, writing
    hands()
    pad, letter, pen, coast, post = [Part(n) for n in ("pad", "letter", "quill", "coast", "post")]
    box(pad,(0,0,0.009),(0.61,0.38,0.018),"rosewood",0.006)
    # (The sheet ends before the inkpot, which stands on the wood.)
    box(pad,(-0.054,0,0.02),(0.482,0.36,0.004),"ocher")
    box(pad,(-0.054,0,0.024),(0.472,0.35,0.004),"sheet")

    def face(p, points, z, color):
        p.add([(x,y,z) for x,y in points],[tuple(range(len(points)))],color)

    def stroke(p, x, y, xx, yy, z, width, color):
        dx,dy=xx-x,yy-y
        s=width/2/(dx*dx+dy*dy)**0.5
        u,v=-dy*s,dx*s
        face(p,[(x-u,y-v),(xx-u,yy-v),(xx+u,yy+v),(x+u,y+v)],z,color)

    # Irregular blocks and rising strokes suggest a hand. Nobody's signature is imitated.
    rng=Random(43)
    for i in range(7):
        x=-0.23 if i else -0.21
        y=0.122-i*0.029
        end=0.09 if i else -0.05
        while x<end:
            w=rng.uniform(0.019,0.067)
            stroke(letter,x,y,x+w,y+0.003,0.027,0.005,"mark")
            stroke(letter,x+0.006,y-0.004,x+0.011,y+rng.uniform(0.007,0.014),0.0274,0.002,"mark")
            x+=w+0.01
    # Glass inkpot with a brass rim.
    spindle(letter,(0.247,0.105,0.017),[(0.039,0),(0.043,0.01),(0.038,0.046),
        (0.023,0.055),(0.023,0.067)],"tidal",10)
    spindle(letter,(0.247,0.105,0.082),[(0.027,0),(0.027,0.008)],"ocher",10)
    spindle(letter,(0.247,0.105,0.09),[(0.02,0),(0.02,0.001)],"mark",10)
    # Tip and last pen stroke share their starting point. The ink is revealed with the pen.
    x,y=-0.225,-0.088
    ink=Part("ink")
    stroke(ink,x,y,x+0.264,y+0.003,0.027,0.005,"mark")
    pen.add(*tube([(x,y,0.027),(x+0.038,y+0.037,0.044),(x+0.195,y+0.182,0.096)],
        [0.001,0.0045,0.002],6),"brass")
    for side in (-1,1):
        for i,width in enumerate([0.025,0.035,0.036,0.036,0.033,0.026,0.02,0.01]):
            t=0.041+i*0.016
            def edge(t,w):
                return (x+t-side*w*0.7,y+t*0.93+side*w*0.7,0.031+0.33*t+0.006*side*w)
            points=[edge(t,0),edge(t+0.016,0),edge(t+0.041,width*0.88),edge(t+0.018,width)]
            pen.add(points,[(0,1,2,3) if side==1 else (3,2,1,0)],"warp" if side==1 else "denim")

    writing(pen,(x,y,0.027),(0.157,0.145,0.11),(x+0.3,y-0.42,0.06))

    # The same cream paper with a painted band of water, a few roofs on each shore, and sealed post.
    face(coast,[(-0.15,-0.148),(0.097,-0.148),(0.162,0.148),(-0.095,0.148)],0.027,"lagoon")
    for row in range(8):
        x=-0.098+(row%3)*0.023+row*0.006
        y=-0.13+row*0.036
        for j in range(5):
            xx=x+0.024*j
            stroke(coast,xx,y+0.006*(j%2),xx+0.024,y+0.006*(1-j%2),0.028,0.003,"mist")
    for side in (-1,1):
        for j in range(3):
            x=side*(0.159+j*0.043)
            y=-0.087+0.012*j
            h=0.053+0.035*((j+side+1)%3)
            box(coast,(x,y+h/2,0.03),(0.037,h,0.004),"ginger" if side>0 else "warp")
            face(coast,[(x-0.023,y+h),(x+0.023,y+h),(x,y+h+0.038)],0.033,"mulberry")
            for a in (-1,1):
                box(coast,(x+0.008*a,y+h-0.016,0.033),(0.008,0.015,0.002),"milk")
    box(post,(0,0,0.041),(0.111,0.074,0.01),"milk",0.003)
    for s in (-1,1):
        stroke(post,0,-0.006,s*0.054,0.035,0.047,0.004,"ginger")
    spindle(post,(0,-0.004,0.047),[(0.014,0),(0.014,0.005),(0.011,0.008)],"red",12)
    measuring.done("inkpost",[pad,letter,pen,ink,coast,post])
