/** Hands at work in One Drop, close to. See scripts/stage-props/onedrop_hands.py. */
import type { V } from "../../algorithms/vector";
import { still, views } from "./fields";
import type { Model } from "./plans";
import type { Played, Plays } from "./playing";

/** The phial goes down on its side into the lake, and comes up upright with water in it. */
const UNDER = 1.2;
const dips: Plays = {
	hold: {
		// (About the wrist.)
		about: [0.06, 0.28, 0],
		keys: [
			// (Until then nobody's hand is there.)
			{ at: 0, to: [0, 0.42, 0.1], seen: false },
			{ at: 0.05, seen: true },
			{ at: 0.4, to: [0.12, 0.06, 0.02], turn: -12 },
			{ at: 0.8, to: [0.27, -0.2, 0], turn: -52, way: "in" },
			{ at: 1.5, to: [0.22, -0.22, -0.02], turn: -60 },
			{ at: 2.2, to: [0.1, 0.04, 0.03], turn: -6, tip: -8, way: "out" },
			// (Held up so that whoever is over it sees what is in it.)
			{ at: 2.9, to: [0, 0.08, 0.06], turn: 6, tip: -46, way: "out" },
		],
	},
	empty: {
		with: "hold",
		keys: [
			{ at: 0, seen: false },
			{ at: 0.05, seen: true },
			{ at: UNDER, seen: false },
		],
	},
	full: {
		with: "hold",
		keys: [
			{ at: 0, seen: false },
			{ at: UNDER, seen: true },
		],
	},
	...Object.fromEntries(
		[0.7, 1.15, 1.95].map((from, i) => [
			"ring-" + i,
			{
				about: [0, 0.028, 0],
				keys: [
					{ at: 0, seen: false },
					{
						at: from,
						to: [0.32, 0, 0.02],
						size: [0.05, 1, 0.05],
						seen: true,
						way: "jump",
					},
					{
						at: from + 1.9,
						size: [0.52 + 0.1 * i, 1, 0.52 + 0.1 * i],
						way: "out",
					},
					{ at: from + 1.95, seen: false },
				],
			} satisfies Played,
		]),
	),
	...Object.fromEntries(
		[0, 1, 2].map((i) => [
			"glint-" + i,
			{
				keys: Array.from({ length: 61 }, (_, k) => ({
					at: 0.5 * k,
					to: [
						0.05 * Math.sin(k * 0.6 + 2 * i),
						0.002 * i,
						0.03 * Math.cos(k * 0.5 + i),
					] as V,
				})),
			} satisfies Played,
		]),
	),
};

/** The bead goes into the pipe as the water rises in that. */
const fills: Plays = {
	cloth: still,
	dish: still,
	pipe: still,
	bead: {
		about: [0, 0.02, 0.075],
		keys: [{ at: 0, size: 1 }, { at: 2 }, { at: 3.4, size: 0.02 }],
	},
	rise: {
		about: [0.02, 0.024, 0.02],
		keys: [
			{ at: 0, size: [0.001, 1, 1] },
			{ at: 2 },
			{ at: 3.6, size: 1, way: "out" },
		],
	},
};
/** A drop hangs at the lip of the flask, falls, and goes out into the water. */
const FALLS = 1.5;
const drips: Plays = {
	cloth: still,
	dish: still,
	hold: {
		about: [-0.075, 0.2, -0.064],
		keys: [
			{ at: 0, to: [0.03, 0.02, 0], turn: -16, seen: false },
			{ at: 0.02, seen: true },
			{ at: 0.8, to: [0, 0, 0], turn: 0, way: "out" },
			{ at: 2.6 },
			{ at: 3.6, to: [0.02, 0.02, 0], turn: -18 },
		],
	},
	drop: {
		about: [-0.116, 0.183, -0.064],
		keys: [
			{ at: 0, size: 0, seen: false },
			{ at: 0.9, seen: true },
			{ at: FALLS, size: 1 },
			{ at: FALLS + 0.22, to: [0, -0.135, 0], way: "in" },
			{ at: FALLS + 0.23, seen: false },
		],
	},
	...Object.fromEntries(
		[0, 1].map((k) => [
			"stain-" + k,
			{
				about: [-0.116, 0.0385, -0.064],
				keys: [
					{ at: 0, size: 0.02, seen: false },
					{ at: FALLS + 0.22, seen: true },
					{ at: FALLS + 3.6, size: 1, way: "out" },
				],
			} satisfies Played,
		]),
	),
};

export const oneDropHands = {
	lakedip: {
		version: 2,
		label: "湖の水を、びんにくむ手",
		means:
			"A piece of a whitish lake with green clouds in it, seen from in a boat, and the hand that dips a glass phial into it and takes it up full: out of doors, from above, with `close`",
		size: [3.01, 0.64, 2.58],
		can: ["comeOpen"],
		plays: { "": dips },
	},
	dropwork: {
		version: 2,
		label: "くだに水を入れ、酢を落とす",
		means:
			"On a striped cloth, larger than life: a dish of water, seeds of millet, and as much water as one of them that goes into a thin pipe of glass; or a drop of vinegar that a hand lets fall from a flask into the dish",
		size: [0.72, 0.306, 0.65],
		can: ["comeOpen"],
		...views("dropwork", "fill the pipe, or let the vinegar fall", {
			"fill-pipe": fills,
			"vinegar-drop": drips,
		}),
	},
} as const satisfies Record<string, Model>;
