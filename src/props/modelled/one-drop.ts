/** The close-ups in One Drop. See scripts/stage-props/onedrop.py. */
import { still, views } from "./fields";
import { oneDropDesk } from "./one-drop-desk";
import { oneDropHands } from "./one-drop-hands";
import { oneDropLife } from "./one-drop-life";
import { oneDropSeen } from "./one-drop-seen";
import { oneDropViews } from "./one-drop-views";
import type { Model } from "./plans";
import type { Plays } from "./playing";

// Advance the pen and the end of the ink together, pausing between words.
const strokes = [0, 0.12, 0.3, 0.3, 0.43, 0.56, 0.56, 0.74, 0.9, 1];
const writing: Plays = {
	letter: still,
	ink: {
		about: [-0.225, 0.027, 0.088],
		keys: strokes.map((x, i) => ({ at: i * 0.3, size: [x, 1, 1] })),
	},
	quill: {
		keys: strokes.map((x, i) => ({
			at: i * 0.3,
			to: [0.264 * x, 0, -0.003 * x - (i % 2 ? 0 : 0.003)],
		})),
	},
};
const crossing = (from: number): Plays => ({
	coast: still,
	post: {
		keys: [
			{ at: 0, to: [from, 0, 0.045] },
			{ at: 0.55 },
			{ at: 2.15, to: [0, 0, -0.067], way: "in" },
			{ at: 3.75, to: [-from, 0, 0.045], way: "out" },
		],
	},
});

export const oneDrop = {
	...oneDropDesk,
	...oneDropHands,
	...oneDropLife,
	...oneDropSeen,
	...oneDropViews,
	inkpost: {
		version: 2,
		label: "羽根ペンと海を渡る手紙",
		means:
			"A quill writing a letter, or a sealed letter travelling between two towns",
		size: [0.61, 0.115, 0.722],
		straight: 2.4,
		can: ["comeOpen"],
		...views("inkpost", "write a letter or follow its journey", {
			"quill-pen": writing,
			"to-london": crossing(0.2),
			"to-delft": crossing(-0.2),
		}),
	},
	linenpool: {
		version: 1,
		label: "布の上の一滴とコショウの器",
		means:
			"A magnified drop on a glass slip over striped linen, with a shallow bowl of pepper water behind",
		size: [0.64, 0.169, 0.48],
		can: [],
	},
	pinlens: {
		version: 1,
		label: "一枚レンズの顕微鏡",
		means:
			"An enlarged brass single-lens microscope on a display stand, with a pin and screws",
		size: [0.29, 0.544, 0.29],
		pages: { any: { from: 0.24, to: 0.544, wide: 0.3 } },
		can: [],
	},
	mouldbook: {
		version: 1,
		label: "カビの図と赤い本",
		means:
			"A plate of magnified mould and the white spot on a separate red leather book",
		size: [0.594, 0.095, 0.414],
		can: [],
	},
	ivorygap: {
		version: 4,
		label: "奥歯の間の白いもの",
		means:
			"Within a mouth, larger than life: four back teeth in their gum, the dark behind them, and something white in the gap between two of them; to be put by itself into a wide dark room",
		full: true,
		size: [2.4, 1.1, 0.67],
		straight: 0,
		pages: { any: { from: 0.03, to: 0.43, wide: 0.6 } },
		can: [],
	},
	threadfinder: {
		version: 1,
		label: "虫めがねと一本の黄色い糸",
		means:
			"A magnifier tracks the gold weft over, under and over three blue threads",
		size: [0.84, 0.19, 0.45],
		straight: 2.4,
		can: ["comeOpen"],
		plays: {
			"": {
				finder: {
					keys: [
						{ at: 0, to: [-0.124, 0, 0] },
						{ at: 0.75 },
						{ at: 1.15, to: [-0.062, 0, 0] },
						{ at: 1.75 },
						{ at: 2.15, to: [0, 0, 0] },
						{ at: 3 },
					],
				},
			},
		},
	},
} as const satisfies Record<string, Model>;
