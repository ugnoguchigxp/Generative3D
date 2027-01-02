/** More of what is seen through the glass in One Drop, and what stands along the walls. See scripts/stage-props/onedrop_seen.py and onedrop_rooms.py. */
import type { V } from "../../algorithms/vector";
import { still, views } from "./fields";
import type { Model } from "./plans";
import type { Played, Plays } from "./playing";

const MID = 1.5;
/** How large the hair is as the eye alone sees it: a line, beside the thumb. */
const THIN = 0.022;
/** It gropes about, round where the leg begins. */
const gropes = (about: V, by: number, every: number): Played => ({
	about,
	keys: [{ at: 0 }],
	sways: { every, by },
});
const louse: Plays = {
	day: still,
	held: still,
	louse: {
		about: [0, MID, 0],
		keys: Array.from({ length: 40 }, (_, i) => ({
			at: i * 0.8,
			to: [0.012 * Math.sin(i * 1.9), 0.014 * Math.sin(i * 1.9 + 0.4), 0],
			turn: 1.6 * Math.sin(i * 1.3),
		})),
	},
	...Object.fromEntries(
		([0, 1, 2] as const).flatMap((k) =>
			(["up", "down"] as const).map((side, s) => [
				`grip-${side}-${k}`,
				gropes(
					[0.05 - 0.07 * k, MID + 0.02, 0],
					s ? -5 : 5,
					0.9 + 0.23 * k + 0.11 * s,
				),
			]),
		),
	),
};
/** So many lumps of 37 lie side by side in its body; they come one after the other, from its head on, after one alone has been shown. */
const LUMPS = 28;
export const FILL = { first: 5.4, each: 0.1 };
/** Where the one alone is. */
const ALONE = [-0.1, -0.24] as const;
const filled: Plays = {
	day: still,
	mite: still,
	one: {
		about: [0, MID, 0],
		keys: [{ at: 0, to: [...ALONE, 0] }],
	},
	ring: {
		about: [0, MID, 0],
		keys: [
			{ at: 0, to: [...ALONE, 0], size: 3.4 },
			{ at: 0.7, size: 1, way: "out" },
			{ at: FILL.first + 0.4, seen: false },
		],
	},
	...Object.fromEntries(
		Array.from({ length: LUMPS }, (_, i) => [
			`lump-${i}`,
			{
				keys: [
					{ at: 0, seen: false },
					{ at: FILL.first + i * FILL.each, seen: true },
				],
			},
		]),
	),
};
const round = {
	version: 1,
	straight: 0,
	can: ["comeOpen"],
	pages: { any: { from: 0.55, to: 2.45, wide: 2.4 } },
	size: [6.8, 3.2, 0.301],
} as const;
const wall = { version: 1, can: [], looksBack: true } as const;

export const oneDropSeen = {
	seenclose: {
		...round,
		label: "のぞいて見た、髪の毛や、針や、虫",
		means:
			"What is seen through a small strong lens: a hair that becomes as thick as the thumb beside it, the sting of a bee with its barbs, or a louse that holds on to a hair; to be put on the floor of a wide dark room by itself",
		...views("seenclose", "show the hair, the sting, or the louse", {
			"hair-thumb": {
				day: still,
				thumb: still,
				hair: {
					about: [-0.42, MID, 0],
					keys: [
						{ at: 0, size: [THIN, 1, 1] },
						{ at: 1.3, size: [THIN, 1, 1] },
						{ at: 2.6, size: 1, way: "out" },
					],
				},
			},
			"bee-sting": { day: still, sting: still },
			"louse-hair": louse,
		}),
	},
	mitefill: {
		...round,
		version: 2,
		label: "ダニの体に、千びきより多く",
		means:
			"A mite of a cheese from above, one of the smallest animals of the water in a ring, and then more than a thousand of those side by side, which fill the body of the mite; to be put on the floor of a wide dark room by itself",
		plays: { "": filled },
	},
	clothwall: {
		...wall,
		plays: { "": { "cloths-0": still, "cloths-1": still } },
		label: "布屋の棚",
		means:
			"The shelves of a draper with rolls and folded pieces of cloth, along a wall to both sides of its window: it goes to `by-the-window` of a room; nobody can carry it",
		size: [5.44, 2.23, 0.4],
	},
	mapwall: {
		...wall,
		plays: { "": { map: still } },
		label: "地図と、皿の棚",
		means:
			"Along the wall of a house in Holland, to both sides of its window: a map over a chest with a globe, and a cupboard under a rail with blue and white plates; it goes to `by-the-window` of a room; nobody can carry it",
		size: [5.4, 2.32, 0.42],
	},
	bookwall: {
		...wall,
		version: 2,
		plays: { "": { "books-0": still, "books-1": still, walls: still } },
		label: "本棚と、肖像画",
		means:
			"Along the wall of a learned society, to both sides of its window: two cases full of books and two portraits in gilt frames; it goes to `by-the-window` of a room nine metres wide; nobody can carry it",
		size: [7.44, 2.93, 0.4],
	},
} as const satisfies Record<string, Model>;
