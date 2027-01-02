"""Glazed cups, glass vessels and drinks, with materials that survive GLB export."""
from math import cos, sin, sqrt, tau
from random import Random

import kit
from kit import Part, STUFFS, block, curve, lathe, tube
from measuring import move, turned
from kitchen import colored_rings, oval, turn
from vessels import PROFILES

COLORS = {
    "paint-clear-glass": "c8d4d2", "paint-glass-rim": "bac9c7", "paint-bottle-glass": "28382c",
    "paint-wine": "50242d", "paint-beer": "aa6328", "paint-tea": "7d873f",
    "paint-cola": "201510", "paint-cola-edge": "512c19", "paint-ice": "bec9c6", "paint-coffee": "392822",
    "paint-syrup": "a7794b", "paint-syrup-light": "ba8856",
    "wine-foil": "4f333a", "wine-foil-top": "67454d", "wine-paper": "e4d3b1",
    "wine-border": "b3a27b", "wine-print": "725b44", "wine-seal": "936450",
    "foam": "e8dac0", "foam-light": "f3eadb", "foam-brown": "c5a986",
    "tea-cup": "657c70", "tea-glaze": "a5b0a0", "tea-clay": "a18f79", "tea-rim": "566b64",
    "tea-leaf": "667447", "cola-bubble": "966844",
    "wine-cup-clay": "aa6148", "wine-cup-rim": "7e4838",
    "server-grip": "4e4640", "server-lid": "65574b", "server-metal": "9eaaa7",
}
STUFFS.update({name: (tuple(c / 255 for c in bytes.fromhex(value)), 0) for name, value in COLORS.items()})


def glaze(name, opacity, roughness):
    material = kit.stuff(name)
    bsdf = material.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Alpha"].default_value=opacity
    bsdf.inputs["Roughness"].default_value=roughness
    material.use_backface_culling=True
    if opacity<1:
        material.surface_render_method="BLENDED"
    material.diffuse_color=(*material.diffuse_color[:3],opacity)


def bottle():
    part = Part("wine-bottle")
    glaze("paint-bottle-glass", 0.98, 0.23)
    # The fairly square shoulders and long, narrow neck are those of a Bordeaux bottle.
    turn(part, [(0.018, 0.029), (0.056, 0.018), (0.088, 0.005), (0.103, 0.007),
                (0.111, 0.022), (0.115, 0.051), (0.115, 0.455), (0.114, 0.508),
                (0.108, 0.539), (0.094, 0.56), (0.072, 0.576), (0.052, 0.585),
                (0.041, 0.603), (0.034, 0.625), (0.032, 0.653), (0.033, 0.826)],
         "paint-bottle-glass", 48)
    turn(part, [(0.033, 0.735), (0.037, 0.742), (0.038, 0.843), (0.042, 0.848),
                (0.042, 0.865), (0.037, 0.870), (0.008, 0.870)], "wine-foil", 36)
    turn(part, [(0.038, 0.846), (0.043, 0.851), (0.043, 0.856), (0.041, 0.861)],
         "wine-foil-top", 36, low=False, high=False)

    def ink_patch(lo, hi, bottom, top, color, radius):
        points = [(radius*sin(lo+(hi-lo)*i/20), -radius*cos(lo+(hi-lo)*i/20), z)
                  for z in (bottom, top) for i in range(21)]
        part.add(points, [(i, i+1, 22+i, 21+i) for i in range(20)], color)

    ink_patch(-0.93, 0.93, 0.176, 0.424, "wine-paper", 0.1160)
    for z in (0.188, 0.403):
        ink_patch(-0.83, 0.83, z, z+0.0038, "wine-border", 0.1174)
    for edge in (-0.83, 0.81):
        ink_patch(edge, edge+0.028, 0.188, 0.407, "wine-border", 0.1174)
    # Small fictional vineyard engraving built directly on the curve of the label.
    for j in range(5):
        track = []
        for i in range(22):
            a = -0.55 + 1.10*i/21
            z = 0.291+j*0.004 + 0.010*cos(3*a+j*0.13) + 0.005*sin(13*a-j*0.32)
            track.append((0.1183*sin(a), -0.1183*cos(a), z))
        part.add(*tube(track, 0.0012, 5), "wine-print")
    for span, z in ((0.53,0.265),(0.36,0.247),(0.20,0.211)):
        ink_patch(-span,span,z,z+0.0044,"wine-print",0.1181)
    oval(part,(0,-0.1168,0.365),(0.025,0.002,0.022),"wine-seal",20,6)
    oval(part,(0,-0.1183,0.365),(0.014,0.002,0.011),"wine-paper",16,5)
    return part


def wine():
    part=Part("wine-glass")
    glaze("paint-clear-glass",0.25,0.10)
    glaze("paint-wine",0.86,0.18)
    outer=[(0.015,0.004),(0.075,0.005),(0.119,0.010),(0.134,0.016),(0.135,0.025),
           (0.118,0.033),(0.066,0.035),(0.023,0.038),(0.014,0.059),(0.011,0.209),
           (0.019,0.240),(0.047,0.257),(0.079,0.274),(0.112,0.307),(0.134,0.350),
           (0.143,0.396),(0.144,0.442),(0.137,0.485),(0.121,0.533),(0.119,0.552)]
    inner=[(0.116,0.553),(0.112,0.550),(0.114,0.530),(0.129,0.480),(0.137,0.437),
           (0.135,0.397),(0.127,0.354),(0.106,0.311),(0.074,0.280),(0.038,0.264),(0.004,0.262)]
    turn(part,[*outer,*inner],"paint-clear-glass",42)
    turn(part,[(0.009,0.266),(0.036,0.268),(0.070,0.282),(0.103,0.312),(0.125,0.353),
               (0.132,0.383),(0.134,0.399),(0.128,0.398),(0.009,0.395)],"paint-wine",42)
    return part


def beer():
    part=Part("beer-mug")
    glaze("paint-clear-glass",0.29,0.12)
    glaze("paint-beer",0.93,0.22)
    sides=40
    rows=[(0.125,0.005),(0.146,0.013),(0.153,0.027),(0.153,0.064),(0.146,0.083),
          (0.145,0.137),(0.147,0.244),(0.151,0.361),(0.154,0.392),(0.153,0.408),
          (0.147,0.413),(0.137,0.409),(0.136,0.395),(0.137,0.364),(0.134,0.249),
          (0.132,0.129),(0.129,0.067),(0.102,0.051),(0.007,0.050)]
    turn(part,rows,"paint-clear-glass",sides)
    path=curve([(0.133,0,0.327),(0.209,0,0.334),(0.255,0,0.283),(0.263,0,0.211),
                (0.232,0,0.146),(0.184,0,0.128),(0.139,0,0.137)],4)
    part.add(*tube(path,0.025,12),"paint-clear-glass")
    turn(part,[(0.007,0.054),(0.106,0.057),(0.123,0.067),(0.130,0.134),(0.131,0.243),
               (0.136,0.336),(0.129,0.351),(0.007,0.35)],"paint-beer",sides)
    loops=[]
    for row,(r,z) in enumerate(((0.126,0.326),(0.134,0.342),(0.136,0.373),(0.132,0.397),
                                (0.106,0.409),(0.068,0.412),(0.007,0.415))):
        loops.append([(r*cos(a),r*sin(a),z+(0.004+row*0.0008)*sin(9*a+row*0.8)*r/0.136)
                      for a in (tau*k/sides for k in range(sides))])
    colored_rings(part,loops,lambda row,k:"foam-brown" if row==0 and k%7==0 else "foam-light" if row>2 else "foam")
    rng=Random(61)
    for i in range(57):
        a=i*2.399963
        if i<33:
            z=0.090+rng.random()*0.236
            r=rng.uniform(0.108,0.132)
            dot=rng.uniform(0.0015,0.004)
        else:
            z=0.397+rng.random()*0.017
            r=0.129*sqrt((i-32)/25)
            dot=rng.uniform(0.003,0.008)
        oval(part,(r*cos(a),r*sin(a),z),(dot,dot,dot),"foam-light" if i%3 else "foam-brown",6,3)
    return part


def tea():
    part=Part("tea")
    glaze("paint-tea",1,0.18)
    turn(part,[(0.11,0.004),(0.12,0.018),(0.178,0.033),(0.187,0.048),(0.18,0.059),
               (0.134,0.053),(0.10,0.034),(0.01,0.033)],"tea-glaze",34)
    profile = PROFILES["tea"]["wall"]
    loops=[[(r*cos(a)*(1+0.015*sin(8*a)),r*sin(a)*(1+0.015*sin(8*a)),z+0.003*r*sin(4*a)/0.12)
            for a in (tau*k/42 for k in range(42))] for r,z in profile]
    colored_rings(part,loops,lambda row,k:"tea-clay" if row<3 else "tea-rim" if row in (6,7,8)
                  else "tea-glaze" if row>=9 or row==4 or (k+row)%17==0 else "tea-cup")
    turn(part,[(0.1,0.208),(0.095,0.207),(0.079,0.204),(0.005,0.204)],"paint-tea",36,low=False)
    for k in range(6):
        x=-0.02+0.008*k
        oval(part,(x,0.036+0.004*sin(k),0.205),(0.0048,0.0029,0.0007),"tea-leaf",5,3)
    return part


def wine_cup():
    part = Part("wine-cup")
    vessel = PROFILES["wine"]
    angles = [i * tau / 40 for i in range(40)]
    loops = [[(r * cos(a), r * sin(a), z) for a in angles] for r, z in vessel["wall"]]
    colored_rings(part, loops, lambda row, _: "wine-cup-rim" if 8 <= row < 12 else "wine-cup-clay")
    r, z = vessel["liquid"]
    glaze("paint-wine", 1, 0.16)
    turn(part, [(r, z+0.0015), (r*0.93, z), (0.003, z)], "paint-wine", 40, low=False)
    for p in part.places:
        p *= vessel["scale"]
    return part


def cola():
    part=Part("cola")
    glaze("paint-clear-glass",0.085,0.12)
    glaze("paint-glass-rim",0.25,0.13)
    glaze("paint-cola",0.985,0.17)
    glaze("paint-cola-edge",0.97,0.17)
    glaze("paint-ice",0.48,0.17)
    sides=40
    glass = [(0.101,0.003),(0.119,0.015),(0.122,0.045),(0.113,0.066),(0.109,0.127),(0.116,0.218),
             (0.137,0.337),(0.141,0.362),(0.141,0.407),(0.138,0.415),(0.130,0.415),
             (0.127,0.405),(0.129,0.361),(0.127,0.337),(0.106,0.219),(0.097,0.126),
             (0.098,0.069),(0.079,0.053),(0.008,0.051)]
    walls = [[(r*cos(k*tau/sides),r*sin(k*tau/sides),z) for k in range(sides)] for r,z in glass]
    colored_rings(part,walls,lambda row,_:"paint-glass-rim" if row in (0,1,8,9,10) else "paint-clear-glass")
    profile = [(0.086,0.055),(0.097,0.069),(0.097,0.111),(0.104,0.215),(0.125,0.337),
               (0.128,0.352),(0.123,0.354),(0.110,0.353),(0.007,0.353)]
    loops = [[(r*cos(k*tau/sides),r*sin(k*tau/sides),z) for k in range(sides)] for r,z in profile]
    colored_rings(part,loops,lambda row,_:"paint-cola-edge" if row in (5,6) else "paint-cola")
    rng=Random(32)
    for i,(x,y,z) in enumerate(((-0.062,-0.027,0.348),(0.033,-0.056,0.358),(0.062,0.029,0.356),
                                (-0.007,0.061,0.348),(-0.061,0.046,0.341))):
        size = 0.063 + rng.uniform(-0.008,0.009)
        part.add(*block((size,size,size*0.85),(0,0,0),0.008),"paint-ice",
                 move(x,y,z) @ turned(i*31) @ turned(rng.uniform(-25,25),"X"))
    for i in range(70):
        a=i*2.399963
        if i<36:
            z=0.103+rng.random()*0.242
            r=0.096+(z-0.103)*0.118
        else:
            z=0.353+rng.uniform(0.001,0.005)
            r=0.122*sqrt((i-35)/35)
        q=rng.uniform(0.0014,0.0035)
        oval(part,(r*cos(a),r*sin(a),z),(q,q,q),"cola-bubble",5,3)
    return part


def shot():
    part=Part("shot-glass")
    glaze("paint-clear-glass",0.36,0.09)
    rows=[(0.093,0.002),(0.113,0.01),(0.118,0.027),(0.121,0.057),(0.124,0.103),(0.138,0.214),
          (0.143,0.248),(0.142,0.26),(0.132,0.262),(0.128,0.254),(0.130,0.237),(0.122,0.209),
          (0.108,0.10),(0.097,0.061),(0.081,0.049),(0.007,0.047)]
    sides=32
    loops=[]
    for i,(r,z) in enumerate(rows):
        loops.append([(r * (1-(0.038 if i<6 else 0.012)*(k%4==2))*cos(k*tau/sides),
                       r * (1-(0.038 if i<6 else 0.012)*(k%4==2))*sin(k*tau/sides),z) for k in range(sides)])
    colored_rings(part,loops,lambda *_:"paint-clear-glass")
    return part


def server():
    part=Part("coffee-server")
    glaze("paint-clear-glass",0.24,0.12)
    glaze("paint-coffee",0.91,0.23)
    profile=[(0.123,0.003),(0.154,0.006),(0.178,0.017),(0.188,0.049),(0.185,0.091),
             (0.168,0.147),(0.153,0.207),(0.146,0.270),(0.152,0.314),(0.160,0.339),(0.156,0.348),
             (0.146,0.345),(0.140,0.327),(0.137,0.306),(0.136,0.268),(0.145,0.207),
             (0.159,0.146),(0.173,0.090),(0.175,0.047),(0.156,0.024),(0.009,0.021)]
    loops=[]
    sides=44
    for row,(r,z) in enumerate(profile):
        loop=[]
        for k in range(sides):
            a=k*tau/sides
            spout=max(0,-cos(a))**18
            nudge=spout*0.085*max(0,(z-0.265)/0.083)
            loop.append((r*cos(a)-nudge,r*sin(a),z+spout*nudge*0.34))
        loops.append(loop)
    colored_rings(part,loops,lambda *_:"paint-clear-glass")
    turn(part,[(0.021,0.022),(0.151,0.024),(0.172,0.047),(0.172,0.092),(0.156,0.149),
               (0.148,0.177),(0.141,0.174),(0.009,0.172)],"paint-coffee",40)
    turn(part,[(0.143,0.337),(0.153,0.344),(0.146,0.365),(0.128,0.375),(0.045,0.380),
               (0.043,0.392),(0.031,0.408),(0.017,0.410)],"server-lid",38)
    path=curve([(0.134,0,0.288),(0.205,0,0.295),(0.255,0,0.262),(0.262,0,0.195),
                (0.238,0,0.138),(0.201,0,0.111),(0.168,0,0.111)],4)
    part.add(*tube(path,[0.027+0.006*sin(i*3.14159/(len(path)-1)) for i in range(len(path))],12),"server-grip")
    for i,(r,z) in enumerate(((0.174,0.095),(0.163,0.135),(0.153,0.178),(0.148,0.219))):
        part.add(*tube([(r*sin(a),-r*cos(a),z) for a in (-0.36+k*(0.72 if i%2==0 else 0.50)/8 for k in range(9))],
                       0.0025,5),"server-metal")
    return part

