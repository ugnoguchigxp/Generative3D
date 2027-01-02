/**
 * Props that were modelled in Blender (scripts/stage-props), as people on a stage have to do with them: how large they
 * are, where hands go, how they open. Numbers and names alone; ./index.ts draws them.
 *
 * Metres, the foot at y = 0. +z looks at those who watch, and whoever holds the thing stands on the side of -z, their
 * left hand on the side of +x. The size of the files and that hands are on what they show, test/modelled.test.ts looks at.
 */
import { type Choice, mended, type Values } from "../../algorithms/values";
import type { V } from "../../algorithms/vector";
import type {
	Page,
	Perch,
	PropPlan,
	Tabletop,
	Worn,
} from "../../play/registered";
import type { Bulk, CordEnd } from "../../player/drawn";
import { akhnai } from "./akhnai";
import { archimedes } from "./archimedes";
import { bees } from "./bees";
import { blankPlace } from "./blank-place";
import { booking } from "./booking";
import { falling } from "./falling";
import { fluffline } from "./fluffline";
import { games } from "./games";
import type { Holds } from "./handled";
import { kaitai } from "./kaitai";
import { oneDrop } from "./one-drop";
import { mendeleev } from "./mendeleev";
import { barking } from "./sheepdog";
import { bridges } from "./bridges";
import { desk } from "./desk";
import { dinosaurs } from "./dinosaurs";
import type { Rolls } from "./rolling";
import {
	drops,
	races,
	rests,
	holds,
	nears,
	plain,
	slides,
	slows,
	taped,
} from "./dials";
import {
	aMinute,
	anHour,
	drawn,
	drips,
	goesRound,
	halfAnHour,
	lands,
	leaves,
	moored,
	noMarks,
	orbits,
	released,
	sails,
	sand,
	seenFromTable,
	starts,
	swim,
	tableTurns,
	together,
} from "./earth";
import { cruises, descends, touches } from "./flights";
import {
	circles,
	falls,
	goesDark,
	pad,
	parts,
	popsOut,
	pressedIn,
	steady,
	strikes,
	swells,
	swings,
} from "./launches";
import {
	april,
	burn,
	eleven,
	marked,
	spread,
	oneOut,
	oneThenNone,
	summer,
	three,
	unmarked,
	winter,
} from "./wards";
import { road } from "./road";
import * as signs from "./signs";
import * as sky from "./sky";
import { planned } from "./planned";
import type { Plays } from "./playing";
import { motorTrial } from "./motor-trial";
import type { Pushed } from "./pushed";
import type { Runs } from "./running";
import { athens } from "./athens";
import { laches } from "./laches";
import { livery } from "./livery";
import { breathed } from "./breathed";
import { weighed } from "./weighed";
import { whichLight } from "./which-light";
import { socrates } from "./socrates";
import { darwin } from "./darwin";
import { darwinSeeds } from "./darwin-seeds";
import { asking } from "./asking";
import { blasts } from "./blasts";
import { faraday } from "./faraday";
import { hisashige } from "./hisashige";
import { karakuri } from "./karakuri";
import { turing } from "./turing";

export type Model = Pick<PropPlan, "version" | "means" | "can" | "alike"> & {
	/** What people read. */
	label: string;
	/** A file for each word that may stand there, called by the model's own name and that word; without it there is one. */
	of?: Choice & { name: string };
	/** The file for each word, if some of them share one and differ in how its parts go. */
	files?: Readonly<Record<string, string>>;
	/** Additional meshes that share the main file's origin and animated part names. */
	attachments?: readonly string[];
	/** Its file is plain, and it is painted as is asked for by these: ./livery.ts. */
	paints?: Values;
	/** Of the largest of them, shut. */
	size: V;
	/** Uniform scale for props that run on stage. Their parts and animation stay in the file's coordinates. */
	scale?: number;
	/** Where the left palm lies, and which way the thing is from there; the right one is across from it. */
	grip?: { palm: V; into: V };
	/** A display that folds over the keys. The fingertip stays on its free edge. */
	fold?: { at: V; most: number; edge: V };
	/** A lid that turns about the line along x through `at`, up to `most` radians; the left hand takes it at `edge`. */
	opens?: { at: V; most: number; edge: V; inside: V; room: V };
	/**
	 * What comes off by itself once it has been struck, all that is not the rest of it: to where it falls from where it was
	 * (`by`), turned so far about a line through `at`, and with a hop so high on the way. A thing may be in it (`inside`,
	 * `room`), which is seen then. It has been cut through over its middle.
	 */
	falls?: {
		at: V;
		about: V;
		most: number;
		by: V;
		hops: number;
		inside?: V;
		room?: V;
	};
	/** One goes along in it, so many metres a second and so far behind its middle, and parts of it move as it goes. */
	carries?: PropPlan["carries"];
	rolls?: Rolls;
	/** How it runs once it has come open by itself, by the word of `of`, or by none if there is but one file. */
	runs?: Readonly<Record<string, Runs>>;
	/** How its parts go once it has come open by itself, by the same. */
	plays?: Readonly<Record<string, Plays>>;
	/** Somebody can set it going with their hands (`open`), and need not wait for it to begin by itself (`comeOpen`). */
	pushed?: Pushed;
	/** All of it is among those parts, and it looks at whoever stands at its mark: one that is put before a wall looks into the room. */
	looksBack?: true;
	/** It is to be looked at from straight before it, so many metres over its middle: a picture on a board, or what stands there to be read like one. */
	straight?: number;
	/** What of it there is to be read, by the word of `of`; `any`: for each that has none of its own. */
	pages?: Readonly<Record<string, Page>>;
	/** What of it keeps the light from the ground, as it lies in its file, if that is not one roll. */
	bulks?: readonly Bulk[];
	/**
	 * A flame on it lights what is near once it has come open by itself: where that is, and its colour, as strong as it is on
	 * what is right before it (../../parts/shine.ts).
	 */
	shines?: { at: V; colour: V };
	/** It is up in the air, or has what it throws on the ground with it: it keeps no light from that. */
	aloft?: true;
	/** Metres that its middle is before where it is put: whoever stands there has it before them, all of it. */
	ahead?: number;
	/** It is as large as a car or larger, and there is no room in it: it is seen from outside of that. */
	solid?: true;
	/** Nobody stands in what it takes of the ground. */
	full?: true;
	/** It has its own foot under it, and stands as high as on a table. */
	raised?: true;
	/** It goes into the breast of what one wears: small and thin (src/play/pocketing.ts). */
	pocket?: true;
	/** Whoever has it in a hand can hold it up to somebody (`show`). */
	shown?: true;
	/** One can have it on. */
	wears?: Worn;
	/** Where in it the end of a nose is that it is on. */
	nose?: V;
	/** One hand has it, from above or from where the palm looks (`into`): where the palm lies on it, how thick it is there, and which way the fingers point, if not away from whoever takes it up. */
	held?: { palm: V; about: number; into?: V; along?: V };
	/** It goes into what is open for it: the end that goes first. */
	plunges?: V;
	/** It is open from above for such a thing: the middle of its edge. */
	hollow?: V;
	/** What the hand of whoever stands or sits before it does with it as it runs (`handle`), by what kind of it that is. */
	handled?: Readonly<Record<string, readonly Holds[]>>;
	/** One can talk into it on the telephone: where the ear is then. */
	talks?: V;
	/** One looks through it with one eye: where the eye is then. */
	peeps?: V;
	/** One breathes what is in it, at one's lips: the mouth of it, which is its upper end; the rest hangs from that. */
	breathes?: V;
	/** One draws something out of somebody's mouth with it: the end of it, which is ahead of the hand (`held.along`). */
	pulls?: V;
	/** The same of what is only held to their teeth (`treat`). */
	treats?: V;
	/** Nobody moves it, and another thing at the same mark lies on it. */
	bears?: Tabletop;
	/** Nobody moves it, and whoever stands at its mark can sit down on it. */
	seat?: Perch;
	/** A cord comes out of it, to the thing there that has a `plug`: where from, and which way. */
	cord?: CordEnd;
	plug?: CordEnd;
};

/**
 * The dark patches of the red moon where the shadow still is, as the shadow goes off it (scripts/stage-props/measuring.py,
 * sky.comesBack): each goes from the left as the edge passes over it. Where they are and half their width, of the moon's.
 */
const PATCHES = [
	[-0.34, 0.34, 0.26],
	[0.1, 0.42, 0.2],
	[0.36, 0.2, 0.19],
	[0.52, -0.06, 0.14],
	[-0.5, -0.06, 0.24],
	[-0.18, -0.46, 0.15],
] as const;
const patched = (leaving: boolean): Plays => {
	/** When the edge, `high` over the middle of the moon, is at `x`: it goes 1.12 m in the eight seconds from 0.8. */
	const over = (x: number, high: number) =>
		0.8 + (x - (1.3 - Math.sqrt(1.3 ** 2 - high ** 2)) + 0.56) * (8 / 1.12);
	return Object.fromEntries(
		PATCHES.map(([a, b, half], i) => {
			const [x, high, wide] = [a * 0.51, b * 0.51, half * 0.51];
			// Where the edge is furthest along over the patch, so that nothing of it is left on the bright side.
			const far = Math.abs(high) + 0.7 * wide;
			return [
				`leaves-maria-${i}`,
				{
					about: [x + wide, 0, 0] as V,
					keys: leaving
						? [
								{ at: 0 },
								{ at: over(x - wide, far), size: 1 },
								{ at: over(x + wide, far), size: [0, 1, 1] as V },
							]
						: [{ at: 0, seen: false }],
				},
			];
		}),
	);
};

/**
 * The rod that the board of the pendulum hangs by, drawn out of its stub of a centimetre (scripts/stage-props/pendulums.py)
 * to twenty metres up, past the ceiling of any room: what a model measures is no more than its board for that.
 */
const hungUp: Plays = {
	rod: { about: [0, 2.44, 0], keys: [{ at: 0, size: [1, 1756, 1] }] },
};

export const models = {
	...akhnai,
	...archimedes,
	...bees,
	...desk,
	...road,
	...falling,
	...fluffline,
	...games,
	...oneDrop,
	...mendeleev,
	...blankPlace,
	...booking,
	...weighed,
	...whichLight,
	...socrates,
	...laches,
	...athens,
	...karakuri,
	...hisashige,
	...darwin,
	...darwinSeeds,
	...faraday,
	...blasts,
	...asking,
	...turing,
	...breathed,
	...dinosaurs,
	...kaitai,
	bridges,
	casket: {
		version: 1,
		label: "飾り箱",
		means:
			"A casket on a stand of its own, with a cloth and a plate that says something of it: whoever opens it stands upright; nobody can carry it",
		can: ["open"],
		of: {
			name: "stuff",
			means: "what metal it is of, each made in a way of its own",
			usual: "gold",
			of: ["gold", "silver", "lead"],
		},
		size: [0.553, 0.833, 0.369],
		opens: {
			at: [0, 0.63, 0.147],
			most: 1.95,
			edge: [0.16, 0.638, -0.15],
			inside: [0, 0.446, 0],
			room: [0.42, 0.3, 0.24],
		},
		raised: true,
	},
	skull: {
		version: 1,
		label: "どくろ",
		means:
			"A skull with a letter rolled up in one eye; it looks at those who watch, whoever holds it",
		can: ["pickUp", "putDown"],
		size: [0.145, 0.209, 0.236],
		grip: { palm: [0.066, 0.115, -0.03], into: [-1, 0, 0] },
	},
	portrait: {
		version: 2,
		label: "絵姿",
		means:
			"A small painting in a frame, large enough for a face; whoever holds it shows it to those who watch",
		can: ["pickUp", "putDown"],
		of: {
			name: "shows",
			means: "whom it shows, and in what frame",
			usual: "lady",
			of: ["lady", "fool"],
		},
		straight: 0,
		size: [0.23, 0.29, 0.036],
		grip: { palm: [0.115, 0.12, 0], into: [-1, 0, 0] },
	},
	scales: {
		version: 1,
		label: "天秤の台",
		means:
			"Scales with a weight of one pound, and a knife, on a small table with a dark cloth, as in a court; nobody can take any of it",
		can: [],
		size: [0.606, 1.147, 0.487],
		raised: true,
	},
	bicycle: {
		version: 1,
		label: "自転車",
		means:
			"A bicycle on its stand, its chain come off, with a gas mask hung on its bar; nobody can ride it or take any of it",
		can: [],
		size: [1.54, 0.902, 0.622],
	},
	radiator: {
		version: 1,
		label: "暖房器とカップ",
		means:
			"A radiator with a mug on it that is chained and locked to its pipe; nobody can take any of it",
		can: [],
		size: [0.756, 0.866, 0.252],
	},
	teleprinter: {
		version: 1,
		label: "文字を送る機械",
		means:
			"A machine on a desk of its own that writes to somebody elsewhere, with a long paper out of it; whoever writes stands behind it",
		can: [],
		size: [0.6, 1.034, 0.516],
		raised: true,
	},
	smartphone: {
		version: 2,
		label: "スマートフォン",
		means:
			"A slim smartphone with a lit lock screen facing the audience and three cameras on the back",
		can: ["pickUp", "putDown"],
		size: [0.076, 0.154, 0.012],
		grip: { palm: [0.037, 0.02, 0], into: [-1, 0, 0] },
	},
	"flip-phone": {
		version: 1,
		label: "折りたたみ式ガラケー",
		means:
			"A berry-red flip phone with a small clock on the cover and a colour screen that folds over a silver keypad",
		can: ["pickUp", "putDown"],
		size: [0.049, 0.101, 0.021],
		grip: { palm: [0.0245, 0.044, -0.005], into: [-1, 0, 0] },
		fold: {
			at: [0, 0.095, 0],
			most: (-160 * Math.PI) / 180,
			edge: [-0.021, 0.008, 0.005],
		},
	},
	"first-iphone": {
		version: 2,
		label: "初代iPhone（2007年）",
		means:
			"The first iPhone with a round Home button, a silver back and the home screen shown at its unveiling",
		can: ["pickUp", "putDown"],
		size: [0.061, 0.115, 0.012],
		grip: { palm: [0.03, 0.01, 0], into: [-1, 0, 0] },
	},
	"brick-phone": {
		version: 1,
		label: "初期の大型携帯電話",
		means:
			"An early cellular phone with a long antenna, a small red display and a large battery on the back",
		can: ["pickUp", "putDown"],
		size: [0.058, 0.355, 0.074],
		grip: { palm: [0.028, 0.104, 0], into: [-1, 0, 0] },
	},
	"rotary-phone": {
		version: 2,
		label: "黒電話",
		means:
			"A black desk telephone with a sloping rotary dial, a handset on its cradle and a cord looping down to the left",
		can: [],
		size: [0.257, 0.152, 0.19],
		straight: 0.12,
	},
	"red-payphone": {
		version: 2,
		label: "赤い公衆電話",
		means:
			"A red counter-top payphone with a rotary dial, a ten-yen coin slot and a coin return",
		can: [],
		size: [0.264, 0.296, 0.183],
		straight: 0.12,
	},
	payphone: {
		version: 2,
		label: "緑の公衆電話",
		means:
			"A green payphone with its handset hanging on the left, two coin slots, a telephone card slot and a keypad",
		can: [],
		size: [0.258, 0.316, 0.224],
		straight: 0.12,
	},
	podium: {
		version: 1,
		label: "解答台",
		means:
			"A stand to answer questions behind, as in a game before people, with a lamp on its lid and a hollow under it in which something may lie: whoever opens it stands upright; nobody can carry it",
		can: ["open"],
		of: {
			name: "sign",
			means: "which sign is on its front, each with a colour of its own",
			usual: "ring",
			of: ["ring", "wedge"],
		},
		size: [0.5, 0.796, 0.322],
		opens: {
			at: [0, 0.63, 0.152],
			most: 1.95,
			edge: [0.16, 0.638, -0.155],
			inside: [0, 0.446, 0],
			room: [0.42, 0.3, 0.24],
		},
		raised: true,
	},
	"winding-key": {
		version: 1,
		label: "ぜんまいの鍵",
		means:
			"A key to wind up clockwork with, as large as a face; whoever holds it shows it to those who watch",
		can: ["pickUp", "putDown"],
		size: [0.272, 0.272, 0.056],
		grip: { palm: [0.137, 0.196, 0], into: [-1, 0, 0] },
	},
	bay: {
		version: 1,
		label: "湾の模型",
		means:
			"A bay as a model on a stand, tilted towards those who watch: a tower, a hill and a lighthouse on its shore, a grey ship, and three rods from the shore that say where the ship is; nobody can carry it, nor stand where it is",
		can: [],
		of: {
			name: "lines",
			means:
				"whether the three rods meet at the ship, or each says something else",
			usual: "meets",
			of: ["meets", "apart"],
		},
		size: [1.56, 1.3, 1],
	},
	jetliner: {
		version: 2,
		label: "旅客機",
		means:
			"A large airliner with four engines and an upper deck that comes towards those who watch, over a piece of its runway, larger than a car: for a stage out of doors; nobody can carry it, nor stand where it is",
		can: [],
		of: {
			name: "does",
			means:
				"whether it is still in the air with its wheels out, or has touched the ground",
			usual: "flies",
			of: ["flies", "lands"],
		},
		paints: livery,
		size: [5.21, 2.4, 5.605],
	},
	airliner: {
		version: 1,
		label: "空の旅客機",
		means:
			"The same airliner alone, with nothing under it, for `middle` of the stage `flight`, where it flies; nobody can carry it, nor stand where it is",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"whether it is high up with its wheels in (cruises), on its way down with them out (descends), or comes down onto the runway there, which its wheels touch as it comes open (touches)",
			usual: "cruises",
			of: ["cruises", "descends", "touches"],
		},
		files: { cruises: "airliner", descends: "airliner", touches: "airliner" },
		plays: { cruises, descends, touches },
		aloft: true,
		paints: livery,
		size: [4.496, 1.262, 4.955],
	},
	sheepdog: {
		version: 3,
		label: "毛だらけの患者",
		means:
			"A long-haired retriever sits on a low steel examination table, with a bandage on one foreleg and an Elizabethan collar. It barks at `comeOpen`. The table stands on the floor; nobody can carry it, nor stand where it is",
		can: ["comeOpen"],
		plays: { "": barking },
		size: [0.8, 1.35, 1.38],
	},
	stovecat: {
		version: 1,
		label: "ストーブと猫",
		means:
			"An iron stove with its pipe, and a cat that sits on it, leaps from it because it is hot, stays on a stool and turns its back on it when it has long been cold, or sleeps on it then; nobody can carry it, nor stand where it is",
		can: [],
		of: {
			name: "does",
			means:
				"whether the cat sits on the hot stove, leaps from it, shuns it when it is cold, or sleeps on it when it is cold",
			usual: "sits",
			of: ["sits", "leaps", "shuns", "rests"],
		},
		size: [1.335, 1.665, 0.95],
	},
	calculator: {
		version: 2,
		label: "電卓",
		means:
			"A pocket calculator with large keys and a pale window for its figures, leaning back towards whoever has it in both hands, who looks down at it: those who watch read it from behind them",
		can: ["pickUp", "putDown"],
		size: [0.168, 0.153, 0.223],
		grip: { palm: [0.081, 0.07, 0.03], into: [-1, 0, 0] },
	},
	"hand-horn": {
		version: 1,
		label: "手押しの警笛",
		means:
			"A fog horn to be pumped by hand, no larger than a jug, for a ship that has lost its own; whoever holds it shows it to those who watch",
		can: ["pickUp", "putDown"],
		size: [0.29, 0.279, 0.164],
		grip: { palm: [0.036, 0.09, 0], into: [-1, 0, 0] },
	},
	airspeed: {
		version: 2,
		label: "速度計",
		means:
			"The round dial that shows how fast an aeroplane flies, a little larger than it is, with four marks that slide on its rim, the one for the last of the way red: it is put at `captains-dial` or `first-officers-dial` of `cockpit`, on the panel, and looks at whoever flies",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"what is seen on it once it comes open: its marks are pushed from where they are of no use to the speeds for a landing (slides), or are there already, and its hand comes down towards them (slows), stays a little over the red one (holds), falls under that at a blow and gets back to it after some seconds (drops), or comes down to nothing on the runway (rests)",
			usual: "holds",
			of: ["slides", "slows", "holds", "drops", "rests"],
		},
		files: {
			slides: "airspeed",
			slows: "airspeed",
			holds: "airspeed",
			rests: "airspeed",
			drops: "airspeed",
		},
		size: [0.264, 0.264, 0.124],
		looksBack: true,
		plays: { slides, slows, holds, drops, rests },
	},
	speedcard: {
		version: 1,
		label: "速さのカード",
		means:
			"A small card in a stand, to be read: how many pounds an aeroplane weighs, and under that the four speeds that the marks of `airspeed` are set to, the last one in a red frame; it is put at `card-stand` of `cockpit` and looks at whoever flies",
		can: [],
		size: [0.128, 0.156, 0.066],
	},
	deskclock: {
		version: 2,
		label: "置き時計",
		means:
			"A round clock for a desk that looks at whoever sits there, as large as a face and like the dial `airspeed`, whose red mark is a strip of red tape on this one's rim, at three",
		can: ["pickUp", "putDown", "comeOpen"],
		of: {
			name: "does",
			means:
				"what is seen on it once it comes open: nothing, it is just past two (plain); its hands run from two to past four (races); a strip of tape comes to be on it, in the morning (taped); or it has that, and its hands run up to three (nears)",
			usual: "plain",
			of: ["plain", "races", "taped", "nears"],
		},
		files: {
			plain: "deskclock",
			races: "deskclock",
			taped: "deskclock",
			nears: "deskclock",
		},
		size: [0.232, 0.232, 0.058],
		grip: { palm: [0.1, 0.116, 0], into: [-1, 0, 0] },
		looksBack: true,
		plays: { plain, races, taped, nears },
	},
	goatcart: {
		version: 3,
		label: "ヤギの車",
		means:
			"The open wagon of the god of thunder, drawn by two goats towards those who watch: whoever is at its mark and whoever is beside them stand in it, side by side; for a stage out of doors; nobody can carry it. Whoever walks from its mark goes along in it at a gallop, and with them whoever walks `beside` them: for a stage with a long way",
		can: [],
		size: [2.642, 1.466, 3.034],
		carries: { speed: 3.4, ahead: 0.65 },
		bulks: [
			{ from: [-0.22, 0.36, -0.7], to: [1.18, 0.36, -0.7], round: 0.36 },
			{ from: [0.02, 0.62, 0.5], to: [0.02, 0.62, 1.3], round: 0.22 },
			{ from: [0.94, 0.62, 0.5], to: [0.94, 0.62, 1.3], round: 0.22 },
		],
		rolls: {
			wheels: { axle: [0.48, 0.512, -0.74], round: 0.512 },
			team: {
				at: [
					[0.02, 0, 0.55],
					[0.94, 0, 0.55],
				],
				yoke: [0.48, 1.055, 1.165],
				pole: [0.48, 0.3, -0.1],
			},
		},
	},
	launchscreen: {
		version: 2,
		label: "打ち上げを映す大画面",
		means:
			"The large screen of a control room, on which those who built a small rocket see it fly; what it shows happens once it has come open, and till then the rocket climbs; it stands on the floor before a wall, by-the-window, and looks into the room; nobody can carry it, nor stand where it is",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"what is seen on it once it comes open: its engine stops and it falls beside its island (falls), its upper stage swings about more and more (swings), the picture goes black (goes-dark), its engine stops and the lower stage runs into the upper one (strikes), its engine stops and after five seconds the stages part as they should (parts), its upper stage goes round the Earth (circles)",
			usual: "falls",
			of: ["falls", "swings", "goes-dark", "strikes", "parts", "circles"],
		},
		files: {
			falls: "launchscreen-day",
			swings: "launchscreen-space",
			"goes-dark": "launchscreen-space",
			strikes: "launchscreen-space",
			parts: "launchscreen-space",
			circles: "launchscreen-space",
		},
		size: [3.27, 2.34, 0.74],
		looksBack: true,
		plays: {
			falls,
			swings,
			"goes-dark": goesDark,
			strikes,
			parts,
			circles,
		},
	},
	rocketpad: {
		version: 1,
		label: "発射台のロケット",
		means:
			"A small white rocket on its stand on an island, as high as a house, with the tower that held it: once it has come open its engine burns, smoke rolls out, and it goes up out of the picture; for a stage out of doors, further back; nobody can carry it, nor stand where it is",
		can: ["comeOpen"],
		size: [5, 9.65, 4.4],
		plays: { "": pad },
	},
	rocketbody: {
		version: 3,
		label: "ロケットの胴体",
		means:
			"The lower stage of a small rocket, longer than a car, that lies on its cradle, for the hold of an aeroplane: it lies a step behind its mark, so that at by-the-window it stands clear of the wall; nobody can carry it",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"what becomes of it once it comes open: it is pressed in by the air in three blows like an empty can (pressed); or it is so already, and pops out again in three (pops), with somebody's legs out of its open end until five seconds before that",
			usual: "pressed",
			of: ["pressed", "pops"],
		},
		files: { pressed: "rocketbody", pops: "rocketbody" },
		size: [6.2, 1.98, 1.76],
		ahead: -0.88,
		solid: true,
		plays: { pressed: pressedIn, pops: popsOut },
	},
	tankcap: {
		version: 1,
		label: "空気の管のふた",
		means:
			"What is on the end of a rocket's tank, inside it: the pipe by which air gets in, shut by a cap with nuts round it, as low as the knees of whoever stands there; with a wrench one can mend it, that is turn its nuts; nobody can carry it",
		can: [],
		size: [1.05, 0.54, 0.46],
	},
	fuelpipe: {
		version: 1,
		label: "燃料の管",
		means:
			"Two ends of a thin pipe that a nut holds together, for a table and to be seen from near",
		can: ["pickUp", "putDown"],
		of: {
			name: "nut",
			means:
				"whether its nut is of aluminium that the sea has eaten and has cracked, or a new one of steel",
			usual: "cracked",
			of: ["cracked", "sound"],
		},
		size: [0.36, 0.106, 0.1],
		grip: { palm: [0.18, 0.055, 0], into: [-1, 0, 0] },
	},
	slosh: {
		version: 1,
		label: "中の見えるタンク",
		means:
			"A tank cut open, that hangs on a stand as high as a table: once it has come open what is in it swings from side to side; nobody can carry it",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"whether what is in it swings more and more and has all of it swing (swells), or plates in it keep it steady (steady)",
			usual: "swells",
			of: ["swells", "steady"],
		},
		files: { swells: "slosh", steady: "slosh" },
		size: [1.05, 2.08, 0.56],
		raised: true,
		plays: { swells, steady },
	},
	wreck: {
		version: 2,
		label: "ロケットの残骸",
		means:
			"What was left of a small rocket that came down: its engine, torn pieces of its skin and half of a ring, on the ground; nobody can carry it, nor stand where it is",
		can: [],
		size: [5.5, 0.78, 2.95],
	},
	dynamo: {
		version: 2,
		label: "火花の出るモーター",
		means:
			"An early electric motor on a bench, with brushes that grind on its ring; once it has come open it runs and throws sparks",
		can: ["comeOpen"],
		size: [1.06, 1.45, 0.56],
		raised: true,
		runs: {
			"": {
				at: [0, 0.97, 0],
				turns: 0.9,
				grinds: {
					brushes: [
						[-0.052, 0.982, 0.138],
						[0.052, 0.982, 0.138],
					],
					down: 0.765,
				},
			},
		},
	},
	fieldmotor: {
		version: 2,
		label: "磁石の力が回るモーター",
		means:
			"A motor whose four coils pull in turn, so that the iron in their middle runs after them and nothing touches it; it runs once it has come open",
		can: ["comeOpen"],
		of: {
			name: "looks",
			means:
				"whether it is imagined (dream), imagined in reverse (back), iron and copper (steel), small and on a bench (small), or wired for a reversal test (trial)",
			usual: "steel",
			of: ["dream", "back", "steel", "small", "trial"],
		},
		size: [1.2, 1.38, 0.42],
		plays: { trial: motorTrial },
		runs: {
			dream: {
				at: [0, 0.78, 0],
				turns: 0.4,
				after: { lit: 4, by: 0.09 },
			},
			back: {
				at: [0, 0.78, 0],
				turns: -0.4,
				after: { lit: 4, by: 0.09 },
			},
			steel: { at: [0, 0.78, 0], turns: 0.9 },
			small: { at: [0, 1.09, 0], turns: 1.1 },
		},
	},
	motorsketch: {
		version: 1,
		label: "モーターの図",
		means:
			"The lines of a fieldmotor on a large sheet, on an easel; nobody can carry it",
		can: [],
		size: [1.22, 1.82, 0.63],
	},
	sandsketch: {
		version: 2,
		label: "砂に描いた図",
		means:
			"The same lines, drawn on the ground with a stick, as large as a table",
		can: [],
		size: [1.48, 0.031, 1.48],
	},
	rocketapart: {
		version: 1,
		label: "ばらしたロケット",
		means:
			"The lower stage of a small rocket, taken apart on the sand under two palms: its skin on a cradle, its black ring, its engine on a stand and its small parts in a row; for a stage out of doors, further back; nobody can carry it, nor stand where it is",
		can: [],
		size: [8, 3.64, 3.66],
		ahead: -2.27,
		solid: true,
	},
	feast: {
		version: 2,
		label: "ごちそうの食卓",
		means:
			"A low table, three metres wide, with a whole roasted ox on it and eight salmon, and three casks of mead on the floor before it, all as large as they are, or what is left when all of it has been eaten; it reaches two metres towards those who watch from whoever stands behind it, and nobody can take any of it",
		can: [],
		of: {
			name: "left",
			means: "whether all of it is still there, or only bones and empty casks",
			usual: "all",
			of: ["all", "bones"],
		},
		size: [2.95, 1.367, 2.2],
		ahead: 0.92,
		bulks: [
			{ from: [-0.9, 0.9, 0.25], to: [0.4, 0.9, 0.25], round: 0.42 },
			{ from: [-1.2, 0.28, 0.5], to: [1.2, 0.28, 0.5], round: 0.28 },
			{ from: [-0.98, 0.28, 1.48], to: [-0.98, 0.44, 1.48], round: 0.28 },
			{ from: [0, 0.28, 1.48], to: [0, 0.44, 1.48], round: 0.28 },
			{ from: [0.98, 0.28, 1.48], to: [0.98, 0.44, 1.48], round: 0.28 },
		],
		raised: true,
	},
	necklace: {
		version: 3,
		label: "首飾り",
		means:
			"A broad collar of gold with stones and drops of amber, fit for a goddess; whoever holds it shows it to those who watch, and one can have it on round the neck",
		can: ["pickUp", "putDown"],
		size: [0.284, 0.316, 0.038],
		grip: { palm: [0.082, 0.284, 0], into: [-1, 0, 0] },
		wears: "neck",
	},
	serpent: {
		version: 1,
		label: "大蛇の首",
		means:
			"One of the eight heads of a huge serpent, come through a gate in a fence to a cask of its own; it drinks, has drunk and sleeps, or has been cut off, without blood. As high as a grown person, and nobody can stand right behind it",
		can: [],
		of: {
			name: "does",
			means:
				"whether it drinks, its eyes open, sleeps beside the empty cask, or has been slain there",
			usual: "drinks",
			of: ["drinks", "sleeps", "slain"],
		},
		size: [1.56, 1.392, 1.66],
	},
	neck: {
		version: 2,
		label: "寝ている首",
		means:
			"One of the heads of a huge serpent, asleep across the way beside its empty cask. Struck by a blade, it takes a moment: in a later beat it is had to comeOpen, and the head comes off, without blood",
		can: ["comeOpen"],
		size: [1.86, 0.54, 1.06],
		falls: {
			at: [-0.32, 0.14, 0.06],
			about: [1, 0, 0],
			most: 1.25,
			// Well clear of the cut: from along the neck a head that stays by it looks as if it were still on.
			by: [-0.5, 0.105, 0.36],
			hops: 0.16,
		},
	},
	tail: {
		version: 2,
		label: "大蛇の尾",
		means:
			"The end of a huge serpent's tail across the way, with small cedars on it. Struck by a blade, it takes a moment: in a later beat it is had to comeOpen, and its tip comes off; a sword that lies in it sticks out then",
		can: ["comeOpen"],
		size: [1.9, 0.64, 0.51],
		falls: {
			at: [-0.42, 0.15, 0.01],
			about: [0, 1, 0],
			most: -1.15,
			by: [-0.46, 0, 0.16],
			hops: 0.26,
			inside: [0.05, 0.165, 0],
			room: [0.92, 0.15, 0.18],
		},
	},
	housefly: {
		version: 1,
		label: "ハエ",
		means: "A housefly that sits on a table; nobody can take it",
		can: [],
		size: [0.012, 0.007, 0.015],
	},
	comb: {
		version: 1,
		label: "くし",
		means:
			"A small comb with an arched back and a blossom on it, of the colours of a girl's kimono; whoever holds it shows it to those who watch, and one can have it in their hair",
		can: ["pickUp", "putDown"],
		size: [0.172, 0.112, 0.022],
		grip: { palm: [0.085, 0.066, 0], into: [-1, 0, 0] },
		wears: "hair",
	},
	chopsticks: {
		version: 3,
		label: "箸",
		means:
			"A pair of lacquered chopsticks; they float, and may come down a river",
		can: ["pickUp", "putDown", "drift"],
		size: [0.262, 0.02, 0.056],
		grip: { palm: [0.118, 0.009, 0], into: [-1, 0, 0] },
		// Two thin sticks keep no light from anything: one roll about both would have water draw an edge round open water.
		bulks: [],
	},
	candles: {
		version: 1,
		label: "百本のろうそく",
		means:
			"A hundred lit candles on ten wooden steps, each of which stands for one person, some of which go out by themselves: they stand on the floor, for a dark room; nobody can carry them, nor stand where they are",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"how many go out once they come open: 1 (one-out), 1 and then, all being lit again at 13 seconds, none (one-then-none), 11 (eleven), 3 (three), 5 and then 3 and then 2, all being lit again between, at 4 and at 8 seconds (winter), 18 (april), 18 as it begins and then 2 and then 1, all being lit again at 3.6 and at 7 seconds (summer), or not one (burn)",
			usual: "burn",
			of: [
				"burn",
				"one-out",
				"one-then-none",
				"eleven",
				"three",
				"winter",
				"april",
				"summer",
			],
		},
		files: {
			burn: "candles",
			"one-out": "candles",
			"one-then-none": "candles",
			eleven: "candles",
			three: "candles",
			winter: "candles",
			april: "candles",
			summer: "candles",
		},
		plays: {
			burn,
			"one-out": oneOut,
			"one-then-none": oneThenNone,
			eleven,
			three,
			winter,
			april,
			summer,
		},
		size: [0.796, 0.85, 0.632],
	},
	handrail: {
		version: 1,
		label: "手すりと手の跡",
		means:
			"A broad rail along the boards of a wall, 4.8 metres long, on which marks of a hand may come to be seen by themselves: it goes to the wall that whoever is at `by-the-window` of a room looks at; nobody can carry it",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"whether there is nothing on it (clean), or seven marks come on it one after the other, from its middle to the left as those see it who watch, as fast as a hand goes along it (`trail-hand`) of whoever walks slowly from there to the door (marked)",
			usual: "clean",
			of: ["clean", "marked"],
		},
		files: { clean: "handrail", marked: "handrail" },
		plays: { clean: unmarked(7), marked: marked(7) },
		size: [4.8, 1.06, 0.24],
	},
	wardrows: {
		version: 1,
		label: "寝台の並ぶ病棟",
		means:
			"Twelve made beds of a hospital in two rows, six along the back wall and six before those who watch, their feet to an aisle 4 metres wide in which people walk and stand: it goes to `floor-middle` of a room that is 11 metres wide and 8.4 deep; marks of a hand may come to be seen on the feet of the far row; nobody lies in them, sits on them or carries them",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"whether there is nothing on them (clean), or a hand leaves its mark on one bed after the other, from the left as those see it who watch (marked)",
			usual: "clean",
			of: ["clean", "marked"],
		},
		files: { clean: "wardrows", marked: "wardrows" },
		plays: { clean: unmarked(6), marked: spread(6) },
		size: [8.5, 1.12, 8.21],
	},
	handbell: {
		version: 2,
		label: "小さな鐘",
		means:
			"A small brass bell with a wooden handle, to be rung by hand; one can carry it and put it down",
		can: ["pickUp", "putDown"],
		size: [0.092, 0.168, 0.092],
		held: { palm: [-0.013, 0.125, 0], into: [1, 0, 0], about: 0.026 },
	},
	twopots: {
		version: 1,
		label: "二つの植木鉢",
		means:
			"Two flowers in pots on one small board, for the top of a table: the left one, as those see it who watch, stands up in dark wet earth, and the right one hangs over its pot in pale, dry, cracked earth; nobody can carry it",
		can: [],
		size: [0.5, 0.382, 0.231],
	},
	stonetower: {
		version: 1,
		label: "塔と石",
		means:
			"A tower as high as a house, with a stone on the edge of its top that falls once it has come open, for two seconds; it stands on a round of grass, for a stage out of doors, further back; nobody can carry it, nor stand where it is",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"what goes while the stone falls: nothing, and it lands at the foot of the tower (stands); the tower with its ground, which shoots off to the right, leaves the stone alone, and comes back after nine seconds (rushes-off); or all of them together, slowly from the left to the right, and it lands at the foot of the tower (moves-along)",
			usual: "stands",
			of: ["stands", "rushes-off", "moves-along"],
		},
		files: {
			stands: "stonetower",
			"rushes-off": "stonetower",
			"moves-along": "stonetower",
		},
		attachments: ["stonetower-drop"],
		plays: {
			stands: lands,
			"rushes-off": leaves,
			"moves-along": together,
		},
		aloft: true,
		size: [3.96, 8.94, 3.96],
	},
	cabinwindow: {
		version: 1,
		label: "船室の窓",
		means:
			"A piece of the side of a wooden ship from within, with a window whose two shutters are shut, and open as it comes open, or as somebody who is by-the-window pulls them open with both hands (`open`); behind them are the shore and the water; it is put by-the-window in a room with one small window, which it hides, and looks into the room; nobody can carry it",
		can: ["comeOpen", "open"],
		of: {
			name: "does",
			means:
				"what the shore does: it stays where it is, for the ship lies in the harbour (moored), or it goes by to the left, for the ship sails (sails)",
			usual: "moored",
			of: ["moored", "sails"],
		},
		files: { moored: "cabinwindow", sails: "cabinwindow" },
		looksBack: true,
		plays: { moored, sails },
		pushed: {
			hands: {
				left: { palm: [0.06, 1.28, -0.09], into: [0, 0, 1], along: [0, 1, 0] },
				right: {
					palm: [-0.06, 1.28, -0.09],
					into: [0, 0, 1],
					along: [0, 1, 0],
				},
			},
			by: [0, 0, -0.14],
		},
		size: [2.4, 2.1, 0.35],
	},
	dripper: {
		version: 1,
		label: "しずくの瓶",
		means:
			"Two bottles on a small stand, for a table and to be seen from near: once it has come open, drop after drop falls from the upper one into the narrow neck of the one under it",
		can: ["pickUp", "putDown", "comeOpen"],
		size: [0.24, 0.49, 0.16],
		grip: { palm: [0.12, 0.012, 0], into: [-1, 0, 0] },
		plays: { "": drips },
	},
	fishtub: {
		version: 1,
		label: "魚の桶",
		means:
			"A wooden tub full of water in which three fishes swim round once it has come open; it stands on the floor and is looked into from above; nobody can carry it",
		can: ["comeOpen"],
		size: [0.67, 0.34, 0.67],
		plays: { "": swim },
	},
	oldbook: {
		version: 1,
		label: "図のある古い本",
		means:
			"A large old book that lies open on a table, with a drawing of rings about the sun, to be looked at from above and near",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"whether the Earth and the others on the rings stay where they are drawn (drawn), or go round the sun once it has come open (orbits)",
			usual: "drawn",
			of: ["drawn", "orbits"],
		},
		files: { drawn: "oldbook", orbits: "oldbook" },
		plays: { drawn, orbits },
		size: [0.494, 0.052, 0.352],
	},
	pendulum: {
		version: 2,
		label: "振り子",
		means:
			"A brass ball on two metres of wire under the ceiling, for a room 2.45 metres high whose ceiling is flat; it swings from the left to the right once it has come open; whoever is at its mark stands behind it, and, where a thread holds it (starts), can let it go (`open`): crouching, with both hands, they move the candle that burns there under the thread, which is burned through two seconds and a half later; a shot from near is of the ball; nobody can carry it",
		can: ["comeOpen", "open"],
		of: {
			name: "does",
			means:
				"how it swings: over a bare floor (no-marks); or let go as the thread that holds it aside is burned through, along a line on the floor and close by a pin (starts)",
			usual: "no-marks",
			of: ["no-marks", "starts"],
		},
		files: { "no-marks": "pendulum", starts: "pendulum" },
		plays: {
			"no-marks": { ...noMarks, ...hungUp },
			starts: { ...starts, ...hungUp },
		},
		pushed: {
			hands: {
				left: {
					palm: [0.637, 0.08, -0.09],
					into: [-1, 0, 0],
					along: [0, -0.35, 0.94],
				},
				right: {
					palm: [0.583, 0.08, -0.09],
					into: [1, 0, 0],
					along: [0, -0.35, 0.94],
				},
			},
			by: [-0.11, 0, 0.09],
			with: "fire",
		},
		aloft: true,
		size: [1.55, 2.45, 0.34],
		pages: { any: { from: 0, to: 0.74, wide: 0.9 } },
	},
	pendulumtip: {
		version: 2,
		label: "振り子の先",
		means:
			"The end of the prop pendulum, twice as large as it is, as whoever is at the pin beside it sees it: for a shot of it alone from near (close) that does not say from where; the ball comes to the pin from behind and goes back, along a line on the floor; it takes a metre and a half behind it, and there is no wire above the picture; nobody can carry it",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"how long it swings once it has come open: a minute, in which its point comes to be a hair to the left of the pin (a-minute); or half an hour in nine seconds, in which it gets further and further from it, for all to see (half-an-hour)",
			usual: "a-minute",
			of: ["a-minute", "half-an-hour"],
		},
		files: { "a-minute": "pendulumtip", "half-an-hour": "pendulumtip" },
		plays: { "a-minute": aMinute, "half-an-hour": halfAnHour },
		aloft: true,
		size: [0.28, 1.3, 2.38],
		straight: 0.3,
		pages: { any: { from: 0.36, to: 0.84, wide: 0.4 } },
	},
	sandring: {
		version: 1,
		label: "輪と砂",
		means:
			"A piece of the ring of the prop greatpendulum, with nine heaps of sand and the ball that comes to it, for a shot from near (close) in a scene of its own: there is no wire above the picture; three seconds after it has come open the ball gets to the middle heap, knocks it down and goes back; nobody can carry it",
		can: ["comeOpen"],
		plays: { "": sand },
		size: [1.5, 0.99, 0.35],
	},
	turntable: {
		version: 3,
		label: "回る台の振り子",
		means:
			"A small pendulum on a round table, with lines drawn under it and somebody of wood who watches it; it swings from the left to the right until it comes open; it stands on the floor; whoever is at its mark stands behind it, and can give the table a turn with both hands (`open`, for turns alone); nobody can carry it",
		can: ["comeOpen", "open"],
		of: {
			name: "does",
			means:
				"what goes round once it has come open, slowly, for a minute and a half: the table, with what it hangs from and who stands on it, while it swings on as it did (turns); or, for a shot from near, as it looks to whoever stands on the table: that stays, and the way in which it swings goes round (seen-from-it)",
			usual: "turns",
			of: ["turns", "seen-from-it"],
		},
		files: { turns: "turntable", "seen-from-it": "turntable" },
		plays: { turns: tableTurns, "seen-from-it": seenFromTable },
		pushed: {
			hands: {
				left: {
					palm: [0.2, 0.788, -0.325],
					into: [0, -1, 0],
					along: [-0.2, 0, 1],
				},
				right: {
					palm: [-0.2, 0.788, -0.325],
					into: [0, -1, 0],
					along: [0.2, 0, 1],
				},
			},
			spin: -4,
		},
		size: [0.84, 1.392, 0.84],
		pages: { any: { from: 0.7, to: 1.4, wide: 0.84 } },
	},
	greatpendulum: {
		version: 1,
		label: "大広間の振り子",
		means:
			"A heavy brass ball on a wire that goes up out of sight, over a ring of wood four metres wide with sand on it, for the middle of a great hall; nobody can carry it, nor stand where it is",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"what is seen once it comes open: it is let go as the thread that holds it aside is burned through, and swings slowly, sixteen seconds to and fro (released); it swings so an hour later, over other sand (an-hour); or three and a half hours go by in eleven seconds, in which it knocks one heap of sand down after the other: with a shot whose how is round it is the hall that goes round (goes-round)",
			usual: "released",
			of: ["released", "an-hour", "goes-round"],
		},
		files: {
			released: "greatpendulum",
			"an-hour": "greatpendulum",
			"goes-round": "greatpendulum",
		},
		plays: { released, "an-hour": anHour, "goes-round": goesRound },
		bulks: [
			{ from: [-1.35, 0.13, 1.35], to: [1.35, 0.13, 1.35], round: 0.13 },
			{ from: [-1.35, 0.13, -1.35], to: [1.35, 0.13, -1.35], round: 0.13 },
			{ from: [1.88, 0.13, -0.8], to: [1.88, 0.13, 0.8], round: 0.13 },
			{ from: [-1.88, 0.13, -0.8], to: [-1.88, 0.13, 0.8], round: 0.13 },
		],
		full: true,
		size: [4.39, 4.9, 4],
	},
	rosetta: {
		version: 1,
		label: "ロゼッタストーン",
		means:
			"The stone of Rosetta as large as it is, upright on two beams, with its three kinds of writing: fourteen lines of pictures, thirty-two in a quick hand and fifty-four of Greek; it stands on the floor; nobody can carry it",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"whether the stone alone is there (alone); a sheet of paper lies on it (papered); that sheet is taken off once it has come open, from the right to the left within four seconds, and shows what was printed on it, the wrong way round (printed); or the rings of the king's name light on the stone (names)",
			usual: "alone",
			of: ["alone", "papered", "printed", "names"],
		},
		files: {
			alone: "rosetta",
			papered: "rosetta",
			printed: "rosetta",
			names: "rosetta",
		},
		plays: {
			alone: signs.bare,
			papered: signs.covers,
			printed: signs.peeled,
			names: signs.namesLight,
		},
		size: [0.801, 1.201, 0.66],
		straight: 0.1,
		// (The rings are among the pictures at its top; of the others it is the Greek at its foot that is read.)
		pages: {
			names: { from: 0.86, to: 1.2, wide: 0.8 },
			any: { from: 0.1, to: 0.52, wide: 0.8 },
		},
	},
	obelisk: {
		version: 1,
		label: "二つの輪のある石柱",
		means:
			"An obelisk of rose granite as high as a house, with signs under each other down its face, among them the two rings of a king and a queen, and lines of Greek on its foot; for a stage out of doors, further back; nobody can carry it, nor stand where it is",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"whether its two rings stay dark (rings-dark) or light one after the other once it has come open (rings-light)",
			usual: "rings-dark",
			of: ["rings-dark", "rings-light"],
		},
		files: { "rings-dark": "obelisk", "rings-light": "obelisk" },
		plays: { "rings-dark": signs.unlitRings, "rings-light": signs.ringsLight },
		size: [2.1, 8.82, 2.1],
		straight: 0,
		pages: { any: { from: 3.4, to: 7.45, wide: 0.7 } },
	},
	namerings: {
		version: 1,
		label: "二つの名前の板",
		means:
			"A board on feet for two rings of old Egyptian signs, one over the other: above the name of Ptolemy, below that of Cleopatra; letters come under the signs as they are read; it stands on the floor; nobody can carry it",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"which rings are there, and what is read once it has come open: the upper one alone, and nothing read (unread); the lower one alone, and a pointer goes from picture to picture of it, nine in nine seconds (pictures); the upper one alone, and of it P and T, and then M and I (four-read); from here on both, the pictures of the lower one numbered from 1 to 9: the O and L and S that are left of the upper one, two seconds apart, and still nothing of the lower one (first-name); with that known, and P and O and L in one colour each, what is left of the lower name while it is talked over, the last of it 45 seconds later (all-read); or all of both names, from the start (both-read)",
			usual: "unread",
			of: [
				"unread",
				"pictures",
				"four-read",
				"first-name",
				"all-read",
				"both-read",
			],
		},
		files: {
			unread: "namerings",
			pictures: "namerings",
			"four-read": "namerings",
			"first-name": "namerings",
			"all-read": "namerings",
			"both-read": "namerings",
		},
		plays: {
			unread: signs.blank,
			pictures: signs.pictures,
			"four-read": signs.fourRead,
			"first-name": signs.firstName,
			"all-read": signs.filled,
			"both-read": signs.bothRead,
		},
		size: [2.21, 1.935, 0.46],
		straight: 0.35,
		pages: { any: { from: 0.88, to: 1.76, wide: 1.85 } },
	},
	kingring: {
		version: 1,
		label: "ラムセスの輪",
		means:
			"A board on feet with one ring of four large signs, the name of Ramses, a king of far older days: the sun, three skins, and twice a folded cloth; letters come under the signs as they are read; it stands on the floor; nobody can carry it",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"what is read once it has come open: nothing (unread); the two S at its end (two-read); with those known, RA at half a second, M after that, and then all of the ring lights (king-read); the same while it is talked over, the two S at 4 seconds and the rest 45 seconds later (talked-over); or all of it from its first sign to its last within three seconds, and then the ring lights (whole-name)",
			usual: "unread",
			of: ["unread", "two-read", "king-read", "talked-over", "whole-name"],
		},
		files: {
			unread: "kingring",
			"two-read": "kingring",
			"king-read": "kingring",
			"talked-over": "kingring",
			"whole-name": "kingring",
		},
		plays: {
			unread: signs.unread,
			"two-read": signs.ends,
			"king-read": signs.reads,
			"talked-over": signs.talkedOver,
			"whole-name": signs.inOneGo,
		},
		size: [1.73, 1.855, 0.46],
		straight: 0.3,
		pages: { any: { from: 0.94, to: 1.7, wide: 1.6 } },
	},
	templewall: {
		version: 1,
		label: "神殿の壁",
		means:
			"A wall in the temple of Ramses, cut out of the rock, with two tall kings of stone before it and signs all over, among them nine rings with his name; it is put by-the-window in a wide dark room, whose window it hides, and looks into the room; nobody can carry it, nor stand where it is",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"whether its rings stay dark (rings-dark) or light one after the other, from the middle, within four seconds once it has come open (rings-light); or whether it is the wall of another temple, without the rings (no-rings)",
			usual: "rings-dark",
			of: ["rings-dark", "rings-light", "no-rings"],
		},
		files: {
			"rings-dark": "templewall",
			"rings-light": "templewall",
			"no-rings": "templewall",
		},
		looksBack: true,
		plays: {
			"rings-dark": signs.darkWall,
			"rings-light": signs.wallLights,
			"no-rings": signs.otherWall,
		},
		size: [6.3, 3.36, 0.9],
		straight: 0,
	},
	nametag: {
		version: 1,
		label: "名前の紙",
		means:
			"A folded card with six old Egyptian signs in a ring, which read MISAKI; it stands on a table and looks at those who watch, and letters come only while it stands there; or it is held in both hands",
		can: ["pickUp", "putDown", "comeOpen"],
		of: {
			name: "does",
			means:
				"whether the letters under the signs are not there (unread) or come one after the other once it has come open, within five seconds (name-read)",
			usual: "unread",
			of: ["unread", "name-read"],
		},
		files: { unread: "nametag", "name-read": "nametag" },
		plays: { unread: signs.unsaid, "name-read": signs.saysName },
		size: [0.6, 0.268, 0.09],
		straight: 0.04,
		grip: { palm: [0.3, 0.1, 0], into: [-1, 0, 0] },
	},
	columncopy: {
		version: 1,
		label: "柱の文字の写し",
		means:
			"A sheet with the two rings of the prop obelisk, drawn by hand, and CLEOPATRA written beside the second of them: it lies on a table or on the ground, to be looked at from above and near; nobody can carry it",
		can: [],
		size: [0.34, 0.005, 0.46],
	},
	stonecopy: {
		version: 1,
		label: "ロゼッタストーンの写し",
		means:
			"Two sheets beside each other, pale letters on dark ink: on the left lines of the old Egyptian pictures of the stone of Rosetta, on the right lines of its Greek ones; they lie on a table or on the ground, to be looked at from above and near; nobody can carry them",
		can: [],
		size: [0.71, 0.005, 0.46],
		straight: 0,
	},
	rustylock: {
		version: 1,
		label: "さびた錠の扉",
		means:
			"A door of old planks in its frame, with a lock on it that is all rust and a key in the lock; it stands on the floor; nobody can carry it, nor go through it",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"whether it stays shut (shut), or its key sticks, turns, and the door goes open within five seconds once it has come open, and light is behind it (unlocks)",
			usual: "shut",
			of: ["shut", "unlocks"],
		},
		files: { shut: "rustylock", unlocks: "rustylock" },
		plays: { shut: signs.shut, unlocks: signs.unlocks },
		size: [1.2, 2.13, 0.49],
		straight: 0.3,
		pages: { any: { from: 0.78, to: 1.28, wide: 0.6 } },
	},
	coveredrings: {
		version: 1,
		label: "紙でかくした名前の板",
		means:
			"The board of the prop namerings with the first name read and slips of paper over the nine pictures of the second, numbered from 1 to 9; it stands on the floor; nobody can carry it",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"whether all slips stay (covered), or the fifth falls at once when it has come open, the fourth and the second some seconds apart, and then all others, and what both names have is in one colour (uncovered)",
			usual: "covered",
			of: ["covered", "uncovered"],
		},
		files: { covered: "coveredrings", uncovered: "coveredrings" },
		plays: { covered: signs.covered, uncovered: signs.uncovered },
		size: [2.21, 1.935, 0.46],
		straight: 0.35,
		pages: { any: { from: 0.88, to: 1.76, wide: 1.85 } },
	},
	alexring: {
		version: 1,
		label: "アレクサンドロスの輪",
		means:
			"A board on feet with one ring of nine old Egyptian signs, the name of Alexander; it stands on the floor; nobody can carry it",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"what is read once it has come open: nothing (unread); or six of its sounds and three question marks, and four seconds later those three, and the ring lights (name-read)",
			usual: "unread",
			of: ["unread", "name-read"],
		},
		files: { unread: "alexring", "name-read": "alexring" },
		plays: { unread: signs.quiet, "name-read": signs.alexander },
		size: [2.21, 1.855, 0.46],
		straight: 0.35,
		pages: { any: { from: 0.94, to: 1.7, wide: 1.95 } },
	},
	birthlines: {
		version: 1,
		label: "誕生日の所の写し",
		means:
			"A board on feet with two strips of the stone of Rosetta: a line of its old Egyptian pictures, and under it a line of its Greek; it stands on the floor; nobody can carry it",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"whether nothing is told of it (untold), or once it has come open two of its pictures, then the word in the Greek, and then that in the writing of today, the day of birth, come one after the other (birthday)",
			usual: "untold",
			of: ["untold", "birthday"],
		},
		files: { untold: "birthlines", birthday: "birthlines" },
		plays: { untold: signs.untold, birthday: signs.birthday },
		size: [2.01, 1.935, 0.46],
		straight: 0.35,
		pages: { any: { from: 0.78, to: 1.84, wide: 1.85 } },
	},
	soundboard: {
		version: 1,
		label: "十一の音の板",
		means:
			"A board on feet with eleven old Egyptian signs, each with its letter beside it, P T O L M I S K E A R, and under them six signs in a ring, which read MISAKI; it stands on the floor; nobody can carry it",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"whether the letters under the signs of the ring are not there (unread) or come two by two once it has come open, within three seconds (name-read)",
			usual: "unread",
			of: ["unread", "name-read"],
		},
		files: { unread: "soundboard", "name-read": "soundboard" },
		plays: { unread: signs.unsaid, "name-read": signs.saysName },
		size: [2.21, 1.935, 0.46],
		straight: 0.35,
		pages: { any: { from: 0.78, to: 1.84, wide: 1.95 } },
	},
	sandgate: {
		version: 1,
		label: "砂にうまった神殿の入口",
		means:
			"The front of the temple of Abu Simbel, cut out of the rock, as large as a house and buried in sand up to the laps of its four kings of stone; of its door only a dark gap at the foot is left, which one could creep through; it stands outdoors, in sand, off the road; nobody can carry it, nor go through it",
		can: [],
		size: [8.6, 5.3, 6.91],
		straight: 0,
		pages: { any: { from: 0, to: 1.7, wide: 2.6 } },
	},
	handcandle: {
		version: 1,
		label: "手に持つろうそく",
		means:
			"A lit candle in a brass dish with a ring for a finger, for a table at night or to be carried in the dark; its flame moves once it has come open",
		can: ["pickUp", "putDown", "comeOpen"],
		size: [0.14, 0.163, 0.115],
		grip: { palm: [0.036, 0.012, 0], into: [-1, 0, 0] },
		plays: { "": signs.burns },
	},
	mooneclipse: {
		version: 3,
		label: "月食の月",
		means:
			"The full moon among stars on a large board, as the shadow of the Earth goes over it: looked at from straight before it; it stands on the floor, and nobody can carry it, nor stand where it is",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"what is seen once it has come open: the round shadow comes from the left over nearly half of it in nine seconds (bitten); the thin shadow that a plate would throw goes over it, between 5 and 10.4 seconds (by-plate); from half of it the shadow goes on, and all of it is red at five seconds (turns-red); or it is red, and the shadow goes off to the right until it is full at nine (comes-back)",
			usual: "bitten",
			of: ["bitten", "by-plate", "turns-red", "comes-back"],
		},
		files: {
			bitten: "mooneclipse",
			"by-plate": "mooneclipse",
			"turns-red": "mooneclipse",
			"comes-back": "mooneclipse",
		},
		plays: {
			bitten: { ...sky.bitten, ...patched(false) },
			"by-plate": { ...sky.byPlate, ...patched(false) },
			"turns-red": { ...sky.turnsRed, ...patched(false) },
			"comes-back": { ...sky.comesBack, ...patched(true) },
		},
		straight: 0,
		size: [3.7, 2, 0.08],
	},
	earthshadow: {
		version: 1,
		label: "地球の影の図",
		means:
			"The sun, the Earth and its shadow from beside, on a large board, the shadow getting narrower: looked at from straight before it; it stands on the floor, and nobody can carry it, nor stand where it is",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"what is seen once it has come open: the moon goes down into the shadow, and is red there after eight seconds (goes-in); or how wide the shadow is where a moon would be near by, at 4.7 seconds, and far off, at 6.7 (compared)",
			usual: "goes-in",
			of: ["goes-in", "compared"],
		},
		files: { "goes-in": "earthshadow", compared: "earthshadow" },
		plays: { "goes-in": sky.goesIn, compared: sky.compared },
		straight: 0,
		size: [3.7, 2, 0.08],
	},
	suneclipse: {
		version: 1,
		label: "日食の太陽",
		means:
			"The sun on a large board, as the moon goes before it from the right: looked at from straight before it; it stands on the floor, and nobody can carry it, nor stand where it is",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"what is seen once it has come open: all of it is hidden at 5.9 seconds, and it is dark (all-hidden); the moon passes a little too high, and a fifth of the sun is left at 5.3 (a-fifth-left); or both beside each other, as two towns see it at the same time, at seven, and at 14.4 a line for each says how high the moon was (both-towns)",
			usual: "all-hidden",
			of: ["all-hidden", "a-fifth-left", "both-towns"],
		},
		files: {
			"all-hidden": "suneclipse",
			"a-fifth-left": "suneclipse",
			"both-towns": "suneclipse",
		},
		plays: {
			"all-hidden": sky.allHidden,
			"a-fifth-left": sky.fifthLeft,
			"both-towns": sky.bothTowns,
		},
		straight: 0,
		size: [3.7, 2, 0.08],
	},
	southstar: {
		version: 1,
		label: "南の空の星",
		means:
			"The sky in the south over the sea at night, on a large board, as whoever goes south sees it: from 2.6 seconds after it has come open till 12.6 all the stars go up, and a bright one comes out of the sea; looked at from straight before it; it stands on the floor, and nobody can carry it, nor stand where it is",
		can: ["comeOpen"],
		plays: { "": sky.comesUp },
		straight: 0,
		size: [3.7, 2, 0.08],
	},
	twoeyes: {
		version: 1,
		label: "片目ずつ見た指",
		means:
			"One's own finger held up before three houses at night, on a large board: from 0.8 seconds after it has come open it is seen with one eye and with the other by turns, 1.7 seconds each, and the finger jumps to and fro before the houses; from about nineteen seconds on it is held further away, and jumps less; or the Earth, and two places on it; looked at from straight before it; it stands on the floor, and nobody can carry it, nor stand where it is",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"what is seen once it has come open: the finger, with one eye and the other (one-finger); or the Earth as it is from the moon, with what lies between two places on it in red; nothing moves there (two-places)",
			usual: "one-finger",
			of: ["one-finger", "two-places"],
		},
		files: { "one-finger": "twoeyes", "two-places": "twoeyes" },
		plays: { "one-finger": sky.blinks, "two-places": sky.twoPlaces },
		straight: 0,
		size: [3.7, 2, 0.33],
	},
	chordtable: {
		version: 1,
		label: "角度と長さの表",
		means:
			"A sheet on a large board with a circle, an angle in it and a red line across that, and beside it a table of such angles and lengths: once it has come open the angle opens in five steps, 2.1 seconds each, the red line gets longer, and the rows of the table light one after the other; looked at from straight before it; it stands on the floor, and nobody can carry it, nor stand where it is",
		can: ["comeOpen"],
		plays: { "": sky.longer },
		straight: 0,
		size: [3.7, 2, 0.08],
	},
	coinmoon: {
		version: 1,
		label: "五円玉の穴の月",
		means:
			"The moon at night on a large board, and a coin with a hole that is held before it by two fingers: three seconds after it has come open the moon is in the hole; looked at from straight before it; it stands on the floor, and nobody can carry it, nor stand where it is",
		can: ["comeOpen"],
		plays: { "": sky.fits },
		straight: 0,
		size: [3.7, 2, 0.47],
	},
	moonrow: {
		version: 1,
		label: "月と地球の列",
		means:
			"The way to the moon on a large board, at night; looked at from straight before it; it stands on the floor, and nobody can carry it, nor stand where it is",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"what is seen once it has come open: a hundred and ten small moons come in a row till three seconds, ten at a time, and from 4.8 to 6.8 thirty Earths in a row under them, just as long, at 17.5 one moon comes out of its row and grows, and at 22.4 that moon and the Earth are there instead, beside each other (in-two-rows); or an eye from beside, that sees the moon through the hole of a coin, and ten such holes come one by one on the way to the coin, till 5.1 seconds, and with each of them a moon on the way to the moon; at 10.2 a ball comes between them, that looks as large, and by 13.3 ten of it too lie on the way there (ten-each)",
			usual: "in-two-rows",
			of: ["in-two-rows", "ten-each"],
		},
		files: { "in-two-rows": "moonrow", "ten-each": "moonrow" },
		plays: { "in-two-rows": sky.rows, "ten-each": sky.tenEach },
		straight: 0,
		size: [3.7, 2, 0.08],
	},
	bentground: {
		version: 1,
		label: "曲がる地面",
		means:
			"A strip of ground on a stand, two sticks on it before the houses of two towns, and light from straight above: once it has come open it bends within five seconds, and the stick of the town on the left gets a shadow; for a table's height; nobody can carry it, nor stand where it is",
		can: ["comeOpen"],
		plays: { "": sky.bentGround },
		straight: 1.3,
		size: [2.17, 1.98, 0.44],
	},
	bowldial: {
		version: 1,
		label: "おわんの日時計",
		means:
			"A sundial of stone like a bowl, with a pointer upright in it, to be looked into from above; it stands on a table or on the floor, and nobody can carry it",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"what its shadow does once it has come open: it gets shorter for 3.5 seconds and is gone at 5.8 (no-shadow); it gets shorter for 3.5 seconds and a little of it is left (short-shadow); or it is that little from the beginning, is marked in red at one second, and at 5.2 all of the round is there, in fifty such pieces, and has come up out of the bowl at 7.4 (a-fiftieth)",
			usual: "no-shadow",
			of: ["no-shadow", "short-shadow", "a-fiftieth"],
		},
		files: {
			"no-shadow": "bowldial",
			"short-shadow": "bowldial",
			"a-fiftieth": "bowldial",
		},
		plays: {
			"no-shadow": sky.noShadow,
			"short-shadow": sky.shortShadow,
			"a-fiftieth": sky.aFiftieth,
		},
		straight: 0,
		size: [0.51, 0.71, 0.51],
	},
	fiftieths: {
		version: 1,
		label: "五十に分けた地球",
		means:
			"The round of the Earth upright on a stand, of which there is one piece of fifty, with a stick at either end of it: once it has come open the others come to it, four one by one, and then five at a time, till all are there at 6.2 seconds; from 28.1 to 29.7 a red bar grows across it, and at 34.2, 35.1 and 35.9 the same length is laid round its edge, three times, which is nearly all round; nobody can carry it, nor stand where it is",
		can: ["comeOpen"],
		plays: { "": sky.allFifty },
		straight: 0.9,
		size: [1.82, 1.95, 0.34],
	},
	moonreach: {
		version: 1,
		label: "月までの遠さ",
		means:
			"The Earth as a small ball on a stand, and the moon far to the right of it, as large and as far as they are: for a place of more than nine metres; nobody can carry it, nor stand where it is",
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"what is seen once it has come open: two lines go from the Earth, over the head of whoever walks along under them, till they meet at 7.6 seconds, where the moon was found to be; from 47.1 to 54.8 Earths come between, thirty-eight of them, from the moon on, and at 60.3 a band says between how many it was found (triangle); or that band and the moon are there, at 7.6 seconds a second band comes, for what was found the second time, from 16.2 to 18.2 the moon and the lines go to where it is, and Earths come between, thirty of them with the first (thirty)",
			usual: "triangle",
			of: ["triangle", "thirty"],
		},
		files: {
			triangle: "moonreach",
			thirty: "moonreach",
		},
		plays: {
			triangle: sky.triangle,
			thirty: sky.thirty,
		},
		straight: 0.25,
		size: [8.5, 2.3, 0.26],
	},
} as const satisfies Record<string, Model>;
export type ModelName = keyof typeof models;

/** Which of its kinds is asked for; the usual one for a word that it does not know. */
export function kindOf(
	name: ModelName,
	asked: Readonly<Record<string, unknown>> = {},
) {
	const { of }: Model = models[name];
	return of && String(mended({ [of.name]: of }, asked)[of.name] ?? of.usual);
}

/** What the file is called that one of them is drawn from. */
export function fileOf(
	name: ModelName,
	asked?: Readonly<Record<string, unknown>>,
) {
	const kind = kindOf(name, asked);
	const { files }: Model = models[name];
	return kind === undefined ? name : (files?.[kind] ?? `${name}-${kind}`);
}

/** The main mesh and any separately packaged geometry drawn with it. */
export function filesFor(
	name: ModelName,
	asked?: Readonly<Record<string, unknown>>,
) {
	const { attachments }: Model = models[name];
	return [fileOf(name, asked), ...(attachments ?? [])];
}

/** The same as whoever writes a script and whoever checks it have to know them. */
export const modelPlans: Readonly<Record<string, PropPlan>> =
	Object.fromEntries(
		Object.entries<Model>(models).map(([name, model]) => [
			name,
			planned(model),
		]),
	);
