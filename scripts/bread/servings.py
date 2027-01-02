"""Dishes and handheld food for the theatre's reusable props."""
from math import cos, exp, pi, sin, sqrt, tau
from random import Random

from mathutils import Vector
from kit import Part, STUFFS, block, curve, lathe, tube
from measuring import move, turned
from shapes import rice_grains
from drinks import glaze
from kitchen import colored_rings, leaf, oval, turn

COLORS = {
    "sandwich-crust": "a87544", "sandwich-toast": "c49460", "sandwich-crumb": "f1e4c5",
    "sandwich-pore": "d1b789", "ham": "bd7a72", "ham-edge": "9e6059", "swiss": "dfbf78",
    "curry-brown": "98643c", "curry-light": "a87547", "curry-dark": "754d34",
    "curry-potato": "caa568", "curry-carrot": "bc7342", "curry-beef": "825338",
    "plate-warm": "e0d6c6", "plate-rim": "9ba7a1", "plate-line": "637f83",
    "naan-edge": "c09159", "naan-cream": "e4c391", "naan-spot": "a56b40", "naan-blister": "d8ac72",
    "pita-sand": "cbab72", "pita-bake": "ad804c", "pita-pocket": "e1c290",
    "tortilla": "cc9b56", "tortilla-edge": "a97646", "tortilla-spot": "b0824c",
    "kebab-cut": "aa7458", "kebab-crust": "744f3d", "kebab-fat": "c49673",
    "onion-purple": "a58092", "yogurt": "e7dac5", "taco-beef": "926147", "taco-deep": "724b39",
    "taco-cheese": "dfa55b", "cilantro": "6e874f",
    "steak-bark": "79513e", "steak-surface": "946449", "steak-fat": "d1aa83",
    "steak-brown": "ae8063", "steak-pink": "b9786a", "steak-rose": "c48d7e",
    "sear": "604032", "butter": "e8cc90", "rosemary": "637b59",
    "chop-bone": "d9c2a1", "chop-bone-tip": "e5d4b9",
    "dango-dough": "eee1c7", "dango-toast": "c49869", "dango-scorch": "986341", "dango-stick": "aa885a",
}
STUFFS.update({name: (tuple(c / 255 for c in bytes.fromhex(value)), 0) for name, value in COLORS.items()})


def sandwich():
    part = Part("sandwich")
    rng = Random(31)
    # The bright closed cut face is the long diagonal, between the two crust corners.
    outline = [(-0.212, -0.142), (-0.202, -0.165), (-0.170, -0.173), (-0.034, -0.177),
               (0.089, -0.174), (0.19, -0.170), (0.216, -0.155), (0.218, -0.131),
               (0.170, -0.091), (0.113, -0.044), (0.049, 0.009), (-0.019, 0.064),
               (-0.088, 0.119), (-0.150, 0.169), (-0.195, 0.204), (-0.214, 0.197),
               (-0.223, 0.173), (-0.228, 0.056), (-0.226, -0.031), (-0.222, -0.105)]
    for x, y, h, angle in ((-0.174, -0.064, 0.003, -106), (0.152, 0.119, 0.017, -77)):
        at = move(x, y, h) @ turned(angle)
        for z in (0.006, 0.103):
            rows = [(0.953, z), (0.990, z + 0.004), (1.006, z + 0.014),
                    (1, z + 0.041), (0.981, z + 0.052), (0.934, z + 0.057)]
            loops = [[(px*r, py*r, pz + 0.0021 * sin(2.9*i + z))
                      for i, (px, py) in enumerate(outline)] for r, pz in rows]

            def crust(row, k):
                if 7 <= k < 15 or row == 4:
                    return "sandwich-crumb"
                return "sandwich-toast" if row in (1, 3) else "sandwich-crust"

            colored_rings(part, loops, crust, transform=at)
            for k in range(29):
                t = (k + 0.4) / 29
                px, py = 0.213 - 0.404*t, -0.132 + 0.336*t
                oval(part, (px, py-0.0035, z + rng.uniform(0.011, 0.044)),
                     (0.0031, 0.0030, 0.0024), "sandwich-pore", 5, 3, at)
        filling = [(x*0.985, y*0.973) for x, y in outline]
        layers = [(0.98, 0.055), (1.02, 0.064), (0.99, 0.072), (1.0, 0.084),
                  (1.009, 0.092), (0.99, 0.103), (0.96, 0.108)]
        loops = [[(px*r, py*r, z + (0.005 if row%2 else 0.002)*sin(i*1.2 + 0.61*row))
                  for i, (px, py) in enumerate(filling)] for row,(r,z) in enumerate(layers)]
        colored_rings(part,loops,lambda row,i: ("yogurt","salad-leaf","tomato-flesh",
                                                "ham-edge","ham","swiss")[row],transform=at)

        # Protruding lettuce and folds of ham meet the filling behind the cut.
        for i in range(6):
            t = (i + 0.67)/7
            px,py=0.21-0.40*t,-0.132+0.332*t
            g=Part("lettuce")
            leaf(g,(px-0.018,py-0.016,0.062),0.050,0.034,-58+4*i,0.009,i*2,
                 "salad-leaf","salad-inner")
            first=len(part.faces)
            part.add(g.places,g.faces,"salad-leaf",at)
            part.stuffs[first:]=g.stuffs
        fold = [(0.219-0.404*t,-0.131+0.329*t+0.006*sin(t*31),0.089+0.008*sin(t*37))
                for t in (i/25 for i in range(26))]
        back = [(x-0.022,y+0.018,z+0.008) for x,y,z in reversed(fold)]
        part.add([*fold,*back],[(i,i+1,50-i,51-i) for i in range(25)],"ham",at)
        for t in (0.21,0.51,0.77):
            x,y=0.219-0.404*t,-0.145+0.336*t
            part.add(*tube([(x+0.024,y-0.012,0.073),(x,y,0.075),(x-0.032,y+0.016,0.078)],
                          0.005,6),"tomato-skin",at)
    return part


def curry():
    part = Part("curry")
    sides = 44
    profile = [(0.251, 0), (0.264, 0.016), (0.305, 0.044), (0.344, 0.084),
               (0.371, 0.108), (0.39, 0.112), (0.390, 0.122), (0.366, 0.126),
               (0.338, 0.107), (0.306, 0.069), (0.24, 0.043), (0.01, 0.042)]
    loops = [[(r * cos(tau * k / sides), r * sin(tau * k / sides), z) for k in range(sides)] for r, z in profile]
    colored_rings(part, loops, lambda row, _: "plate-line" if row == 6 else "plate-rim" if row == 5 else "plate-warm")

    def mound(r, a):
        dx, dy = cos(a), sin(a)
        w = 1 + 0.045*sin(5*a)
        x, y = -0.121 + r * 0.158 * dx * w, r * 0.228 * dy * w
        z = 0.062 + 0.160 * max(0, 1-r*r) ** 0.75
        return Vector((x, y, z)), Vector((r * dx, 0.8*r * dy, max(0.45, 1.13-r*r))).normalized()

    rice = [[mound(r, j*tau/26)[0] for j in range(26)] for r in (1.0, 0.91, 0.74, 0.52, 0.38, 0.19, 0.01)]
    colored_rings(part, rice, lambda row, _: "rice-shade" if row == 0 else "rice-cream")
    rice_grains(part, mound, count=73, length=0.042, width=0.021, colors=("rice-cream", "rice-white"), seed=10)
    loops = []
    for r, h in ((1, 0.070), (0.99, 0.083), (0.83, 0.096), (0.57, 0.095), (0.28, 0.097), (0.019, 0.096)):
        loops.append([(0.09+r*(0.247+0.014*sin(5*a))*cos(a), r*(0.238+0.013*sin(7*a))*sin(a), h+0.002*r*cos(6*a))
                      for a in (tau*k/36 for k in range(36))])
    colored_rings(part, loops, lambda row, k: "curry-dark" if row == 0 else "curry-light" if (row*k + k) % 29 == 6 else "curry-brown")
    rng = Random(41)
    for i, (x, y) in enumerate(((0.059, -0.144), (0.232, -0.122), (0.112, -0.061), (0.215, -0.018),
                                (0.271, 0.065), (0.153, 0.069), (0.072, 0.118), (0.176, 0.164), (0.116, -0.183))):
        k = rng.uniform(0.78, 1.12)
        of = ("curry-potato", "curry-beef", "curry-carrot")[i%3]
        at = move(x, y, rng.uniform(0.10,0.12)) @ turned(rng.randrange(180)) @ turned(rng.uniform(-25,25), "X")
        part.add(*block((0.070*k, 0.061*k, 0.066*k), (0,0,0), 0.012), of, at)
    for x,y in ((0.014,0.194), (0.039,0.172), (0.062,0.196)):
        oval(part,(x,y,0.089),(0.022,0.013,0.012),"tomato-skin",8,4)
    return part


def naan():
    part = Part("naan")
    sides = 51
    bubbles = [(0.21,-0.102,0.048,0.032), (-0.11,0.102,0.062,0.033), (0.051,0.138,0.038,0.024),
               (-0.043,-0.112,0.046,0.028), (0.156,0.053,0.052,0.034), (-0.204,-0.028,0.037,0.026)]
    for x0, y0, z0, tilt in ((0.038,0.065,0.029,18), (-0.062,-0.01,0.008,-17)):
        at = move(x0,y0,z0) @ turned(tilt)
        radii = (0.92, 1, 0.965, 0.87, 0.77, 0.66, 0.54, 0.43, 0.3, 0.16, 0.02)
        loops = []
        def shape(r,a):
            wav = 1+0.07*sin(5*a)+0.034*cos(9*a+1)
            x = r*0.34*cos(a)*wav
            y = r*0.215*sin(a)*(1+0.27*r*cos(a))*wav
            bubble = sum(h*exp(-((x-px)**2+(y-py)**2)/w**2)
                         for px,py,w,h in bubbles)
            return x,y,0.018 + 0.020*r**6 + bubble + 0.004*sin(8*a+10*r)*r, bubble
        for row,r in enumerate(radii):
            loop=[]
            for k in range(sides):
                xx,yy,z,_=shape(r,k*tau/sides)
                loop.append((xx,yy,z if row > 1 else (0.0 if row==0 else z*0.45)))
            loops.append(loop)
        def toasted(row,k):
            if row<2:
                return "naan-edge"
            x,y,_,bubble=shape(radii[row], k*tau/sides)
            marks = sin(x*35+y*12) + sin(x*98-y*67)*0.47
            if bubble > 0.020 + 0.003*marks:
                return "naan-spot"
            return "naan-blister" if bubble > 0.012 or (row+k*3)%21<3 else "naan-cream"
        colored_rings(part,loops,toasted,transform=at)
    return part


def folded_flatbread(part, *, span, tall, rise, color, edge, toast, thickness, cup=0.0, sections=29):
    """A curved sheet of flatbread, with rounded fold and visible edge thickness."""
    loops = []
    for row in range(sections+1):
        u=2*row/sections-1
        reach=sqrt(max(0,1-u*u))**0.77
        arch=[]
        for k in range(15):
            a=(k/14-0.5)*pi
            depth=(0.30+0.70*reach)
            x=span*0.5*u
            y=0.146*depth*sin(a)
            h=0.019 + (tall*(1-cos(a)) + rise*abs(u)**1.8)*depth
            turn_up=0.009*sin(k*1.18+row*0.67)*reach
            arch.append((x+cup*y, y+0.014*u**3, h+turn_up))
        inside=[(x,y,z+thickness) for x,y,z in reversed(arch)]
        loops.append([*arch,*inside])
    colored_rings(part, loops, lambda r,k: edge if k in (14,29) else toast if (r*13+k*7)%29 in (1,2) else color)


def kebab():
    part = Part("kebab")
    folded_flatbread(part,span=0.55,tall=0.178,rise=0.036,color="pita-sand",edge="pita-pocket",
                     toast="pita-bake",thickness=0.021,cup=0.15)
    rng=Random(8)
    for i in range(22):
        x=rng.uniform(-0.188,0.185)
        y=rng.uniform(-0.084,0.077)
        z=0.098+0.025*rng.random()+0.029*(1-abs(x)/0.19)
        angle=rng.uniform(-45,75)
        at=move(x,y,z) @ turned(angle)
        strip=[(-0.045,-0.019,0),(0.024,-0.018,-0.011),(0.045,-0.009,-0.003),
               (0.033,0.026,0.004),(-0.011,0.024,0.013),(-0.041,0.013,0.009)]
        colored_rings(part,[[*strip],[(xx*0.91,yy*0.9,zz+0.016) for xx,yy,zz in strip]],
                      lambda _,j:"kebab-crust" if j%3 else "kebab-fat",transform=at)
        part.stuffs[-1]="kebab-cut" if i%4 else "kebab-fat"
    for i in range(8):
        x=-0.176+0.05*i
        leaf(part,(x,0.03 if i%2 else -0.068,0.154),0.065,0.023,90 if i%3 else -87,
             0.014,i,"salad-leaf","salad-inner")
        oval(part,(x+0.012,-0.021 if i%2 else 0.012,0.169),(0.026,0.020,0.016),
             "tomato-flesh",8,4)
    for x,y in ((-0.13,-0.042),(0.02,0.056),(0.12,-0.021)):
        part.add(*tube([(x+0.028*cos(a),y+0.021*sin(a),0.171+0.008*sin(a))
                       for a in (i*pi/8 for i in range(13))],0.005,5),"onion-purple")
    for x,y in ((-0.115,0.006),(0.063,-0.034),(0.149,0.028)):
        part.add(*tube(curve([(x-0.031,y,0.164),(x-0.01,y+0.015,0.177),(x+0.014,y-0.011,0.172),
                             (x+0.046,y-0.003,0.160)],3),0.006,6),"yogurt")
    return part


def tacos():
    taco=Part("tacos")
    rng=Random(71)
    for x,y,angle in ((-0.07,-0.079,-13),(0.08,0.162,24)):
        shell=Part("shell")
        folded_flatbread(shell,span=0.43,tall=0.153,rise=0.025,color="tortilla",
                         edge="tortilla-edge",toast="tortilla-spot",thickness=0.009,sections=20)
        for k in range(30):
            u=rng.uniform(-1,1)
            px=0.163*u
            py=rng.uniform(-0.062,0.054)
            h=0.079+0.038*(1-u*u)+0.034*rng.random()
            ball_color="taco-beef" if k%4 else "taco-deep"
            oval(shell,(px,py,h),(0.028,0.017,0.019),ball_color,7,4)
            if k%3==0:
                leaf(shell,(px,py,h+0.014),0.043,0.016,k*44,0.011,k,
                     "salad-leaf","salad-inner")
                oval(shell,(px+0.016,py-0.013,h+0.022),(0.014,0.012,0.012),"tomato-flesh",6,3)
            if k%2==0:
                way=rng.uniform(0,tau)
                shell.add(*tube([(px,py,h+0.020),
                                 (px+0.036*cos(way),py+0.036*sin(way),h+0.014)],0.004,4),"taco-cheese")
        at=move(x,y,0) @ turned(angle)
        first=len(taco.faces)
        taco.add(shell.places,shell.faces,"tortilla",at)
        taco.stuffs[first:]=shell.stuffs
    return taco


def steak():
    part = Part("steak")
    outline = [(-0.277, 0.024), (-0.266,-0.028), (-0.242,-0.093), (-0.190,-0.139),
               (-0.121,-0.165), (-0.060,-0.175), (0.015,-0.165), (0.091,-0.145),
               (0.156,-0.119), (0.187,-0.087), (0.187,-0.039), (0.187,0.012),
               (0.187,0.062), (0.187,0.096), (0.137,0.113), (0.080,0.125),
               (0.018,0.157), (-0.046,0.172), (-0.119,0.158), (-0.191,0.134),
               (-0.243,0.102), (-0.266,0.066)]
    edge=[]
    for (x,y),(nx,ny) in zip(outline,(*outline[1:],outline[0])):
        edge.extend((x+(nx-x)*k/3,y+(ny-y)*k/3) for k in range(3))
    profile = [(0.98,0.014),(1.001,0.024),(1.008,0.035),(1.006,0.051),
               (1.005,0.066),(1.001,0.081),(0.982,0.092),(0.929,0.100),
               (0.85,0.103),(0.77,0.104),(0.69,0.104),(0.61,0.104),(0.53,0.104),
               (0.45,0.104),(0.36,0.104),(0.27,0.103),(0.19,0.102),(0.10,0.103),(0.008,0.103)]
    at = move(-0.044, 0.044, 0) @ turned(-25)

    def rind(row,j):
        x,y=edge[j]
        radius,_=profile[row]
        u=x*radius
        v=y*radius
        char=sin(69*u+53*v)+0.68*cos(227*u-127*v)+0.45*sin(337*u+311*v)
        fat_dist=abs(v-(0.117+0.014*cos(17*u)+0.009*sin(43*u)))
        seam=abs(v-(0.050+0.022*sin(20*u)+0.012*sin(39*u)))
        if x == 0.187 and edge[(j+1)%len(edge)][0] == 0.187 and 1<=row<=5:
            return "steak-rose" if 2<=row<=4 and abs(y)<0.074 else "steak-pink"
        if fat_dist < 0.012 and -0.19<u<0.132:
            return "steak-fat" if char<0.35 else "steak-brown"
        if row>=6 and seam<0.006 and -0.15<u<0.06 and char<0.2:
            return "steak-fat"
        marks = min(abs(v - 0.33*u - center) for center in (-0.072, -0.024, 0.033, 0.084))
        if row>=6 and marks<0.0065 and abs(u)<0.164 and char>-0.46:
            return "sear"
        if row<5 or char>0.87:
            return "sear" if char>1.45 else "steak-bark"
        return "steak-surface" if char<0.48 else "steak-brown"

    loops=[]
    for row,(r,h) in enumerate(profile):
        loops.append([(r*x,r*y,h+0.0021*r*sin(51*x+31*y+row*0.41)
                       +0.0014*sin(148*r*x-87*r*y)*r) for x,y in edge])
    colored_rings(part,loops,rind,transform=at)

    # Slices from the exposed side. Their cut faces repeat the browned rim and rosy center.
    section=[(-0.091,-0.020),(-0.078,-0.037),(-0.046,-0.038),(0.004,-0.037),(0.05,-0.032),
             (0.078,-0.018),(0.085,-0.001),(0.077,0.020),(0.054,0.032),(0.012,0.038),
             (-0.040,0.034),(-0.073,0.024),(-0.086,0.007)]
    for i,(x,y,z,angle) in enumerate(((0.241,-0.012,0.045,7),(0.299,-0.025,0.041,12))):
        to=at @ move(x,y,z) @ turned(angle) @ turned(-44-5*i,"Y")
        loops=[[(xx,r*py,r*pz) for py,pz in section]
               for xx,r in ((-0.024,0.94),(-0.017,1.0),(0.018,1.0),
                            (0.025,0.92),(0.026,0.79),(0.027,0.61),(0.027,0.03))]
        colored_rings(part,loops,lambda row,j:("steak-bark","steak-surface","steak-bark",
                                              "steak-brown","steak-pink","steak-rose")[row],
                      transform=to)
    for i in range(8):
        a=0.86*i
        x=-0.027+0.027*cos(a)
        y=0.073+0.023*sin(a)
        leaf(part,(x,y,0.106),0.046,0.005,37+i*17,0.007,i,"rosemary","rosemary")
    return part


def lamb():
    part=Part("lamb-chop")
    for x,y,angle in ((-0.153,0.057,35),(0.115,0.015,-26)):
        at=move(x,y,0) @ turned(angle)
        path=curve([(0.023,-0.022,0.064),(0.069,-0.09,0.045),(0.085,-0.175,0.047),
                    (0.071,-0.259,0.058),(0.035,-0.323,0.071)],4)
        part.add(*tube(path,curve([0.047,0.033,0.023,0.018,0.025],4),10),"chop-bone",at)
        oval(part,(0.035,-0.326,0.071),(0.030,0.017,0.024),"chop-bone-tip",9,5,at)
        loops=[]
        for row,(r,h) in enumerate(((0.75,0.017),(1,0.034),(1.01,0.079),(0.88,0.107),
                                    (0.76,0.111),(0.58,0.117),(0.028,0.115))):
            loops.append([(r*0.134*cos(a)*(1+0.14*sin(3*a)),
                           0.023+r*0.126*sin(a)*(1+0.115*cos(a)),
                           h + 0.006*r*sin(6*a+row*0.41)) for a in (tau*k/32 for k in range(32))])
        colored_rings(part,loops,lambda row,k:"steak-fat" if row in (2,3) and 6<=k<=17 else
                      "steak-bark" if row<3 else "steak-surface",transform=at)
        for k in range(3):
            dx=(k-1)*0.063
            part.add(*tube(curve([(dx-0.022,-0.044,0.112),(dx-0.002,0.006,0.122),
                                  (dx+0.015,0.060,0.118),(dx+0.027,0.089,0.106)],3),
                           0.0055,5),"sear",at)
    return part


STUFFS.update({
    "potato-jacket": ((0.58, 0.39, 0.28), 0),
    "potato-reddish": ((0.66, 0.46, 0.34), 0),
    "potato-scorch": ((0.43, 0.30, 0.23), 0),
    "potato-interior": ((0.88, 0.79, 0.60), 0),
    "potato-fluff": ((0.94, 0.87, 0.71), 0),
    "chive": ((0.45, 0.55, 0.32), 0),
    "fry-gold": ((0.91, 0.72, 0.43), 0),
    "fry-end": ((0.72, 0.51, 0.31), 0),
    "fry-paper": ((0.84, 0.73, 0.58), 0),
    "fry-fold": ((0.60, 0.50, 0.41), 0),
    "chip-gold": ((0.90, 0.70, 0.43), 0),
    "chip-edge": ((0.72, 0.50, 0.30), 0),
    "chip-bubble": ((0.95, 0.77, 0.51), 0),
})


def baked_potato():
    part=Part("baked-potato")
    rng=Random(92)
    for x,y,angle,size in ((-0.122,-0.071,18,1),(0.12,0.093,-29,0.85)):
        at=move(x,y,0) @ turned(angle)
        sides=30
        rows=36
        loops=[]
        for i in range(rows+1):
            u=-0.995+1.99*i/rows
            radius=(1-u*u)**0.48
            loop=[]
            for k in range(sides):
                a=k*tau/sides
                crack = (0.067 + 0.014*sin(28*u)) * exp(-((cos(a)-0.08*sin(5*u))/0.31)**2)
                x0=size * (0.214*u + 0.008*sin(3*a))
                y0=size * 0.114*radius*cos(a)*(1+0.06*sin(12*u+4*a))
                z=size * (0.113+0.103*radius*sin(a) - crack * max(0,sin(a)) * radius)
                loop.append((x0,y0,z))
            loops.append(loop)
        def jacket(row,k):
            a=k*tau/sides
            if abs(row-rows*0.5)<rows*0.38 and sin(a)>0.86:
                return "potato-fluff" if (row+k)%6==0 else "potato-interior"
            if (row*17+k*11)%27<4:
                return "potato-scorch"
            return "potato-reddish" if (row*9+k*7)%31<8 else "potato-jacket"
        colored_rings(part,loops,jacket,transform=at)
        for i in range(19):
            dx=rng.uniform(-0.156,0.154)*size
            dy=rng.uniform(-0.038,0.037)*size
            h=size*0.164-0.15*abs(dx)+0.08*abs(dy)
            r=rng.uniform(0.012,0.026)*size
            oval(part,(dx,dy,h),(r,r*0.73,r*0.70), "potato-fluff" if i%2 else "potato-interior",8,4,at)
        if size == 1:
            part.add(*block((0.081,0.043,0.024),(0,0,0),0.008),"butter",at @ move(0.001,0,0.174) @ turned(-18))
        for i in range(12):
            dx=rng.uniform(-0.131,0.130)*size
            dy=rng.uniform(-0.038,0.039)*size
            z=size*0.178-0.13*abs(dx)
            part.add(*tube([(dx,dy,z),(dx+rng.uniform(-0.016,0.019),dy+rng.uniform(-0.020,0.017),z+0.003)],
                           0.0032,5),"chive",at)
    return part


def fries():
    part=Part("fries")
    rng=Random(72)
    # Folded paper carton with a lower front opening.
    corners=[(-0.109,-0.070),(-0.075,-0.092),(0.079,-0.092),(0.109,-0.057),
             (0.101,0.056),(0.070,0.079),(-0.080,0.079),(-0.109,0.052)]
    lip=[0.149,0.111,0.111,0.153,0.194,0.211,0.211,0.193]
    loops=[[(x,y,0.009) for x,y in corners],
           [(x*1.36,y*1.32,h) for (x,y),h in zip(corners,lip)],
           [(x*1.31,y*1.25,h-0.003) for (x,y),h in zip(corners,lip)],
           [(x*0.94,y*0.94,0.014) for x,y in corners]]
    colored_rings(part,loops,lambda row,k:"fry-fold" if row==1 or k in (0,4) else "fry-paper")
    for i in range(27):
        angle=i*2.399963
        r=0.088*sqrt((i+0.5)/27)*rng.uniform(0.81,1.10)
        x,y=r*cos(angle),r*sin(angle)*0.63
        length=rng.uniform(0.154,0.315)
        q=rng.uniform(0.014,0.022)
        at=move(x,y,0.143+length*0.19) @ turned(angle*180/pi) @ turned(rng.uniform(7,26),"X") @ turned(rng.uniform(-9,9),"Y")
        first=len(part.faces)
        part.add(*block((q,q*0.84,length),(0,0,0),min(0.004,q*0.16)),"fry-gold",at)
        for j in range(first,len(part.faces)):
            if j==first or (j+3*i)%11==0:
                part.stuffs[j]="fry-end"
    return part


def chips():
    part=Part("chips")
    rng=Random(109)
    seats=[(-0.14,-0.079,0.023,-15),(0.087,-0.12,0.023,14),(0.139,0.042,0.03,21),
           (-0.04,0.072,0.037,-29),(-0.148,0.09,0.040,15),(0.035,-0.023,0.083,27),
           (0.143,0.095,0.100,-18),(-0.093,0.021,0.115,14),(-0.009,-0.038,0.134,-26)]
    sides=28
    for i,(x,y,z,angle) in enumerate(seats):
        loops=[]
        width=rng.uniform(0.082,0.115)
        depth=rng.uniform(0.066,0.101)
        for row,(r,h) in enumerate(((0.77,-0.006),(0.991,-0.004),(1,0.003),(0.84,0.007),
                                    (0.67,0.009),(0.48,0.009),(0.23,0.008),(0.013,0.009))):
            loop=[]
            for j in range(sides):
                a=tau*j/sides
                px=r*width*cos(a)*(1+0.09*sin(3*a+i)+0.058*cos(7*a+i))
                py=r*depth*sin(a)
                wav=(0.017*cos(2*a+i)+0.008*sin(5*a+0.8*i))*r*r
                wav += 0.006 * r * sin(12*a+4*r+i)
                loop.append((px,py,h+0.61*wav))
            loops.append(loop)
        at=move(x,y,z) @ turned(angle) @ turned(rng.uniform(-12,12),"X")
        colored_rings(part,loops,lambda row,k:"chip-edge" if row<2 or (k*7+row+i)%27<3
                      else "chip-bubble" if (k*5+row+i)%23<4 else "chip-gold",transform=at)
    return part


def dango():
    part=Part("dango")
    glaze("paint-syrup",1,0.29)
    glaze("paint-syrup-light",1,0.30)
    sides=24
    for i,(x,y,angle) in enumerate(((-0.02,-0.089,-21),(0.02,0.093,16))):
        at=move(x,y,0) @ turned(angle)
        part.add(*tube([(-0.305,0,0.055),(0.224,0,0.073),(0.278,0,0.072)],[0.008,0.008,0.002],7),
                 "dango-stick",at)
        for j in range(4):
            px=-0.173+j*0.116
            loops=[]
            for row in range(1,11):
                r=0.064*sin(row*tau/22)
                z=0.066-0.058*cos(row*tau/22)
                loops.append([(px+r*cos(a)*(1+0.03*sin(5*a+j)),r*sin(a),
                               z+0.003*cos(4*a+j)*r/0.064)
                              for a in (tau*k/sides for k in range(sides))])
            def coat(row,k):
                if row >= 4 + int(1.5*sin(k*tau/sides*3+i+j)):
                    return "paint-syrup-light" if (k+j*5+row)%19<4 else "paint-syrup"
                return "dango-scorch" if (k+row*3+j)%22==1 else "dango-toast" if (k+row*3+j)%17<2 else "dango-dough"
            colored_rings(part,loops,coat,transform=at)
    return part


STUFFS.update({
    "fish-blue": ((0.37,0.45,0.47),0),
    "fish-silver": ((0.66,0.65,0.57),0),
    "fish-gold": ((0.70,0.57,0.38),0),
    "fish-char": ((0.33,0.27,0.23),0),
    "fish-skin": ((0.54,0.43,0.32),0),
    "fish-flake": ((0.83,0.70,0.52),0),
    "fish-eye": ((0.82,0.76,0.62),0),
    "daikon": ((0.92,0.87,0.77),0),
    "lemon": ((0.87,0.74,0.38),0),
    "lemon-pith": ((0.94,0.86,0.58),0),
})


def grilled_fish(*, garnish=True):
    part=Part("grilled-fish")
    sides = 26 if garnish else 13
    steps = 31 if garnish else 16
    rows=sorted({i/steps for i in range(steps+1)}
                | {center+d for center in (0.31,0.46,0.61) for d in (-0.024,-0.012,0,0.012,0.029)})
    def body(u,a):
        x=-0.328+0.578*u
        head=1-exp(-u*14)*0.92
        volume=(0.85+0.25*sin(pi*u))*head*(0.21+0.79*(1-u)**0.64)
        medium=0.109+0.022*sin(pi*u)
        slant=u-0.052*cos(a)
        cut=min((abs(slant-c) for c in (0.31,0.46,0.61)))
        notch=0.019*exp(-(cut/0.013)**2)*max(0.0,sin(a))**1.7
        y=(0.097+0.005*sin(27*u+3*a))*volume*cos(a)+0.029*sin(pi*u)
        z=medium+0.099*volume*sin(a)-notch
        return x,y,z
    def skin(row,k):
        a=k*tau/sides
        u=rows[row]
        if abs(min((u-0.052*cos(a)-c for c in (0.31,0.46,0.61)),key=abs))<0.015 and sin(a)>0.51:
            return "fish-flake"
        stain=sin(20*u+5*a)+0.48*cos(67*u-6*a)+0.29*sin(121*u-9*a)
        if (stain>0.83 and sin(a)>0.12) or (stain>1.26 and u<0.17):
            return "fish-char"
        if stain>0.28 and sin(a)>0.32:
            return "fish-skin"
        if sin(a)>0.72:
            return "fish-blue"
        return "fish-gold" if stain>0.49 else "fish-silver"
    colored_rings(part,[[body(u,k*tau/sides) for k in range(sides)] for u in rows],skin)
    fin=[(0.215,0.022,0.115),(0.272,0.019,0.105),(0.362,-0.043,0.092),(0.333,0.018,0.108),
         (0.369,0.101,0.124),(0.278,0.048,0.125)]
    colored_rings(part,[fin,[(x,y,z+0.008) for x,y,z in fin]],lambda _,k:"fish-char" if k in (2,3,4) else "fish-skin")
    rays = (fin[2], fin[4], (0.35,-0.015,0.102),(0.354,0.076,0.119))
    for i, (x,y,z) in enumerate(rays if garnish else rays[:2]):
        part.add(*tube([(0.271,0.032,0.118),(x,y,z+0.009)],0.0026,5),"fish-gold" if i%2 else "fish-char")
    eye_x,eye_y,eye_z=body(0.107,2.91)
    oval(part,(eye_x,eye_y-0.003,eye_z),(0.020,0.009,0.016),"fish-skin",12,5)
    oval(part,(eye_x-0.002,eye_y-0.010,eye_z+0.002),(0.013,0.004,0.010),"fish-eye",10,5)
    oval(part,(eye_x-0.005,eye_y-0.014,eye_z+0.001),(0.0065,0.002,0.006),"fish-char",9,4)
    part.add(*tube(curve([body(u,a) for u,a in ((0.154,2.49),(0.193,2.76),(0.205,3.06),(0.194,3.40))],3),0.0045,5),"fish-char")
    part.add([(0.095,0.016,0.17),(0.175,0.059,0.167),(0.211,0.066,0.202),(0.163,0.032,0.217)],
             [(0,1,2,3)],"fish-skin")
    if not garnish:
        return part
    rng=Random(83)
    for i in range(31):
        u=rng.uniform(0.19,0.89)
        a=rng.uniform(0.16,2.87)
        coord=body(u,a)
        r=rng.uniform(0.005,0.013)
        oval(part,coord,(r,0.65*r,0.42*r),"fish-char" if i%4 else "fish-gold",5,3)
    for i in range(18):
        a=i*2.399963
        r=0.049*sqrt(i/18)
        oval(part,(0.115+r*cos(a),-0.126+r*sin(a),0.058),(0.021,0.017,0.020-0.009*i/18),
             "daikon",7,4)
    at=move(0.238,-0.108,0.037) @ turned(14) @ turned(-13,"X")
    outline=[(0,0),*((0.074*cos(i*pi/14),0.074*sin(i*pi/14)) for i in range(15))]
    colored_rings(part,[[(x,y,z) for x,y in outline] for z in (0.0,0.020)],lambda *_:"lemon",transform=at)
    part.add([(x*0.89,y*0.89,0.021) for x,y in outline], [tuple(range(len(outline)))],"lemon-pith",at)
    for i in range(5):
        a=(i+0.08)*pi/5
        part.add([(0,0.003,0.023),(0.061*cos(a),0.061*sin(a),0.023),
                  (0.061*cos(a+0.52),0.061*sin(a+0.52),0.023)],[(0,1,2)],"lemon",at)
    return part
