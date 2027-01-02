import type { Breaks } from "../crag";
import {
	fukuroda,
	harajiri,
	kegon,
	nabegataki,
	nachi,
	ryuzu,
	shiraito,
	shomyo,
} from "./japan";

/** A place on the ground. */
export type Place = readonly [x: number, z: number];

/** What a waterfall is like. Metres, and seconds; its pool lies at y = 0. */
export type WaterfallForm = {
	/** The line that the water falls from, as places along it: it falls to the right of one who goes along it. */
	lip: readonly Place[];
	/** How the cliff goes on from the first place of the lip, and from the last one. */
	banks: readonly [readonly Place[], readonly Place[]];
	/** From the pool up to the lip, and how far the banks stand over that. */
	high: number;
	rise: number;
	/** Cubic metres a second. */
	flow: number;
	/** How uneven the rock of the lip is: from its low places to its high ones, and from one of those to the next. */
	ragged: readonly [high: number, long: number];
	/** Where the lip is cut deeper, so that little water goes through there alone: from 0 to 1 along it, how wide and how deep. */
	notches: readonly (readonly [at: number, wide: number, deep: number])[];
	/** Steps on the way down, from above: how far down to each, and how far out it goes; and if not as `lean` has it, how far the rock over it comes out for each metre down, for water that runs down over that. */
	ledges: readonly (readonly [drop: number, out: number, slide?: number])[];
	/** How uneven those are, from one place of the cliff to the next: 0 as if they were built, 1 as wild as may be. */
	uneven: number;
	/** How far the face comes out for each metre down. */
	lean: number;
	/** Metres that it gets wider all in all for each metre that it is high: it spreads over the rock that it runs down. */
	fan: number;
	/** Where it keeps to a few ways: from so many metres under the lip to so many, and of each way where its middle is, from 0 to 1 along the lip or beyond that, and how wide it is. */
	gathers?: readonly {
		from: number;
		to: number;
		into: readonly (readonly [at: number, wide: number])[];
	}[];
	/** Water that comes out of the cliff itself: so far below its top, so much in a second, so far along both banks from the ends of the lip, and how uneven the seam is that it comes from. */
	springs?: {
		below: number;
		flow: number;
		over: readonly [number, number];
		ragged: readonly [high: number, long: number];
	};
	/** The hard rock above, so thick, and how far the soft one under it lies back; and how both are broken. */
	rock: { cap: number; under: number } & Pick<Breaks, "block" | "push">;
	/** How high fallen rock lies at its foot. */
	talus: number;
	/** How far the river above is drawn, how much it comes down for each metre, and how white it is, 0 to 1. */
	river: readonly [long: number, slope: number, white: number];
	/** How far the pool is drawn from the foot. */
	pool: number;
	/** How many times as long the water holds together as the rule has it (./flow.ts), and how many times as deep it is on the lip. */
	holds: number;
	deep: number;
	/** How many times as thick the mist is, and as high it goes, as the power of the fall has it. */
	mist: readonly [much: number, high: number];
	/** From one place on the lip to the next that the water is worked out for. */
	fine: number;
};

/** The Canadian one of the Niagara Falls as it was before its sides were filled in and most of its water led away: spec/.archived/waterfall-algorithm-2026-12-29.md says where the numbers are from. */
const horseshoe: WaterfallForm = {
	lip: [
		[-80, 350],
		[-74, 270],
		[-56, 200],
		[-66, 140],
		[-85, 80],
		[-75, 20],
		[-45, -20],
		[20, -40],
		[90, -5],
		[150, 40],
		[195, 110],
		[212, 150],
		[218, 180],
	],
	banks: [
		[
			[-90, 420],
			[-150, 520],
			[-260, 640],
			[-420, 900],
		],
		[
			[238, 208],
			[276, 226],
			[288, 254],
			[252, 288],
			[212, 322],
			[204, 420],
			[186, 600],
			[120, 900],
		],
	],
	high: 53,
	rise: 3,
	flow: 5200,
	ragged: [2, 26],
	notches: [],
	ledges: [],
	uneven: 0,
	lean: 0,
	fan: 0,
	rock: { cap: 28, under: 7, block: [7, 3.2], push: 1.6 },
	talus: 0,
	river: [900, 0.014, 0.42],
	pool: 620,
	holds: 1.5,
	deep: 1,
	mist: [1, 1],
	fine: 2,
};

/** Its neighbour, whose water comes down on a heap of fallen rock. */
const american: WaterfallForm = {
	lip: [
		[-145, 10],
		[-100, -8],
		[-55, 6],
		[-10, -10],
		[45, 2],
		[95, -6],
		[145, 8],
	],
	banks: [
		[
			[-170, 40],
			[-230, 70],
			[-420, 90],
		],
		[
			[170, 36],
			[240, 60],
			[420, 100],
		],
	],
	high: 56,
	rise: 3,
	flow: 580,
	ragged: [0.9, 17],
	notches: [],
	ledges: [],
	uneven: 0,
	lean: 0,
	fan: 0,
	rock: { cap: 24, under: 4, block: [6, 3], push: 1.5 },
	talus: 24,
	river: [420, 0.014, 0.5],
	pool: 300,
	holds: 1,
	deep: 1.8,
	mist: [0.8, 0.8],
	fine: 1.4,
};

/** One thin ribbon down a high wall, most of it blown to spray on the way. */
const ribbon: WaterfallForm = {
	lip: [
		[-4, 0.5],
		[0, 0],
		[4, 0.6],
	],
	banks: [
		[
			[-16, 4],
			[-38, 2],
			[-70, 16],
			[-120, 60],
		],
		[
			[14, 3],
			[34, 8],
			[62, 4],
			[110, 48],
		],
	],
	high: 90,
	rise: 4,
	flow: 5,
	ragged: [0.5, 5],
	notches: [],
	ledges: [],
	uneven: 0,
	lean: 0.02,
	fan: 0,
	rock: { cap: 90, under: 0, block: [6, 8], push: 1.8 },
	talus: 3,
	river: [40, 0.05, 0.4],
	pool: 26,
	holds: 1.6,
	deep: 1,
	mist: [0.9, 0.5],
	fine: 0.4,
};

/** Down over steps, one after another, white on each. */
const steps: WaterfallForm = {
	lip: [
		[-8, 0.5],
		[-4, 0],
		[0, 0.3],
		[4, -0.1],
		[8, 0.4],
	],
	banks: [
		[
			[-12, 1.2],
			[-19, 5],
			[-28, 13],
			[-48, 24],
		],
		[
			[12, 1.2],
			[20, 5],
			[30, 13],
			[50, 26],
		],
	],
	high: 14,
	rise: 1.6,
	flow: 14,
	ragged: [0.4, 3.4],
	notches: [],
	uneven: 0.7,
	ledges: [
		[2.6, 2.2],
		[3.4, 3],
		[2.4, 2],
		[3.2, 2.8],
	],
	lean: 0.06,
	fan: 0.1,
	rock: { cap: 14, under: 0, block: [2.4, 1.1], push: 0.5 },
	talus: 0,
	river: [36, 0.03, 0.3],
	pool: 26,
	holds: 0.8,
	deep: 1,
	mist: [0.5, 0.6],
	fine: 0.25,
};

/** As high as somebody, over a stone or two: clear water that breaks only at its foot. */
const garden: WaterfallForm = {
	lip: [
		[-0.9, 0.12],
		[-0.3, 0],
		[0.35, 0.06],
		[0.9, 0.16],
	],
	banks: [
		[
			[-1.3, 0.5],
			[-2.2, 0.9],
			[-3.4, 1.8],
			[-5, 2.9],
			[-9, 3.4],
			[-15, 2.2],
			[-26, 4],
		],
		[
			[1.3, 0.55],
			[2.1, 0.8],
			[3.3, 1.9],
			[5, 3],
			[8.4, 3.2],
			[15, 2.4],
			[26, 3.6],
		],
	],
	high: 2.3,
	rise: 0.3,
	flow: 0.16,
	ragged: [0.05, 0.5],
	notches: [],
	ledges: [[1.3, 0.42]],
	uneven: 0.5,
	lean: 0.03,
	fan: 0,
	rock: { cap: 2.3, under: 0, block: [0.7, 0.42], push: 0.13 },
	talus: 0,
	river: [5, 0.01, 0.05],
	pool: 6,
	holds: 1,
	deep: 1,
	mist: [1, 1],
	fine: 0.045,
};

/** Waterfalls of several kinds: values alone, each of which may be changed. */
export const waterfallKinds = {
	horseshoe,
	american,
	ribbon,
	steps,
	garden,
	kegon,
	nachi,
	fukuroda,
	shiraito,
	nabegataki,
	shomyo,
	harajiri,
	ryuzu,
} as const satisfies Record<string, WaterfallForm>;
export type WaterfallName = keyof typeof waterfallKinds;
