"""Reading Plato with moving objects. The audience is on -Y. See src/props/modelled/socrates.ts for timing."""
from math import cos, pi, sin

import kit
from kit import Part, ball, lathe, tube
from measuring import arc, bar, disc, done, flat, fresh, move, stroke, turned
from whichlight import box, facing, rod


def begin(name="still"):
    fresh()
    kit.STUFFS.update({name: (rgb, 0.0) for name, rgb in {
        "ink": (.125, .155, .20), "nightblue": (.12, .21, .27), "lagoon": (.20, .41, .46),
        "spray": (.68, .83, .79), "aegean": (.20, .39, .58), "blueglaze": (.26, .53, .66),
        "cinnabar": (.68, .28, .21), "rust": (.49, .20, .16), "umber": (.29, .19, .17),
        "cedar": (.52, .32, .21), "ochre": (.80, .54, .25), "honey": (.94, .75, .41),
        "flax": (.94, .87, .71), "linen": (.99, .95, .82), "marble": (.82, .76, .66),
        "sage": (.42, .55, .34), "cypress": (.21, .36, .30), "earth": (.68, .41, .29),
        "rose": (.81, .57, .45), "haze": (.50, .67, .69), "mist": (.72, .79, .74),
    }.items()})
    return Part(name)


def panel(p, width, height, color="nightblue"):
    box(p, (0, 0, height/2), (width, .10, height), "umber", .016)
    box(p, (0, -.05, height/2), (width-.05, .028, height-.05), color)
    for z in (.06, height-.06):
        box(p, (0, -.068, z), (width-.10, .01, .014), "ochre")


def plinth(p, w, d):
    box(p, (0, 0, .053), (w, d, .106), "umber", .018)
    box(p, (0, 0, .089), (w-.018, d-.018, .022), "honey")
    box(p, (0, 0, .126), (w-.04, d-.04, .052), "marble", .012)


def sail(p, x, z, y, r):
    flat(p, [(x-r, z), (x+r, z), (x+.59*r, z-.3*r), (x-.6*r, z-.3*r)][::-1], y, "ochre")
    flat(p, [(x-.08*r, z+.13*r), (x-.08*r, z+1.36*r), (x-.94*r, z+.13*r)], y, "linen")
    flat(p, [(x+.05*r, z+.13*r), (x+.69*r, z+.13*r), (x+.05*r, z+1.06*r)], y, "linen")


def shieldturn():
    p, water = begin(), Part("frieze")
    panel(p, 3.6, 2.04)
    for k in range(3):
        box(p, (0, -.066, .60+.54*k), (3.38, .01, .515), ["lagoon", "aegean", "lagoon"][k])
    for k in range(16):
        stroke(water, arc(-1.56+.208*k, .096, .105, 12, 168, 7), .015, -.077, "blueglaze")
    sail(water, -1.14, .212, -.08, .085)
    blue, red = Part("round-0"), Part("square-0")
    facing(blue, (0, -.08, 0), .23, .075, "honey", 24)
    facing(blue, (0, -.155, 0), .206, .017, "ink", 24)
    facing(blue, (0, -.172, 0), .187, .02, "aegean", 24)
    for sign in (-1, 1):
        rod(blue, (-.092, -.206, 0), (.064, -.206, sign*.12), .027, "honey")
    box(red, (0, -.118, 0), (.43, .08, .43), "ochre", .025)
    box(red, (0, -.16, 0), (.38, .04, .38), "cinnabar", .022)
    for sign in (-1, 1):
        rod(red, (-.115, -.19, -.115*sign), (.115, -.19, .115*sign), .021, "flax")
    facing(red, (0, -.21, 0), .046, .012, "rust", 10)
    done("shieldturn", [p, blue, red], [water], more=[
        (name, [move(x, 0, .60+.54*k) for k in range(3)]) for name, x in [("round", -.38), ("square", 1.18)]])


def dialogroll():
    """Two title devices for two readings. The coloured strokes have no alphabet."""
    p, page, end = begin(), Part("sheet"), Part("roller")
    panel(p, 3, 1.65, "cypress")
    for x, part in [(-1.14, p), (1.14, end)]:
        for z in (.135, 1.515):
            part.add(*lathe([(.043, -.08), (.088, -.055), (.088, .055), (.043, .08)], 12), "ochre", move(x, -.16, z))
        part.add(*lathe([(.10, .19), (.10, 1.46)], 16), "flax", move(x, -.16))
    box(page, (0, -.152, .825), (2.28, .02, 1.24), "linen")
    for i in range(7):
        z = 1.28-i*.15
        for j in range(6-i%2):
            box(page, (-.52+j*.25, -.17, z), (.135+(j*13+i*7)%8*.012, .008, .038), ["ink", "rust"][i%2])
    box(page, (-.776, -.17, .825), (.014, .01, 1.06), "ochre")
    shield, gate, line = Part("shield"), Part("columns"), Part("line")
    facing(shield, (-1.14, -.27, .825), .197, .025, "honey", 18)
    facing(shield, (-1.14, -.295, .825), .171, .01, "aegean", 18)
    for s in (-1, 1):
        rod(shield, (-1.22, -.32, .825), (-1.09, -.32, .825+s*.092), .02, "honey")
    box(gate, (-1.14, -.27, .825), (.36, .04, .38), "rust", .014)
    for x in (-1.25, -1.14, -1.03):
        box(gate, (x, -.30, .82), (.05, .025, .18), "flax")
    for z in (.7, .94):
        box(gate, (-1.14, -.30, z), (.316, .025, .035), "honey")
    box(line, (.107, -.187, .78), (1.56, .01, .032), "cinnabar")
    done("dialogroll", [p, page, end, shield, gate, line])


def wavegalley():
    p, ship, swell = begin(), Part("galley"), Part("swell")
    panel(p, 3.6, 2.1, "haze")
    sky = Part("weather")
    disc(sky, 1.14, 1.61, .25, -.071, "honey", 24)
    for x, z in [(-1.3, 1.54), (-.9, 1.74), (.78, 1.8)]:
        stroke(sky, [(x-.1, z+.04), (x, z), (x+.095, z+.08)], .024, -.08, "nightblue")
    # The ends turn up. The curved sail is a strip of linen between two yards.
    for z, color in [(.0, "umber"), (.14, "rust"), (.19, "honey")]:
        ship.add(*tube([(-.76, -.235, .96+z), (-.58, -.235, .81+z), (-.39, -.235, .77+z),
                        (.47, -.235, .77+z), (.74, -.235, .94+z)], [.05, .105, .122, .122, .042], 8), color)
    rod(ship, (0, -.21, 1.01), (0, -.21, 1.85), .025, "cedar")
    for s in (-1, 1):
        rod(ship, (0, -.205, 1.82), (.66*s, -.205, 1.05), .01, "flax")
    for z in (1.12, 1.76):
        rod(ship, (-.48, -.27, z), (.48, -.27, z), .023, "ochre")
    for i in range(7):
        def corner(j, k):
            t = k/6
            return ((j-3.5)*(.12+.016*sin(t*pi)), -.27-.124*sin(t*pi), 1.12+.64*t)
        ship.add([corner(j, k) for k in range(7) for j in (i, i+1)],
                 [(k, k+1, k+3, k+2) for k in range(0, 12, 2)], "cinnabar" if i == 3 else "linen")
    facing(ship, (.51, -.335, .94), .07, .025, "linen")
    facing(ship, (.51, -.36, .94), .038, .011, "ink")
    for i in range(5):
        rod(ship, (-.43+.18*i, -.363, .93), (-.61+.18*i, -.4, .58), .017, "ochre")
    for k, (y, base, amp, color) in enumerate([(-.10, .91, .12, "aegean"), (-.43, .72, .18, "lagoon"), (-.47, .48, .10, "nightblue")]):
        edge = [(x, base+amp*sin(x*5+k)+(.195*max(0, 1-((x-.47)/.48)**2)**2 if k == 1 else 0)) for x in
                [-1.74+3.48*i/48 for i in range(49)]]
        dest = swell if k == 1 else sky
        flat(dest, [(edge[0][0], .09), (edge[-1][0], .09), *reversed(edge)], y, color)
        stroke(dest, edge, .035, y-.006, "spray")
    done("wavegalley", [p, ship], [sky, swell])


def swiftstrings():
    p, foot, string = begin(), Part("step-0"), Part("glint-0")
    panel(p, 3.6, 2, "nightblue")
    # One mark per completed step and per string struck. The two rows are read from the left.
    for i in range(6):
        x = -1.44+.30*i
        box(p, (x, -.073, .95), (.255, .01, .016), "lagoon")
        x = .85+.12*i-.30
        rod(p, (x, -.205, .58), (x, -.205, 1.64), .009, "marble")
        facing(p, (x, -.217, 1.64), .029, .04, "ochre", 8)
    for s in (-1, 1):
        p.add(*tube([(.85+s*x, -.15, z) for x, z in [(.26,.4),(.55,.68),(.54,1.16),(.43,1.58),(.49,1.79)]],
                    [.083,.069,.045,.058,.028], 8), "ochre")
    rod(p, (.33,-.15,1.64), (1.37,-.15,1.64), .052, "cedar")
    p.add(*ball(.51, (.85,-.14,.48), (1,.21,.47), 16, 8), "earth")
    rod(p, (.46,-.25,.58), (1.24,-.25,.58), .034, "honey")
    disc(foot, -.091, 0, .067, -.081, "flax", 10, .86)
    disc(foot, .034, 0, .094, -.081, "flax", 12, .83)
    for i in range(4):
        disc(foot, .17-.006*i*i, -.061+.04*i, .024-i*.002, -.081, "honey", 7)
    bar(string, (0,.61), (0,1.60), .05, -.266, "honey")
    disc(string, 0,1.12,.052,-.268,"linen",8)
    done("swiftstrings", [p], [foot, string], more=[
        ("step", [move(-1.44+.30*i, 0, .95+(.18 if i%2 else -.18)) for i in range(6)]),
        ("glint", [move(.55+.12*i) for i in range(6)])])


def wiseprofit():
    p, coin = begin(), Part("coin-0")
    panel(p, 3.5, 1.80)
    for i in range(8):
        x, z = ((i-1)*.54, 1.28) if i < 3 else ((i-5)*.54, .52)
        facing(p, (x, -.07, z), .23, .012, "lagoon", 18)
        facing(p, (x, -.082, z), .205, .01, "ink", 18)
    box(p, (0,-.071,.90), (3.16,.01,.014), "ochre")
    facing(coin, (0,-.098,0), .19, .05, "ochre", 18)
    facing(coin, (0,-.148,0), .165, .018, "honey", 18)
    # Olive spray on each disk.
    rod(coin, (0,-.173,-.12),(0,-.173,.10),.010,"cedar")
    for dx,z in [(-.074,-.034),(.074,-.008),(-.069,.045),(.055,.073)]:
        coin.add(*tube([(0,-.174,z-.032),(dx*.72,-.174,z),(dx,-.174,z+.048)], [.01,.029,.003],5),"cedar")
    done("wiseprofit", [p,coin], more=[("coin", [move((i-1)*.54,0,1.28) for i in range(3)] +
                                       [move((i-2)*.54,0,.52) for i in range(5)])])


def loosebadge():
    p, lion = begin(), Part("lion")
    panel(p, 3.6, 1.84)
    # The rail falls, curves back up and falls into a second hollow.
    path = [(-1.52, .99), (-1.23,.939), (-.95,.803), (-.62,.566), (-.28,.392), (-.08,.36),
            (.12,.386), (.35,.45), (.55,.424), (.84,.282), (1.04,.214), (1.22,.192), (1.39,.222), (1.56,.316)]
    p.add(*tube([(x,-.21,z) for x,z in path], .032, 8), "honey")
    for x,z in path[1::2]:
        rod(p, (x,-.175,.084), (x,-.175,z), .032, "cedar")
    x,z = -1.33,1.334
    facing(lion,(x,-.135,z),.34,.15,"ochre",32)
    facing(lion,(x,-.285,z),.309,.014,"honey",32)
    # Scalloped mane distinguishes the lion from a bear, even at the far end of the rail.
    facing(lion,(x,-.30,z),.248,.02,"rust",16)
    for k in range(12):
        a = k*pi/6
        facing(lion,(x+.223*cos(a),-.311,z+.223*sin(a)),.071,.021,"rust",8)
    for s in (-1, 1):
        facing(lion,(x+s*.146,-.322,z+.126), .069,.01,"ochre",10)
    lion.add(*ball(.172, (x,-.33,z),(.92,.28,1.09),12,6),"ochre")
    for s in (-1,1):
        facing(lion,(x+s*.071,-.383,z+.047),.023,.008,"ink",8)
        facing(lion,(x+s*.045,-.383,z-.077),.06,.008,"flax",10)
    lion.add(*lathe([(.037,0),(.037,.008)],3),"ink",move(x,-.394,z-.03) @ turned(90,"X") @ turned(30))
    done("loosebadge", [p,lion])


def clayboar():
    p, head = begin(), Part("snout")
    plinth(p, 2.54, .96)
    p.add(*ball(.71, (.23,0,.89), (1.04,.54,.73), 16, 9),"earth")
    for x in (-.23, .66):
        for side in (-.17,.17):
            p.add(*lathe([(.092,.152), (.074,.30), (.15,.69)], 7), "rust", move(x,side))
            p.add(*lathe([(.10,.152), (.09,.226)], 7), "ink", move(x,side))
    for i in range(7):
        x = -.31+.143*i
        top = 1.50-.43*(x-.05)**2
        p.add(*tube([(x,0,top-.20),(x+.13,0,top)], [.112,.009], 6), "umber")
    p.add(*tube([(.86,0,1.04), (1.12,0,.94),(1.09,0,.71),(.97,0,.74),(1.0,0,.82)], .035, 6), "rust")
    head.add(*ball(.42,(-.46,0,.91),(1,.76,.89),14,8),"earth")
    head.add(*tube([(-.55,0,.82),(-.88,0,.70),(-1.1,0,.68)], [.268,.174,.13], 12),"earth")
    head.add(*ball(.15,(-1.1,0,.68),(.54,1.18,.96),10,6),"rose")
    for s in (-1,1):
        head.add(*ball(.029,(-1.17,s*.072,.69),n=6,m=4),"umber")
        head.add(*ball(.052,(-.718,s*.235,.955),n=8,m=5),"ink")
        head.add(*ball(.014,(-.749,s*.267,.97),n=6,m=4),"linen")
        head.add(*tube([(-.42,s*.16,1.17),(-.55,s*.25,1.43)], [.127,.012],6),"rust")
        head.add(*tube([(-.80,s*.135,.61),(-.942,s*.233,.66),(-.983,s*.271,.79),(-.945,s*.28,.91)],
                       [.062,.051,.039,.005],7),"linen")
    done("clayboar", [p,head])


def threecrops():
    p = begin()
    panel(p,3.6,1.9)
    fields = []
    for i in range(3):
        field = Part(f"crop-{i}")
        x = (i-1)*1.13
        box(field,(x,-.092,.95),(1.066,.055,1.57),"haze",.018)
        box(field,(x,-.131,.384),(1.063,.026,.426),"earth")
        box(field,(x,-.14,.589),(1.063,.03,.057),"cedar")
        for k in range(3):
            a = x+.302*(k-1)
            if i == 0:
                field.add(*ball(.081,(a,-.164,.465),(1,.32,.64),8,5),"honey")
                continue
            height = (.94 if i == 1 else 1.4) - abs(k-1)*.093
            rod(field,(a,-.164,.60),(a,-.164,height),.016,["ink","cypress","ochre"][i])
            for side in (-1,1):
                b = height-.20+side*.052
                leaf = [(a,b), (a+side*.11,b+.045), (a+side*.14,b+.20), (a+side*.045,b+.14)]
                flat(field, leaf if side>0 else leaf[::-1], -.183, "cypress" if i == 1 else "sage")
            if i == 2:
                for h in range(6):
                    dx = .066 if h%2 else -.066
                    tip = height-.14+.048*h
                    grain = [(a,tip), (a+dx,tip+.024), (a+dx*1.52,tip+.15), (a,tip+.08)]
                    flat(field, grain if dx>0 else grain[::-1], -.19-h*.002, "honey")
        fields.append(field)
    done("threecrops",[p],fields)


def delphisteps():
    p, pebble = begin(), Part("pebble")
    plinth(p,3.5,1.88)
    for k in range(3):
        box(p,(0,0,.20+.096*k),(2.39-.16*k,1.50-.16*k,.096),"flax",.009)
    for x in (-.9,-.54,-.18,.18,.54,.9):
        p.add(*lathe([(.136,.44),(.136,.51),(.098,.51),(.077,1.25),(.128,1.31)],10),"marble",move(x,-.44))
        box(p,(x,-.44,1.334),(.27,.28,.059),"linen")
    box(p,(0,.163,.9),(1.86,.57,.92),"marble")
    box(p,(0,-.13,.914),(.473,.023,.945),"cedar")
    box(p,(0,-.148,.87),(.37,.015,.859),"ink")
    box(p,(0,0,1.42),(2.2,1.22,.121),"ochre")
    for i in range(15):
        box(p,((i-7)*.145,-.62,1.427),(.062,.036,.071),"aegean")
    box(p,(0,0,1.502),(2.32,1.31,.051),"flax")
    p.add([(-1.15,y,1.518) for y in (-.62,.62)]+[(1.15,y,1.518) for y in (-.62,.62)]+[(0,y,1.88) for y in (-.62,.62)],
          [(0,2,4),(1,5,3),(0,1,3,2),(0,4,5,1),(2,3,5,4)],"rust")
    facing(p,(0,-.625,1.667),.104,.018,"honey")
    for s in (-1,1):
        box(p,(0,0,0),(1.27,1.39,.065),"earth",.011,move(s*.58,0,1.713) @ turned(s*17.5,"Y"))
        # Cypress trees at the sides.
        x = 1.406*s
        p.add(*lathe([(.038,.152),(.042,.50)],6),"cedar",move(x,.29))
        p.add(*lathe([(.11,.38),(.198,.62),(.144,1.05),(.012,1.52+.116*s)],8),"cypress",move(x,.29))
    pebble.add(*ball(.092,(0,-.83,.208),(1,.77,.61),12,6),"linen")
    done("delphisteps",[p,pebble])


def agorapath():
    p, stone = begin(), Part("pebble")
    plinth(p,3.6,1.65)
    for x in (-1.16,0,1.16):
        box(p,(x,.257,.205),(.94,.82,.106),"flax",.016)
    # The speaker's platform, a roll, a pot. The stone travels along the near edge.
    for i in range(3):
        box(p,(-1.16,.27+i*.072,.307+i*.102),(.82-i*.07,.734-i*.14,.102),"earth",.006)
    box(p,(-1.16,.43,.792),(.51,.30,.461),"cedar")
    box(p,(-1.16,.43,1.042),(.584,.376,.062),"ochre",.008)
    for i in range(3):
        box(p,(-1.16+.119*(i-1),.272,.79),(.051,.025,.328),"honey")
    box(p,(0,.24,.603),(.64,.066,.69),"linen")
    for i in range(5):
        box(p,(-.026*(i%2),.184,.827-.11*i),(.416-.052*(i%2),.026,.032),"umber")
    for x in (-.33,.33):
        p.add(*lathe([(.067,.258),(.067,1.013)],10),"ochre",move(x,.225))
    jar(p,1.16,.259,.24,.76)
    for i in range(13):
        box(p,((i-6)*.222,-.507,.158),(.124,.021,.011),"cedar")
    stone.add(*ball(.121,(-1.16,-.507,.229),(1,.90,.64),12,6),"linen")
    done("agorapath",[p,stone])


def jar(p, x, base, y, s):
    for outline, c in [
        ([(.19,0),(.19,.064),(.127,.092),(.29,.32),(.332,.55),(.294,.69),(.139,.84),(.142,1.009)],"earth"),
        ([(.14,.97),(.192,1.005),(.192,1.063),(.118,1.063),(.118,.91)],"umber"),
        ([(.315,.432),(.33,.512)],"ink"),
        ([(.335,.569),(.32,.624)],"ink"),
        ([(.205,.78),(.176,.81)],"honey"),
    ]:
        p.add(*lathe([(r*s,z*s) for r,z in outline],16,False,False),c,move(x,y,base))
    p.add(*lathe([(.126*s,.885*s),(.126*s,.919*s)],16),"ink",move(x,y,base))
    for side in (-1,1):
        p.add(*tube([(x+side*s*a,y,base+s*b) for a,b in [(.14,.913),(.292,.997),(.422,.94),(.431,.801),(.264,.639)]],
                    .034*s,7),"umber")


def potterwheel():
    p, clay, finished = begin(), Part("clay"), Part("jar")
    p.add(*lathe([(.71,0),(.706,.068),(.323,.124),(.231,.32),(.542,.378)],18),"cedar")
    wheel = Part("wheel")
    wheel.add(*lathe([(.76,.337),(.794,.367),(.794,.439),(.759,.463)],24),"umber")
    for i in range(12):
        a = i*pi/6
        rod(wheel,(.508*cos(a),.508*sin(a),.463),(.741*cos(a),.741*sin(a),.463),.013,"honey")
    clay.add(*lathe([(.327,.463),(.375,.511),(.351,.676),(.27,.771),(.102,.788)],16),"earth")
    jar(finished,0,.463,0,1.02)
    done("potterwheel",[p,wheel,clay,finished])


def kindroad():
    """The second example in the last question stays hidden until the reader chooses to show it."""
    p, other, way = begin(), Part("town"), Part("way")
    panel(p,3.6,1.96)
    for x in (-.85,.85):
        box(p,(x,-.085,.98),(1.62,.04,1.60),"lagoon",.012)
    # Case, straps, handle and label.
    box(p,(-.85,-.174,.90),(1.23,.135,.847),"earth",.05)
    for x in (-1.23,-.47):
        box(p,(x,-.256,.90),(.107,.039,.84),"umber",.01)
        box(p,(x,-.28,.94),(.146,.024,.147),"honey",.014)
        box(p,(x,-.303,.94),(.089,.019,.069),"cedar")
    p.add(*tube([(-1.06,-.16,1.31),(-1.06,-.16,1.49),(-.64,-.16,1.49),(-.64,-.16,1.31)], .04, 8),"ochre")
    box(p,(0,0,0),(.31,.023,.18),"linen",.009,move(-.84,-.254,.8) @ turned(14,"Y"))
    # A destination, a fork and a dotted route.
    for line in [[(.8,.29),(.8,.78),(1.31,1.19)],[(.8,.78),(.34,1.19)]]:
        stroke(other,line,.148,-.128,"spray")
    box(other,(1.31,-.165,1.32),(.376,.06,.34),"linen")
    flat(other,[(1.04,1.472),(1.58,1.472),(1.31,1.717)],-.208,"rust")
    box(other,(1.31,-.206,1.26),(.11,.032,.193),"cedar")
    for x,z in [(.33,1.51),(.46,.59),(1.33,.49)]:
        bar(other,(x,z-.16),(x,z+.05),.05,-.13,"umber")
        disc(other,x,z+.046,.108,-.136,"sage",10,1.24)
    for i in range(8):
        k=max(i-3,0)
        disc(way,.8+.109*k,.34+.14*min(i,3)+.09*k,.045,-.151,"rust",10)
    done("kindroad",[p],[other,way])
