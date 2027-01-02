/** The desks in the tale of the hairy patients. Metres as made by scripts/stage-props/booking.py, Y up. */
import { choices, from, hidden, till } from "./darwin";
import type { Model } from "./plans";
import type { Key, Plays } from "./playing";

const desk = {
	version: 1,
	can: ["comeOpen"],
	looksBack: true,
	straight: 0.85,
} as const;
// Include the stationary parts under the same half-turn as the moving ones.
const there = { keys: [{ at: 0 }] } as const;
const signs = Array.from({ length: 8 }, (_, i) => ({
	x: (i - 3.5) * 0.04,
	at: 2.35 + 0.22 * i,
}));
const rest = { to: [0.183, -0.002, -0.07], tip: 54 } as const;
const pen: Key[] = [
	{ at: 1.06, ...rest },
	{ at: 1.4, to: [0.08, 0.082, -0.055], tip: 0, way: "soft" },
	{ at: 1.7, to: [-0.16, 0, -0.044], way: "out" },
	{ at: 2.12, to: [0.16, 0, -0.044] },
	{ at: 2.23, to: [0, 0.04, 0] },
	...signs.flatMap(({ x, at }): Key[] => [
		{ at, to: [x - 0.011, 0, 0.038] },
		{ at: at + 0.12, to: [x + 0.011, 0, 0.038] },
		{ at: at + 0.16, to: [x + 0.012, 0.007, 0.04] },
	]),
	{ at: 4.32, to: [0.17, 0.071, -0.045], way: "soft" },
	{ at: 4.65, ...rest, way: "soft" },
];
const rewrite: Plays = {
	still: there,
	page: there,
	pen: { about: [0, 0.014, 0], keys: pen },
	strike: {
		about: [-0.16, 0.0134, -0.044],
		keys: [
			{ at: 0, seen: false, size: [0.002, 1, 1] },
			{ at: 1.7, seen: true },
			{ at: 2.12, size: 1 },
		],
	},
	...Object.fromEntries(
		signs.map(({ at }, i) => [`sign-${i}`, from(at + 0.08)]),
	),
};
/** The edge of the film travels exactly as far as the roller does. */
const roll = [1.82, 3.28] as const;
const slip = { to: [-0.043, -0.075, 0.165], tip: -36.87 } as const;
const edge = [0.157, 0.0962, -0.0986] as const;
const corner = [0.182, 0.076, -0.072] as const;
const pad = {
	...desk,
	label: "手書きの目標と赤いペン",
	means:
		"A writing pad on a desk. A red pen crosses out the first goal and writes a new one beneath it in the hand of the person at the desk (handle)",
	size: [0.408, 0.137, 0.233],
	plays: { "": rewrite },
	handled: { "": [{ from: 1, to: 4.7, at: [0, 0.054, 0.03], part: "pen" }] },
} as const;
export const booking = {
	planpad: pad,
	bookingpad: {
		...pad,
		label: "予約の仕事の目標と赤いペン",
		means:
			"The employee crosses out the goal of improving a screen and writes the aim of preventing double bookings (handle)",
	},
	skinmodel: {
		...desk,
		label: "シートと塗る道具を試す模型",
		means:
			"A skin practice pad on a tray on a desk. Seen from above so both ways of covering it can be compared",
		size: [0.394, 0.142, 0.208],
		...choices(
			"skinmodel",
			"Lay a drape over the practice pad or roll a protective film onto it",
			{
				"lay-sheet": {
					still: there,
					film: hidden,
					roller: hidden,
					patch: {
						about: [0.135, 0.04, 0],
						keys: [
							{ at: 0, to: [0.045, 0.003, 0], turn: 0, tip: 0 },
							{ at: 1.1 },
							{ at: 1.48, to: [0.042, 0.063, 0.014], turn: 7, tip: 8 },
							{ at: 1.9, to: [0.008, 0.059, 0], tip: 0, turn: 0, way: "soft" },
							{ at: 2.7, to: [0, 0, 0], way: "in" },
						],
					},
				},
				"roll-film": {
					still: there,
					patch: hidden,
					roller: {
						keys: [
							{ at: 1.06, to: [0.17, 0, 0] },
							{ at: 1.36, to: [0.085, 0.052, 0], way: "out" },
							{ at: roll[0], to: [0, 0, 0], way: "soft" },
							{ at: roll[1], to: [0.26, 0, 0], way: "soft" },
						],
					},
					film: {
						about: [-0.13, 0.037, 0],
						keys: [
							{ at: roll[0], size: [0.001, 1, 1] },
							{ at: roll[1], size: 1, way: "soft" },
						],
					},
				},
			},
		),
		handled: {
			"lay-sheet": [
				{ from: 1, to: 2.78, at: [0.133, 0.043, 0], part: "patch" },
			],
			"roll-film": [
				{ from: 1, to: 3.45, at: [-0.102, 0.104, 0.046], part: "roller" },
			],
		},
	},
	colourkit: {
		...desk,
		label: "メークの道具と肌に貼る見本",
		means:
			"A box of theatrical make-up, brushes and a skin sample on a table. A corner of the sample lifts off",
		size: [0.426, 0.038, 0.228],
		plays: {
			"": {
				still: there,
				peel: {
					about: [0.108, 0.035, 0],
					keys: [
						{ at: 1.1 },
						{ at: 2.4, turn: -118, way: "soft" },
						{ at: 3.6 },
						{ at: 4.45, turn: 0, way: "soft" },
					],
				},
			},
		},
		handled: {
			"": [{ from: 1, to: 4.55, at: [0.166, 0.037, 0], part: "peel" }],
		},
	},
	proposals: {
		...desk,
		label: "研究会の六つの提案",
		means:
			"Six numbered folders on a meeting table. A hand slides the last one out of a stack, completing the second row",
		size: [0.429, 0.013, 0.238],
		plays: {
			"": {
				still: there,
				sixth: {
					keys: [
						{ at: 1.24, to: [-0.142, 0.0065, 0] },
						{ at: 1.85, to: [-0.091, 0.029, 0.012], way: "out" },
						{ at: 2.55, to: [0, 0, 0], way: "soft" },
					],
				},
			},
		},
		handled: {
			"": [{ from: 1, to: 2.66, at: [0.185, 0.011, 0.088], part: "sixth" }],
		},
	},
	bookingdesk: {
		...desk,
		straight: 1.2,
		label: "予約の画面と黄色い付箋",
		means:
			"A slanted touch screen facing the clerk. A green slot turns red when booked. The first clerk lifts a yellow slip to the bezel so a neighbour can see the hour",
		size: [0.378, 0.137, 0.284],
		...choices(
			"bookingdesk",
			"Show free slots, post a booking, catch up, or lift the slip after confirmation",
			{
				"both-free": {
					still: there,
					screen: there,
					bezel: there,
					free: there,
					taken: hidden,
					slip: hidden,
					earlier: hidden,
				},
				"post-slip": {
					still: there,
					screen: there,
					bezel: there,
					free: till(0.48),
					taken: from(0.48),
					earlier: there,
					slip: {
						about: edge,
						keys: [
							{ at: 1.1, ...slip },
							{ at: 1.6, to: [-0.045, 0.041, 0.121], tip: -4, way: "out" },
							{ at: 2.25, to: [0, 0.026, 0.021], tip: 0, way: "soft" },
							{ at: 2.52, to: [0, 0, 0], way: "in" },
						],
					},
				},
				// Start from the end of post-slip. The reservation stays visible all the way back to the pad.
				"take-slip": {
					still: there,
					screen: there,
					bezel: there,
					free: hidden,
					taken: there,
					earlier: there,
					slip: {
						about: edge,
						keys: [
							{ at: 1.1, tip: 0 },
							{ at: 1.4, to: [0, 0.026, 0.021], way: "out" },
							{ at: 2.05, to: [-0.045, 0.041, 0.121], tip: -4, way: "soft" },
							{ at: 2.56, ...slip, way: "soft" },
						],
					},
				},
				// A smaller second terminal, with room beside it for the telephone and its cord.
				"catch-up": {
					still: {
						about: [0, 0, 0],
						keys: [{ at: 0, to: [0.089, 0, 0.008], size: 0.82 }],
					},
					bezel: { ...there, with: "still" },
					screen: { ...there, with: "still" },
					free: { ...till(0.82), with: "still" },
					taken: { ...from(0.82), with: "still" },
					slip: hidden,
					earlier: hidden,
				},
			},
		),
		handled: {
			"post-slip": [{ from: 1, to: 2.63, at: corner, part: "slip" }],
			"take-slip": [{ from: 1, to: 2.68, at: corner, part: "slip" }],
		},
	},
} as const satisfies Record<string, Model>;
