/** Two empty places. Coordinates are those of scripts/stage-props/mendeleev.py in metres, Y up. */
import type { V } from "../../algorithms/vector";
import type { Model } from "./plans";
import type { Key, Played, Plays } from "./playing";

const moves = { version: 1, can: ["comeOpen"], straight: 0 } as const;
function choices<T extends Record<string, Plays>>(
	name: string,
	means: string,
	plays: T,
) {
	const of = Object.keys(plays);
	return {
		of: { name: "does", means, of, usual: of[0]! },
		files: Object.fromEntries(of.map((id) => [id, name])),
		plays,
	};
}
const hide: Played = { keys: [{ at: 0, seen: false }] };
const from = (at: number): Played =>
	at === 0
		? { keys: [{ at: 0 }] }
		: {
				keys: [
					{ at: 0, seen: false },
					{ at, seen: true },
				],
			};
const until = (at: number): Played => ({
	keys: [{ at: 0 }, { at, seen: false }],
});
const during = (start: number, end: number): Played => ({
	keys: [
		{ at: 0, seen: false },
		{ at: start, seen: true },
		{ at: end, seen: false },
	],
});
const slide = (places: number): Played => ({
	keys: [
		{ at: 0, to: [-0.77 * places, 0, 0] },
		{ at: 0.84, to: [0, 0, 0], way: "out" },
	],
});
const twoGaps = { gallium: hide, germanium: hide };
const alOnly = { ...twoGaps, others: hide, zinc: hide, arsenic: hide };
const panAxis: V = [0, 1.54, 0];
/** Both pans turn back about the pins of the beam so that all six cubes stay level. */
function balance(measured: boolean): Plays {
	const angles = measured
		? ([
				[0, 0],
				[0.6, 0],
				[1.9, -1.6],
			] as const)
		: ([
				[0, 9],
				[1, 9],
				[1.5, 7.2],
				[2.5, 5.4],
				[3.5, 3.6],
				[4.5, 1.8],
				[5, 1.8],
				[5.5, -0.45],
			] as const);
	const pan = (x: number): Played => ({
		with: "beam",
		about: [x, 1.54, 0],
		keys: angles.map(([at, turn]) => ({ at, turn: -turn })),
	});
	return {
		beam: { about: panAxis, keys: angles.map(([at, turn]) => ({ at, turn })) },
		left: pan(-1),
		right: pan(1),
		metalblock: { with: "right", keys: [{ at: 0 }] },
		mark: measured ? hide : { with: "right", keys: [{ at: 0 }] },
		...Object.fromEntries(
			Array.from({ length: 6 }, (_, i) => [
				`water-${i}`,
				{
					with: "left",
					keys:
						measured || i === 0
							? [{ at: 0 }]
							: [
									{ at: 0, seen: false },
									{ at: i - 0.28, seen: true, way: "jump", to: [0, 0.145, 0] },
									{ at: i, to: [0, 0, 0], way: "in" },
								],
				} satisfies Played,
			]),
		),
	};
}
/** The melt spreads across the bottom of the dish as the crystal shrinks. `size`: how large it is made, of that on a floor. */
function melt(liquid: boolean, size = 1): Played {
	const keys: Key[] = Array.from({ length: 41 }, (_, i) => {
		const t = i / 40;
		return { at: 0.4 + 3 * t, size: Math.cbrt(liquid ? t : 1 - t) };
	});
	return { about: [0, 0.058 * size, 0], keys };
}
export const melts = (size?: number) =>
	({ crystal: melt(false, size), pool: melt(true, size) }) satisfies Plays;
const pieces: Plays = Object.fromEntries(
	Array.from({ length: 6 }, (_, i) => [
		`piece-${i}`,
		{
			about: [(i - 2.5) * 0.34, 0.112, 0],
			keys: [
				{ at: 0.4 },
				{ at: 1.6, to: [(2.5 - i) * 0.34, 0, 0], size: 0, way: "in" },
			],
		} satisfies Played,
	]),
);
const bars = (step: 0 | 1 | 2) => {
	const grow = (at: number): Played => ({
		about: [-1.47, 0, 0],
		keys: [
			{ at, size: [0, 1, 1] },
			{ at: at + 1.25, size: 1, way: "out" },
		],
	});
	return {
		rough: step === 0 ? grow(0.25) : from(0),
		"rough-value": from(step === 0 ? 1.5 : 0),
		range: step === 1 ? from(0.4) : hide,
		once: step === 2 ? grow(0.4) : hide,
		"once-value": step === 2 ? from(1.65) : hide,
		twice: step === 2 ? grow(2.7) : hide,
		"twice-value": step === 2 ? from(3.95) : hide,
		mean: step === 2 ? from(5.1) : hide,
		average: step === 2 ? from(5.1) : hide,
	} satisfies Plays;
};
/** The front grows from the bottom; the surface keeps its shape as the stream shortens. */
function compareBoxes() {
	const fill = 9,
		full = 11,
		total = 16;
	const side = 0.55;
	return {
		sides: until(5),
		middle: during(3, 5),
		boxes: during(5, total),
		metal: {
			keys: [
				{ at: 0, seen: false, to: [0, 0.62, 0] },
				{ at: 6.2, seen: true },
				{ at: 6.7 },
				{ at: 7.6, to: [0, 0, 0], way: "in" },
				{ at: total, seen: false },
			],
		},
		"metal-mass": during(7.9, total),
		tap: during(fill - 0.4, full + 0.4),
		water: {
			about: [0, 0.6, 0],
			keys: [
				{ at: 0, seen: false, size: [1, 0, 1] },
				{ at: fill, seen: true },
				{ at: full, size: 1 },
				{ at: total, seen: false },
			],
		},
		surface: {
			keys: [
				{ at: 0, seen: false, to: [0, -side, 0] },
				{ at: fill, seen: true },
				{ at: full, to: [0, 0, 0] },
				{ at: total, seen: false },
			],
		},
		stream: {
			about: [0, 1.53, 0],
			keys: [
				{ at: 0, seen: false },
				{ at: fill, seen: true },
				{ at: full, seen: false, size: [1, 1 - side / 0.88, 1] },
			],
		},
		"water-mass": during(full + 2, total),
		six: from(total),
	} satisfies Plays;
}
/** Follow only the third nucleus. Each emitted alpha takes two positive charges with it. */
function chain(): Plays {
	const core: Key[] = [
		{ at: 0, seen: false },
		{ at: 2.8, seen: true },
		{ at: 3.65, to: [-1.38, 0, 0], way: "out" },
	];
	const prompt: Key[] = [{ at: 0, seen: false }];
	const steps: Record<string, Played> = { "step-0": from(3.65) };
	let answer = 0;
	for (let i = 0; i < 6; i++) {
		const at = 5 + i * 4;
		const arrival = at + 0.65;
		answer = arrival + 2;
		core.push({ at }, { at: arrival, to: [0.46 * (i - 2), 0, 0], way: "out" });
		prompt.push({ at: arrival, seen: true }, { at: answer, seen: false });
		steps[`alpha-${i}`] = {
			keys: [
				{ at: 0, seen: false },
				{ at, seen: true },
				{ at: at + 0.6, to: [-0.13, 0.46, 0], way: "out" },
				{ at: at + 0.66, seen: false },
			],
		};
		steps[`step-${i + 1}`] = from(answer);
	}
	const approach = (side: number): Played => ({
		keys: [
			{ at: 2 },
			{ at: 2.8, to: [side * 0.39, 0, 0], seen: false, way: "in" },
		],
	});
	return {
		zinc: approach(1),
		bismuth: approach(-1),
		core: { about: [0, 1.31, 0], keys: core },
		prompt: { with: "core", keys: prompt },
		name: from(answer + 2),
		...steps,
	};
}

export const mendeleev = {
	suitgap: {
		...moves,
		label: "ハートとスペードの二段",
		means: "Two rows of cards, with two or one missing",
		size: [3.6, 2, 0.031],
		...choices(
			"suitgap",
			"make room for two cards, deal them, or find the missing three",
			{
				"two-gaps": { "spade-5": slide(2), "spade-3": hide, "spade-4": hide },
				"deal-two": { "spade-3": from(0.4), "spade-4": from(1.1) },
				"one-gap": {
					"spade-4": slide(1),
					"spade-5": slide(1),
					"spade-3": from(2.3),
				},
			},
		),
	},
	elementfolio: {
		...moves,
		label: "一八六九年の表の一部とペン",
		means: "The two question marks in the 1869 table",
		size: [2.16, 0.35, 1.18],
		straight: 4,
		plays: { "": { entries: from(1) } },
	},
	atomfoil: {
		...moves,
		label: "アルミホイルと粒の模型",
		means: "Two particles stand out from a model of aluminium foil",
		size: [2.36, 0.469, 1.26],
		straight: 3,
		plays: {
			"": {
				atoms: from(0.4),
				"row-0": from(0.4),
				"row-1": from(0.4),
				"row-2": from(0.4),
				"row-3": from(0.4),
				pair: {
					about: [0.565, 0.19, 0],
					keys: [
						{ at: 0, seen: false },
						{ at: 0.4, seen: true },
						{ at: 1.5 },
						{ at: 2.6, to: [0, 0.24, 0], size: 1.94, way: "out" },
					],
				},
			},
		},
	},
	oxygenrows: {
		...moves,
		version: 2,
		label: "酸素の数を比べる札",
		means:
			"Rows three and five, with the oxygen ratio per two atoms of each element",
		size: [3.6, 2, 0.039],
		...choices(
			"oxygenrows",
			"compare the oxides, leave two places and fill them one by one",
			{
				"top-row": { ...alOnly, others: from(1.25) },
				"two-gaps": { ...twoGaps, arsenic: slide(2) },
				"try-ga": {
					germanium: hide,
					gallium: {
						about: [-0.385, 0.555, 0],
						keys: [
							{ at: 0, seen: false },
							{ at: 0.4, seen: true, to: [0.385, -0.07, 0.12], size: 0.78 },
							{ at: 3.5 },
							{ at: 4.4, to: [0, -0.07, 0.12], turn: -9, way: "out" },
						],
					},
				},
				"seat-ga": {
					germanium: hide,
					gallium: {
						about: [-0.385, 0.555, 0],
						keys: [
							{ at: 0, to: [0, -0.07, 0.12], size: 0.78, turn: -9 },
							{ at: 0.48, to: [0, 0, 0], size: 1, turn: 0, way: "in" },
						],
					},
				},
				"seat-ge": { germanium: from(0.55) },
			},
		),
	},
	massgap: {
		...moves,
		label: "名前の代わりに横棒がある表",
		means: "Predicted weights in the two places between 65 and 75",
		size: [3.6, 2, 0.021],
		plays: {
			"": {
				grid: {
					keys: [{ at: 0 }, { at: 2.5, seen: false }, { at: 10, seen: true }],
				},
				weights: { with: "grid", ...from(0.8) },
				dates: during(2.5, 10),
				revised: during(4.5, 10),
				kept: during(7.5, 10),
			},
		},
	},
	samevolume: {
		...moves,
		label: "同じ大きさの水と金属の予想",
		means:
			"At the predicted volume, compare 11.5 g of water with 68 g of metal, then six such volumes with one",
		size: [3.6, 2, 0.034],
		plays: { "": compareBoxes() },
	},
	waterbeam: {
		...moves,
		label: "水六つと金属一つの天びん",
		means: "One block of metal and its volume in water six times over",
		size: [3.54, 1.72, 0.895],
		straight: 0.45,
		...choices(
			"waterbeam",
			"compare the prediction with the mean of two measurements",
			{ "six-waters": balance(false), "just-under": balance(true) },
		),
	},
	orescope: {
		...moves,
		label: "鉱石と分光器",
		means: "Blende, a spark and the two tubes of a spectroscope",
		size: [2.72, 0.99, 1.18],
		straight: 1.45,
		plays: { "": { spark: from(0.5) } },
	},
	violetrays: {
		...moves,
		label: "見本にない紫の線",
		means: "The violet lines at 417 and 403 against a comparison drawing",
		size: [3.6, 2, 0.033],
		...choices(
			"violetrays",
			"find the first line, isolate it, then see the second",
			{
				"find-line": {
					first: {
						about: [-1.067, 0.634, 0],
						keys: [
							{ at: 0, seen: false },
							{ at: 0.35, seen: true, size: [0.37, 1, 1] },
							{ at: 4.35 },
							{ at: 4.5, size: 1 },
						],
					},
					known: until(4.5),
					second: hide,
				},
				"next-line": { known: hide, second: from(0.65) },
			},
		),
	},
	galliumdrop: {
		...moves,
		label: "皿の上でとけるガリウム",
		means: "A solid crystal melts into a silvery bead on a dish",
		size: [1.28, 0.404, 1.28],
		straight: 1.2,
		plays: { "": melts() },
	},
	porepair: {
		...moves,
		label: "すきまがある場合の断面図",
		means: "A possible source of error, cavities in one of two equal volumes",
		size: [3.6, 2, 0.027],
		plays: { "": { pores: from(0.65) } },
	},
	sixsamples: {
		...moves,
		label: "六つの試料と一かたまり",
		means: "Six small samples become one ingot",
		size: [2.22, 0.248, 0.84],
		straight: 1.65,
		plays: {
			"": {
				...pieces,
				ingot: {
					about: [0, 0.112, 0],
					keys: [
						{ at: 0.65, size: 0 },
						{ at: 1.6, size: Math.cbrt(6) },
					],
				},
			},
		},
	},
	densitybars: {
		...moves,
		label: "水を一とした重さの物差し",
		means: "Specific gravity compared with six, on one fixed scale",
		size: [3.6, 2, 0.034],
		...choices(
			"densitybars",
			"rough value, range and two measurements of one ingot",
			{
				"first-weighing": bars(0),
				"spread-out": bars(1),
				"weigh-twice": bars(2),
			},
		),
	},
	columnnh: {
		...moves,
		label: "アルミからニホニウムへ",
		means: "Group thirteen of the modern table, with a place kept for nihonium",
		size: [3.6, 2, 0.029],
		...choices("columnnh", "follow the column, then put in its last element", {
			"down-column": {
				guide: {
					keys: [
						{ at: 0, to: [0, -0.334, 0] },
						{ at: 1, to: [0, -0.501, 0] },
						{ at: 2 },
						{ at: 3.5, to: [0, -1.002, 0] },
					],
				},
				nihonium: hide,
			},
			"seat-nh": { guide: hide, unknown: until(0.65), nihonium: from(0.65) },
		}),
	},
	sixsteps: {
		...moves,
		label: "百十三から百一までの六回",
		means: "The six alpha decays recorded for the third nucleus",
		size: [3.6, 2, 0.041],
		plays: { "": chain() },
	},
} as const satisfies Record<string, Model>;
