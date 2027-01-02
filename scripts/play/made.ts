/**
 * Props that a function makes (../../src/things): one entry is one prop. How it is held, how it opens and how it is painted
 * follow from what the function gives; `most` is how large people can still hold it, in metres.
 */
import type { Page, PropPlan } from "../../src/play/registered";
import { alike, type Making, type Thing } from "../../src/things/kit/thing";
import {
	mended,
	understood,
	type WordedValues,
} from "../../src/algorithms/values";
import type { V } from "../../src/algorithms/vector";
import { pocketable, uses, type State, type Use } from "../../src/play";
import { bearingOf } from "../../src/props/bearing";
import { household } from "../../src/props/household";
import * as gatheredSets from "../../src/props/gathered-sets";
import * as sets from "../../src/props/household-sets";
import { roomDoor } from "../../src/props/room-door";
import {
	heldOf,
	onStage,
	roomOf,
	risesOf,
	statesOf,
	type Staged,
} from "../../src/props/made";
import { briefcase } from "../../src/things/briefcase";
import { bigscreen } from "../../src/things/bigscreen";
import { cactus } from "../../src/things/cactus";
import { clock } from "../../src/things/clock";
import { crate } from "../../src/things/crate";
import { fence } from "../../src/things/fence";
import { flag } from "../../src/things/flag";
import { fountain } from "../../src/things/fountain";
import { lamppost } from "../../src/things/lamppost";
import { stall } from "../../src/things/stall";
import { suitcase } from "../../src/things/suitcase";
import { telescope } from "../../src/things/telescope";
import { umbrella } from "../../src/things/umbrella";
import { well } from "../../src/things/well";
import { barrel } from "../../src/things/barrel";
import { basket } from "../../src/things/basket";
import { bed } from "../../src/things/bed";
import { blade } from "../../src/things/blade";
import { board } from "../../src/things/board";
import { boat } from "../../src/things/boat";
import { hiogi } from "../../src/things/hiogi";
import { shitsurai } from "../../src/things/shitsurai";
import { courtpage } from "../../src/things/courtpage";
import { courtdesk } from "../../src/things/courtdesk";
import { saho } from "../../src/things/saho";
import { utsuwa } from "../../src/things/utsuwa";
import { ine } from "../../src/things/ine";
import { ishibocho } from "../../src/things/ishibocho";
import { dotaku } from "../../src/things/dotaku";
import { biwa } from "../../src/things/biwa";
import { nohmask } from "../../src/things/nohmask";
import { ebira } from "../../src/things/ebira";
import { tategine } from "../../src/things/tategine";
import { bow } from "../../src/things/bow";
import { bracelet } from "../../src/things/bracelet";
import { carrot } from "../../src/things/carrot";
import { chair } from "../../src/things/chair";
import { chest } from "../../src/things/chest";
import { drivingseat } from "../../src/things/drivingseat";
import { eyewear } from "../../src/things/eyewear";
import { flatbread } from "../../src/things/flatbread";
import { floor } from "../../src/things/floor";
import { fridge } from "../../src/things/fridge";
import { gears } from "../../src/things/gears";
import { hammer } from "../../src/things/hammer";
import { hob } from "../../src/things/hob";
import { kettle } from "../../src/things/kettle";
import { tableVessel } from "../../src/things/kit/table-vessel";
import { knife } from "../../src/things/knife";
import { laptop } from "../../src/things/laptop";
import { laundry } from "../../src/things/laundry";
import { letter } from "../../src/things/letter";
import { lever } from "../../src/things/lever";
import { logo } from "../../src/things/logo";
import { cauldron } from "../../src/things/cauldron";
import { runetablet } from "../../src/things/runetablet";
import { smithforge } from "../../src/things/smithforge";
import { drinkinghorn } from "../../src/things/drinkinghorn";
import { gjallarhorn } from "../../src/things/gjallarhorn";
import { mug } from "../../src/things/mug";
import { necklace } from "../../src/things/necklace";
import { paintbrush } from "../../src/things/paintbrush";
import { draftcompass } from "../../src/things/draftcompass";
import { arttool } from "../../src/things/arttool";
import { artpanel } from "../../src/things/artpanel";
import { artbox } from "../../src/things/artbox";
import { sculpture } from "../../src/things/sculpture";
import { palette } from "../../src/things/palette";
import { pen } from "../../src/things/pen";
import { phone } from "../../src/things/phone";
import { photo } from "../../src/things/photo";
import { pistol } from "../../src/things/pistol";
import { plate } from "../../src/things/plate";
import { rifle } from "../../src/things/rifle";
import { ring } from "../../src/things/ring";
import { scabbard } from "../../src/things/scabbard";
import { shield } from "../../src/things/shield";
import { shotgun } from "../../src/things/shotgun";
import { shovel } from "../../src/things/shovel";
import { skittles } from "../../src/things/skittles";
import { sofa } from "../../src/things/sofa";
import { staff } from "../../src/things/staff";
import { spear } from "../../src/things/spear";
import { regalia } from "../../src/things/regalia";
import { lyre } from "../../src/things/lyre";
import { stool } from "../../src/things/stool";
import { sword } from "../../src/things/sword";
import { table } from "../../src/things/table";
import { tap } from "../../src/things/tap";
import { toggle } from "../../src/things/toggle";
import { toilet } from "../../src/things/toilet";
import { tub } from "../../src/things/tub";
import { wordmark } from "../../src/things/wordmark";
import { desklamp } from "../../src/things/desklamp";
import { deskmic } from "../../src/things/deskmic";
import { monitor } from "../../src/things/monitor";
import { serverrack } from "../../src/things/serverrack";
import { rowseat } from "../../src/things/rowseat";
import { carbench } from "../../src/things/carbench";
import { bench } from "../../src/things/bench";
import { bin } from "../../src/things/bin";
import { planter } from "../../src/things/planter";
import { pillar } from "../../src/things/pillar";
import { monument } from "../../src/things/monument";
import { trough } from "../../src/things/trough";
import { ricebale } from "../../src/things/ricebale";
import { curtain } from "../../src/things/curtain";
import { hanging } from "../../src/things/hanging";
import { upOf } from "../../src/things/kit/hung";
import { wrench } from "../../src/things/wrench";

type Made = Pick<
	PropPlan,
	| "version"
	| "can"
	| "alike"
	| "seenInto"
	| "backs"
	| "straight"
	| "looksBack"
	| "wiped"
	| "slows"
	| "uses"
> & {
	/** What people read. */
	label: string;
	make: Staged;
};
const both = ["pickUp", "putDown"] as const;
type Asked = Readonly<Record<string, unknown>>;
/** As it is asked for, with all that is not said. */
const allOf = <T extends WordedValues>(values: T, asked: Asked = {}) =>
	understood(values, mended(values, asked) as never);
/** Metres that furniture goes before its place, at the most: whoever stands at its mark has their heels as near as that. */
const FRONT = 0.43;
/** The same of a table: whoever stands at it has their feet under its edge, and what lies there is near that. */
const EDGE = 0.17;
/** The same with no more to choose than these of its values: what else it may be is for those who build a stage of it. */
const few = (make: Making, ...names: string[]): Making =>
	Object.assign(
		(asked: Asked = {}, seed?: number) =>
			make(Object.fromEntries(names.map((name) => [name, asked[name]])), seed),
		{
			means: make.means,
			values: Object.fromEntries(
				names.map((name) => [name, make.values[name]!]),
			),
		},
	);
/** A seat that nobody moves, and that says nothing of hands: it is turned to whoever comes to it as a chair is. */
const fixed = (make: Making): Making =>
	Object.assign(
		(asked?: Asked, seed?: number) => {
			const own = make(asked, seed);
			const at: V = [own.size[0] / 2, own.size[1] / 2, 0];
			return {
				...own,
				grips: { both: alike({ palm: at, into: [-1, 0, 0] }) },
			};
		},
		{ means: make.means, values: make.values },
	);
/** Where one bites off a slice of bread and an apple, from the left as far as to the hand that has it. */
const SLICE: readonly V[] = [
	[-0.06, 0.0085, 0],
	[-0.056, 0.0085, 0.029],
	[-0.056, 0.0085, -0.029],
	[-0.042, 0.0085, 0.012],
	[-0.038, 0.0085, -0.017],
	[-0.036, 0.0085, 0.043],
	[-0.036, 0.0085, -0.046],
	[-0.022, 0.0085, 0.004],
];
const APPLE: readonly V[] = [
	[-0.037, 0.042, 0],
	[-0.032, 0.046, 0.021],
	[-0.032, 0.046, -0.021],
	[-0.03, 0.022, 0.006],
	[-0.026, 0.063, 0.004],
	[-0.022, 0.026, 0.03],
	[-0.022, 0.026, -0.027],
	[-0.016, 0.042, 0],
];

const sheet = onStage(letter, { most: { wide: 0.4, deep: 0.34 } });
export const made: Readonly<Record<string, Made>> = {
	hiogi: {
		version: 1,
		label: "檜扇・紙扇",
		can: both,
		make: onStage(hiogi, { grained: true, hand: "one", away: true }),
	},
	shitsurai: {
		version: 1,
		label: "几帳・御簾・屏風・長旗・陣幕・掻盾",
		can: [],
		make: onStage(shitsurai, { grained: true, stands: true }),
	},
	courtpage: {
		version: 1,
		label: "折り文・木簡・呪符・経巻・絵巻・具注暦",
		can: both,
		make: onStage(courtpage, { grained: true, away: true }),
	},
	courtdesk: {
		version: 1,
		label: "六壬式盤・硯箱・灯台・箏",
		can: [],
		make: onStage(courtdesk, { grained: true, stands: true }),
	},
	saho: {
		version: 1,
		label: "笏・幣・柄香炉・茶筅・茶杓・柄杓・数珠・撥",
		can: both,
		make: onStage(saho, { grained: true, hand: "one", away: true }),
	},
	utsuwa: {
		version: 1,
		label: "弥生土器・木臼・茶碗・膳・鼓",
		can: both,
		make: onStage(utsuwa, { grained: true }),
	},
	ine: {
		version: 1,
		label: "摘み穂・収穫籠・銭差し",
		can: both,
		make: onStage(ine, { grained: true }),
	},
	ishibocho: {
		version: 1,
		label: "石包丁",
		can: both,
		make: onStage(ishibocho, { grained: true, hand: "one", away: true }),
	},
	dotaku: {
		version: 1,
		label: "銅鐸",
		can: both,
		make: onStage(dotaku, { grained: true }),
	},
	biwa: {
		version: 1,
		label: "楽琵琶",
		can: both,
		make: onStage(biwa, { grained: true, away: true }),
	},
	nohmask: {
		version: 1,
		label: "能面（女面）",
		can: [],
		make: onStage(nohmask, { grained: true, stands: true, wears: "noh" }),
	},
	ebira: {
		version: 1,
		label: "箙と予備の矢",
		can: [],
		make: onStage(ebira, { grained: true, stands: true, wears: "quiver" }),
	},
	tategine: {
		version: 1,
		label: "竪杵",
		can: both,
		make: onStage(tategine, { grained: true }),
	},
	chest: {
		version: 4,
		label: "箱",
		can: [...both, "open"],
		seenInto: true,
		make: onStage(chest, {
			grained: true,
			most: { wide: 0.65, deep: 0.36, high: 0.45 },
		}),
	},
	stool: {
		version: 2,
		label: "腰掛け",
		can: both,
		make: onStage(stool, {
			means: "A wooden stool, without a back, to sit on where it stands",
			most: { wide: 0.4, high: 0.6 },
		}),
	},
	chair: {
		version: 2,
		label: "椅子",
		can: both,
		make: onStage(chair, {
			means:
				"A chair with a frame of wood, for one, to sit on where it stands: for a dining table, with arms, with a pad",
			most: { wide: 0.42, deep: 0.44, seat: 0.52, rise: 0.55 },
			grained: true,
		}),
	},
	settle: {
		version: 1,
		label: "長椅子",
		can: [],
		make: onStage(chair, {
			means:
				"A bench of wood, with a back or without: it takes up the ground to both sides of its mark, nobody can move it, and one alone sits on it; or, less wide and with arms, an armchair that stays where it is",
			least: { wide: 0.5 },
			most: { wide: 1.8, seat: 0.52 },
			usual: { wide: 1.3, back: "none", stands: "panels" },
			grained: true,
		}),
	},
	sofa: {
		version: 1,
		label: "ソファ",
		can: [],
		make: onStage(sofa, {
			means:
				"A soft armchair, or a sofa if it is wide, for indoors: it takes up the floor to both sides of its mark, nobody can move it, and one alone sits on it",
			most: { wide: 2.2, deep: 0.95 },
			front: FRONT,
			grained: true,
		}),
	},
	drivingseat: {
		version: 1,
		label: "運転席",
		can: [],
		make: onStage(drivingseat, {
			means:
				"A seat out of a car, a lorry or a bus with a wheel, to drive on, or out of an aeroplane with a yoke: it stands where it is, and only the wheel and whoever drives move. While nobody sits there the wheel stands on its arm to the left of whoever comes to it, and the yoke before them. Without a wheel it is the seat beside",
			grained: true,
		}),
	},
	bed: {
		version: 1,
		label: "ベッド",
		can: [],
		make: onStage(bed, {
			means:
				"A bed for one, for indoors: one sits on its edge, and nobody lies in it or can move it; it takes up a metre of the floor to both sides of its mark",
			most: { wide: 1, seat: 0.52 },
			front: FRONT,
			grained: true,
		}),
	},
	table: {
		version: 1,
		label: "机",
		can: [],
		make: onStage(table, {
			means:
				"A table of any shape and stuff, high or low; what is at the same mark lies on it. It takes up the ground to both sides of that, and nobody can move it",
			most: { wide: 1.8, deep: 1, high: 1.1 },
			usual: { wide: 1.2, deep: 0.7 },
			front: EDGE,
			grained: true,
		}),
		wiped: true,
	},
	rug: {
		version: 1,
		label: "敷物",
		can: [],
		make: onStage(floor, {
			means:
				"A carpet, a mat or a rug on the floor or the ground, its middle at its mark: people walk, stand and sit on it, and it takes up no room; rolled up it does. Nobody can move it",
			only: {
				kind: [
					"persian",
					"kilim",
					"red-carpet",
					"shag",
					"sheepskin",
					"carpet-tiles",
					"turf",
					"yoga-mat",
					"rush-mat",
					"doormat",
					"foam-mat",
					"tatami",
				],
				lies: ["flat", "end", "rolled", "ruffled"],
				laid: ["natural"],
			},
			least: { unit: 1, joint: 1 },
			most: {
				unit: 1,
				joint: 1,
				turn: 0,
				uneven: 0,
				puddles: 0,
				snow: 0,
				trodden: 0,
			},
		}),
	},
	board: {
		version: 1,
		label: "黒板・ホワイトボード",
		can: [],
		backs: true,
		make: Object.assign(
			onStage(board, {
				means:
					"A blackboard or a whiteboard, with words written on it by hand that those who watch can read: on wheels for a class or a meeting, or small on an easel before a café; or a sign of bare wood on two posts, as in former times; or any of these on the wall of a room, over what stands there (`stands`: none). It stands behind whoever is at its mark, faces where they do and takes up the ground to both sides, so its mark is best left empty; nobody here writes on it or moves it",
				only: { stands: ["wheels", "easel", "posts", "none"] },
				most: { wide: 2.4, face: 1.2, up: 1 },
				grained: true,
			}),
			{
				hung(asked?: Asked) {
					const { stands, face, up } = allOf(board.values, asked);
					// (A small one is as high as a face, and not at the belt.)
					return stands === "none" ? Math.max(up, 1.55 - face / 2) : undefined;
				},
			},
		),
	},
	photo: {
		version: 2,
		label: "写真の画面",
		can: [],
		backs: true,
		straight: 0,
		looksBack: true,
		make: onStage(photo, {
			means:
				"A large screen on two feet: a photograph of a horse or a car, and what is said that it shows. It stands behind its mark, which is best left empty; nobody moves it",
			most: { wide: 1.8 },
		}),
	},
	carrot: {
		version: 1,
		label: "にんじん",
		can: both,
		make: onStage(carrot, {
			hand: "one",
			means: "A carrot with its green on it, held in one hand by its thick end",
			within: "carrot",
		}),
	},
	skittles: {
		version: 1,
		label: "木のピン",
		can: [],
		make: onStage(skittles, {
			means:
				"Pins of turned wood that stand in a row on the ground, to count by; nobody picks them up",
			most: { many: 5 },
		}),
	},
	toilet: {
		version: 1,
		label: "便器",
		can: [],
		make: onStage(toilet, {
			means:
				"A toilet, to sit on where it stands, with clothes on; nobody can move it",
		}),
	},
	kettle: {
		version: 2,
		label: "やかん",
		can: both,
		make: onStage(kettle, {
			hand: "one",
			means:
				"A kettle, held in one hand by the handle over it: what is hot in it can be poured from it, and it is never empty",
		}),
	},
	tub: {
		version: 1,
		label: "たらい",
		can: both,
		make: onStage(tub, {
			means:
				"A low round tub of wooden boards; full, there is water in it, to wash hands or things in",
			most: { wide: 0.4 },
		}),
	},
	laundry: {
		version: 1,
		label: "洗濯物",
		can: both,
		alike: true,
		make: onStage(laundry),
	},
	letter: {
		version: 3,
		label: "紙",
		can: both,
		// The outer sheet determines the grip and footprint for every binding.
		make: Object.assign(sheet, {
			values: {
				...sheet.values,
				binding: {
					means:
						"how the writing is bound, or a single sheet of writing or a grid",
					usual: "loose",
					of: [
						"loose",
						"stack",
						"ledger",
						"journal",
						"notebook",
						"pad",
						"article",
						"grid",
					],
				},
			},
		}),
	},
	logo: {
		version: 1,
		label: "ロゴ",
		can: both,
		make: onStage(logo, {
			means:
				"The mark of an AI, of who makes it or of a service on the web, as a solid thing on a foot, for a story that speaks of one: to stand there, to carry and to give; its front looks at those who watch",
			least: { wide: 0.1 },
			most: { wide: 0.44, thickness: 1.5 },
			usual: { foot: "block" },
			away: true,
		}),
	},
	wordmark: {
		version: 2,
		label: "立体の文字",
		can: both,
		straight: 0,
		make: onStage(wordmark, {
			means:
				"A word or a number as solid letters on a block or a board, for those who watch to read, such as a name, a title or a price: to stand there, to carry and to give; its front looks at those who watch",
			only: {
				on: ["block", "board", "pill"],
				stuff: [
					"white-plastic",
					"gold",
					"silver",
					"copper",
					"black-steel",
					"walnut",
					"oak",
					"marble",
					"concrete",
					"glass",
					"sign-red",
					"sign-yellow",
					"sign-green",
					"sign-blue",
					"plush",
					"lit-white",
					"lit-blue",
				],
				sides: ["same", "black-steel", "white-plastic", "gold", "walnut"],
				outlineStuff: [
					"black-steel",
					"white-plastic",
					"gold",
					"brass",
					"sign-red",
					"sign-blue",
					"lit-white",
					"glow",
				],
				support: ["natural", "oak", "marble", "black-steel", "white-plastic"],
			},
			least: { letters: 0.05 },
			most: { letters: 0.16, wide: 0.44, depth: 1, curve: 120 },
			usual: { letters: 0.12, wide: 0.44, outline: "band" },
			grained: true,
			away: true,
		}),
	},
	sword: {
		version: 2,
		label: "刀",
		can: both,
		make: onStage(sword, {
			means:
				"A sword that lies on both hands, in its sheath or bare: curved like a samurai's, or straight like those of old tales; nobody here can draw it or strike with it",
			most: { long: 1 },
		}),
	},
	blade: {
		version: 1,
		label: "抜いた剣",
		can: both,
		make: onStage(blade, {
			hand: "one",
			means:
				"A sword that is drawn, held in one hand, to strike with and to fight: of iron, it cuts nobody here",
			most: { long: 1 },
		}),
	},
	pistol: {
		version: 2,
		label: "拳銃",
		can: both,
		make: onStage(pistol, {
			hand: "one",
			means: "A pistol, held in one hand, to aim with; nobody here can fire it",
		}),
	},
	rifle: {
		version: 2,
		label: "西部劇のライフル",
		can: both,
		make: onStage(rifle),
	},
	shotgun: {
		version: 2,
		label: "水平二連ショットガン",
		can: both,
		make: onStage(shotgun),
	},
	regalia: {
		version: 1,
		label: "神々の杖と雷霆・麦束・ザクロ",
		can: both,
		make: onStage(regalia, { hand: "one" }),
	},
	lyre: {
		version: 1,
		label: "竪琴",
		can: both,
		make: onStage(lyre, { grained: true, away: true }),
	},
	shield: {
		version: 1,
		label: "盾",
		can: both,
		make: onStage(shield, {
			hand: "one",
			means: "A shield, held in one hand, to stand behind",
			most: { wide: 0.62 },
		}),
	},
	spear: {
		version: 3,
		label: "槍",
		can: both,
		make: onStage(spear, {
			hand: "one",
			means:
				"A long spear, held upright in one hand; whoever has it can stand ready with its point ahead (`ready`) and strike down with it (`slash`): it hurts nobody here",
		}),
	},
	scabbard: {
		version: 2,
		label: "腰の剣",
		can: [],
		make: onStage(scabbard, {
			wears: "waist",
			means:
				"A sword in its sheath, or the sheath alone, that somebody has on from the beginning of a scene; nobody can draw it",
			most: { long: 1 },
		}),
	},
	glasses: {
		version: 2,
		label: "めがね",
		can: both,
		make: onStage(eyewear, {
			hand: "one",
			wears: "eyes",
			means:
				"A pair of glasses with clear lenses; one can put them on over the eyes",
		}),
	},
	sunglasses: {
		version: 2,
		label: "サングラス",
		can: both,
		make: onStage(eyewear, {
			hand: "one",
			wears: "eyes",
			usual: { lens: "smoke", shape: "wayfarer", frame: "black-steel" },
			means: "A pair of dark sunglasses; one can put them on over the eyes",
		}),
	},
	ring: {
		version: 1,
		label: "指輪",
		can: both,
		make: onStage(ring, {
			hand: "one",
			wears: "finger",
			means:
				"A finger ring, plain or set with a stone; one can put it on a finger",
		}),
	},
	bracelet: {
		version: 1,
		label: "腕輪",
		can: both,
		make: onStage(bracelet, {
			hand: "one",
			wears: "wrist",
			means:
				"A bracelet, bangle, cuff or beaded band; one can put it on round a wrist",
		}),
	},
	pendant: {
		version: 3,
		label: "ペンダント",
		can: both,
		make: onStage(necklace, {
			wears: "neck",
			means:
				"A necklace, chain with pendant, pearl strand or choker; one can put it on round the neck",
		}),
	},
	staff: {
		version: 1,
		label: "棒",
		can: both,
		make: onStage(staff, { most: { long: 1.2 } }),
	},
	cane: {
		version: 1,
		label: "杖",
		can: both,
		make: onStage(staff, {
			hand: "one",
			away: true,
			means:
				"A stick to walk with, held upright in one hand with its foot by its owner's feet, as they stand and as they go: a crook, a straight one, or a branch. Nobody leans on it, and it is not set down at each step",
			usual: { long: 1, like: "crook" },
			least: { long: 0.9 },
			most: { long: 1.4 },
			only: { like: ["crook", "pole", "branch"] },
		}),
	},
	bow: {
		version: 2,
		label: "弓",
		can: both,
		make: onStage(bow, {
			hand: "one",
			means:
				'A bow to shoot with, held in one hand; its arrow is there only as it is shot, and goes off to the side of whoever shoots. It is strung, or begins "unstrung": then one can strain to bend it for nothing, or string it, and only then shoot. A yumi has a low grip; ask for long 2.2',
			least: { long: 0.9 },
			most: { long: 2.3 },
		}),
	},
	barrel: {
		version: 2,
		label: "樽",
		can: both,
		slows: 0.7,
		make: onStage(barrel, { most: { wide: 0.4, high: 0.6 } }),
	},
	basket: {
		version: 2,
		label: "かご",
		can: both,
		make: onStage(basket, {
			means:
				"A round basket of wicker, to carry food or a harvest in, and to give; what lies in it stays there",
			only: { woven: ["coils"], stuff: ["wicker", "wicker-dark", "straw"] },
			most: { wide: 0.44 },
		}),
	},
	hammer: {
		version: 2,
		label: "槌",
		can: both,
		make: onStage(hammer, {
			hand: "one",
			means:
				"A hammer, held in one hand: of iron for a smith or a god of thunder, a wooden mallet, or a golden one that grants wishes",
			most: { long: 0.7 },
		}),
	},
	cauldron: {
		version: 1,
		label: "蜜酒の大釜",
		can: [],
		make: onStage(cauldron, { stands: true }),
	},
	"rune-tablet": {
		version: 1,
		label: "ルーンの石板・木札",
		can: both,
		make: onStage(runetablet),
	},
	"smith-forge": {
		version: 1,
		label: "鍛冶炉とふいご",
		can: [],
		make: onStage(smithforge, { stands: true }),
	},
	"drinking-horn": {
		version: 1,
		label: "角杯",
		can: both,
		make: onStage(drinkinghorn, { hand: "one" }),
	},
	gjallarhorn: {
		version: 1,
		label: "ギャラルホルン（角笛）",
		can: both,
		make: onStage(gjallarhorn, { hand: "one" }),
	},
	mug: {
		version: 2,
		label: "カップ",
		can: both,
		make: onStage(mug, {
			hand: "one",
			means: "A mug, or without its ear a tea cup, held in one hand",
		}),
	},
	"table-vessel": {
		version: 1,
		label: "食卓の器",
		can: both,
		make: onStage(tableVessel, { hand: "one" }),
	},
	knife: {
		version: 1,
		label: "包丁",
		can: both,
		make: onStage(knife, { hand: "one" }),
	},
	draftcompass: {
		version: 1,
		label: "作図コンパス・比例コンパス",
		can: [...both, "comeOpen"],
		make: Object.assign(onStage(draftcompass, { hand: "one", grained: true }), {
			turnsItself: true as const,
		}),
	},
	arttool: {
		version: 1,
		label: "彫刻・転写の道具と手鏡",
		can: both,
		make: onStage(arttool, { hand: "one", grained: true }),
	},
	artpanel: {
		version: 1,
		label: "画架の板絵・足場のある壁画",
		can: [],
		make: onStage(artpanel, { stands: true, grained: true }),
	},
	artbox: {
		version: 1,
		label: "画材箱・顔料の練り台・手稿",
		can: [],
		make: onStage(artbox, { stands: true, grained: true }),
	},
	sculpture: {
		version: 1,
		label: "大理石の胸像・蝋の習作",
		can: [],
		make: onStage(sculpture, { stands: true, grained: true }),
	},
	paintbrush: {
		version: 1,
		label: "油彩筆",
		can: both,
		make: onStage(paintbrush, { hand: "one" }),
	},
	palette: {
		version: 1,
		label: "絵の具のパレット",
		can: both,
		make: onStage(palette, { hand: "one", grained: true }),
	},
	pen: {
		version: 2,
		label: "書く物",
		can: both,
		make: onStage(pen, {
			hand: "one",
			means:
				"Something to write with: a pen, a pencil, a brush for ink, a quill, or a stick to draw in the sand with; nothing stays to be read",
		}),
	},
	shovel: {
		version: 2,
		label: "シャベル",
		can: both,
		make: onStage(shovel, {
			means:
				"A shovel, held in both hands, to dig out the dughole that is at the same mark: a blade of old iron on a shaft of wood",
			most: { long: 1.2 },
		}),
	},
	wrench: {
		version: 1,
		label: "工具",
		can: both,
		make: onStage(wrench, { hand: "one" }),
	},
	phone: {
		version: 1,
		label: "電話",
		can: both,
		make: onStage(phone, { hand: "one" }),
	},
	laptop: {
		version: 1,
		label: "ノートパソコン",
		can: [],
		make: onStage(laptop, {
			means:
				"A computer that is open on a table and looks at whoever sits there; nobody here can type on it or carry it",
		}),
	},
	plate: {
		version: 1,
		label: "皿",
		can: both,
		make: onStage(plate, {
			means:
				"A plate, or higher a bowl, empty; nobody here can put food on it or eat from it",
		}),
		wiped: true,
	},
	flatbread: {
		version: 2,
		label: "丸い平焼きパン",
		can: both,
		make: onStage(flatbread, { hand: "one", within: "bread" }),
	},
	// Of the household's files.
	bread: {
		version: 1,
		label: "パン",
		can: both,
		make: household("K74_bread_slice", {
			means: "A thick slice of white bread, to eat bite by bite",
			size: [0.116, 0.017, 0.118],
			held: { flat: [0.02, 0.017] },
			uses: { eat: { at: SLICE[0]!, round: 0.021, bites: SLICE } },
			within: "bread",
		}),
	},
	apple: {
		version: 1,
		label: "りんご",
		can: both,
		make: household("K73_apple", {
			means: "A red or golden apple, to eat bite by bite",
			gild: "apple",
			size: [0.0788, 0.0796, 0.0774],
			held: "round",
			uses: { eat: { at: APPLE[0]!, round: 0.019, bites: APPLE } },
			// (As pale as that is what is under its skin.)
			within: "bread",
		}),
	},
	milk: {
		version: 1,
		label: "牛乳",
		can: both,
		make: household("K75_milk_carton", {
			means:
				"A carton of milk, open: milk can be poured from it, and it is never empty",
			size: [0.07, 0.241, 0.07],
			held: "round",
			pours: { at: [-0.03, 0.236, 0], stuff: "milk" },
		}),
	},
	"coffee-tin": {
		version: 1,
		label: "コーヒーの缶",
		can: both,
		make: household("K60_coffee_tin", {
			means: "A tin of ground coffee, shut",
			size: [0.1028, 0.1364, 0.1028],
			held: "round",
		}),
	},
	spoon: {
		version: 2,
		label: "スプーン",
		can: both,
		make: household("D19_spoon", {
			means:
				"A teaspoon, to stir what is in a cup; nobody here can eat with it",
			size: [0.145, 0.018, 0.031],
			// (Its bowl is on its left: there the fingers point.)
			held: { flat: [0.05, 0.011], along: [-1, 0, 0], about: 0.02 },
			uses: { stir: { at: [-0.068, 0.006, 0] } },
		}),
	},
	"cutting-board": {
		version: 1,
		label: "まな板",
		can: both,
		make: household("K28_cutting_board", {
			means: "A wooden board to cut on",
			size: [0.32, 0.024, 0.2],
			held: "both",
		}),
		wiped: true,
	},
	"dish-towel": {
		version: 1,
		label: "ふきん",
		can: both,
		make: household("K07_dish_towel_folded", {
			means: "A dish towel, folded, to wipe a table with, or what stands there",
			size: [0.115, 0.0139, 0.1779],
			held: { flat: [0.01, 0.0139] },
			uses: { wipe: { at: [0, 0, 0] } },
		}),
	},
	groceries: { version: 1, label: "食材", can: both, make: sets.groceries },
	"small-thing": {
		version: 1,
		label: "身の回りの小物",
		can: both,
		make: sets.smallThing,
	},
	toy: { version: 1, label: "おもちゃ", can: both, make: sets.toy },
	pan: { version: 1, label: "フライパンと片手鍋", can: both, make: sets.pan },
	handbag: {
		version: 1,
		label: "手提げバッグ",
		can: both,
		make: sets.handbag,
	},
	armful: {
		version: 1,
		label: "両手で持つ物",
		can: both,
		make: sets.armful,
	},
	appliance: { version: 1, label: "家電", can: [], make: sets.appliance },
	furnishing: {
		version: 1,
		label: "置いておく家具",
		can: [],
		make: sets.furnishing,
	},
	flag: {
		version: 1,
		label: "小さな旗",
		can: both,
		make: onStage(flag, {
			means:
				"A small flag of one colour on a foot, square or a pennant, to hold up in one hand or to set down as a mark, for a guide, a start or a goal: it has no country's pattern and nothing written on it",
			usual: { high: 0.5 },
			least: { high: 0.2 },
			most: { high: 0.9 },
			hand: "one",
		}),
	},
	umbrella: {
		version: 1,
		label: "傘",
		can: both,
		make: onStage(umbrella, {
			means:
				"An umbrella, open or shut (`open`: 1 or 0), of cloth or clear film, or of oiled paper on ribs of bamboo as in old Japan: whoever has it in a hand walks and stands under it. It does not open or shut by itself, and rain is seen under it too",
			// (So long that whoever has it before them has their face under it.)
			usual: { open: 1, long: 1.08, dome: 0.3 },
			least: { long: 1 },
			most: { wide: 1.2, long: 1.15 },
			hand: "one",
		}),
	},
	suitcase: {
		version: 1,
		label: "スーツケース",
		can: both,
		make: onStage(suitcase, {
			means:
				"A hard suitcase for a journey, with wheels and a handle that is drawn out. It is carried by that at the end of one arm, stands where it is put down, and is not opened",
			usual: { out: 0.05, body: 0.5 },
			most: { out: 0.1, body: 0.55 },
			hand: "one",
		}),
	},
	briefcase: {
		version: 1,
		label: "書類かばん",
		can: both,
		make: onStage(briefcase, {
			means:
				"A leather case for papers with a flap, two straps and a handle, carried at the end of one arm. It is not opened",
			hand: "one",
		}),
	},
	crate: {
		version: 1,
		label: "運ぶ箱",
		can: both,
		make: onStage(crate, {
			means:
				"A box to carry in both arms: of cardboard, of boards, of slats or of plastic, as goods, fruit or what one moves house with comes in. It is not opened, and nothing is seen in it",
			only: { kind: ["carton", "boards", "slats", "plastic"] },
			usual: { wide: 0.42, deep: 0.32, high: 0.3 },
			most: { wide: 0.6, deep: 0.45, high: 0.45 },
		}),
	},
	stall: {
		version: 1,
		label: "屋台",
		can: [],
		make: onStage(stall, {
			means:
				"A market stall: a counter under a cloth on four posts, with crates on it or without. It only stands there: put whoever sells beside it, and what is sold into their hands",
			stands: true,
		}),
	},
	lamppost: {
		version: 1,
		label: "街灯",
		can: [],
		make: onStage(lamppost, {
			means:
				"A lamp for a street or a garden: a gas lamp, a globe or a plain one on a post, a lantern of stone, or a torch. It stands there, and nobody lights it",
			most: { high: 4 },
			stands: true,
		}),
	},
	clock: {
		version: 1,
		label: "柱時計（屋外）",
		can: [],
		make: onStage(clock, {
			means:
				"A clock on a post, as it stands in a square or before a station, that shows the `hour`: it stands still",
			most: { high: 4 },
			stands: true,
		}),
	},
	bigscreen: {
		version: 1,
		label: "大画面",
		can: [],
		straight: 0,
		make: onStage(bigscreen, {
			means:
				"A large flat screen for a meeting, a lesson or a hall, on its feet, on wheels or on a plinth, with text, a chart, a view, a notice or nothing on it (`shows`): what is on it cannot be written, and does not change",
			only: { stands: ["wheels", "feet", "plinth"] },
			most: { across: 1, rows: 1, curve: 0, inches: 85 },
			usual: { inches: 65 },
			stands: true,
		}),
	},
	telescope: {
		version: 1,
		label: "望遠鏡",
		can: [],
		make: onStage(telescope, {
			means:
				"An old telescope with lenses: a long tube with rings of brass on a stand, tilted to the sky. Nobody can look through it or turn it",
			most: { long: 1.8, up: 1.4 },
			usual: { long: 1.4 },
			stands: true,
		}),
	},
	well: {
		version: 1,
		label: "井戸",
		can: [],
		make: onStage(well, {
			means:
				"A well: a ring of stone with a beam or a small roof over it and a bucket on a rope. Nobody can draw water from it",
			most: { wide: 1.4 },
			stands: true,
		}),
	},
	fountain: {
		version: 1,
		label: "噴水",
		can: [],
		make: onStage(fountain, {
			means:
				"A fountain: a basin of stone with water in it, and bowls over it that run over. The water stands still",
			most: { wide: 3, high: 2.6 },
			usual: { wide: 2.4, high: 1.9 },
			stands: true,
		}),
	},
	cactus: {
		version: 1,
		label: "サボテン",
		can: [],
		make: onStage(cactus, {
			means:
				"A cactus that stands like a pillar, with arms that go up beside it, as in the deserts of the American West",
			most: { high: 4 },
			usual: { high: 2.4 },
			stands: true,
		}),
	},
	fence: {
		version: 1,
		label: "柵",
		can: [],
		make: onStage(fence, {
			means:
				"One length of a fence, of rails, laths, iron or stone, across the way that one looks from its mark",
			stands: true,
		}),
	},
	// What places are known by: nobody moves it.
	desklamp: {
		version: 1,
		label: "電気スタンド",
		can: [],
		make: onStage(few(desklamp, "kind", "shade"), {
			means:
				"A lamp for a desk, to stand on a table (`on`): with a long shade of green glass as in a study or a bank, or a bell of metal on a bent arm. It gives no light of its own, and nobody turns it on",
			stands: true,
			grained: true,
		}),
	},
	deskmic: {
		version: 1,
		label: "会議のマイク",
		can: [],
		make: onStage(few(deskmic, "rise"), {
			means:
				"A microphone on a bent neck with a button, to stand on a table (`on`) before whoever speaks at a meeting, in a court or to the press. Nobody presses it or carries it",
			stands: true,
		}),
	},
	monitor: {
		version: 1,
		label: "モニター",
		can: [],
		make: onStage(few(monitor, "kind", "shows"), {
			means:
				"The screen of a computer, to stand on a table (`on`): an old one with a tube, an early flat one or a slim one, with what it `shows`. Its front looks at whoever sits there, if it faces them; nobody here works it",
			stands: true,
		}),
	},
	serverrack: {
		version: 1,
		label: "サーバーの棚",
		can: [],
		make: onStage(few(serverrack, "kind", "many", "holds"), {
			means:
				"A rack with servers and small lights, or a row of them as in a computer hall; or cabinets with reels of tape, as in the sixties. It only stands there",
			stands: true,
		}),
	},
	rowseat: {
		version: 1,
		label: "列の座席",
		can: [],
		make: onStage(fixed(few(rowseat, "across", "table", "cover")), {
			means:
				"A row of seats that are joined, with arms between them, as in an aeroplane, a fast train, a waiting hall or a cinema: one alone sits on it in a tale, in its middle, and nobody moves it",
			grained: true,
		}),
	},
	carbench: {
		version: 1,
		label: "電車の座席",
		can: [],
		make: onStage(fixed(few(carbench, "wide", "ends", "cover")), {
			means:
				"A cushioned bench of a train: a long one along the wall, or a short one with a high back, of which two face each other. One alone sits on it in a tale, and nobody moves it",
			grained: true,
		}),
	},
	bench: {
		version: 1,
		label: "公園のベンチ",
		can: [],
		make: onStage(fixed(few(bench, "wide", "back", "frame")), {
			means:
				"A bench out of doors, of boards on a frame of iron, or of stone, as in a park or at a stop of a bus: one alone sits on it in a tale, and nobody moves it",
			grained: true,
		}),
	},
	bin: {
		version: 1,
		label: "街のごみ箱",
		can: [],
		make: onStage(bin, {
			means:
				"A bin for rubbish, as it stands in a street, a park or a station. Nobody throws anything into it",
			stands: true,
		}),
	},
	planter: {
		version: 1,
		label: "大きな植木鉢",
		can: [],
		make: onStage(few(planter, "kind", "plant"), {
			means:
				"A large pot, a pot of stone or a long trough of wood with something green or flowers growing in it: before a house, a hotel or a café, or several side by side for a shop that sells flowers",
			stands: true,
		}),
	},
	pillar: {
		version: 1,
		label: "柱",
		can: [],
		make: onStage(pillar, {
			means:
				"A pillar: a column with a foot and a head as of a temple or a palace, a plain square or round one, one of wood on a stone, or a beam of steel. Several in a `row` make a colonnade. It holds nothing up where it stands by itself",
			usual: { kind: "column", high: 2.6 },
			stands: true,
			grained: true,
		}),
	},
	monument: {
		version: 1,
		label: "石の記念碑",
		can: [],
		make: onStage(monument, {
			means:
				"A monument of stone on its steps, for a square or a park out of doors: a needle, a column with a ball on it, or a standing stone",
			stands: true,
			grained: true,
		}),
	},
	trough: {
		version: 1,
		label: "水飲み桶",
		can: [],
		make: onStage(few(trough, "wide"), {
			means:
				"A long trough of boards with water in it, that horses and cattle drink from, before a stable, on a farm or in a street of the American West. Nobody takes water from it",
			stands: true,
			grained: true,
		}),
	},
	ricebale: {
		version: 1,
		label: "米俵",
		can: [],
		make: onStage(ricebale, {
			means:
				"Bales of rice in straw as old Japan had them, one or a stack, for a storehouse, a merchant's shop, a farm or a shrine. Nobody lifts them",
			stands: true,
		}),
	},
	curtain: {
		version: 1,
		label: "窓のカーテン",
		can: [],
		make: Object.assign(
			onStage(few(curtain, "kind", "wide", "high", "open", "stuff"), {
				means:
					"Pleated curtains on a rod, on the wall of a room: wide ones behind a small stage, before a fitting room or round a bed, or as at a window. Nobody draws them",
				usual: { high: 2.15, open: 0.3, stuff: "wool-wine" },
				most: { wide: 4, high: 2.4 },
				stands: true,
			}),
			{ hung: () => 0.05, covers: () => "gladly" as const },
		),
	},
	hanging: {
		version: 1,
		label: "のれん・掛け軸・貼り紙",
		can: [],
		make: Object.assign(
			onStage(hanging, {
				means:
					"Cloth or paper with words on it, on the wall of a room over whatever stands there, or out of doors between two posts: the slit curtain of a shop, an inn or a bath in Japan (noren), a scroll, a poster or a notice, strips that say what there is to eat and what it costs (one for each line of its words), or a long banner for a feast. Those who watch can read it",
				stands: true,
			}),
			{
				hung(asked?: Asked) {
					const own = allOf(hanging.values, asked);
					return own.hangs === "wall" ? upOf(own) : undefined;
				},
				covers(asked?: Asked) {
					const { kind } = allOf(hanging.values, asked);
					return kind === "noren" || kind === "banner"
						? ("else" as const)
						: undefined;
				},
			},
		),
	},
	shelves: {
		version: 1,
		label: "品の並ぶ棚",
		can: [],
		make: gatheredSets.shelves,
	},
	kitchenette: {
		version: 1,
		label: "台所の設備",
		can: [],
		make: gatheredSets.kitchenette,
	},
	worksite: {
		version: 1,
		label: "作業場の物",
		can: [],
		make: gatheredSets.worksite,
	},
	oldstore: {
		version: 1,
		label: "昔の蔵や庭の物",
		can: [],
		make: gatheredSets.oldstore,
	},
	lanterns: {
		version: 1,
		label: "並んだ提灯",
		can: [],
		make: gatheredSets.lanterns,
	},
	wallthing: {
		version: 1,
		label: "壁に掛かる物",
		can: [],
		make: gatheredSets.wallthing,
	},
	tabletop: {
		version: 1,
		label: "卓上のひとそろい",
		can: [],
		make: gatheredSets.tabletop,
	},
	camp: { version: 1, label: "野営の物", can: [], make: gatheredSets.camp },
	studiogear: {
		version: 1,
		label: "撮影の機材",
		can: [],
		make: gatheredSets.studiogear,
	},
	// Built into stages, and worked where they stand.
	tap: { version: 1, label: "蛇口", can: [], make: onStage(tap) },
	hob: { version: 1, label: "こんろ", can: [], make: onStage(hob) },
	fridge: { version: 1, label: "冷蔵庫", can: [], make: onStage(fridge) },
	"room-door": {
		version: 1,
		label: "部屋の扉",
		can: [],
		uses: ["open"],
		make: onStage(roomDoor, { grained: true, away: true }),
	},
	toggle: { version: 1, label: "灯り", can: [], make: onStage(toggle) },
	lever: { version: 1, label: "レバー", can: [], make: onStage(lever) },
	gears: {
		version: 3,
		label: "歯車",
		can: [...both, "comeOpen"],
		// (From its side one sees neither how large they are nor how they turn.)
		straight: 0.04,
		make: Object.assign(
			onStage(gears, {
				away: true,
				means:
					"Toothed wheels that turn one another, on a stand. When they come open by themselves (`comeOpen` without `who`) they turn: the one that drives goes once round, and each of the others as far as its teeth have it",
			}),
			{ turnsItself: true as const },
		),
	},
	boat: {
		version: 2,
		label: "舟",
		can: ["drift"],
		// (Its bow goes before it.)
		make: onStage(boat, {
			away: true,
			means:
				"A boat that floats, with nobody in it: it begins on the water where a stream begins, and drifts along that, under a bridge too if there is room for it",
		}),
	},
};

/** What is done to a thing that has these two states, where it stands. */
const WORKED: Partial<Record<State, Use[]>> = {
	on: ["turn-on", "turn-off"],
	open: ["open", "close"],
};
/** Metres up to a seat on which one sits down without climbing onto it. */
const HIGHEST = 0.56;
/** So many answers are kept of one thing. */
const KEPT = 60;
/** The same answer for the same that is asked of a thing: a check asks the size of it at every beat, and it is built anew for each answer. */
function once<T>(of: (asked: Readonly<Record<string, unknown>>) => T) {
	const known = new Map<string, T>();
	return (asked: Readonly<Record<string, unknown>> = {}): T => {
		const key = JSON.stringify(asked);
		if (!known.has(key)) {
			if (known.size >= KEPT) known.delete(known.keys().next().value!);
			known.set(key, of(asked));
		}
		return known.get(key)!;
	};
}
/** What it is good for on a stage, and how it may be: of what the thing says of itself, all that a script can say. */
function known({ make, can }: Made): Partial<PropPlan> {
	const held = heldOf(make);
	const seat = held.thing.spots?.seat && {
		sits: once((asked) => {
			const { spots, seats, steers } = make(asked);
			const [, high] = spots!.seat!.at;
			const ahead = seats?.[0]?.[2] ?? 0;
			return high > HIGHEST
				? undefined
				: { high, ahead, ...(steers && { steers: true as const }) };
		}),
	};
	const states = statesOf(held);
	const top =
		!can.includes("pickUp") && !held.thing.underfoot && bearingOf(held.thing);
	const own = [
		...((held.works && WORKED[states![1]]) || []),
		...(held.steers ? (["drive"] as const) : []),
		...uses.filter((how) => Object.hasOwn(held.uses ?? {}, how)),
	];
	if (own.includes("drink") && make.hand) own.push("toast");
	const room = () => roomOf(held);
	if (pocketable({ can, uses: own, room })) own.push("take-out", "put-away");
	if (make.wears && can.includes("pickUp")) own.push("put-on", "take-off");
	return {
		...seat,
		...(top && { bears: once((asked) => bearingOf(make(asked)) ?? top) }),
		...(own.length && { uses: own }),
		...(states && { states }),
		...(held.works && { built: true }),
		...(make.hand && { hand: make.hand }),
		...(held.thing.grips?.one?.hangs && { hangs: true as const }),
		...(make.wears && { wears: make.wears }),
	};
}

/** From where to where there are words on it, and how wide they are. */
function saysOf({ faces = [] }: Thing): Page | undefined {
	const own = faces.filter(({ text }) => text);
	if (!own.length) return undefined;
	const ends = (pick: (...all: number[]) => number, by: 1 | -1, k: 0 | 1) =>
		pick(
			...own.map(({ at, wide, high }) => at[k] + (by * (k ? high : wide)) / 2),
		);
	return {
		from: ends(Math.min, -1, 1),
		to: ends(Math.max, 1, 1),
		wide: ends(Math.max, 1, 0) - ends(Math.min, -1, 0),
	};
}

function planOf(one: Made): PropPlan {
	const { version, can, alike, seenInto, backs, straight, looksBack } = one;
	const { wiped, slows, make } = one;
	return {
		version,
		can,
		...(alike && { alike }),
		...(seenInto && { seenInto }),
		...(backs && { backs }),
		...(straight !== undefined && { straight }),
		...(looksBack && { looksBack }),
		...(make.stands && { fronts: true as const }),
		...(wiped && { wiped }),
		...(slows && { slows }),
		...known(one),
		...(one.uses && { uses: one.uses }),
		...(make.covers && { covers: once((asked) => make.covers!(asked)) }),
		...(make.hung && { hung: once((asked) => make.hung!(asked)) }),
		...((make.hung || make.pieces) && {
			says: once((asked) => saysOf(make(asked))),
		}),
		means: make.means,
		values: make.values,
		room: once((asked) => roomOf(heldOf(make, asked))),
		...(can.includes("drift") && {
			rises: once((asked) => risesOf(heldOf(make, asked))),
			spans: once((asked) => heldOf(make, asked).size[0]),
		}),
	};
}

/** Listing the props should not build every mesh. Keep only the resulting plan. */
export const plans: Readonly<Record<string, PropPlan>> = {};
for (const [name, one] of Object.entries(made)) {
	let plan: PropPlan | undefined;
	Object.defineProperty(plans, name, {
		enumerable: true,
		get: () => (plan ??= planOf(one)),
	});
}
