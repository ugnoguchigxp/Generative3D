/** The balances and the manuscript in Syracuse. Meshes and pivot coordinates in archimedes.py. */
import type { Model } from "./plans";
import type { Key, Played, Plays } from "./playing";

const hidden: Played = { keys: [{ at: 0, seen: false }] };
const still: Played = { keys: [{ at: 0 }] };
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

// Level until it is set going: before then a thing is as at its first key, and the weights are equal.
const rocking = [0, 4, -2, 1, -0.4, 0].map((turn, i) => ({
	at: [0, 0.2, 0.7, 1.2, 1.7, 2.24][i]!,
	turn,
}));
function suspended(x: number): Played {
	return {
		with: "arm",
		about: [x, 1.15, 0],
		keys: rocking.map(({ at, turn }) => ({ at, turn: -turn })),
	};
}

const prints: Plays = Object.fromEntries(
	Array.from({ length: 3 }, (_, i) => [
		"print-" + i,
		{
			keys: [
				{ at: 0, seen: false },
				{ at: 8.1 + i * 0.34, seen: true },
			],
		},
	]),
);

// These are enlarged sections, not readings of a historical instrument.
// For equal mass, volume is inversely proportional to density. The intermediate
// column illustrates an example with 30% silver by mass, as in the NYU notes.
const gold = 10.5 / 19.3;
const alloy = 0.7 * gold + 0.3;
function immersionOf(
	metal: string,
	fraction: number,
	bottom: number,
	height: number,
) {
	const enter = (bottom - 0.97) / 0.72;
	return {
		metal,
		fraction,
		bottom,
		height,
		enter,
		submerged: enter + height / 0.72,
	};
}
export const immersions = {
	silver: immersionOf("silver", 1, 1.069, 0.382),
	gold: immersionOf("gold", gold, 1.104, 0.312),
	crown: immersionOf("leaves", alloy, 1.13, 0.255),
};

function immerse({
	metal,
	fraction,
	bottom,
	height,
	enter,
	submerged,
}: ReturnType<typeof immersionOf>): Plays {
	/** The cord over what goes in, from the frame down to its top: it grows by the metres that that goes down. */
	const cord = (name: string): Played => {
		if (name !== metal) return hidden;
		const long = 1.575 - (name === "leaves" ? 1.47 : bottom + height);
		return {
			about: [0, 1.575, 0],
			keys: [
				{ at: 0 },
				{ at: 1, size: [1, 1 + 0.72 / long, 1] },
				{ at: 1.9 },
				{ at: 3, size: 1 },
			],
		};
	};
	const depth = 1 - 0.3 * fraction;
	const emerge = 1.9 + (1 - submerged) * 1.1;
	// The surface recedes as the solid clears it. The cross section is schematic.
	const out = 1.9 + (1 - enter - (0.766 * (1 - depth)) / 0.72) * 1.1;
	return {
		silver: hidden,
		gold: hidden,
		leaves: hidden,
		"cord-silver": cord("silver"),
		"cord-gold": cord("gold"),
		"cord-leaves": cord("leaves"),
		[metal]: {
			keys: [
				{ at: 0 },
				{ at: 1, to: [0, -0.72, 0] },
				{ at: 1.9 },
				{ at: 3, to: [0, 0, 0] },
			],
		},
		level: {
			about: [0, 0.204, 0],
			keys: [
				{ at: emerge },
				{ at: out, size: [1, depth, 1] },
				{ at: 4.2 },
				{ at: 5.5, size: 1 },
			],
		},
	};
}

const column = (height: number, at: number): Played => ({
	about: [0, 0.122, 0],
	keys: [
		{ at, size: [1, 0, 1] },
		{ at: at + 1.5, size: [1, height, 1] },
	],
});
const compared: Plays = {
	"bar-0": column(1, 0),
	// Let the gold trial finish before displaying its result.
	"bar-1": column(gold, 8.4),
	"bar-2": hidden,
	guide: hidden,
};
const prediction: Plays = {
	"bar-0": still,
	"bar-1": { about: [0, 0.122, 0], keys: [{ at: 0, size: [1, gold, 1] }] },
	"bar-2": column(alloy, 0),
	guide: still,
};

// A 1 kg example with 300 g of the gold replaced by silver. The two
// 200 mm openings are 1.32 m wide in the model, the large ticks 1 mm apart.
const difference = ((300 / 10.5 - 300 / 19.3) * 10) / (Math.PI * 10 ** 2);
const magnify = {
	liquid: { keys: [{ at: 0, to: [0, (1.32 * difference) / 200, 0] }] },
	detail: {
		keys: [
			{ at: 0, seen: false },
			{ at: 0.2, seen: true },
		],
	},
	lower: { with: "detail", ...still },
	upper: {
		with: "detail",
		about: [0, 0.1, 0],
		keys: [
			{ at: 0.4 },
			{ at: 1.45, size: [1, 1 + difference, 1], way: "soft" },
		],
	},
} satisfies Plays;

// The beam is held level during immersion and released below the waterline.
// Positive rotation raises the left. The angle is exaggerated for the demonstration.
function weigh(trial: "one" | "pair" | "swap" | "lift"): Plays {
	const blocks = trial === "one";
	const swapped = trial === "swap" || trial === "lift";
	const tilt = trial === "pair" ? 8 : -8;
	const down = [0, -0.64, 0] as const;
	const keys: Key[] =
		trial === "lift"
			? [
					{ at: 0, to: down, turn: tilt },
					{ at: 0.6, turn: 0, way: "soft" },
					{ at: 2.4, to: [0, 0, 0], way: "soft" },
					{ at: 2.75, turn: 1.5 },
					{ at: 3.15, turn: -0.6 },
					{ at: 3.55, turn: 0 },
				]
			: [
					{ at: 0, turn: 0 },
					{ at: 1.7, to: down, way: "soft" },
					{ at: 2 },
					{ at: 2.7, turn: tilt * 1.18, way: "soft" },
					{ at: 3.12, turn: tilt * 0.94, way: "soft" },
					{ at: 3.5, turn: tilt, way: "soft" },
				];
	const hanging = (x: number): Played => ({
		with: "arm",
		about: [x, 1.94, 0],
		keys: keys.map(({ at, turn, way }) => ({ at, turn: -(turn ?? 0), way })),
	});
	const tag = (sign: number): Played =>
		blocks
			? hidden
			: {
					with: (swapped ? -sign : sign) < 0 ? "cord-0" : "cord-1",
					keys: [{ at: 0, to: [swapped ? -1.84 * sign : 0, 0, 0] }],
				};
	// The alloy crown has thicker leaves. Scale the rise of the water
	// in the matching vessel by the same factor on both weighings.
	const volume = (side: number) =>
		blocks || side !== Number(swapped) ? 1 : 1.12;
	const crown = (side: number): Played =>
		blocks
			? hidden
			: {
					with: "cord-" + side,
					about: [0, 1.28, 0],
					keys: [{ at: 0, size: [1, volume(side), 1] }],
				};
	const water = (side: number): Played => ({
		about: [0, 0.137, 0],
		keys:
			trial === "lift"
				? [
						{ at: 1.15, size: [1, 1 + 0.024 * volume(side), 1] },
						{ at: 1.8, size: 1 },
					]
				: [{ at: 0.58 }, { at: 1.1, size: [1, 1 + 0.024 * volume(side), 1] }],
	});
	return {
		arm: { about: [0, 1.94, 0], keys },
		"cord-0": hanging(-0.92),
		"cord-1": hanging(0.92),
		"tub-0": blocks ? hidden : water(0),
		"tub-1": water(1),
		"gold-0": blocks ? { with: "cord-0", ...still } : hidden,
		"gold-1": blocks ? { with: "cord-1", ...still } : hidden,
		"leaf-0": crown(0),
		"leaf-1": crown(1),
		red: tag(-1),
		white: tag(1),
	};
}

export const archimedes = {
	crownscale: {
		...moves,
		version: 2,
		label: "水に沈める天びん",
		means:
			"Dip one of two weights or compare two marked crowns, exchange sides and lift them out",
		size: [3.16, 2.03, 0.86],
		...choices("crownscale", "which hangers enter the water", {
			one: weigh("one"),
			pair: weigh("pair"),
			swap: weigh("swap"),
			lift: weigh("lift"),
		}),
	},
	rimscale: {
		...moves,
		label: "水面の差を拡大する目盛り",
		means: "Compare two levels across 200 mm openings and magnify a millimetre",
		size: [3.12, 1.423, 0.539],
		plays: { "": magnify },
	},
	wreathscale: {
		...moves,
		version: 3,
		label: "金の葉の冠と天びん",
		means:
			"A wreath and an equal weight of gold hanging directly from a balance",
		size: [1.951, 1.3, 0.567],
		straight: 0.24,
		plays: {
			"": {
				arm: { about: [0, 1.15, 0], keys: rocking },
				gold: suspended(-0.76),
				leaf: suspended(0.76),
			},
		},
	},
	brimwater: {
		...moves,
		version: 5,
		label: "ふちまでのお湯と足あと",
		means: "A bath spills and three wet footprints appear on the tiles",
		size: [2.4, 0.676, 1.32],
		straight: 1.35,
		plays: { "": prints },
	},
	dipvessel: {
		...moves,
		version: 5,
		label: "水を足す器の断面",
		means:
			"A section showing immersion, removal and refilling to the very brim",
		size: [1.54, 1.65, 0.759],
		...choices("dipvessel", "submerge silver, gold or the open wreath", {
			silver: immerse(immersions.silver),
			gold: immerse(immersions.gold),
			crown: immerse(immersions.crown),
		}),
	},
	refillchart: {
		...moves,
		label: "足した水の量",
		means: "Compare the refill volumes below the silver, gold and wreath",
		size: [2.6, 1.52, 0.354],
		straight: 0.32,
		...choices(
			"refillchart",
			"first compare the two metals, then predict and reveal the third volume",
			{
				metals: compared,
				crown: prediction,
			},
		),
	},
} as const satisfies Record<string, Model>;
