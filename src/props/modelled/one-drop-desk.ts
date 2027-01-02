/** What is done and shown on the tables of One Drop, close to. See scripts/stage-props/onedrop_desk.py. */
import { still, views } from "./fields";
import type { Model } from "./plans";
import type { Played, Plays } from "./playing";

const from = (at: number): Played => ({
	keys: [
		{ at: 0, seen: false },
		{ at, seen: true },
	],
});

/** A drop comes out of the pipe, falls, and goes out into the water. */
const FALLS = 1.5;
const X = -0.03;
const drips: Plays = {
	flask: from(0.01),
	hold: {
		about: [X, 0.12, 0],
		keys: [
			{ at: 0, to: [0.1, 0.06, 0.02], seen: false },
			{ at: 0.02, seen: true },
			{ at: 0.8, to: [0, 0, 0], way: "out" },
			{ at: 2.8 },
			{ at: 3.8, to: [0.09, 0.05, 0.02] },
		],
	},
	drop: {
		about: [X, 0.115, 0],
		keys: [
			{ at: 0, size: 0, seen: false },
			{ at: 0.9, seen: true },
			{ at: FALLS, size: 1 },
			{ at: FALLS + 0.18, to: [0, -0.07, 0], way: "in" },
			{ at: FALLS + 0.19, seen: false },
		],
	},
	...Object.fromEntries(
		[0, 1].map((k) => [
			"stain-" + k,
			{
				about: [X, 0.0385, 0],
				keys: [
					{ at: 0, size: 0.02, seen: false },
					{ at: FALLS + 0.18, seen: true },
					{ at: FALLS + 3.6, size: 1, way: "out" },
				],
			} satisfies Played,
		]),
	),
};

/** Where each line of the book begins and how long it is, and the second at which it is begun; the quill goes before the ink. */
const LINES = [
	{ y: 0.104, long: 0.13, at: 1.1 },
	{ y: 0.053, long: 0.18, at: 2.2 },
	{ y: 0, long: 0.235, at: 3.4 },
	{ y: -0.045, long: 0.215, at: 4.6 },
	{ y: -0.088, long: 0.14, at: 5.7 },
] as const;
const [LEFT, TOP, PAGE] = [0.03, 0.104, 0.05];
const WRITES = 0.9;
const writes: Plays = {
	...Object.fromEntries(
		LINES.map(({ y, at }, i) => [
			"line-" + i,
			{
				about: [LEFT - 0.004, PAGE, -y],
				keys: [
					{ at: 0, size: [0.01, 1, 1], seen: false },
					{ at, seen: true },
					{ at: at + WRITES, size: 1 },
				],
			} satisfies Played,
		]),
	),
	quill: {
		keys: [
			{ at: 0, to: [0, 0, 0] },
			...LINES.flatMap(({ y, long, at }) => [
				{ at, to: [0, 0.002, TOP - y] as [number, number, number] },
				{
					at: at + WRITES,
					to: [long, 0.002, TOP - y] as [number, number, number],
				},
			]),
			// (Off the page, for what is written there to be read.)
			{ at: 7.3, to: [0.42, 0.06, 0.3], way: "out" },
		],
	},
};

/** The end of the thread melts, and draws itself together into a bead. */
const melts: Plays = {
	flame: {
		about: [-0.09, 0.172, 0],
		keys: Array.from({ length: 121 }, (_, i) => ({
			at: i * 0.2,
			size: [
				1 + 0.05 * Math.sin(i * 2.1),
				1 + 0.09 * Math.sin(i * 1.3) + 0.04 * Math.sin(i * 3.1),
				1,
			] as [number, number, number],
		})),
	},
	hold: {
		keys: [
			{ at: 0, to: [0.07, 0.01, 0.02] },
			{ at: 0.9, to: [0, 0, 0], way: "out" },
			{ at: 13 },
			{ at: 14.5, to: [0.05, 0.02, 0.03] },
		],
	},
	bead: {
		with: "hold",
		about: [-0.082, 0.214, 0.004],
		keys: [{ at: 0, size: 0.1 }, { at: 2.8 }, { at: 6.6, size: 1, way: "out" }],
	},
};

/** Its lid goes up, slowly. */
const opens: Plays = {
	lid: {
		about: [0, 0.054, -0.12],
		keys: [{ at: 0, tip: 72 }, { at: 0.5 }, { at: 2.1, tip: 0, way: "out" }],
	},
};

/** From Holland over to the Thames, up and down on the waves. */
const WAY = [
	[0, 0],
	[-0.0584, -0.0083],
	[-0.1241, 0.0094],
	[-0.1825, 0.0507],
	[-0.23, 0.0555],
] as const;
const sails: Plays = {
	ship: {
		about: [0.1132, 0.005, -0.0094],
		keys: Array.from({ length: 41 }, (_, i) => {
			const u = (i / 40) * (WAY.length - 1);
			const k = Math.min(WAY.length - 2, Math.floor(u));
			const [a, b] = [WAY[k]!, WAY[k + 1]!];
			return {
				at: 0.6 + i * 0.14,
				to: [
					a[0] + (b[0] - a[0]) * (u - k),
					0.0012 * Math.sin(i * 1.3),
					a[1] + (b[1] - a[1]) * (u - k),
				] as [number, number, number],
			};
		}),
	},
};

/** When the water of a pea is beside it, how many grains of millet that is, and what it comes to. */
export const PEA = { large: 2.5, times: 5.3, whole: 8.3 };
const grows = (about: [number, number, number], at: number): Played => ({
	about,
	keys: [
		{ at: 0, size: 0.2, seen: false },
		{ at: at - 0.35, seen: true },
		{ at, size: 1, way: "out" },
	],
});
const adds: Plays = {
	large: grows([0.95, 2.14, 0], PEA.large),
	...Object.fromEntries(
		Array.from({ length: 8 }, (_, i) => [
			"swarm-" + i,
			{
				about: [1.6, 2.14, 0],
				keys: [
					{ at: 0, turn: 45 * i, seen: false },
					{ at: PEA.large + 0.3 + 0.12 * i, seen: true },
					{ at: 40, turn: 45 * i + (i % 2 ? 60 : -60) },
				],
			} satisfies Played,
		]),
	),
	times: grows([-0.86, 2.2, 0], PEA.times),
	whole: grows([0.1, 1.1, 0], PEA.whole),
};

export const oneDropDesk = {
	lenshand: {
		version: 3,
		label: "レンズの顕微鏡を持つ手",
		means:
			"A forearm on its elbow, and in its hand, upright, the small microscope of one lens between two plates: of brass, and once it comes open a thin pipe of glass with water stands at its pin; or of silver, with a small thing stuck to its pin already",
		size: [0.687, 1.313, 0.605],
		straight: 0.03,
		can: ["comeOpen"],
		pages: { any: { from: 1.1, to: 1.313, wide: 0.4 } },
		...views("lenshand", "of brass, with water; or of silver, with a thing", {
			"water-pipe": {
				brass: still,
				hand: still,
				"sleeve-brown": still,
				pipe: {
					keys: [
						{ at: 0, to: [0.1, 0.05, 0.08], seen: false },
						{ at: 0.05, seen: true },
						{ at: 1.1, to: [0, 0, 0], way: "out" },
					],
				},
			},
			"silver-ready": {
				silver: still,
				hand: still,
				"sleeve-green": still,
				seen: still,
			},
		}),
	},
	vinegardrip: {
		version: 2,
		label: "細いくだから、酢を一滴落とす手",
		means:
			"On a striped cloth a white dish of water and a round open flask of brown vinegar; a hand with a thin pipe comes and lets one drop fall into the dish",
		size: [0.626, 0.517, 0.591],
		can: ["comeOpen"],
		pages: { any: { from: 0, to: 0.24, wide: 0.46 } },
		plays: { "": drips },
	},
	minutebook: {
		version: 3,
		label: "疑いは無いと書く、議事録",
		means:
			"The book of the Royal Society, open: once it comes open a quill writes on its right page, large, that there was no longer any doubt of Mr. Leewenhoeck's discovery",
		size: [0.624, 0.233, 0.581],
		straight: 0,
		can: ["comeOpen"],
		pages: { any: { from: 0, to: 0.05, wide: 0.5 } },
		plays: { "": writes },
	},
	threadlamp: {
		version: 2,
		label: "ろうそくで、ガラスの糸をとかす手",
		means:
			"A candle in its stick, threads and small beads of glass before it, and a hand that holds the end of a thread into the flame; once it comes open a round bead grows at that end",
		size: [0.812, 0.261, 0.258],
		straight: 0.07,
		can: ["comeOpen"],
		pages: { any: { from: 0.06, to: 0.27, wide: 0.36 } },
		plays: { "": melts },
	},
	beadscope: {
		version: 1,
		label: "小さなレンズ一つの、学者の顕微鏡",
		means:
			"A microscope with one tiny lens in a black disc on a brass pillar, a thin pipe of glass under it, a lamp and a globe of water, and a cup of pepper-water",
		size: [0.605, 0.465, 0.211],
		can: [],
		peeps: [0, 0.455, -0.095],
	},
	silverbox: {
		version: 2,
		label: "会員のしるしが入った、銀の箱",
		means:
			"A flat silver box; once it comes open its lid goes up, with a coat of arms on it, and in it lies a written sheet of vellum with a big red seal that hangs from it",
		size: [0.34, 0.282, 0.24],
		straight: 0.6,
		can: ["comeOpen"],
		plays: { "": opens },
	},
	seaway: {
		version: 2,
		label: "オランダからロンドンへの海図",
		means:
			"A map of the sea between England and Holland with LONDON and DELFT written on it; once it comes open a small ship goes over with a sealed letter",
		size: [0.665, 0.085, 0.41],
		straight: 0,
		can: ["comeOpen"],
		plays: { "": sails },
	},
	peadrop: {
		version: 1,
		straight: 0,
		label: "キビの一滴と、エンドウ豆の一滴",
		means:
			"As much water as a grain of millet with 30000 under it; once it comes open, beside a pea as much water as that, then × 91, and 2730000 large under all; to be put on the floor of a wide dark room by itself",
		size: [8, 3.6, 0.041],
		can: ["comeOpen"],
		pages: { any: { from: 0.5, to: 2.9, wide: 4.6 } },
		plays: { "": adds },
	},
} as const satisfies Record<string, Model>;
