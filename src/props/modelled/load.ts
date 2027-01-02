/** Fetches what was modelled in Blender: shapes with the colours on their corners, and pictures. */
import {
	BufferAttribute,
	type BufferGeometry,
	Color,
	type InterleavedBufferAttribute,
	Matrix3,
	Mesh,
	type MeshStandardMaterial,
	type Texture,
	Vector3,
} from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

const files = {
	gasbag: new URL("./assets/gasbag.glb?no-inline", import.meta.url),
	etherglobe: new URL("./assets/etherglobe.glb?no-inline", import.meta.url),
	showbench: new URL("./assets/showbench.glb?no-inline", import.meta.url),
	"toothdish-one": new URL(
		"./assets/toothdish-one.glb?no-inline",
		import.meta.url,
	),
	"toothdish-seven": new URL(
		"./assets/toothdish-seven.glb?no-inline",
		import.meta.url,
	),
	toothkit: new URL("./assets/toothkit.glb?no-inline", import.meta.url),
	toothpliers: new URL("./assets/toothpliers.glb?no-inline", import.meta.url),
	grazedleg: new URL("./assets/grazedleg.glb?no-inline", import.meta.url),
	struckthigh: new URL("./assets/struckthigh.glb?no-inline", import.meta.url),
	"tierseats-nobody": new URL(
		"./assets/tierseats-nobody.glb?no-inline",
		import.meta.url,
	),
	opchair: new URL("./assets/opchair.glb?no-inline", import.meta.url),
	dentchair: new URL("./assets/dentchair.glb?no-inline", import.meta.url),
	gasstand: new URL("./assets/gasstand.glb?no-inline", import.meta.url),
	mouthmirror: new URL("./assets/mouthmirror.glb?no-inline", import.meta.url),
	nosemask: new URL("./assets/nosemask.glb?no-inline", import.meta.url),
	airmask: new URL("./assets/airmask.glb?no-inline", import.meta.url),
	heartscreen: new URL("./assets/heartscreen.glb?no-inline", import.meta.url),
	"sickbed-plain": new URL(
		"./assets/sickbed-plain.glb?no-inline",
		import.meta.url,
	),
	"sickbed-lump": new URL(
		"./assets/sickbed-lump.glb?no-inline",
		import.meta.url,
	),
	"sickbed-cut": new URL("./assets/sickbed-cut.glb?no-inline", import.meta.url),
	"sickbed-bound": new URL(
		"./assets/sickbed-bound.glb?no-inline",
		import.meta.url,
	),
	"sickbed-today": new URL(
		"./assets/sickbed-today.glb?no-inline",
		import.meta.url,
	),
	"nerveboard-touch": new URL(
		"./assets/nerveboard-touch.glb?no-inline",
		import.meta.url,
	),
	"nerveboard-feels": new URL(
		"./assets/nerveboard-feels.glb?no-inline",
		import.meta.url,
	),
	"nerveboard-under": new URL(
		"./assets/nerveboard-under.glb?no-inline",
		import.meta.url,
	),
	"nerveboard-forgets": new URL(
		"./assets/nerveboard-forgets.glb?no-inline",
		import.meta.url,
	),
	namescroll: new URL("./assets/namescroll.glb?no-inline", import.meta.url),
	barkbeetles: new URL("./assets/barkbeetles.glb?no-inline", import.meta.url),
	mudbird: new URL("./assets/mudbird.glb?no-inline", import.meta.url),
	bigtortoise: new URL("./assets/bigtortoise.glb?no-inline", import.meta.url),
	twoshells: new URL("./assets/twoshells.glb?no-inline", import.meta.url),
	birddrawer: new URL("./assets/birddrawer.glb?no-inline", import.meta.url),
	mocktrio: new URL("./assets/mocktrio.glb?no-inline", import.meta.url),
	islandbirds: new URL("./assets/islandbirds.glb?no-inline", import.meta.url),
	beaktree: new URL("./assets/beaktree.glb?no-inline", import.meta.url),
	beaksizes: new URL("./assets/beaksizes.glb?no-inline", import.meta.url),
	dryyear: new URL("./assets/dryyear.glb?no-inline", import.meta.url),
	factpage: new URL("./assets/factpage.glb?no-inline", import.meta.url),
	bareisle: new URL("./assets/bareisle.glb?no-inline", import.meta.url),
	threeways: new URL("./assets/threeways.glb?no-inline", import.meta.url),
	saltbottles: new URL("./assets/saltbottles.glb?no-inline", import.meta.url),
	seedpots: new URL("./assets/seedpots.glb?no-inline", import.meta.url),
	sinkfloat: new URL("./assets/sinkfloat.glb?no-inline", import.meta.url),
	mudcup: new URL("./assets/mudcup.glb?no-inline", import.meta.url),
	lettermap: new URL("./assets/lettermap.glb?no-inline", import.meta.url),
	samepages: new URL("./assets/samepages.glb?no-inline", import.meta.url),
	hardbook: new URL("./assets/hardbook.glb?no-inline", import.meta.url),
	footrush: new URL("./assets/footrush.glb?no-inline", import.meta.url),
	solecup: new URL("./assets/solecup.glb?no-inline", import.meta.url),
	elementrows: new URL("./assets/elementrows.glb?no-inline", import.meta.url),
	typedslip: new URL("./assets/typedslip.glb?no-inline", import.meta.url),
	gridgame: new URL("./assets/gridgame.glb?no-inline", import.meta.url),
	squaretape: new URL("./assets/squaretape.glb?no-inline", import.meta.url),
	enigmabox: new URL("./assets/enigmabox.glb?no-inline", import.meta.url),
	bombewall: new URL("./assets/bombewall.glb?no-inline", import.meta.url),
	chaincount: new URL("./assets/chaincount.glb?no-inline", import.meta.url),
	tubemachine: new URL("./assets/tubemachine.glb?no-inline", import.meta.url),
	newssheet: new URL("./assets/newssheet.glb?no-inline", import.meta.url),
	gamerooms: new URL("./assets/gamerooms.glb?no-inline", import.meta.url),
	fairrace: new URL("./assets/fairrace.glb?no-inline", import.meta.url),
	hundredsquares: new URL(
		"./assets/hundredsquares.glb?no-inline",
		import.meta.url,
	),
	chatpair: new URL("./assets/chatpair.glb?no-inline", import.meta.url),
	foretold: new URL("./assets/foretold.glb?no-inline", import.meta.url),
	seachart: new URL("./assets/seachart.glb?no-inline", import.meta.url),
	tablemic: new URL("./assets/tablemic.glb?no-inline", import.meta.url),
	tornmonth: new URL("./assets/tornmonth.glb?no-inline", import.meta.url),
	proposals: new URL("./assets/proposals.glb?no-inline", import.meta.url),
	planpad: new URL("./assets/planpad.glb?no-inline", import.meta.url),
	bookingpad: new URL("./assets/bookingpad.glb?no-inline", import.meta.url),
	skinmodel: new URL("./assets/skinmodel.glb?no-inline", import.meta.url),
	colourkit: new URL("./assets/colourkit.glb?no-inline", import.meta.url),
	bookingdesk: new URL("./assets/bookingdesk.glb?no-inline", import.meta.url),
	carddesk: new URL("./assets/carddesk.glb?no-inline", import.meta.url),
	cheeseshelf: new URL("./assets/cheeseshelf.glb?no-inline", import.meta.url),
	wantedsheet: new URL("./assets/wantedsheet.glb?no-inline", import.meta.url),
	labbalance: new URL("./assets/labbalance.glb?no-inline", import.meta.url),
	oreheap: new URL("./assets/oreheap.glb?no-inline", import.meta.url),
	photoboard: new URL("./assets/photoboard.glb?no-inline", import.meta.url),
	tablescope: new URL("./assets/tablescope.glb?no-inline", import.meta.url),
	meltdish: new URL("./assets/meltdish.glb?no-inline", import.meta.url),
	cardcross: new URL("./assets/cardcross.glb?no-inline", import.meta.url),
	sameroom: new URL("./assets/sameroom.glb?no-inline", import.meta.url),
	watercubes: new URL("./assets/watercubes.glb?no-inline", import.meta.url),
	labnote: new URL("./assets/labnote.glb?no-inline", import.meta.url),
	scopeview: new URL("./assets/scopeview.glb?no-inline", import.meta.url),
	sixgrains: new URL("./assets/sixgrains.glb?no-inline", import.meta.url),
	bookcase: new URL("./assets/bookcase.glb?no-inline", import.meta.url),
	fourstuffs: new URL("./assets/fourstuffs.glb?no-inline", import.meta.url),
	atomweights: new URL("./assets/atomweights.glb?no-inline", import.meta.url),
	waterscale: new URL("./assets/waterscale.glb?no-inline", import.meta.url),
	fizzbowl: new URL("./assets/fizzbowl.glb?no-inline", import.meta.url),
	foilandlump: new URL("./assets/foilandlump.glb?no-inline", import.meta.url),
	everless: new URL("./assets/everless.glb?no-inline", import.meta.url),
	raycompare: new URL("./assets/raycompare.glb?no-inline", import.meta.url),
	letterback: new URL("./assets/letterback.glb?no-inline", import.meta.url),
	graindish: new URL("./assets/graindish.glb?no-inline", import.meta.url),
	porepair: new URL("./assets/porepair.glb?no-inline", import.meta.url),
	seafight: new URL("./assets/seafight.glb?no-inline", import.meta.url),
	stoa: new URL("./assets/stoa.glb?no-inline", import.meta.url),
	goodring: new URL("./assets/goodring.glb?no-inline", import.meta.url),
	"paintedpot-sea": new URL(
		"./assets/paintedpot-sea.glb?no-inline",
		import.meta.url,
	),
	"paintedpot-sick": new URL(
		"./assets/paintedpot-sick.glb?no-inline",
		import.meta.url,
	),
	"paintedpot-poor": new URL(
		"./assets/paintedpot-poor.glb?no-inline",
		import.meta.url,
	),
	"paintedpot-boar": new URL(
		"./assets/paintedpot-boar.glb?no-inline",
		import.meta.url,
	),
	"paintedpot-lion": new URL(
		"./assets/paintedpot-lion.glb?no-inline",
		import.meta.url,
	),
	"paintedpot-heals": new URL(
		"./assets/paintedpot-heals.glb?no-inline",
		import.meta.url,
	),
	"paintedpot-hunter": new URL(
		"./assets/paintedpot-hunter.glb?no-inline",
		import.meta.url,
	),
	bowdoll: new URL("./assets/bowdoll.glb?no-inline", import.meta.url),
	springbox: new URL("./assets/springbox.glb?no-inline", import.meta.url),
	onecam: new URL("./assets/onecam.glb?no-inline", import.meta.url),
	sevencams: new URL("./assets/sevencams.glb?no-inline", import.meta.url),
	dollface: new URL("./assets/dollface.glb?no-inline", import.meta.url),
	lockdrawer: new URL("./assets/lockdrawer.glb?no-inline", import.meta.url),
	papercam: new URL("./assets/papercam.glb?no-inline", import.meta.url),
	showfront: new URL("./assets/showfront.glb?no-inline", import.meta.url),
	threetricks: new URL("./assets/threetricks.glb?no-inline", import.meta.url),
	foldcandle: new URL("./assets/foldcandle.glb?no-inline", import.meta.url),
	pickletubs: new URL("./assets/pickletubs.glb?no-inline", import.meta.url),
	mouselamp: new URL("./assets/mouselamp.glb?no-inline", import.meta.url),
	everlamp: new URL("./assets/everlamp.glb?no-inline", import.meta.url),
	dragonpump: new URL("./assets/dragonpump.glb?no-inline", import.meta.url),
	stretchdial: new URL("./assets/stretchdial.glb?no-inline", import.meta.url),
	yearclock: new URL("./assets/yearclock.glb?no-inline", import.meta.url),
	wiredance: new URL("./assets/wiredance.glb?no-inline", import.meta.url),
	bindery: new URL("./assets/bindery.glb?no-inline", import.meta.url),
	bottlespark: new URL("./assets/bottlespark.glb?no-inline", import.meta.url),
	drawnbook: new URL("./assets/drawnbook.glb?no-inline", import.meta.url),
	needlering: new URL("./assets/needlering.glb?no-inline", import.meta.url),
	circlepage: new URL("./assets/circlepage.glb?no-inline", import.meta.url),
	circlerises: new URL("./assets/circlerises.glb?no-inline", import.meta.url),
	swapcards: new URL("./assets/swapcards.glb?no-inline", import.meta.url),
	coilneedle: new URL("./assets/coilneedle.glb?no-inline", import.meta.url),
	ringcoils: new URL("./assets/ringcoils.glb?no-inline", import.meta.url),
	threenotes: new URL("./assets/threenotes.glb?no-inline", import.meta.url),
	tuggedline: new URL("./assets/tuggedline.glb?no-inline", import.meta.url),
	spundisc: new URL("./assets/spundisc.glb?no-inline", import.meta.url),
	unseenlines: new URL("./assets/unseenlines.glb?no-inline", import.meta.url),
	wheelhouse: new URL("./assets/wheelhouse.glb?no-inline", import.meta.url),
	fixchart: new URL("./assets/fixchart.glb?no-inline", import.meta.url),
	sumcards: new URL("./assets/sumcards.glb?no-inline", import.meta.url),
	sumfigures: new URL("./assets/sumfigures.glb?no-inline", import.meta.url),
	workbars: new URL("./assets/workbars.glb?no-inline", import.meta.url),
	samemap: new URL("./assets/samemap.glb?no-inline", import.meta.url),
	sloop: new URL("./assets/sloop.glb?no-inline", import.meta.url),
	bower: new URL("./assets/bower.glb?no-inline", import.meta.url),
	longpier: new URL("./assets/longpier.glb?no-inline", import.meta.url),
	shipcompass: new URL("./assets/shipcompass.glb?no-inline", import.meta.url),
	twoangles: new URL("./assets/twoangles.glb?no-inline", import.meta.url),
	needleoff: new URL("./assets/needleoff.glb?no-inline", import.meta.url),
	tablechart: new URL("./assets/tablechart.glb?no-inline", import.meta.url),
	logbook: new URL("./assets/logbook.glb?no-inline", import.meta.url),
	camcorder: new URL("./assets/camcorder.glb?no-inline", import.meta.url),
	irondust: new URL("./assets/irondust.glb?no-inline", import.meta.url),
	linestosigns: new URL("./assets/linestosigns.glb?no-inline", import.meta.url),
	hometray: new URL("./assets/hometray.glb?no-inline", import.meta.url),
	smallgear: new URL("./assets/smallgear.glb?no-inline", import.meta.url),
	tablebook: new URL("./assets/tablebook.glb?no-inline", import.meta.url),
	oneloaf: new URL("./assets/oneloaf.glb?no-inline", import.meta.url),
	drawnround: new URL("./assets/drawnround.glb?no-inline", import.meta.url),
	barmagnet: new URL("./assets/barmagnet.glb?no-inline", import.meta.url),
	woundtube: new URL("./assets/woundtube.glb?no-inline", import.meta.url),
	fantrain: new URL("./assets/fantrain.glb?no-inline", import.meta.url),
	platelines: new URL("./assets/platelines.glb?no-inline", import.meta.url),
	tubelines: new URL("./assets/tubelines.glb?no-inline", import.meta.url),
	ringlines: new URL("./assets/ringlines.glb?no-inline", import.meta.url),
	radiowave: new URL("./assets/radiowave.glb?no-inline", import.meta.url),
	sketchbook: new URL("./assets/sketchbook.glb?no-inline", import.meta.url),
	smithanvil: new URL("./assets/smithanvil.glb?no-inline", import.meta.url),
	labshelf: new URL("./assets/labshelf.glb?no-inline", import.meta.url),
	threecrossed: new URL("./assets/threecrossed.glb?no-inline", import.meta.url),
	toolsword: new URL("./assets/toolsword.glb?no-inline", import.meta.url),
	icebowls: new URL("./assets/icebowls.glb?no-inline", import.meta.url),
	steamship: new URL("./assets/steamship.glb?no-inline", import.meta.url),
	townfire: new URL("./assets/townfire.glb?no-inline", import.meta.url),
	shellcomb: new URL("./assets/shellcomb.glb?no-inline", import.meta.url),
	shopsign: new URL("./assets/shopsign.glb?no-inline", import.meta.url),
	summersnow: new URL("./assets/summersnow.glb?no-inline", import.meta.url),
	knotstring: new URL("./assets/knotstring.glb?no-inline", import.meta.url),
	darkwall: new URL("./assets/darkwall.glb?no-inline", import.meta.url),
	nightdoor: new URL("./assets/nightdoor.glb?no-inline", import.meta.url),
	lampstand: new URL("./assets/lampstand.glb?no-inline", import.meta.url),
	handlamp: new URL("./assets/handlamp.glb?no-inline", import.meta.url),
	lampboard: new URL("./assets/lampboard.glb?no-inline", import.meta.url),
	sighttube: new URL("./assets/sighttube.glb?no-inline", import.meta.url),
	copybook: new URL("./assets/copybook.glb?no-inline", import.meta.url),
	oldvolume: new URL("./assets/oldvolume.glb?no-inline", import.meta.url),
	thickvolume: new URL("./assets/thickvolume.glb?no-inline", import.meta.url),
	eyelines: new URL("./assets/eyelines.glb?no-inline", import.meta.url),
	windowleft: new URL("./assets/windowleft.glb?no-inline", import.meta.url),
	threecolours: new URL("./assets/threecolours.glb?no-inline", import.meta.url),
	mixeddish: new URL("./assets/mixeddish.glb?no-inline", import.meta.url),
	doorlamps: new URL("./assets/doorlamps.glb?no-inline", import.meta.url),
	crossrod: new URL("./assets/crossrod.glb?no-inline", import.meta.url),
	sevenbooks: new URL("./assets/sevenbooks.glb?no-inline", import.meta.url),
	skyroom: new URL("./assets/skyroom.glb?no-inline", import.meta.url),
	skyboard: new URL("./assets/skyboard.glb?no-inline", import.meta.url),
	eyehalf: new URL("./assets/eyehalf.glb?no-inline", import.meta.url),
	pinholebox: new URL("./assets/pinholebox.glb?no-inline", import.meta.url),
	roomplan: new URL("./assets/roomplan.glb?no-inline", import.meta.url),
	skysection: new URL("./assets/skysection.glb?no-inline", import.meta.url),
	eyeback: new URL("./assets/eyeback.glb?no-inline", import.meta.url),
	wreathscale: new URL("./assets/wreathscale.glb?no-inline", import.meta.url),
	crownscale: new URL("./assets/crownscale.glb?no-inline", import.meta.url),
	rimscale: new URL("./assets/rimscale.glb?no-inline", import.meta.url),
	brimwater: new URL("./assets/brimwater.glb?no-inline", import.meta.url),
	dipvessel: new URL("./assets/dipvessel.glb?no-inline", import.meta.url),
	refillchart: new URL("./assets/refillchart.glb?no-inline", import.meta.url),
	bookpage: new URL("./assets/bookpage.glb?no-inline", import.meta.url),
	dutchbook: new URL("./assets/dutchbook.glb?no-inline", import.meta.url),
	twocharts: new URL("./assets/twocharts.glb?no-inline", import.meta.url),
	marksheet: new URL("./assets/marksheet.glb?no-inline", import.meta.url),
	seaboat: new URL("./assets/seaboat.glb?no-inline", import.meta.url),
	heapclue: new URL("./assets/heapclue.glb?no-inline", import.meta.url),
	gnawmouse: new URL("./assets/gnawmouse.glb?no-inline", import.meta.url),
	wordstrips: new URL("./assets/wordstrips.glb?no-inline", import.meta.url),
	draftpile: new URL("./assets/draftpile.glb?no-inline", import.meta.url),
	kaitaibooks: new URL("./assets/kaitaibooks.glb?no-inline", import.meta.url),
	oilpond: new URL("./assets/oilpond.glb?no-inline", import.meta.url),
	clothscreen: new URL("./assets/clothscreen.glb?no-inline", import.meta.url),
	abcsheet: new URL("./assets/abcsheet.glb?no-inline", import.meta.url),
	hiddenline: new URL("./assets/hiddenline.glb?no-inline", import.meta.url),
	"chessgame-opening": new URL(
		"./assets/chessgame-opening.glb?no-inline",
		import.meta.url,
	),
	"chessgame-ending": new URL(
		"./assets/chessgame-ending.glb?no-inline",
		import.meta.url,
	),
	chessrows: new URL("./assets/chessrows.glb?no-inline", import.meta.url),
	discdesk: new URL("./assets/discdesk.glb?no-inline", import.meta.url),
	discbook: new URL("./assets/discbook.glb?no-inline", import.meta.url),
	pooltable: new URL("./assets/pooltable.glb?no-inline", import.meta.url),
	paperpile: new URL("./assets/paperpile.glb?no-inline", import.meta.url),
	skytower: new URL("./assets/skytower.glb?no-inline", import.meta.url),
	standscale: new URL("./assets/standscale.glb?no-inline", import.meta.url),
	earthwindow: new URL("./assets/earthwindow.glb?no-inline", import.meta.url),
	orbitmount: new URL("./assets/orbitmount.glb?no-inline", import.meta.url),
	leakingcup: new URL("./assets/leakingcup.glb?no-inline", import.meta.url),
	dropcabin: new URL("./assets/dropcabin.glb?no-inline", import.meta.url),
	waterglobe: new URL("./assets/waterglobe.glb?no-inline", import.meta.url),
	childletter: new URL("./assets/childletter.glb?no-inline", import.meta.url),
	waterball: new URL("./assets/waterball.glb?no-inline", import.meta.url),
	liftwall: new URL("./assets/liftwall.glb?no-inline", import.meta.url),
	stationwall: new URL("./assets/stationwall.glb?no-inline", import.meta.url),
	beedish: new URL("./assets/beedish.glb?no-inline", import.meta.url),
	markedbee: new URL("./assets/markedbee.glb?no-inline", import.meta.url),
	glasshive: new URL("./assets/glasshive.glb?no-inline", import.meta.url),
	scentfield: new URL("./assets/scentfield.glb?no-inline", import.meta.url),
	flowermap: new URL("./assets/flowermap.glb?no-inline", import.meta.url),
	"bridges-town": new URL(
		"./assets/bridges-town.glb?no-inline",
		import.meta.url,
	),
	"bridges-walk": new URL(
		"./assets/bridges-walk.glb?no-inline",
		import.meta.url,
	),
	"bridges-lines": new URL(
		"./assets/bridges-lines.glb?no-inline",
		import.meta.url,
	),

	speedcard: new URL("./assets/speedcard.glb?no-inline", import.meta.url),
	scales: new URL("./assets/scales.glb?no-inline", import.meta.url),
	bicycle: new URL("./assets/bicycle.glb?no-inline", import.meta.url),
	radiator: new URL("./assets/radiator.glb?no-inline", import.meta.url),
	candles: new URL("./assets/candles.glb?no-inline", import.meta.url),
	handrail: new URL("./assets/handrail.glb?no-inline", import.meta.url),
	wardrows: new URL("./assets/wardrows.glb?no-inline", import.meta.url),
	handbell: new URL("./assets/handbell.glb?no-inline", import.meta.url),
	twopots: new URL("./assets/twopots.glb?no-inline", import.meta.url),
	stonetower: new URL("./assets/stonetower.glb?no-inline", import.meta.url),
	"stonetower-drop": new URL(
		"./assets/stonetower-drop.glb?no-inline",
		import.meta.url,
	),
	cabinwindow: new URL("./assets/cabinwindow.glb?no-inline", import.meta.url),
	dripper: new URL("./assets/dripper.glb?no-inline", import.meta.url),
	fishtub: new URL("./assets/fishtub.glb?no-inline", import.meta.url),
	oldbook: new URL("./assets/oldbook.glb?no-inline", import.meta.url),
	pendulum: new URL("./assets/pendulum.glb?no-inline", import.meta.url),
	pendulumtip: new URL("./assets/pendulumtip.glb?no-inline", import.meta.url),
	sandring: new URL("./assets/sandring.glb?no-inline", import.meta.url),
	turntable: new URL("./assets/turntable.glb?no-inline", import.meta.url),
	greatpendulum: new URL(
		"./assets/greatpendulum.glb?no-inline",
		import.meta.url,
	),
	waterjar: new URL("./assets/waterjar.glb?no-inline", import.meta.url),
	brokenjar: new URL("./assets/brokenjar.glb?no-inline", import.meta.url),
	footprints: new URL("./assets/footprints.glb?no-inline", import.meta.url),
	sandtray: new URL("./assets/sandtray.glb?no-inline", import.meta.url),
	scroll: new URL("./assets/scroll.glb?no-inline", import.meta.url),
	lineslip: new URL("./assets/lineslip.glb?no-inline", import.meta.url),
	wornstone: new URL("./assets/wornstone.glb?no-inline", import.meta.url),
	oillamp: new URL("./assets/oillamp.glb?no-inline", import.meta.url),
	packdonkey: new URL("./assets/packdonkey.glb?no-inline", import.meta.url),
	fieldstone: new URL("./assets/fieldstone.glb?no-inline", import.meta.url),
	sitstone: new URL("./assets/sitstone.glb?no-inline", import.meta.url),
	cairn: new URL("./assets/cairn.glb?no-inline", import.meta.url),
	roadjars: new URL("./assets/roadjars.glb?no-inline", import.meta.url),
	rosetta: new URL("./assets/rosetta.glb?no-inline", import.meta.url),
	obelisk: new URL("./assets/obelisk.glb?no-inline", import.meta.url),
	namerings: new URL("./assets/namerings.glb?no-inline", import.meta.url),
	kingring: new URL("./assets/kingring.glb?no-inline", import.meta.url),
	templewall: new URL("./assets/templewall.glb?no-inline", import.meta.url),
	columncopy: new URL("./assets/columncopy.glb?no-inline", import.meta.url),
	stonecopy: new URL("./assets/stonecopy.glb?no-inline", import.meta.url),
	rustylock: new URL("./assets/rustylock.glb?no-inline", import.meta.url),
	coveredrings: new URL("./assets/coveredrings.glb?no-inline", import.meta.url),
	alexring: new URL("./assets/alexring.glb?no-inline", import.meta.url),
	birthlines: new URL("./assets/birthlines.glb?no-inline", import.meta.url),
	soundboard: new URL("./assets/soundboard.glb?no-inline", import.meta.url),
	sandgate: new URL("./assets/sandgate.glb?no-inline", import.meta.url),
	handcandle: new URL("./assets/handcandle.glb?no-inline", import.meta.url),
	mooneclipse: new URL("./assets/mooneclipse.glb?no-inline", import.meta.url),
	earthshadow: new URL("./assets/earthshadow.glb?no-inline", import.meta.url),
	suneclipse: new URL("./assets/suneclipse.glb?no-inline", import.meta.url),
	southstar: new URL("./assets/southstar.glb?no-inline", import.meta.url),
	twoeyes: new URL("./assets/twoeyes.glb?no-inline", import.meta.url),
	chordtable: new URL("./assets/chordtable.glb?no-inline", import.meta.url),
	coinmoon: new URL("./assets/coinmoon.glb?no-inline", import.meta.url),
	bentground: new URL("./assets/bentground.glb?no-inline", import.meta.url),
	bowldial: new URL("./assets/bowldial.glb?no-inline", import.meta.url),
	fiftieths: new URL("./assets/fiftieths.glb?no-inline", import.meta.url),
	moonreach: new URL("./assets/moonreach.glb?no-inline", import.meta.url),
	moonrow: new URL("./assets/moonrow.glb?no-inline", import.meta.url),
	teleprinter: new URL("./assets/teleprinter.glb?no-inline", import.meta.url),
	smartphone: new URL("./assets/smartphone.glb?no-inline", import.meta.url),
	"flip-phone": new URL("./assets/flip-phone.glb?no-inline", import.meta.url),
	"first-iphone": new URL(
		"./assets/first-iphone.glb?no-inline",
		import.meta.url,
	),
	"brick-phone": new URL("./assets/brick-phone.glb?no-inline", import.meta.url),
	"rotary-phone": new URL(
		"./assets/rotary-phone.glb?no-inline",
		import.meta.url,
	),
	"red-payphone": new URL(
		"./assets/red-payphone.glb?no-inline",
		import.meta.url,
	),
	payphone: new URL("./assets/payphone.glb?no-inline", import.meta.url),
	"podium-ring": new URL("./assets/podium-ring.glb?no-inline", import.meta.url),
	"podium-wedge": new URL(
		"./assets/podium-wedge.glb?no-inline",
		import.meta.url,
	),
	"feast-all": new URL("./assets/feast-all.glb?no-inline", import.meta.url),
	"feast-bones": new URL("./assets/feast-bones.glb?no-inline", import.meta.url),
	necklace: new URL("./assets/necklace.glb?no-inline", import.meta.url),
	"serpent-drinks": new URL(
		"./assets/serpent-drinks.glb?no-inline",
		import.meta.url,
	),
	"serpent-sleeps": new URL(
		"./assets/serpent-sleeps.glb?no-inline",
		import.meta.url,
	),
	"serpent-slain": new URL(
		"./assets/serpent-slain.glb?no-inline",
		import.meta.url,
	),
	neck: new URL("./assets/neck.glb?no-inline", import.meta.url),
	tail: new URL("./assets/tail.glb?no-inline", import.meta.url),
	comb: new URL("./assets/comb.glb?no-inline", import.meta.url),
	chopsticks: new URL("./assets/chopsticks.glb?no-inline", import.meta.url),
	calculator: new URL("./assets/calculator.glb?no-inline", import.meta.url),
	deskphone: new URL("./assets/deskphone.glb?no-inline", import.meta.url),
	receiver: new URL("./assets/receiver.glb?no-inline", import.meta.url),
	"jetliner-flies": new URL(
		"./assets/jetliner-flies.glb?no-inline",
		import.meta.url,
	),
	"jetliner-lands": new URL(
		"./assets/jetliner-lands.glb?no-inline",
		import.meta.url,
	),
	sheepdog: new URL("./assets/sheepdog.glb?no-inline", import.meta.url),
	goatcart: new URL("./assets/goatcart.glb?no-inline", import.meta.url),
	"launchscreen-day": new URL(
		"./assets/launchscreen-day.glb?no-inline",
		import.meta.url,
	),
	"launchscreen-space": new URL(
		"./assets/launchscreen-space.glb?no-inline",
		import.meta.url,
	),
	rocketpad: new URL("./assets/rocketpad.glb?no-inline", import.meta.url),
	rocketbody: new URL("./assets/rocketbody.glb?no-inline", import.meta.url),
	tankcap: new URL("./assets/tankcap.glb?no-inline", import.meta.url),
	wreck: new URL("./assets/wreck.glb?no-inline", import.meta.url),
	slosh: new URL("./assets/slosh.glb?no-inline", import.meta.url),
	"fuelpipe-cracked": new URL(
		"./assets/fuelpipe-cracked.glb?no-inline",
		import.meta.url,
	),
	"fuelpipe-sound": new URL(
		"./assets/fuelpipe-sound.glb?no-inline",
		import.meta.url,
	),
	dynamo: new URL("./assets/dynamo.glb?no-inline", import.meta.url),
	"fieldmotor-dream": new URL(
		"./assets/fieldmotor-dream.glb?no-inline",
		import.meta.url,
	),
	"fieldmotor-back": new URL(
		"./assets/fieldmotor-back.glb?no-inline",
		import.meta.url,
	),
	"fieldmotor-steel": new URL(
		"./assets/fieldmotor-steel.glb?no-inline",
		import.meta.url,
	),
	"fieldmotor-small": new URL(
		"./assets/fieldmotor-small.glb?no-inline",
		import.meta.url,
	),
	"fieldmotor-trial": new URL(
		"./assets/fieldmotor-trial.glb?no-inline",
		import.meta.url,
	),
	sandsketch: new URL("./assets/sandsketch.glb?no-inline", import.meta.url),
	motorsketch: new URL("./assets/motorsketch.glb?no-inline", import.meta.url),
	rocketapart: new URL("./assets/rocketapart.glb?no-inline", import.meta.url),
	fluff: new URL("./assets/fluff.glb?no-inline", import.meta.url),
	fluffspread: new URL("./assets/fluffspread.glb?no-inline", import.meta.url),
	fluffbot: new URL("./assets/fluffbot.glb?no-inline", import.meta.url),
	packline: new URL("./assets/packline.glb?no-inline", import.meta.url),
	packbolt: new URL("./assets/packbolt.glb?no-inline", import.meta.url),
	packglue: new URL("./assets/packglue.glb?no-inline", import.meta.url),
	packhole: new URL("./assets/packhole.glb?no-inline", import.meta.url),
	packplug: new URL("./assets/packplug.glb?no-inline", import.meta.url),
	capbin: new URL("./assets/capbin.glb?no-inline", import.meta.url),
	idlebot: new URL("./assets/idlebot.glb?no-inline", import.meta.url),
	wallhole: new URL("./assets/wallhole.glb?no-inline", import.meta.url),
	steelship: new URL("./assets/steelship.glb?no-inline", import.meta.url),
	"hand-horn": new URL("./assets/hand-horn.glb?no-inline", import.meta.url),
	airliner: new URL("./assets/airliner.glb?no-inline", import.meta.url),
	airspeed: new URL("./assets/airspeed.glb?no-inline", import.meta.url),
	deskclock: new URL("./assets/deskclock.glb?no-inline", import.meta.url),
	"winding-key": new URL("./assets/winding-key.glb?no-inline", import.meta.url),
	burningchair: new URL("./assets/burningchair.glb?no-inline", import.meta.url),
	coalfurnace: new URL("./assets/coalfurnace.glb?no-inline", import.meta.url),
	dialscale: new URL("./assets/dialscale.glb?no-inline", import.meta.url),
	greatscales: new URL("./assets/greatscales.glb?no-inline", import.meta.url),
	leafwater: new URL("./assets/leafwater.glb?no-inline", import.meta.url),
	mintglasses: new URL("./assets/mintglasses.glb?no-inline", import.meta.url),
	periwinkles: new URL("./assets/periwinkles.glb?no-inline", import.meta.url),
	threejars: new URL("./assets/threejars.glb?no-inline", import.meta.url),
	treehole: new URL("./assets/treehole.glb?no-inline", import.meta.url),
};
export type FileName = keyof typeof files;
export const fileNames = Object.keys(files) as FileName[];

/** So much of a model as is of one stuff and moves as one. */
export type Piece = {
	geometry: BufferGeometry;
	/** What the stuff is called in the file. */
	stuff: string;
	colour: Color;
	/** How much of a metal it is, 0 to 1. */
	metal: number;
	map?: Texture;
	/** The texture carries printed markings on a solid surface. */
	printed?: boolean;
	/** It gives light by itself: so many times brighter than what light falls on. */
	glows?: number;
	/** It has no edge, as smoke has none. */
	soft?: boolean;
	/** One sees through it, as through water. */
	clear?: boolean;
	/** It turns with the lid. */
	lid: boolean;
	/** What it is called in the file. */
	part: string;
};

const inFloats = (it: BufferAttribute | InterleavedBufferAttribute) =>
	new BufferAttribute(
		Float32Array.from({ length: it.count * 3 }, (_, i) =>
			it.getComponent(Math.floor(i / 3), i % 3),
		),
		3,
	);

/** So many times brighter than what light falls on; daylight is seen through a window from a dark room. */
const glowing: Readonly<Record<string, number>> = {
	"glow-lit": 4,
	"glow-warm": 3.4,
	"glow-honey": 3,
	"glow-day": 2.6,
};

/** The caller disposes of the shapes and the pictures. Only the parts that are `wanted` are made, by what they are called in the file. */
export async function fetched(
	name: FileName,
	wanted: (part: string) => boolean = () => true,
): Promise<Piece[]> {
	const answer = await fetch(files[name]);
	if (!answer.ok) throw new Error(`${name}: ${answer.status}`);
	const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
	const { scene } = await loader.parseAsync(await answer.arrayBuffer(), "");
	scene.updateMatrixWorld(true);
	const pieces: Piece[] = [];
	scene.traverse((it) => {
		if (!(it instanceof Mesh)) return;
		const material = it.material as MeshStandardMaterial;
		// (What is of but one stuff is not put together under its name: it has that itself.)
		const part = it.parent === scene ? it.name : it.parent?.name || it.name;
		if (!wanted(part)) return;
		// (A shape that stands in several places is but one until here.)
		const geometry = (it.geometry as BufferGeometry).clone();
		// (A file that has been pressed small has whole numbers there: what is larger than 1 would not fit in them.)
		for (const name of ["position", "normal"])
			geometry.setAttribute(name, inFloats(geometry.getAttribute(name)));
		// glTF shape keys contain deltas. Their normal deltas need the same
		// change of length as the base normals get from applyMatrix4 below.
		for (const name of ["position", "normal"] as const) {
			const targets = geometry.morphAttributes[name];
			if (!targets?.length) continue;
			const matrix = new Matrix3();
			if (name === "position") matrix.setFromMatrix4(it.matrixWorld);
			else matrix.getNormalMatrix(it.matrixWorld);
			const normal = new Vector3();
			const lengths =
				name === "normal"
					? Float32Array.from(
							{ length: geometry.attributes.normal!.count },
							(_, i) =>
								normal
									.fromBufferAttribute(geometry.attributes.normal!, i)
									.applyMatrix3(matrix)
									.length() || 1,
						)
					: undefined;
			geometry.morphAttributes[name] = targets.map((target) => {
				const delta = inFloats(target).applyMatrix3(matrix);
				if (lengths)
					for (let i = 0; i < delta.array.length; i++)
						delta.array[i]! /= lengths[Math.floor(i / 3)]!;
				return delta;
			});
		}
		geometry.applyMatrix4(it.matrixWorld);
		pieces.push({
			geometry,
			stuff: material.name,
			colour: new Color().copy(material.color),
			metal: material.metalness,
			...(material.map && {
				map: material.map,
				printed: material.name === "print",
			}),
			...(material.name.startsWith("glow-") && {
				glows: glowing[material.name] ?? 1.3,
			}),
			...(material.name === "smoke" && { soft: true }),
			...(material.name === "glow-clear" && { clear: true }),
			lid: it.name.startsWith("lid") || it.parent?.name === "lid",
			part,
		});
		material.dispose();
	});
	return pieces;
}
