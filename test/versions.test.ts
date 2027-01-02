/** A work and the versions of the parts that it was made with. */
import { createHash } from "node:crypto";
import { join } from "node:path";
import { expect, test } from "bun:test";
import { bodiesOf, castOf } from "../src/acting";
import { readModel } from "../src/people";
import { soldiers } from "../src/crowd/ranks";
import { standing } from "../src/crowd/onlookers";
import { exhibits } from "../scripts/play/exhibit-plans";
import { chatModelMakers } from "../src/props/chat-models";
import { made as things } from "../scripts/play/made";
import peach from "./fixtures/peach-river.json" with { type: "json" };
import { registered as everything } from "../scripts/play/registered";
import {
	check,
	edited,
	emptyWork,
	form,
	recorded,
	timetables,
	type Registered,
	type Work,
} from "../src/play";
import type { PropDrawn } from "../src/player";
import { createBaby } from "../src/props/baby";
import { createDughole } from "../src/props/dughole";
import { createGiantPeach } from "../src/props/giant-peach";
import { createHorseProp } from "../src/props/horse";
import { creatureOf } from "../src/props/horse/plan";
import { createWillow } from "../src/props/modelled/planting";
import { createCutcar } from "../src/props/modelled/cutcar";
import { createGogame } from "../src/props/gogame";
import { createLanding } from "../src/props/landing";
import { createTitlepiece } from "../src/props/titlepiece";
import { drawnBy } from "../src/props/made-drawn";
import { modelled } from "../src/props/modelled";
import { screensDrawn } from "../src/props/screens";
import { createVeil } from "../src/props/veil";
import {
	bodies,
	peachWork,
	registered as fixture,
	twoScenes,
} from "./play.fixture";

const bank = fixture.stages["river-bank"]!;
const stone = fixture.props.stone!;
/** As the fixture, with a second stage, and people. */
const registered: Registered = {
	stages: { ...fixture.stages, yard: { ...bank, version: 4 } },
	props: fixture.props,
	people: { version: 7, misasked: () => [] },
};
/** The same, some of it later. */
const later: Registered = {
	stages: { ...registered.stages, "river-bank": { ...bank, version: 2 } },
	props: { ...registered.props, stone: { ...stone, version: 2 } },
	people: { version: 8, misasked: () => [] },
};
const made = (raw: unknown = twoScenes(), by = registered) =>
	recorded(form.parse(raw), by);
const done = (work: Work, edits: unknown, by = registered) => {
	const { work: after, faults } = edited(work, edits, by);
	expect(faults).toBeUndefined();
	return after!;
};
const faultsOf = (work: Work, by: Registered) =>
	check(work, by).faults.map(({ of, kind, names }) => [of, kind, ...names]);
/** How many beats of each scene are played; none, and it is not even seen how it begins. */
const playsOf = (work: Work, by: Registered) => {
	const all = check(work, by);
	if (!all.work) throw new Error("no work");
	const tables = timetables(all, by, { bodies });
	const plays = all.scenes.map(({ plays }) => plays);
	expect(tables.map(({ scene }) => scene)).toEqual(
		work.scenes.flatMap(({ id }, i) => (plays[i] ? [id] : [])),
	);
	return plays;
};

test("a work is recorded with the version of all that it uses, and of nothing else", () => {
	const work = made();
	expect(work.madeWith).toEqual({
		stages: { "river-bank": 1 },
		props: { "giant-peach": 1 },
		people: 7,
	});
	expect(recorded(work, registered)).toEqual(work);
	expect(form.parse(work)).toEqual(work);
	expect(made(emptyWork())).toEqual(emptyWork());
	// What nobody knows has no version.
	const strange = peachWork();
	strange.props[0]!.prop = "castle";
	expect(made(strange).madeWith!.props).toEqual({});
	// Letter for letter it is the same, however it came to be recorded.
	const words = [{ op: "change", id: "e4", set: { pace: "slow" } }];
	expect(JSON.stringify(done(form.parse(twoScenes()), words))).toBe(
		JSON.stringify(done(work, words)),
	);
});

test("what is put in has the version of its day, and what was there keeps its own", () => {
	const work = done(
		made(),
		[
			{ op: "addProp", thing: { name: "石", prop: "stone" } },
			{ op: "addCast", person: { name: "おじいさん", person: {} } },
		],
		later,
	);
	expect(work.madeWith).toEqual({
		stages: { "river-bank": 1 },
		props: { "giant-peach": 1, stone: 2 },
		people: 7,
	});
	const less = done(work, [{ op: "remove", id: "peach", deeds: true }], later);
	expect(less.madeWith!.props).toEqual({ stone: 2 });
});

test("a work made with other versions is not played, and says once of each which they are", () => {
	const work = made();
	expect(faultsOf(work, registered)).toEqual([]);
	expect(playsOf(work, registered)).toEqual([4, 2]);
	expect(faultsOf(work, later)).toEqual([
		["river", "version", "stage", "river-bank", "1", "2"],
		["grandmother", "version", "people", "", "7", "8"],
	]);
	expect(playsOf(work, later)).toEqual([0, 0]);
	// (Nor is one from a later day than ours.)
	const from = made(twoScenes(), later);
	expect(faultsOf(from, registered)).toEqual([
		["river", "version", "stage", "river-bank", "2", "1"],
		["grandmother", "version", "people", "", "8", "7"],
	]);
	// It is played if nobody knows what it was made with.
	expect(faultsOf(form.parse(twoScenes()), later)).toEqual([]);
});

test("only the scenes that use what is another are not played", () => {
	const raw = twoScenes();
	raw.scenes[1]!.stage = "yard";
	raw.scenes[1]!.begins = { at: { peach: "bank" } };
	raw.scenes[1]!.beats = [
		{ id: "b5", events: [{ id: "e8", do: "wait", long: "short" }] },
	];
	const work = made(raw);
	const plays = (by: Registered) => playsOf(work, { ...registered, ...by });
	expect(plays(registered)).toEqual([4, 1]);
	expect(plays({ ...registered, stages: later.stages })).toEqual([0, 1]);
	expect(plays({ ...registered, people: later.people! })).toEqual([0, 1]);
	const peach = { ...fixture.props["giant-peach"]!, version: 2 };
	expect(plays({ ...registered, props: { "giant-peach": peach } })).toEqual([
		0, 0,
	]);
	// What else is wrong is told all the same.
	raw.scenes[0]!.beats.splice(1, 1);
	expect(faultsOf(made(raw), later).map(([, kind]) => kind)).toContain("apart");
});

test("whoever knows of it can have it made with what there is, and nobody can say what it was made with", () => {
	const work = made();
	const { fix } = check(work, later).faults[0]!;
	const anew = done(work, fix, later);
	expect(faultsOf(anew, later)).toEqual([]);
	expect(playsOf(anew, later)).toEqual([4, 2]);
	expect({ ...anew, madeWith: undefined }).toEqual({
		...work,
		madeWith: undefined,
	});
	const { madeWith } = work;
	for (const said of [madeWith, {}, 1])
		expect(
			edited(work, [{ op: "change", set: { madeWith: said } }], later).faults,
		).toMatchObject([{ kind: "fixed", names: ["madeWith"] }]);
	for (const version of [0, 1.5, "1"])
		expect(
			check({ ...work, madeWith: { ...madeWith, people: version } }, later)
				.work,
		).toBeUndefined();
});

/**
 * What hangs on a version, in short: of a stage where everything is, of a prop how it is held and lies, of a spell when
 * it goes and lands, of people who they are and how they move. If this test fails, one of these has become another. Would works that were made before
 * look or go otherwise with it? Then raise its version: a stage's in its plan.ts, the others in
 * scripts/play/registered.ts. Either way write its new letters here.
 * (Whoever changes only how something is drawn has to think of it alone: that is not seen here.)
 */
const PRINTS = {
	"appliance 1": "1e3c076184f7",
	"armful 1": "acdc33c25641",
	"bench 1": "0732bf597517",
	"bigscreen 1": "aab8ffcc2a3f",
	"bin 1": "3ca6b62657d3",
	"briefcase 1": "c8ee6bab3293",
	"cactus 1": "c24d6fa1db20",
	"camp 1": "32214ba66612",
	"cane 1": "e17791830e4e",
	"car 1": "88e12de11e62",
	"carbench 1": "47d274eed86d",
	"clock 1": "05fcf8f617fd",
	"crate 1": "430047602782",
	"curtain 1": "f0e681396aaa",
	"desklamp 1": "dce0097d472a",
	"deskmic 1": "f4f550f754c0",
	"farm-animal 1": "c7f9b99e1bee",
	"fence 1": "34753aadf979",
	"flag 1": "64a840a6ba55",
	"fountain 1": "4ce11b653f11",
	"furnishing 1": "0e47deedd00b",
	"groceries 1": "e7304398f0a0",
	"handbag 1": "f57161c57dee",
	"hanging 1": "22c2dd5cd807",
	"instrument 1": "a6b47d3b5459",
	"kitchenette 1": "aaf24a98293b",
	"lamppost 1": "dadceacfb4b9",
	"lanterns 1": "b70f0826ead0",
	"monitor 1": "1d7cb81f0f37",
	"monument 1": "8fb00258eb8e",
	"oldstore 1": "5ec604d44397",
	"pan 1": "6f0475f0fdbd",
	"pillar 1": "08e3adb33379",
	"planter 1": "eb2e0645eee2",
	"public-equipment 1": "9956a0f2dd00",
	"ricebale 1": "85bf6151e97b",
	"rowseat 1": "9cd6f6d9e236",
	"serverrack 1": "8e41ad5426fd",
	"shelves 1": "86c13ce514c6",
	"small-thing 1": "e801c3e06f10",
	"stall 1": "9a5c87a911ad",
	"studiogear 1": "aad2dcca75e2",
	"suitcase 1": "8690b2338ebb",
	"tabletop 1": "e192e22e1cc4",
	"telescope 1": "cf369f717572",
	"toy 1": "76481da14673",
	"trough 1": "0c120117cb50",
	"umbrella 1": "ad4f1e8c7f7e",
	"wallthing 1": "42c3aa6ff1d9",
	"well 1": "850ea5906393",
	"solar-system 1": "f9cd8e5eec8d",
	"celestial-globe 1": "8708a8bd0067",
	"moon-phases 1": "f85ad7ecf1bd",
	"dinosaur-model 1": "83f19ae98e6e",
	"train-model 1": "de2a127915e1",
	"grand-piano 1": "2586430af814",
	"basketball-hoop 1": "8cff9a3628ba",
	"beer-mug 1": "8cff9a3628ba",
	"broken-plate 1": "8cff9a3628ba",
	"cake 1": "8cff9a3628ba",
	"cat 1": "541a6f6b52a1",
	"commuter-train 1": "c3282c410828",
	"crosswalk 1": "8cff9a3628ba",
	"dog 1": "541a6f6b52a1",
	"railway-barrier 1": "664e7b22cfe3",
	"rolled-omelette 1": "8cff9a3628ba",
	"shrine 1": "01ce7af114f6",
	"soccer-goal 1": "8cff9a3628ba",
	"teddy-bear 1": "8cff9a3628ba",
	"toothbrush 1": "8cff9a3628ba",
	"traffic-signal 1": "e4a12b6728ec",
	"wheelchair 1": "8cff9a3628ba",
	"ship-deck 2": "0bea295a9d45",
	"ship-outside 1": "9806ffb63872",
	"ship-bridge 3": "610574d2772f",
	"boat-seat 1": "40df1043c553",

	"bowview 1": "dc287aca3c0e",
	"sloop 1": "2443af476b1b",
	"bower 1": "1da1c6a603fb",
	"longpier 1": "ff0641ccc091",
	"camcorder 1": "0673a252eb18",
	"coastship 2": "9cfdde4c94f6",
	"fixchart 2": "1bdfdd385aed",
	"logbook 1": "da2223ec930d",
	"plain-road 1": "def397f658f5",
	"samemap 2": "22354761db57",
	"shipcompass 1": "dac6b58151e8",
	"sumcards 2": "a4ad90786f72",
	"sumfigures 2": "2a4107102e56",
	"tablechart 1": "b5cc00f65ebc",
	"twoangles 2": "22354761db57",
	"workbars 2": "22354761db57",
	"mudbird 1": "0bc2407c8101",
	"barkbeetles 1": "a4089f6cb023",
	"rollingship 1": "c9eb76e8be21",
	"bigtortoise 1": "ec4bac013669",
	"twoshells 1": "529508f165d3",
	"birddrawer 1": "d202fe3bb089",
	"mocktrio 1": "dda7875005f0",
	"islandbirds 1": "21a01b8fb864",
	"beaktree 2": "195ddb212edb",
	"beaksizes 1": "e7465156672b",
	"dryyear 1": "a1a0dbd043f2",
	"factpage 1": "12990dfbd8a4",
	"bareisle 1": "172705926918",
	"threeways 1": "0c383267bc62",
	"saltbottles 1": "79a8b3f25601",
	"seedpots 1": "98de854ed808",
	"sinkfloat 1": "7b236b0f2fc9",
	"mudcup 1": "ba36946305b2",
	"lettermap 1": "3f69a0e02536",
	"samepages 1": "817d5d5582c2",
	"hardbook 1": "d682fe2a49bd",
	"eyesteps 1": "ab35064d2264",
	"footrush 1": "e1e8bf8535dc",
	"solecup 2": "4e3e6633df44",
	"mudleg 1": "5d58d002f3aa",
	"mudglass 1": "0dc1fbd36f13",
	"suitgap 1": "f48cd71b1d94",
	"elementfolio 1": "d1288a5c2cd7",
	"atomfoil 1": "098586b69b45",
	"oxygenrows 2": "a6d9e39ce9cd",
	"massgap 1": "7e997da700b6",
	"samevolume 1": "7e997da700b6",
	"waterbeam 1": "f4ddf830be5b",
	"orescope 1": "caec10c927ba",
	"violetrays 1": "892323c02794",
	"galliumdrop 1": "4ca4f0afabae",
	"porepair 1": "7e997da700b6",
	"sixsamples 1": "7d1aff0ea422",
	"elementrows 1": "ea538633b2c3",
	"elementgap 1": "3bc4acb917e6",
	"elementcross 1": "baa1d4b1bf9f",
	"atomroom 1": "7e997da700b6",
	"tornmonth 1": "fc2752db90e7",
	"monthstand 1": "b8a6c6145ca4",
	"planpad 1": "eb9d4e9940eb",
	"skinmodel 1": "91adbf2040c9",
	"colourkit 1": "010eb97f2681",
	"bookingdesk 1": "53cd4bf8e8b7",
	"proposals 1": "f527a1957f64",
	"bookingpad 1": "eb9d4e9940eb",
	"carddesk 2": "f640cc17562f",
	"cheeseshelf 1": "d6f2d1675bae",
	"wantedsheet 1": "192f75549d60",
	"labbalance 2": "7861ba3199b2",
	"oreheap 1": "ef994375c667",
	"photoboard 1": "bab0aa616c4e",
	"tablescope 1": "f6db10a82c48",
	"meltdish 2": "6acb5eb3d324",
	"sixgrains 2": "0a370b8b6831",
	"bookcase 2": "9a5a57a448f9",
	"fourstuffs 1": "530256f1623a",
	"atomweights 1": "d7d3c9dba09d",
	"waterscale 1": "09579ef00340",
	"fizzbowl 1": "3d28d18655aa",
	"foilandlump 1": "6e4ea7ba254a",
	"everless 1": "0314e64ff767",
	"raycompare 1": "7e997da700b6",
	"letterback 2": "b652d0a3126e",
	"graindish 1": "a6feda173283",
	"cardcross 1": "98b6f2cf6b1f",
	"labnote 1": "ceee48a96dbf",
	"sameroom 1": "e2742c2997ad",
	"scopeview 1": "efb67be6e390",
	"watercubes 1": "14fb40422460",
	"densitybars 1": "ea970cd920bd",
	"columnnh 1": "ceefafd6c968",
	"sixsteps 1": "7e997da700b6",
	"bowdoll 1": "8747a9364e59",
	"dollface 1": "5e619a1cb5e4",
	"dragonpump 1": "25b2aee9221a",
	"everlamp 1": "f1329e31a9fd",
	"foldcandle 1": "b7b60906eab4",
	"icebowls 2": "b8771191e167",
	"shellcomb 1": "6acaed850c4d",
	"shopsign 1": "7ced844c4bec",
	"townfire 1": "93be67ed43ee",
	"knotstring 1": "09d2673d20fc",
	"lockdrawer 1": "e2dd96025bb2",
	"mouselamp 1": "7fc1e35e87d8",
	"onecam 1": "1a15d89020e2",
	"oneloaf 1": "6bb8ef05df3b",
	"threecrossed 2": "a9098aee4472",
	"papercam 1": "a87793f747fe",
	"pickletubs 1": "293253ae2d1d",
	"sevencams 1": "28dbf1673a2b",
	"showfront 1": "3215f4d30f16",
	"springbox 1": "b5c9e6044e89",
	"stretchdial 1": "7c730cf71057",
	"summersnow 1": "5da1755a82c3",
	"threetricks 1": "ed6574854c56",
	"toolsword 1": "7e4fe5320c23",
	"worksite 1": "9b60e4c7c44a",
	"yearclock 1": "56bacee7b020",
	"bindery 2": "199be63c5048",
	"bottlespark 2": "14a756bc2b81",
	"circlepage 2": "59badd80b595",
	"circlerises 2": "97a2372ccffe",
	"coilneedle 2": "3ce066192b42",
	"drawnbook 2": "0cabf75ff01e",
	"hometray 2": "b1e3d28ad7be",
	"horsering 1": "0c9fbe4add08",
	"irondust 2": "3cac53e6e1b1",
	"linestosigns 2": "7d1856b5d97c",
	"needlering 2": "9564487f756a",
	"needleoff 2": "22354761db57",
	"porterdoor 1": "b0db45bd81a8",
	"ringcoils 2": "4dee1dc21e1d",
	"spundisc 2": "ac27d2b1337b",
	"swapcards 2": "0c9a3ccd0884",
	"threenotes 2": "b79aeb587793",
	"drawnround 2": "9c87a9b9a575",
	"labshelf 1": "0657adfd964c",
	"tuggedline 2": "74407668a2ac",
	"unseenlines 2": "29b54fccebcb",
	"wheelhouse 2": "90963259fdf8",
	"wiredance 2": "e7527852389d",
	"barmagnet 1": "18e137ab0eb2",
	"woundtube 1": "d6d7468dd4c4",
	"platelines 2": "3aa2d7a0f73f",
	"radiowave 2": "cb57a1d0e647",
	"ringlines 2": "61f0aea45c0a",
	"sketchbook 1": "2f5d49354dfe",
	"smithanvil 1": "0c265abdb947",
	"tubelines 2": "15751f083316",
	"followmagnet 1": "ce8e4b9cae85",
	"fantrain 2": "53db5f7e3e9d",
	"shieldturn 1": "9fab9151fd82",
	"dialogroll 1": "25914537c147",
	"wavegalley 1": "0baaf0ea3b77",
	"swiftstrings 1": "a431aec1a564",
	"wiseprofit 1": "dc88c4585a2f",
	"loosebadge 1": "9093e6b98499",
	"madeplain 1": "ac1ff276ac7e",
	"clayboar 1": "2e7f907e6f93",
	"threecrops 1": "4c52bda6953c",
	"delphisteps 1": "739c3f18e9a9",
	"agorapath 1": "6994e4b66676",
	"potterwheel 1": "1608172990e7",
	"kindroad 1": "f82b98d3bc49",
	"threelights 1": "2a632fa36a9e",
	"roomplan 1": "a4c31e5cd083",
	"eyelines 1": "e3074a9556ae",
	"copydesk 1": "6d5948ee93df",
	"windowleft 1": "a245e0d2730f",
	"threecolours 1": "494e68f033ef",
	"mixeddish 1": "2dce6cd178b5",
	"doorlamps 1": "f8198e86f29a",
	"crossrod 1": "f0146dcdbcdb",
	"sevenbooks 1": "dd97b93d1714",
	"skyboard 1": "3e2852bba620",
	"sighttube 1": "c115f2270ac5",
	"oldvolume 1": "d9499f79cc53",
	"thickvolume 1": "7608d94733c4",
	"nightdoor 1": "6513c61f1548",
	"lampstand 1": "8504d0b10e49",
	"lampboard 1": "017f8fbdf20e",
	"handlamp 2": "3e1afc8ed048",
	"darkwall 1": "330863febf98",
	"copybook 2": "f96448112193",
	"skysection 1": "6021a7ca39e7",
	"skyroom 1": "38e7b92f55a3",
	"eyehalf 1": "6b04060ed380",
	"eyeback 1": "3e72c5e09076",
	"pinholebox 2": "f86c61ed0d44",
	"sixparts 1": "82faa7a8cc77",
	"wreathscale 3": "ba92af214733",
	"crownscale 2": "35a0484c210b",
	"rimscale 1": "e777e46caff7",
	"brimwater 5": "c0a268c9d3a7",
	"dipvessel 5": "e5ea0b06cc9c",
	"refillchart 1": "61a374667774",
	"notchbeam 1": "5a34f4ce087c",
	"ironhand 1": "de958fb80496",
	"underleaf 1": "448916180957",
	"solidbeam 1": "fdfcd2806984",
	"burningchair 1": "12ccbd5f5007",
	"coalfurnace 1": "900e6e00230f",
	"dialscale 2": "6de783dfeb7c",
	"greatscales 2": "90284273028f",
	"leafwater 1": "0476cbc0b6b4",
	"mintglasses 2": "9e91b3aa7c71",
	"periwinkles 2": "5d0cbe92d4ea",
	"potwillow 2": "0cec68058d81",
	"river-bank 4": "6f5cfb36b921",
	"old-house 4": "4a8126322e3e",
	"bamboo-path 1": "728ad45a3f30",
	"mountain-trail 1": "a36ed28491fa",
	"steam-street 1": "d31a57b2d5d7",
	"steamship 1": "65a40c0b86ec",
	"garden-pond 4": "55b2196a2a93",
	"temple-veranda 4": "3778ce17ca9c",
	"stone-square 4": "dd2f5387c216",
	"venice 1": "1c5dbbb34746",
	"japanese-castle 1": "dd0d8db1da6e",
	"station-platform 7": "cf06ab8d3bdb",
	"station-hall 1": "ab9b84ab3f38",
	"station-front 1": "21ddcf3a1ade",
	"threejars 1": "6ebbebdb7c0e",
	"fossiltooth 1": "0fa9dc74b9b5",
	"iguanatooth 1": "87cbaed58c8a",
	"iguanodon 2": "44297b24408f",
	"goldenbones 2": "3c93fabc6fa9",
	"treehole 2": "728a93836c2e",
	"waterfall-basin 2": "55da72228c34",
	"waterfall 1": "d13281656f3f",
	"room 3": "6c5e5386349d",
	"cockpit 2": "64f8bdfe04a5",
	"deskclock 2": "fb73da494261",
	"deskphone 1": "b2d99bf7eda5",
	"receiver 1": "3cb6816a131c",
	"flight 1": "e35bc817977d",
	"twin-islands 1": "33eee60eb3b1",
	"atoll 1": "a9f01922eeae",
	"lagoon-island 1": "2ccb30c63443",
	"landing 1": "c5a40d8b952f",
	"chessgame 1": "f23aa0d566a9",
	"chessrows 1": "1f642cd68e93",
	"onlookers 1": "0188c3a8fdd6",
	"discbook 1": "5b8e80f25be0",
	"discdesk 1": "ca121cb79906",
	"foldstring 1": "04b15c6e91d7",
	"foldwall 1": "dbbd38079f1c",
	"gogame 1": "3ccc4908b940",
	"titlepiece 1": "7928ecec3112",
	"seafight 1": "37b54ab23970",
	"stoa 1": "278f6089efea",
	"ranks 1": "e3f73a81ed96",
	"paintedpot 1": "48a76a9fb88d",
	"goodring 1": "386bce2d54ab",
	"spear 2": "d1928b3a8c9f",
	"letterwall 2": "f0cd73cc80e4",
	"movetree 1": "b6508caf88e1",
	"paddlegame 1": "43536880e254",
	"paperpile 1": "82b5988b90e7",
	"lenshand 3": "8df638d5b2c9",
	"vinegardrip 2": "23450e8eba79",
	"minutebook 3": "2a4173830121",
	"threadlamp 2": "7ab2570ff662",
	"beadscope 1": "eccc3a01f6fa",
	"silverbox 2": "8e5b9d24abe9",
	"seaway 2": "7f91996499a6",
	"peadrop 1": "05f9b14f4049",
	"pooltable 2": "00f6d01409ce",
	"shapescreen 1": "6c25e9c24518",
	"city-park 2": "7826b3fbd43a",
	"farmland 2": "8578aba98979",
	"festival-square 2": "def8caac1e4b",
	"stone-bridge 2": "1ab0e1a269ad",
	"edo-canal 2": "9f29fe03333d",
	"water-town 2": "9def78a282aa",
	"bascule-bridge 2": "9c18d51578d9",
	"dutch-canal 2": "ea850615422b",
	"lily-pond 2": "a4795e34f413",
	"forest-pond 2": "be161ce22b42",
	"front-steps 2": "afde3a14a33b",
	"log-yard 2": "3eb7a92033bb",
	"mud-village 2": "ba462aa54f9d",
	"sand-road 1": "6374e6ae1e3c",
	"seaside-town 2": "1a180c968bda",
	"shopping-street 2": "0bbadf4a9bc9",
	"stone-quay 2": "c1c2dd9d8980",
	"stone-town 2": "182c25333727",
	"giant-peach 2": "ce5bef573831",
	"baby 2": "4aa7a0dace78",
	"chest 4": "49eff506ec1d",
	"stool 1": "a3e8aa67a8ee",
	"chair 2": "8bc149156417",
	"settle 1": "a2d7cb9c99ca",
	"sofa 1": "7f80a61ba4d3",
	"bed 1": "ea5a2ed00068",
	"table 1": "4bc6c4c1ba86",
	"table-vessel 1": "8f55f733cc69",
	"tablebook 1": "e5a97d48f702",
	"toilet 1": "15497735cc1a",
	"kettle 2": "c88ec6ad0f50",
	"airspeed 2": "14a805069418",
	"apple 1": "3b3455de083c",
	"blade 1": "c6dc95f62af2",
	"bread 1": "c9681a983a7e",
	"coffee-tin 1": "035c503f9f0b",
	"cutting-board 1": "ea6ff5d41503",
	"dish-towel 1": "109449f68b26",
	"flatbread 2": "8b753cda65ac",
	"milk 1": "260a4baddaa1",
	"kitchen 4": "d904d92cd8c0",
	"plate 1": "7c64a8a8c69d",
	"spoon 2": "34cbb08b5681",
	"tap 1": "73ce4e333504",
	"hob 1": "16e6ab6f1355",
	"fridge 1": "19c981e2b077",
	"room-door 1": "055b5f7c7732",
	"toggle 1": "d08d09e5a5c3",
	"tub 1": "f60b6d85aa78",
	"laundry 1": "74b49a29b8fc",
	"letter 3": "aae79028b986",
	"logo 1": "f228d9479a87",
	"sword 2": "7aad28b10864",
	"pistol 2": "240621ae46b4",
	"rifle 2": "6f036ca77a85",
	"shotgun 2": "d126007480ce",
	"shield 1": "5ec4c4494743",
	"scabbard 1": "c678208356fa",
	"staff 1": "28d605d61f12",
	"bow 1": "5f6c7767c334",
	"barrel 2": "b99b40539110",
	"basket 2": "1f00bf615c39",
	"hammer 2": "8ead2ebb9d43",
	"calculator 2": "f897f5d3cd74",
	"bay 1": "6e6ed2663672",
	"jetliner 2": "ad4815e2890a",
	"airliner 1": "341d0542f4d7",
	"speedcard 1": "404c8af9a940",
	"sheepdog 3": "acc4e910c9a3",
	"stovecat 1": "5eba1b3cb24f",
	"fluff 2": "56f12fa276b0",
	"fluffbot 2": "62b022c13147",
	"fluffspread 1": "afb896cc42c0",
	"packline 2": "e983e764b9d9",
	"packbolt 2": "6d8e499f8363",
	"packglue 2": "ac83c6bdca02",
	"packhole 2": "21388b3d8fec",
	"packplug 1": "fd28e3390565",
	"capbin 1": "94dc7695b811",
	"cutcar 1": "c9c12e9e7e72",
	"idlebot 1": "8c808acbd659",
	"wallhole 1": "4e9fc3efeb00",
	"steelship 1": "0c4b42586bf9",
	"soundwaves 1": "6851403fe41c",
	"cutbalance 1": "7f6c86d1b4b5",
	"fivethousand 1": "5f4e15af38b4",
	"periodictable 1": "02d491f6b19a",
	"hand-horn 1": "6c06a3612529",
	"rug 1": "befffc585f82",
	"mug 2": "463ffabdce8c",
	"knife 1": "cc7d5517b8a7",
	"phone 1": "f1cf63d27f01",
	"laptop 1": "f741e4dfc166",
	"casket 1": "19777f13f6bf",
	"skull 1": "af7040301524",
	"portrait 2": "9c39719c59f8",
	"scales 1": "1ef26d6ddc24",
	"bicycle 1": "dfa4fdff1bd3",
	"radiator 1": "b71d8fbfd89a",
	"teleprinter 1": "2787cb2e4e06",
	"smartphone 2": "ebc16e501cb6",
	"flip-phone 1": "e6bacd38088b",
	"first-iphone 2": "469cf1b48893",
	"brick-phone 1": "08644a0792d0",
	"rotary-phone 2": "a0a9feafd66d",
	"red-payphone 2": "b7dc867c0905",
	"payphone 2": "9fd6445991a7",
	"podium 1": "0d193c9f89d0",
	"feast 2": "84a7c4d19621",
	"necklace 3": "5c9a8f37edbb",
	"veil 2": "5deb93e9631d",
	"serpent 1": "2dafdb0cb795",
	"neck 2": "4ce643c7ccda",
	"tail 2": "68dd079ef2d6",
	"housefly 1": "f1bc6fa80130",
	"candles 1": "a1cbe2338dca",
	"wardrows 1": "901860ac692f",
	"waterjar 2": "c21549e05771",
	"lineslip 1": "e48d404951c2",
	"cairn 1": "1725c0b32b7d",
	"sitstone 1": "76ea1132737c",
	"brokenjar 1": "8064fc4db89c",
	"footprints 1": "3a1c5ce36f21",
	"sandroad 2": "66eaf444db29",
	"sandtray 1": "68f70e1e7f75",
	"fieldstone 1": "3842656acfc2",
	"scroll 2": "a6f8418dbd33",
	"wornstone 1": "534f12214210",
	"oillamp 2": "2f20f995caa5",
	"roadjars 1": "e8e6684555f4",
	"packdonkey 1": "1de1f64e5cd6",
	"rosetta 1": "3e3a40cdd08e",
	"obelisk 1": "72ec306588e6",
	"namerings 1": "52082af549f0",
	"kingring 1": "47a0096b880b",
	"templewall 1": "efc055650873",
	"nametag 1": "7cd0d626e5f8",
	"stonetower 1": "e4333a269fea",
	"inkpost 2": "0525a358a7ad",
	"linenpool 1": "40be5b6e914f",
	"pinlens 1": "e49202d62a46",
	"cheesemite 1": "de13f93590cd",
	"clothtable 1": "96dcecb7339f",
	"councilscope 1": "7f041a49cc85",
	"pepperbowl 2": "cecbbbfb4097",
	"eightletters 4": "2ba5ba7604bb",
	"signedsheet 3": "e4ecaa1882b7",
	"handlens 1": "8467fde547a4",
	"lakedip 2": "d060194c3314",
	"dropwork 2": "95d57a39d6c4",
	"pipecount 3": "05f9b14f4049",
	"lakephial 3": "9847da28a86e",
	"lakeview 3": "fbeb113b087d",
	"rainview 2": "d9eff54e41d6",
	"waitdays 2": "9917b1dffcff",
	"lenscabinet 2": "11eacd235f9b",
	"seenclose 1": "482f4e251a22",
	"mitefill 2": "fbeb113b087d",
	"clothwall 1": "77e0969882b7",
	"mapwall 1": "c388932c6fa4",
	"bookwall 2": "932b882b53c9",
	"raindish 1": "81e0e25e3176",
	"sheepflock 6": "e432d9037ba3",
	"silvermedal 1": "219903d52309",
	"vinegarphial 5": "989cc1ac9e14",
	"mouldbook 1": "29097e30b1c8",
	"ivorygap 4": "78b081fc95ac",
	"pepperview 2": "6fc726809de5",
	"witnessglass 4": "4ac657cee2bb",
	"mouthview 3": "e5a48001bcc6",
	"threadfinder 1": "5dd5e074916b",
	"homecoming 1": "039de866b777",
	"skytower 1": "ef62ff3c4d47",
	"standscale 1": "1b67d47ea61a",
	"earthwindow 1": "43721c05384e",
	"springdial 1": "c74ea2d01d5f",
	"orbitmount 1": "ecf96919543f",
	"leakingcup 1": "5d8fe8d8e413",
	"dropcabin 1": "0922f4a556ea",
	"waterglobe 1": "9c4658356e59",
	"childletter 2": "906ae6b60dff",
	"waterball 1": "021395b9cf61",
	"liftwall 1": "39a45054938a",
	"stationwall 1": "cef82121dfcd",
	"beedish 1": "33b17c14f571",
	"markedbee 1": "63642a4f1f9b",
	"glasshive 1": "7b42e60037d8",
	"scentfield 1": "f7b778b25085",
	"flowermap 1": "3c2924f2e29b",
	"bridges 1": "126e82d84211",
	"cabinwindow 1": "0ba8daa84dcb",
	"dripper 1": "003ff2b2ceb2",
	"fishtub 1": "e9f0e01d34b4",
	"oldbook 1": "1acd24b4f6bf",
	"pendulum 2": "5d102da0a751",
	"pendulumtip 2": "afe0338ea307",
	"turntable 3": "d940140ab20e",
	"moonreach 1": "76eef1024a72",
	"fiftieths 1": "9bd1086c1627",
	"bowldial 1": "2c9396798a2f",
	"bentground 1": "2770e14f4b4e",
	"coinmoon 1": "4ae73945e4b9",
	"chordtable 1": "31b47896ab03",
	"twoeyes 1": "0ec13e8c3819",
	"suneclipse 1": "9952a6efe152",
	"earthshadow 1": "4eeda5c640bb",
	"columncopy 1": "dc5ec0a916d0",
	"stonecopy 1": "499771945aa5",
	"rustylock 1": "fd6c482e75d1",
	"alexring 1": "6b23ed93c52d",
	"birthlines 1": "6d631f965bc9",
	"coveredrings 1": "c8f7549dd3f0",
	"handcandle 1": "4287e062dfd4",
	"sandgate 1": "b7166ab3d5a3",
	"soundboard 1": "67d115689352",
	"mooneclipse 3": "a818c0dfb04b",
	"southstar 1": "31b47896ab03",
	"moonrow 1": "5c3d03de8034",
	"greatpendulum 1": "8fac8060293a",
	"sandring 1": "8a382dc45919",
	"handbell 2": "f4f9b5a8e324",
	"twopots 1": "b5828aafd762",
	"handrail 1": "83168f024f04",
	"comb 1": "e1fcf5e56e89",
	"chopsticks 3": "a06c6057a72c",
	"winding-key 1": "5d0a91df362b",
	"pen 2": "686ea11ad5dc",
	"wordmark 2": "d2e12fd1b5c4",
	"wrench 1": "218aca42812d",
	"drivingseat 1": "a7467356316b",
	"lever 1": "97bbf43ac0da",
	"boat 2": "7bcde64fd6b8",
	"board 1": "2c3b9c05fec3",
	"glasses 2": "7e127486085b",
	"dynamo 2": "2bee5e222ac4",
	"fieldmotor 2": "178360edc45e",
	"motorsketch 1": "f7f73708d7fa",
	"sandsketch 2": "92ffc5b3d154",
	"goatcart 3": "c8d875fd8e1e",
	"shovel 1": "b5c26939e5c7",
	"dughole 2": "6ee268ce2ad3",
	"launchscreen 2": "d739e2056412",
	"rocketpad 1": "959c3f539563",
	"tankcap 1": "f97c0f26dff3",
	"fuelpipe 1": "28493516da8e",
	"slosh 1": "c55228423e16",
	"smallgear 1": "8af798a57dd2",
	"wreck 2": "83927d01b4b1",
	"rocketapart 1": "1be95474a34d",
	"rocketbody 3": "4a47728a140d",
	"sunglasses 2": "bf71e63cfbae",
	"ring 1": "c1a282d594f9",
	"bracelet 1": "f68fe25a5007",
	"pendant 2": "7454462e7935",
	"people 9": "87f24376e362",
	"apartment-court 2": "64193f7b877a",
	"frontier-street 2": "775799bdb64c",
	"canvas-tent 2": "351f3f00f06b",
	"carrot 1": "d65afb971ac6",
	"horse 2": "b428c83314d8",
	"photo 2": "8317a386a7db",
	"skittles 1": "b3d7f20f8500",
	"abcsheet 1": "9c3caabcbca7",
	"bookpage 1": "66d698ee6cbd",
	"clothscreen 2": "1ce47c8de616",
	"draftpile 1": "0542aae51dde",
	"dutchbook 1": "f0d2105126a6",
	"gnawmouse 1": "e0d6e946dbee",
	"heapclue 2": "cba544d2b4c4",
	"hiddenline 1": "ea122f3d6810",
	"kaitaibooks 1": "7ed3661eaa5b",
	"marksheet 1": "9927ff4b3d66",
	"oilpond 1": "c1ba9636f67d",
	"seaboat 1": "67aea76fa32d",
	"twocharts 1": "260f33d51c08",
	"wordstrips 1": "a906d2b00a3d",
	"bombewall 1": "f45a09cd8e9a",
	"chaincount 1": "d88a453750c2",
	"chatpair 1": "794ed1213929",
	"cribslide 1": "7e997da700b6",
	"enigmabox 1": "1037ea847530",
	"fairrace 1": "94a553894583",
	"foretold 1": "7e997da700b6",
	"gamerooms 2": "94a036ae1ebe",
	"gridgame 1": "b14f39568f8f",
	"hundredsquares 2": "4570ec700ee4",
	"newssheet 1": "97c22399f76a",
	"seachart 1": "7e997da700b6",
	"sievegrid 1": "7e997da700b6",
	"squaretape 1": "b0a2cbf62fa9",
	"tablemic 1": "4b5e67724f76",
	"tubemachine 1": "43e1a1219572",
	"typedslip 1": "690d98902ff7",
	"dentchair 1": "29d8843dea81",
	"gasstand 1": "4a830ab0d09e",
	"etherglobe 1": "68876dfef24f",
	"gasbag 1": "37f350907d69",
	"grazedleg 1": "b8418468188c",
	"namescroll 1": "eb11a9b8980d",
	"nerveboard 1": "653389333a30",
	"opchair 1": "953acdc5578f",
	"showbench 1": "ac0a61c98717",
	"sickbed 3": "dacbf6f29c6c",
	"airmask 1": "1e8579296934",
	"nosemask 2": "8ec478d79316",
	"mouthmirror 1": "e658c86fd66a",
	"heartscreen 1": "e9148a33cff4",
	"struckthigh 1": "51e52e8173b4",
	"tierseats 1": "302912169b81",
	"toothdish 1": "107c32bd6161",
	"toothkit 1": "c3c0ad959006",
	"toothpliers 1": "5e1498392df3",
	"ringoven 1": "7ee2c888ccd9",
	"ovenloaves 2": "77ee874d595d",
	"studywall 2": "b3f51cdb56d5",
	"carobtree 1": "24024c9e8961",
	"backwater 1": "91216235cf76",
	"breaker 1": "59517edf6798",
	"spell fire 1": "bb76bd402155",
	"spell thunder 1": "47cde936d176",
	"spell earth 1": "153702ccfa22",
	"spell wind 1": "0c05ecfe1b99",
	"spell water 1": "ba8d274b33c2",
	"spell ice 1": "3df9e7a286cc",
	"spell change 1": "98687f57b1df",
	"spell dark 1": "7fd3e06ee571",
	"spell light 1": "3f4e57d0f319",
	"beestem 2": "f2ba2dc52080",
	"eelview 2": "fbeb113b087d",
	"gears 3": "731456ec6b7b",
	"paintbrush 1": "8a074c4bf4b7",
	"palette 1": "a8d4b761ddcd",
	"saltdish 1": "fbd7a78cbc57",
	"silverlens 1": "8467fde547a4",
};
const model = join(import.meta.dir, "../src/people/assets/people.bin");

test("nothing that a version stands for has changed since it got its number", async () => {
	const print = (it: unknown) =>
		createHash("sha256")
			.update(
				// (The last digits are another on another machine; the order of names says nothing.)
				JSON.stringify(it, (key, value) =>
					// (Where a lens may be is asked for by what is told as a film is, and by nothing that was there before.)
					key === "means" || key === "version" || key === "roam"
						? undefined
						: typeof value === "number"
							? Number(value.toFixed(3))
							: value && typeof value === "object" && !Array.isArray(value)
								? Object.fromEntries(Object.entries(value).sort())
								: value,
				),
			)
			.digest("hex")
			.slice(0, 12);
	const peopleModel = readModel(await Bun.file(model).bytes());
	const bodyOf = bodiesOf(peopleModel);
	const people = [
		peach.cast[0]!.person,
		...Array.from({ length: 8 }, (_, seed) => ({ seed })),
	];
	/** How a thing is held and lies, and where its halves are held and what is in it lies while it opens. */
	const heldOf = (name: string, make: () => PropDrawn) => {
		const { grips, lies, floats, opens, dispose } = make();
		dispose();
		return {
			...everything.props[name],
			grips,
			lies,
			floats,
			...(opens && {
				inside: opens.inside,
				open: [0, 0.5, 1].map((much) => opens.grips(much)),
			}),
		};
	};
	const stands: Record<string, unknown> = {
		...everything.stages,
		"giant-peach": heldOf("giant-peach", createGiantPeach),
		dughole: heldOf("dughole", createDughole),
		// (How it is built says where it stands, eats and strikes the ground.)
		horse: {
			...heldOf("horse", () => createHorseProp({})),
			built: [{}, { breed: "draft" }, { breed: "shetland", age: 0.5 }].map(
				creatureOf,
			),
		},
		baby: heldOf("baby", createBaby),
		landing: heldOf("landing", createLanding),
		potwillow: heldOf("potwillow", createWillow),
		cutcar: heldOf("cutcar", createCutcar),
		gogame: heldOf("gogame", createGogame),
		onlookers: heldOf("onlookers", standing(peopleModel)),
		ranks: heldOf("ranks", soldiers(peopleModel)),
		titlepiece: heldOf("titlepiece", createTitlepiece),
		...Object.fromEntries(
			Object.entries(screensDrawn).map(([name, make]) => [
				name,
				heldOf(name, make),
			]),
		),
		veil: heldOf("veil", createVeil),
		...Object.fromEntries(
			Object.entries(things).map(([name, { make }]) => [
				name,
				heldOf(name, drawnBy(make)),
			]),
		),
		...Object.fromEntries(
			Object.entries(modelled).map(([name, make]) => [
				name,
				heldOf(name, make),
			]),
		),
		...Object.fromEntries(
			Object.entries(chatModelMakers).map(([name, make]) => [
				name,
				heldOf(name, make),
			]),
		),
		...Object.fromEntries(
			Object.entries(exhibits).map(([name, plan]) => [
				name,
				{ ...plan, room: plan.room?.({}) },
			]),
		),
		people: people.map((asked) => [castOf(asked), bodyOf(asked)]),
		// (When it leaves the hand, lands and is over: all that a timetable knows of it.)
		...Object.fromEntries(
			Object.entries(everything.spells!).map(([name, { times, values }]) => [
				`spell ${name}`,
				[values, times(), times(1), times(7)],
			]),
		),
	};
	const versions: Record<string, number> = {
		people: everything.people!.version,
	};
	for (const all of [everything.stages, everything.props])
		for (const [name, { version }] of Object.entries(all))
			versions[name] = version;
	for (const [name, { version }] of Object.entries(everything.spells!))
		versions[`spell ${name}`] = version;
	expect(Object.keys(stands).sort()).toEqual(Object.keys(versions).sort());
	expect(
		Object.fromEntries(
			Object.entries(stands).map(([name, it]) => [
				`${name} ${versions[name]}`,
				print(it),
			]),
		),
	).toEqual(PRINTS);
});
