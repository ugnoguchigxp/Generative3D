"""What is done on the desks in the tale of the hairy patients. The viewer is on the
reader's side (-Y). The hand follows the pen, the tool and the slip in modelled/booking.ts."""
import json
from pathlib import Path

import kit
from blank_place import fewer, held, laid, start
from kit import Part, ball, lathe, tube
from measuring import bar, disc, done, move, turned
from mendeleev import box, rect, rod, text
from signs import ribbon

MADE = ("planpad", "bookingpad", "proposals", "skinmodel", "colourkit", "bookingdesk")
# Strokes from the theatre's own src/parts/writing/assets/neat.bin, Y up.
SIGNS = json.loads(Path(__file__).with_suffix(".json").read_text())


def label(p, said, x, z, h, y, of):
    for i, sign in enumerate(said):
        left = x + (i - len(said) / 2) * h
        for line in SIGNS[sign]:
            ribbon(p, fewer(line, .014), .073, of, (left, z - h / 2), h, y)


def planpad():
    rewrite("planpad", "シートを良くする", "安くばい菌を防ぐ")


def bookingpad():
    rewrite("bookingpad", "画面を良くする", "二重予約をなくす")


def rewrite(name, first, next_goal):
    """Use the same gesture and eight pen strokes at both desks."""
    assert len(next_goal) == 8
    p, face, cut = start(), Part("page"), Part("strike")
    box(p, (0, 0, .004), (.408, .233, .008), "felt", .003)
    box(p, (0, 0, .009), (.39, .218, .005), "paper", .002)
    box(p, (0, 0, .012), (.39, .218, .001), "ivory")
    for x in [-.13, .13]:
        box(p, (x, .103, .014), (.06,.022,.003), "steel", .001)
        rod(p, (x-.024,.105,.016), (x+.024,.105,.016), .003, "silver")
    art = Part("lines")
    for y in [.007, -.077]:
        rect(art, 0, y, .35, .0012, 0, "edge")
    label(art, first, 0, .044, .036, -.0003, "ink")
    laid(face, art, 0, 0, .0127, 0)
    box(cut, (0, .044, .0134), (.32, .004, .0004), "sunday")
    letters = []
    for i, c in enumerate(next_goal):
        part, sign = Part(f"sign-{i}"), Part("ink")
        label(sign, c, 0, 0, .039, 0, "back-red")
        laid(part, sign, (i-3.5)*.04, -.038, .0134, -1 if i % 2 else 1)
        letters.append(part)
    pen = held("pen", (0,0,.014), .145, 54, -1, "sunday", .0036)
    done(name, [p, cut, pen, face, *letters])


def skinmodel():
    """The same silicone practice pad twice. A pale edge and a pair of tabs make the drape distinct from the liquid film."""
    p, patch, film, tool = start(), Part("patch"), Part("film"), Part("roller")
    box(p, (0, 0, .009), (.394, .208, .018), "slate", .008)
    box(p, (0, 0, .017), (.38, .194, .012), "silver", .005)
    box(p, (0, 0, .025), (.358, .175, .022), "blush", .01)
    for x, y, r in [(-.146,.041,.003), (-.139,.05,.002), (.126,-.032,.002), (.152,.06,.002)]:
        p.add(*ball(r, (x,y,.036),(1,1,.2)), "copper-old")
    box(patch, (0,0,.038), (.264,.135,.003), "foam", .001)
    box(patch, (0,0,.0396), (.232,.105,.0008), "water")
    for x in [-.137,.137]:
        box(patch, (x,0,.041), (.022,.056,.004), "teal", .002)
        for dx in [-.004,0,.004]:
            box(patch, (x+dx,0,.0432), (.0015,.036,.0005), "edge")
    box(film, (0,0,.0367), (.26,.105,.0013), "teal")
    for y in [-.049,.049]:
        box(film, (0,y,.0375), (.26,.003,.0005), "edge")
    # One roller-width of liquid is left behind the head of the applicator.
    rod(tool, (-.13,-.053,.048), (-.13,.053,.048), .011, "foam")
    for side in [-1,1]:
        y = .054*side
        rod(tool, (-.13,y,.048), (-.113,y,.069), .004, "silver")
    box(tool, (-.114,0,.069), (.023,.118,.014), "felt", .005)
    box(tool, (-.114,0,.078), (.023,.056,.012), "teal", .004)
    tool.add(*tube([(-.114,0,.079),(-.11,-.012,.088),(-.088,-.078,.125),(-.084,-.09,.131)],
                   [.012,.017,.017,.012], 12), "lit")
    box(tool, (-.101,-.039,.119), (.016,.022,.006), "oxygen", .002)
    done("skinmodel", [p, patch, film, tool])


def colourkit():
    """A make-up artist's case. A thin corner is peeled off a sample beside the palette."""
    p, peel = start(), Part("peel")
    box(p, (0,0,.006), (.426,.228,.012), "mount", .006)
    box(p, (-.103,.015,.013), (.192,.162,.01), "iron-old", .004)
    for i, colour in enumerate(["blush","sepia-pale","sepia","bean","back-plum","soft"]):
        at = move(-.163+.06*(i%3),.053-.071*(i//3),.018)
        p.add(*lathe([(.028,0),(.028,.009),(.025,.01)], 20), "brass", at)
        p.add(*lathe([(.024,.01),(.022,.011)], 20), colour, at)
    for y, r in [(-.081,.008),(-.103,.005)]:
        rod(p, (-.192,y,.021), (-.061,y,.021), .004, "wood")
        rod(p, (-.067,y,.021), (-.045,y,.021), .005, "brass")
        p.add(*tube([(-.045,y,.021),(-.024,y,.021),(-.012,y,.021)], [.004,r,.002]), "sepia-pale")
    box(p, (.104,0,.023), (.177,.19,.022), "blush", .01)
    box(p, (.075,0,.035), (.067,.113,.002), "sepia", .001)
    box(peel, (.138,0,.035), (.06,.113,.002), "sepia", .001)
    box(peel, (.165,0,.036), (.015,.039,.003), "ivory", .001)
    done("colourkit", [p, peel])


def bookingdesk():
    """The 3 o'clock slot on both screens. A yellow note goes over the right bezel, clear of the status."""
    p, screen, free, taken, slip = start(), Part("screen"), Part("free"), Part("taken"), Part("slip")
    kit.STUFFS["lemon"] = ((.99,.85,.4), 0.)
    box(p, (0,.019,.006), (.35,.26,.012), "slate", .005)
    for x in (-.126, .126):
        box(p, (x,.122,.046), (.024,.035,.072), "steel", .003)
    for row in range(3):
        for col in range(9):
            box(p, ((col-4)*.023-.054,-.034-.023*row,.013), (.021,.019,.004), "ink", .001)
    frame = Part("bezel")
    box(frame, (0,.098,.115), (.35,.014,.219), "ink", .005)
    rect(screen,0,.119,.331,.188,.0905,"lit",.003)
    rect(screen,0,.195,.331,.036,.0901,"ink")
    label(screen,"予約",-.108,.195,.029,.0897,"lit")
    for i in range(3):
        disc(screen,.13-.016*i,.195,.004,.0897,"edge",10)
    for row, hour in enumerate("３４"):
        z = .139-row*.072
        rect(screen,0,z,.308,.064,.0901,"foam",.005)
        label(screen,hour+"時",-.094,z,.048,.0896,"ink")
    for part, status, z, shade in [(screen, "空き", .067, "felt"), (free,"空き",.139,"felt"), (taken,"予約済",.139,"back-red")]:
        rect(part,.037,z,.148,.054,.0894,shade,.006)
        label(part,status,.037,z,.041,.089,"lit")
    # Grip near the lower right corner. It starts on the little pad beside the keys.
    box(p, (.114,-.066,.016), (.09,.081,.008), "paper", .001)
    box(slip, (.157,.085,.143), (.09,.001,.08), "lemon")
    rect(slip,.157,.176,.09,.013,.0843,"honey")
    label(slip,"３時",.157,.143,.04,.084,"ink")
    bar(slip,(.129,.116),(.188,.12),.002,.0839,"sunday")
    # A counter display tilted up towards the reader. The bottom edge is the hinge.
    tilt = move(0,0,.016) @ turned(-53.130102, "X") @ move(0,-.09,-.016)
    for part in [frame, slip, screen, free, taken]:
        part.places = [tilt @ q for q in part.places]
    earlier = Part("earlier")
    for x, hour, angle in [(-.112,"１",6),(-.034,"２",-7)]:
        page = Part("slip")
        rect(page,0,0,.067,.059,0,"lemon")
        label(page,hour+"時",0,0,.025,-.0004,"ink")
        laid(earlier, page, x, -.071, .016, angle)
    done("bookingdesk", [p, frame, slip, earlier], [screen, free, taken])


def proposals():
    """What the workshop produced, counted without inventing a design for each of the six proposals."""
    p, last = start(), Part("sixth")
    box(p, (0,0,.003), (.429,.238,.006), "board-black", .002)
    for i, shade in enumerate(["pairs", "stone", "crumbles", "sharp", "smells", "soft"]):
        x, y = (i%3-1)*.142, .055 if i < 3 else -.055
        folder = p if i != 5 else last
        box(folder, (x,y,.008), (.128,.091,.004), shade, .001)
        box(folder, (x-.037,y+.046,.0075), (.045,.012,.002), shade,.001)
        box(folder, (x+.002,y-.001,.010), (.119,.081,.002), "sheet", .001)
        box(folder, (x,y-.002,.011), (.128,.085,.002), shade, .001)
        ink = Part("label")
        disc(ink, -.028, 0, .025, 0, "ivory", 24)
        text(ink, str(i+1), -.028, 0, .033, -.0004, "ink")
        for j in range(3):
            rect(ink, .028, .009-.009*j, .042-.006*j, .003, 0, "ivory")
        laid(folder, ink, x, y, .0124, 0)
    done("proposals", [p, last])
