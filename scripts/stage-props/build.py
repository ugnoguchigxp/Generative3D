"""Run by ./make.ts in Blender: -- <folder of the work> <model>..."""
import os
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.extend(os.path.join(os.path.dirname(__file__), "..", directory) for directory in ("food", "bread"))

import akhnai
import archimedes
import asking
import bay
import bees
import bicycle
import bridges
import casket
import chess
import calculator
import chopsticks
import comb
import deskphone
import darwin
import darwin_seeds
import dials
import dinosaur
import falling
import blank_place
import booking
import blasts
import faraday
import feast
import flip_phone
import fluff
import goatcart
import hand_horn
import hisashige
import housefly
import jetliner
import kaitai
import karakuri
import athens
import laches
import landlines
import launchscreen
import maternity
import measuring
import mendeleev
import mobiles
import motors
import necklace
import oldbook
import onedrop
import onedrop_desk
import onedrop_hands
import onedrop_life
import onedrop_rooms
import onedrop_seen
import onedrop_views
import pastimes
import pendulums
import phone_web
import phones
import podium
import portrait
import radiator
import readings
import rocketbits
import rocketbody
import rocketpad
import rosetta
import rustylock
import sandgate
import sandroad
import scales
import serpent
import sheepdog
import shipboard
import signs
import socrates
import skull
import stonetower
import stovecat
import teleprinter
import turing
import weighed
import whichlight
import whichlight_acted
import winding_key

work, *names = sys.argv[sys.argv.index("--") + 1 :]
# What makes each of them; one of which there are several is told which.
alone = {"bicycle": bicycle, "calculator": calculator, "chopsticks": chopsticks, "comb": comb, "goatcart": goatcart, "hand-horn": hand_horn, "housefly": housefly, "necklace": necklace, "oldbook": oldbook, "radiator": radiator, "rocketapart": rocketbody.apart, "rocketbody": rocketbody, "rocketpad": rocketpad, "rustylock": rustylock, "sandgate": sandgate, "tankcap": rocketbody.cap, "scales": scales, "sheepdog": sheepdog, "skull": skull, "stonetower": stonetower, "teleprinter": teleprinter, "winding-key": winding_key}
telephones = {
    "smartphone": (mobiles.smartphone, phone_web.smartphone),
    "flip-phone": (flip_phone.detailed, flip_phone.web),
    "first-iphone": (mobiles.iphone, phone_web.iphone),
    "brick-phone": (mobiles.brick, phone_web.brick),
    "rotary-phone": (landlines.rotary, phone_web.rotary),
    "red-payphone": (landlines.red_payphone, phone_web.red_payphone),
    "payphone": (landlines.payphone, phone_web.payphone),
}
for name in names:
    what, _, of = name.partition("-")
    if name in akhnai.MADE:
        akhnai.MADE[name]()
    elif name in ("wreathscale", "brimwater", "dipvessel", "refillchart", "notchbeam", "ironhand", "underleaf", "solidbeam", "sixparts", "crownscale", "rimscale"):
        getattr(archimedes, name)()
    elif name in ("threelights", "eyelines", "copydesk", "windowleft", "threecolours", "mixeddish", "doorlamps", "crossrod", "sevenbooks", "skyroom", "skyboard", "eyehalf", "pinholebox", "roomplan", "skysection", "eyeback"):
        getattr(whichlight, name)()
    elif name in ("darkwall", "nightdoor", "lampstand", "handlamp", "lampboard", "sighttube", "copybook", "oldvolume", "thickvolume"):
        getattr(whichlight_acted, name)()
    elif name in ("shieldturn", "dialogroll", "wavegalley", "swiftstrings", "wiseprofit", "loosebadge", "clayboar", "threecrops", "delphisteps", "agorapath", "potterwheel", "kindroad"):
        getattr(socrates, name)()
    elif name in ("bowdoll", "springbox", "onecam", "sevencams", "dollface", "lockdrawer", "papercam"):
        getattr(karakuri, name)()
    elif name in ("showfront", "threetricks", "foldcandle", "pickletubs", "mouselamp", "everlamp", "dragonpump", "stretchdial", "yearclock", "toolsword", "summersnow", "icebowls", "townfire", "steamship", "shellcomb", "shopsign", "knotstring"):
        getattr(hisashige, name)()
    elif name in faraday.MADE:
        getattr(faraday, name)()
    elif name in booking.MADE:
        getattr(booking, name)()
    elif name in blank_place.MADE:
        getattr(blank_place, name)()
    elif name in turing.MADE:
        getattr(turing, name)()
    elif name in asking.MADE:
        asking.built(name)
    elif name in blasts.MADE:
        getattr(blasts, name)()
    elif name in ("suitgap", "elementfolio", "atomfoil", "oxygenrows", "massgap", "samevolume", "waterbeam", "orescope", "violetrays", "galliumdrop", "porepair", "sixsamples", "densitybars", "columnnh", "sixsteps"):
        getattr(mendeleev, name)()
    elif name == "stonetower-drop":
        stonetower.drop()
    elif name in alone:
        alone[name].built()
    elif name in telephones:
        phones.built(name, *telephones[name])
    elif name in ("linenpool", "pinlens", "mouldbook", "ivorygap", "threadfinder", "inkpost"):
        getattr(onedrop, name)()
    elif name in onedrop_life.MADE:
        getattr(onedrop_life, name)()
    elif name in onedrop_desk.MADE:
        getattr(onedrop_desk, name)()
    elif name in onedrop_hands.MADE:
        getattr(onedrop_hands, name)()
    elif name in onedrop_views.MADE:
        getattr(onedrop_views, name)()
    elif name in onedrop_seen.MADE:
        getattr(onedrop_seen, name)()
    elif name in onedrop_rooms.MADE:
        getattr(onedrop_rooms, name)()
    elif name in ("abcsheet", "bookpage", "clothscreen", "draftpile", "dutchbook", "gnawmouse", "heapclue", "hiddenline", "kaitaibooks", "marksheet", "oilpond", "seaboat", "twocharts", "wordstrips"):
        getattr(kaitai, name)()
    elif name == "airspeed":
        dials.airspeed()
    elif name == "speedcard":
        dials.speedcard()
    elif name == "deskclock":
        dials.deskclock()
    elif name in ("deskphone", "receiver"):
        getattr(deskphone, name)()
    elif name in ("fossiltooth", "iguanatooth", "goldenbones"):
        getattr(dinosaur, name)()
    elif what == "iguanodon":
        dinosaur.iguanodon(of)
    elif name in ("markedbee", "glasshive", "flowermap", "beedish", "scentfield"):
        bees.built(name)
    elif name in ("skytower", "springdial", "standscale", "earthwindow", "orbitmount", "leakingcup", "dropcabin", "waterglobe", "childletter", "waterball", "liftwall", "stationwall", "homecoming"):
        getattr(falling, name)()
    elif name in ("burningchair", "coalfurnace", "dialscale", "greatscales", "leafwater", "mintglasses", "periwinkles", "threejars", "treehole"):
        getattr(weighed, name)()
    elif what == "chessgame":
        getattr(chess, of)()
    elif name == "chessrows":
        chess.rows()
    elif name in ("discdesk", "discbook", "pooltable", "paperpile"):
        getattr(pastimes, name)()
    elif what == "bay":
        bay.built(of)
    elif what == "bridges":
        bridges.built(of)
    elif what == "casket":
        casket.built(of)
    elif name in ("barkbeetles", "mudbird", "rollingship", "bigtortoise", "twoshells", "birddrawer", "mocktrio", "islandbirds", "beaktree", "beaksizes", "dryyear", "factpage"):
        getattr(darwin, name)()
    elif name in ("bareisle", "threeways", "saltbottles", "seedpots", "sinkfloat", "mudcup", "lettermap", "samepages", "hardbook", "eyesteps", "footrush", "mudleg", "mudglass", "solecup"):
        getattr(darwin_seeds, name)()
    elif what == "feast":
        feast.built(of)
    elif name in ("fluff", "fluffspread", "fluffbot", "packline", "packbolt", "packglue", "packhole", "packplug", "capbin", "idlebot", "wallhole", "steelship"):
        getattr(fluff, name)()
    elif name == "candles":
        maternity.candles()
    elif name == "handbell":
        maternity.bell()
    elif name == "handrail":
        maternity.rail()
    elif name == "wardrows":
        maternity.rows()
    elif name == "twopots":
        maternity.twopots()
    elif name in ("cabinwindow", "dripper", "fishtub"):
        getattr(shipboard, name)()
    elif name in ("pendulum", "pendulumtip", "turntable", "greatpendulum", "sandring"):
        getattr(pendulums, name)()
    elif name in ("waterjar", "brokenjar", "footprints", "sandroad", "sandtray", "scroll", "lineslip", "wornstone", "oillamp", "roadjars", "fieldstone", "sitstone", "cairn", "packdonkey"):
        getattr(sandroad, name)()
    elif name in ("stoa", "goodring"):
        getattr(athens, name)()
    elif what == "paintedpot":
        athens.paintedpot(of)
    elif name == "seafight":
        laches.seafight()
    elif name == "rosetta":
        rosetta.rosetta()
    elif name == "stonecopy":
        rosetta.stonecopy()
    elif name == "handcandle":
        sandgate.handcandle()
    elif name in ("alexring", "birthlines", "coveredrings", "soundboard"):
        getattr(readings, name)()
    elif name in ("columncopy", "kingring", "namerings", "nametag", "obelisk", "templewall"):
        getattr(signs, name)()
    elif name in ("mooneclipse", "earthshadow", "suneclipse", "southstar", "twoeyes", "chordtable", "coinmoon", "moonrow", "bentground", "bowldial", "fiftieths", "moonreach"):
        getattr(measuring, name)()
    elif what == "launchscreen":
        launchscreen.built(of)
    elif name == "dynamo":
        motors.dynamo()
    elif what == "fieldmotor":
        motors.motor(of)
    elif name in ("motorsketch", "sandsketch"):
        motors.sketch(name)
    elif what in ("fuelpipe", "slosh", "wreck"):
        rocketbits.built(name)
    elif name == "airliner":
        jetliner.alone()
    elif what == "jetliner":
        jetliner.built(of)
    elif what == "stovecat":
        stovecat.built(of)
    elif what == "serpent":
        serpent.drunk(of)
    elif name == "neck":
        serpent.neck()
    elif name == "tail":
        serpent.tail()
    elif what == "podium":
        podium.built(of)
    elif what == "portrait":
        portrait.built(of, os.path.join(work, f"{of}.png"))
    else:
        raise SystemExit(f"nobody knows how to make {name}")
