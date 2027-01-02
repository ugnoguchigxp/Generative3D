/** How an airliner that is alone in its file (scripts/stage-props/jetliner.py) goes, second by second (./playing.ts): numbers alone. */
import type { V } from "../../algorithms/vector";
import type { Played, Plays } from "./playing";

const none: Played = { keys: [{ at: 0, seen: false }] };
const along: Played = { with: "airliner", keys: [{ at: 0 }] };
/** It rocks a little as it flies. */
const rocks: Played = {
	about: [0, 0.75, 0],
	keys: [{ at: 0 }],
	sways: { every: 7, by: 0.9 },
};
const unseen = { shade: none, "puff-left": none, "puff-right": none };

/** High up, its wheels in and its wings clean. */
export const cruises: Plays = {
	airliner: rocks,
	gear: none,
	flaps: none,
	...unseen,
};
/** On its way down, with all of that out. */
export const descends: Plays = {
	airliner: rocks,
	gear: along,
	flaps: along,
	...unseen,
};

/** Where it is so many seconds after its wheels have touched the ground: metres towards those who watch, and over the ground. */
const DOWN = [
	[-14, -64, 3.1],
	[-3.2, -15.2, 0.52],
	[-1.6, -7.7, 0.15],
	[0, 0, 0],
	[4, 17.4, 0],
	[8, 31, 0],
	[14, 45, 0],
] as const;
const goes = (up: boolean): Played => ({
	keys: DOWN.map(([at, z, y]) => ({ at, to: [0, up ? y : 0, z] })),
});
/** The smoke where they touched it stays behind, and thins out. */
const puff = (side: 1 | -1): Played => ({
	about: [side * 0.27, 0.02, -0.15],
	keys: [
		{ at: 0, size: 0 },
		{ at: 0.2, size: [1, 0.8, 1.2], way: "out" },
		{ at: 0.9, size: [1.5, 1.3, 2.4], to: [side * 0.06, 0.04, 0.7] as V },
		{ at: 1.9, size: 0, to: [side * 0.14, 0.24, 1.5] as V, way: "in" },
	],
});
export const touches: Plays = {
	airliner: goes(true),
	gear: along,
	flaps: along,
	shade: goes(false),
	"puff-left": puff(-1),
	"puff-right": puff(1),
};
