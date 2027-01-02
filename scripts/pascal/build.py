"""Tabletop models. Z up, the viewer at -Y. Run through make.ts."""
import os
import sys
from math import cos, pi, sin
from random import Random

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../stage-props"))
import kit
from kit import Part, ball, block, lathe, rings, tube
from measuring import move, turned

colors = {
    "abyss": "152e3a", "slate": "304b57", "sea": "326471", "wave": "609ba2",
    "glass": "86c5c7", "gleam": "ecf9ee", "quicksilver": "bfd5e3", "night": "192831",
    "ochre": "ad6a36", "sand": "e7b865", "honey": "ffdf94", "wax": "b44536",
    "clay": "c56843", "roof": "913e32", "basalt": "536068", "path": "fbe0a5",
    "grass": "96a46b", "fern": "617f58", "fir": "305b50", "moss": "c1bc79",
    "plaster": "f0d3a5", "grain": "be9572", "wood": "694337", "umber": "412f2b",
    "cloak": "563e34", "fold": "795343", "hair": "a59a87", "skin": "cb9470",
    "shade": "83a9ba", "mist": "b5cdd3", "cloud": "e1e2d9", "foam": "fff2d8",
}
kit.STUFFS.update({k: (tuple(c / 255 for c in bytes.fromhex(v)), 0) for k, v in colors.items()})


def box(p, at, size, paint, bevel=0):
    p.add(*block(size, at, bevel), paint)


def round_at(p, at, profile, paint, sides=12):
    p.add(*lathe(profile, sides), paint, move(*at))


def finish(name, *parts):
    objects = [p.built(38) for p in parts]
    kit.opened(objects, far=.07, least=.69, steps=4)
    kit.mixed(objects)
    kit.told(name, objects, name)


def tubes():
    """Shared basin. The cutaway exposes both columns. The pool is the zero for all heights."""
    base = Part("basin")
    round_at(base, (0,0,0), [(.32,0),(.32,.035),(.29,.054),(.26,.056)], "wood", 16)
    round_at(base, (0,0,0), [(.31,.025),(.317,.034),(.31,.042)], "sand", 16)
    round_at(base, (0,0,0), [(.17,.056),(.18,.074),(.24,.099),(.266,.165),
                              (.264,.186),(.246,.19),(.236,.145),(.17,.089)], "sea", 16)
    round_at(base, (0,0,0), [(.265,.164),(.267,.17),(.265,.18)], "sand", 16)
    round_at(base, (0,0,0), [(.231,.13),(.246,.18)], "quicksilver", 16)
    for x in [-.23,.23]:
        box(base,(x,.116,.804),(.033,.041,1.512),"wood")
        for z in [.25,1.41,1.53]:
            box(base,(x,.116,z),(.046,.055,.043),"ochre")
        round_at(base,(x,.116,1.56),[(.015,0),(.024,.018),(.009,.044)],"sand",8)
    for z in [.25,1.41]:
        box(base,(0,.116,z),(.46,.04,.03),"grain")
    for i in range(25):
        box(base,(0,.08,.18+.05*i),(.069 if i%2 == 0 else .041,.012,.006),"honey")
    box(base,(0,.1,.78),(.076,.023,1.30),"slate")
    parts = [base]
    for sign, side in [(-1,"left"),(1,"right")]:
        glass, column = Part(side), Part(side+"Hg")
        x = sign*.112
        # A dark back and two glass edges instead of a second, opaque front wall.
        glass.add(*rings([[(x+r*cos(pi*i/10),r*sin(pi*i/10),z) for i in range(11)]
                         for r,z in [(.054,.121),(.054,1.365),(.049,1.39),(.028,1.414),(.002,1.42)]]), "abyss")
        for s in [-1,1]:
            box(glass,(x+s*.052,-.005,.761),(.009,.014,1.264),"glass")
            box(glass,(x+s*.054,-.013,.765),(.002,.002,1.242),"gleam")
        glass.add(*tube([(x+.052*cos(pi*i/10),-.004,1.378+.042*sin(pi*i/10)) for i in range(11)],.005),"glass")
        for z in [.25,1.41]:
            box(glass,(x,.076,z),(.019,.064,.024),"sand")
        round_at(column, (x,0,.18), [(.043,-.04),(.043,.702),(.04,.708),(.024,.711)], "quicksilver", 12)
        box(column,(x-.021,-.039,.53),(.008,.004,.701),"gleam")
        parts.extend([glass, column])
    mark = Part("mark")
    box(mark,(-.112,-.057,.891),(.128,.006,.009),"wax")
    box(mark,(-.181,-.057,.891),(.016,.009,.022),"clay")
    finish("tubes",*parts,mark)


def church(p, x,y,z, s):
    def b(a,h,w,d,c,paint):
        box(p,(x+s*a,y,z+s*h),(s*w,s*d,s*c),paint)
    b(0,.14,.52,.30,.28,"plaster")
    for side in [-1,1]:
        p.add(*block((.587*s,.24*s,.032*s)),"clay" if side<0 else "roof",
              move(x,y+.098*s*side,z+.34*s) @ turned(-side*33,"X"))
    b(-.18,.268,.14,.16,.52,"grain")
    p.add(*lathe([(.137*s,0),(.01*s,.181*s)],4),"slate",move(x-.18*s,y,z+.526*s)@turned(45))
    b(-.18,.737,.014,.014,.134,"wood")
    b(-.18,.76,.081,.013,.014,"wood")
    for a in [-.18,0,.16]:
        box(p,(x+a*s,y-.15*s,z+.125*s),(.062*s,.008*s,.158*s),"umber")


def fir(p,x,y,z,s):
    round_at(p,(x,y,z),[(s*.083,0),(s*.063,.5*s)],"wood",5)
    for d,r,c in [(.22,.27,"fir"),(.46,.229,"fern")]:
        round_at(p,(x,y,z),[(r*s,d*s),(.009*s,(d+.58)*s)],c,6)


def puy():
    p = Part("hill")
    rng = Random(1648)
    # Rings of basalt, meadows and a broad, rounded summit. Left terrace for the town.
    layers = [(0,1.59,.87,0),(.073,1.65,.91,0),(.19,1.65,.91,0),(.21,1.63,.89,0),
              (.248,1.56,.83,0),(.33,1.12,.76,.14),(.528,.83,.63,.31),
              (.732,.58,.56,.48),(.985,.447,.411,.535),(1.13,.351,.316,.556),
              (1.205,.249,.216,.56)]
    n = 24
    loops = []
    for k,(z,w,d,x) in enumerate(layers):
        loop = []
        for i in range(n):
            a = 2*pi*i/n
            dr = rng.uniform(-.09,.09) if 4<k<10 else 0
            loop.append((x+w*cos(a)*(1+dr),d*sin(a)*(1+dr),z+dr*.38))
        loops.append(loop)
    for k,color in enumerate(["abyss","slate","sand","fir","fern","grass","fern","grass","fern","grass"]):
        p.add(*rings(loops[k:k+2],k==0,k==9),color)
    church(p,.56,0,1.205,.52)
    church(p,-1.15,.038,.25,.55)
    for x,y in [(-1.34,-.21),(-.98,-.32),(-1.15,.312)]:
        box(p,(x,y,.31),(.21,.146,.144),"plaster")
        box(p,(x,y,.393),(.23,.16,.047),"clay")
    for x,y,z in [(-1.407,.18,.24),(-.761,-.34,.268),(-.56,-.526,.267),(-.62,.48,.259),
                  (1.27,.02,.27),(1.34,-.2,.247),(1.14,-.44,.242),(-.56,.12,.332),(-.27,-.21,.401)]:
        fir(p,x,y,z,rng.uniform(.196,.32))
    finish("puy",p)


def cloister():
    p = Part("arcade")
    box(p,(0,0,.052),(2.88,1.44,.104),"slate",.027)
    box(p,(0,0,.113),(2.83,1.40,.032),"sand")
    box(p,(0,0,.149),(2.8,1.36,.049),"grain")
    box(p,(0,.36,.19),(2.8,.425,.045),"plaster")
    for i in range(4):
        x = -.975+i*.65
        box(p,(x,.355,.548),(.611,.102,.672),"umber")
        for j in range(9):
            angle = 10+20*j
            p.add(*block((.126,.224,.112)), "plaster" if j%2 else "grain",
                  move(x,.307,.743) @ turned(-angle,"Y") @ move(.326))
    for i in range(5):
        x = -1.3+i*.65
        round_at(p,(x,.298,.204),[(.089,0),(.089,.059),(.059,.076),(.05,.459),(.082,.47),(.082,.538)],"plaster",8)
    box(p,(0,.337,1.124),(2.78,.34,.099),"grain")
    p.add(*block((2.84,.698,.077)),"roof",move(0,.349,1.233)@turned(17,"X"))
    for i in range(16):
        x = -1.37+i*.183
        p.add(*tube([(x,.019,1.164),(x,.68,1.362)],.032,4),"clay")
    for i in range(3):
        fir(p,-1.04+.182*i,-.12,.17,.85-.17*i)
    # A small carved figure faces the apparatus. No invented likeness.
    x,y=.765,-.16
    round_at(p,(x,y,.172),[(.155,0),(.128,.074),(.091,.398),(.124,.539),(.08,.594)],"cloak")
    round_at(p,(x,y,.548),[(.099,0),(.099,.021)],"grain")
    round_at(p,(x,y,.661),[(.163,0),(.166,.049),(.091,.133)],"fold")
    p.add(*ball(.09,(x,y,.84),(.92,.92,1.15)),"skin")
    round_at(p,(x,y,.834),[(.088,0),(.088,.058),(.062,.088)],"hair")
    p.add(*tube([(x-.105,y,.69),(x-.135,y-.061,.572),(x-.218,y-.08,.61)],[.06,.074,.066]),"fold")
    p.add(*ball(.038,(x-.22,y-.08,.61)),"skin")
    p.add(*ball(.018,(x-.08,y-.015,.829)),"skin")
    box(p,(-.036,-.167,.491),(.785,.45,.049),"wood",.008)
    for a in [-.34,.268]:
        for b in [-.308,-.037]:
            box(p,(a,b,.322),(.056,.056,.302),"wood")
    finish("cloister",p)


def letter():
    p=Part("paper")
    # A sheet folded in thirds. Broken ink strokes stand for writing, never a facsimile.
    box(p,(-.018,.013,.028),(1.25,.868,.056),"wood",.012)
    box(p,(0,0,.06),(1.22,.845,.026),"grain")
    box(p,(0,0,.075),(1.194,.82,.01),"plaster")
    for y in [-.136,.136]:
        box(p,(0,y,.081),(1.19,.005,.002),"grain")
    rng=Random(22)
    for i in range(10):
        a=-.465 if i<9 else .069
        end=[-.08,.347,.365,.258,.341,.171,.318,.358,.29,.297][i]
        while a<end:
            w=min(end-a,rng.uniform(.05,.18))
            box(p,(a+w/2,.329-i*.07,.082),(w,.014 if i else .022,.002),"slate")
            a+=w+.027
    round_at(p,(-.425,-.289,.081),[(.087,0),(.098,.018),(.079,.038)],"wax",16)
    round_at(p,(-.425,-.289,.12),[(.057,0),(.053,.008)],"roof",10)
    for i in [-1,1]:
        box(p,(-.425+i*.018,-.289,.129),(.008,.071,.003),"clay")
    q=Part("quill")
    def shaft(t):
        return (.308+.35*t,.62*t-.272,.092+.39*t+.085*t*t)
    q.add(*tube([shaft(i/8) for i in range(9)],[.004,.014,.014,.013,.012,.011,.009,.006,.003]),"ochre")
    for side in [-1,1]:
        for i in range(10):
            t=.23+.07*i
            def tip(t):
                x,y,z=shaft(t)
                r=sin((t-.23)*pi/.71)*(.089 if side>0 else .067)
                return x+side*r,y-side*r*.25,z+r*.11
            q.add([shaft(t-.085),shaft(t-.015),tip(t+.07),tip(t+.004)],[(0,1,2,3)],"foam" if side<0 else "sand")
    finish("letter",p,q)


def storm():
    p = Part("spiral")
    # Seen from over the ocean. Each of the rain bands winds inwards to a clear eye.
    rng=Random(8)
    for j in range(4):
        band=[]
        for i in range(34):
            t = i/33
            a = j*pi/2-4.6*t
            r = .153+.936*t**1.54
            w = (.094+.094*sin(t*4.1))*(1-.94*t**6)*rng.uniform(.89,1.16)
            z = .126*(1-t)+.017+rng.uniform(-.016,.016)
            band.append([((r+w*cos(b))*cos(a),(r+w*cos(b))*sin(a),z+w*(.42+.48*sin(b)))
                         for b in [k*pi/3 for k in range(6)]])
        p.add(*rings(band),["mist","cloud","shade","mist"][j])
        for i in range(12):
            x,y,z=band[2+i*2][1]
            w = (.098 + .02*sin(i*.38))*rng.uniform(.71,1.17)
            p.add(*ball(w,(x,y,z-.02),(1.23,1.18,.65),6,4),"foam" if j%2 else "cloud")
    finish("storm",p)


def reeds():
    p=Part("pond")
    round_at(p,(0,0,0),[(.58,0),(.61,.043),(.603,.068)],"sea",28)
    for ri in [.18,.254,.37,.55]:
        p.add(*lathe([(ri,.069),(ri+.012,.069)],28,False,False),"wave")
    for x,y,r in [(-.398,.196,.119),(-.399,-.033,.126),(.27,.339,.095),(.39,.11,.087)]:
        p.add(*ball(r,(x,y,.07),(1,1,.36)),"basalt")
    stems=Part("stems")
    rng=Random(12)
    for x,y,h,bend in [(-.18,.14,1.054,-.19),(.023,0,1.54,.125),(.286,.05,1.18,.17),(-.029,-.209,.775,-.25)]:
        def pos(t):
            return x+bend*t*t, y, .064+h*t
        stems.add(*tube([pos(i/6) for i in range(7)],[.014,.013,.012,.011,.009,.008,.006]),"moss")
        for i in range(5):
            t=.166+.114*i
            d=(-1)**i*rng.uniform(.22,.385)
            a,b,c=pos(t)
            mid=(a+d*.46,b,c+.167)
            stems.add([(a,b,c),(mid[0],b-.026,mid[2]-.017),(mid[0],b,mid[2]+.034),
                       (mid[0],b+.028,mid[2]),(a+d,b-.025,c+.08+i*.036)],
                       [(0,1,2),(0,2,3),(1,4,2),(2,4,3)],"grass" if i%2 else "fern")
        # Loose, branched panicles, with a lighter rim.
        for i in range(8):
            a,b,c=pos(.82+.02*i)
            d=.082*(1-i*.066)*(-1)**i
            stems.add(*tube([(a,b,c),(a+d*.77,b+.019*cos(i),c+.091),
                             (a+d+bend*.28,b+.02*sin(i),c+.159)],[.004,.024,.003],4),
                      ["sand","grain","honey"][i%3])
    finish("reeds",p,stems)


def party():
    """Périer and the five named companions. Token figures, not portraits."""
    p = Part("company")
    # Position the back edge against the front of the arcade.
    box(p,(0,0,.052),(2.88,.94,.104),"slate",.012)
    box(p,(0,.02,.113),(2.83,.94,.032),"sand")
    box(p,(0,.04,.149),(2.8,.94,.049),"grain")
    for i, (s, coat, trim) in enumerate([(.94,"cloak","fold"),(1.03,"night","slate"),
                (1.08,"sea","slate"),(.96,"roof","clay"),(1.01,"slate","night"),(.92,"wood","umber")]):
        first = len(p.places)
        x,y=0,0
        def pose(z):
            return (x,y,.105+z*s)
        for d in [-1,1]:
            box(p,(x+.061*d,y-.028,.125),(.076,.139,.04),"umber")
            if i>=2:
                round_at(p,(x+d*.061,y,.14),[(.034,0),(.031,.143),(.054,.198),(.065,.307)],"umber",6)
        skirt = .035 if i<2 else .24
        round_at(p,pose(0),[(.159,skirt*s),(.092,.406*s),(.129,.553*s),(.074,.6*s)],coat,9)
        for d in [-1,1]:
            p.add(*tube([(x+.106*d,y,.105+.534*s),(x+.145*d,y-.025,.105+.425*s),
                         (x+.115*d,y-.097,.105+.348*s)],[.055,.048,.043],6),trim)
            p.add(*ball(.035,(x+.111*d,y-.104,.105+.32*s),n=6,m=3),"skin")
        round_at(p,pose(.544),[(.142,0),(.065,.061)],"plaster" if i else "fold",9)
        p.add(*ball(.091,pose(.687),(.96,.95,1.1),8,5),"skin")
        round_at(p,pose(.702),[(.096,0),(.084,.059),(.04,.085)],"hair" if i in (1,4) else "umber",8)
        if i in (2,3,5):
            round_at(p,pose(.741),[(.159,0),(.157,.013),(.091,.019),(.084,.101)],trim,10)
            round_at(p,pose(.766),[(.093,0),(.093,.021)],"ochre",10)
        edge = min(i, 5-i)
        side = -1 if i<3 else 1
        orient = move(side*(1.19-.415*edge),.204-.179*edge,.068) @ turned(-side*(109+edge*23))
        for j in range(first,len(p.places)):
            p.places[j] = orient @ p.places[j]
    finish("party",p)


models = {f.__name__: f for f in (tubes,puy,cloister,letter,storm,reeds,party)}
for name in sys.argv[sys.argv.index("--")+2:]:
    kit.fresh()
    models[name]()
