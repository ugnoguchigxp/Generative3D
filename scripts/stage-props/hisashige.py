"""What the maker of the archer doll made besides: lamps that air works, a pump, clocks. Metres, Z up, audience at -Y.
How the parts go, and about what, is in src/props/modelled/hisashige.ts."""
import json
import os
from math import cos, degrees, pi, sin
from random import Random

from mathutils import Matrix, Vector

import kit
import measuring
from karakuri import OWN, Part, body, both, lapels, scaled, small_head
from kit import ball, lathe, rings, tube
from signs import ribbon
from measuring import bar, bent, disc, flat, move, stroke, turned
from whichlight import box, facing, rod

OWN = {
    **OWN,
    "brassy": (0.78, 0.62, 0.34), "brass-deep": (0.58, 0.43, 0.23), "metal-mouse": (.67, .59, .49), "mouse-deep": (.40, .33, .29),
    "oil": (0.86, 0.66, 0.28), "oil-deep": (0.70, 0.50, 0.22), "air": (0.70, 0.82, 0.86), "air-pale": (0.86, 0.93, 0.94),
    "hollow": (0.20, 0.20, 0.24), "ember": (0.92, 0.58, 0.26), "core": (1.0, 0.95, 0.76), "halo": (0.40, 0.33, 0.27), "halo-in": (0.62, 0.48, 0.31),
    "night-wall": (0.17, 0.18, 0.24), "glassy": (0.72, 0.80, 0.80), "wax": (0.92, 0.87, 0.74),
    "stoneware": (0.55, 0.54, 0.51), "stone-deep": (0.42, 0.42, 0.41), "tub": (0.70, 0.54, 0.37), "tub-deep": (0.55, 0.40, 0.27), "hoop": (0.50, 0.47, 0.31),
    "char": (0.15, 0.13, 0.13), "ash": (0.42, 0.41, 0.41), "ash-pale": (0.58, 0.57, 0.56), "pickle": (0.86, 0.74, 0.40),
    "water": (0.60, 0.76, 0.82), "water-deep": (0.38, 0.57, 0.66), "roof-tile": (0.33, 0.36, 0.40), "roof-lit": (0.43, 0.46, 0.50), "lime": (0.87, 0.84, 0.76),
    "daytime": (0.88, 0.75, 0.48), "daytime-low": (0.80, 0.62, 0.38), "nighttime": (0.20, 0.24, 0.34), "nighttime-low": (0.27, 0.32, 0.43),
    "tag": (0.95, 0.91, 0.80), "inkline": (0.22, 0.19, 0.20), "sunny": (0.95, 0.72, 0.34), "moony": (0.90, 0.88, 0.80),
    "enamel": (0.29, 0.42, 0.46), "enamel-lit": (0.40, 0.55, 0.57), "shell": (0.74, 0.71, 0.69),
    "sheath": (0.17, 0.15, 0.16), "sheath-in": (0.60, 0.46, 0.33), "steely": (0.66, 0.68, 0.70),
    "fire-smoke": (0.27, 0.23, 0.24), "smoke-lit": (0.66, 0.65, 0.64), "fire-far": (0.72, 0.36, 0.22), "fire": (0.90, 0.56, 0.28), "fire-in": (0.98, 0.82, 0.50), "burnt-wall": (0.24, 0.20, 0.20), "ruin": (0.27, 0.26, 0.26), "ruin-far": (0.40, 0.39, 0.39), "burnt-roof": (0.15, 0.14, 0.17),
    "shell-iron": (0.30, 0.31, 0.33), "amber": (0.72, 0.47, 0.22), "amber-deep": (0.36, 0.21, 0.13), "signwood": (0.74, 0.58, 0.40), "rainy": (0.62, 0.70, 0.76), "fuji": (0.42, 0.50, 0.58), "snow": (0.93, 0.95, 0.96), "snow-low": (0.74, 0.82, 0.88), "lantern-red": (0.74, 0.36, 0.28), "lamp-in": (0.96, 0.80, 0.52),
}


def start():
    measuring.fresh()
    kit.STUFFS.update({key: (rgb, 0.0) for key, rgb in OWN.items()})


# --- the show ---
def coin(p, x, y, z, tilt, way, r=.075, both=False):
    to = move(x, y, z) @ turned(way) @ turned(tilt, "X")
    p.add(*lathe([(r, 0), (r*.97, .014)], 7, low=both), "gilt-deep", to)
    q = r*.34
    p.add([(-q, -q, .0155), (q, -q, .0155), (q, q, .0155), (-q, q, .0155)], [(0, 1, 2, 3)], "soot", to)


def showfront():
    """The front of a show of dolls: a picture over the door, lanterns, and the money that comes in. Or the same in the rain."""
    start()
    p, full, wet = Part("house"), Part("sign-full"), Part("sign-rain")
    box(p, (0, .30, .02), (3.4, 1.9, .04), "plank-deep")
    for x in (-1.45, 1.45):
        box(p, (x, .30, 1.10), (.10, .10, 2.16), "timber")
    box(p, (0, .34, 1.62), (2.9, .05, .86), "plank")
    box(p, (0, .30, 2.12), (3.2, .34, .06), "roof-tile")
    box(p, (0, .26, 2.17), (3.0, .22, .05), "roof-lit")
    box(p, (0, .75, .62), (2.8, .03, 1.16), "soot")
    # Cloths before the door.
    for i in range(5):
        x = -1.16+.58*i
        low = .74+.02*(i % 2)
        p.add([(x-.27, .32, 1.20), (x, .30, 1.20), (x+.27, .32, 1.20), (x-.26, .32, low), (x+.01, .28, low-.02), (x+.26, .32, low)],
              [(0, 3, 4, 1), (1, 4, 5, 2), (1, 4, 3, 0), (2, 5, 4, 1)], "curtain" if i % 2 else "curtain-deep")
        disc(p, x, .98, .10, .272, "collar", 12)
        disc(p, x, .98, .062, .268, "curtain" if i % 2 else "curtain-deep", 10)
    for x in (-1.22, 1.22):
        p.add(*lathe([(.06, 0), (.13, .08), (.13, .22), (.06, .30)], 8), "lantern-red", move(x, .10, 1.62))
        p.add(*lathe([(.132, .12), (.132, .18)], 8, False, False), "lamp-in", move(x, .10, 1.62))
    # The picture: the archer; and the mountain that one sees from Edo.
    y = .305
    for q, c in [(full, "collar"), (wet, "ash-pale")]:
        flat(q, [(-1.0, 1.26), (1.0, 1.26), (1.0, 2.0), (-1.0, 2.0)], y, c)
    flat(full, [(-.60, 1.30), (-.02, 1.30), (-.18, 1.58), (-.44, 1.58)], y-.004, "hakama")
    flat(full, [(-.46, 1.58), (-.16, 1.58), (-.12, 1.76), (-.50, 1.76)], y-.006, "kimono")
    disc(full, -.31, 1.85, .105, y-.008, "gofun", 14)
    flat(full, [(-.43, 1.86), (-.19, 1.86), (-.22, 1.95), (-.31, 1.985), (-.40, 1.95)], y-.010, "hair")
    stroke(full, [(-.16, 1.72), (.10, 1.70)], .07, y-.008, "kimono-deep")
    stroke(full, [(.04, 1.96), (.13, 1.84), (.15, 1.70), (.13, 1.56), (.04, 1.42)], .026, y-.010, "soot")
    stroke(full, [(-.10, 1.70), (.44, 1.70)], .016, y-.012, "soot")
    for k, (r, c) in enumerate([(.17, "soot"), (.12, "paperwhite"), (.055, "lantern-red")]):
        disc(full, .72, 1.68, r, y-.006-.003*k, c, 16)
    flat(wet, [(-.86, 1.30), (.86, 1.30), (.16, 1.90), (-.16, 1.90)], y-.004, "fuji")
    flat(wet, [(-.16, 1.90), (-.35, 1.737), (-.18, 1.77), (-.06, 1.70), (.08, 1.77), (.22, 1.70), (.35, 1.737), (.16, 1.90)], y-.008, "snow")
    # The money: a heap that is as high as the picture in the end, and what falls on it.
    heap, few, rain = Part("heap"), Part("few"), Part("rain")
    rng = Random(8)
    top, wide = 1.20, .84
    slope = [(wide, 0), (wide*.92, .30), (wide*.72, .66), (wide*.42, .98), (.03, top)]
    heap.add(*lathe(slope, 14, low=False), "gilt-deep", move(0, -.42, .04))
    for i in range(33):
        t = (i+.5)/33
        a = i*2.39996
        z = top*(1-(1-t)**.5)
        r = next(a+(b-a)*(z-low)/(high-low) for (a, low), (b, high) in zip(slope, slope[1:]) if z <= high)+.012
        x, y0 = r*cos(a), r*sin(a)
        if y0 > .30*r+.1:
            continue
        coin(heap, x, -.42+y0, max(.05+z, .16), rng.uniform(42, 62), degrees(a)+90, .122)
    fall = Part("fall-0")
    for i in range(6):
        coin(fall, -.45+.18*i, -.50+.11*(i % 3), 1.5+.17*((i*3) % 4), rng.uniform(20, 70), rng.uniform(0, 360), .080, True)
    box(few, (0, -.45, .10), (.62, .42, .04), "soot")
    for x, y0, w, d in [(-.31, -.45, .03, .42), (.31, -.45, .03, .42), (0, -.66, .62, .03)]:
        box(few, (x, y0, .17), (w, d, .20), "oak")
    box(few, (0, -.22, .30), (.62, .03, .42), "oak")
    coin(few, 0, -.24, .36, 90, 0, .10)
    for i in range(30):
        x, y0, z = rng.uniform(-1.65, 1.65), rng.uniform(-.62, .10), rng.uniform(.25, 2.2)
        long = rng.uniform(.20, .34)
        rain.add([(x, y0, z), (x+.008, y0, z), (x-.05+.008, y0, z-long), (x-.05, y0, z-long)], [(0, 3, 2, 1), (0, 1, 2, 3)], "rainy")
    for x, y0, r in [(-1.0, -.38, .30), (.95, -.42, .26), (.25, -.55, .2)]:
        few.add([(x+r*cos(2*pi*i/14), y0+r*.4*sin(2*pi*i/14), .044) for i in range(14)], [tuple(range(14))], "rainy")
    measuring.done("showfront", [p, heap, fall, few], [full, wet, rain], more=[("fall", [move(), move(.09, -.08, .05), move(-.10, .05, .12)])])


def threetricks():
    """Three stands: what a spring, air and water did in the show, and what they did later."""
    start()
    stand = Part("stand-0")
    places = (-1.12, 0, 1.12)
    stand.add(*lathe([(.415, 0), (.421, .04), (.359, .12), (.332, .363), (.432, .45), (.432, .50)], 12, False), "lacquer")
    for z, r in [(.043, .422), (.448, .433)]:
        stand.add(*lathe([(r, z), (r, z+.014)], 12, False, False), "gilt-deep")
    foot = .50
    old = [Part(f"old-{i}") for i in range(3)]
    new = [Part(f"new-{i}") for i in range(3)]
    # The archer.
    x = places[0]-.06
    body(old[0], x, foot, .78, 12)
    small_head(old[0], scaled((x, -.02, foot+.705), .144) @ turned(-52))
    for a,b in [((x+.104, -.06, 1), (x+.34, -.218, 1)), ((x-.123, -.036, .993), (x+.072, -.236, 1))]:
        old[0].add(*tube([a,b], [.078, .057], 7), "kimono")
        old[0].add(*ball(.042, b, n=7, m=4), "gofun")
    top, grip, low = (x+.28, -.22, 1.40), (x+.375, -.22, 1), (x+.28, -.22, .68)
    old[0].add(*tube(kit.curve([top,grip,low], 4), .012, 5), "gilt-deep")
    old[0].add(*tube([top,(x+.072,-.236,1),low], .005, 4), "thread")
    rod(old[0], (x+.066, -.245, 1), (x+.465, -.245, 1), .008, "straw", 4)
    old[0].add(*tube([(x+.465, -.245, 1), (x+.52, -.245, 1)], [.019,.001], 5), "slate")
    # The bellows and perch stay still when the bird sings.
    base, bird = old[1], Part("bird")
    for z, w, d, h, c in [(.524, .66, .388, .048, "lacquer"), (.609, .45, .35, .13, "oak"),
                          (.681, .476, .367, .016, "gilt"), (.703, .506, .38, .029, "lacquer-lit")]:
        box(base, (0, 0, z), (w,d,h), c)
    for i in range(5):
        box(base, (-.237-.02*i, 0, .612), (.014, .29, .112), "rust" if i%2 else "lacquer-lit")
    for i in range(7):
        bar(base, (-.079+.026*i, .576), (-.079+.026*i, .646), .011, -.177, "lacquer")
    for u in (-.174,.174):
        disc(base, u, .614, .022, -.178, "gilt", 8)
    base.add(*lathe([(.083,.714),(.083,.738),(.028,.77),(.018,.898),(.042,.917)], 10), "brassy")
    rod(base, (0, -.113, .914), (0, .109, .914), .022, "oak-deep", 8)
    for y in (-.053,.053):
        rod(base, (.028,y,1.00), (.0,y,.924), .009, "gilt-deep")
        rod(base, (-.021,y,.929), (.031,y,.93), .008, "gilt")
    # Blue-green back, pale throat, layered pinion and a fan of three long feathers.
    bird.add(*ball(1,(0,0,1.088),(.183,.115,.139),12,7), "teal", move(0,0,1.088) @ turned(-18, "Y") @ move(0,0,-1.088))
    bird.add(*ball(1,(.068,0,1.064),(.125,.106,.106),10,5), "collar")
    bird.add(*ball(1,(.137,0,1.212),(.108,.10,.11),11,6), "teal")
    for k in (-1,0,1):
        bird.add(*tube([(-.118,.022*k,1.09), (-.302,.058*k,1.141),(-.397+.028*abs(k),.078*k,1.178)],
                       [.038,.03,.012], 6), "curtain-deep" if k else "enamel")
    for sign in (-1,1):
        bird.add(*ball(1,(-.046,sign*.092,1.104),(.128,.04,.078),9,5), "enamel")
        if sign > 0:
            continue
        for k in range(4):
            bird.add(*tube([(-.002,sign*.125,1.065+.023*k),(-.135,sign*.109,1.066+.024*k),(-.227,sign*.074,1.075+.021*k)],
                           [.016,.018,.002],5), "curtain-deep" if k%2 else "teal")
        bird.add(*ball(1,(.18,sign*.081,1.19),(.051,.013,.028),8,4), "collar")
        for r, ofs, c in [(.025,.094,"gilt"),(.018,.099,"hair"),(.005,.105,"paperwhite")]:
            disc(bird, .178+(r<.01)*.005, 1.235+(r<.01)*.007, r, -ofs, c, 9)
    for sign,c in [(1,"gilt"),(-1,"gilt-deep")]:
        bird.add(*tube([(.221,0,1.206+.012*sign),(.308,0,1.218+.024*sign)], [.022,.002],6), c)
    # The wheel has two wooden rims with buckets between them. The falling water
    # strikes the right-hand buckets. The dancer is driven from below the dais.
    wheel, dancer = Part("wheel"), Part("dancer")
    cx, cz = places[2]+.10, foot+.30
    for y in (-.165,-.035):
        wheel.add(*lathe([(.175,-.012),(.205,-.012),(.205,.012),(.175,.012),(.175,-.012)], 16, False, False),
                  "cherry", move(cx,y,cz) @ turned(90,"X"))
    for i in range(12):
        to = move(cx,-.1,cz) @ turned(-30*i,"Y")
        box(wheel, (.209,0,0), (.046,.145,.014), "oak", 0, to)
        if not i%2:
            box(wheel, (.106,0,0), (.161,.04,.016), "cherry-deep", 0, to)
        disc(wheel,cx+.19*cos(i*pi/6),cz+.19*sin(i*pi/6),.006,-.179,"brass-deep",6)
    facing(wheel,(cx,.024,cz),.044,.216,"cherry-deep",10)
    facing(wheel,(cx,-.19,cz),.026,.014,"gilt",10)
    tray = old[2]
    box(tray, (places[2], 0, .523), (.78, .4, .046), "lacquer-lit")
    box(tray, (places[2]+.095, 0, .55), (.584, .364, .016), "water-deep")
    for y in (-.19,.19):
        box(tray,(places[2],y,.566),(.78,.024,.04),"oak")
        box(tray,(places[2],y,.587),(.78,.025,.006),"gilt")
    for x in (places[2]-.196,places[2]+.38):
        box(tray,(x,0,.57),(.017,.36,.04),"oak")
    for dx in (-.118,.118):
        rod(tray,(cx+dx,.026,.545),(cx,.026,.805),.021,"timber",5)
    box(tray,(1.459,.093,.915),(.049,.047,.737),"timber")
    tray.add(*tube([(1.459,.102,1.261),(1.423,-.104,1.222)], .032, 8), "bamboo")
    tray.add(*tube(kit.curve([(1.423,-.104,1.221),(1.411,-.104,1.173),(1.406,-.104,.944),(1.444,-.104,.568)],3),
                    [.014,.018,.019,.018,.018,.016,.014,.012,.012,.025], 5), "water")
    x = .856
    tray.add(*lathe([(.115,.543),(.115,.593),(.083,.603)], 12), "gilt-deep",move(x,-.054))
    to = scaled((x,-.054,.601),.375,deep=.81)
    dancer.add(*lathe([(.27,0),(.253,.099),(.165,.36),(.226,.604),(.091,.733)], 12), "rose", to)
    dancer.add(*lathe([(.268,.027),(.262,.056)], 12, False, False), "vermilion", to)
    lapels(dancer,to)
    dancer.add(*lathe([(.203,.29),(.21,.424)], 10), "gilt", to)
    dancer.add(*lathe([(.218,.331),(.218,.369)], 10, False, False), "pine", to)
    small_head(dancer,scaled((x,-.062,.954),.098) @ turned(-75), dancer=True)
    for side in (-1,1):
        tip = (.35*side,-.27,.614+side*.126)
        dancer.add(*tube([(.12*side,0,.62),(.32*side,-.22,.59+side*.12)],.106,7), "rose",to)
        dancer.add(*rings([[(side*.253+.104*cos(a),-.165+.078*sin(a),z) for a in (i*pi/4 for i in range(8))]
                           for z in (.27+side*.09,.619+side*.10)]), "rose", to)
        dancer.add(*ball(.064, tip, n=6, m=4), "gofun",to)
        for u,v in ((.23,.452),(.286,.39),(.092,.183)):
            dancer.add(*ball(.026,(side*u,-.24,v+side*.076),n=5,m=3),"collar",to)
    # An open fan in the raised hand.
    for i in range(6):
        a,b = (pi*(.23+k*.09) for k in (i,i+1))
        dancer.add([(.35,-.283,.736),(.35+.295*cos(a),-.31,.736+.295*sin(a)),(.35+.295*cos(b),-.31,.736+.295*sin(b))],
                   [(0,1,2)],"vermilion" if i%2 else "gilt",to)
    # The clock.
    x = places[0]
    new[0].add(*lathe([(.36, 0), (.33, .13), (.18, .15), (.18, .20)], 6, False), "lacquer", move(x, 0, foot))
    new[0].add(*lathe([(.21, .20), (.21, .52), (.25, .55)], 6, False), "brass-deep", move(x, 0, foot))
    for k in (0, 1, 5):
        panel = move(x, 0, foot) @ turned(60*k)
        new[0].add([(-.143, -.309, .024), (.143, -.309, .024), (.133, -.294, .114), (-.133, -.294, .114)],
                   [(0, 1, 2, 3)], "shell", panel)
        new[0].add([(-.105, -.313, .035), (.07, -.313, .035), (-.035, -.302, .094)], [(0, 1, 2)], "fuji", panel)
        to = move(x, 0, foot+.33) @ turned(60*k) @ move(0, -.184, 0) @ turned(90, "X")
        for q, h, c in [(.095, .006, "gilt"), (.074, .010, "paperwhite" if k == 1 else "daytime")]:
            new[0].add([(q*cos(2*pi*i/10), q*sin(2*pi*i/10), h) for i in range(10)], [tuple(range(10))], c, to)
        new[0].add([(-.006, -.01, .014), (.006, -.01, .014), (.006, .056, .014), (-.006, .056, .014)], [(0, 1, 2, 3)], "soot", to)
    for a in (45, 135):
        line = [(x+.19*cos(t)*cos(a*pi/180), .19*cos(t)*sin(a*pi/180), foot+.55+.24*sin(t)) for t in [pi*i/4 for i in range(5)]]
        new[0].add(*tube(line, .008, 3), "gilt")
    new[0].add(*ball(.036, (x-.08, -.04, foot+.68), n=5, m=4), "lantern-red")
    new[0].add(*ball(.030, (x+.07, -.05, foot+.70), n=5, m=4), "moony")
    for z, r in [(.145,.32),(.216,.22),(.522,.241)]:
        new[0].add(*lathe([(r,z-.012),(r,z+.006)], 6,False,False), "gilt",move(x,0,foot))
    # The lamp.
    s = .47
    to = scaled((0, 0, foot), s)
    new[1].add(*lathe([(.31, 0), (.31,.06), (.28,.075), (.28,.40), (.18,.52), (.167,.64), (.205,.68), (.068,.74), (.05, 1.24), (.13, 1.34)], 9, False), "brassy", to)
    for z,r in [(.06,.32),(.39,.295),(.72,.19),(1.34,.16),(1.96,.135)]:
        new[1].add(*lathe([(r,z-.02),(r,z+.017)],9,False,False),"brass-deep" if z<1.9 else "glassy",to)
    for k in range(2):
        a = pi*k
        new[1].add(*tube([(r*cos(a), -r*sin(a), z) for r, z in [(.12, 1.36), (.18, 1.74), (.13, 1.98)]], .012, 3), "glassy", to)
    new[1].add(*lathe([(.03, 1.36), (.085, 1.46), (.006, 1.80)], 6, False), "ember", to)
    new[1].add(*lathe([(.045, 1.44), (.005, 1.64)], 4, False), "core", move(0, -.05) @ to)
    # The pump, and its water.
    x = places[2]
    box(new[2], (x-.20, 0, foot+.27), (.14, .14, .54), "timber")
    box(new[2], (x-.05, 0, foot+.18), (.16, .13, .36), "cherry")
    rod(new[2], (x-.20, 0, foot+.54), (x-.20, 0, foot+.72), .018, "timber-deep", 4)
    rod(new[2], (x-.32, 0, foot+.70), (x-.08, 0, foot+.70), .016, "timber", 4)
    line = [(x-.10, -.10, foot+.24), (x+.06, -.10, foot+.56), (x+.15, -.06, foot+.76), (x+.26, 0, foot+.80), (x+.35, 0, foot+.60), (x+.38, 0, foot+.01)]
    new[2].add(*tube(line[:2], [.034, .024], 4), "brass-deep")
    for z in (.055,.333):
        box(new[2],(x-.13,0,foot+z),(.326,.152,.024),"brass-deep")
    new[2].add(*lathe([(.075,.36),(.075,.47),(.065,.485)],8), "cherry-deep",move(x-.05,0,foot))
    facing(new[2],(x-.1,0,foot+.24),.049,.135,"gilt",8)
    new[2].add(*tube(kit.curve(line[1:],3), [.017+.002*k for k in range(13)], 4), "water")
    measuring.done("threetricks", [stand, *old, bird, wheel, dancer, *new], more=[("stand", [move(x) for x in places])])


# --- what one can carry ---
def foldcandle():
    """A stand for a candle, of brass: shut, it is a thin bundle; its three legs open like a fan, and its post is of three pieces."""
    start()
    p = Part("table")
    box(p, (0, 0, .03), (2.8, 1.5, .06), "timber", .012)
    for y in (-.42, .0, .44):
        box(p, (0, y, .061), (2.7, .008, .004), "timber-deep")
    parts = []
    foot, long = .075, .62
    for k in range(3):
        # Each lies to +x; the fan turns them about the foot of the post.
        leg = Part(f"leg-{k}")
        z = foot+.022*k
        leg.add([(u, v, w) for w in (z, z+.016) for u, v in [(-.05, -.05), (.16, -.085), (long, 0), (.16, .085), (-.05, .05)]],
                [(4, 3, 2, 1, 0), (5, 6, 7, 8, 9), (0, 1, 6, 5), (1, 2, 7, 6), (2, 3, 8, 7), (3, 4, 9, 8), (4, 0, 5, 9)], "brassy" if k % 2 == 0 else "gilt")
        # Engraved leaves on the brass fan feet and the stud that joins them.
        tip = z+.017
        for side in (-1,1):
            leg.add([(x,side*y,tip) for x,y in [(.062,.006),(.194,.062),(.537,.005),(.192,.042)]],
                    [(0,1,2,3)[::-side]],"brass-deep")
        for x,r in ((.132,.031),(.385,.014),(.543,.009)):
            leg.add(*lathe([(r,tip),(r*.74,tip+.003)],12,False), "gilt-deep",move(x))
        parts.append(leg)
    p.add(*lathe([(.065,.06),(.065,.075),(.029,.08),(.029,.14),(.077,.14),(.072,.15)],20),"brass-deep")
    base = foot+.075
    for k in range(3):
        # Upright in the file, one over the other.
        post = Part(f"post-{k}")
        z = base+.46*k
        box(post, (0, .034*k-.034, z+.23), (.060-.006*k, .026, .50), "brassy" if k % 2 else "gilt", .005)
        y = .034*k-.049
        facing(post,(0,y+.029,z),.036,.041,"brass-deep",16)
        facing(post,(0,y-.01,z),.023,.01,"gilt",16)
        disc(post,0,z,.011,y-.021,"lacquer-lit",10)
        for side in (-1,1):
            bar(post,(side*.015,z+.065),(side*.015,z+.389),.004,y,"brass-deep")
        for v in (.055,.409):
            box(post,(0,y+.015,z+v),(.065,.032,.022),"brass-deep",.003)
        parts.append(post)
    dish = Part("dish")
    top = base+1.40
    dish.add(*lathe([(.05, 0), (.147,.004), (.20, .012), (.221,.028), (.23,.048), (.23,.053),
                     (.222,.058), (.214,.052), (.19,.028), (.103,.022)], 32), "brassy", move(0, .034, top))
    for r,z in [(.227,.047),(.048,.09)]:
        ferrule(dish,move(0,.034,top),r,z,.013,n=24)
    dish.add(*lathe([(.046, .03), (.046, .10)], 8), "brass-deep", move(0, .034, top))
    candle, fire = Part("candle"), Part("flame")
    candle.add(*lathe([(.036,.06),(.046,.32),(.053,.395),(.048,.416),(.040,.418),(.025,.403)], 18), "wax", move(0, .034, top))
    for i in range(6):
        a = i*pi/3
        candle.add(*ball(1,(.049*cos(a),.034+.049*sin(a),top+.387-.008*i),(.006,.006,.019+.008*i),7,5),"wax")
    rod(candle, (0, .034, top+.40), (0, .034, top+.44), .008, "soot", 5)
    fire.add(*lathe([(.012,0),(.034,.023),(.041,.051),(.038,.085),(.028,.111),(.009,.17),(.002,.20)], 14), "ember", move(0, .034, top+.43))
    fire.add(*lathe([(.006, .02), (.022, .055), (.003, .13)], 6), "core", move(0, .0, top+.43))
    measuring.done("foldcandle", [p, *parts, dish, candle], [fire])


# --- the tubs ---
def tub(p, x, y, s=1.0):
    to = scaled((x, y, 0), s)
    n = 28
    p.add(*lathe([(.34, 0), (.42, .80), (.385, .80), (.37, .70)], n), "tub", to)
    for z, q in [(.10, .357), (.56, .403), (.66, .413)]:
        p.add(*lathe([(q, z-.02), (q+.012, z), (q, z+.02)], n, False, False), "hoop", to)
    for z,r in [(.10,.357),(.56,.403),(.66,.413)]:
        p.add(*lathe([(r+.012,z-.004),(r+.012,z+.005)],n,False,False),"straw",to)
    for i in range(n):
        a = 2*pi*(i+.5)/n
        if sin(a) < .1:
            p.add(*tube([(.339*cos(a), .339*sin(a), .02), (.417*cos(a), .417*sin(a), .79)], .0045, 3), "tub-deep", to)


def stone(p, x, y, z, s, seed):
    rng = Random(seed)
    places, faces = ball(1, (0, 0, 0), (s, s*.85, s*.62), 14, 9)
    p.add([(a*rng.uniform(.93, 1.06), b*rng.uniform(.93, 1.06), c*rng.uniform(.95, 1.04)) for a, b, c in places], faces, "stoneware", move(x, y, z))


def pickletubs():
    """All that a fire left: two tubs of pickles. And long after: what lifts the stone from such a tub with one hand."""
    from table_food import pickled_radish

    start()
    burnt, one, weight = Part("burnt"), Part("tub-0"), Part("weight-0")
    p = Part("ground")
    p.add([(1.62*cos(2*pi*i/22), .82*sin(2*pi*i/22), z) for z in (0, .02) for i in range(22)], [tuple(range(22, 44))]+[(i, (i+1) % 22, 22+(i+1) % 22, 22+i) for i in range(22)], "ash")
    tub(one, 0, 0)
    stone(weight, 0, 0, .90, .26, 1)
    weight.add(*lathe([(.36,.72),(.36,.754),(.355,.765)],28),"tub-deep")
    for k in range(-2,3):
        x = k*.126
        length = (.35**2-x**2)**.5
        rod(weight,(x,-length,.766),(x,length,.766),.004,"oak",4)
    # Two of them after the fire; the third is that in the press.
    three = [move(-.44, -.12), move(.46, .02) @ turned(140), move()]
    rng = Random(3)
    for a, b, r in [((-1.45, .45, .05), (-1.05, .30, 1.15), .055), ((1.38, .50, .05), (1.20, .42, 1.42), .060), ((-1.3, -.42, .06), (-.35, -.62, .10), .05),
                    ((.95, -.50, .06), (1.5, .05, .12), .05), ((-1.1, .52, .72), (.2, .60, 1.02), .045)]:
        burnt.add(*tube([a, tuple((u+v)/2+rng.uniform(-.02, .02) for u, v in zip(a, b)), b], [r, r*.86, r*.5], 5), "char")
    for _ in range(6):
        x, y = rng.uniform(-1.4, 1.4), rng.uniform(-.66, .5)
        s = rng.uniform(.03, .075)
        box(burnt, (x, y, .02+s*.4), (s*1.9, s*1.2, s), "char" if rng.random() < .6 else "ash-pale", 0, move(x, y) @ turned(rng.uniform(0, 90)) @ move(-x, -y))
    puff = Part("smoke-0")
    for i, (dx, dz, r, c) in enumerate([(-.05, .05, .52, "smoke"), (.12, .16, .36, "smoke-lit")]):
        line = []
        for k in range(35):
            a = 2*pi*k/35
            q = r*(.84+.18*abs(sin(3.5*a+i)))
            line.append((dx+q*cos(a), dz+q*sin(a)*.86))
        flat(puff, line, -.80-.003*i, c)
    clouds = [move(-.6+.62*k, -.02*k, .72+.10*(k % 2)) for k in range(3)]
    # The press: a screw that a crank turns by a worm, and the stone that hangs on it.
    frame, crank, hung = Part("press"), Part("crank"), Part("hung")
    # Radishes, that one sees while the lid is up.
    radish = pickled_radish(detail=8, rows=6)
    radish.name = "radish-0"
    pickles = [move(dx, dy, .679) @ turned(yaw) for dx, dy, yaw in
               ((-.17, -.10, -7), (.04, -.16, 12), (.17, -.03, -19), (-.10, .074, 15), (.10, .115, -12))]
    for x in (-.62, .62):
        box(frame, (x, .05, .93), (.10, .12, 1.86), "cherry-deep")
        box(frame, (x, .05, .04), (.16, .70, .08), "cherry-deep")
    box(frame, (0, .05, 1.84), (1.40, .16, .12), "cherry")
    box(frame, (0, -.09, 1.62), (.30, .10, .26), "cherry")
    for side in (-1,1):
        x = side*.62
        for z in (.16,1.77):
            box(frame,(x,.05,z),(.117,.135,.065),"shell-iron")
            facing(frame,(x,-.016,z),.016,.01,"gilt",9)
        rod(frame,(side*.4,.05,1.8),(x,.05,1.567),.035,"oak",4)
    # Show the wooden gear behind the handle. The pitch of the screw is the
    # travel of the hanging rod in one full turn of the crank.
    facing(frame,(0,-.14,1.62),.138,.028,"timber-deep",24)
    edge = []
    for i in range(14):
        for off,r in [(-.35,.119),(-.21,.146),(.21,.146),(.35,.119)]:
            a = (i+off)*pi/7
            edge.append((r*cos(a),1.62+r*sin(a)))
    crank.add(*rings([[(u,y,v) for u,v in edge] for y in (-.169,-.207)]),"oak")
    bent(crank,0,1.62,.087,.099,0,360,-.209,"gilt",32)
    for k in range(5):
        a = k*2*pi/5
        disc(crank,.062*cos(a),1.62+.062*sin(a),.015,-.21,"timber-deep",10)
    facing(crank,(0,-.21,1.62),.039,.042,"brass-deep",14)
    rod(hung, (0, .05, .92), (0, .05, 1.80), .030, "cherry-deep", 7)
    hung.add(*tube([(.031*cos(i*pi/8),.05+.031*sin(i*pi/8),1.085+.10*i/16)
                    for i in range(109)],.013,5),"cherry")
    for side in (-1,1):
        hung.add(*tube([(0,.05,1.116),(side*.21,.038,.998),(side*.268,.02,.796),(side*.27,0,.764)],.017,6),"hoop")
    ferrule(hung,move(0,.05),.062,1.11,.059)
    ferrule(crank,move(.24,-.412,1.62) @ turned(-90,"X"),.037,.016,.03)
    crank.add(*tube([(0, -.17, 1.62), (0, -.26, 1.62)], .030, 7), "gilt-deep")
    crank.add(*tube([(0, -.25, 1.62), (.24, -.25, 1.62)], .024, 6), "gilt-deep")
    crank.add(*tube([(.24, -.25, 1.62), (.24, -.42, 1.62)], .034, 7), "cherry")
    measuring.done("pickletubs", [p, burnt, one, weight, frame, crank, hung, radish], [puff],
                   more=[("tub", three), ("weight", three), ("smoke", clouds), ("radish", pickles)])


# --- lamps that air works ---
BELLY, DISH, MOUTH = (-.42, 1.16), (.62, .74), (.40, 1.00)
FULL, OPENING = .845, .80


def ferrule(p, to, radius, z, height, color="gilt-deep", n=16):
    """Raised bands on turned brass and wood."""
    p.add(*lathe([(radius*.97, z-height/2), (radius*1.035, z-height*.31),
                  (radius*1.035, z+height*.31), (radius*.97, z+height/2)], n, False, False), color, to)


def mouselamp():
    """A mouse of metal with oil in it, and a dish with a flame before its mouth. A pipe goes from the dish into the mouse, up to its back."""
    start()
    p = Part("stand")
    box(p, (.05, .04, .03), (2.4, .92, .06), "timber", .012)
    for x, h, r in [(BELLY[0], .80, .235), (DISH[0], .60, .195)]:
        at = move(x, .06)
        p.add(*lathe([(r, .06), (r, .083), (.88*r, .104), (.086, .135), (.061, .175),
                      (.052, h-.143), (.072, h-.12), (.078, h-.087), (.70*r, h-.039), (.94*r, h)], 20), "brassy", at)
        for radius, z in [(r, .08), (.071, .175), (.078, h-.098), (.94*r, h-.012)]:
            ferrule(p, at, radius, z, .021)
    back, skin = Part("mouse"), Part("skin")
    # A cast oil vessel dipping its nose over the dish. One continuous contour also
    # defines the section. Leave the face in place when lifting off the near wall.
    # x, underside, back, half width
    form = [(-.91, 1.19, 1.24, .026), (-.894, 1.092, 1.334, .098),
            (-.856, 1.0, 1.428, .166), (-.792, .912, 1.514, .234),
            (-.695, .841, 1.58, .293), (-.576, .797, 1.616, .332),
            (-.45, .781, 1.624, .346), (-.33, .789, 1.611, .333),
            (-.21, .819, 1.57, .30), (-.13, .865, 1.516, .271),
            (-.066, .921, 1.461, .244), (-.022, .956, 1.438, .228),
            (.032, .974, 1.425, .223), (.098, .979, 1.405, .218),
            (.174, .981, 1.354, .193), (.24, .984, 1.294, .159),
            (.307, .984, 1.223, .125), (.365, .988, 1.152, .09),
            (.411, .998, 1.10, .055), (.427, 1.012, 1.066, .036)]
    neck = 12
    def shell(q, profile, start):
        n = 14
        loops = [[(x, .06+w*cos(a), (hi+lo+(hi-lo)*sin(a))/2)
                  for a in (start+pi*i/n for i in range(n+1))] for x, lo, hi, w in profile]
        q.add([v for row in loops for v in row], [(j, j+1, j+n+2, j+n+1)
              for k in range(len(profile)-1) for j in range(k*(n+1), k*(n+1)+n)], "metal-mouse")
    shell(back, form, -pi/2)
    shell(skin, form[:neck+1], pi/2)
    shell(back, form[neck:], pi/2)
    for i in (0, -1):
        x, lo, hi, w = form[i]
        back.add(*ball(1, (x, .06, (lo+hi)/2), (.008, w, (hi-lo)/2), 12, 6), "metal-mouse")
    # Dished ears, dark inlaid eyes and fine wires set into the muzzle.
    for side in (-1, 1):
        to = move(.012 if side < 0 else -.054, .06+side*.16, 1.424) @ turned(-23, "Y") @ turned(-side*73, "X")
        back.add(*lathe([(.058, -.062), (.098, -.036), (.109, .006), (.101, .021), (.088, .023)], 18, True, False), "metal-mouse", to @ scaled(deep=1.23))
        back.add(*lathe([(.088, .023), (.066, -.006), (.018, -.024)], 18, False), "mouse-deep", to @ scaled(deep=1.23))
        eye = move(.18, .06+side*.156, 1.253) @ turned(29, "Y") @ turned(-side*57, "X")
        back.add(*lathe([(.059, -.022), (.052, .002), (.038, .008)], 16), "gilt", eye)
        back.add(*ball(1, (0, 0, .006), (.041, .041, .022), 14, 7), "hair", eye)
        back.add(*ball(.010, (.01, -side*.015, .024), n=7, m=4), "paperwhite", eye)
        for i in range(3):
            z = 1.038+i*.021
            line = [(.35, .06+side*.082, z), (.31, .06+side*.16, z+.012*i),
                    (.237, .06+side*.234, z-.008+.029*i), (.15, .06+side*.285, z-.019+.044*i)]
            back.add(*tube(kit.curve(line, 2), [.005]*4+[.004, .003, .001], 4), "brassy")
    back.add(*ball(1, (.422, .06, 1.066), (.038, .064, .038), 12, 7), "mouse-deep")
    back.add(*lathe([(.027, .990), (.029, .999), (.026, 1.026)], 12), "brass-deep", move(.415, .06))
    # The curled handle returns to the reservoir.
    handle = kit.curve([(-.834, .06, 1.023), (-1.03, .06, 1.04), (-1.175, .06, 1.208),
                        (-1.17, .06, 1.485), (-1.047, .06, 1.669), (-.887, .06, 1.651), (-.768, .06, 1.456)], 5)
    back.add(*tube(handle, [.045-.022*i/(len(handle)-1) for i in range(len(handle))], 8), "mouse-deep")
    for i in (1, 26):
        back.add(*tube(handle[i:i+3], .051 if i==1 else .036, 10), "brassy")
    # The rim follows the same profile as the shell. Clip the oil at an actual waterline.
    cut = form[:neck+1]
    rim = [(x, lo) for x, lo, hi, w in cut]+[(x, hi) for x, lo, hi, w in reversed(cut)]
    cx, cz = BELLY
    inner = [(cx+(x-cx)*.94, cz+(z-cz)*.93) for x,z in rim]
    inside = Part("cut")
    flat(inside, rim, .05, "brassy")
    flat(inside, inner, .045, "hollow")
    level = 1.26
    low = []
    for (x,z),(u,v) in zip(inner, inner[1:]+inner[:1]):
        if z <= level:
            low.append((x,z))
        if (z <= level) != (v <= level):
            low.append((x+(u-x)*(level-z)/(v-z), level))
    flat(inside, low, .039, "oil")
    ends = [pt for pt in low if pt[1] == level]
    bar(inside, *ends, .012, .034, "core")
    throat = [(-.05, 1.098), (.174, 1.098), (.296, 1.056), (.415, 1.018), (.415, .994)]
    stroke(inside, throat, .055, -.225, "brass-deep")
    stroke(inside, throat, .034, -.229, "oil")
    # The pipe. Its foot stands in the dish; air goes up in it, once that is open.
    pipe = [(DISH[0]-.27, OPENING), (DISH[0]-.27, .92), (.18, .90), (-.10, .90), (-.10, 1.36), (-.22, 1.42)]
    outer = Part("pipe")
    outer.add(*tube([(x, .016, z) for x,z in pipe[:4]], .018, 10), "brassy")
    stroke(inside, pipe, .074, -.235, "brassy")
    stroke(inside, pipe, .040, -.238, "hollow")
    bubble, drop = Part("bubble-0"), Part("drop-0")
    disc(bubble, *pipe[0], .028, -.245, "water", 14)
    disc(bubble, *pipe[0], .020, -.248, "air-pale", 12)
    drop.add(*lathe([(.009, -.027), (.028, -.020), (.034, .0), (.025, .027), (.009, .049), (.005, .06)], 12), "oil", move(MOUTH[0]+.015, .06, MOUTH[1]-.07))
    disc(drop, .426, .935, .007, .024, "core", 8, 1.6)
    thrice = [move()]*3
    # The dish: its near half is a part of its own.
    far, near, oil, cutoil = Part("dish"), Part("dish-near"), Part("oil"), Part("oil-cut")
    rows = [(.12, .60), (.252, .625), (.36, .66), (.383, .697), (.40, .805), (.42, .872),
            (.432, .881), (.432, .896), (.423, .904), (.395, .90), (.375, .807), (.345, .69), (.10, .635)]
    for q, a, b in [(far, 0, pi), (near, pi, 2*pi)]:
        w = 22
        loops = [[(DISH[0]+r*cos(a+(b-a)*i/w), .06+r*.92*sin(a+(b-a)*i/w), z) for i in range(w+1)] for r, z in rows]
        places = [v for loop in loops for v in loop]
        q.add(places, [(k*(w+1)+i, k*(w+1)+i+1, (k+1)*(w+1)+i+1, (k+1)*(w+1)+i) for k in range(len(rows)-1) for i in range(w)], "brassy")
        q.add(loops[-1], [tuple(range(w+1))], "gilt-deep")
    oil.add([(DISH[0]+.375*cos(2*pi*i/20), .06+.345*sin(2*pi*i/20), FULL) for i in range(20)], [tuple(range(20))], "oil")
    # (As it is cut: from its bottom, which stays, up to its face.)
    flat(cutoil, [(DISH[0]-.345, .69), (DISH[0]+.345, .69), (DISH[0]+.375, FULL), (DISH[0]-.375, FULL)], .05, "oil")
    bar(cutoil, (.245, FULL), (.995, FULL), .008, .043, "core")
    section = inside
    for s in (1, -1):
        flat(section, [(DISH[0]+s*r, z) for r, z in reversed(rows)][::s*-1], .044, "brass-deep")
    flat(section, [(DISH[0]-.12, .60), (DISH[0]+.12, .60), (DISH[0]+.10, .635), (DISH[0]-.10, .635)], .042, "brass-deep")
    # The wick lies over the edge on the right, and burns there.
    p.add(*tube([(DISH[0]+.10, .0, .72), (DISH[0]+.34, .0, .86), (DISH[0]+.44, .0, .94)], .020, 5), "wax")
    fire = Part("flame")
    at = (DISH[0]+.45, 0, .93)
    fire.add(*lathe([(.016, 0), (.046, .032), (.057, .077), (.054, .116), (.033, .181), (.016, .246), (.002, .30)], 14), "ember", move(*at))
    fire.add(*lathe([(.008, .02), (.030, .07), (.004, .19)], 7), "core", move(at[0], -.05, at[2]))
    measuring.done("mouselamp", [p, back, skin, far, near, outer], [inside, bubble, drop, oil, cutoil, fire], more=[("bubble", thrice), ("drop", thrice)])


def everlamp():
    """A tall thin lamp. Its post goes up and down and pumps air into the tank at its foot; that presses the oil up to the flame."""
    start()
    x, foot = .62, .06
    p, front, post, wall = Part("lamp"), Part("tank"), Part("post"), Part("wall")
    box(p, (0, .10, .03), (3.3, .90, .06), "timber", .012)
    flat(wall, [(-1.64, .06), (1.64, .06), (1.64, 2.86), (-1.64, 2.86)], .44, "night-wall")
    n = 32
    form = [(.33,0),(.33,.05),(.31,.07),(.309,.395),(.313,.432),(.326,.45),(.325,.466),
            (.29,.482),(.246,.548),(.207,.619),(.212,.642),(.22,.658),(.218,.681),(.20,.70),(.08,.71)]
    for q, angle in [(p,0),(front,pi)]:
        w = n//2+1
        for outline, c in [(form,"brassy"), ([(.332,.021),(.34,.036),(.332,.051)],"brass-deep"),
                           ([(.31,.113),(.315,.121),(.31,.13)],"gilt-deep"),
                           ([(.313,.405),(.316,.422)],"gilt-deep"),
                           ([(.327,.45),(.331,.458),(.326,.466)],"brass-deep"),
                           ([(.216,.642),(.229,.66),(.219,.68)],"gilt-deep")]:
            loops = [[(x+r*cos(a),r*sin(a),foot+z) for a in (angle+2*pi*i/n for i in range(w))] for r,z in outline]
            q.add([v for loop in loops for v in loop],[(j,j+1,j+1+w,j+w)
                  for k in range(len(loops)-1) for j in range(k*w,k*w+w-1)],c)
    for i in range(10):
        a = pi*(i+.5)/10
        rod(front,(x+.309*cos(a),-.309*sin(a),.216),(x+.309*cos(a),-.309*sin(a),.43),.004,"gilt",4)
    # The inside, as it is cut through the middle.
    cut, bore = Part("cut"), Part("bore")
    half = [(.33, 0), (.31, .07), (.31, .46), (.20, .62), (.20, .70)]
    flat(cut, [(x+r, foot+z) for r, z in half]+[(x-r, foot+z) for r, z in half[::-1]], -.004, "brass-deep")
    half = [(.275, .05), (.275, .45), (.165, .61), (.165, .665)]
    flat(cut, [(x+r, foot+z) for r, z in half]+[(x-r, foot+z) for r, z in half[::-1]], -.010, "hollow")
    for sign in (1, -1):
        bar(cut, (x+sign*.042, foot+.08), (x+sign*.042, foot+.70), .016, -.080, "brass-deep")
    # The post: a sleeve with all that is on it.
    post.add(*lathe([(.080, .52), (.080, .70), (.088, .74), (.062, .86), (.050, .88), (.050, 1.50), (.10, 1.54), (.11, 1.60), (.06, 1.64)], 12), "brassy", move(x, 0, foot))
    at = move(x,0,foot)
    for r,z,h in [(.09,.748,.037),(.064,.86,.03),(.052,.914,.014),(.052,1.466,.014),(.108,1.592,.032),(.172,1.716,.034)]:
        ferrule(post,at,r,z,h)
    for i in range(8):
        a = i*pi/4
        post.add(*tube([(.165*cos(a),.165*sin(a),1.734),(.162*cos(a),.162*sin(a),1.79)], [.009,.005],5),"gilt",at)
    post.add(*lathe([(.045, 1.62), (.045, 1.72)], 16), "brass-deep", move(x, 0, foot))
    post.add(*lathe([(.140, 1.74), (.140, 1.69), (.165, 1.69), (.175, 1.71), (.165, 1.74), (.140, 1.74)], 10, False, False), "brass-deep", move(x, 0, foot))
    for a in (0, 2*pi/3, 4*pi/3):
        rod(post, (x+.06*cos(a), .06*sin(a), foot+1.61), (x+.165*cos(a), .165*sin(a), foot+1.71), .010, "brass-deep", 3)
    # Leave the chimney open around the flame. Narrow strips follow its reflections.
    glass = [(.147,1.735),(.143,1.805),(.164,1.938),(.19,2.063),(.193,2.158),(.177,2.233),(.153,2.266)]
    for side in (1,-1):
        line = kit.curve([(x+side*r,0,foot+z) for r,z in glass],3)
        post.add(*tube(line,.006,5),"glassy")
        for lo,hi,t in [(2,6,.19),(3,5,.44),(0,1,.26)]:
            strip = [(x+side*r*cos(a),-r*sin(a),foot+z) for r,z in glass[lo:hi+1] for a in (t,t+.086)]
            both(post,strip,[(i,i+1,i+3,i+2) for i in range(0,len(strip)-2,2)],"paperwhite")
    for r,z in ((.154,2.268),(.147,1.762)):
        post.add(*tube([(x+r*cos(i*pi/14),r*sin(i*pi/14),foot+z) for i in range(28)],.006,5,True),"glassy")
    flat(bore, [(x-.060, foot+.50), (x+.060, foot+.50), (x+.060, foot+1.70), (x-.060, foot+1.70)], -.115, "brass-deep")
    flat(bore, [(x-.034, foot+.50), (x+.034, foot+.50), (x+.034, foot+1.72), (x-.034, foot+1.72)], -.119, "hollow")
    oil, rise = Part("oil"), Part("rise")
    flat(oil, [(x-.27, foot+.055), (x+.27, foot+.055), (x+.27, foot+.32), (x-.27, foot+.32)], -.016, "oil")
    flat(rise, [(x-.030, foot+.08), (x+.030, foot+.08), (x+.030, foot+1.73), (x-.030, foot+1.73)], -.124, "oil")
    bar(oil,(x-.27,foot+.319),(x+.27,foot+.319),.009,-.019,"core")
    bar(rise,(x+.017,foot+.1),(x+.017,foot+1.706),.006,-.127,"core")
    # As many more at each stroke.
    some = Part("air-0")
    for a, b in [(-.22, .37), (-.15, .43), (-.09, .365), (.08, .36), (.14, .44), (.20, .38)]:
        disc(some, x+a, foot+b, .015, -.024, "air-pale", 6)
    strokes = [move(), move(.030, 0, .030), move(-.012, 0, .055), move(.034, 0, -.012)]
    lit = Part("fire")
    lit.add(*lathe([(.03,1.71),(.062,1.747),(.073,1.793),(.066,1.85),(.041,1.94),(.006,2.08)],16), "ember", move(x, 0, foot))
    lit.add(*lathe([(.012, 1.74), (.040, 1.80), (.005, 1.97)], 8), "core", move(x, -.06, foot))
    # How far each of the two lights: rounds on the wall.
    big, small = Part("glow-big"), Part("glow-small")
    fz = foot+1.82
    for k, (r, c) in enumerate([(.90, "halo"), (.62, "halo-in"), (.37, "lamp-in")]):
        line = [(x+r*cos(2*pi*i/36), fz+r*sin(2*pi*i/36)) for i in range(36)]
        flat(big, [(min(1.635, a), b) for a, b in line], .432-.006*k, c)
    candle = Part("candle")
    cx = -.98
    candle.add(*lathe([(.20, .06), (.20, .08), (.05, .11), (.035, 1.24), (.16, 1.29)], 10), "timber-deep", move(cx))
    candle.add(*lathe([(.040, 1.29), (.052, 1.62)], 8), "wax", move(cx))
    candle.add(*lathe([(.010, 1.64), (.036, 1.69), (.026, 1.75), (.004, 1.84)], 6), "ember", move(cx))
    candle.add(*lathe([(.005, 1.66), (.020, 1.695), (.003, 1.78)], 6), "core", move(cx, -.04))
    for k, (r, c) in enumerate([(.34, "halo"), (.20, "halo-in")]):
        disc(small, cx, 1.72, r, .432-.006*k, c, 26)
    measuring.done("everlamp", [p, front, post, candle], [wall, cut, bore, oil, rise, some, lit, big, small], more=[("air", strokes)])


# --- the pump ---
# Where the chest of the pump stands, and where its water leaves it: as large as they were, and so is the house beside it.
PUMP, SPOUT = -2.2, (-1.72, -.18, 1.62)


def tiled(q, x, y, wide, deep, z, high, over=.55, rows=6):
    """A roof with its ridge along x, and the rounded tiles that go up it in rows."""
    w, d = wide/2+over*.6, deep/2+over
    q.add(*rings([[(x-w, y-d, z), (x+w, y-d, z), (x+w, y+d, z), (x-w, y+d, z)],
                  [(x-w, y-d, z+.12), (x+w, y-d, z+.12), (x+w, y+d, z+.12), (x-w, y+d, z+.12)],
                  [(x-w+.10, y-.06, z+high), (x+w-.10, y-.06, z+high), (x+w-.10, y+.06, z+high), (x-w+.10, y+.06, z+high)]]), "roof-tile")
    for k in range(rows):
        a = x-w+.15+(2*w-.30)*k/(rows-1)
        rod(q, (a, y-d-.01, z+.13), (a, y-.07, z+high+.01), .045, "roof-lit", 3)
    box(q, (x, y, z+high+.05), (2*w-.10, .22, .16), "roof-lit")


def dragonpump():
    """A chest of wood as high as a man, that stands on the ground, a handle on top that goes up and down, and a pipe at its side that can be aimed; the water goes over the roof of a house of two floors and does not break off."""
    start()
    p, house = Part("pump"), Part("house")
    x = PUMP
    box(p, (x, 0, .58), (.40, .40, 1.16), "timber")
    box(p, (x, 0, 1.24), (.26, .26, .30), "timber-deep")
    box(p, (x, 0, 1.40), (.32, .32, .05), "timber")
    for z in (.10, 1.10):
        box(p, (x, 0, z), (.42, .42, .07), "brass-deep")
    for dx in (-.174,-.088,0,.088,.174):
        bar(p,(x+dx,.016),(x+dx,1.15),.006,-.202,"timber-deep")
    for z in (.10,1.10):
        for dx in (-.17,0,.17):
            facing(p,(x+dx,-.209,z),.014,.01,"brassy",10)
    for z in (.21,.93,1.35):
        w = .413 if z < 1 else .273
        box(p,(x,0,z),(w,w,.024),"shell-iron")
    # The round chest beside it, in which there is air over the water.
    p.add(*lathe([(.17,.50),(.19,.62),(.19,1.06),(.184,1.11),(.163,1.14)],20, False), "cherry", move(x+.40, .02))
    box(p, (x+.42, -.02, .28), (.46, .34, .56), "cherry-deep")
    for z in (.617,.682,1.021,1.079):
        ferrule(p,move(x+.40,.02),.193,z,.03,"shell-iron")
    for z in (.082,.514):
        box(p,(x+.42,-.02,z),(.467,.348,.047),"brass-deep")
        for dx in (.25,.59):
            facing(p,(x+dx,-.194,z),.012,.008,"gilt",8)
    tail = (x+.34, -.244, .60)
    facing(p,(tail[0],-.139,tail[2]),.115,.12,"shell-iron",18)
    p.add(*ball(.10,tail,n=14,m=8),"brass-deep")
    facing(p,(tail[0],-.324,tail[2]),.054,.024,"gilt",16)
    for side in (-1,1):
        rod(p,(tail[0]+side*.068,-.263,.60),(tail[0]+side*.068,-.263,.52),.016,"shell-iron")
    p.add(*tube([(tail[0]+.068*cos(a),-.263,.52+.068*sin(a)) for a in (pi+i*pi/12 for i in range(13))],.016,6),"shell-iron")
    p.add(*tube([tail, SPOUT], [.062, .046], 14), "timber")
    for t in (.16, .35, .83, .97):
        a, b = [tuple(tail[i]+(SPOUT[i]-tail[i])*(t+d) for i in range(3)) for d in (-.03, .03)]
        p.add(*tube([a, b], .074-.014*t, 6), "brass-deep")
    beam = Part("beam")
    rod(beam, (x, 0, 1.10), (x, 0, 1.68), .036, "timber-deep", 6)
    rod(beam, (x-.36, 0, 1.62), (x+.36, 0, 1.62), .030, "timber", 6)
    for side in (-1,1):
        beam.add(*tube([(x+side*t,0,1.62) for t in (.18,.20,.32,.338,.357)],[.038,.043,.043,.048,.037],12),"oak")
    box(beam,(x,0,1.62),(.135,.106,.1),"brass-deep",.01)
    facing(beam,(x,-.054,1.62),.028,.011,"gilt",12)
    # The house: two floors, white walls, lattices, roofs of tiles.
    hx, hy, wide, deep = 3.0, 2.6, 5.6, 3.4
    front = hy-deep/2
    box(house, (hx, hy, .16), (wide+.16, deep+.16, .32), "stone-deep")
    box(house, (hx, hy, 1.62), (wide, deep, 2.70), "lime")
    box(house, (hx, hy+.20, 4.10), (wide-.30, deep-.50, 2.40), "lime")
    # The narrow roof over the ground floor, and the great one.
    w, d = wide/2+.35, .95
    house.add(*rings([[(hx-w, front-d, 2.72), (hx+w, front-d, 2.72), (hx+w, front+.3, 2.72), (hx-w, front+.3, 2.72)],
                      [(hx-w, front-d, 2.82), (hx+w, front-d, 2.82), (hx+w, front+.3, 3.30), (hx-w, front+.3, 3.30)]]), "roof-tile")
    for k in range(6):
        a = hx-w+.15+(2*w-.30)*k/5
        rod(house, (a, front-d-.01, 2.83), (a, front+.28, 3.30), .045, "roof-lit", 3)
    tiled(house, hx, hy+.20, wide-.30, deep-.50, 5.24, 1.25)
    flat(house, [(hx-2.30, .34), (hx-1.00, .34), (hx-1.00, 2.40), (hx-2.30, 2.40)], front-.006, "soot")
    flat(house, [(hx-.60, .90), (hx+2.40, .90), (hx+2.40, 2.40), (hx-.60, 2.40)], front-.006, "soot")
    for k in range(8):
        bar(house, (hx-.60+3*k/7, .84), (hx-.60+3*k/7, 2.46), .12, front-.012, "timber")
    for k in range(2):
        c = hx-1.97+.64*k
        flat(house, [(c-.30, 1.72), (c+.30, 1.72), (c+.30, 2.42), (c-.30, 2.42)], front-.030, "curtain" if k % 2 else "curtain-deep")
    up = hy+.20-(deep-.50)/2
    flat(house, [(hx-2.0, 3.72), (hx+2.0, 3.72), (hx+2.0, 4.82), (hx-2.0, 4.82)], up-.006, "soot")
    for k in range(7):
        bar(house, (hx-2.0+4.0*k/6, 3.68), (hx-2.0+4.0*k/6, 4.86), .15, up-.012, "timber")
    for z in (3.68, 4.86):
        bar(house, (hx-2.1, z), (hx+2.1, z), .10, up-.016, "timber-deep")
    for a in (hx-wide/2+.06, hx-.80, hx+wide/2-.06):
        bar(house, (a, .32), (a, 2.72), .13, front-.010, "timber-deep")
    for z in (.897,1.69,2.411):
        bar(house,(hx-.62,z),(hx+2.43,z),.064,front-.017,"timber-deep")
    for i in range(12):
        a = hx-1.835+3.67*i/11
        bar(house,(a,3.7),(a,4.84),.048,up-.012,"timber-deep")
    # The water: from the spout nearly straight up, over the ridge by more than half the height of the house, and down on its roof.
    way = kit.curve([SPOUT, (-1.10, .24, 5.10), (-.30, .74, 8.20), (.75, 1.30, 9.86), (1.85, 1.90, 9.40), (2.70, 2.40, 6.90)], 2)
    jets = []
    for k, (a, b) in enumerate([(0, 3), (3, 6), (6, 8), (8, 10)]):
        jet = Part(f"jet-{k}")
        jet.add(*tube(way[a:b+1], [.052+.0128*i for i in range(a,b+1)], 9),"water")
        jet.add(*tube([(way[i][0],way[i][1]-.049-.012*i,way[i][2]) for i in range(a,b+1)],.012,5),"air-pale")
        jets.append(jet)
    rng = Random(2)
    drops = Part("spray-0")
    for k in range(5):
        at = way[5+k]
        drops.add(*ball(rng.uniform(.07, .13), (at[0]+rng.uniform(-.35, .55), at[1]+rng.uniform(-.3, .3), at[2]+rng.uniform(-.75, .30)), n=4, m=3), "water" if k % 2 else "snow")
    # The same pump, cut open and large: the piston on the left, the air that is shut in over the water on the right.
    cut, piston, below, level, some, flow = Part("cut"), Part("piston"), Part("below"), Part("level"), Part("air"), Part("flow-0")
    y = -.02
    flat(cut, [(-.62, .06), (.62, .06), (.62, 1.30), (-.62, 1.30)], y, "timber")
    flat(cut, [(-.52, .20), (-.12, .20), (-.12, 1.31), (-.52, 1.31)], y-.004, "hollow")
    flat(cut, [(.06, .20), (.50, .20), (.50, 1.10), (.42, 1.20), (.14, 1.20), (.06, 1.10)], y-.004, "hollow")
    flat(cut, [(-.72, .13), (.50, .13), (.50, .24), (-.72, .24)], y-.006, "water")
    for a, b, wide, c, k in [((.42, .185), (1.02, .185), .13, "timber", 0), ((.42, .185), (1.02, .185), .08, "water", 2), ((1.0, .15), (1.30, 1.16), .13, "timber", 0), ((1.0, .15), (1.30, 1.16), .08, "water", 2)]:
        bar(cut, a, b, wide, y-.005-.001*k, c)
    for u in (-.577,.562):
        for v in (.09,1.238):
            disc(cut,u,v,.023,y-.006,"timber-deep",12)
            disc(cut,u,v,.013,y-.008,"gilt",9)
    for u in (-.55,-.09,.03,.53):
        bar(cut,(u,.273),(u,1.083),.011,y-.009,"brass-deep")
    bar(level,(.064,.614),(.496,.614),.012,y-.011,"snow")
    bar(below,(-.516,.793),(-.124,.793),.012,y-.011,"snow")
    flat(below, [(-.52, .20), (-.12, .20), (-.12, .80), (-.52, .80)], y-.008, "water")
    flat(level, [(.06, .20), (.50, .20), (.50, .62), (.06, .62)], y-.008, "water")
    box(piston, (-.32, y-.02, .85), (.40, .03, .10), "brass-deep")
    box(piston, (-.32, y-.02, 1.25), (.06, .03, .72), "timber-deep")
    box(piston, (-.32, y-.02, 1.62), (.52, .05, .06), "timber-deep")
    for a, b in [(.14, .72), (.24, .80), (.36, .70), (.43, .84), (.17, .92), (.30, .95), (.40, 1.03), (.22, 1.08)]:
        disc(some, a, b, .022, y-.010, "air-pale", 7)
    line = [(1.30, 1.16), (1.40, 1.46), (1.50, 1.74), (1.58, 1.94)]
    stroke(cut, line, .085, y-.006, "water")
    disc(flow, .30, .185, .020, y-.014, "snow", 6)
    # Two flaps, that open to the right only: where water comes in, and between the two rooms.
    flap = Part("flap-0")
    flat(flap, [(-.045, .130), (-.015, .130), (-.015, .245), (-.045, .245)], y-.016, "brassy")
    measuring.done("dragonpump", [p, beam, house, *jets, drops, cut, piston, below, level, some, flow, flap], far=.35, more=[("flap", [move(), move(-.50)]), ("spray", [move(), move(-.34, -.12, -.30), move(.42, .10, -.46)]), ("flow", [move()]*4)])


# --- the hours that become longer and shorter ---
NUMBERS = {
    9: [[(.12, .74), (.66, .74), (.62, .10), (.80, .06), (.86, .22)], [(.38, 1.0), (.34, .48), (.06, .02)]],
    8: [[(.36, .86), (.28, .40), (.04, .04)], [(.56, .92), (.66, .42), (.94, .04)]],
    7: [[(.04, .52), (.92, .68)], [(.42, 1.0), (.42, .14), (.54, .06), (.86, .08), (.88, .26)]],
    6: [[(.50, 1.0), (.50, .76)], [(.04, .68), (.96, .68)], [(.36, .50), (.08, .04)], [(.62, .50), (.92, .04)]],
    5: [[(.10, .94), (.90, .94)], [(.48, .94), (.34, .08)], [(.18, .54), (.76, .54), (.72, .08)], [(.02, .06), (.98, .06)]],
    4: [[(.08, .88), (.92, .88), (.88, .08), (.12, .08), (.08, .88)], [(.38, .86), (.36, .52), (.22, .36)], [(.62, .86), (.62, .46), (.84, .44)]],
}
# With the clock from noon, which is at the top; as they were told then, from nine down to four and from nine again.
TOLD = (9, 8, 7, 6, 5, 4)
DIAL = (0, 1.16)


def stretchdial():
    """A round dial with day above and night below. The twelve plates with the hours on them go nearer to each other and apart; the hand keeps its pace."""
    start()
    cx, cz = DIAL
    p, day, left, right = Part("dial"), Part("day"), Part("day-left"), Part("day-right")
    p.add(*lathe([(1.12, 0), (1.12, .10), (1.05, .12)], 84), "gilt-deep", move(cx, .12, cz) @ turned(90, "X"))
    box(p, (0, .16, .03), (1.5, .60, .06), "lacquer", .012)
    for s in (-1, 1):
        rod(p, (s*.55, .16, .05), (s*.62, .12, .50), .045, "lacquer", 7)
    disc(p, cx, cz, 1.045, -.004, "nighttime", 80)
    bent(p,cx,cz,1.031,1.109,0,360,-.012,"lacquer",84)
    bent(p,cx,cz,1.096,1.109,0,360,-.016,"gilt",84)
    for i in range(60):
        a = i*pi/30
        r = 1.049 if i%5 else 1.035
        bar(p,(cx+r*cos(a),cz+r*sin(a)),(cx+1.088*cos(a),cz+1.088*sin(a)),.007 if i%5 else .016,-.021,"collar")
    for side in (-1,1):
        box(p,(side*.568,.16,.072),(.197,.23,.046),"gilt-deep",.01)
    bar(p,(-.73,.033),(.73,.033),.011,-.143,"gilt")
    bent(p, cx, cz, .985, 1.03, 90, 450, -.034, "gilt", 84)

    def sector(q, a, b, y, of, r=.985):
        """From `a` to `b` degrees with the clock from noon."""
        n = max(2, int(abs(b-a)/4))
        edge = [(cx+r*sin((b+(a-b)*i/n)*pi/180), cz+r*cos((b+(a-b)*i/n)*pi/180)) for i in range(n+1)]
        flat(q, [(cx, cz), *edge], y, of)

    sector(day, -68, 68, -.014, "daytime")
    sector(left, -90, -10, -.010, "daytime")
    sector(right, 10, 90, -.012, "daytime")
    rng, stars = Random(11), []
    for _ in range(9):
        a, r = rng.uniform(140, 220)*pi/180, rng.uniform(.35, .62)
        stars.append((cx+r*sin(a), cz+r*cos(a)))
    plates = []
    for k in range(12):
        plate = Part(f"hour-{k}")
        # Each is made at the top, as large as it is; the file has it turned to where it is when day and night are as long.
        a = -30*k*pi/180
        number = TOLD[k % 6]
        y = -.045

        def at(u, v):
            return (cx+u*cos(a)-v*sin(a), cz+u*sin(a)+v*cos(a))

        r = .815
        flat(plate, [at(u, r+v) for u, v in [(-.105, -.13), (.105, -.13), (.105, .13), (-.105, .13)]], y+.004, "gilt")
        flat(plate, [at(u, r+v) for u, v in [(-.092, -.117), (.092, -.117), (.092, .117), (-.092, .117)]], y, "tag")
        for side in (-1,1):
            for u in (-.071,.071):
                disc(plate,*at(u,r+side*.103),.007,y-.002,"braid",6)
        for line in NUMBERS[number]:
            stroke(plate, [at(-.066+.132*u, r-.085+.17*v) for u, v in line], .019, y-.004, "inkline")
        bar(plate, at(0, .50), at(0, .672), .009, y+.006, "gilt")
        plates.append(plate)
    hand = Part("hand")
    flat(hand, [(cx-.022, cz-.14), (cx+.022, cz-.14), (cx+.026, cz+.52), (cx, cz+.66), (cx-.026, cz+.52)], -.070, "soot")
    bar(hand,(cx,cz+.06),(cx,cz+.54),.008,-.072,"gilt")
    bent(hand,cx,cz-.157,.036,.056,0,360,-.073,"soot",18)
    disc(hand,cx,cz,.083,-.074,"gilt-deep",24)
    disc(hand,cx,cz,.061,-.076,"gilt",24)
    disc(hand,cx,cz,.032,-.078,"lacquer",20)
    bar(hand,(cx-.024,cz),(cx+.024,cz),.007,-.080,"gilt")
    sun, moon = Part("sun"), Part("moon")
    disc(sun, cx, cz+.50, .098, -.026, "sunny", 18)
    for k in range(8):
        a = 2*pi*k/8
        bar(sun, (cx+.115*cos(a), cz+.50+.115*sin(a)), (cx+.155*cos(a), cz+.50+.155*sin(a)), .018, -.026, "sunny")
    disc(moon, cx, cz-.47, .090, -.026, "moony", 18)
    disc(moon, cx+.040, cz-.445, .076, -.028, "nighttime", 16)
    for u, v in stars:
        disc(moon, u, v, .012, -.007, "moony", 6)
    # Its works, put before it: on an upright axle, that goes round once a year, are two wheels with four teeth each,
    # those of the upper one on one side and those of the lower on the other. A wheel like a beetle stands before them:
    # the upper teeth push its top to the right, and then the lower ones its bottom, so that it goes there and back.
    axle, beetle = Part("axle"), Part("beetle")
    # (Both go round as fast, so a tooth is as far from its axle as the leg that it pushes is from the middle of the beetle.)
    ay, by, mesh = -.36, -.61, .25
    rod(axle, (cx, ay, cz-.46), (cx, ay, cz+.46), .034, "gilt", 6)
    for side, first in ((1, -22.5), (-1, 157.5)):
        axle.add(*lathe([(.085, -.03), (.085, .03)], 6), "gilt-deep", move(cx, ay, cz+side*mesh))
        for h in (-.039,.039):
            ferrule(axle,move(cx,ay,cz+side*mesh),.064,h,.024,"gilt")
        for k in range(4):
            a = (first-45*k)*pi/180
            rod(axle, (cx+.07*sin(a), ay-.07*cos(a), cz+side*mesh), (cx+.325*sin(a), ay-.325*cos(a), cz+side*mesh), .034, "lantern-red", 9)
    edge = []
    for k in range(8):
        for off, r in [(-14, .15), (-5.5, .37), (5.5, .37), (14, .15)]:
            a = (45*k+off)*pi/180
            edge.append((cx+r*sin(a), cz+r*cos(a)))
    edge = edge[::-1]
    beetle.add(*rings([[(u, by+.03, v) for u, v in edge], [(u, by, v) for u, v in edge]], low=False), "teal")
    for i in range(8):
        a=pi*i/4
        bar(beetle,(.15*sin(a),cz+.15*cos(a)),(.33*sin(a),cz+.33*cos(a)),.012,by-.004,"enamel")
        disc(beetle,.31*sin(a),cz+.31*cos(a),.014,by-.006,"collar",10)
    disc(beetle,cx,cz,.140,by-.006,"curtain",32)
    bent(beetle,cx,cz,.129,.14,0,360,by-.009,"gilt",32)
    disc(beetle,cx,cz,.042,by-.013,"gilt",16)
    disc(beetle,cx,cz,.023,by-.015,"lacquer",14)
    for q in (1, -1):
        disc(beetle, cx+q*.055, cz+.075, .030, by-.010, "paperwhite", 7)
    measuring.done("stretchdial", [], [p, day, left, right, sun, moon, *plates, hand, axle, beetle])


# --- Man-nen dokei. Toshiba Review 60(7), pp. 116–117, figs. 1–2. ---
# As in the stage version, the upper case turns to present the six functions in the order of the narration.
RADIUS = .516
PANEL = RADIUS*cos(pi/6)
CENTRE = 1.258


def pedestal(p):
    """Lacquer, six landscape panels, and the open gallery under the drum."""
    for c, rows in [
        ("lacquer", [(.714, .092), (.784, .115), (.789, .154), (.847, .195),
                     (.857, .358), (.794, .440), (.783, .464), (.473, .494), (.468, .547)]),
        ("gilt-deep", [(.791, .139), (.805, .151), (.805, .169)]),
        ("lacquer-lit", [(.812, .417), (.826, .427), (.806, .445), (.799, .465)]),
        ("gold-leaf", [(.80, .449), (.804, .459)]),
        ("gilt", [(.478, .511), (.479, .528)]),
        ("lacquer-lit", [(.45, .732), (.549, .802), (.588, .809), (.588, .859)]),
        ("gold-leaf", [(.583, .828), (.596, .844), (.592, .854)]),
    ]:
        p.add(*lathe(rows, 6, low=c == "lacquer", high=c in ("lacquer", "lacquer-lit")), c)
    # Recessed sound chamber behind six real openings.
    p.add(*lathe([(.244, .52), (.24, .774)], 12), "sheath")
    for k in range(6):
        side = turned(60*k)
        foot = side @ move(.683)
        p.add(*kit.boxy([(0, .177, .207), (.016, .18, .21), (.039, .144, .17),
                         (.088, .115, .154), (.12, .167, .205)], .024, 0), "lacquer-lit", foot)
        box(p, (0, 0, .024), (.182, .206, .012), "brass-deep", to=foot)
        # Brass corner pieces and the curved, clipped ends of the inlay.
        p.add(*tube([(.781, 0, .15), (.865, 0, .204), (.876, 0, .32), (.8, 0, .436)],
                    [.022, .032, .033, .021], 5), "gilt-deep", side)
        for w, h, d, c in [(.379, .131, .749, "gilt"), (.367, .12, .751, "shell")]:
            panel = kit.rounded(2*w, 2*h, .055, 3)
            p.add([(x, -d, .295+z) for x, z in panel], [tuple(range(len(panel)))], c, side)
        # Layered hills, a snowcap, distant water and the pine-covered shore.
        first, face = len(p.places), len(p.faces)
        flat(p, [(-.34, .24), (.345, .24), (.349, .268), (.20, .306), (.126, .284),
                 (.025, .324), (-.05, .311), (-.255, .33), (-.347, .285)], -.753, "pearl")
        flat(p, [(-.28, .239), (.216, .239), (.02, .331), (-.051, .384), (-.084, .384), (-.164, .304)], -.755, "fuji")
        flat(p, [(-.145, .326), (-.095, .34), (-.08, .32), (-.052, .352), (-.011, .336), (-.05, .384), (-.085, .384)], -.757, "paperwhite")
        disc(p, .178, .346, .036, -.756, "copper-sun" if k % 2 == 0 else "moony", 12)
        for i in range(3):
            bar(p, (-.205+i*.033, .218+i*.009), (.066+i*.05, .218+i*.009), .005, -.757, "fuji")
        flat(p, [(.043, .192), (.311, .192), (.35, .216), (.33, .273), (.206, .259)], -.759, "pine")
        for x, z in [(.267, .326), (.22, .284)]:
            bar(p, (x+.028, .241), (x, z), .01, -.761, "lacquer")
            for i in (-1, 0, 1):
                disc(p, x+i*.032, z-abs(i)*.014, .037, -.763, "pine", 7, .46)
        for v in p.places[first:]:
            if k % 2:
                v.x = -v.x
            v[:] = side @ v
        if k % 2:
            p.faces[face:] = [f[::-1] for f in p.faces[face:]]
        # A shallow arch with brass piping at the lip and a baluster at each corner.
        arch = [(-.197, .529), (-.17, .635), (-.125, .695), (-.067, .724), (0, .731),
                (.067, .724), (.125, .695), (.17, .635), (.197, .529)]
        p.add([(x, -.391, alt) for x, z in arch for alt in (z, .761)],
              [(i, i+2, i+3, i+1) for i in range(0, 16, 2)], "lacquer", side)
        p.add(*tube([(x, -.394, z) for x, z in arch], .009, 4), "gilt", side)
        p.add(*lathe([(.053, .533), (.044, .576), (.033, .598), (.041, .704), (.062, .763)], 6),
              "brass-deep", side @ move(.413))


def clock_hand(p, a, length, y, width=.008):
    """Counterweight, blued steel shaft and pierced spearhead."""
    def at(u, v):
        return (u*cos(a)+v*sin(a), v*cos(a)-u*sin(a))
    bar(p, at(0, -.041), at(0, length), width, y, "blued")
    flat(p, [at(-.012, length-.033), at(0, length-.04), at(.012, length-.033), at(0, length)], y-.001, "blued")
    disc(p, *at(0, -.041), .011, y-.002, "blued", 9)


# Radial engravings for the date. Each pair gives column and row from the top left on a nine-point grid.
WEEK = (
    "11 71 77 17 11/14 74",                          # 日
    "18 25 21 71 78 67/23 73/25 75",                 # 月
    "40 44 27 08/44 67 88/12 23/72 63",              # 火
    "40 48 37/03 33 17 08/73 54/43 67 88",           # 水
    "40 48/03 83/43 26 08/43 66 88",                 # 木
    "03 40 83/23 63/15 75/40 48/26 37/66 57/08 88",  # 金
    "40 47/13 73/07 87",                             # 土
)
STEMS = (
    "11 71 75 15 11/13 73/40 48",                      # 甲
    "11 61 24 16 27 77 85",                            # 乙
    "01 81/13 73 78 67/13 18/41 44 26/44 66",           # 丙
    "01 81/41 48 37",                                  # 丁
    "02 82/12 15 08/24 57/50 54 78 86/74 56 28/60 71",  # 戊
    "11 71 74 14/13 17 77 86",                         # 己
    "40 41/81 11 16 08/23 73 75 25/14 84/42 46 18/46 88",  # 庚
    "40 41/11 71/22 33/62 53/04 84/16 76/44 48",       # 辛
    "60 31 11/41 47/04 84/17 77",                      # 壬
    "01 31 14/02 13/50 74/71 62/82 73/23 63/05 85/43 46 18/56 88",  # 癸
)
BRANCHES = (
    "11 71 43 48 37/04 84",                             # 子
    "11 61 67/31 27/04 64/07 87",                       # 丑
    "40 41/02 01 81 82/22 62/14 74 76 16 14/15 75/42 46/27 08/67 88",  # 寅
    "30 11 16 35/32 36 18/51 71 76 66/51 58",          # 卯
    "81 11 16 08/33 73/15 85/35 38 57/55 88/76 67",    # 辰
    "11 71 74 14/11 17 77 86",                         # 巳
    "20 03/12 72/05 85/42 48",                         # 午
    "12 72/04 84/40 48/44 17 08/44 77 88",              # 未
    "12 72 76 16 12/14 74/40 48",                       # 申
    "01 81/13 73 78 18 13/31 34 25/51 55 75/16 76",    # 酉
    "12 82/12 15 08/24 44/50 54 78 86/74 56 28/60 71",  # 戌
    "40 41/02 82/42 24 54/63 46 18/76 48/66 88",       # 亥
)


def dial(p, k):
    """All dials are drawn facing -Y before they are put in the six sides of the case."""
    first = len(p.places)
    # A turned brass bezel, with a dark line just inside the rolled lip.
    p.add(*lathe([(.219, 0), (.227, .012), (.223, .026), (.206, .038), (.194, .031)], 36, False, False),
          "gold-leaf", turned(90, "X"))
    disc(p, 0, 0, .198, -.03, "lacquer", 36)
    disc(p, 0, 0, .19, -.032, ("daytime", "porcelain", "daytime", "vellum", "shell", "vellum")[k], 36)

    def at(a, r, u=0):
        return (r*sin(a)+u*cos(a), r*cos(a)-u*sin(a))

    def engrave(ring, r, scale, colour="inkline"):
        for i, glyph in enumerate(ring):
            a = i*2*pi/len(ring)
            for line in glyph.split("/"):
                stroke(p, [at(a, r+scale*(4-int(z)), scale*(int(x)-4)) for x, z in line.split()],
                       .0039, -.036, colour)

    def marks(n, low, high, w, c="inkline", step=1):
        for i in range(n):
            a = i*2*pi/n
            bar(p, at(a, low if i % step == 0 else (low+high)/2), at(a, high), w, -.035, c)

    def band(r, w=.004, c="brass-deep"):
        bent(p, 0, 0, r-w, r, 0, 360, -.034, c, 36 if r > .09 else 24)

    if k == 0:
        # Moveable plaques, with the same painted numerals as the teaching dial.
        band(.117)
        band(.065)
        marks(24, .07, .112, .004, "brass-deep", 2)
        for i in range(12):
            a = pi*i/6+.077*sin(i*pi/6)
            flat(p, [at(a, r, u) for u, r in [(-.024, .126), (.024, .126), (.029, .175),
                                               (.022, .182), (-.022, .182), (-.029, .175)]], -.037, "silver-tag")
            for line in NUMBERS[TOLD[i % 6]]:
                stroke(p, [at(a, .136+.036*z, .033*(x-.5)) for x, z in line], .0047, -.04, "inkline")
        clock_hand(p, .16, .103, -.044)
    elif k == 1:
        marks(60, .166, .184, .003, step=5)
        # Roman hour strokes, with a separate seconds dial just above six.
        for i, word in enumerate(("XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI")):
            a = i*pi/6
            widths = [.011 if letter == "I" else .026 for letter in word]
            u = -sum(widths)/2
            for letter, width in zip(word, widths):
                for sign in ((0,) if letter == "I" else (-1, 1)):
                    bar(p, at(a, .119, u+width/2+(.009*sign if letter == "X" else 0)),
                        at(a, .157, u+width/2-.009*sign), .0045, -.036, "blued")
                u += width
        bent(p, 0, -.081, .03, .033, 0, 360, -.036, "fuji", 20)
        bar(p, (0, -.081), (-.016, -.065), .004, -.038, "inkline")
        clock_hand(p, -1.02, .102, -.041, .01)
        clock_hand(p, .99, .153, -.046, .006)
    elif k == 2:
        # The outer ten stems and the inner twelve branches.
        for r in (.127, .071):
            band(r)
        engrave(STEMS, .156, .0052)
        engrave(BRANCHES, .099, .0045)
        clock_hand(p, 3.99, .105, -.043)
    elif k == 3:
        # Twenty-four divisions, with four longer marks for the solstices and equinoxes.
        for r in (.145, .075):
            band(r)
        marks(24, .08, .179, .004, "brass-deep", 6)
        for i in range(24):
            a = (i+.5)*pi/12
            bar(p, at(a, .105, -.006), at(a, .139, .006), .005, -.037, "inkline")
            bar(p, at(a, .155), at(a, .172), .006, -.037, "teal" if i < 12 else "rust")
        clock_hand(p, 1.93, .127, -.045)
    elif k == 4:
        marks(30, .127, .175, .0045, step=5)
        band(.12, .019, "gilt-deep")
        # Two hemispheres meet at the terminator, seen at an angle through a circular aperture.
        for i, c in enumerate(("nighttime", "moony")):
            axis = turned(-31+180*i) @ turned(90, "Y")
            p.add(*lathe([(.113*cos(a*pi/12), .113*sin(a*pi/12)) for a in range(6)]+[(.001, .113)], 24, False),
                  c, move(0, .018) @ axis)
    else:
        # The seven days on the inner circle, the twelve hours on silver studs.
        band(.125)
        for i in range(12):
            x, z = at(pi*i/6, .155)
            disc(p, x, z, .024, -.035, "silver-tag", 12)
            bar(p, (x-.009, z+.006), (x+.009, z+.006), .005, -.037, "fuji")
            bar(p, (x, z-.014), (x, z+.013), .005, -.039, "fuji")
        engrave(WEEK, .089, .0052, "blued")
        clock_hand(p, 1.08, .146, -.045)
    if k != 4:
        facing(p, (0, -.032, 0), .022, .021, "gilt-deep", 16)
        disc(p, 0, 0, .012, -.055, "gold-leaf", 14)
    side = turned(60*k) @ move(0, -PANEL, CENTRE)
    for v in p.places[first:]:
        v[:] = side @ v


def drum(p):
    """Overhanging cornice, the ornamental pillars between the doors and a pair of scrolls at each corner."""
    for c, rows in [
        ("lacquer", [(.537, .855), (.555, .867), (.549, .979), (.571, 1.004)]),
        ("gilt-deep", [(.558, .889), (.559, .955)]),
        ("gold-leaf", [(.569, .975), (.579, .993), (.565, 1.01)]),
        ("brassy", [(RADIUS, 1.001), (RADIUS, 1.516)]),
        ("lacquer-lit", [(.534, 1.50), (.601, 1.523), (.596, 1.545), (.473, 1.566)]),
        ("gold-leaf", [(.605, 1.526), (.603, 1.539)]),
    ]:
        p.add(*lathe(rows, 6, low=c != "gilt-deep", high=c != "gilt-deep"), c)
    for k in range(6):
        side = turned(k*60)
        p.add(*lathe([(.038, 1.002), (.032, 1.049), (.026, 1.095), (.026, 1.43),
                      (.032, 1.46), (.041, 1.512)], 6), "lacquer", side @ move(.517))
        for z in (1.056, 1.446):
            p.add(*lathe([(.037, z-.014), (.039, z), (.034, z+.013)], 6, False, False),
                  "gold-leaf", side @ move(.518))
        for sign in (-1, 1):
            line = [(x, 0, CENTRE+sign*z) for x, z in [(.54, .173), (.571, .143), (.593, .097),
                                                     (.589, .049), (.566, .008), (.547, .03), (.56, .05)]]
            p.add(*tube(line, [.014, .012, .009, .012, .014, .01, .013], 4), "brass-deep", side)
        # A lozenge chain on the thin band beneath the doors.
        for i in range(-4, 5):
            x = i*.061
            p.add([(x+u, -.487, .922+z) for u, z in [(-.027, 0), (0, -.021), (.027, 0), (0, .021)]],
                  [(0, 1, 2, 3)], "gilt", side)
        # The flowers in the corners of each engraved square.
        for u in (-.186, .186):
            for h in (-.191, .191):
                points = []
                for i in range(16):
                    a = pi*i/8
                    r = .034 if i % 4 == 0 else .012
                    points.append((u+r*cos(a), -PANEL-.003, CENTRE+h+r*sin(a)))
                p.add(points, [tuple(range(16))], "gold-leaf", side)
        dial(p, k)


def heavens(p, sun, moon):
    """A horizon round the map, a fixed meridian, two moving arms and their blown glass cover."""
    p.add(*lathe([(.395, 1.547), (.416, 1.565), (.413, 1.63), (.382, 1.663), (.37, 1.667)], 40), "gilt-deep")
    p.add(*lathe([(.414, 1.574), (.421, 1.582), (.418, 1.595)], 40, False, False), "gold-leaf")
    p.add(*lathe([(.366, 1.655), (.347, 1.68), (.275, 1.679)], 40), "gold-leaf")
    for i in range(24):
        angle = turned(15*i)
        p.add([(.418, y, z) for y, z in [(-.025, 1.615), (0, 1.597), (.025, 1.615), (0, 1.634)]],
              [(0, 1, 2, 3)], "lacquer", angle)
    p.add(*lathe([(.265, 1.677), (.249, 1.694)], 32), "porcelain")
    for x, y, a, length in [(-.125, -.078, 18, .051), (-.043, -.015, 38, .086), (.034, .03, 55, .071), (.102, .124, 12, .048)]:
        p.add(*ball(1, scale=(length, .026, .009), n=10, m=4), "pine", move(x, y, 1.695) @ turned(a))
    p.add(*tube([(.306*cos(i*pi/32), 0, 1.665+.306*sin(i*pi/32)) for i in range(33)], .009, 6),
          "gilt-deep", turned(26))
    for part, r, h, rr, colour, s in [(sun, .218, 1.773, .043, "copper-sun", 1), (moon, .149, 1.859, .037, "moony", -1)]:
        part.add(*ball(rr, (s*r, 0, h), n=12, m=7), colour)
        part.add(*tube([(0, 0, h), (s*r, 0, h)], .006, 6), "gilt")
        p.add(*tube([(r*cos(i*pi/12), r*sin(i*pi/12), h) for i in range(24)], .004, 3, True), "brass-deep")
    rod(p, (0, 0, 1.677), (0, 0, 1.876), .009, "brassy")
    p.add(*lathe([(.369*cos(i*pi/24), 1.666+.386*sin(i*pi/24)) for i in range(12)]+[(.003, 2.052)], 32, False), "glow-clear")


def yearclock():
    start()
    kit.STUFFS.update({
        "gold-leaf": ((.92, .745, .41), .62), "blued": ((.116, .149, .199), 0),
        "porcelain": ((.864, .901, .92), 0), "silver-tag": ((.678, .732, .765), .49),
        "copper-sun": ((.84, .347, .174), .34), "pearl": ((.649, .687, .716), 0),
        "vellum": ((.854, .751, .536), 0),
        "glow-clear": ((.63, .77, .81), 0),
    })
    p, turning, sun, moon = Part("foot"), Part("clock"), Part("sun"), Part("moon")
    pedestal(p)
    drum(turning)
    heavens(turning, sun, moon)
    measuring.done("yearclock", [p, turning, sun, moon], least=.74)


# --- the sword ---
def toolsword():
    """A short sword whose sheath opens along its length; what is in it is for mending clocks."""
    start()
    p, low, high, guard = Part("grip"), Part("sheath-low"), Part("sheath-high"), Part("guard")
    y, z = 0, .62
    box(p, (-.30, .06, .02), (2.5, .82, .04), "timber")
    for x in (-1.10, .42):
        box(p, (x, .20, .26), (.07, .22, .48), "timber-deep")
        box(p, (x, .02, .498), (.07, .30, .05), "timber-deep")
    for x in (-1.10,.42):
        box(p,(x,.20,.091),(.141,.29,.097),"lacquer-lit",.012)
        box(p,(x,.175,.199),(.092,.279,.028),"gilt-deep")
        box(p,(x,.006,.528),(.082,.226,.015),"lacquer")
        for y0 in (-.094,.107):
            rod(p,(x,y0,.508),(x,y0,.62),.022,"lacquer",10)
    bar(p,(-1.51,.026),(.91,.026),.008,-.352,"braid")
    # The hilt, wound with cord.
    p.add(*tube([(-1.42, y, z), (-.72, y, z)], [.074, .080], 10), "fuji")
    for i in range(7):
        x = -1.36+.092*i
        for s in (1, -1):
            p.add([(x, y-.076, z+s*.05), (x+.022, y-.080, z+s*.05), (x+.092, y-.080, z-s*.05), (x+.070, y-.076, z-s*.05)][::-s], [(0, 1, 2, 3)], "collar")
    p.add(*tube([(-1.47, y, z), (-1.41, y, z)], .082, 10), "gilt-deep")
    for u in (-1.423,-.734):
        ferrule(p,move(u,y,z) @ turned(90,"Y"),.085,0,.032,"gilt")
    for j in range(7):
        u = -1.328+.092*j
        disc(p,u,z,.009,-.084,"gilt",9)
        p.add(*tube([(u-.038,-.067,z+.043),(u-.012,-.048,z+.067),(u+.022,.018,z+.076),(u+.039,.071,z+.03)],.01,6),"collar")
    guard.add(*lathe([(.165, -.016), (.165, .016)], 32), "gilt-deep", move(-.69, y, z) @ Matrix.Diagonal((1, .8, 1, 1)) @ turned(90, "Y"))
    guard.add(*lathe([(.10, -.020), (.10, .020)], 12), "gilt", move(-.69, y, z) @ turned(90, "Y"))
    for side in (-1,1):
        for i in range(8):
            angle = i*pi/4
            guard.add(*ball(.012,(-.69+.016*side,.10*cos(angle),z+.132*sin(angle)),n=8,m=4),"gilt")
    # The sheath in two halves, one over the other, that turn about its end.
    n = 14
    for q, sign in [(high, 1), (low, -1)]:
        loops = []
        for x, r in [(-.66, .098), (.0, .100), (.62, .090), (.76, .060)]:
            loops.append([(x, y-r*.62*cos(pi*i/n), z+sign*r*sin(pi*i/n)) for i in range(n+1)])
        places = [v for loop in loops for v in loop]
        w = n+1
        faces = [(k*w+i, k*w+i+1, (k+1)*w+i+1, (k+1)*w+i) for k in range(3) for i in range(n)]
        q.add(places, [f[::-1] for f in faces] if sign > 0 else faces, "sheath")
        inner = [(x, y-r*.62*c, z+sign*r*.72*s) for x, r in [(-.65, .098), (.0, .100), (.62, .090), (.75, .060)] for c, s in [(1, 0), (.72, .8), (-.72, .8), (-1, 0)]]
        inside = [(k*4+i, k*4+i+1, (k+1)*4+i+1, (k+1)*4+i) for k in range(3) for i in range(3)]
        q.add(inner, inside if sign > 0 else [f[::-1] for f in inside], "sheath-in")
        for loop in (loops[0], loops[-1]):
            both(q, loop, [tuple(range(w))], "sheath-in")
        for x,r in [(-.634,.099),(-.45,.10),(-.41,.10),(.40,.094),(.44,.094),(.695,.075)]:
            q.add(*tube([(x,y-(r*.62+.001)*cos(pi*i/n),z+sign*r*sin(pi*i/n)) for i in range(n+1)],.008,6),"gilt")
        for k in range(6):
            x0 = -.36+k*.124
            for i in range(3):
                a = pi*(.055+.073*i)
                q.add(*ball(1,(x0+i*.025,-.061*cos(a),z+sign*.098*sin(a)),(.021,.005,.006),6,4),"braid")
    # What lies in it: a driver, a file, pincers, a small hammer, tweezers.
    tools = Part("tools")
    y0 = -.02
    rod(tools, (-.60, y0, z), (-.40, y0, z), .026, "cherry", 7)
    rod(tools, (-.40, y0, z), (-.16, y0, z), .010, "steely", 5)
    box(tools, (-.145, y0, z), (.04, .010, .030), "steely")
    rod(tools, (-.08, y0, z+.012), (.06, y0, z+.012), .024, "rust", 7)
    box(tools, (.19, y0, z+.012), (.26, .014, .036), "steely")
    for k in range(6):
        bar(tools, (.09+.04*k, z-.004), (.10+.04*k, z+.028), .006, y0-.009, "graphite")
    for s in (1, -1):
        tools.add(*tube([(.38, y0, z+s*.034), (.55, y0, z+s*.020), (.61, y0, z), (.70, y0, z-s*.018), (.74, y0, z-s*.004)], [.012, .012, .015, .012, .007], 5), "steely")
    disc(tools, .61, z, .017, y0-.018, "gilt", 8)
    rod(tools, (.80, y0, z), (1.06, y0, z), .012, "cherry", 6)
    box(tools, (1.085, y0, z), (.055, .045, .120), "steely", .008)
    for x0,r in [(-.562,.028),(-.419,.028),(-.392,.018),(-.064,.026),(.052,.025),(1.039,.017)]:
        ferrule(tools,move(x0,y0,z+(.012 if -.1<x0<.1 else 0)) @ turned(90,"Y"),r,0,.017,"gilt",10)
    for side in (-1,1):
        tools.add(*tube([(.374,y0,z+side*.034),(.448,y0,z+side*.034),(.518,y0,z+side*.025)],.015,8),"lacquer-lit")
    # The halves part on a slope towards those who watch, and the tools lie flat in the lower one.
    for place in tools.places:
        place.x = -.60+(place.x+.60)*.74
    for q, tilt, off in [(low, 40, 0), (high, 40, 0), (tools, -50, .030)]:
        to = move(0, y-off*sin(40*pi/180), z+off*cos(40*pi/180)) @ turned(tilt, "X") @ move(0, -y, -z)
        for place in q.places:
            place.x, place.y, place.z = to @ Vector((place.x, place.y, place.z))
    measuring.done("toolsword", [p, low, high, guard, tools])


# --- in summer ---
def summersnow():
    """A wide low bowl with a lid on a tray, a round fan beside it; there is a hill of snow in it."""
    start()
    p, lid = Part("tray"), Part("lid")
    box(p, (0, 0, .03), (2.7, 1.3, .06), "timber", .012)
    box(p, (-.22, .02, .085), (1.70, 1.06, .05), "lacquer-lit", .012)
    bowl = move(-.22, .02, .11)
    p.add(*lathe([(.26, 0), (.25, .06), (.50, .12), (.66, .24), (.63, .24), (.50, .16)], 24, True, False), "teal", bowl)
    p.add(*lathe([(.662, .215), (.668, .245), (.625, .245)], 24, False, False), "paperwhite", bowl)
    for r,z,c in [(.656,.216,"gilt-deep"),(.259,.035,"paperwhite")]:
        ferrule(p,bowl,r,z,.016,c,40)
    for i in range(28):
        a = i*pi/14
        p.add(*tube([(r*cos(a),r*sin(a),z) for r,z in [(.508,.12),(.55,.15),(.612,.198)]],.006,4),"paperwhite",bowl)
    # The snow: hills and hollows, in two colours, so that it is not taken for rice.
    rng = Random(11)
    n, rows = 42, []
    for r, z in [(.62, .20), (.55, .31), (.43, .44), (.28, .57), (.13, .67)]:
        rows.append([(r*q*cos(2*pi*i/n), r*q*sin(2*pi*i/n), z+rng.uniform(-.016, .016)) for i in range(n) for q in [1+.05*sin(5*2*pi*i/n+7*r)+rng.uniform(-.02, .02)]])
    # It does not go through the bowl.
    rows[0] = [(.60*cos(2*pi*i/n), .60*sin(2*pi*i/n), .225) for i in range(n)]
    places = [v for row in rows for v in row]+[(.01, -.01, .72)]
    for k in range(4):
        for i in range(n):
            q = [k*n+i, k*n+(i+1) % n, (k+1)*n+(i+1) % n, (k+1)*n+i]
            p.add([places[v] for v in q], [(0, 1, 2, 3)], "snow-low" if k == 0 else "snow", bowl)
    for i in range(n):
        p.add([places[4*n+i], places[4*n+(i+1) % n], places[-1]], [(0, 1, 2)], "snow", bowl)
    lid.add(*lathe([(.70,.24),(.70,.295),(.685,.405),(.64,.52),(.562,.624),(.44,.72),(.31,.77),(.14,.80)],40),"lacquer",bowl)
    for z,r in [(.259,.706),(.309,.702),(.716,.45),(.777,.29)]:
        ferrule(lid,bowl,r,z,.014,"gilt",40)
    for i in range(16):
        a = i*pi/8
        lotus = [(.678,.45),(.662,.479),(.64,.532),(.63,.545)]
        lid.add(*tube([(r*cos(a),r*sin(a),z) for r,z in lotus],[.006,.032,.026,.002],6),"braid",bowl)
    lid.add(*lathe([(.13, .79), (.20, .86), (.16, .87), (.10, .80)], 14, False, False), "gilt-deep", bowl)
    # A fan with waves.
    fan = move(.98, -.246, .075) @ turned(24)
    p.add(*lathe([(.31, 0), (.31, .014)], 20), "tag", fan)
    rod(p, tuple(fan @ Vector((0, -.29, .012))), tuple(fan @ Vector((0, -.62, .012))), .020, "straw", 6)
    for i in range(13):
        a = (.2+i*.05)*pi
        p.add(*tube([(0,-.30,.016),(.305*cos(a),.305*sin(a),.016)],.003,3),"collar",fan)
    for k, wide in enumerate((.36, .50, .42)):
        line = [(-wide/2+wide*i/6, .13-.12*k+.022*sin(pi*i)+.03*(i % 2), .017) for i in range(7)]
        p.add([(u, v+d, w) for u, v, w in line for d in (0, .035)], [(2*i, 2*i+2, 2*i+3, 2*i+1) for i in range(6)], "fuji" if k % 2 else "teal", fan)
    measuring.done("summersnow", [p, lid])


def icebowls():
    """A wide tub of grains that make cold, and in it a bowl of water; that freezes from its edge to its middle."""
    start()
    kit.STUFFS.update({"frozen": ((.86, .92, .95), 0.0), "frozen-deep": ((.70, .82, .89), 0.0), "grains": ((.80, .78, .72), 0.0), "grains-low": ((.66, .65, .62), 0.0)})
    p, bowl, water, frost = Part("tub"), Part("bowl"), Part("water"), Part("frost")
    # No wider than the tub: whoever is at a `-beside` mark stands 0.95 m to the side of it, and not on the board.
    box(p, (0, 0, .03), (1.56, 1.56, .06), "timber", .012)
    at = move(0, 0, .06)
    p.add(*lathe([(.66, 0), (.76, .50), (.70, .50), (.68, .36)], 32, True, False), "tub", at)
    for z in (.10, .40):
        q = .66+.20*z
        p.add(*lathe([(q, z-.025), (q+.014, z), (q, z+.025)], 32, False, False), "hoop", at)
    for i in range(32):
        a = 2*pi*(i+.5)/32
        if sin(a) < 0:
            p.add(*tube([(.664*cos(a), .664*sin(a), .02), (.755*cos(a), .755*sin(a), .49)], .0045, 3), "tub-deep", at)
    # The grains, higher here and lower there, with the hollow in which the bowl stands.
    for z,r in [(.10,.696),(.40,.756)]:
        p.add(*lathe([(r,z-.006),(r,z+.006)],32,False,False),"straw",at)
    for i in range(32):
        a = i*pi/16
        rod(p,(.699*cos(a),.699*sin(a),.56),(.762*cos(a),.762*sin(a),.56),.003,"tub-deep",4)
    rng = Random(5)
    n, rows = 16, []
    for r, z in [(.70, .36), (.60, .41), (.50, .40), (.38, .33)]:
        rows.append([(r*cos(2*pi*i/n), r*sin(2*pi*i/n), z+(0 if r == .70 else rng.uniform(-.022, .022))) for i in range(n)])
    places = [v for row in rows for v in row]
    for k in range(3):
        faces = [(k*n+i, k*n+(i+1) % n, (k+1)*n+(i+1) % n, (k+1)*n+i) for i in range(n)]
        p.add(places, faces, "grains-low" if k == 2 else "grains", at)
    p.add(rows[3], [tuple(range(n))], "grains-low", at)
    for _ in range(28):
        a, r, s = rng.uniform(0, 2*pi), rng.uniform(.50, .64), rng.uniform(.016, .032)
        box(p, (r*cos(a), r*sin(a), .06+.42), (s, s, s), "paperwhite")
    # The bowl, and the water in it.
    bowl.add(*lathe([(.16, .36), (.18, .40), (.36, .50), (.44, .70), (.415, .70), (.40, .62)], 32, True, False), "teal", at)
    bowl.add(*lathe([(.442, .675), (.447, .705), (.41, .705)], 32, False, False), "paperwhite", at)
    for z,r in [(.51,.367),(.618,.409),(.652,.421)]:
        bowl.add(*lathe([(r,z-.006),(r+.006,z+.006)],32,False,False),"paperwhite",at)
    ring = lambda r, z, k=32: [(r*cos(2*pi*i/k), r*sin(2*pi*i/k), .06+z) for i in range(k)]
    water.add(ring(.402, .62), [tuple(range(32))], "water-deep")
    for x, y, wide in ((-.10, .08, .20), (.08, -.10, .26), (.02, .20, .12)):
        water.add([(x-wide/2, y, .686), (x+wide/2, y, .686), (x+wide/2-.03, y+.018, .686), (x-wide/2+.03, y+.018, .686)], [(0, 1, 2, 3)], "water")
    # Ice, ring by ring from the edge; the last is all of it.
    ices = []
    for k, inner in enumerate((.32, .22, .11, 0)):
        q = Part(f"ice-{k}")
        a = ring(.40, .632)
        b = [(x*(1+rng.uniform(-.09, .09)), y*(1+rng.uniform(-.09, .09)), z+.006) for x, y, z in ring(max(inner, .02), .640)]
        q.add(a+b, [(i, (i+1) % 32, 32+(i+1) % 32, 32+i) for i in range(32)], "frozen")
        if not inner:
            q.add(b, [tuple(range(32))], "frozen")
            for _ in range(5):
                u, long = rng.uniform(0, 2*pi), rng.uniform(.10, .30)
                x, y = rng.uniform(-.14, .14), rng.uniform(-.14, .14)
                q.add(*tube([(x, y, .708), (x+long*cos(u), y+long*sin(u)*.8, .708)], .006, 3), "frozen-deep")
        ices.append(q)
    # What comes white on the edges of the tub and of the bowl.
    for r, z, wide, k in [(.735, .492, .050, 20), (.425, .698, .034, 16)]:
        line = [[(q*cos(2*pi*i/k), q*sin(2*pi*i/k), z+h) for i in range(k)] for q, h in [(r-wide*(.6+.4*rng.random()), .004), (r, .022), (r+wide, .004)]]
        frost.add([v for row in line for v in row], [(m*k+i, m*k+(i+1) % k, (m+1)*k+(i+1) % k, (m+1)*k+i) for m in range(2) for i in range(k)], "snow", at)
    measuring.done("icebowls", [p, bowl, water, *ices, frost])


# --- the town on fire, a comb, and the sign of the shop ---
# Where a flame has its foot, in the picture that whoever watches has of it: to the side, up, back, and how many times as large as it was made it is.
# (src/props/modelled/hisashige.ts has them too.) The first are on the houses here, two before them on the ground; the rest are on the town that the stage has around it.
FLAMES = [(-7.0, 4.2, 6.9, 2.9), (-4.4, 4.8, 6.7, 3.7), (1.2, 4.6, 6.7, 3.4), (3.4, 5.0, 6.9, 4.0), (10.0, 4.6, 6.9, 3.8), (12.0, 4.2, 6.7, 3.0),
          (-1.5, 0, 4.7, 1.5), (7.6, 0, 4.5, 1.9),
          (-10.2, 5.2, 16.6, 4.6), (-6.2, 5.0, 16.8, 5.4), (-1.6, 5.2, 16.6, 5.0), (3.2, 5.0, 16.8, 5.6), (7.4, 5.2, 16.6, 5.0), (12.0, 5.0, 16.8, 5.4),
          (-10.2, 4.6, 2.5, 2.8), (-10.2, 4.8, 9.5, 3.6), (15.4, 4.6, 3.0, 2.8), (15.4, 4.8, 10.0, 3.6)]
SMOKES = [(-8.0, 9.6, 17.4, 4.4), (-1.2, 11.0, 17.4, 5.2), (6.0, 10.0, 17.4, 4.8), (12.6, 11.2, 17.4, 5.0), (2.4, 8.6, 7.8, 3.0)]


def townfire():
    """Houses of two floors with fire over them, as large as houses are, and fire on the town behind them; and what is left of it all the day after."""
    start()
    kit.STUFFS.update({key: (OWN[key], 0.0) for key in ("fire-far", "fire", "fire-in", "fire-smoke")})
    houses, posts = Part("houses"), Part("posts")
    rng = Random(9)
    for x, w, high in [(-5.2, 5.4, 4.5), (3.2, 5.8, 4.9), (11.0, 5.0, 4.4)]:
        y, d = 7.0, 2.0
        box(houses, (x, y, high/2), (w, 2*d, high), "burnt-wall")
        for foot, over, tall, back in [(high, .60, 1.35, 0), (2.35, .75, .45, 1)]:
            deep = (y-d-over, y-d+.1 if back else y+d+over)
            ridge = (y-d-.05, y-d+.1) if back else (y-.08, y+.08)
            houses.add(*rings([[(x-w/2-.35, a, z), (x+w/2+.35, a, z), (x+w/2+.35, b, z), (x-w/2-.35, b, z)] for (a, b), z in ((deep, foot), (deep, foot+.12), (ridge, foot+tall))]), "burnt-roof")
        for low, up, many in [(.35, 1.95, 4), (2.98, 4.0, 4)]:
            for k in range(many):
                q, h = x-w/2+w*(k+.5)/many, w/many*.34
                flat(houses, [(q-h, low), (q+h, low), (q+h, up), (q-h, up)], y-d-.01, "fire" if k % 2 else "fire-in")
                for t in (-.33, .33):
                    bar(houses, (q+h*t*1.6, low), (q+h*t*1.6, up), .07, y-d-.03, "burnt-roof")
    # What stands of it when that is over: posts, beams that hang, heaps. Nothing where somebody stands, and a heap over the bench.
    for x, w, y in [(-5.4, 4.6, 3.4), (-3.4, 3.8, 9.0), (3.6, 4.6, 4.6), (9.6, 5.0, 2.4), (8.4, 5.0, 9.4), (-9.6, 4.4, 8.6), (14.4, 4.0, 7.4)]:
        for k in range(4):
            q, tall, b = x-w/2+w*k/3, rng.uniform(.9, 3.5), y+rng.uniform(-.5, .5)
            posts.add(*tube([(q, b, 0), (q+rng.uniform(-.30, .30), b+.05, tall)], [.115, .050], 5), "char")
        a, b = rng.uniform(.8, 1.9), rng.uniform(.3, 1.4)
        posts.add(*tube([(x-w/2, y-.08, a), (x, y-.10, (a+b)/2+.08), (x+w/2, y-.08, b)], [.080, .090, .050], 4), "char")
        for k in range(3):
            q, s = x+rng.uniform(-.5, .5)*w, rng.uniform(.10, .24)
            box(posts, (q, y-.8+rng.uniform(-.4, .4), s*.4), (s*3.4, s*1.8, s*.9), "char" if k % 2 else "ash-pale")
    for k in range(9):
        a, b = (4.0+rng.uniform(0, .5), -.35+.11*k, .16+.05*(k*5 % 7)), (6.6+rng.uniform(-.4, .3), -.45+.13*k, .14+.06*(k*3 % 7))
        posts.add(*tube([a, b], [.13, .10], 4), "char" if k % 4 else "burnt-wall")
    box(posts, (5.35, .06, .29), (2.1, .80, .58), "char")
    # Farther off all is burnt down too, as far as one sees: broken walls and heaps, one behind the other.
    for y, c, low, many in [(19, "ruin", 1.1, 19), (27, "ruin-far", 2.0, 17)]:
        line = []
        for k in range(many+1):
            q = -34+74*k/many
            high = low+rng.uniform(0, 1.0)+(rng.uniform(.8, 2.2) if k % 3 == 1 else 0)
            line += [(q-.9, high*.82), (q-.1, high), (q+.1, high*.55)]
        flat(posts, [(-36, 0), (42, 0), *line[::-1]], y, c)
    flat_ground = [(-36, -6.5), (42, -6.5), (42, 27), (-36, 27)]
    posts.add([(a, b, .014) for a, b in flat_ground], [(0, 1, 2, 3)], "ash")
    # One tongue of fire, in three colours.
    tongue = Part("flame-0")
    for wide, tall, y, c in [(.46, 1.45, 0, "fire-far"), (.32, 1.02, -.010, "fire"), (.17, .60, -.020, "fire-in")]:
        half = [(0, 0), (.62, .02), (1, .22), (.86, .42), (.60, .56), (.66, .74), (.24, .88)]
        flat(tongue, [(wide*a, tall*b) for a, b in half]+[(wide*.10, tall)]+[(-wide*a*.92, tall*b*.94) for a, b in half[:0:-1]], y, c)
    puff = Part("smoke-0")
    flat(puff, [(r*(.84+.18*abs(sin(3.5*a)))*cos(a), r*(.84+.18*abs(sin(3.5*a)))*sin(a)*.8) for r in (.62,) for a in [2*pi*k/21 for k in range(21)]], 0, "fire-smoke")
    measuring.done("townfire", [houses, measuring.cut(posts)], [tongue, puff], far=.5, more=[
        ("flame", [move(x, y, z) @ scaled(s=s) for x, z, y, s in FLAMES]), ("smoke", [move(x, y, z) @ scaled(s=s) for x, z, y, s in SMOKES])])


def steamship():
    """A ship of wood with two masts, a funnel and a wheel at its side, on a stand with the sea on it, and a gun on the shore before it."""
    start()
    p, wheel, puff, wave = Part("ship"), Part("wheel"), Part("puff-0"), Part("wave-0")
    box(p, (0, 0, .06), (3.6, 1.3, .12), "lacquer", .02)
    box(p, (0, .06, .15), (3.46, 1.06, .06), "water-deep")
    # The hull, from its bow on the left to its stern: how far along, how wide, how low and how high it is there.
    ribs = [(-1.42, .02, .52, .98), (-1.10, .15, .26, .90), (-.55, .235, .18, .84), (.20, .245, .18, .84), (.85, .20, .20, .90), (1.18, .15, .34, .98)]
    for low, high, k, of in [(0, .72, 1.0, "enamel"), (.72, .80, 1.03, "paperwhite"), (.80, 1, 1.02, "timber-deep")]:
        rows = []
        for x, w, a, b in ribs:
            y0, y1 = [w*k*(.45+.55*min(1, q*1.5)) for q in (low, high)]
            z0, z1 = a+(b-a)*low, a+(b-a)*high
            rows.append([(x, .1-y0, z0), (x, .1-y1, z1), (x, .1+y1, z1), (x, .1+y0, z0)])
        p.add(*rings(rows), of)
    for x, tall, lean in [(-.72, 2.25, .05), (.66, 2.05, .08)]:
        rod(p, (x, .1, .80), (x+lean, .1, tall), .024, "signwood", 6)
        for z, w in [(tall-.30, .36), (tall-.72, .50)]:
            q = x+lean*(z-.8)/(tall-.8)
            rod(p, (q-w, .07, z), (q+w, .07, z), .016, "timber-deep", 5)
            p.add(*tube([(q-w*.94, .06, z-.035), (q, .05, z-.055), (q+w*.94, .06, z-.035)], [.020, .036, .020], 5), "paperwhite")
        for q in (-.44, .44):
            rod(p, (x+q, .1, .86), (x+lean, .1, tall-.06), .005, "soot", 3)
    rod(p, (-1.38, .1, .94), (-1.80, .1, 1.16), .018, "signwood", 5)
    rod(p, (-1.76, .1, 1.14), (-.68, .1, 2.12), .005, "soot", 3)
    p.add(*lathe([(.085, 0), (.080, .62), (.098, .64), (.098, .70)], 10), "soot", move(.02, .1, .84))
    p.add(*lathe([(.087, 0), (.086, .07)], 10, low=False, high=False), "lantern-red", move(.02, .1, 1.26))
    box(p, (.34, .1, .90), (.36, .24, .13), "plank")
    # Planked rail, rows of portholes following the sheer, a pilothouse and stays.
    for a,b in zip(ribs,ribs[1:]):
        u,w,lo,hi = a
        v,d,bottom,top = b
        for t in (0,.103):
            rod(p,(u,.1-w*1.04,hi+t),(v,.1-d*1.04,top+t),.011,"signwood",5)
        for f in (0,.5):
            x0 = u+(v-u)*f
            y0 = .1-(w+(d-w)*f)*1.04
            z0 = hi+(top-hi)*f
            rod(p,(x0,y0,z0),(x0,y0,z0+.104),.007,"signwood",4)
            if -.42<x0<.40 or x0< -1.2 or x0>.94:
                continue
            facing(p,(x0,y0+.029,z0-.238),.041,.041,"brassy",12)
            disc(p,x0,z0-.238,.029,y0-.014,"hollow",12)
    box(p,(.335,.09,1.042),(.324,.225,.16),"paperwhite",.01)
    box(p,(.335,.09,1.134),(.379,.26,.036),"timber-deep",.007)
    for i in range(4):
        box(p,(.216+i*.079,-.028,1.06),(.059,.012,.085),"curtain-deep")
    for z in (1.01,1.219,1.465):
        ferrule(p,move(.02,.1),.09,z,.019,"brass-deep")
    for x0,top,dx in [(-.72,2.25,.05),(.66,2.05,.08)]:
        for z in (top-.3,top-.72):
            u = x0+dx*(z-.8)/(top-.8)
            for side in (-1,1):
                rod(p,(u+side*(.35 if z>top-.4 else .49),.07,z),(u+.013,.10,z+.246),.0045,"straw",4)
        for side in (-1,1):
            rod(p,(x0+side*.16,-.098,.895),(x0+dx,.09,top-.284),.005,"straw-deep",4)
    rod(p,(-.67,.1,2.23),(.73,.1,2.01),.005,"soot",4)
    # The box over the wheel, open to the front.
    x, y, z, r = -.02, -.20, .46, .29
    arch = [(x+(r+.05)*cos(pi*i/10), z+.06+(r+.05)*sin(pi*i/10)) for i in range(11)]
    inner = [(x+(r+.005)*cos(pi*i/10), z+.06+(r+.005)*sin(pi*i/10)) for i in range(11)]
    for i in range(10):
        flat(p, [inner[i], arch[i], arch[i+1], inner[i+1]][::-1], y-.06, "signwood")
        (a, b), (c, d) = arch[i], arch[i+1]
        p.add([(a, y-.06, b), (a, y+.14, b), (c, y+.14, d), (c, y-.06, d)], [(0, 1, 2, 3)], "timber-deep")
    to = move(x, y, z) @ turned(90, "X")
    wheel.add(*lathe([(.046,-.058),(.054,.055),(.049,.08),(.031,.095)],16),"gilt-deep",to)
    bent(wheel,x,z,.207,.225,0,360,y-.065,"lacquer-red",36)
    bent(wheel,x,z,.239,.247,0,360,y-.064,"braid",36)
    disc(wheel,x,z,.022,y-.097,"shell-iron",12)
    bent(p,x,z+.06,r+.041,r+.052,0,180,y-.065,"brass-deep",32)
    for k in range(8):
        a = 2*pi*k/8
        rod(wheel, (x, y, z), (x+r*.92*cos(a), y, z+r*.92*sin(a)), .013, "lantern-red", 4)
        disc(wheel,x+.217*cos(a),z+.217*sin(a),.012,y-.069,"gilt",8)
        b = a+2*pi/8
        rod(wheel, (x+r*.74*cos(a), y, z+r*.74*sin(a)), (x+r*.74*cos(b), y, z+r*.74*sin(b)), .011, "lantern-red", 4)
        box(wheel, (0, 0, 0), (.09, .11, .022), "signwood", 0, move(x+r*.88*cos(a), y, z+r*.88*sin(a)) @ turned(-degrees(a), "Y"))
    flat(puff, [(.17*(.84+.18*abs(sin(2.5*a)))*cos(a), .17*(.84+.18*abs(sin(2.5*a)))*sin(a)) for a in [2*pi*k/20 for k in range(20)]], 0, "ash-pale")
    edge = [(-.62, 0), (-.40, .055), (-.20, .02), (.02, .07), (.24, .02), (.44, .055), (.62, 0)]
    flat(wave, edge+[(.62, -.05), (-.62, -.05)], 0, "water")
    # A gun on the shore, looking out to the left.
    box(p, (1.36, -.38, .22), (.66, .46, .20), "stoneware", .02)
    to = move(1.40, -.38, .50) @ turned(-84, "Y")
    p.add(*lathe([(.085, -.24), (.098, -.20), (.085, -.05), (.070, .16), (.056, .42), (.066, .44), (.066, .48)], 10), "shell-iron", to)
    for side in (-.12, .12):
        box(p, (1.42, -.38+side, .40), (.40, .045, .13), "timber-deep")
        for q in (1.29, 1.55):
            p.add(*lathe([(.062, -.02), (.062, .02)], 10), "timber", move(q, -.38+side*1.3, .375) @ turned(90, "X"))
    measuring.done("steamship", [p, wheel], [puff, wave], more=[("puff", [move(.02, .06, 1.62)]*4), ("wave", [move(-1.05, -.36, .20), move(.0, -.44, .20), move(1.0, -.10, .20)])])


def shellcomb():
    """A comb of tortoise shell: the light goes into it, and it has dark clouds."""
    start()
    p = Part("comb")
    n = 14
    top = [(-.085+.17*i/n, .062+.040*sin(pi*i/n)) for i in range(n+1)]
    for y, way in ((-.006, 1), (.006, -1)):
        q = [(x, y, z) for x, z in top]+[(.085, y, .044), (-.085, y, .044)]
        p.add(q, [tuple(range(len(q)))[::way]], "amber")
    edge = top+[(.085, .044), (-.085, .044)]
    m = len(edge)
    p.add([(x, y, z) for y in (-.006, .006) for x, z in edge], [(i, (i+1) % m, m+(i+1) % m, m+i)[::-1] for i in range(m)], "amber")
    for i in range(17):
        x = -.080+.010*i
        box(p, (x, 0, .024), (.0050 if 0 < i < 16 else .010, .009, .044), "amber")
    for x, z, a, b in [(-.052, .066, .020, .010), (.004, .082, .026, .012), (.050, .064, .018, .010), (-.020, .058, .012, .006), (.030, .054, .010, .005)]:
        flat(p, [(x+a*cos(2*pi*i/9)*(1+.2*sin(3*i)), z+b*sin(2*pi*i/9)) for i in range(9)], -.0066, "amber-deep")
    measuring.done("shellcomb", [p])


# (The strokes of the words on the sign are those of the hand that writes on the stage, src/parts/writing.)
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "hisashige.json")) as file:
    STROKES = json.load(file)


def shopsign():
    """A board of wood between two posts, written on from the top down and from the right to the left, as they did then."""
    start()
    p, ink = Part("sign"), Part("words")
    low, high, wide = .52, 1.62, 1.22
    box(p, (0, .02, low+high/2), (wide, .05, high), "signwood", .01)
    for side in (1, -1):
        box(p, (side*(wide/2+.05), .02, (low+high)/2+.06), (.09, .09, low+high+.12), "timber-deep", .01)
        box(p, (side*(wide/2+.05), .02, .05), (.16, .62, .10), "timber-deep")
    box(p, (0, .02, low+high+.13), (wide+.42, .30, .07), "roof-tile")
    box(p, (0, .02, low+high+.18), (wide+.30, .16, .05), "roof-lit")
    box(p, (0, .02, low-.05), (wide, .06, .07), "timber-deep")
    for k, line in enumerate(("万般の", "機械考案の", "依頼に応ず")):
        size = .285
        for i, letter in enumerate(line):
            for it in STROKES[letter]:
                ribbon(ink, it["path"], it["thick"]*1.15, "inkline", (.385-.385*k-size/2, low+high-.10-(i+1)*.298+.05), size, -.012)
    measuring.done("shopsign", [p, ink])


# --- the thread ---
def knotstring():
    """A tangle, a looser one, one loop, and then nothing but a line: each a part of its own."""
    start()
    p = Part("board")
    box(p, (0, .16, .03), (3.4, .50, .06), "timber", .012)
    box(p, (0, .30, .98), (3.4, .05, 1.86), "slate", .012)
    mid, y = .98, .10
    states = []
    rng = Random(21)

    def thread(name, places, r=.020, n=5):
        q = Part(name)
        q.add(*tube(places, r, n), "thread-red")
        states.append(q)

    def tangled(loops, wide, high, steps, ends, a0, b0):
        """In from the left, round and round, and out on the right."""
        inside = []
        for i in range(steps+1):
            t = i/steps
            a = 2*pi*loops*t
            swell = sin(pi*min(1, max(0, t*1.0)))**.45
            u = wide*swell*sin(a*a0+.4)*(.62+.38*sin(a*.37+1))
            v = high*swell*sin(a*b0+1.1)*(.66+.34*cos(a*.53))
            inside.append((u-ends*.30*(1-2*t), y+.075*sin(a*1.9+.3)*swell, mid+v))
        first, last = inside[0], inside[-1]
        return [(-ends, y, mid), ((-ends+first[0])/2, y, mid+.04), *inside, ((ends+last[0])/2, y, mid-.04), (ends, y, mid)]

    thread("knot-0", tangled(5, .62, .60, 72, 1.10, 1.0, 1.37))
    thread("knot-1", tangled(4, .74, .52, 54, 1.24, 1.0, 1.37))
    thread("knot-2", tangled(2, .86, .42, 32, 1.38, 1.0, 1.5))
    loop = [(-1.5, y, mid), (-.7, y, mid-.06), (-.1, y+.03, mid-.10), (.30, y+.03, mid+.12), (.10, y, mid+.40), (-.22, y-.03, mid+.20), (0, y-.03, mid-.06), (.6, y, mid-.06), (1.5, y, mid)]
    thread("knot-3", kit.curve(loop, 4))
    thread("knot-4", kit.curve([(-1.6, y, mid), (-.8, y, mid-.07), (0, y, mid+.05), (.8, y, mid-.04), (1.6, y, mid)], 3))
    thread("line", [(-1.62, y, mid), (1.62, y, mid)])
    end = Part("end-0")
    end.add(*ball(.052, (0, y, mid), n=9, m=6), "gilt")
    measuring.done("knotstring", [p, *states, end], more=[("end", [move(-1), move(1)])])
