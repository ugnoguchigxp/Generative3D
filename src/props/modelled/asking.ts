/**
 * What the tale of the tooth that did not hurt has of its own: what one breathes from, a bench that goes over, teeth in a
 * dish, a dentist's box, seats that rise behind one another, the chairs and the bed of whoever is asked, a board that shows
 * which way a touch goes, and a roll of names. Shapes and places in scripts/stage-props/asking.py.
 */
import type { V } from "../../algorithms/vector";
import { choices, moves } from "./karakuri";
import type { Model } from "./plans";
import type { Key, Played, Plays } from "./playing";

/** Hit from behind, it goes over towards those who watch, and lies there. */
const goesOver: Plays = {
	bench: {
		about: [0, 0, 0.13],
		keys: [
			{ at: 0, tip: 0 },
			{ at: 0.35, tip: 0 },
			{ at: 0.62, tip: 34, way: "in" },
			{ at: 0.86, tip: 90, to: [0, 0, 0.1] },
			{ at: 0.98, tip: 83, way: "out" },
			{ at: 1.1, tip: 90, way: "in" },
		],
	},
};
const lies: Plays = {
	bench: { about: [0, 0, 0.13], keys: [{ at: 0, tip: 90, to: [0, 0, 0.1] }] },
};

// --- the board: metres on it as in the script that makes it; a spark is drawn round (0, 1) ---
type Place = readonly [x: number, y: number];
const SHOULDER: Place = [-0.02, 1.02];
const HAND: Place = [0.47, 0.93];
const SPINE: Place = [-0.21, 1.1];
const BRAIN: Place = [-0.06, 1.53];
/** What is lit grows from where it lies in front of the head: from further back, a small one would be behind it. */
const LIT: V = [BRAIN[0], BRAIN[1], 0.076];
const at = ([x, y]: Place): [number, number, number] => [x, y - 1, 0];
/** A light that runs along these in so many seconds, and goes out. */
const runs = (since: number, long: number, along: readonly Place[]): Key[] => [
	{ at: since - 0.01, to: at(along[0]!), way: "jump" },
	{ at: since, seen: true },
	...along.slice(1).map((it, i) => ({
		at: since + (long * (i + 1)) / (along.length - 1),
		to: at(it),
	})),
	{ at: since + long + 0.05, seen: false },
];
/** Degrees that the hand is over the pot, on it, and back from it. */
const [OVER, ON, BACK] = [-13, 4, -46] as const;
/** The one touch as it is seen, and the same again so slowly that one sees what goes on in it. */
const SLOWLY = 6.7;
const touch: Plays = {
	arm: {
		about: [SHOULDER[0], SHOULDER[1], 0],
		keys: [
			{ at: 0, turn: OVER },
			{ at: 1.3, turn: OVER },
			{ at: 2.1, turn: ON, way: "in" },
			{ at: 2.26, turn: ON },
			{ at: 2.42, turn: BACK, way: "out" },
			{ at: 4.6, turn: BACK },
			{ at: SLOWLY - 1, turn: OVER },
			{ at: SLOWLY, turn: ON, way: "in" },
			{ at: SLOWLY + 7.1, turn: ON },
			{ at: SLOWLY + 7.5, turn: BACK, way: "out" },
		],
	},
	spark: {
		keys: [
			{ at: 0, seen: false },
			...runs(SLOWLY + 0.9, 2.8, [HAND, [0.2, 0.86], SHOULDER, SPINE]),
			...runs(SLOWLY + 5.7, 1.4, [SPINE, SHOULDER, [0.2, 0.86], HAND]),
		],
	},
};
const feels: Plays = {
	arm: {
		about: [SHOULDER[0], SHOULDER[1], 0],
		keys: [{ at: 0, turn: BACK }],
	},
	spark: {
		keys: [
			{ at: 0, seen: false },
			...runs(1.4, 1.8, [SPINE, [-0.19, 1.3], [-0.11, 1.45], BRAIN]),
		],
	},
	lit: {
		about: LIT,
		keys: [
			{ at: 0, seen: false },
			{ at: 3.2, size: 0.8, seen: true, way: "jump" },
			{ at: 3.5, size: 1.08, way: "out" },
			{ at: 3.7, size: 1 },
		],
		breathes: { every: 1.6, by: 0.04 },
	},
};
const WOUND: Place = [0.4, 0.53];
const UP: readonly Place[] = [
	WOUND,
	[0.16, 0.5],
	[-0.1, 0.52],
	[-0.19, 0.68],
	SPINE,
];
/** They sleep on, and it lights the head for a while: then that is dark again, and nothing is left of it. */
const forgets: Plays = {
	arm: {
		about: [SHOULDER[0], SHOULDER[1], 0],
		keys: [{ at: 0, turn: -14 }],
	},
	spark: {
		keys: [
			{ at: 0, seen: false },
			...runs(0.4, 1.7, [...UP, [-0.19, 1.3], [-0.11, 1.45], BRAIN]),
		],
	},
	lit: {
		about: LIT,
		keys: [
			{ at: 0, seen: false },
			{ at: 2.1, size: 0.8, seen: true, way: "jump" },
			{ at: 2.4, size: 1.06, way: "out" },
			{ at: 3.4, size: 1 },
			{ at: 4.6, size: 0.02, way: "in" },
			{ at: 4.65, seen: false, way: "jump" },
		],
	},
};
/** The second at which the hand goes, which is said to it; and at which it does once more, as all of it is summed up. */
const MOVES = 12.6;
const AGAIN = 23;
/** And at which it is said that they may sleep but lightly: less of the head is lit then than of one that is awake. */
const LIGHTLY = 34;
/** And at which the head, a little awake, has them struggle. */
const STIRS = [LIGHTLY + 4.6, LIGHTLY + 9.4] as const;
/** It goes up the leg to the spine and on to the head, which stays as dark as it is; and the same again, that turns in the spine and goes out by the arm. */
const under: Plays = {
	arm: {
		about: [SHOULDER[0], SHOULDER[1], 0],
		keys: [
			{ at: 0, turn: -14 },
			{ at: MOVES, turn: -14 },
			{ at: MOVES + 0.3, turn: 42, way: "out" },
			{ at: MOVES + 3.5, turn: 42 },
			{ at: MOVES + 4.3, turn: 20 },
			{ at: AGAIN, turn: 20 },
			{ at: AGAIN + 0.3, turn: 42, way: "out" },
			{ at: AGAIN + 3, turn: 42 },
			{ at: AGAIN + 3.8, turn: 20 },
			...STIRS.flatMap((s): Key[] => [
				{ at: s, turn: 20 },
				{ at: s + 0.35, turn: 48, way: "out" },
				{ at: s + 0.9, turn: 30 },
				{ at: s + 1.4, turn: 44 },
				{ at: s + 2.2, turn: 20 },
			]),
		],
	},
	spark: {
		keys: [
			{ at: 0, seen: false },
			...runs(1.9, 2.4, [...UP, [-0.19, 1.3], [-0.11, 1.45], BRAIN]),
			...runs(MOVES - 2.9, 1.5, UP),
			...runs(MOVES - 1.2, 1.1, [SPINE, SHOULDER, [0.12, 0.84], [0.3, 0.98]]),
			...runs(AGAIN - 1.6, 1.5, [SPINE, SHOULDER, [0.12, 0.84], [0.3, 0.98]]),
			...runs(LIGHTLY, 2.2, [...UP, [-0.19, 1.3], [-0.11, 1.45], BRAIN]),
			// (This time it is the head that has them move: from there it goes down, and out by the arm.)
			...STIRS.flatMap((s) =>
				runs(s - 1.5, 1.5, [
					BRAIN,
					[-0.11, 1.45],
					[-0.19, 1.3],
					SPINE,
					SHOULDER,
					[0.12, 0.84],
					[0.3, 0.98],
				]),
			),
		],
	},
	lit: {
		about: LIT,
		keys: [
			{ at: 0, seen: false },
			{ at: LIGHTLY + 2.2, size: 0.3, seen: true, way: "jump" },
			{ at: LIGHTLY + 2.6, size: 0.56, way: "out" },
		],
		breathes: { every: 2.4, by: 0.05 },
	},
	...Object.fromEntries(
		[0, 1, 2].map((i): [string, Played] => [
			`sleep-${i}`,
			{
				about: [0.27 + 0.1 * i, 1.57 + 0.07 * i, 0],
				// (Who sleeps lightly has but the smallest of them left.)
				keys: i ? [{ at: 0 }, { at: LIGHTLY + 2.2, seen: false }] : [{ at: 0 }],
				breathes: { every: 2.6 + 0.3 * i, by: 0.12 },
			},
		]),
	),
};

/** The elbow of the arm that comes down on what is cut. */
const ELBOW = [-0.165, 0.665, -0.49] as const;
/** Metres that all of it has come down the bed for that. */
const DOWN: [number, number, number] = [0.03, 0, 0.075];
/** Second at which the knife goes over it, and at which their hand comes down on it. */
const CUTS = 3.1;
const STRUCK = 4.3;
/** The knife comes, and touches it: their own hand comes up from where it lay, and down on that, and the knife is drawn back. */
const struck: Plays = {
	arm: {
		about: [...ELBOW],
		keys: [
			{ at: 0, spin: 40, tip: 30 },
			{ at: STRUCK - 0.75, spin: 40, tip: 30 },
			{ at: STRUCK - 0.24, spin: 14, tip: -44, way: "out" },
			{ at: STRUCK, to: DOWN, spin: 0, tip: 3, way: "in" },
			{ at: STRUCK + 0.2, to: DOWN, spin: 0, tip: -13, way: "out" },
			{ at: STRUCK + 0.42, to: DOWN, spin: 0, tip: 0, way: "in" },
			// (It stays on that, and presses.)
			{ at: STRUCK + 1.1, to: DOWN, spin: 5, tip: -3 },
			{ at: STRUCK + 1.6, to: DOWN, spin: -3, tip: 0.5 },
			{ at: STRUCK + 2.2, to: DOWN, spin: 4, tip: -4 },
			{ at: STRUCK + 2.7, to: DOWN, spin: -2, tip: 0.5 },
			{ at: STRUCK + 3.4, to: DOWN, spin: 0, tip: 0 },
		],
	},
	knife: {
		keys: [
			{ at: 0, to: [-0.34, 0.12, 0.08] },
			{ at: 0.5, to: [-0.34, 0.12, 0.08] },
			{ at: 2.5, to: [-0.03, 0.03, 0], way: "out" },
			{ at: CUTS, to: [0, 0, 0], way: "in" },
			{ at: STRUCK - 0.3, to: [0.056, 0, 0] },
			{ at: STRUCK + 0.15, to: [-0.24, 0.1, 0.05], way: "out" },
			{ at: STRUCK + 1.2, to: [-0.3, 0.11, 0.06], way: "out" },
		],
	},
	cut: {
		about: [-0.008, 0.59, -0.05],
		keys: [
			{ at: 0, seen: false },
			{ at: CUTS, size: [0.03, 1, 1], seen: true, way: "jump" },
			{ at: STRUCK - 0.3, size: 1 },
		],
	},
	grip: { keys: [{ at: 0, seen: false }] },
};
/** Another hand takes hold of theirs by the wrist, and has it off that; and it pulls this way and that. */
const GRIPPED = 0.75;
const pulls = [
	[-15, 9],
	[-9, 17],
	[-19, 6],
	[-11, 15],
	[-18, 8],
	[-12, 13],
	[-15, 10],
] as const;
const seized: Plays = {
	arm: {
		about: [...ELBOW],
		keys: [
			{ at: 0, to: DOWN, spin: 0, tip: 0 },
			{ at: GRIPPED + 0.15, to: DOWN, spin: 0, tip: 0 },
			...pulls.map(([tip, spin], i): Key => ({
				at: GRIPPED + 0.75 + 0.42 * i,
				tip,
				spin,
				...(i ? {} : { way: "out" }),
			})),
		],
	},
	grip: {
		with: "arm",
		keys: [
			{ at: 0, to: [0.42, 0.24, -0.08] },
			{ at: GRIPPED, to: [0, 0, 0], way: "out" },
		],
	},
	knife: { keys: [{ at: 0, seen: false }] },
};

/** Metres that the dark goes along the lines of the screen, and seconds in which it does so. */
const SWEEP = { far: 0.67, long: 3 };
const watches: Plays = {
	heart: {
		about: [-0.348, 1.318, 0],
		keys: [{ at: 0 }],
		breathes: { every: SWEEP.long / 3, by: 0.13 },
	},
	sweep: {
		keys: Array.from({ length: 24 }, (_, i): Key[] => [
			{ at: i * SWEEP.long, to: [0, 0, 0], way: "jump" },
			{ at: (i + 1) * SWEEP.long - 0.01, to: [SWEEP.far, 0, 0] },
		]).flat(),
	},
};

/** Metres of paper on the floor to each piece of it, and when each comes. */
const PIECE = 0.42;
const PIECES = 10;
const LANDS = 0.9;
const lands = (i: number) => 0.5 + i * LANDS;
const laid = (i: number) => lands(i) + LANDS - 0.02;
const unrolls: Plays = {
	roll: {
		about: [0, 0.07, 0.26],
		keys: [
			{ at: 0 },
			...Array.from({ length: PIECES }, (_, i): Key[] => [
				{ at: lands(i), to: [0, 0, PIECE * i] },
				{ at: laid(i), to: [0, 0, PIECE * (i + 1)], way: "out" },
			]).flat(),
		],
	},
	...Object.fromEntries(
		Array.from({ length: PIECES }, (_, i): [string, Played] => [
			`${i % 2 ? "odd" : "even"}-${Math.floor(i / 2)}`,
			{
				about: [0, 0.012, 0.2 + PIECE * i],
				keys: [
					{ at: 0, seen: false },
					{ at: lands(i), size: [1, 1, 0.02], seen: true, way: "jump" },
					{ at: laid(i), size: 1, way: "out" },
				],
			},
		]),
	),
};

export const asking = {
	gasbag: {
		version: 1,
		label: "ガスのふくろ",
		means:
			"A bag of oiled silk as large as a pillow, tied to a wooden tap with a mouthpiece, for a gas to be breathed from it (`breathe`); held in one hand by its neck",
		can: ["pickUp", "putDown"],
		size: [0.34, 0.5, 0.272],
		held: { palm: [0, 0.405, 0], about: 0.036 },
		breathes: [0, 0.5, 0],
	},
	etherglobe: {
		version: 1,
		label: "ガラスの球の吸入器",
		means:
			"A globe of glass with a little ether at the bottom of it and a wooden mouthpiece on top, to breathe the vapour of ether from it (`breathe`); held in one hand by its neck",
		can: ["pickUp", "putDown"],
		size: [0.206, 0.32, 0.18],
		held: { palm: [0, 0.206, 0], about: 0.038 },
		breathes: [0, 0.32, 0],
	},
	showbench: {
		version: 1,
		label: "木の長いす",
		means:
			"A plain wooden bench without a back, at the edge of a show; nobody sits on it or carries it. `does`: `stands`, and goes over with a bang once it has come open; or `lies` there from the first",
		can: moves.can,
		...choices("showbench", "whether it still stands", {
			stands: goesOver,
			lies,
		}),
		size: [1.42, 0.453, 0.3],
	},
	toothdish: {
		version: 1,
		label: "歯をのせた皿",
		means:
			"A little china dish with a back tooth in it that has been drawn, or seven; larger than life by a little, and clean",
		can: ["pickUp", "putDown"],
		of: {
			name: "many",
			means: "how many teeth lie in it",
			usual: "one",
			of: ["one", "seven"],
		},
		size: [0.168, 0.028, 0.168],
		grip: { palm: [0.082, 0.012, 0], into: [-1, 0, 0] },
	},
	toothkit: {
		version: 1,
		label: "歯医者の道具箱",
		means:
			"The flat box of a dentist, shut, with corners of brass; for two hands",
		can: ["pickUp", "putDown"],
		size: [0.364, 0.121, 0.258],
		grip: { palm: [0.181, 0.055, 0], into: [-1, 0, 0] },
	},
	toothpliers: {
		version: 1,
		label: "歯をぬく道具",
		means:
			"Plain steel pincers of a dentist, to draw a tooth of somebody with (`pull`); held in one hand by the handles",
		can: ["pickUp", "putDown"],
		size: [0.053, 0.025, 0.2],
		held: { palm: [0, 0.02, -0.052], about: 0.017 },
		pulls: [0, 0.021, 0.09],
	},
	mouthmirror: {
		version: 1,
		label: "口の中を見る鏡",
		means:
			"The small round mirror of a dentist of today on a thin haft, to look into the mouth of somebody with (`treat`); held in one hand by the haft",
		can: ["pickUp", "putDown"],
		size: [0.023, 0.018, 0.2],
		held: { palm: [0, 0.005, -0.03], about: 0.0075 },
		treats: [0, 0.011, 0.095],
	},
	nosemask: {
		version: 2,
		label: "鼻に当てるマスク",
		means:
			"What somebody has on over the nose at a dentist's of today, to breathe laughing gas from and stay awake: small and soft, with two hoses that go back over the ears",
		can: ["pickUp", "putDown"],
		size: [0.19, 0.078, 0.244],
		wears: "nose",
		nose: [0, 0.0455, 0],
	},
	airmask: {
		version: 1,
		label: "手術のときのマスク",
		means:
			"What somebody has on over the nose and the mouth who is put to sleep in a hospital of today: a clear one with one hose, held by a band over the ears",
		can: ["pickUp", "putDown"],
		size: [0.226, 0.252, 0.292],
		wears: "nose",
		nose: [0, 0.0915, 0],
	},
	heartscreen: {
		version: 1,
		label: "心臓と息の動きの画面",
		means:
			"A dark screen on a stand with castors, beside whoever is asleep for an operation today: a heart that beats and its line, and the line of the breath; it stands on the floor, and once it has come open the lines go on and on",
		can: moves.can,
		plays: { "": watches },
		straight: 0.5,
		size: [0.94, 1.55, 0.44],
	},
	grazedleg: {
		version: 1,
		label: "すりむいた足",
		means:
			"Somebody who sits on a chair, seen from the belt down only: a hand has pulled one leg of the trousers up over the knee, and the shin is scraped and bleeds a little. To be seen from near and from before, in a scene of its own",
		can: [],
		size: [0.62, 0.72, 0.76],
	},
	struckthigh: {
		version: 1,
		label: "寝台の足と、その上の手",
		means:
			"Somebody in a bed from their waist to their knees, seen from its foot, with a great lump on the right thigh. `does`: `struck`, a hand with a small knife comes to it, and as it goes over that and leaves a thin red line, their own hand comes down on it; `held`, another takes hold of that hand by the wrist, and it struggles. To be seen from near, from above and from before",
		can: moves.can,
		...choices("struckthigh", "what comes to it", { struck, held: seized }),
		straight: 0.35,
		size: [1.43, 1.128, 1.503],
	},
	tierseats: {
		version: 1,
		label: "段になった見学の席",
		means:
			"Four rows of seats round the place where something is shown, those behind over those before, with people of the 1840s on them; as wide as a room, to stand behind everybody. `who`: `students`, men who only look on; `laughing`, the same, and they shake with laughter; `town`, men and women at a show, who laugh as well; `hushed`, the same, who only look on; `uniforms`, students of a Japanese university about 1920, in dark uniforms with brass buttons, who only look on; `nobody`, the empty rows once all have gone",
		can: moves.can,
		of: {
			name: "who",
			means: "who sits there",
			usual: "students",
			of: ["students", "laughing", "town", "hushed", "uniforms", "nobody"],
		},
		files: {
			students: "tierseats-nobody",
			laughing: "tierseats-nobody",
			town: "tierseats-nobody",
			hushed: "tierseats-nobody",
			uniforms: "tierseats-nobody",
			nobody: "tierseats-nobody",
		},
		size: [7.6, 2.6, 3.6],
	},
	opchair: {
		version: 1,
		label: "治療の大きないす",
		means:
			"The chair of a dentist or a surgeon of the 1840s: red, with arms, a high back and a rest for the head; one sits on it",
		can: [],
		seat: { high: 0.475, ahead: -0.04 },
		size: [0.72, 1.46, 0.86],
	},
	dentchair: {
		version: 1,
		label: "今の歯医者のいす",
		means:
			"The chair of a dentist of today, with a rest for the head, a lamp over it on a post and a tray beside it; one sits on it",
		can: [],
		seat: { high: 0.49, ahead: -0.06 },
		size: [0.95, 2, 1.066],
	},
	gasstand: {
		version: 1,
		label: "笑気の機械",
		means:
			"What a dentist of today gives laughing gas with: two flasks on a stand with castors, a box with two glasses and two knobs, and two hoses; the mask is another thing (`nosemask`); it stands on the floor, and nobody carries it",
		can: [],
		size: [0.47, 1.2, 0.5],
	},
	sickbed: {
		version: 3,
		label: "病室のベッド",
		means:
			"A bed of a hospital, its foot towards those who watch: whoever sits on it is propped up in it on pillows. `thigh`: `plain`, of iron, with the blanket over their legs from the knees on; on that their right thigh is bare, and there is a great `lump` on it, or that once a knife has gone over it and left a thin red line (`cut`), or a bandage where it was (`bound`); `today`, a white one of now, with a cloth over them up to the breast",
		can: [],
		of: {
			name: "thigh",
			means: "what is to be seen of whoever lies there",
			usual: "plain",
			of: ["plain", "lump", "cut", "bound", "today"],
		},
		seat: { high: 0.48, ahead: 0.06, covers: true },
		size: [1.15, 1.38, 2.2],
	},
	nerveboard: {
		version: 1,
		label: "神経のはたらきの板",
		means:
			"A picture on a board of what goes on in somebody, seen from the side, that moves once it has come open. `does`: `touch`, a hand on a hot pot is drawn back by what goes to the spine and comes back from there, first as fast as it is and then slowly; `feels`, the same goes on up and lights the head; `under`, a touch comes to a head that sleeps, which stays dark, and then a hand goes to the wound all the same, and at last a small part of the head is lit, which has the arm move as well; `forgets`, it lights the head that sleeps for a while, and that goes dark again",
		can: moves.can,
		of: {
			name: "does",
			means: "what is shown",
			usual: "touch",
			of: ["touch", "feels", "under", "forgets"],
		},
		plays: { touch, feels, under, forgets },
		straight: 1,
		size: [1.94, 1.82, 0.38],
	},
	namescroll: {
		version: 1,
		label: "名前の巻き紙",
		means:
			"A desk to write at, with a roll of paper full of names that goes over its front to the floor; once it has come open it rolls on and on along the floor, towards those who watch",
		can: moves.can,
		plays: { "": unrolls },
		size: [0.78, 1.14, 4.92],
	},
} as const satisfies Record<string, Model>;
