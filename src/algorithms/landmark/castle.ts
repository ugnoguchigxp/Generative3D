/** A castle of Europe: walls round a yard, towers at their corners, a gate between two of them, and a keep. */
import { bar, board, turned, within, type Of, type Rgb } from "../house/pieces";
import type { Asked, Values } from "../values";
import { room } from "./church";
import { curtain, gate, keep, tower, type Site } from "./fort";
import {
	HOME,
	lid,
	manyIn,
	ringOf,
	seedOf,
	sidesOf,
	type Told,
	type Work,
} from "./kit";
import { rectOf } from "./pylon";

const tints = {
	grey: [0.55, 0.54, 0.51],
	honey: [0.64, 0.565, 0.44],
	pale: [0.69, 0.665, 0.61],
} as const satisfies Record<string, Rgb>;
export const castleValues = {
	wide: {
		means: "how wide it is, between the middles of its corner towers",
		usual: 56,
		least: 30,
		most: 130,
	},
	deep: {
		means: "how deep it is, the same way",
		usual: 48,
		least: 26,
		most: 130,
	},
	walls: {
		means: "how high its walls are, up to where one walks on them",
		usual: 9,
		least: 5,
		most: 16,
	},
	towers: { means: "how high its towers are", usual: 15, least: 7, most: 34 },
	thick: {
		means: "how thick its corner towers are",
		usual: 8,
		least: 5,
		most: 14,
	},
	shape: {
		means: "what its towers are like from above",
		usual: "round",
		of: ["round", "square"],
	},
	between: {
		means: "towers between two corners, on the sides and at the back",
		usual: 1,
		least: 0,
		most: 4,
		whole: true,
	},
	roofs: {
		means: "whether its towers have pointed roofs",
		usual: "open",
		of: ["open", "pointed"],
	},
	keep: {
		means: "what the strongest tower in it is like",
		usual: "square",
		of: ["square", "round", "none"],
	},
	high: { means: "how high that one is", usual: 25, least: 12, most: 42 },
	hall: {
		means: "whether a hall stands in its yard",
		usual: "yes",
		of: ["yes", "no"],
	},
	stone: {
		means: "what it is built of",
		usual: "grey",
		of: Object.keys(tints) as (keyof typeof tints)[],
	},
} as const satisfies Values;

export function castle(work: Work, v: Asked<typeof castleValues>): Told {
	const { out, chance, detail } = work;
	const told: Told = [];
	const wall: Of = {
		stuff: "rubble",
		tint: tints[v.stone],
		seed: seedOf(chance),
	};
	const plain: Of = {
		stuff: "ashlar",
		tint: tints[v.stone].map((c) => Math.min(0.78, c * 1.1)) as unknown as Rgb,
		seed: seedOf(chance),
	};
	const roof: Of = {
		stuff: "slate",
		tint: [0.35, 0.37, 0.4],
		seed: seedOf(chance),
	};
	const site: Site = {
		work,
		wall,
		plain,
		roof,
		round: v.shape === "round",
		pointed: v.roofs === "pointed",
	};
	const { wide, deep, walls: high } = v;
	let towers = v.towers;
	if (towers < high + 1.5) {
		towers = high + 1.5;
		told.push(
			`towers are ${towers}, not ${v.towers}: they stand over the walls between them`,
		);
	}
	const small = v.thick * 0.86;
	const fits = (long: number) =>
		Math.max(0, Math.floor((long - v.thick) / (small + 5)) - 0);
	const thick = Math.min(3, 1.4 + high * 0.13);
	let gave = false;
	for (const [s, { own, wide: long }] of sidesOf(
		HOME,
		[0, 0],
		wide,
		deep,
	).entries()) {
		const many = Math.min(v.between, fits(long));
		if (s) gave ||= many < v.between;
		const inner = long / 2;
		// (The outer face of a wall stands back from that of the towers at its ends.)
		const face = within(own, [0, 0, v.thick * 0.12]);
		if (!s) {
			const w = Math.min(small, (wide - v.thick) * 0.24);
			gate(site, face, high, w, thick);
			const half = Math.min(4, high * 0.42) / 2 + 0.6;
			curtain(site, face, [-inner, -half], high, thick);
			curtain(site, face, [half, inner], high, thick);
			continue;
		}
		curtain(site, face, [-inner, inner], high, thick);
		for (let k = 0; k < many; k++)
			tower(
				site,
				within(own, [-inner + (long * (k + 1)) / (many + 1), 0, 0]),
				small,
				towers * 0.92,
			);
	}
	if (gave)
		told.push(
			`fewer than ${v.between} towers stand between two corners: there is no room for more`,
		);
	for (const [x, z] of rectOf([0, 0], wide, deep))
		tower(site, within(HOME, [x, 0, z]), v.thick, towers);
	// The yard: the keep to the back, a hall along one wall, and a well.
	const room_ = { wide: wide - v.thick - 6, deep: deep - v.thick - 6 };
	const most = Math.min(room_.wide * 0.62, room_.deep * 0.6) / 0.72;
	const tall = Math.min(v.high, most);
	if (v.keep !== "none" && tall < 9)
		told.push("keep is none: the yard is too small for one");
	else if (v.keep !== "none") {
		if (tall < v.high)
			told.push(
				`high is ${tall.toFixed(1)}, not ${v.high}: the keep has to go into the yard`,
			);
		const at = within(HOME, [
			wide * 0.08,
			0,
			-deep / 2 + v.thick * 0.5 + tall * 0.36 + 3,
		]);
		if (v.keep === "square") keep(site, at, tall);
		else
			tower(
				{ ...site, round: true },
				at,
				tall * (site.pointed ? 0.5 : 0.62),
				site.pointed ? Math.min(tall * 0.58, tall * 0.75 - 4) : tall - 1.65,
				{ tip: tall - 1.1 },
			);
	}
	if (v.hall === "yes") {
		const long = Math.min(24, room_.deep * 0.6);
		const w = Math.min(8, room_.wide * 0.2);
		const f = within(HOME, [-wide / 2 + thick + w / 2 + 0.2, 0, deep * 0.08]);
		const trim: Of = { ...plain, stuff: "plaster" };
		const eaves = Math.min(5, high * 0.62);
		const bays = manyIn(long, 4);
		room(work, f, {
			wide: w,
			from: -long / 2,
			to: long / 2,
			eaves,
			pitch: 1.1,
			bays,
			window: (x) => ({
				x,
				y: eaves * 0.3,
				wide: 1.1,
				high: eaves * 0.52,
				head: "round",
				deep: 0.4,
				fill: "glass",
				lights: 2,
				round: { ...trim, wide: 0.16, out: 0.05 },
			}),
			doors: [
				[
					bays - 1,
					{
						x: 0,
						y: 0,
						wide: 1.5,
						high: Math.min(2.6, eaves * 0.7),
						head: "round",
						deep: 0.4,
						fill: "door",
						round: { ...trim, wide: 0.22, out: 0.06 },
					},
				],
			],
			wall,
			trim,
			cover: {
				stuff: "flat-tile",
				tint: [0.5, 0.36, 0.29],
				seed: seedOf(chance),
			},
			front: {
				openings: [
					{
						x: 0,
						y: eaves * 0.34,
						wide: w * 0.24,
						high: eaves * 0.7,
						head: "round",
						deep: 0.4,
						fill: "glass",
						lights: 2,
						round: { ...trim, wide: 0.18, out: 0.05 },
					},
				],
			},
			back: { openings: [] },
		});
		board(
			out,
			f,
			[w * 0.12, eaves, -long * 0.3],
			[w * 0.12 + 1.1, eaves + (w / 2) * 1.1 + 1.6, -long * 0.3 + 1.1],
			wall,
			{ laid: true },
		);
	}
	if (detail) {
		const f = within(HOME, [wide * 0.2, 0, deep * 0.16]);
		turned(
			out,
			f,
			[0, 0, 0],
			[
				[1.25, 0],
				[1.25, 0.9],
				[1.3, 0.92],
				[1.3, 1.05],
				[0.9, 1.05],
				[0.88, 0.2],
			],
			plain,
			14,
		);
		lid(out, f, ringOf(14, 0.9), 0.25, {
			stuff: "dark",
			tint: [0.09, 0.085, 0.08],
		});
		const wood: Of = { stuff: "timber", tint: [0.38, 0.3, 0.23], seed: 5 };
		for (const side of [1, -1])
			bar(
				out,
				f,
				[side * 1.1, 0.9, 0],
				[side * 1.1, 2.8, 0],
				0.14,
				0.14,
				wood,
				[1, 0, 0],
			);
		bar(out, f, [-1.3, 2.4, 0], [1.3, 2.4, 0], 0.16, 0.16, wood);
	}
	return told;
}
