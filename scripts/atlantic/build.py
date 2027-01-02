"""Miniatures for the 1865 cable. Metres on the model table. Z up."""
import os
import sys
from math import cos, sin, tau
from mathutils import Matrix

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../stage-props"))
import kit
from kit import Part, block, lathe, tube, rings

paint = {
    "soot": "25303a", "coal": "17212a", "iron": "506575", "steel": "95b0b6",
    "bright": "d7e1d9", "ivory": "f1e2be", "wax": "f7d79b", "flame": "fff2c0",
    "brass": "d89e51", "bronze": "94603a", "copper": "dd7844", "wire": "f6a664",
    "cedar": "965337", "wood": "673c2b", "tar": "3a3430", "deck": "c49b6b",
    "cord": "ac8457", "rust": "aa493a", "brick": "83392c",
    "glass": "addbd8", "ink": "433735",
}
kit.STUFFS.update({name: (tuple(v / 255 for v in bytes.fromhex(color)), 0)
                   for name, color in paint.items()})


def finish(name, *parts):
    made = [part.built(36) for part in parts]
    kit.opened(made, far=.05, least=.68, steps=5)
    kit.mixed(made)
    kit.told(name, made, name)


def box(p, at, size, color, bevel=0):
    p.add(*block(size, at, bevel), color)


def rod(p, path, radius, color, n=6):
    p.add(*tube(path, radius, n), color)


def ring(p, at, radius, width, color, n=16):
    x, y, z = at
    p.add(*tube([(x+radius*cos(tau*i/n), y, z+radius*sin(tau*i/n))
                 for i in range(n)], width, 6, True), color)


def turned(p, at, profile, color, n=16, axis="Z"):
    tr = Matrix.Translation(at)
    if axis != "Z":
        tr = tr @ Matrix.Rotation(tau/4, 4, axis)
    p.add(*lathe(profile, n), color, tr)


def grapnel():
    # The throat is at the origin. Four points, two on each side of the cable.
    p = Part("iron")
    turned(p,(0,0,0),[(.078,-.13),(.15,-.073),(.094,.046),(.057,.21),
                      (.052,1.05),(.082,1.10),(.075,1.17)],"steel",10)
    for i in range(4):
        a = (i+.5)*tau/4
        def arm(r, h):
            return (r*cos(a),r*sin(a),h)
        rod(p,[arm(r,h) for r,h in [(0,-.045),(.235,-.11),(.376,-.073),(.47,.06),(.475,.22)]],
            [.09,.07,.072,.057,.045],"steel",8)
        rod(p,[arm(.47,.156),arm(.469,.248),arm(.412,.397)],[.052,.086,.008],"bright")
    for z in [.11,.93,1.09]:
        turned(p,(0,0,z),[(.08,0),(.083,.023),(.08,.05)],"bronze",10)
    ring(p,(0,0,1.27),.136,.042,"steel")
    finish("grapnel",p)


def section():
    p = Part("armour")
    # Seven copper conductors and ten yarn-covered wires. Stagger the ends to expose the layers.
    for i in range(7):
        a = i*tau/6
        r = 0 if i == 6 else .099
        x = -1.59 if not r else -1.48
        y,z = r*cos(a),r*sin(a)
        rod(p,[(x,y,z),(-.43,y,z)],.049,"copper" if i%2 else "wire",10)
    for x,r,c in [(-.74,.289,"coal"),(-.358,.318,"tar"),(-.21,.413,"cord")]:
        turned(p,(x,0,0),[(r*.96,0),(r,.021),(r,1.38-x)],c,24,"Y")
    for i in range(10):
        a = tau*i/10
        def helix(x):
            return (x,.563*cos(a+x*.87),.563*sin(a+x*.87))
        rod(p,[helix(.19*j) for j in range(9)],.157,"deck" if i%2 else "cord",8)
        rod(p,[helix(-.084),helix(.04)],.064,"steel",8)
    finish("section",p)


def buoy():
    p = Part("float")
    for profile, color in [
        ([(.08,-.54),(.38,-.42),(.56,-.2),(.57,-.115)],"brick"),
        ([(.57,-.115),(.574,.094)],"ivory"),
        ([(.574,.094),(.47,.36),(.23,.48),(.1,.496)],"rust")]:
        turned(p,(0,0,0),profile,color,16)
    for i in range(6):
        a = tau*i/6
        rod(p,[(r*cos(a),r*sin(a),z) for r,z in [(.07,-.53),(.39,-.41),(.57,-.19),(.58,.1),(.48,.36),(.19,.49)]],.02,"soot")
    ring(p,(0,0,-.615),.106,.024,"iron")
    rod(p,[(0,0,.46),(0,0,1.29)],.033,"soot")
    box(p,(.205,0,1.148),(.411,.03,.265),"wax")
    box(p,(.3,0,1.148),(.075,.034,.265),"rust")
    finish("buoy",p)


def sheave():
    p, wheel = Part("support"),Part("wheel")
    box(p,(0,0,-.575),(1.4,.66,.14),"wood",.033)
    for y in [-.23,.23]:
        box(p,(0,y,-.35),(.19,.08,.56),"iron")
        for s in [-1,1]:
            rod(p,[(s*.54,y,-.53),(0,y,-.05)],.04,"steel")
    rod(p,[(0,-.323,0),(0,.323,0)],.107,"brass",10)
    for y in (-.094,.094):
        ring(wheel,(0,y,0),.441,.05,"brass",24)
    ring(wheel,(0,0,0),.399,.09,"bronze",24)
    for i in range(8):
        a = tau*i/8
        rod(wheel,[(0,0,0),(.4*cos(a),0,.4*sin(a))],.027,"bronze")
    finish("sheave",p,wheel)


def saw():
    p = Part("blade")
    box(p,(-.19,0,.08),(1.79,.042,.165),"steel",.012)
    for i in range(23):
        x = -1.074+i*.077
        p.add(*rings([[(x,y,0),(x+.015,y,-.062),(x+.077,y,0)] for y in (.018,-.018)]),"bright")
    rod(p,[(.616,0,-.029),(.738,0,.245),(1.02,0,.178),(1.06,0,-.128),(.73,0,-.12),(.616,0,-.029)],.073,"cedar",8)
    for x in (.655,.718):
        rod(p,[(x,-.081,.09),(x,.073,.09)],.027,"brass")
    finish("saw",p)


def lamp():
    p = Part("lamp")
    turned(p,(0,0,0),[(.38,0),(.4,.036),(.39,.1),(.18,.13),(.096,.22),(.084,.45),(.27,.51),
                      (.316,.62),(.26,.702),(.13,.74),(.14,.825)],"brass")
    for h, r in [(.115,.33),(.584,.326),(.749,.162),(1.243,.195)]:
        turned(p,(0,0,h),[(r,0),(r,.039)],"bronze")
    turned(p,(0,0,.79),[(.135,0),(.22,.123),(.233,.266),(.165,.423),(.147,.53)],"flame")
    turned(p,(0,0,1.28),[(.207,0),(.219,.043),(.104,.109),(.1,.216),(.136,.23)],"brass")
    for s in [-1,1]:
        rod(p,[(s*.12,0,.753),(s*.263,0,.897),(s*.26,0,1.133),(s*.155,0,1.29)],.018,"bronze")
    finish("lamp",p)


def meter():
    p, mirror = Part("coil"), Part("mirror")
    box(p,(0,0,-.759),(1.46,.93,.17),"wood",.042)
    box(p,(0,0,-.653),(1.38,.855,.052),"cedar")
    turned(p,(0,0,-.65),[(.34,0),(.27,.079),(.19,.13)],"brass")
    for i in range(8):
        ring(p,(0,0,0),.274+i*.036,.022,"copper" if i%2 else "bronze",18)
    for r in (.236,.561):
        ring(p,(0,0,0),r,.04,"brass",20)
    for s in (-1,1):
        turned(p,(s*.536,-.25,-.633),[(.068,0),(.042,.108),(.065,.114),(.064,.17)],"brass",8)
        rod(p,[(s*.457,0,-.528),(s*.457,0,.615)],.024,"iron")
    box(p,(0,0,.628),(1.006,.089,.06),"brass",.01)
    rod(p,[(0,0,.646),(0,0,.128)],.009,"ivory")
    rod(mirror,[(0,.027,0),(0,-.024,0)],.167,"bright",24)
    rod(mirror,[(0,-.025,0),(0,-.031,0)],.143,"glass",24)
    for s, c in [(-1,"rust"),(1,"iron")]:
        box(mirror,(s*.102,.051,0),(.204,.041,.061),c)
    finish("meter",p,mirror)


def scale():
    p = Part("scale")
    box(p,(0,0,0),(3.56,.17,.85),"wood",.04)
    box(p,(0,-.093,0),(3.37,.039,.67),"ivory",.012)
    for i in range(-25,26):
        h = .226 if i%5 == 0 else .107
        box(p,(i*.064,-.114,.321-h/2),(.02 if i%5 == 0 else .01,.008,h),"ink" if i else "rust")
    for x in [-1.3,1.3]:
        box(p,(x,0,-.61),(.123,.141,.477),"bronze")
        box(p,(x,0,-.876),(.51,.62,.096),"wood",.018)
    finish("scale",p)


def key():
    p, lever = Part("base"),Part("lever")
    box(p,(0,0,-.24),(1.92,1.02,.16),"wood",.035)
    box(p,(0,0,-.142),(1.85,.97,.058),"cedar",.016)
    for y in [-.27,.27]:
        box(p,(0,y,-.041),(.215,.097,.22),"brass",.018)
    rod(p,[(0,-.422,0),(0,.422,0)],.058,"steel",10)
    for x in [-.64,.64]:
        turned(p,(x,0,-.114),[(.108,0),(.113,.026),(.054,.043),(.046,.052)],"brass",12)
        turned(p,(x,.31,-.114),[(.077,0),(.06,.13),(.08,.14),(.08,.183)],"brass",8)
    box(lever,(0,0,0),(1.56,.118,.068),"brass",.012)
    turned(lever,(.67,0,.025),[(.059,0),(.052,.142),(.176,.168),(.18,.224),(.104,.258)],"soot")
    finish("key",p,lever)


for name in sys.argv[sys.argv.index("--")+2:]:
    kit.fresh()
    globals()[name]()
