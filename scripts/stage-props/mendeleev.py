"""Two missing names in the periodic table. Z up, the audience at -Y.
The cards and the element tiles travel between the very same centres. See modelled/mendeleev.ts."""
from math import cos, pi, sin

import kit
from kit import Part, ball, block, lathe, rings, rounded, tube
from measuring import FIGURES, arc, bar, disc, done, flat, fresh, move, smaller, stroke, turned


def start():
    fresh()
    kit.STUFFS.update({key: (rgb, 0.) for key, rgb in {
        "ink": (.12,.19,.24), "felt": (.12,.31,.32), "teal": (.21,.46,.46),
        "edge": (.55,.71,.65), "ivory": (.99,.94,.82), "paper": (.91,.83,.67),
        "ruby": (.73,.23,.23), "oxygen": (.82,.32,.24), "blush": (.99,.72,.55),
        "honey": (.97,.72,.34), "brass": (.75,.49,.24), "shine": (.97,.86,.56),
        "wood": (.40,.26,.20), "darkwood": (.26,.17,.16), "black": (.09,.09,.15),
        "silver": (.76,.83,.87), "lit": (.96,.98,.98), "steel": (.41,.54,.64),
        "slate": (.26,.34,.41), "water": (.33,.66,.78), "foam": (.78,.91,.92),
        "violet": (.75,.53,.99), "haze": (.31,.24,.49), "lilac": (.90,.82,1.),
    }.items()})
    return Part("still")


def box(p, pos, dims, c, bevel=0):
    p.add(*block(dims, pos, bevel), c)


def rod(p, a, b, radius, c):
    p.add(*tube([a, b], radius), c)


def rect(p, x, z, w, h, y, c, r=0):
    if r:
        flat(p, [(x+a, z+b) for a, b in rounded(w, h, r, 2)], y, c)
    else:
        flat(p, [(x-w/2,z-h/2),(x+w/2,z-h/2),(x+w/2,z+h/2),(x-w/2,z+h/2)], y, c)


# Strokes not already on the measuring boards. Lowercase letters are needed to distinguish the chemical symbols.
LETTERS = {
    **FIGURES,
    "4": [[(.49,0),(.49,1),(-.02,.31),(.65,.31)]],
    "6": [arc(.30,.31,.29,0,360,10),[(.01,.31),(.055,.61),(.19,.88),(.38,1),(.53,.97)]],
    "9": [arc(.30,.69,.29,0,360,10),[(.59,.69),(.54,.39),(.41,.12),(.22,0),(.07,.03)]],
    "A": [[(0,0),(.30,1),(.60,0)],[(.1,.35),(.5,.35)]],
    "M": [[(0,0),(0,1),(.30,.41),(.6,1),(.6,0)]],
    "P": [[(.03,0),(.03,1),(.40,1),(.57,.85),(.57,.65),(.40,.5),(.03,.5)]],
    "S": [arc(.3,.75,.25,33,270,7)+arc(.3,.25,.25,70,-150,7)],
    "G": [arc(.31,.5,.31,48,316,12),[(.53,.26),(.53,.47),(.31,.47)]],
    "Z": [[(0,1),(.6,1),(0,0),(.6,0)]],
    "K": [[(.05,0),(.05,1)],[(.57,1),(.05,.42)],[(.21,.60),(.58,0)]],
    "C": [arc(.32,.5,.31,52,308,11)],
    "R": [[(.05,0),(.05,1),(.38,1),(.55,.87),(.55,.66),(.38,.52),(.05,.52)],[(.30,.52),(.58,0)]],
    "b": [[(.06,1),(.06,0)],arc(.32,.31,.26,0,360,10)],
    "N": [[(.03,0),(.03,1),(.57,0),(.57,1)]],
    "a": [arc(.28,.31,.26,0,360,10),[(.54,.62),(.54,0)]],
    "d": [arc(.28,.31,.26,0,360,10),[(.54,1),(.54,0)]],
    "e": [[(.04,.32),(.56,.32)]+arc(.30,.32,.26,12,315,9)],
    "g": [arc(.28,.36,.25,0,360,10),[(.53,.63),(.53,.03),(.42,-.12),(.18,-.12),(.10,-.05)]],
    "h": [[(.06,0),(.06,1)],[(.06,.4),(.23,.60),(.45,.60),(.55,.49),(.55,0)]],
    "i": [[(.15,.62),(.15,0)],[(.15,.85),(.15,.98)]],
    "l": [[(.15,1),(.15,0)]],
    "n": [[(.06,0),(.06,.62)],[(.06,.4),(.23,.60),(.45,.60),(.55,.49),(.55,0)]],
    "s": [arc(.29,.46,.15,30,270,5)+arc(.29,.16,.15,65,-140,5)],
    "?": [arc(.29,.74,.26,173,-85,7)+[(.29,.25)],[(.29,.12),(.29,0)]],
    "-": [[(.02,.5),(.58,.5)]],
}
for round_ in "GC":
    LETTERS[round_][0] = [(x, .5+(z-.5)*1.56) for x, z in LETTERS[round_][0]]


def text(p, s, x, z, h, y, c="ink"):
    widths = [.39 if ch in "il." else .84 for ch in s]
    x -= (sum(widths)-.22)*h/2
    for ch, w in zip(s, widths):
        if ch == ".":
            disc(p, x+.075*h, z-.43*h, h*.09, y, c, 8)
        else:
            for line in LETTERS[ch]:
                at = [(x+a*h,z+(b-.5)*h) for a,b in line]
                # (A stroke grows thin on its way to a turn back, as in M and Z: a new one begins there.)
                cuts = [i for i in range(1,len(at)-1) if sum((at[i][k]-at[i-1][k])*(at[i+1][k]-at[i][k]) for k in (0,1)) < 0]
                for a,b in zip([0,*cuts], [*cuts,len(at)-1]):
                    stroke(p, at[a:b+1], h*.115, y, c)
        x += w*h


def frame(p, c="felt"):
    rect(p,0,1,3.6,2,0,"darkwood",.085)
    rect(p,0,1,3.54,1.94,-.004,"brass",.065)
    rect(p,0,1,3.51,1.91,-.008,c,.06)
    for x in (-1.685,1.685):
        for z in (.115,1.885):
            disc(p,x,z,.027,-.012,"honey",8)


def col(n):
    return (n-3.5)*.77


def card(p,n,top):
    x,z = col(n), 1.445 if top else .555
    c = "ruby" if top else "ink"
    rect(p,x,z-.022,.62,.80,-.019,"ink",.048)
    rect(p,x,z,.62,.80,-.023,"ivory",.048)
    text(p,str(n),x-.23,z+.296,.108,-.03,c)
    for i in range(n):
        if n < 4:
            dx, dz = 0, (.5-i/(n-1))*.46
        elif i == 4:
            dx, dz = 0, 0
        else:
            dx, dz = (i%2-.5)*.226, (.5-i//2)*.39-.035
        # One silhouette, reversed for spades, which also have a stem.
        u,v=x+dx,z+dz
        points = [(0,-.088),(.083,.008),(.08,.055),(.052,.079),(.018,.069),(0,.045),
                  (-.018,.069),(-.052,.079),(-.08,.055),(-.083,.008)]
        if not top:
            points = [(-a,-b) for a,b in points]
            flat(p,[(u-.04,v-.094),(u+.04,v-.094),(u,v+.005)],-.031,c)
        flat(p,[(u+a,v+b) for a,b in points],-.03,c)


def suitgap():
    p=start()
    frame(p)
    lower=[]
    for n in range(2,6):
        card(p,n,True)
        part=Part(f"spade-{n}")
        card(part,n,False)
        lower.append(part)
    done("suitgap",pictures=[p,*lower])


def elementfolio():
    """Only the central fragment of the 1869 table. A later prediction for silicon's neighbour was 72."""
    p, ink, ruled = start(), Part("entries"), Part("ruled")
    box(p,(0,0,.05),(2.16,1.18,.1),"darkwood",.02)
    for i in range(4):
        box(p,(-.22+.007*i,0,.106+.008*i),(1.38,1.04,.008),"paper" if i<3 else "ivory")
    for r, pair in enumerate([("Al","68"),("Si","70")]):
        for x, word in [(-.57,pair[0]),(-.19,"?"),(.17,pair[1])]:
            text(ink if x>-.3 else ruled, word, x, .14-r*.29,.148,-.142,"ink" if x<-.3 else "ruby")
    for r in [-.30,0,.30]:
        rect(ruled,-.21,r,1.18,.009,-.141,"brass")
    for i in range(3):
        rect(ruled,-.21,.36+i*.036,1.11-i*.21,.011,-.141,"steel")
        rect(ruled,-.21,-.36-i*.033,.85+i*.08,.011,-.141,"wood")
    # Turn the writing and the rulings down onto the page.
    for part in (ruled,ink):
        for pt in part.places:
            pt.y,pt.z=pt.z,-pt.y
    p.add(*lathe([(.144,.10),(.154,.13),(.14,.24),(.084,.28),(.085,.33)],10),"ink",move(.78,.275))
    p.add(*lathe([(.089,.32),(.089,.348)],10),"brass",move(.78,.275))
    p.add(*lathe([(.07,.349),(.07,.35)],10),"black",move(.78,.275))
    p.add(*tube([(.55,-.43,.118),(.59,-.34,.121),(.94,.01,.121)],[.002,.024,.023]),"wood")
    rod(p,(.57,-.39,.122),(.64,-.29,.122),.025,"brass")
    done("elementfolio",[p,ink,ruled])


def atomfoil():
    p, atoms, pair, row = start(),Part("atoms"),Part("pair"),Part("row-0")
    box(p,(0,0,.046),(2.36,1.26,.092),"wood",.015)
    box(p,(0,0,.098),(2.29,1.19,.022),"felt")
    p.add(*lathe([(.18,0),(.18,.93)],24),"silver",move(-.82,-.465,.289)@turned(-90,"X"))
    for y in (-.47,.47):
        p.add(*lathe([(.096,-.01),(.096,.01)],18),"darkwood",move(-.82,y,.289)@turned(90,"X"))
    box(p,(-.34,0,.115),(.98,.93,.012),"silver")
    for i in range(4):
        box(p,(-.68+.17*i,0,.123),(.03+.008*i,.93,.002),"lit")
    # The four outer rows share their mesh. The two middle atoms move independently of these.
    for i in range(6):
        shape=ball(.075,(.19+i*.15,0,.19),n=10,m=6)
        row.add(*shape,"silver")
        (pair if i in (2,3) else atoms).add(*shape,"silver")
    places=[move((j%2)*.075,.13*(j-2),0) for j in (0,1,3,4)]
    done("atomfoil",[p,atoms,row,pair],more=[("row",places)])


def beads(p,x,z,n):
    for top,count in [(True,2),(False,n)]:
        for i in range(count):
            a=x+(i-(count-1)/2)*(.183 if top else .124)
            b=z+(.01 if top else -.216)
            r=.081 if top else .054
            # (A rim, or the silver ones are lost on the pale cards.)
            if top:
                disc(p,a,b,r*1.14,-.033,"steel",12)
            disc(p,a,b,r,-.035,"silver" if top else "oxygen",12)
            disc(p,a-r*.29,b+r*.32,r*.26,-.039,"lit" if top else "blush",6)


def tile(p,ch,n,top,face):
    x,z = col(n), 1.445 if top else .555
    rect(p,x,z,.708,.801,-.022,face,.052)
    text(p,ch,x,z+.248,.178,-.03,"ivory" if top else "ink")
    beads(p,x,z,n)


def oxygenrows():
    p=start()
    frame(p,"ink")
    a,b,zn,ars,ga,ge = [Part(t) for t in ("aluminium","others","zinc","arsenic","gallium","germanium")]
    for n,s in enumerate(("Mg","Al","Si","P"),2):
        tile(a if n==3 else b,s,n,True,"teal")
    for n,(part,ch) in enumerate(zip((zn,ga,ge,ars),("Zn","Ga","Ge","As")),2):
        tile(part,ch,n,False,"honey" if n in (3,4) else "ivory")
    done("oxygenrows",pictures=[p,a,b,zn,ars,ga,ge])


def massgap():
    p, grid, weights = start(),Part("grid"),Part("weights")
    frame(p,"ivory")
    for i in range(5):
        rect(grid,(i-2)*.77,1,.011,1.53,-.012,"brass")
    for z in [.24,1,1.76]:
        rect(grid,0,z,3.08,.01,-.012,"brass")
    for i,(s,t) in enumerate(zip(("Mg","Al","Si","P"),("Zn","-","-","As"))):
        x=col(i+2)
        text(grid,s,x,1.38,.245,-.02)
        c = "ruby" if t=="-" else "ink"
        text(grid,t,x,.73,.225,-.02,c)
        text(weights if t=="-" else grid,["65","68","72","75"][i],x,.41,.15,-.021,c)
    # Line up the two predictions despite the different orientation of the tables.
    dates,revised,kept = Part("dates"),Part("revised"),Part("kept")
    rect(dates,0,1.35,3.04,.014,-.012,"brass")
    rect(dates,-.43,.87,.014,1.23,-.012,"brass")
    for x,s in [(.14,"Al"),(1.07,"Si")]:
        text(dates,s,x-.065,1.61,.203,-.02)
        rect(dates,x+.145,1.65,.025,.144,-.02,"brass")
        flat(dates,[(x+.079,1.59),(x+.145,1.50),(x+.211,1.59)],-.02,"brass")
    for z,year,n in [(1.08,"1869","70"),(.52,"1871","72")]:
        text(dates,year,-.99,z,.217,-.02)
        text(dates,"68",.14,z,.245,-.02,"teal")
        text(revised if n=="72" else dates,n,1.07,z,.245,-.02,"ruby")
        rect(kept,.14,z-.19,.52,.028,-.019,"teal")
    rect(revised,1.07,.52,.63,.415,-.016,"honey",.043)
    done("massgap",pictures=[p,grid,weights,dates,revised,kept])


def waterbeam():
    """Suspensions pivot at the tips of a beam 2 m long. The pans stay level."""
    p,beam,metal,mark,water=start(),Part("beam"),Part("metalblock"),Part("mark"),Part("water-0")
    box(p,(0,0,.054),(3.54,.89,.108),"darkwood",.027)
    box(p,(0,0,.113),(3.45,.83,.018),"brass")
    p.add(*lathe([(.32,.12),(.30,.18),(.19,.22),(.087,.33),(.066,1.40),(.12,1.48),(.12,1.62),(.05,1.72)],12),"brass",move(0,.13))
    p.add(*lathe([(.09,0),(.09,.36)],16),"honey",move(0,.22,1.54)@turned(90,"X"))
    box(beam,(0,0,1.54),(2.09,.095,.085),"wood",.012)
    box(beam,(0,-.053,1.54),(1.98,.008,.02),"honey")
    rod(beam,(0,-.075,1.53),(0,-.075,.87),.018,"ink")
    box(p,(0,0,.87),(.032,.086,.18),"shine")
    pans=[]
    for x,name in [(-1,"left"),(1,"right")]:
        pan=Part(name)
        box(pan,(x,0,.454),(1.17,.64,.072),"brass",.017)
        for sign in (-1,1):
            for front in (-1,1):
                corner=(x+sign*.545,front*.28,1.27)
                rod(pan,(x,0,1.54),corner,.012,"wood")
                rod(pan,corner,(x+sign*.545,front*.28,.49),.010,"wood")
            rod(pan,(x+sign*.545,-.28,1.27),(x+sign*.545,.28,1.27),.018,"brass")
        pan.add(*ball(.056,(x,0,1.54)),"honey")
        pans.append(pan)
    # 3 by 2 equal cubes of water, one cube of metal.
    box(metal,(1,0,.64),(.30,.30,.30),"silver",.009)
    text(mark,"?",1,.64,.20,-.156,"ink")
    box(water,(0,0,0),(.30,.30,.30),"water",.009)
    box(water,(0,-.151,.098),(.245,.003,.018),"foam")
    places=[move(-1+((i+1)%3-1)*.30,0,.64+(i//3)*.30) for i in range(6)]
    done("waterbeam",[p,beam,*pans,water,metal],[mark],more=[("water",places)])


def orescope():
    """Blende, a spark and a spectroscope. The prism sits between collimator and telescope."""
    p,spark=start(),Part("spark")
    box(p,(0,0,.065),(2.72,1.17,.13),"darkwood",.03)
    box(p,(0,0,.14),(2.66,1.11,.025),"wood")
    for i in range(7):
        a=2*pi*i/7
        x,y=-.94+.22*cos(a),-.23+.15*sin(a)
        p.add(*lathe([(.115,0),(.144,.14),(.085,.25+.046*(i%3)),(.017,.32+.046*(i%3))],5),
              ("ink","brass","slate")[i%3],move(x,y,.15)@turned(8*cos(a),"Y"))
    p.add(*lathe([(.19,.15),(.20,.24),(.22,.31),(.187,.32),(.17,.28)],12),"ivory",move(-.96,.25))
    p.add(*lathe([(.18,.296),(.18,.30)],14),"water",move(-.96,.25))
    for sign in (-1,1):
        rod(p,(-.96,.25+sign*.16,.30),(-.96,.25+sign*.043,.88),.015,"brass")
    for r,c in [(.031,"violet"),(.013,"lit")]:
        spark.add(*tube([(-.96,.198,.88),(-.90,.235,.94),(-1.02,.26,.84),(-.96,.30,.88)],r,5),c)
    p.add(*lathe([(.35,.15),(.35,.208),(.18,.245),(.09,.33),(.064,.63),(.17,.69),(.33,.71),(.33,.765)],18),"ink",move(.26,.25))
    p.add(*lathe([(.31,.68),(.32,.725)],16),"brass",move(.26,.25))
    p.add(*lathe([(.16,.765),(.16,.99)],3),"foam",move(.26,.25)@turned(45))
    for x,y in [(-1,0),(.80,-.60)]:
        for r,lo,hi,c in [(.072,.25,.93,"ink"),(.091,.25,.31,"brass"),(.091,.83,.96,"brass"),(.051,.96,1.07,"ink")]:
            p.add(*tube([(.26+x*t,.25+y*t,.88) for t in (lo,hi)],r,12),c)
        rod(p,(.26+x*.29,.25+y*.29,.73),(.26+x*.41,.25+y*.41,.86),.029,"brass")
    done("orescope",[p],[spark])


def violetrays():
    p,first,second=start(),Part("first"),Part("second")
    frame(p,"ink")
    known=Part("known")
    for z in (.61,1.39):
        rect(p,0,z,3.18,.634,-.016,"black",.035)
        for i in range(41):
            rect(p,(i-20)*.076,z-.265,.006,.062 if i%5==0 else .03,-.022,"steel")
        for x,c,w in [(-1.38,"haze",.014),(-.85,"water",.017),(-.70,"water",.012),(-.35,"foam",.01),
                      (-.28,"foam",.025),(.17,"edge",.025),(.58,"shine",.01),(.62,"shine",.017),
                      (.97,"honey",.015),(1.25,"oxygen",.026),(1.32,"ruby",.01)]:
            rect(known,x,z+.024,w,.414,-.026,c)
    for part,x,w in [(first,-1.067,.028),(second,-1.218,.015)]:
        for i,(c,width) in enumerate([("haze",w*2),("violet",w),("lilac",w*.47)]):
            rect(part,x,.634,width,.414,-.027-.003*i,c)
    done("violetrays",pictures=[p,known,first,second])


def dish(p):
    p.add(*lathe([(.44,0),(.49,.03),(.64,.142),(.63,.167),(.599,.167),(.47,.058)],32,True,False),"ivory")
    p.add(*lathe([(.47,.054),(.47,.058)],32),"teal")
    p.add(*lathe([(.62,.122),(.639,.136)],32,False,False),"honey")


def galliumdrop(name="galliumdrop", size=1):
    """Two volumes meet on the dish. A low, rounded liquid bead surrounds the shrinking crystal."""
    p,solid,pool=start(),Part("crystal"),Part("pool")
    dish(p)
    loops=[]
    for z,r,s in [(.058,.216,0),(.147,.24,0),(.333,.16,.032),(.404,.076,.058)]:
        loops.append([(s+r*cos(i*pi/4),r*sin(i*pi/4),z) for i in range(8)])
    places,faces=rings(loops)
    for i,face in enumerate(faces):
        solid.add(places,[face],("steel","silver","slate","silver","lit","steel","silver","lit")[i%8] if i<24 else "lit")
    # The bright window and dark horizon reflected by the liquid belong to it.
    profile=[(.308,.058),(.37,.088),(.375,.108),(.345,.131),(.26,.154),(.14,.165),(.02,.170)]
    for i,c in enumerate(["steel","slate","lit","silver","silver","silver"]):
        pool.add(*lathe(profile[i:i+2],28,i==0,i==5),c)
    pool.add(*ball(.073,(-.14,-.172,.161),scale=(1,.48,.12),n=12,m=4),"lit")
    pool.add(*ball(.026,(-.054,-.211,.163),scale=(1,.68,.24),n=8,m=4),"lit")
    done(name,[smaller(it,size) for it in (p,solid,pool)])


def porepair():
    p,holes=start(),Part("pores")
    frame(p,"ink")
    for x in (-.79,.79):
        rect(p,x,1,1.28,1.28,-.016,"steel",.09)
        rect(p,x,1.04,1.25,1.20,-.018,"silver",.07)
        rect(p,x,1.59,1.1,.034,-.021,"lit")
    for x,z,r in [(-1.02,.68,.10),(-.49,1.29,.138),(-.95,1.21,.073),(-.59,.94,.065),(-1.19,1,.115)]:
        disc(holes,x,z,r,-.024,"slate",16)
        disc(holes,x,z-.02,r*.80,-.027,"ink",16)
    done("porepair",pictures=[p,holes])


def sixsamples():
    p=start()
    box(p,(0,0,.045),(2.22,.84,.09),"wood",.02)
    box(p,(0,0,.101),(2.18,.80,.022),"felt")
    bead=Part("piece-0")
    bead.add(*lathe([(.115,0),(.137,.054),(.117,.112),(.065,.136)],9),"silver")
    ingot=Part("ingot")
    ingot.add(*lathe([(.115,0),(.137,.054),(.117,.112),(.065,.136)],9),"silver",move(0,0,.112))
    done("sixsamples",[p,bead,ingot],more=[("piece",[move((i-2.5)*.34,0,.112) for i in range(6)])])


def densitybars():
    """The scale begins at zero. A difference of .935 is not a difference of .9."""
    p=start()
    frame(p,"ink")
    for i in range(7):
        x=-1.47+.466*i
        rect(p,x,.918,.009 if i!=6 else .022,1.34,-.015,"teal" if i!=6 else "honey")
        text(p,str(i),x,1.72,.125,-.018,"ivory" if i!=6 else "honey")
    parts=[]
    for name,z,n,c in [("rough",1.36,"4.7","water"),("once",.985,"5.900","water"),("twice",.61,"5.970","water")]:
        beam,label=Part(name),Part(name+"-value")
        rect(beam,-1.47+.233*float(n),z,.466*float(n),.234,-.021,c)
        text(label,n,-1.47+.466*float(n)-.39,z,.147,-.026)
        parts.extend([beam,label])
    band,mean,caption=Part("range"),Part("mean"),Part("average")
    rect(band,-1.47+.466*5.85,.812,.466*.7,.74,-.019,"steel")
    text(band,"5.5",.78,.81,.15,-.022,"ivory")
    text(band,"6.2",1.478,.32,.111,-.023,"ivory")
    rect(mean,-1.47+.466*5.935,.8,.013,1.17,-.032,"shine")
    text(caption,"5.935",.80,.292,.15,-.034,"shine")
    done("densitybars",pictures=[p,*parts,band,mean,caption])


def columnnh():
    """118 places, with both fifteen-place series below the main body. No empty cells for their insertion points."""
    p,guide,nh,blank=start(),Part("guide"),Part("nihonium"),Part("unknown")
    frame(p,"ink")
    def cell(part,col,row,c):
        rect(part,(col-9.5)*.178,1.78-row*.167,.163,.15,-.018,c)
    for i in range(7):
        for j in range(1,19):
            if (i==0 and j not in (1,18)) or (i in (1,2) and 3<=j<=12) or (i>=5 and j==3):
                continue
            last = (j,i)==(13,6)
            cell(nh if last else p,j,i,"honey" if j==13 else ("teal" if j<=12 else "edge"))
    for i in (8,9):
        for j in range(3,18):
            cell(p,j,i,"steel")
    for i,s in [(2,"Al"),(3,"Ga"),(6,"Nh")]:
        text(nh if i==6 else p,s,.623,1.78-i*.167,.075,-.025)
    rect(guide,.623,1.69,.21,.017,-.029,"ivory")
    text(blank,"?",.623,1.78-6*.167,.104,-.025,"ivory")
    done("columnnh",pictures=[p,guide,nh,blank])


def sixsteps():
    p,zn,bi,last=start(),Part("zinc"),Part("bismuth"),Part("name")
    frame(p,"ink")
    for part,x,t in [(zn,-.69,"30"),(bi,.69,"83")]:
        disc(part,x,1.31,.305,-.021,"silver",24)
        text(part,t,x,1.31,.195,-.026)
    alpha,core=Part("alpha-0"),Part("core")
    disc(alpha,0,0,.118,-.030,"slate",14)
    for x in (-.053,.053):
        disc(alpha,x,0,.054,-.035,"oxygen",12)
        rect(alpha,x,0,.062,.012,-.041,"ivory")
        rect(alpha,x,0,.012,.062,-.041,"ivory")
    disc(core,0,1.31,.34,-.02,"honey",28)
    labels=[]
    for i in range(7):
        label=Part(f"step-{i}")
        x=.46*(i-3)
        rect(label,x,.50,.437,.241,-.019,"teal",.038)
        text(label,str(113-i*2),x,.50,.138,-.025,"ivory")
        disc(label,x,.71,.024,-.022,"ivory",10)
        if i:
            rect(p,x-.23,.71,.35,.009,-.023,"teal")
        labels.append(label)
    prompt=Part("prompt")
    text(prompt,"?",0,1.31,.285,-.029)
    text(last,"Md",1.38,1.31,.20,-.029)
    done("sixsteps",pictures=[p,zn,bi,alpha,core,prompt,*labels,last],
         more=[("alpha",[move(.46*(i-3),0,1.31) for i in range(6)])])


def samevolume():
    """A different drawing from the rounded prediction on the balance. Here 6 x 11.5 = 69 exactly."""
    p,six=start(),Part("six")
    sides,middle=Part("sides"),Part("middle")
    frame(p,"ink")

    def cube(part,x,z,side,face,top,edge):
        half=side/2
        d=side*.20
        rect(part,x,z,side,side,-.019,face)
        flat(part,[(x-half,z+half),(x+half,z+half),(x+half+d,z+half+d),(x-half+d,z+half+d)],-.021,top)
        flat(part,[(x+half,z-half),(x+half+d,z-half+d),(x+half+d,z+half+d),(x+half,z+half)],-.022,edge)

    # Equal numbers of atoms, the length of each strip proportional to atomic volume.
    for i,(ch,v) in enumerate([("Zn",9),("?",11.5),("As",14)]):
        part=middle if i==1 else sides
        z=1.535-i*.535
        w=v*.143
        text(part,ch,-1.34,z,.172,-.029,"ivory")
        rect(part,-1+w/2,z,w,.30,-.022,"brass" if i==1 else "teal",.035)
        for j in range(8):
            disc(part,-1+(j+.5)*w/8,z,.058,-.026,"ivory",10)
        # Each amount is the mass of the water that would occupy this much room.
        flat(part,arc(1.117,z-.024,.059,150,390,9)+[(1.117,z+.100)],-.026,"water")
        disc(part,1.09,z-.021,.012,-.029,"foam",8)
        text(part,f"{v}g",1.43,z,.137,-.029,"honey" if i==1 else "ivory")
    # Two empty boxes in the same projection. The block fits exactly; water rises to the same rim.
    boxes,metal = Part("boxes"),Part("metal")
    water,surface,stream,tap = Part("water"),Part("surface"),Part("stream"),Part("tap")
    left,right = Part("water-mass"),Part("metal-mass")
    side,base=.55,.60
    d=side*.20
    top=base+side
    for x in (-.80,.80):
        a,b=x-.6*side,x+.4*side
        for z in [base,top]:
            bar(boxes,(a,z),(a+d,z+d),.017,-.013 if z==base else -.031,"ivory")
            bar(boxes,(b,z),(b+d,z+d),.017,-.031,"ivory")
            rect(boxes,(a+b)/2,z,side+.014,.017,-.031,"ivory")
            rect(boxes,(a+b)/2+d,z+d,side+.014,.014,-.013,"slate")
        for u in (a,b):
            rect(boxes,u,base+side/2,.017,side+.013,-.031,"ivory")
        rect(boxes,b+d,base+side/2+d,.017,side+.013,-.031,"ivory")
        rect(boxes,a+d,base+side/2+d,.017,side+.013,-.013,"slate")
    cube(metal,.80-.1*side,base+side/2,side,"silver","lit","steel")
    text(metal,"?",.80-.1*side,base+side/2,.285,-.029)
    text(right,"68g",.80,.325,.198,-.034,"ivory")
    a,b=-.80-.6*side,-.80+.4*side
    rect(water,(a+b)/2,base+side/2,side,side,-.019,"water")
    rect(water,b+d/2,base+side/2,d,side,-.019,"teal")
    # Mask the lower corner, and let the upper corner move with the free surface.
    flat(boxes,[(b,base),(b+d,base),(b+d,base+d)],-.025,"ink")
    flat(surface,[(b,top),(b+d,top),(b+d,top+d)],-.021,"teal")
    flat(surface,[(a,top),(b,top),(b+d,top+d),(a+d,top+d)],-.023,"foam")
    rect(tap,-1.256,1.69,.62,.088,-.021,"brass")
    rect(tap,-1.256,1.711,.62,.018,-.023,"shine")
    stroke(tap,arc(-.94,1.55,.14,90,0,8),.088,-.022,"brass")
    rect(tap,-.8,1.55,.133,.069,-.028,"honey",.012)
    rect(tap,-1.13,1.775,.052,.129,-.019,"brass")
    rect(tap,-1.13,1.842,.242,.059,-.026,"honey",.022)
    disc(tap,-1.13,1.69,.087,-.025,"brass",16)
    disc(tap,-1.13,1.69,.037,-.026,"honey",12)
    rect(stream,-.80,1.09,.048,.88,-.026,"water")
    rect(stream,-.795,1.09,.011,.88,-.027,"foam")
    text(left,"11.5g",-.80,.325,.198,-.034,"foam")

    cube(six,.765,1.165,.352,"silver","lit","steel")
    text(six,"?",.765,1.165,.183,-.029)
    text(six,"68g",.82,.43,.216,-.034,"ivory")
    for i in range(6):
        cube(six,-1.32+(i%3)*.46,.988+.46*(i//3),.352,"water","foam","teal")
    text(six,"69g",-.82,.43,.216,-.034,"foam")
    done("samevolume",pictures=[p,sides,middle,boxes,metal,right,tap,water,surface,stream,left,six])
