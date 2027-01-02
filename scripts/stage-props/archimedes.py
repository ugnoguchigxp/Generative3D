"""The wreath, the iron hand and the erased letter. Metres, Z up, audience at -Y.
The names of the moving meshes and all their pivots are paired with archimedes.ts."""
from math import cos, pi, sin
from random import Random

from mathutils import Matrix

import kit
import measuring
from kit import Part, ball, block, lathe, rings, tube
from measuring import bar, bent, disc, move, stroke, turned


def start():
    measuring.fresh()
    kit.STUFFS.update({key: (rgb, 0.0) for key, rgb in {
        "inkblue": (0.11, 0.20, 0.25), "aegean": (0.14, 0.36, 0.40),
        "foam": (0.78, 0.91, 0.85), "surf": (0.39, 0.76, 0.78),
        "deepwater": (0.19, 0.48, 0.60), "honey": (0.94, 0.68, 0.27),
        "sunspot": (1.0, 0.88, 0.54), "ochre": (0.66, 0.39, 0.16),
        "shell": (0.96, 0.90, 0.75), "terracotta": (0.75, 0.34, 0.23),
        "cedar": (0.46, 0.25, 0.18), "lead": (0.65, 0.73, 0.77),
        "slate": (0.31, 0.38, 0.43), "scroll": (0.88, 0.79, 0.61),
        "rust": (0.55, 0.23, 0.16), "bleached": (0.70, 0.60, 0.44),
        "wet-stone": (0.48, 0.47, 0.41),
        "damp-stone": (0.70, 0.67, 0.58),
        "tile-band": (0.39, 0.43, 0.40), "tile-joint": (0.49, 0.46, 0.38),
        "clay-cut": (0.69, 0.42, 0.29), "clay-dark": (0.44, 0.23, 0.16),
        "clay-slip": (0.55, 0.30, 0.20), "clay-wet": (0.48, 0.30, 0.23),
    }.items()})


def box(p, at, size, color, bevel=0):
    p.add(*block(size, at, bevel), color)


def wheel(p, at, radius, length, color, n=16):
    p.add(*lathe([(radius, 0), (radius, length)], n), color, move(*at) @ turned(90, "X"))


def plinth(p, wide, deep):
    box(p, (0, 0, .045), (wide, deep, .09), "inkblue", .018)
    box(p, (0, 0, .096), (wide-.06, deep-.04, .022), "honey")
    box(p, (0, 0, .12), (wide-.09, deep-.07, .03), "aegean")


def wreath(p, x, y, z, scale=1):
    """Two banks of folded gold leaves. The water goes right through the open centre."""
    base = move(x, y, z)
    p.add(*lathe([(.177*scale, 0), (.197*scale, 0), (.197*scale, .046*scale),
                  (.177*scale, .046*scale), (.177*scale, 0)], 24, False, False), "ochre", base)
    for side in (-1, 1):
        for i in range(9):
            angle = side * (7 + 19*i)
            where = base @ turned(angle) @ move(0, -.19*scale, .019*scale)
            leaf = [(0, 0, 0), (.014, -.028, .05), (.078, -.033, .096),
                    (.111, -.019, .138), (.046, .003, .114), (.005, .005, .07),
                    (.047, -.038, .084)]
            p.add([(a*side*scale, b*scale, c*scale) for a,b,c in leaf],
                  [((k+1)%6,k,6) if side < 0 else (k,(k+1)%6,6) for k in range(6)],
                  "sunspot" if i%2 else "honey", where)
    p.add(*ball(.034*scale, (x, y-.2*scale, z+.037*scale)), "sunspot")


def balance_arm(arm, half, z, ends):
    # A stiff, tapered beam, with bronze collars at the three bearings.
    arm.add(*kit.boxy([
        (-half,.049,.066),(-ends,.067,.085),(-half*.22,.077,.089),
        (half*.22,.077,.089),(ends,.067,.085),(half,.049,.066),
    ], .009, 0), "cedar", move(0,0,z) @ turned(90,"Y"))
    for sign in (-1,1):
        box(arm, (sign*half*.48,-.045,z), (half*.72,.006,.009), "ochre")
        wheel(arm, (sign*ends,.05,z), .043,.105,"ochre",8)
        wheel(arm, (sign*ends,-.057,z), .022,.013,"sunspot",8)
    wheel(arm,(0,.057,z),.067,.122,"ochre",12)
    wheel(arm,(0,-.067,z),.045,.019,"honey",10)
    wheel(arm,(0,-.086,z),.018,.015,"cedar",8)


def suspended_ingot(p, x, bottom, wide, deep, top):
    shoulder = top - .076
    p.add(*kit.boxy([
        (bottom,wide*.81,deep*.80),(bottom+.017,wide,deep),
        (shoulder-.025,wide*.93,deep*.94),(shoulder,wide*.83,deep*.80),
    ], .021, 0), "honey", move(x))
    box(p,(x,0,shoulder+.004),(.080,.063,.019),"ochre")
    # The eye has a hole. Its top meets the end of the line.
    eye = [(.021,-.008),(.035,-.008),(.035,.008),(.021,.008),(.021,-.008)]
    p.add(*lathe(eye,10,False,False),"ochre",move(x,0,top-.035) @ turned(90,"X"))
    for dx in (-.031, .031):
        box(p,(x+dx,-deep*.491,bottom+.065),(.043,.006,.008),"ochre")


def wreath_sling(p, x, bottom, scale, knot):
    wreath(p,x,0,bottom,scale)
    for i in range(3):
        a = pi/2 + i*2*pi/3
        r = .19*scale
        p.add(*tube([(x,0,knot),(x+r*cos(a),r*sin(a),bottom+.037*scale)],.0045,4),"cedar")


def wreathscale():
    start()
    p, arm = Part("pillar"), Part("arm")
    plinth(p, .60, .49)
    p.add(*lathe([(.18,.135),(.17,.17),(.065,.24),(.048,1.15),(.09,1.2),(.03,1.3)],10), "cedar", move(0,.09))
    for z in (.26,1.08):
        p.add(*lathe([(.091,z),(.091,z+.033)], 8), "honey", move(0,.09))
    balance_arm(arm,.86,1.15,.76)
    gold, leaf = Part("gold"), Part("leaf")
    for x, top, part in [(-.76,.57,gold),(.76,.66,leaf)]:
        part.add(*tube([(x,0,1.15),(x,0,top)],.006,5),"cedar")
    suspended_ingot(gold,-.76,.33,.29,.19,.57)
    wreath_sling(leaf,.76,.35,1.21,.66)
    measuring.done("wreathscale",[p,arm,gold,leaf])


def crownscale():
    """A balance with two open sections. Mark the hangers above the water."""
    start()
    kit.STUFFS["madder"] = ((.79, .21, .19), 0.0)
    frame, arm = Part("frame"), Part("arm")
    tub, cord, gold, leaf = [Part(k+"-0") for k in ("tub", "cord", "gold", "leaf")]
    plinth(frame, 3.16, .86)
    box(frame,(0,.134,1.077),(.139,.148,1.906),"cedar",.016)
    box(frame,(0,.134,.20),(.31,.26,.15),"cedar")
    for z in (.28,1.77):
        box(frame,(0,.134,z),(.155,.156,.034),"ochre")
    for z in (.50,.73,.96,1.19,1.42,1.65):
        frame.add([(-.022,.055,z),(.022,.055,z),(.022,.055,z+.009),(-.022,.055,z+.009)],
                  [(0,1,2,3)],"honey")
    wheel(frame,(0,.097,1.94),.091,.095,"ochre",10)
    balance_arm(arm,1.06,1.94,.92)
    boxes = [frame, arm, tub, cord, gold, leaf]
    for x, name, colour in [(-.92,"red","madder"),(.92,"white","shell")]:
        for side in (-1, 1):
            box(frame, (x+side*.55,.015,.526), (.05,.7,.79), "aegean")
            box(frame, (x+side*.55,.015,.903), (.084,.74,.034), "honey")
        tag = Part(name)
        box(tag, (x,-.019,1.755), (.202,.036,.176), colour, .012)
        boxes.append(tag)
    box(tub, (0,.342,.467), (1.05,.03,.66), "deepwater")
    box(tub, (0,0,.8), (1.05,.68,.009), "surf")
    box(tub, (0,-.344,.8), (1.05,.015,.02), "foam")
    cord.add(*tube([(0,0,1.94),(0,0,1.28)],.007,5),"cedar")
    suspended_ingot(gold,0,1.004,.39,.20,1.28)
    wreath_sling(leaf,0,1,1.31,1.28)
    places = [move(-.92), move(.92)]
    measuring.done("crownscale", boxes, more=[(k,places) for k in ("tub","cord","gold","leaf")])


def rimscale():
    """Two waterlines, first at the scale of the vessels, then a detail spanning three millimetres."""
    start()
    p, liquid, detail, a, b = [Part(k) for k in ("vessels","liquid","detail","lower","upper")]
    plinth(p, 3.12, .48)
    for x in (-.77, .77):
        for side in (-1,1):
            box(p,(x+side*.684,0,.69),(.048,.22,1.12),"terracotta")
        box(p,(x,0,.158),(1.36,.21,.046),"terracotta")
        box(p,(x,.04,.623),(1.32,.06,.884),"deepwater")
    box(p,(-.77,-.02,1.065), (1.32,.07,.008),"foam")
    box(liquid,(.77,-.02,1.065), (1.32,.07,.008),"foam")
    box(p,(-.77,-.024,1.31),(.226,.09,.226),"honey",.014)
    wreath(p,.77,-.024,1.202,1.15)
    box(detail,(0,-.179,.64),(2.99,.035,1.216),"inkblue")
    box(detail,(0,-.245,.64),(.25,.04,1.216),"shell")
    for i in range(7):
        box(detail,(0,-.27,.10+.18*i),(.22 if i%2==0 else .095,.01,.017),"inkblue")
    for part, x in [(a,-.802),(b,.802)]:
        box(part,(x,-.205,.28),(1.36,.014,.36),"deepwater")
        box(part,(x,-.219,.455),(1.36,.012,.01),"foam")
    measuring.done("rimscale",[p,liquid,detail,a,b])


def turned_clay(part, x):
    """Round foot, wheel marks and a rolled lip. The lip heights match the overflow boundary."""
    profile = [
        (.335,.074,.70),(.367,.103,.78),
        (.422,.181,.86),(.471,.235,.98),(.504,.300,1.03),
        (.531,.367,1.07),(.545,.417,1.02),(.544,.427,.73),(.552,.436,.81),
        (.558,.456,1.04),(.555,.469,.82),(.560,.479,.96),(.556,.516,.98),
        (.547,.551,.98),(.541,.583,.98),(.542,.616,.82),(.559,.629,.77),
        (.569,.644,.88),(.566,.656,1.06),(.551,.666,1.17),(.530,.670,1.21),
        (.509,.664,1.11),(.494,.651,.93),(.485,.631,.83),(.477,.585,.79),
        (.454,.453,.81),(.402,.283,.80),(.298,.164,.79),
        (.266,.157,.76),(.255,.155,.69),(.237,.153,.74),
    ]
    loops, colours = [], []
    for r,z,tone in profile:
        loop = []
        for i in range(36):
            a = 2*pi*i/36
            wear = .002*sin(5*a + z*31) + .0014*sin(11*a + z*77)
            radius = r + wear
            lip = (.003*sin(3*a+.8) + .002*sin(8*a+.5)) * max(0,min(1,(z-.58)/.072))
            loop.append((x+radius*cos(a),-radius*sin(a),z+lip))
            firing = tone + .083*sin(3*a+z*9) + .052*sin(7*a-z*18) + .031*sin(i*7.91+z*381)
            rgb = [max(.025, min(.96, c*firing)) for c in (.70,.388,.242)]
            colours.append(tuple(c/12.92 if c<.04045 else ((c+.055)/1.055)**2.4 for c in rgb))
        loops.append(loop[::-1])
        colours[-36:] = colours[-36:][::-1]
    part.add(*rings(loops),"terracotta")
    return {"colours": colours}


def cut_clay_wall(part, side):
    """The rim and wall thickness of a section of the earthenware vessel."""
    profile = [
        (.516,.194),(.516,.942),(.526,.964),(.546,.974),(.589,.974),(.610,.964),
        (.615,.948),(.601,.933),(.587,.930),(.588,.84),(.591,.67),(.584,.50),
        (.574,.34),(.550,.23),(.544,.194),
    ]
    places = [(x,y,z) for y in (-.183,.213) for x,z in profile]
    n = len(profile)
    faces = [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    transform = Matrix.Diagonal((side,1,1,1))
    part.add(places,faces,"terracotta",transform)
    part.add(places[:n],[tuple(range(n-1,-1,-1))],"clay-cut",transform)
    part.add(places[n:],[tuple(range(n))],"clay-dark",transform)
    for z, x in [(.40,.581),(.66,.596),(.686,.594),(.915,.591)]:
        box(part,(side*x,.015,z),(.004,.386,.006),"clay-slip")


def wet_mark(part, outline, to):
    """A darker wet centre blending into the colour of the surrounding stone."""
    n = len(outline)
    x = sum(p[0] for p in outline)/n
    y = sum(p[1] for p in outline)/n
    inner = [(x+.78*(u-x), y+.78*(v-y), 0) for u,v in outline]
    edge = [(u,v,0) for u,v in outline]
    part.add(edge+inner, [
        (i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)
    ], "damp-stone", to)
    # Share the vertices so the inner edge grades into the outer one.
    part.faces.append(tuple(range(len(part.places)-n,len(part.places))))
    if to.determinant() < 0:
        part.faces[-1] = part.faces[-1][::-1]
    part.stuffs.append("wet-stone")


def oval(x, y, rx, ry, n, rough=0):
    return [(x+rx*cos(a)*(1+rough*sin(i*2.37)),y+ry*sin(a)*(1+rough*cos(i*3.17)))
            for i in range(n) for a in (2*pi*i/n,)]


def brimwater():
    """A bath that spills over its near lip and leaves a trail on the wet stone."""
    start()
    p, clay = Part("deck"), Part("basin")
    box(p,(0,0,.037),(2.4,1.32,.074),"limestone",.018)
    for y in (-.57,.57):
        box(p,(0,y,.075),(2.38,.06,.006),"tile-band")
        for i in range(9):
            tile = [(-.074,-.015,0),(.074,-.015,0),(.074,.015,0),(-.074,.015,0)]
            p.add(tile,[(0,1,2,3)],"shell",move(-1.04+.26*i,y,.08))
    for x in (-.785,-.385,.016,.41,.806):
        box(p,(x,0,.0746),(.004,1.08,.001),"tile-joint")
    box(p,(0,.045,.0747),(2.34,.004,.001),"tile-joint")
    colours = turned_clay(clay,-.54)
    feet = []
    for i,(x1,y1,angle) in enumerate([(.16,-.06,7),(.51,.105,-5),(.91,-.071,4)]):
        mark = Part("print-"+str(i))
        feet.append(mark)
        t = move(x1,y1,.079) @ turned(angle) @ Matrix.Diagonal((1,(-1)**i,1,1))
        wet_mark(mark,[(-.132,-.006),(-.125,-.023),(-.103,-.030),(-.065,-.026),
                       (-.027,-.030),(.016,-.044),(.052,-.044),(.076,-.034),
                       (.084,-.013),(.08,.019),(.066,.039),(.041,.043),
                       (.016,.031),(-.010,.013),(-.040,.009),(-.076,.023),
                       (-.105,.024),(-.126,.013)],t)
        for xx,yy,rx,ry in [(.104,.038,.019,.015),(.11,.010,.016,.010),(.108,-.012,.013,.009),
                            (.100,-.031,.010,.008),(.089,-.045,.009,.007)]:
            wet_mark(mark,oval(xx,yy,rx,ry,8,.09),t)
    measuring.done("brimwater",[p,clay,*feet],globes={"basin": colours})


def dipvessel():
    """A section through the water. The front is open so the submerged metal remains visible."""
    start()
    p, level = Part("pot"), Part("level")
    plinth(p,1.54,.54)
    box(p,(0,.015,.170),(1.12,.398,.073),"clay-cut",.016)
    box(p,(0,.196,.584),(1.10,.035,.781),"clay-slip",.008)
    for side in (-1,1):
        cut_clay_wall(p, side)
    box(level,(0,.172,.585),(1.035,.012,.762),"clay-wet")
    silver, gold, leaves = Part("silver"), Part("gold"), Part("leaves")
    for part,s,c in [(silver,.382,"lead"),(gold,.312,"honey")]:
        box(part,(0,-.013,1.26),(s,s,s),c,.025)
    wreath(leaves,0,-.013,1.13,1.62)
    # What holds them up: a frame over the water, and a cord from it to each, which archimedes.ts lets out as they sink.
    for x in (-.69,.69):
        box(p,(x,.15,.86),(.05,.05,1.45),"cedar")
    box(p,(0,.15,1.6),(1.45,.06,.055),"cedar")
    box(p,(0,.07,1.6),(.045,.19,.04),"cedar")
    wheel(p,(0,.013,1.575),.032,.052,"ochre",7)
    # (Three strands go from the wreath to a knot over it, which goes down with it.)
    for i in range(3):
        a = pi/2 + 2*pi*i/3
        leaves.add(*tube([(.303*cos(a),-.013+.303*sin(a),1.19),(0,-.013,1.47)],.004,3),"inkblue")
    cords = []
    for name, top in (("silver",1.451),("gold",1.416),("leaves",1.47)):
        cord = Part("cord-"+name)
        # (Open at both ends: the line round a thing would be drawn out past an end as the cord is.)
        cord.add(*lathe([(.005,top),(.005,1.575)],4,False,False),"inkblue",move(0,-.013))
        cords.append(cord)
    measuring.done("dipvessel",[p,level,silver,gold,leaves,*cords])


def refillchart():
    start()
    p, guide = Part("tablet"), Part("guide")
    box(p,(0,0,.76),(2.6,.13,1.52),"inkblue",.036)
    box(p,(0,-.07,.76),(2.51,.015,1.425),"aegean")
    bars = []
    for i,x in enumerate((-.80,0,.80)):
        box(p,(x,-.081,.63),(.39,.014,1.025),"inkblue")
        for k in range(6):
            box(p,(x-.25,-.095,.122+k*.196),(.065,.017,.012),"shell")
        col = Part("bar-"+str(i))
        bars.append(col)
        box(col,(x,-.113,.612),(.34,.029,.98),"surf")
        box(col,(x,-.136,1.096),(.34,.012,.012),"foam")
    for x,w,c in [(-.80,.244,"lead"),(0,.2,"honey")]:
        box(p,(x,-.132,1.302),(w,.089,w),c,.019)
    wreath(p,.80,-.114,1.211,.754)
    for i in range(11):
        box(guide,(.12+i*.087,-.154,.122+.53),(.059,.012,.016),"sunspot")
    measuring.done("refillchart",[p,guide,*bars])


def fulcrum(p, height):
    plinth(p,.59,.48)
    p.add(*rings([[(-w,y,z) for w,y in [(r,-.045),(-r,-.045),(-r,.115),(r,.115)]]
                  for r,z in [(.221,.135),(.048,height)]]),"terracotta")
    wheel(p,(0,.125,height),.076,.221,"inkblue")
    wheel(p,(0,-.096,height),.041,.02,"sunspot")


def ruler(p, n, dx, z):
    box(p,(0,-.065,z),(2*n*dx+.20,.065,.103),"inkblue",.01)
    box(p,(0,-.101,z+.029),(2*n*dx+.16,.006,.009),"honey")
    for i in range(-n,n+1):
        if i:
            wheel(p,(dx*i,-.098,z),.026,.027,"sunspot",12)
            box(p,(dx*i,-.104,z-.034),(.014,.01,.034),"sunspot")


def notchbeam():
    start()
    p, beam = Part("support"), Part("beam")
    fulcrum(p,.91)
    ruler(beam,4,.27,.91)
    pairs = []
    for sign,name in [(-1,"left"),(1,"right")]:
        hook = Part(name)
        x = .27*sign
        box(hook,(x,-.14,.775),(.014,.016,.26),"bronze")
        wheel(hook,(x,-.116,.91),.038,.04,"honey")
        pairs.append(hook)
    weights = []
    for i in range(4):
        coin = Part("weight-"+str(i))
        x,z = (.27,.696) if i == 0 else (-.27,.696-.181*(i-1))
        if i > 1:
            box(coin,(x,-.14,z+.099),(.016,.014,.092),"bronze")
        wheel(coin,(x,-.121,z),.086,.047,"ochre")
        wheel(coin,(x,-.169,z),.073,.004,"honey")
        wheel(coin,(x,-.175,z),.026,.004,"sunspot",8)
        weights.append(coin)
    measuring.done("notchbeam",[p,beam,*pairs,*weights])


def ironhand():
    """Prow attachment (-.55, .62); the arm turns on (.35, 1.32)."""
    start()
    sea, beam, chain, hook, boat = [Part(name) for name in ("shore","spar","chain","claw","hull")]
    box(sea,(0,0,.107),(4.10,1.05,.214),"deepwater")
    box(sea,(0,0,.224),(4.06,1.02,.024),"aegean")
    for i in range(15):
        x = -1.94 + (i*1.77)%3.81
        y = (-.47+.041*i)
        sea.add([(x-.07,y,.239),(x,y-.012,.239),(x+.07,y,.239),(x,y+.01,.239)],[(0,1,2,3)],"foam")
    # Headland and alternating courses of masonry.
    box(sea,(1.018,.01,.34),(1.98,.96,.21),"limestone-deep")
    for i in range(5):
        box(sea,(.35,0,.506+i*.132),(.60-i*.028,.80-i*.026,.128),"limestone" if i%2 else "sheet-deep")
        box(sea,(.27+.16*(i%2),-.40+i*.013,.506+i*.132),(.012,.01,.12),"bronze")
    for y in (-.26,.26):
        box(sea,(.35,y,1.206),(.215,.16,.256),"cedar")
    wheel(sea,(.35,.38,1.32),.093,.76,"inkblue",10)
    wheel(sea,(.35,-.38,1.32),.049,.024,"honey",10)
    box(beam,(.525,0,1.32),(2.37,.15,.127),"cedar")
    for x in (-.55,1.49,1.61):
        box(beam,(x,0,1.32),(.059,.171,.146),"honey")
    # Alternating links seen face-on and edge-on. Paid out from the end when released.
    for i in range(8):
        z = 1.253-.066*i
        if i%2:
            box(chain,(-.55,0,z),(.021,.035,.099),"slate")
        else:
            bent(chain,-.55,z,.022,.04,0,360,-.017,"inkblue",8)
    box(chain,(-.55,0,1.066),(.012,.014,.526),"inkblue")
    hook.add(*tube([(-.55,0,.838),(-.55,0,.762),(-.49,0,.715),
                    (-.49,0,.586),(-.559,0,.557),(-.61,0,.625)],
                   [.022,.028,.03,.032,.035,.008],7),"slate")
    # A broad-bellied ship with a curling stern, ram, brass rail and a painted eye.
    def shape(lo,hi,r,z):
        return [(lo,0,z),(lo+.16,-r*.83,z),(lo+.48,-r,z),(hi-.26,-r*.93,z),
                (hi,0,z),(hi-.26,r*.93,z),(lo+.48,r,z),(lo+.16,r*.83,z)]
    for lo,hi,wide,z,t,c in [(-1.74,-.59,.186,.14,.17,"cedar"),
                              (-1.795,-.535,.209,.31,.064,"terracotta"),
                              (-1.815,-.515,.214,.374,.033,"sunspot")]:
        boat.add(*rings([shape(lo+.03,hi-.03,wide*.93,z),shape(lo,hi,wide,z+t)]),c)
    boat.add(*tube([(-1.53,0,.31),(-1.77,0,.39),(-1.84,0,.58),(-1.78,0,.66),(-1.69,0,.64)],
                   [.074,.069,.044,.031,.014],7),"cedar")
    boat.add(*tube([(-.77,0,.37),(-.617,0,.43),(-.55,0,.62)],
                   [.09,.065,.039],7),"cedar")
    wheel(boat,(-.55,.066,.62),.039,.132,"honey",8)
    for i in range(6):
        x = -1.535+.127*i
        disc(boat,x,.421,.059,-.183,"inkblue",10)
        disc(boat,x,.421,.039,-.186,"honey" if i%2 else "rust",8)
    for r,c,y in [(.034,"shell",-.124),(.018,"inkblue",-.132)]:
        disc(boat,-.684,.345,r,y,c,10)
    measuring.done("ironhand",[sea,beam,chain,hook,boat])


def underleaf():
    """A diagram, not a reproduction. Both layers turn with the same leaf."""
    start()
    p, fine, dark = Part("vellum"), Part("under"), Part("prayer")
    box(p,(0,0,.92),(1.45,.074,1.84),"cedar",.024)
    for i in range(3):
        box(p,(0,-.048-i*.012,.92),(1.41-.015*i,.02,1.80-.017*i),"scroll" if i!=1 else "bleached",.009)
    box(p,(-.591,-.09,.92),(.016,.008,1.74),"rust")
    # Staves made of irregular groups, with the old geometry visible between them.
    # Mark off the original margins, perpendicular to the prayer text.
    for z in (.145,1.695):
        bar(fine,(-.523,z),(.528,z),.009,-.093,"rust")
    rng = Random(1906)
    for old, part, y, count, first, length in [
            (True,fine,-.093,13,-.514,.745),(False,dark,-.103,16,1.67,.49)]:
        for row in range(count):
            s = -length
            coord = first+(.086 if old else -.098)*row
            while s < length-.06:
                step = min(length-s, rng.uniform(.052,.22))
                if old:
                    if not (.10<coord<.52 and -.54<s+step and s<-.065):
                        bar(part,(coord,.92+s),(coord,.92+s+step),.016,y,"bronze" if row==3 else "bleached")
                else:
                    bar(part,(s,coord),(s+step,coord),rng.uniform(.016,.036),y,
                        "rust" if row in (0,8) else "mark")
                s += step+rng.uniform(.017,.046)
    bent(fine,.315,.61,.174,.189,0,360,-.094,"bleached",28)
    stroke(fine,[(.315,.424),(.497,.61),(.315,.796),(.315,.424)],.012,-.095,"bleached")
    # Small pen terminals break up the silhouettes of the two sets of lines.
    for line in range(13):
        x = -.514+.086*line
        for z in (.21,.37,1.13,1.4,1.61):
            bar(fine,(x-.021,z),(x+.017,z+.018),.011,-.094,"bleached")
    for z in (1.67,.886):
        bar(dark,(-.55,z-.061),(-.55,z+.048),.026,-.104,"rust")
        bar(dark,(-.593,z),(-.507,z),.021,-.104,"rust")
    measuring.done("underleaf",[p,fine,dark])


def solidbeam():
    """Method II. Cone and cylinder have radius and height equal to the sphere's diameter."""
    start()
    p, beam, pair, single = Part("support"), Part("beam"), Part("pair"), Part("cylinder")
    fulcrum(p,1.58)
    ruler(beam,2,.51,1.58)
    for part,x,start_z in [(pair,-1.02,1.193),(single,.51,.966)]:
        box(part,(x,-.147,(start_z+1.58)/2),(.014,.013,1.58-start_z),"bronze")
        wheel(part,(x,-.111,1.58),.034,.055,"honey")
    pair.add(*ball(.21,(-1.02,-.147,.985),n=24,m=14),"surf")
    box(pair,(-1.02,-.147,.725),(.014,.015,.11),"bronze")
    pair.add(*lathe([(.42,.26),(.002,.68)],32),"terracotta",move(-1.02,-.147))
    for i,c in enumerate(("honey","sunspot","honey")):
        single.add(*lathe([(.42,.546+i*.14),(.42,.686+i*.14)],32),c,move(.51,-.147))
    measuring.done("solidbeam",[p,beam,pair,single])


def sixparts():
    """A sliding counting board. Three pairs make the cylinder. The bracket spans one half."""
    start()
    p, brace, cone, sphere = [Part(name) for name in ("frame","bracket","cone","sphere")]
    box(p,(0,0,.437),(3.44,.21,.874),"inkblue",.046)
    box(p,(0,-.109,.437),(3.35,.02,.785),"aegean",.008)
    for i in range(6):
        x = (i-2.5)*.53
        box(p,(x,-.141,.365),(.494,.056,.476),"sunspot" if i//2==1 else "honey",.015)
        if i%2 == 0:
            box(p,(x+.265,-.131,.365),(1.075,.015,.523),"inkblue")
        if i in (1,3):
            box(p,(x+.265,-.16,.365),(.022,.04,.53),"inkblue")
    box(brace,(-.795,-.162,.743),(1.56,.05,.036),"shell")
    for x in (-1.555,-.035):
        box(brace,(x,-.162,.696),(.038,.05,.106),"shell")
    for x in (-1.325,-.795):
        box(cone,(x,-.20,.365),(.494,.045,.476),"terracotta",.012)
    # A single cone straddles both red tiles. One remaining tile carries a sphere.
    cone.add(*lathe([(.175,.219),(.002,.509)],24),"shell",move(-1.06,-.22))
    box(sphere,(-.265,-.20,.365),(.494,.045,.476),"deepwater",.012)
    sphere.add(*ball(.154,(-.265,-.223,.365),n=16,m=10),"foam")
    measuring.done("sixparts",[p,brace,cone,sphere])
