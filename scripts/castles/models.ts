/** The smith's, the carver's and the carpenter's small work on a castle: bun scripts/castles/models.ts */
import type { Flat, V } from "../../src/algorithms/solid";
import { packed, type Plain, ready } from "../megacity/glb";
import { faultsOfPropFile } from "../models/check";
import { beast } from "./beast";
import { GOLD, IRON, OAK, STONE, work, type Work } from "./work";
import { butt, haycart, hamper, spearrack, rick, tun, woodpile } from "./yard";

const { PI, sin, cos } = Math;
const TAU = 2 * PI;

/** A band across a door, split at its ends into two curls and a leaf. */
function hinge(w: Work) {
	w.beam(IRON, [-0.62, -0.045, 0], [0.62, 0.045, 0.022], w.far ? 0 : 0.008);
	for (const s of [-1, 1]) {
		w.cut(
			IRON,
			[
				[s * 0.6, -0.06],
				[s * 0.72, -0.075],
				[s * 0.86, 0],
				[s * 0.72, 0.075],
				[s * 0.6, 0.06],
			],
			0,
			0.02,
		);
		if (w.far) continue;
		for (const u of [-1, 1])
			w.along(
				IRON,
				Array.from({ length: 9 }, (_, i): V => {
					const a = (i / 8) * 1.62 * PI;
					const r = 0.135 - i * 0.0088;
					return [
						s * (0.4 + r * sin(a) * 0.9),
						u * (0.03 + 0.135 - r * cos(a)),
						0.012,
					];
				}),
				(t) => 0.028 - 0.012 * t,
				0.024,
			);
	}
	if (w.far) return;
	for (let i = 0; i < 7; i++)
		w.moved(
			([x, y, z]) => [x + (i - 3) * 0.17, -z, 0.02 + y],
			() =>
				w.round(
					0x4a4846,
					[
						[0.024, 0],
						[0.018, 0.012],
						[0, 0.018],
					],
					[0, 0, 0],
					6,
				),
		);
}
/** Fire in an iron basket, held out from the wall. */
function cresset(w: Work) {
	w.beam(IRON, [-0.06, -0.52, 0], [0.06, 0.12, 0.024], w.far ? 0 : 0.006);
	w.along(
		IRON,
		[
			[0, -0.42, 0.02],
			[0, -0.37, 0.2],
			[0, -0.17, 0.33],
			[0, -0.03, 0.36],
		],
		0.036,
	);
	w.along(
		IRON,
		[
			[0, 0.02, 0.02],
			[0, 0, 0.14],
			[0, -0.04, 0.27],
			[0, -0.03, 0.36],
		],
		0.028,
	);
	const at: V = [0, 0, 0.36];
	w.round(
		IRON,
		[
			[0, -0.05],
			[0.07, -0.04],
			[0.075, -0.015],
			[0, -0.012],
		],
		at,
	);
	const staves = w.far ? 5 : 8;
	for (let i = 0; i < staves; i++) {
		const a = (i * TAU) / staves;
		const out = (r: number, y: number): V => [
			at[0] + cos(a) * r,
			y,
			at[2] + sin(a) * r,
		];
		w.along(
			IRON,
			[out(0.06, -0.02), out(0.1, 0.08), out(0.128, 0.2), out(0.155, 0.27)],
			0.017,
		);
	}
	for (const [y, r] of [
		[0.1, 0.108],
		[0.215, 0.134],
	] as const)
		w.round(
			IRON,
			[
				[r - 0.012, y - 0.012],
				[r + 0.012, y - 0.012],
				[r + 0.012, y + 0.012],
				[r - 0.012, y + 0.012],
				[r - 0.012, y - 0.012],
			],
			at,
			w.far ? 8 : 16,
		);
	w.round(
		0x2f2a26,
		[
			[0, 0.0],
			[0.07, 0.03],
			[0.1, 0.13],
			[0.07, 0.19],
			[0, 0.2],
		],
		at,
		w.far ? 6 : 9,
	);
	// (Drawn only when it burns.)
	const flame: [number, number][] = [
		[0, 0.13],
		[0.09, 0.17],
		[0.1, 0.27],
		[0.062, 0.42],
		[0.022, 0.55],
		[0, 0.62],
	];
	w.round(0xffb45e, flame, at, w.far ? 5 : 9, { glow: 1 });
}
/** What a lord has on his shield: a county's chevrons, a king's lilies, a castle, lozenges, or a cross. */
const charges = {
	chevron: (w: Work) => {
		for (const y of [0.34, 0.02, -0.3]) {
			const wide = y < -0.2 ? 0.3 : y < 0.1 ? 0.45 : 0.485;
			w.cut(
				GOLD,
				[
					[-wide, y - 0.26],
					[0, y + 0.03],
					[wide, y - 0.26],
					[wide, y - 0.12],
					[0, y + 0.17],
					[-wide, y - 0.12],
				],
				0.09,
				0.125,
			);
		}
	},
	lily: (w: Work) => {
		for (const [x, y, s] of [
			[-0.24, 0.27, 0.8],
			[0.24, 0.27, 0.8],
			[0, -0.23, 0.9],
		] as const) {
			const at = (list: Flat[]): Flat[] =>
				list.map(([a, b]) => [x + a * s, y + b * s]);
			w.cut(
				GOLD,
				at([
					[0, -0.2],
					[0.05, -0.05],
					[0.085, 0.06],
					[0.045, 0.17],
					[0, 0.25],
					[-0.045, 0.17],
					[-0.085, 0.06],
					[-0.05, -0.05],
				]),
				0.09,
				0.13,
			);
			for (const e of [-1, 1])
				w.cut(
					GOLD,
					at([
						[e * 0.03, -0.08],
						[e * 0.12, 0.04],
						[e * 0.13, 0.1],
						[e * 0.19, 0.13],
						[e * 0.24, 0.07],
						[e * 0.2, -0.02],
						[e * 0.11, -0.09],
						[e * 0.07, -0.19],
					]),
					0.09,
					0.12,
				);
			w.cut(
				GOLD,
				at([
					[-0.13, -0.09],
					[0.13, -0.09],
					[0.13, -0.04],
					[-0.13, -0.04],
				]),
				0.09,
				0.135,
			);
		}
	},
	tower: (w: Work) => {
		const tall = (x: number, wide: number, high: number) =>
			w.cut(
				GOLD,
				[
					[x - wide, -0.3],
					[x + wide, -0.3],
					[x + wide, high],
					[x + wide * 0.5, high],
					[x + wide * 0.5, high - 0.07],
					[x + wide * 0.22, high - 0.07],
					[x + wide * 0.22, high],
					[x - wide * 0.22, high],
					[x - wide * 0.22, high - 0.07],
					[x - wide * 0.5, high - 0.07],
					[x - wide * 0.5, high],
					[x - wide, high],
				],
				0.09,
				0.128,
			);
		tall(0, 0.13, 0.42);
		tall(-0.27, 0.1, 0.24);
		tall(0.27, 0.1, 0.24);
		w.cut(
			GOLD,
			[
				[-0.34, -0.3],
				[0.34, -0.3],
				[0.31, -0.18],
				[-0.31, -0.18],
			],
			0.09,
			0.14,
		);
		w.cut(
			0x4a4238,
			[
				[-0.055, -0.29],
				[0.055, -0.29],
				[0.055, -0.12],
				[0, -0.06],
				[-0.055, -0.12],
			],
			0.13,
			0.142,
		);
	},
	lozenge: (w: Work) => {
		// Only whole ones: they stop where the shield draws in.
		for (let j = -3; j <= 3; j++)
			for (let i = -3; i <= 3; i++) {
				const [x, y] = [(i + (j % 2 ? 0.5 : 0)) * 0.235, 0.06 + j * 0.165];
				const room = 0.49 - 0.44 * Math.max(0, (0.05 - y) / 0.72) ** 1.5;
				if (Math.abs(x) + 0.1 > room || y > 0.5) continue;
				w.cut(
					0xd6d0c0,
					[
						[x - 0.105, y],
						[x, y - 0.15],
						[x + 0.105, y],
						[x, y + 0.15],
					],
					0.09,
					0.112,
				);
			}
	},
	cross: (w: Work) => {
		const [a, b] = [0.075, 0.13];
		w.cut(
			0xd6d0c0,
			[
				[-a, -0.45],
				[a, -0.45],
				[a, 0.1 - a],
				[0.43, 0.1 - b],
				[0.43, 0.1 + b],
				[a, 0.1 + a],
				[b, 0.52],
				[-b, 0.52],
				[-a, 0.1 + a],
				[-0.43, 0.1 + b],
				[-0.43, 0.1 - b],
				[-a, 0.1 - a],
			],
			0.09,
			0.13,
		);
	},
};
function shield(w: Work, charge: keyof typeof charges) {
	const many = w.far ? 4 : 11;
	const side = Array.from({ length: many + 1 }, (_, i): Flat => {
		const t = i / many;
		return [0.52 * cos((t * PI) / 2) ** 0.62, 0.12 - 0.82 * sin((t * PI) / 2)];
	});
	const outline = (grown: number): Flat[] => {
		const right = side.map(([x, y]): Flat => [
			x * (1 + grown),
			y * (1 + grown),
		]);
		return [
			[-0.52 * (1 + grown), 0.6 * (1 + grown)],
			[0.52 * (1 + grown), 0.6 * (1 + grown)],
			...right,
			...right
				.slice(0, -1)
				.reverse()
				.map(([x, y]): Flat => [-x, y]),
		];
	};
	w.cut(STONE, outline(0.13), 0, 0.075);
	w.cut(0xffffff, outline(0), 0.02, 0.095, { dyed: 1 });
	charges[charge](w);
}
/** A drum between the well's posts, its rope and a bucket. */
function windlass(w: Work) {
	const lying = (
		hex: number,
		from: number,
		to: number,
		r: number,
		sides = w.far ? 7 : 14,
	) => w.bar(hex, [from, 0, 0], [to, 0, 0], r * 2, r * 2, sides);
	lying(OAK, -1.03, 1.03, 0.105);
	lying(IRON, -1.38, -1, 0.024, 6);
	lying(IRON, 1, 1.38, 0.024, 6);
	for (const s of [-1, 1]) {
		w.bar(IRON, [s * 1.36, 0, 0], [s * 1.36, 0.27 * s, 0.2 * s], 0.045);
		w.bar(
			OAK,
			[s * 1.34, 0.27 * s, 0.2 * s],
			[s * 1.62, 0.27 * s, 0.2 * s],
			0.055,
		);
	}
	const rope = 0xa3906e;
	if (w.far) lying(rope, -0.3, 0.28, 0.13);
	else
		for (let i = 0; i < 13; i++)
			w.moved(
				([x, y, z]) => [-0.3 + i * 0.046 + y, -x, z],
				() =>
					w.round(
						rope,
						[
							[0.098, -0.023],
							[0.128, -0.012],
							[0.128, 0.012],
							[0.098, 0.023],
						],
						[0, 0, 0],
						12,
					),
			);
	w.bar(rope, [0.29, 0, 0.118], [0.29, -0.62, 0.118], 0.03);
	const at: V = [0.29, -1.12, 0.118];
	w.round(
		0x7a6549,
		[
			[0, 0.02],
			[0.13, 0],
			[0.165, 0.33],
			[0.145, 0.33],
			[0.115, 0.05],
			[0, 0.05],
		],
		at,
		w.far ? 8 : 18,
	);
	for (const y of [0.06, 0.26]) {
		const r = 0.133 + (y * 0.035) / 0.33;
		w.round(
			IRON,
			[
				[r, y - 0.016],
				[r + 0.008, y - 0.016],
				[r + 0.01, y + 0.016],
				[r, y + 0.016],
			],
			at,
			w.far ? 8 : 18,
		);
	}
	w.along(
		IRON,
		[
			[at[0] - 0.158, at[1] + 0.3, at[2]],
			[at[0] - 0.12, at[1] + 0.44, at[2]],
			[at[0], at[1] + 0.51, at[2]],
			[at[0] + 0.12, at[1] + 0.44, at[2]],
			[at[0] + 0.158, at[1] + 0.3, at[2]],
		],
		0.02,
	);
}
function bell(w: Work) {
	const bronze = 0x74694b;
	w.round(
		bronze,
		[
			[0.335, -0.62],
			[0.352, -0.6],
			[0.31, -0.51],
			[0.252, -0.36],
			[0.22, -0.2],
			[0.19, -0.1],
			[0.12, -0.05],
			[0, -0.04],
		],
		[0, 0, 0],
		w.far ? 10 : 24,
	);
	w.round(
		0x3c3626,
		[
			[0.335, -0.62],
			[0.28, -0.5],
			[0.22, -0.33],
			[0.19, -0.18],
			[0, -0.1],
		],
		[0, 0, 0],
		w.far ? 10 : 24,
	);
	if (!w.far) {
		for (const [y, r] of [
			[-0.55, 0.334],
			[-0.14, 0.211],
		] as const)
			w.round(
				bronze,
				[
					[r - 0.01, y - 0.012],
					[r + 0.012, y],
					[r - 0.012, y + 0.014],
				],
				[0, 0, 0],
				24,
			);
		w.bar(IRON, [0, -0.1, 0], [0.05, -0.57, 0], 0.035, 0.045);
		w.carved(IRON, (c) => c.oval(0.052, -0.6, 0, 0.055, 0.06, 0.055, 0, 10));
	}
	w.beam(OAK, [-0.3, -0.05, -0.09], [0.3, 0.15, 0.09]);
	w.bar(IRON, [-0.47, 0.04, 0], [0.47, 0.04, 0], 0.05);
	for (const s of [-1, 1])
		w.beam(
			IRON,
			[s * 0.16 - 0.02, -0.09, -0.1],
			[s * 0.16 + 0.02, 0.17, 0.1],
			0,
		);
}
/** A swallow-tailed pennon on a rod, with a gilt ball. */
function vane(w: Work) {
	w.bar(IRON, [0, 0, 0], [0, 1.9, 0], 0.055, 0.03);
	w.round(
		GOLD,
		[
			[0, 0.14],
			[0.13, 0.2],
			[0.16, 0.3],
			[0.1, 0.42],
			[0, 0.46],
		],
		[0, 0, 0],
		w.far ? 7 : 14,
	);
	w.round(
		GOLD,
		[
			[0, 1.86],
			[0.05, 1.91],
			[0.03, 1.99],
			[0, 2.12],
		],
		[0, 0, 0],
		w.far ? 5 : 10,
	);
	w.cut(
		0xffffff,
		[
			[0.03, 1.05],
			[0.4, 1.02],
			[0.98, 1.1],
			[0.72, 1.32],
			[0.98, 1.56],
			[0.4, 1.6],
			[0.03, 1.62],
		],
		-0.01,
		0.01,
		{ dyed: 1 },
	);
	if (w.far) return;
	for (const y of [1.08, 1.34, 1.59])
		w.round(
			IRON,
			[
				[0, y - 0.03],
				[0.036, y - 0.03],
				[0.036, y + 0.03],
				[0, y + 0.03],
			],
			[0, 0, 0],
			8,
		);
	w.along(
		GOLD,
		[
			[-0.02, 1.34, 0],
			[-0.22, 1.36, 0],
			[-0.34, 1.33, 0],
			[-0.42, 1.34, 0],
		],
		0.03,
	);
	w.cut(
		GOLD,
		[
			[-0.4, 1.24],
			[-0.4, 1.44],
			[-0.62, 1.34],
		],
		-0.012,
		0.012,
	);
}
/** It throws along +z: a long arm, a box of earth at its short end, and a sling. */
function trebuchet(w: Work) {
	const [wide, axle] = [1.25, 4.3];
	const iron = 0x4a4744;
	for (const s of [-1, 1]) {
		const x = s * wide;
		w.beam(
			OAK,
			[x - 0.15, 0.02, -4.1],
			[x + 0.15, 0.34, 3.4],
			w.far ? 0 : 0.03,
		);
		for (const z of [-1.75, 1.75])
			w.bar(
				0x755f47,
				[x, 0.3, z],
				[x, axle + 0.12, z * 0.06],
				0.27,
				0.23,
				w.far ? 4 : 6,
			);
		w.bar(OAK, [x, 0.3, 0], [x, axle - 0.1, 0], 0.22, 0.2, w.far ? 4 : 6);
		w.beam(OAK, [x - 0.09, 1.95, -1.15], [x + 0.09, 2.15, 1.15], 0.01);
		w.bar(0x6a543d, [s * 2.5, 0.25, 0], [x, 2.7, 0], 0.17);
		w.beam(OAK, [x - 0.17, axle - 0.14, -0.24], [x + 0.17, axle + 0.24, 0.24]);
	}
	for (const z of [-3.9, -1.75, 0, 1.75, 3.2])
		w.beam(
			0x66513b,
			[z ? -wide - 0.2 : -2.75, 0.04, z - 0.13],
			[z ? wide + 0.2 : 2.75, 0.28, z + 0.13],
			w.far ? 0 : 0.02,
		);
	w.beam(0x7b6750, [-0.3, 0.3, -3.8], [0.3, 0.36, 2.6], 0);
	w.bar(
		iron,
		[-wide - 0.24, axle + 0.08, 0],
		[wide + 0.24, axle + 0.08, 0],
		0.17,
		0.17,
		w.far ? 6 : 10,
	);
	// At rest: the box hangs low in front, and the long end stands up behind.
	const lean = 0.96;
	const along = (d: number, off = 0): V => [
		0,
		axle + 0.08 + sin(lean) * d + cos(lean) * off,
		-cos(lean) * d + sin(lean) * off,
	];
	w.bar(0x7a634a, along(-1.75), along(1.2), 0.42, 0.36, w.far ? 5 : 8);
	w.bar(0x7a634a, along(1.1), along(7.2), 0.34, 0.17, w.far ? 5 : 8);
	if (!w.far)
		for (const d of [-1.3, -0.5, 0.5, 1.3, 2.4, 3.6, 4.8, 6])
			w.bar(
				0x9b8965,
				along(d - 0.07),
				along(d + 0.07),
				d < 1.2 ? 0.45 : 0.38 - d * 0.024,
				undefined,
				8,
			);
	w.bar(iron, along(7.1), along(7.5), 0.05);
	const end = along(-1.6);
	w.bar(iron, [-0.62, end[1], end[2]], [0.62, end[1], end[2]], 0.1);
	const [low, high] = [end[1] - 1.75, end[1] - 0.52];
	w.beam(
		0x6f5a43,
		[-0.78, low, end[2] - 0.72],
		[0.78, high, end[2] + 0.72],
		w.far ? 0 : 0.03,
	);
	w.beam(
		0x7c6f58,
		[-0.7, high - 0.01, end[2] - 0.64],
		[0.7, high + 0.07, end[2] + 0.64],
		0,
	);
	for (const s of [-1, 1]) {
		w.bar(
			OAK,
			[s * 0.6, high - 0.3, end[2] - 0.5],
			[s * 0.6, end[1] + 0.1, end[2]],
			0.12,
		);
		w.bar(
			OAK,
			[s * 0.6, high - 0.3, end[2] + 0.5],
			[s * 0.6, end[1] + 0.1, end[2]],
			0.12,
		);
		if (!w.far)
			for (const z of [-0.45, 0.45])
				w.beam(
					iron,
					[s * 0.79 - 0.015, low, end[2] + z - 0.05],
					[s * 0.79 + 0.015, high, end[2] + z + 0.05],
					0,
				);
	}
	// Its sling hangs down behind, over the trough.
	const top = along(7.4);
	for (const s of [-1, 1])
		w.along(
			0xa3906e,
			[
				top,
				[s * 0.05, top[1] - 1.6, top[2] - 0.12],
				[s * 0.16, top[1] - 4.2, top[2] - 0.05],
				[s * 0.2, top[1] - 5.6, top[2] + 0.03],
			],
			0.035,
		);
	w.carved(0x5f4f3b, (c) =>
		c.oval(0, top[1] - 5.65, top[2] + 0.03, 0.24, 0.09, 0.36, 0, 10),
	);
	// The drum that pulls the arm down.
	w.bar(
		OAK,
		[-wide - 0.35, 0.95, -3.1],
		[wide + 0.35, 0.95, -3.1],
		0.3,
		0.3,
		w.far ? 6 : 12,
	);
	for (const s of [-1, 1]) {
		w.beam(OAK, [s * wide - 0.12, 0.3, -3.28], [s * wide + 0.12, 1.2, -2.92]);
		for (const a of [0, PI / 2])
			w.bar(
				0x7a634a,
				[
					s * (wide + 0.28),
					0.95 - 0.75 * cos(a + 0.4),
					-3.1 - 0.75 * sin(a + 0.4),
				],
				[
					s * (wide + 0.28),
					0.95 + 0.75 * cos(a + 0.4),
					-3.1 + 0.75 * sin(a + 0.4),
				],
				0.07,
			);
	}
	// Shot, by its side.
	w.carved(0x8f887a, (c) => {
		for (const [x, y, z] of [
			[2.3, 0.2, -2.6],
			[2.72, 0.2, -2.45],
			[2.5, 0.2, -2.98],
			[2.5, 0.53, -2.68],
		] as const)
			c.oval(x, y, z, 0.21, 0.2, 0.21, 0, w.far ? 6 : 10);
	});
}

const all: Record<string, (w: Work) => void> = {
	hinge,
	cresset,
	...Object.fromEntries(
		(Object.keys(charges) as (keyof typeof charges)[]).map((name) => [
			`shield_${name}`,
			(w: Work) => shield(w, name),
		]),
	),
	gargoyle: (w) => beast(w.carved, w.far),
	windlass,
	bell,
	vane,
	trebuchet,
	haycart,
	woodpile,
	rick,
	spearrack,
	butt,
	tun,
	hamper,
};
await ready();
const wanted = process.argv.slice(2);
for (const [name, make] of Object.entries(all)) {
	if (wanted.length && !wanted.includes(name)) continue;
	const [near, far] = [false, true].map((plain) => {
		const w = work(plain);
		make(w);
		return w.item;
	}) as [Plain, Plain];
	const bytes = packed(name, { near, far, pieces: [] }, 0.55);
	const faults = await faultsOfPropFile(name, bytes);
	if (faults.length) throw new Error(`${name}: ${faults.join(", ")}`);
	await Bun.write(
		new URL(`../../src/parts/castle/assets/${name}.glb`, import.meta.url),
		bytes,
	);
	console.log(
		name,
		`${(bytes.length / 1024).toFixed(1)} KB`,
		near.index.length / 3,
		far.index.length / 3,
	);
}
