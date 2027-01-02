/** What the people of One Drop have in their hands and on their tables, and what they saw. See scripts/stage-props/onedrop_life.py. */
import { still, views } from "./fields";
import type { Model } from "./plans";
import type { Played, Plays } from "./playing";

/** Six hundred: sixty times ten. Each ten walk a little later than those before them. */
const TENS = 60;
/** Metres behind where it is put that the middle of the flock is before they go: the first row is 1 m behind it then. */
const AWAY = -18;
/**
 * How far their feet are in their step, each quarter of a second (the shape key of a row): at 0.5 they stand straight.
 * Those that are on the ground go back under the sheep about as fast as the flock goes on.
 */
const STEP = [0.5, 1, 0.5, 0] as const;
const rows: Plays = Object.fromEntries(
	Array.from({ length: TENS }, (_, ten) => [
		"row-" + ten,
		{
			keys: Array.from({ length: 97 }, (_, i) => ({
				at: i * 0.25,
				to: [
					0.05 * Math.sin(i * 0.4 + ten),
					i % 2 === ten % 2 ? 0 : 0.035,
					AWAY + i * 0.09,
				] as [number, number, number],
				morph: STEP[(i + 2 * (ten % 2)) % 4]!,
			})),
		},
	]),
);
/** When a line lies along the first row, and when one lies along the side: they go with the flock. */
const LINES = { front: 5.6, side: 8.1 };
const lined = (from: number): Played => ({
	keys: [
		{ at: 0, to: [0, 0, AWAY], seen: false },
		{ at: from, to: [0, 0, AWAY + 0.36 * from], seen: true },
		{ at: 24, to: [0, 0, AWAY + 8.64] },
	],
});
const flock: Plays = {
	...rows,
	front: lined(LINES.front),
	side: lined(LINES.side),
};

export const oneDropLife = {
	handlens: {
		version: 1,
		label: "手に持つ、小さな顕微鏡",
		means:
			"A microscope of one tiny lens between two small brass plates, held by its long screw in one hand, so that they are right before an eye to look through (`peep`); it goes into a breast",
		can: ["pickUp", "putDown"],
		size: [0.182, 0.045, 0.026],
		held: { palm: [-0.048, 0.039, 0], about: 0.034 },
		peeps: [0.066, 0.022, -0.0065],
		pocket: true,
	},
	silverlens: {
		version: 1,
		label: "手に持つ、銀の顕微鏡",
		means:
			"A microscope of one tiny lens between two small plates of silver, held by its long screw in one hand, so that they are right before an eye to look through (`peep`); it goes into a breast",
		can: ["pickUp", "putDown"],
		size: [0.182, 0.045, 0.026],
		held: { palm: [-0.048, 0.039, 0], about: 0.034 },
		peeps: [0.066, 0.022, -0.0065],
		pocket: true,
	},
	lakephial: {
		version: 3,
		label: "湖の水のびん",
		means:
			"A small corked glass phial with whitish green water out of a lake; it stands on a table, and is carried by its neck",
		can: ["pickUp", "putDown"],
		size: [0.057, 0.158, 0.057],
		held: { palm: [-0.017, 0.128, 0], into: [1, 0, 0], about: 0.034 },
	},
	vinegarphial: {
		version: 5,
		label: "酢のびん",
		means:
			"A small round flask with brown vinegar, corked; it stands on a table, is carried by its neck, and is held up to somebody",
		can: ["pickUp", "putDown"],
		size: [0.128, 0.208, 0.128],
		held: { palm: [-0.0225, 0.15, 0], into: [1, 0, 0], about: 0.045 },
		shown: true,
	},
	cheesemite: {
		version: 1,
		label: "チーズのダニと、もっと小さな生き物",
		means:
			"A mite, very much enlarged, on the rind of a cheese, and before it in a ring an animalcule a thousand times smaller",
		size: [1.5, 0.9, 0.9],
		can: [],
	},
	raindish: {
		version: 1,
		label: "おけの上の、雨を受ける皿",
		means:
			"A big porcelain dish on a wooden tub that stands in the rain; once it comes open the water in it rises",
		size: [0.62, 0.535, 0.62],
		can: ["comeOpen"],
		...views("raindish", "fill slowly, or stand there filled", {
			filling: {
				water: {
					about: [0, 0.47, 0],
					keys: [
						{ at: 0, to: [0, 0, 0], size: [0.62, 1, 0.62] },
						{ at: 7, to: [0, 0.034, 0], size: 1 },
					],
				},
			},
			filled: { full: still },
		}),
	},
	sheepflock: {
		version: 6,
		label: "六百頭のひつじ",
		means:
			"A flock of six hundred sheep in thirty rows of twenty; once it comes open they walk, and on the grass come a line with 20 along the first row and one with 30 along the side, to be read from above",
		size: [19.76, 0.98, 40.25],
		can: ["comeOpen"],
		pages: { any: { from: 0, to: 0.94, wide: 15 } },
		plays: { "": flock },
	},
	councilscope: {
		version: 1,
		label: "学者の机の顕微鏡",
		means:
			"A big microscope of leather and brass on its stand, its eyepiece toward whoever sits there, with a lamp and a globe of water that throws its light, and a cup with plain water or with peppercorns in it",
		size: [0.66, 0.465, 0.274],
		can: ["comeOpen"],
		peeps: [0, 0.462, -0.1],
		...views("councilscope", "with a cup of plain water, or of pepper-water", {
			pump: { plain: still },
			pepper: { corns: still },
		}),
	},
	saltdish: {
		version: 1,
		label: "塩と、つまようじと、布",
		means:
			"What one cleans the teeth with in 1683: coarse salt in a white dish with blue rings, a toothpick cut from a quill, and a folded cloth",
		size: [0.383, 0.066, 0.219],
		can: [],
	},
	beestem: {
		version: 2,
		label: "花にとまるミツバチ",
		means:
			"One clover in the grass, and on its flower a honeybee, both some times as large as they are; to be seen by itself, close",
		size: [0.24, 0.27, 0.24],
		can: [],
		plays: {
			"": {
				stem: still,
				bee: {
					about: [0, 0.22, 0],
					sways: { every: 0.5, by: 5 },
					keys: [{ at: 0 }],
				},
			},
		},
	},
	pepperbowl: {
		version: 2,
		label: "コショウを入れた水",
		means:
			"A white bowl with a blue rim, full of water in which whole black peppercorns lie, and some beside it",
		size: [0.36, 0.08, 0.26],
		can: [],
	},
	clothtable: {
		version: 1,
		label: "布とリボンとボタン",
		means:
			"What lies on the table of a draper: rolls of cloth, a striped piece spread out, ribbons, buttons and a measuring-stick",
		size: [1.12, 0.19, 0.46],
		can: [],
	},
	eightletters: {
		version: 4,
		label: "八人の証言",
		means:
			"Eight sheets, each with the testimony of one person, their name and a red seal under it",
		size: [0.86, 0.0112, 0.62],
		straight: 0,
		can: [],
	},
	signedsheet: {
		version: 3,
		label: "名前を入れた証言",
		means:
			"One sheet with what somebody has seen, with their name written large under it and a red seal",
		straight: 0,
		size: [0.21, 0.0082, 0.29],
		can: [],
	},
	silvermedal: {
		version: 1,
		label: "銀のメダルと金の袋",
		means:
			"A silver medal with the head of a man in a wig, in a small black box, beside a purse of gold cloth and a sheet with a poem",
		size: [0.44, 0.12, 0.26],
		can: [],
	},
	lenscabinet: {
		version: 2,
		label: "二十六の顕微鏡",
		means:
			"A small cabinet, lacquered black and gilded, with five drawers, and before it thirteen open cases with two silver microscopes each, and a handwritten list of what stands before them",
		size: [0.66, 0.19, 0.43],
		straight: 0.3,
		can: [],
	},
} as const satisfies Record<string, Model>;
