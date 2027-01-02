"""卓上模型。正面は -Y、上は Z。台のあるものは底面が Z=0。他は中心が原点。"""
import os
import sys
from math import cos, pi, sin, tau
from random import Random

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../stage-props"))
import kit
from kit import Part, ball, block, lathe, rings, tube
from mathutils import Matrix, Vector

colors = {
    "gilt": "c19558", "rim": "ebc888", "bronze": "856040", "patina": "49736d",
    "iron": "304454", "ebony": "1a2934", "inlay": "81c1bb",
    "blue": "5e8091", "pale": "cce1d9", "slate": "4a5964",
    "sky": "82b6ca", "aqua": "76c2c9", "ice": "e5f8ee", "glassblue": "517692",
    "nut": "84543c", "wood": "583b32", "cream": "f1ddbb", "fold": "d8bd90",
    "maroon": "963b32", "wax": "c35c3e", "thread": "c3a477", "leaflet": "f5e7ce",
    "loop": "e76b50",
    "chalk": "f1ead4", "fire": "f3b951", "whitehot": "fff0b9",
    "ember": "a45b42", "lava": "785354", "ash": "4c4450", "land": "678177",
    "ore": "2f343c", "fault": "716046", "quartz": "c8ae8b", "pitch": "21232d",
    "silk": "ca6257", "hem": "9c4843",
}
kit.STUFFS.update({k: (tuple(c / 255 for c in bytes.fromhex(v)), 0) for k, v in colors.items()})


def lat(p, at, profile, color, n=16):
    p.add(*lathe(profile, n), color, Matrix.Translation(at))


def box(p, at, size, color, bevel=0, rot=0):
    p.add(*block(size, bevel=bevel), color, Matrix.Translation(at) @ Matrix.Rotation(rot, 4, "Z"))


def rod(p, a, b, r, color, n=8):
    p.add(*tube([a, b], r, n), color)


def finish(name, *parts, sharp=35):
    objects = [p.built(sharp) for p in parts]
    for ob in objects:
        if ob.name == "fire":
            ob.location.z = .98
        if ob.name == "flap":
            ob.location = (0,-.06,.525)
    # 編集用の原本では色ごとのマテリアルを保つ。配信用だけ頂点色にまとめる。
    kit.saved(name, objects, name)
    kit.opened(objects, far=.08, least=.68, steps=4)
    kit.mixed(objects)
    kit.exported(name)


def prominence():
    p = Part("prominence")
    # 縁を取り巻く細いガスの弧。目で追えるように高さを強調する。
    for a, width, high in ((.54, .15, .32), (.52, .105, .23), (.58, .067, .16),
                           (2.4, .09, .08), (4, .06, .14), (5.62, .12, .07)):
        line = []
        for i in range(17):
            u = i*pi/16
            b = a + width*cos(u)
            r = .978 + high*sin(u)
            line.append((r*cos(b), .02, r*sin(b)))
        p.add(*tube(line, [.009+.014*cos(i*pi/16)**2 for i in range(17)], 5), "loop")
    finish("prominence", p)


def pedestal(p, w, d):
    box(p, (0, 0, .05), (w, d, .10), "wood", .018)
    box(p, (0, 0, .105), (w-.05, d-.05, .035), "gilt", .006)
    box(p, (0, 0, .15), (w-.03, d-.03, .065), "nut", .01)
    box(p, (0, 0, .185), (w-.11, d-.11, .012), "patina")


def crystal(p, r, h, base):
    # Equilateral prism, its refracting edge towards the back.
    corners = [(cos(pi/2 + i*tau/3), sin(pi/2 + i*tau/3)) for i in range(3)]
    for a, b, lo, hi, color in ((.96, 1, 0, .035, "pale"), (1, 1, .035, .965, "sky"),
                                (1, .96, .965, 1, "ice")):
        vs, faces = rings([[(x*r*k, y*r*k, base + h*z) for x,y in corners] for k,z in ((a,lo),(b,hi))], lo==0, hi==1)
        for i, f in enumerate(faces):
            p.add([vs[j] for j in f], [tuple(range(len(f)))],
                  ["glassblue", "aqua", "sky"][i] if color=="sky" else color)
    for x,y in corners:
        rod(p, (x*r,y*r,base+.03*h), (x*r,y*r,base+.97*h), .012*r, "ice", 5)


def prism():
    p = Part("crystal")
    crystal(p, 1, .9, -.45)
    finish("prism", p)


def scope():
    p = Part("spectroscope")
    lat(p,(0,0,0),[(.46,.06),(.52,.12),(.51,.155),(.35,.22),(.16,.27),(.12,.39),(.12,.68)],"iron",12)
    for i in range(3):
        a = tau*i/3 + pi/2
        lat(p,(.37*cos(a),.37*sin(a),0),[(.078,0),(.08,.05),(.06,.09)],"bronze",8)
    for r,z,h in ((.52,.12,.022),(.17,.32,.07),(.14,.59,.04),(.53,.69,.07),(.48,.81,.03)):
        lat(p,(0,0,z),[(r,0),(r,h)],"gilt",12)
    lat(p,(0,0,.76),[(.5,0),(.5,.05)],"ebony",16)
    for i in range(24):
        a = i*tau/24
        box(p,(.455*cos(a),.455*sin(a),.815),(.068,.013,.008),"rim",rot=a)
    crystal(p,.34,.45,.84)
    # 二つの鏡筒の軸はプリズムで交わる。台から伸びる腕と支柱。
    for side in (-1,1):
        def axis(t,z=1.07):
            return (.866*t*side,-.5*t,z)
        rod(p,axis(.12,.66),axis(.97,.66),.06,"bronze")
        rod(p,axis(.91,.65),axis(.91,1.07),.063,"gilt")
        for a,b,r,mat in ((.41,1.38,.124,"gilt"),(.53,1.25,.129,"iron"),(.39,.46,.15,"rim"),
                          (.86,.96,.146,"bronze"),(1.31,1.42,.14,"rim"),(1.42,1.65,.086,"ebony"),
                          (1.52,1.55,.095,"gilt"),(1.65,1.72,.113,"bronze"),(1.72,1.73,.086,"ebony")):
            rod(p,axis(a),axis(b),r,mat,10)
        if side==1:
            rod(p,axis(1.73),axis(1.735),.061,"inlay",12)
        else:
            rod(p,axis(1.733,1.01),axis(1.733,1.13),.008,"pale",4)
    finish("scope", p)


def discharge():
    p = Part("stand")
    pedestal(p,1.04,.66)
    for x in (-.31,.31):
        lat(p,(x,.08,.19),[(.09,0),(.09,.06),(.052,.08),(.036,.11),(.036,1.45),(.069,1.49),(.054,1.55)],"gilt",12)
        for z in (.44,1.52):
            rod(p,(x,.08,z),(0,0,z),.03,"bronze")
            lat(p,(x,.08,z-.05),[(.062,0),(.062,.10)],"iron",10)
    for z in (.37,1.465):
        lat(p,(0,0,z),[(.115,0),(.115,.12)],"bronze",12)
        lat(p,(0,0,z+.044),[(.124,0),(.124,.03)],"rim",12)
    glass = Part("gas")
    lat(glass,(0,0,0),[(.088,.49),(.113,.54),(.113,.74),(.046,.81),(.046,1.14),(.113,1.21),(.113,1.41),(.088,1.465)],"ice",16)
    for x in (-.065,.065):
        for z in (.565,1.23):
            rod(glass,(x,-.093,z),(x,-.093,z+.155),.008,"pale",5)
    finish("tube",p,glass)


def flame():
    p = Part("burner")
    lat(p,(0,0,0),[(.38,0),(.4,.045),(.39,.10),(.16,.155),(.12,.21),(.12,.34)],"iron",20)
    lat(p,(0,0,0),[(.145,.31),(.145,.39),(.101,.41),(.101,.89),(.136,.91),(.136,.98)],"gilt")
    lat(p,(0,0,0),[(.11,.43),(.11,.55)],"bronze")
    for i in range(6):
        a=i*pi/3
        rod(p,(.101*cos(a),.101*sin(a),.49),(.115*cos(a),.115*sin(a),.49),.033,"ebony")
    rod(p,(0,0,.22),(.38,0,.22),.055,"bronze")
    rod(p,(.32,0,.22),(.42,0,.22),.066,"gilt")
    lat(p,(-.57,-.3,0),[(.19,0),(.32,.17),(.32,.205),(.28,.205),(.24,.13)],"sky",20)
    lat(p,(-.57,-.3,.13),[(.24,0),(.26,.05),(.04,.155)],"chalk")
    rng=Random(60)
    for i in range(16):
        a,r=rng.uniform(0,tau),rng.uniform(.02,.24)
        box(p,(-.57+cos(a)*r,-.3+sin(a)*r,.29-r*.37),(.045,.045,.043),"leaflet" if i%2 else "chalk",rot=a)
    f = Part("fire")
    for r,h,y,c in ((.145,.86,0,"fire"),(.09,.51,-.078,"whitehot")):
        f.add(*rings([[(r*s*cos(i*tau/12)+x,y+r*s*sin(i*tau/12),z*h) for i in range(12)]
                      for s,z,x in ((.5,0,0),(1,.24,0),(.8,.49,.022),(.43,.72,.01),(.025,1,-.045))]),c)
    finish("flame",p,f)


def volcano():
    p = Part("vesuvius")
    lat(p,(0,0,0),[(1.35,0),(1.38,.055),(1.35,.10)],"blue",32)
    rng=Random(1882)
    n=26
    base=[(a, rng.uniform(.87,1.09), rng.uniform(-.08,.08)) for a in [i*tau/n for i in range(n)]]
    prev=None
    for r,z,color in ((1.17,.09,None),(1.08,.16,"land"),(.7,.3,"patina"),(.44,.55,"slate"),
                      (.23,.83,"ash"),(.17,.84,"lava"),(.09,.67,"ember")):
        loop=[(cos(a)*r*j+.14*z, sin(a)*r*j*.93, z+k*min(1,z)) for a,j,k in base]
        if prev:
            p.add(*rings([prev,loop], False, r==.09), color)
        prev=loop
    finish("volcano",p,sharp=12)


def letter():
    p=Part("envelope")
    box(p,(0,.03,0),(1.72,.06,1.05),"fold",.012)
    for i in (-1,1):
        p.add([(0,-.035,-.34),(.86*i,-.035,.52),(.86*i,-.035,-.52)],[(0,1,2) if i<0 else (0,2,1)],"cream")
    p.add([(-.86,-.04,-.52),(.86,-.04,-.52),(0,-.04,.20)],[(0,1,2)],"leaflet")
    card=Part("paper")
    box(card,(0,-.015,0),(1.53,.013,.93),"leaflet")
    for i in range(6):
        box(card,(-.12 if i%3==0 else 0,-.024,.32-.118*i),(1.01 if i%3==0 else 1.25,.002,.019),"thread")
    # 封筒の口（上辺）を回転軸にする。
    flap=Part("flap")
    vs,fs=rings([[(x,y,z) for x,z in ((-.86,0),(0,-.67),(.86,0))] for y in (.01,-.01)])
    flap.add(vs,fs,"cream")
    for y,r,c in ((-.01,.124,"maroon"),(-.036,.085,"wax")):
        flap.add(*lathe([(r,0),(r,.028)],12),c,Matrix.Translation((0,y,-.63)) @ Matrix.Rotation(pi/2,4,"X"))
    finish("letter",p,flap,card)


def cleveite():
    p=Part("plinth")
    pedestal(p,1.72,1.23)
    box(p,(0,-.62,.094),(.75,.022,.126),"gilt",.008)
    for x in (-.313,.313):
        rod(p,(x,-.629,.098),(x,-.64,.098),.018,"bronze",8)
    mineral=Part("mineral")
    rng=Random(1895)
    # A dark mineral in a lighter matrix. Unequal fractures on each side of the specimen.
    for x,y,r,h,c in ((0,0,.62,.51,"ore"),(-.23,.035,.43,.88,"ore"),(.29,.02,.34,.68,"pitch"),
                      (-.02,-.29,.29,.51,"pitch"),(.38,-.26,.18,.35,"ore"),(-.46,-.26,.13,.28,"quartz")):
        n=8
        vs,fs=rings([[(x+cos(a)*s*r*rng.uniform(.81,1.1)+z*.12,y+sin(a)*s*r*.78,
                       .19+h*z*rng.uniform(.9,1.1)) for a in [tau*i/n+z*.23 for i in range(n)]]
                      for z,s in ((0,.83),(.35,1),(.81,.79),(1,.38))])
        for i,f in enumerate(fs):
            color = rng.choice([c,c,c,"fault","slate" if i>=n else "pitch"]) if i<3*n else c
            mineral.add([vs[k] for k in f],[tuple(range(len(f)))],color)
    for i in range(9):
        a=i*tau/9
        p.add(*ball(rng.uniform(.035,.084),(.64*cos(a),.49*sin(a),.22),n=5,m=3),
              rng.choice(["fault","quartz","pitch","ore"]))
    finish("cleveite",p,mineral,sharp=15)


def folio():
    # The two halves hinge about the top edge of the binding, along Y.
    leaves = []
    for sign, name in ((-1, "cover"), (1, "leaf")):
        p = Part(name)
        x = sign * .51
        box(p, (x,0,.024), (1.02,1.38,.048), "patina",.012)
        box(p,(x,0,.108),(.942,1.29,.123),"fold",.01)
        for i in range(4):
            box(p,(x,0,.063+i*.03),(.95,1.30,.01),"cream")
        box(p,(x,0,.176),(.96,1.302,.014),"leaflet",.004)
        for end in (-1,1):
            box(p,(sign*.96,.63*end,.028),(.118,.116,.049),"gilt",.006)
            box(p,(sign*.975,.59*end,.052),(.013,.124,.006),"rim")
            box(p,(x,.588*end,.184),(.81,.004,.002),"thread")
        for i in range(10):
            box(p,(x,-.45+i*.101,.184),(.8,.002,.001),"fold")
        box(p,(sign*.022,0,.11),(.043,1.32,.15),"nut",.01)
        leaves.append(p)
    finish("folio", *leaves)


def bookmark():
    p = Part("slip")
    box(p,(0,0,.006),(1,.119,.012),"cream",.002)
    for y in (-.052,.052):
        box(p,(0,y,.013),(.98,.003,.002),"gilt")
    box(p,(-.43,0,.013),(.012,.118,.002),"maroon")
    lat(p,(-.463,0,.013),[(.019,0),(.019,.004)],"bronze")
    rod(p,(-.463,0,.018),(-.56,.018,.018),.005,"silk")
    for i in range(-3,4):
        rod(p,(-.56,.018,.018),(-.629,.02+i*.009,.018),.005,"maroon")
    finish("bookmark",p)


def shutter():
    # Travels across the ray on a runner. Its plane is YZ and its handle clears both tubes.
    p=Part("baffle")
    box(p,(0,0,.026),(.19,.47,.052),"iron",.01)
    box(p,(0,0,.058),(.129,.39,.015),"gilt")
    box(p,(0,0,.58),(.041,.36,1.043),"ebony",.008)
    for side in (-1,1):
        box(p,(0,side*.18,.585),(.05,.014,1.036),"bronze")
        box(p,(.021*side,0,.863),(.005,.253,.014),"patina")
    for y in (-.13,.13):
        rod(p,(0,y,1.07),(0,y,1.23),.018,"gilt")
    rod(p,(0,-.165,1.23),(0,.165,1.23),.041,"wood",12)
    for y in (-.163,.163):
        rod(p,(0,y-.015,1.23),(0,y+.015,1.23),.043,"rim",12)
    finish("shutter",p)


def balloon():
    p=Part("balloon")
    lat(p,(0,0,0),[(.035,-.81),(.07,-.75),(.226,-.58),(.43,-.36),(.571,-.08),
                   (.59,.12),(.55,.33),(.45,.48),(.31,.60),(.16,.66),(.028,.679)],"silk",28)
    lat(p,(0,0,0),[(.08,-.89),(.029,-.81),(.046,-.8)],"hem",12)
    lat(p,(0,0,0),[(.051,-.818),(.051,-.793)],"thread",12)
    finish("balloon",p)


models = dict(folio=folio, bookmark=bookmark, shutter=shutter, prominence=prominence, scope=scope, prism=prism, tube=discharge, flame=flame,
              volcano=volcano, letter=letter, cleveite=cleveite, balloon=balloon)
for name in sys.argv[sys.argv.index("--")+2:]:
    kit.fresh()
    models[name]()
