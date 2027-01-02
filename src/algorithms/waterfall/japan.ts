import type { WaterfallForm } from "./kinds";

/**
 * Falls after some that everybody in Japan knows: one of each way that water comes down. Their heights and widths are those
 * told of them; where the lip, the steps and the rock lie is made up to look like them, and measured from nothing.
 * Which number is from where: spec/.archived/waterfall-algorithm-2026-12-29.md.
 */

/** 華厳滝: one thick column down a ring of lava, and threads out of a seam in that on both sides. */
export const kegon: WaterfallForm = {
	lip: [
		[-3.6, 0.5],
		[0, 0],
		[3.6, 0.6],
	],
	banks: [
		[
			[-12, 3],
			[-27, 9],
			[-43, 24],
			[-56, 46],
			[-76, 74],
			[-120, 110],
		],
		[
			[12, 2],
			[28, 7],
			[45, 21],
			[59, 42],
			[80, 70],
			[126, 104],
		],
	],
	high: 97,
	rise: 5,
	flow: 3,
	ragged: [0.4, 4],
	notches: [],
	ledges: [],
	uneven: 0,
	lean: 0,
	fan: 0,
	springs: { below: 66, flow: 0.7, over: [22, 40], ragged: [5, 2] },
	rock: { cap: 62, under: 3, block: [5, 9], push: 1.5 },
	talus: 0,
	river: [60, 0.03, 0.4],
	pool: 34,
	holds: 2.2,
	deep: 1,
	mist: [1, 0.3],
	fine: 0.4,
};

/** 那智の滝: three streams off three cuts in the lip, that become one, and run down over the rock below. */
export const nachi: WaterfallForm = {
	lip: [
		[-6.5, 0.3],
		[-2, 0],
		[2.4, 0.1],
		[6.5, 0.1],
	],
	banks: [
		[
			[-14, 1.4],
			[-32, 5],
			[-56, 3],
			[-82, 18],
			[-130, 60],
		],
		[
			[13, 1],
			[30, 6],
			[52, 5],
			[78, 22],
			[126, 66],
		],
	],
	high: 133,
	rise: 5,
	flow: 3,
	ragged: [0.3, 2.2],
	notches: [
		[0.2, 2.6, 2.3],
		[0.5, 3.2, 2.4],
		[0.8, 2.4, 2.2],
	],
	ledges: [
		[74, 0.6, 0.01],
		[26, 0, 0.12],
		[22, 1.5, 0.3],
	],
	uneven: 0.35,
	lean: 0.03,
	fan: 0.11,
	rock: { cap: 133, under: 0, block: [9, 13], push: 1.3 },
	talus: 5,
	river: [40, 0.05, 0.35],
	pool: 26,
	holds: 2.6,
	deep: 1,
	mist: [0.9, 0.24],
	fine: 0.22,
};

/** 袋田の滝: four times down over one bare face of rock, and spread all over that. */
export const fukuroda: WaterfallForm = {
	// (Its steps come far out: a cliff that bent round them would fold them up.)
	lip: [
		[-13, -0.8],
		[-7, -0.2],
		[0, 0],
		[7, -0.3],
		[13, -0.9],
	],
	banks: [
		[
			[-21, -1.6],
			[-42, -3.2],
			[-64, -3],
			[-85, 7],
			[-101, 34],
			[-126, 74],
		],
		[
			[21, -1.7],
			[43, -3.4],
			[66, -3],
			[88, 9],
			[104, 38],
			[130, 78],
		],
	],
	high: 78,
	rise: 14,
	flow: 9,
	ragged: [0.5, 2.4],
	notches: [],
	ledges: [
		[5, 4, 0.25],
		[22, 7, 0.1],
		[4, 0, 1.5],
		[7, 0, 0.9],
		[11, 0, 0.62],
		[14, 0, 0.42],
	],
	gathers: [
		{
			from: 5.6,
			to: 27,
			into: [
				[0.1, 0.2],
				[0.52, 0.03],
				[0.89, 0.19],
			],
		},
	],
	uneven: 0.22,
	lean: 0.15,
	fan: 0.5,
	rock: { cap: 78, under: 0, block: [7, 5], push: 0.5 },
	talus: 0,
	river: [50, 0.04, 0.4],
	pool: 40,
	holds: 0.7,
	deep: 1,
	mist: [0.5, 0.5],
	fine: 0.35,
};

/** 白糸の滝: hardly a river at all, but hundreds of white threads out of the cliff all round. */
export const shiraito: WaterfallForm = {
	lip: [
		[-2.6, 0.3],
		[0, 0],
		[2.6, 0.4],
	],
	banks: [
		[
			[-10, 1.5],
			[-24, 6],
			[-39, 7],
			[-55, 13],
			[-70, 25],
			[-94, 40],
		],
		[
			[10, 2],
			[24, 4],
			[40, 10],
			[55, 17],
			[69, 31],
			[92, 48],
		],
	],
	high: 20,
	rise: 3,
	flow: 0.6,
	ragged: [0.3, 1.6],
	notches: [],
	ledges: [],
	uneven: 0,
	lean: 0,
	fan: 0.05,
	springs: { below: 5, flow: 1.7, over: [26, 62], ragged: [4.6, 1.1] },
	rock: { cap: 6, under: 1.6, block: [2.4, 1.5], push: 0.6 },
	talus: 2.4,
	river: [40, 0.03, 0.3],
	pool: 26,
	holds: 1.4,
	deep: 1,
	mist: [1, 0.6],
	fine: 0.2,
};

/** 鍋ヶ滝: a curtain before a hollow that one can go into. */
export const nabegataki: WaterfallForm = {
	lip: [
		[-10, 2.2],
		[-5, 0.5],
		[0, 0],
		[5, 0.7],
		[10, 2.4],
	],
	banks: [
		[
			[-13, 4],
			[-19, 8],
			[-26, 16],
			[-40, 26],
		],
		[
			[13, 4],
			[19, 9],
			[25, 18],
			[40, 28],
		],
	],
	high: 9.5,
	rise: 1.4,
	flow: 0.9,
	ragged: [0.14, 1.1],
	notches: [
		[0.24, 5.2, 0.1],
		[0.8, 3.2, 0.12],
	],
	ledges: [],
	uneven: 0,
	lean: 0,
	fan: 0,
	rock: { cap: 2.6, under: 7.5, block: [2.6, 1.2], push: 0.4 },
	talus: 0,
	river: [30, 0.015, 0.1],
	pool: 18,
	holds: 0.9,
	deep: 1,
	mist: [0.5, 0.5],
	fine: 0.1,
};

/** 称名滝: four falls one under the other, 350 m in all, out of a cleft. */
export const shomyo: WaterfallForm = {
	lip: [
		[-11, -0.4],
		[0, 0],
		[11, -0.35],
	],
	banks: [
		[
			[-18, -0.6],
			[-48, -1],
			[-84, 6],
			[-130, 66],
			[-190, 190],
		],
		[
			[18, -0.6],
			[50, -1],
			[92, 5],
			[140, 60],
			[204, 180],
		],
	],
	high: 350,
	rise: 30,
	flow: 16,
	ragged: [0.6, 4],
	notches: [],
	ledges: [
		[70, 8, 0.16],
		[56, 9, 0.2],
		[92, 10, 0.2],
	],
	gathers: [
		{ from: 74, to: 130, into: [[0.9, 1]] },
		{ from: 142, to: 226, into: [[1.4, 1.2]] },
		{ from: 240, to: 350, into: [[2, 1.5]] },
	],
	uneven: 0.35,
	lean: 0.08,
	fan: 0,
	rock: { cap: 350, under: 0, block: [22, 34], push: 3.4 },
	talus: 0,
	river: [90, 0.06, 0.5],
	pool: 56,
	holds: 2.4,
	deep: 1,
	mist: [1, 0.2],
	fine: 0.5,
};

/** 原尻の滝: a broad bow across a plain, with dry rock between its streams. */
export const harajiri: WaterfallForm = {
	lip: [
		[-54, 22],
		[-40, 5],
		[-22, -4],
		[0, -8],
		[22, -4],
		[40, 6],
		[54, 24],
	],
	banks: [
		[
			[-60, 34],
			[-70, 50],
			[-96, 74],
			[-150, 90],
		],
		[
			[60, 36],
			[71, 52],
			[98, 78],
			[150, 96],
		],
	],
	high: 20,
	rise: 1.5,
	flow: 22,
	ragged: [0.8, 3.4],
	notches: [
		[0.07, 3, 1.2],
		[0.18, 4, 1.25],
		[0.4, 9, 1.35],
		[0.53, 3.4, 1.2],
		[0.69, 17, 1.4],
		[0.9, 8, 1.3],
	],
	ledges: [],
	uneven: 0,
	lean: 0.02,
	fan: 0,
	rock: { cap: 12, under: 1.4, block: [3.4, 6], push: 0.8 },
	talus: 2.6,
	river: [220, 0.01, 0.35],
	pool: 90,
	holds: 0.9,
	deep: 1.2,
	mist: [0.7, 0.6],
	fine: 0.5,
};

/** 竜頭の滝: no fall at all but a long slope of rock, that the water runs down white between its trees. */
export const ryuzu: WaterfallForm = {
	lip: [
		[-5, -0.2],
		[0, 0],
		[5, -0.2],
	],
	banks: [
		[
			[-12, -0.6],
			[-30, -2],
			[-52, 2],
			[-72, 24],
			[-96, 60],
		],
		[
			[12, -0.4],
			[32, -1],
			[54, 4],
			[76, 28],
			[100, 66],
		],
	],
	high: 32,
	rise: 3,
	flow: 1.8,
	ragged: [0.4, 2],
	notches: [],
	ledges: [
		[2, 1, 1.1],
		[3, 1.6, 0.6],
		[4.2, 2, 1.6],
		[3.4, 3, 0.8],
		[7, 0, 0.75],
		[7, 0, 0.5],
	],
	gathers: [
		{
			from: 8,
			to: 32,
			into: [
				[-0.3, 0.42],
				[1.3, 0.46],
			],
		},
	],
	uneven: 0.5,
	lean: 0.35,
	fan: 0.12,
	rock: { cap: 32, under: 0, block: [2.6, 1.8], push: 0.6 },
	talus: 0,
	river: [40, 0.05, 0.6],
	pool: 24,
	holds: 0.5,
	deep: 1,
	mist: [0.4, 0.4],
	fine: 0.2,
};
