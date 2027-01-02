/**
 * How baseball and football are done, as poses at seconds before and after the ball is met or let go of; ./ballgames.ts
 * goes from one to the next. All is told of whoever does it with the right, and as if the ball went straight ahead.
 */
import type { BallMove } from "../play/ballgames";
import type { Way } from "./poses";

/** Of a leg's length: outwards from the middle to its own side, ahead and up; and degrees that the toes go outwards and hang. */
type FootAt = readonly [
	out: number,
	ahead: number,
	up?: number,
	round?: number,
	hangs?: number,
];
export type Pose = {
	/** Of a leg's length: how far the hips go to the side of the strong hand, up and ahead. */
	hips?: Way;
	/** Degrees that the hips go round to that side, bend forward and lean to that side; and the back over them. */
	turn?: Way;
	back?: Way;
	/** The foot of the strong side, and the other. */
	strong?: FootAt;
	other?: FootAt;
	/** Where a bat is held, of an arm's length from between the shoulders, which way it goes from there, and where the upper palm looks. */
	bat?: readonly [at: Way, way: Way, into: Way];
	/**
	 * Where the middle of a ball is that both hands are at, or are to be: of an arm's length from between the shoulders.
	 * Then from the one palm to the strong one, where the fingers point, and how many times as far apart as it is wide.
	 */
	ball?: readonly [at: Way, way: Way, along: Way, apart: number];
	/** Degrees that the knees go apart. */
	open?: number;
	/** Degrees that the head bows. */
	nod?: number;
};
/** A pose at a second. */
export type Keyed = readonly [second: number, pose: Pose];

/**
 * At the plate. The seconds are those measured of professionals (docs/players.md): the foot is off the ground 0.57 s before
 * the ball is met and down at 0.175; the hips have gone back by 18 degrees and the shoulders by 30 before they come round,
 * first the hips, then the shoulders, and last the bat.
 */
const swung: readonly Keyed[] = [
	[
		-0.95,
		{
			hips: [0.02, -0.1, -0.05],
			turn: [84, 10, 0],
			back: [6, 12, 0],
			strong: [0.06, -0.34, 0, 86],
			other: [-0.06, 0.3, 0, -74],
			bat: [
				[0.46, -0.06, -0.62],
				[-0.25, 0.9, -0.3],
				[0.5, 0, 0.9],
			],
			open: 8,
		},
	],
	[
		-0.57,
		{
			hips: [0.02, -0.11, -0.12],
			turn: [90, 10, 0],
			back: [10, 12, 0],
			strong: [0.06, -0.34, 0, 86],
			other: [-0.05, 0.28, 0.02, -78, 20],
			bat: [
				[0.44, -0.03, -0.7],
				[-0.28, 0.88, -0.32],
				[0.5, 0, 0.9],
			],
			open: 7,
		},
	],
	[
		-0.35,
		{
			hips: [0.02, -0.1, -0.15],
			turn: [101, 9, 0],
			back: [12, 12, 0],
			strong: [0.06, -0.34, 0, 86],
			other: [-0.03, 0.3, 0.24, -88, 20],
			bat: [
				[0.42, 0, -0.78],
				[-0.3, 0.84, -0.36],
				[0.5, 0, 0.9],
			],
			open: 4,
		},
	],
	[
		-0.175,
		{
			hips: [0.02, -0.16, -0.02],
			turn: [84, 9, 0],
			back: [28, 12, 2],
			strong: [0.06, -0.34, 0, 82, 6],
			other: [-0.04, 0.62, 0, -52],
			bat: [
				[0.42, 0.02, -0.76],
				[-0.3, 0.78, -0.5],
				[0.55, 0.1, 0.9],
			],
			open: 6,
		},
	],
	[
		-0.1,
		{
			hips: [0.02, -0.17, 0.04],
			turn: [56, 8, 1],
			back: [30, 12, 6],
			strong: [0.06, -0.34, 0, 66, 22],
			other: [-0.04, 0.62, 0, -46],
			bat: [
				[0.52, -0.16, -0.5],
				[0, 0.42, -0.9],
				[0.45, 0.7, 0.6],
			],
			open: 4,
		},
	],
	[
		-0.05,
		{
			hips: [0.02, -0.17, 0.08],
			turn: [28, 7, 3],
			back: [18, 12, 11],
			strong: [0.06, -0.34, 0, 46, 36],
			other: [-0.04, 0.62, 0, -42],
			bat: [
				[0.5, -0.42, 0.06],
				[0.66, 0.06, -0.74],
				[0.2, 1, 0.3],
			],
		},
	],
	[
		0,
		{
			hips: [0.02, -0.16, 0.11],
			turn: [6, 5, 4],
			back: [2, 8, 15],
			strong: [0.06, -0.34, 0, 30, 50],
			other: [-0.04, 0.62, 0, -40],
			bat: [
				[0.34, -0.5, 0.66],
				[0.98, -0.16, 0.14],
				[0, 1, 0.15],
			],
		},
	],
	[
		0.08,
		{
			hips: [0.02, -0.14, 0.14],
			turn: [-8, 2, 4],
			back: [-16, 4, 14],
			strong: [0.06, -0.34, 0.01, 18, 56],
			other: [-0.04, 0.62, 0, -38],
			bat: [
				[-0.04, -0.34, 0.86],
				[0.1, 0.06, 1],
				[-0.1, 1, 0],
			],
		},
	],
	[
		0.2,
		{
			hips: [0, -0.12, 0.15],
			turn: [-18, -1, 3],
			back: [-34, -2, 9],
			strong: [0.06, -0.32, 0.03, 10, 60],
			other: [-0.04, 0.62, 0, -36],
			bat: [
				[-0.5, 0.06, 0.6],
				[-0.8, 0.5, 0.2],
				[0.3, 0.5, -0.8],
			],
		},
	],
	[
		0.45,
		{
			hips: [0, -0.1, 0.15],
			turn: [-22, -2, 0],
			back: [-46, -4, 4],
			strong: [0.06, -0.31, 0.03, 8, 62],
			other: [-0.04, 0.62, 0, -34],
			bat: [
				[-0.66, 0.3, 0.24],
				[-0.1, 0.1, -1],
				[0.9, 0.3, 0],
			],
		},
	],
	[
		1,
		{
			hips: [0, -0.08, 0.14],
			turn: [-14, 0, 0],
			back: [-40, 0, 0],
			strong: [0.06, -0.31, 0.02, 10, 56],
			other: [-0.04, 0.62, 0, -30],
			bat: [
				[-0.64, 0.22, 0.28],
				[-0.1, 0.2, -1],
				[0.9, 0.3, 0],
			],
		},
	],
];

/** All of them that have both hands at one thing. What is not told here they do as somebody did who was recorded at it: ./takes-told.ts. */
export const poses: Partial<Record<BallMove, readonly Keyed[]>> = {
	bat: swung,
	"swing-miss": swung,
	bunt: [
		[
			-1.1,
			{
				bat: [
					[0.3, -0.42, 0.42],
					[0.2, 0.95, -0.25],
					[0.2, 0, 1],
				],
			},
		],
		[
			-0.55,
			{
				bat: [
					[0.3, -0.34, 0.5],
					[0.45, 0.88, -0.1],
					[0.2, 0, 1],
				],
			},
		],
		[
			-0.25,
			{
				bat: [
					[0.2, -0.28, 0.7],
					[0.95, 0.34, 0.02],
					[0, 0.2, 1],
				],
			},
		],
		[
			0,
			{
				bat: [
					[0.22, -0.34, 0.74],
					[0.97, 0.24, 0.04],
					[0, 0.2, 1],
				],
			},
		],
		[
			0.14,
			{
				bat: [
					[0.2, -0.38, 0.64],
					[0.97, 0.22, -0.02],
					[0, 0.2, 1],
				],
			},
		],
		[
			0.8,
			{
				bat: [
					[0.08, -0.42, 0.54],
					[0.97, 0.18, 0],
					[0, 0.3, 1],
				],
			},
		],
	],
	"throw-in": [
		[-0.9, { ball: [[0, -0.3, 0.6], [1, 0, 0], [0, 0.8, 0.6], 1] }],
		[-0.45, { ball: [[0, 0.55, 0.45], [1, 0, 0], [0, 1, 0], 1] }],
		[-0.2, { ball: [[0, 0.72, -0.28], [1, 0, 0], [0, 0.6, -0.8], 1] }],
		[-0.08, { ball: [[0, 0.84, -0.1], [1, 0, 0], [0, 0.9, -0.4], 1] }],
		[0, { ball: [[0, 0.88, 0.36], [1, 0, 0], [0, 1, 0.3], 1] }],
		[0.16, { ball: [[0, 0.3, 0.9], [1, 0.1, 0], [0, 0.3, 1], 1.4] }],
		[0.55, { ball: [[0, -0.55, 0.55], [1, -0.1, 0], [0, -0.3, 1], 2.4] }],
	],
	"catch-high": [
		[-0.7, { ball: [[0, -0.5, 0.5], [1, 0, 0], [0, 0.3, 1], 2] }],
		[-0.3, { ball: [[0, 0.3, 0.62], [1, 0, 0], [0, 0.9, 0.4], 1.7] }],
		[0, { ball: [[0, 0.96, 0.3], [1, 0, 0.1], [0, 1, 0], 1] }],
		[0.3, { ball: [[0, 0.2, 0.55], [1, 0, 0], [0, 0.8, 0.5], 1] }],
		[0.55, { ball: [[0, -0.4, 0.52], [1, -0.1, 0], [0, 0.5, 0.9], 1] }],
	],
	"save-ball": [
		[-0.55, { ball: [[0, -0.34, 0.66], [1, 0, 0], [0, 0.6, 0.8], 2.6] }],
		[-0.25, { ball: [[0.4, 0.2, 0.66], [1, -0.2, 0], [0.2, 0.9, 0.4], 2] }],
		[0, { ball: [[0.3, 0.9, 0.3], [1, -0.2, 0.2], [0.2, 1, 0.1], 1] }],
		[0.35, { ball: [[0.2, 0.75, 0.5], [1, -0.2, 0], [0, 0.9, 0.4], 1] }],
		[0.75, { ball: [[0.08, 0.2, 0.84], [1, -0.2, 0], [0, 0.6, 0.8], 1] }],
		[1.15, { ball: [[0, 0, 0.6], [1, -0.1, 0], [0, 0.6, 0.8], 1] }],
		[1.5, { ball: [[0, -0.22, 0.6], [1, -0.1, 0], [0, 0.5, 0.9], 1] }],
	],
};
