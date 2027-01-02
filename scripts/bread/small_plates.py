"""Prepared plates for the kitchen. The beans, rice and sashimi stay separate in the mesh."""
from math import atan2, copysign, cos, exp, hypot, pi, sin, sqrt, tau
from random import Random

from mathutils import Vector
from kit import Part, STUFFS, block, tube
from measuring import move, turned
from drinks import glaze
from kitchen import colored_rings, leaf, oval
from produce import patch
from shapes import noodle_strand, rice_grains
from vessels import PROFILES

COLORS = {
    "soup-stoneware": "6c827d", "soup-foot": "5d6560", "soup-glaze": "c5c1a7",
    "soup-depth": "8a5737", "soup-wall": "81958b", "paint-soup-rim": "d8ceaf",
    "paint-beans-broth": "a8774c", "paint-soup-oil": "c9a377",
    "bean-ivory": "dfc899", "bean-cream": "e5d1a7", "bean-shade": "c6aa7a",
    "bean-skin": "b6976e", "bean-hilum": "cfb486",
    "soup-carrot": "c98151", "soup-carrot-dark": "aa623c",
    "soup-celery": "a3a978", "soup-onion": "c2b790",
    "soup-parsley": "798d58", "soup-parsley-deep": "556c43",
    "sushi-board": "4f554b",
    "tuna-red": "a64f4f", "tuna-side": "894445", "tuna-sheen": "b96461",
    "salmon-red": "c97a61", "salmon-side": "b26b58", "salmon-fat": "e6b79a",
    "shrimp-cream": "e5c7a9", "shrimp-band": "ce8d74", "shrimp-rose": "bd735d",
    "tamago": "dfb660", "tamago-layer": "e8c376",
    "sushi-nori": "3f4b3d", "nori-light": "56604b",
    "pasta-plate": "e2dbcb", "pasta-foot": "b9baa9", "pasta-rim": "6d9994",
    "pasta-gold": "dfb675", "pasta-amber": "ca9c64", "pasta-coated": "c48250",
    "pasta-sauce": "a95840", "pasta-sauce-light": "b76447", "pasta-dice": "bc7053",
    "pasta-basil": "637c48", "pasta-vein": "90a065", "pasta-cheese": "e7d1a0",
}
STUFFS.update({name: (tuple(channel / 255 for channel in bytes.fromhex(color)), 0) for name, color in COLORS.items()})


def bean_soup():
    part = Part("bean-soup")
    glaze("paint-soup-rim", 1, 0.42)
    glaze("paint-beans-broth", 0.78, 0.24)
    glaze("paint-soup-oil", 0.53, 0.22)

    # A thrown bowl. The rounded rim and inner wall remain above the liquid.
    profile = PROFILES["soup"]["wall"]
    sides = 40
    bowl = [[(r*cos(a)*(1+0.009*sin(5*a)),r*sin(a)*(1+0.009*sin(5*a)),
              z + 0.0018*sin(4*a)*r/0.32) for a in (tau*k/sides for k in range(sides))]
            for r,z in profile]
    def ceramic(row, k):
        if row < 3:
            return "soup-foot"
        if 10 <= row <= 12:
            return "paint-soup-rim"
        if row >= 16:
            return "soup-depth"
        if row >= 13:
            return "soup-glaze"
        return "soup-wall" if row > 5 or (k+row*7)%19 < 3 else "soup-stoneware"
    colored_rings(part, bowl, ceramic)

    # The low waves end in a meniscus. A part of the vegetables is visible through this single surface.
    def level(r, a):
        curl = 0.0057 * exp(-((r-0.290)/0.009)**2)
        wave = 0.00135*cos(36*r - 1.1*sin(3*a)) + 0.0008*sin(73*r+4*a)
        return 0.210 + curl + wave * min(1,r/0.050)

    profile = (0.291, 0.287, 0.279, 0.259, 0.231, 0.190, 0.154, 0.106, 0.061, 0.019)
    liquid = [[(r*cos(a),r*sin(a),level(r,a)) for a in (tau*k/sides for k in range(sides))] for r in profile]
    colored_rings(part, liquid, lambda *_: "paint-beans-broth", low=False)

    rng = Random(121)
    perimeter = [(-1.00,-0.06),(-0.84,-0.49),(-0.44,-0.73),(0.01,-0.74),
                 (0.50,-0.66),(0.91,-0.43),(1.01,0.03),(0.81,0.49),
                 (0.46,0.69),(0.08,0.49),(-0.29,0.58),(-0.73,0.55),(-0.96,0.26)]
    groups = ((-0.165,-0.065,4),(-0.134,0.091,5),(0.013,-0.154,4),(0.151,-0.094,4),
              (0.123,0.101,4),(-0.020,0.028,5),(-0.036,0.184,3),(0.198,0.043,3),
              (-0.144,-0.148,3))
    for g,(cx,cy,count) in enumerate(groups):
        for i in range(count):
            a = 2.399963*i + 0.8*g + rng.uniform(-0.23,0.23)
            distance = 0.022 + 0.045*sqrt((i+0.1)/count)
            x,y = cx + distance*cos(a), cy+0.75*distance*sin(a)
            depth = rng.uniform(0.002, 0.013) if (i+g*2)%4 <= 1 else rng.uniform(0.018,0.036)
            at = move(x,y,0.207-depth) @ turned(rng.uniform(10,178)) @ turned(rng.uniform(-17,22),"Y")
            scale = rng.uniform(0.83,1.20)
            reaches_surface = depth < 0.016
            levels = [(0.58,-0.011),(1.0,-0.002),(0.90,0.008),(0.64,0.013),(0.06,0.014)]
            outline = perimeter
            if not reaches_surface:
                levels = [(0.62,-0.010),(1.0,-0.002),(0.85,0.009),(0.08,0.013)]
                outline = [point for k,point in enumerate(perimeter) if k not in (1,4,11)]
            bean = [[(scale*reach*u*0.030,scale*reach*v*0.024,
                      scale*(z-0.004*reach*exp(-((u-0.12)/0.36)**2)*max(0,v)))
                     for u,v in outline] for reach,z in levels]
            color = rng.choice(("bean-ivory","bean-cream","bean-ivory","bean-shade"))
            colored_rings(part,bean,lambda row,k: "bean-skin" if row==0 else
                          "bean-hilum" if k in (8,9) and row in (2,3) else color,transform=at)

    # The dice vary in shape and depth the way vegetables sit in a ladled serving.
    chunks = [(-0.179,0.025,0.199,1.2),(-0.055,-0.127,0.206,0.87),(-0.048,0.131,0.196,0.89),
              (0.072,0.140,0.206,1.12),(0.145,-0.072,0.197,1.04),(0.174,0.075,0.216,0.86),
              (0.008,0.083,0.214,0.94),(0.055,-0.131,0.205,0.88),(-0.058,-0.014,0.200,0.97),
              (0.19,-0.103,0.189,0.91),(0.09,0.054,0.200,1.1),(-0.223,-0.035,0.195,0.91)]
    edges = [(-0.66,-0.91),(0.69,-0.87),(0.94,-0.52),(0.78,0.72),
             (0.52,0.91),(-0.68,0.79),(-0.92,0.35),(-0.96,-0.53)]
    for i,(x,y,z,size) in enumerate(chunks):
        at = move(x,y,z) @ turned(rng.randrange(180)) @ turned(rng.uniform(-26,26),"X")
        scale = 0.023*size
        top = -0.003 if i%3==2 else 0.012
        rows = [[(reach*u*scale,reach*v*scale*(0.71+0.09*(i%3)),lev*size+0.0028*u)
                 for u,v in edges] for reach,lev in ((0.76,-0.012),(0.96,-0.007),(1,top),(0.78,top+0.004))]
        hue = "soup-celery" if i%3==2 else "soup-onion" if i%4==1 else "soup-carrot"
        colored_rings(part,rows,lambda row,_: "soup-carrot-dark" if row==0 and hue=="soup-carrot" else hue,
                      transform=at)

    # A few leaves and stems, resting where the ladle left them.
    for x,y,a in ((0.054,-0.022,-19),(0.002,0.02,53),(-0.032,0.008,112),(0.027,0.028,-45)):
        at = move(x,y,0.212) @ turned(a)
        part.add(*tube([(0,-0.020,0),(0,-0.004,0.005),(0,0.024,0.002)],0.0017,5),
                 "soup-parsley-deep",at)
        for side,t in ((-1,0.0),(1,0.005),(-1,0.014),(1,0.018)):
            leaf=[(0,t,0.004),(side*0.010,t+0.001,0.002),(side*0.019,t+0.004,0.002),
                  (side*0.014,t+0.011,0.006),(side*0.016,t+0.017,0.003),
                  (side*0.006,t+0.014,0.006),(side*0.007,t+0.006,0.008)]
            faces=[(j,(j+1)%6,6) for j in range(6)]
            part.add(leaf,faces,"soup-parsley",at)

    oil = [(-0.217,0.081,0.022),(-0.191,0.11,0.010),(-0.160,0.137,0.015),
           (-0.110,0.167,0.022),(-0.085,0.157,0.007),(0.173,0.014,0.018),
           (0.187,-0.011,0.012),(0.213,-0.042,0.017),(0.127,-0.151,0.019),
           (0.094,-0.176,0.013),(-0.066,-0.052,0.014),(-0.087,-0.042,0.009)]
    for x,y,r in oil:
        z = level(hypot(x,y), atan2(y,x)) + 0.0016
        yaw = rng.uniform(-2,2)
        pts = [(x,y,z+0.0007)]
        for j in range(10):
            a = j*tau/10
            deformed = r*(0.89+0.13*sin(3*a+yaw)+0.06*cos(5*a))
            pts.append((x+deformed*cos(a),y+0.65*deformed*sin(a),z))
        part.add(pts,[(0,j+1,(j+1)%10+1) for j in range(10)],"paint-soup-oil")
    return part


def sushi():
    part = Part("sushi")
    # Each piece sits on the same low ceramic tray with corners rounded in the plane.
    part.add(*block((0.695, 0.509, 0.038), (0, 0, 0.020), 0.020), "sushi-board")
    profile = [(0.75, 0.042), (0.91, 0.046), (0.98, 0.057), (1.02, 0.073),
               (0.98, 0.090), (0.90, 0.102), (0.60, 0.108), (0.024, 0.108)]

    def outline(r, a):
        x, y = cos(a), sin(a)
        return r * 0.099 * copysign(abs(x) ** 0.70, x), r * 0.050 * copysign(abs(y) ** 0.70, y)

    def bed(at, seed):
        layers = [[(*outline(r, a), z + 0.0015 * sin(5*a)) for a in (tau*k/18 for k in range(18))]
                  for r, z in profile]
        colored_rings(part, layers, lambda row, _: "rice-shade" if row == 0 else "rice-cream", transform=at)
        facing = at.to_3x3()

        def surface(t, a):
            z = 0.053 + 0.042 * t * t
            r = 0.985 + 0.036 * sin(tau * t * 0.56)
            x, y = outline(r, a)
            normal = Vector((0.74 * cos(a), sin(a), 0.31 * (t - 0.40))).normalized()
            return at @ Vector((x, y, z)), facing @ normal

        rice_grains(part, surface, count=26, length=0.025, width=0.0125,
                    colors=("rice-cream", "rice-white", "rice-white"), seed=seed)

    tuna = move(-0.143, -0.102, 0) @ turned(-11)
    salmon = move(0.146, -0.102, 0) @ turned(4)
    shrimp = move(-0.137, 0.108, 0) @ turned(-7)
    omelette = move(0.146, 0.106, 0) @ turned(8)
    for i, at in enumerate((tuna, salmon, shrimp, omelette)):
        bed(at, 122 + i * 13)

    # Each topping is cut separately. Wider rows support the overhanging sides.
    for i, (at, base_color, edge_color, streak_color, span) in enumerate((
            (tuna, "tuna-red", "tuna-side", "tuna-sheen", 0.124),
            (salmon, "salmon-red", "salmon-side", "salmon-fat", 0.131))):
        bands = (-0.71, -0.31, 0.098, 0.53)
        steps = 11 if i else 9
        sides = 18
        samples = set(k / steps for k in range(1 - steps, steps)) | {-0.985, 0.991}
        if i:
            for u in bands:
                samples.update((u-0.032, u, u+0.041))
        samples = sorted(samples)
        loops = []
        for u in samples:
            reach = sqrt(1-u*u) ** 0.47
            loops.append([(span*u - 0.020*cos(a)*reach + 0.004*sin(3*a + i) * reach,
                           0.061*reach*cos(a),
                           0.104 + (0.033 if sin(a) > 0 else 0.018)*reach*sin(a)
                           + 0.006*(1-u*u) + 0.0022*sin(20*u + 3*a)*reach)
                          for a in (tau*k/sides for k in range(sides))])

        def flesh(row, k):
            a = tau * k / sides
            u = (samples[row] + samples[row + 1]) / 2
            if i and sin(a) > -0.12 and min(abs(u - b) for b in bands) < 0.044 + 0.009 * sin(3*a):
                return streak_color
            if not i and sin(a) > 0.5 and (row + k * 3) % 17 == 5:
                return streak_color
            return edge_color if sin(a) < -0.20 else base_color

        colored_rings(part, loops, flesh, transform=at)

    tail = [(0.095, -0.024, 0.102), (0.147, -0.043, 0.092), (0.166, -0.035, 0.086),
            (0.144, -0.004, 0.096), (0.167, 0.030, 0.092), (0.153, 0.041, 0.098),
            (0.104, 0.029, 0.105)]
    colored_rings(part, [tail, [(x,y,z+0.006) for x,y,z in tail]],
                  lambda _, k: "shrimp-rose" if k in (1,2,4,5) else "shrimp-band", transform=shrimp)
    loops = []
    for row in range(24):
        u = row / 23
        width = 0.060 * (0.48 + 0.58 * sin(2.8 * u + 0.21)) * (1 - 0.47 * u ** 3)
        shell = 0.0037 * cos(6 * tau * u)
        loops.append([(-0.116 + 0.239 * u + 0.012 * cos(a),
                       (width + shell) * cos(a),
                       0.102 + (0.020 + 0.006*sin(3*u) + shell) * sin(a)
                       - 0.004 * exp(-((cos(a)+0.05)/0.16)**2) * max(0, sin(a)))
                      for a in (tau*k/16 for k in range(16))])
    colored_rings(part, loops, lambda row, k: "shrimp-band" if (row+1)%4 == 0 else
                  "shrimp-rose" if k in (0, 10) and row%4 >= 2 else "shrimp-cream", transform=shrimp)

    part.add(*block((0.220, 0.112, 0.052), (0, 0, 0.114), 0.009), "tamago", omelette)
    rows = [[(x, y, z) for x in (-0.106, -0.086, 0, 0.076, 0.105)] for y,z in ((-0.0563,0.104),(-0.0567,0.108),
            (-0.0568,0.112),(-0.0566,0.119),(-0.0559,0.123))]
    shade = Part("egg-lines")
    patch(shade, rows, lambda row, _: "tamago-layer" if row % 2 == 0 else "tamago")
    first = len(part.faces)
    part.add(shade.places, shade.faces, "tamago-layer", omelette)
    part.stuffs[first:] = shade.stuffs
    wrap = [(-0.058, 0.062), (-0.058, 0.100), (-0.058, 0.127), (-0.049, 0.142),
            (-0.024, 0.144), (0.024, 0.144), (0.049, 0.142), (0.058, 0.127),
            (0.058, 0.100), (0.058, 0.062)]
    colored_rings(part, [[(x + 0.0017*sin(j*2.4), y, z) for j,(y,z) in enumerate(wrap)]
                         for x in (-0.026, -0.015, 0.000, 0.013, 0.024)],
                  lambda row, j: "nori-light" if (row*7+j)%13 < 2 else "sushi-nori",
                  low=False, high=False, transform=omelette)
    return part


def spaghetti():
    """Tomato-dressed spaghetti, with each strand following its own curved path."""
    part = Part("spaghetti")
    rng = Random(312)
    plate = [(0.232,0.006),(0.257,0.012),(0.276,0.027),(0.330,0.039),(0.391,0.061),
             (0.415,0.086),(0.410,0.095),(0.394,0.099),(0.363,0.080),(0.325,0.060),
             (0.285,0.046),(0.011,0.045)]
    colored_rings(part,[[(r*cos(a),r*sin(a),z) for a in (tau*k/32 for k in range(32))]
                        for r,z in plate],lambda row,_:"pasta-rim" if row in (6,7) else
                  "pasta-foot" if row<2 else "pasta-plate")
    oval(part,(0,0,0.073),(0.243,0.188,0.057),"pasta-coated",18,6)

    for i in range(38):
        top = i >= 24
        phase = i*2.399963
        angle = rng.uniform(pi*0.88,pi*1.42)
        radius = rng.uniform(0.093,0.196) if top else rng.uniform(0.166,0.272)
        dx,dy = rng.uniform(-0.055,0.055),rng.uniform(-0.038,0.038)
        points = []
        for j in range(8):
            t=j/7
            a=phase+t*angle
            r=radius*(0.82+0.21*sin(pi*t)+0.110*sin(a*2.2+i*0.3))*(1-0.25*t)
            x=dx+r*cos(a)
            y=dy+r*0.83*sin(a)
            z=0.071+0.063*max(0,1-(hypot(x,y)/0.300)**2)+ (0.028 if top else 0.0)
            z+= 0.012*sin(2.9*a+i) + 0.010*sin(pi*t)
            points.append((x,y,z))
        hue=("pasta-gold","pasta-coated","pasta-amber","pasta-coated","pasta-gold")[i%5]
        noodle_strand(part,points,radius=rng.uniform(0.0050,0.0072),color=hue,steps=2,sides=5)

    tomatoes = [(-0.146,-0.066),(-0.073,0.031),(0.030,-0.084),(0.133,-0.011),
                (0.007,0.101),(0.157,0.099),(-0.117,0.111),(-0.018,0.011)]
    for i,(x,y) in enumerate(tomatoes):
        z=0.120+0.037*(1-hypot(x,y)/0.22)
        w=rng.uniform(0.022,0.038)
        turn_angle=rng.randrange(180)
        oval(part,(0,0,0),(w,w*0.74,w*0.44),
             "pasta-sauce" if i%2 else "pasta-dice",8,4,
             move(x,y,z) @ turned(turn_angle))
    for i,(x,y,angle) in enumerate(((-0.047,-0.022,-34),(0.024,0.022,75),(0.082,-0.136,-132))):
        leaf(part,(x,y,0.160 if i<2 else 0.136),0.079,0.021,angle,0.018,i,
             "pasta-basil","pasta-vein")
    for i in range(15):
        a=i*2.399963
        r=rng.uniform(0.040,0.142)
        x,y=r*cos(a),r*0.87*sin(a)
        z=0.166-0.20*r
        at=move(x,y,z) @ turned(rng.randrange(180))
        part.add([(-0.010,0,0),(0.006,-0.004,0),(0.011,0.002,0.002),(0,0.005,0.003)],
                 [(0,1,2,3)],"pasta-cheese",at)
    return part
