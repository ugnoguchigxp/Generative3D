/** What stands about in a castle's yards. */
import { randomOf } from "../../src/algorithms/random";
import type { Flat, V } from "../../src/algorithms/solid";
import { IRON, OAK, type Work } from "./work";

const { PI, sin, cos } = Math;
const TAU = 2 * PI;
const STRAW = 0x8d7d56;

/** A two-wheeled cart, tipped onto its shafts; it looks along +z. */
export function haycart(w: Work) {
	const [r, half] = [0.62, 0.68];
	const wood = 0x77634b;
	// It lies on its shafts' ends: all but the wheels leans forward.
	const lean = 0.2;
	const bed = ([x, y, z]: V): V => [
		x,
		r + 0.06 + y * cos(lean) - z * sin(lean),
		y * sin(lean) + z * cos(lean),
	];
	w.moved(bed, () => {
		for (let i = 0; i < (w.far ? 1 : 6); i++) {
			const [a, b] = w.far
				? [-0.54, 0.54]
				: [-0.54 + i * 0.18, -0.37 + i * 0.18];
			w.beam(i % 2 ? wood : 0x6e5b45, [a, 0.08, -0.95], [b, 0.12, 0.95], 0);
		}
		for (const s of [-1, 1]) {
			// Its shafts are the beams that the bed lies on.
			w.bar(OAK, [s * 0.44, 0.04, -0.98], [s * 0.36, 0.02, 2.75], 0.1, 0.07);
			for (const y of [0.3, 0.52])
				w.beam(
					wood,
					[s * 0.57 - 0.018, y - 0.07, -0.95],
					[s * 0.57 + 0.018, y + 0.07, 0.95],
					0,
				);
			for (const z of [-0.9, -0.3, 0.3, 0.9])
				w.beam(
					OAK,
					[s * 0.61 - 0.028, 0, z - 0.035],
					[s * 0.61 + 0.028, 0.64, z + 0.035],
					0,
				);
		}
		w.beam(wood, [-0.55, 0.13, 0.9], [0.55, 0.56, 0.94], 0);
		w.beam(OAK, [-0.5, 0, 1.0], [0.5, 0.08, 1.1], 0);
	});
	w.bar(OAK, [-half - 0.13, r, 0], [half + 0.13, r, 0], 0.11, 0.11, 8);
	for (const s of [-1, 1]) {
		const x = s * half;
		w.moved(
			([a, b, c]) => [x + b * s, r + a, c],
			() => {
				const sides = w.far ? 12 : 26;
				w.round(
					OAK,
					[
						[r - 0.11, -0.035],
						[r - 0.015, -0.035],
						[r - 0.015, 0.035],
						[r - 0.11, 0.035],
						[r - 0.11, -0.035],
					],
					[0, 0, 0],
					sides,
				);
				w.round(
					IRON,
					[
						[r - 0.018, -0.032],
						[r, -0.03],
						[r, 0.03],
						[r - 0.018, 0.032],
					],
					[0, 0, 0],
					sides,
				);
				w.round(
					0x5f4c38,
					[
						[0, -0.12],
						[0.07, -0.12],
						[0.105, 0],
						[0.07, 0.14],
						[0, 0.14],
					],
					[0, 0, 0],
					w.far ? 6 : 12,
				);
			},
		);
		const spokes = w.far ? 6 : 10;
		for (let k = 0; k < spokes; k++) {
			const a = (k / spokes) * TAU;
			w.bar(
				wood,
				[x, r + 0.08 * cos(a), 0.08 * sin(a)],
				[x, r + (r - 0.09) * cos(a), (r - 0.09) * sin(a)],
				0.06,
				0.045,
				4,
			);
		}
	}
}

/** Logs laid up between four stakes, their ends to the yard (+z). */
export function woodpile(w: Work) {
	const random = randomOf(17);
	const [wide, deep] = [2.1, 0.85];
	const barks = [0x5d4b3a, 0x66543f, 0x54453a];
	if (w.far)
		w.beam(0x6f5b44, [-wide / 2, 0, -deep / 2], [wide / 2, 0.98, deep / 2], 0);
	for (let row = 0; row < (w.far ? 0 : 6); row++) {
		let x = -wide / 2 + (row % 2) * 0.07;
		while (x < wide / 2 - 0.1) {
			const size = 0.155 + 0.06 * random();
			const y = 0.09 + row * 0.16;
			const [out, back] = [0.05 * random(), 0.05 * random()];
			w.bar(
				barks[Math.floor(random() * 3)]!,
				[x + size / 2, y, -deep / 2 - back],
				[x + size / 2, y + 0.01 * (random() - 0.5), deep / 2 + out],
				size,
				size * 0.94,
				5,
			);
			w.bar(
				[0xa88f66, 0x9b835e, 0xb29a72][Math.floor(random() * 3)]!,
				[x + size / 2, y, deep / 2 + out],
				[x + size / 2, y, deep / 2 + out + 0.006],
				size * 0.86,
				size * 0.8,
				5,
			);
			x += size;
		}
	}
	for (const s of [-1, 1])
		for (const z of [-0.3, 0.3])
			w.bar(
				OAK,
				[s * (wide / 2 + 0.06), 0, z],
				[s * (wide / 2 + 0.1), 1.24, z],
				0.075,
				0.06,
				5,
			);
	// A block to split them on, and the axe in it.
	const at: V = [0.75, 0, 1.12];
	w.round(
		0x6d5a45,
		[
			[0.25, 0],
			[0.23, 0.1],
			[0.225, 0.42],
		],
		at,
		w.far ? 7 : 14,
	);
	w.round(
		0xa88f66,
		[
			[0.225, 0.42],
			[0, 0.422],
		],
		at,
		w.far ? 7 : 14,
	);
	w.bar(
		0x8b7453,
		[at[0], 0.52, at[2]],
		[at[0] - 0.42, 0.98, at[2] + 0.1],
		0.036,
	);
	w.cut(
		0x5a5a58,
		[
			[0.7, 0.39],
			[0.81, 0.43],
			[0.8, 0.56],
			[0.71, 0.55],
		],
		at[2] - 0.015,
		at[2] + 0.015,
	);
}

/** Hay built up round a pole, cut into on one side. */
export function rick(w: Work) {
	const points: [number, number][] = [
		[1.18, 0],
		[1.3, 0.45],
		[1.36, 1.0],
		[1.24, 1.22],
		[0.8, 1.62],
		[0.36, 2.06],
		[0.08, 2.44],
	];
	w.round(STRAW, points, [0, 0, 0], w.far ? 9 : 20);
	if (!w.far) {
		const random = randomOf(29);
		// Wisps that stand out of it, and what has slid down.
		for (let i = 0; i < 90; i++) {
			const a = random() * TAU;
			const k = Math.floor(random() * (points.length - 1));
			const t = random();
			const [r0, y0] = points[k]!;
			const [r1, y1] = points[k + 1]!;
			const [r, y] = [r0 + (r1 - r0) * t, y0 + (y1 - y0) * t];
			const long = 0.2 + 0.25 * random();
			w.bar(
				[0x9c8a5e, 0x82714a, 0xa39268][i % 3]!,
				[cos(a) * (r - 0.03), y + 0.05, sin(a) * (r - 0.03)],
				[
					cos(a + 0.12 * (random() - 0.5)) * (r + 0.05),
					Math.max(0.02, y - long),
					sin(a + 0.12 * (random() - 0.5)) * (r + 0.07),
				],
				0.055,
				0.012,
				3,
			);
		}
	}
	w.bar(OAK, [0, 2.3, 0], [0.03, 2.85, 0], 0.07, 0.05);
	w.round(
		0x85754e,
		[
			[1.55, 0],
			[1.3, 0.05],
			[1.0, 0.12],
		],
		[0, 0, 0],
		w.far ? 9 : 20,
	);
}

/** Spears and shields on a rail against a wall; it looks along +z. */
export function spearrack(w: Work) {
	for (const s of [-1, 1]) {
		w.beam(OAK, [s * 0.95 - 0.05, 0, -0.12], [s * 0.95 + 0.05, 1.42, 0.0]);
		w.beam(OAK, [s * 0.95 - 0.05, 0, -0.14], [s * 0.95 + 0.05, 0.09, 0.42]);
	}
	w.beam(0x77634b, [-1.05, 1.24, -0.1], [1.05, 1.34, 0.05]);
	w.beam(0x77634b, [-1.05, 0.1, 0.24], [1.05, 0.16, 0.42]);
	for (let i = 0; i < 6; i++) {
		const x = -0.8 + i * 0.32 + (i % 2) * 0.04;
		const [foot, top]: [V, V] = [
			[x, 0.16, 0.33],
			[x + 0.03 * ((i % 3) - 1), 2.25 + 0.08 * (i % 2), -0.12],
		];
		w.bar(0x86704f, foot, top, 0.036, 0.03, w.far ? 3 : 6);
		const on = (t: number): V =>
			[0, 1, 2].map((k) => foot[k]! + (top[k]! - foot[k]!) * t) as unknown as V;
		w.bar(0x62625f, on(1), on(1.06), 0.07, 0.066, 4);
		w.bar(0x6e6e6b, on(1.06), on(1.15), 0.066, 0.004, 4);
	}
	// Two shields lean against its foot.
	for (const x of [-0.45, 0.42]) {
		const many = w.far ? 3 : 8;
		const side = Array.from({ length: many + 1 }, (_, i): Flat => {
			const t = i / many;
			return [0.29 * cos((t * PI) / 2) ** 0.6, 0.42 - 0.42 * sin((t * PI) / 2)];
		});
		const outline: Flat[] = [
			[-0.29, 0.74],
			[0.29, 0.74],
			...side,
			...side
				.slice(0, -1)
				.reverse()
				.map(([a, b]): Flat => [-a, b]),
		];
		w.moved(
			([a, b, c]) => [
				x + a,
				0.02 + b * 0.94 - c * 0.3,
				0.72 - b * 0.34 + c * 0.94,
			],
			() => {
				w.cut(
					0x5c4d3b,
					outline.map(([a, b]): Flat => [a * 1.05, (b - 0.36) * 1.04 + 0.36]),
					-0.01,
					0.012,
				);
				w.cut(0xffffff, outline, 0.01, 0.024, { dyed: 1 });
			},
		);
	}
}

/** A straw target on three legs, for bowmen; it looks along +z. */
export function butt(w: Work) {
	for (const s of [-1, 1])
		w.bar(
			OAK,
			[s * 0.62, 0, 0.18],
			[s * 0.1, 1.95, -0.12],
			0.075,
			0.06,
			w.far ? 4 : 6,
		);
	w.bar(OAK, [0, 0, -0.95], [0, 1.9, -0.12], 0.075, 0.06, w.far ? 4 : 6);
	w.bar(
		OAK,
		[-0.52, 0.52, 0.14],
		[0.52, 0.52, 0.14],
		0.07,
		0.07,
		w.far ? 4 : 6,
	);
	const lean = 0.14;
	w.moved(
		([a, b, c]) => [
			a,
			1.12 - c * cos(lean) + b * sin(lean),
			0.17 + b * cos(lean) + c * sin(lean),
		],
		() => {
			const sides = w.far ? 12 : 28;
			const rings: [number, number, number][] = [
				[0.58, 0.42, 0xb7a87f],
				[0.42, 0.27, 0x8d4a3f],
				[0.27, 0.12, 0xc2b691],
				[0.12, 0, 0x4a4238],
			];
			w.round(
				STRAW,
				[
					[0, -0.09],
					[0.56, -0.09],
					[0.6, 0],
					[0.58, 0.09],
				],
				[0, 0, 0],
				sides,
			);
			for (const [out, inner, hex] of rings)
				w.round(
					hex,
					[
						[out, 0.09],
						[inner, 0.09],
					],
					[0, 0, 0],
					sides,
				);
		},
	);
	if (w.far) return;
	for (const [x, y] of [
		[0.08, 1.2],
		[-0.17, 1.02],
		[0.28, 1.32],
	] as const) {
		w.bar(0x9a8867, [x, y, 0.24], [x + 0.03, y + 0.09, 0.82], 0.014, 0.014, 4);
		w.bar(
			0xb5ad9a,
			[x + 0.025, y + 0.075, 0.72],
			[x + 0.03, y + 0.09, 0.83],
			0.05,
			0.05,
			3,
		);
	}
}

/** A cask of ale on its end. */
export function tun(w: Work) {
	const oak = 0x705538;
	const sides = w.far ? 9 : 20;
	const bulge = (y: number) => 0.262 + 0.052 * (1 - ((y - 0.41) / 0.41) ** 2);
	w.round(
		oak,
		[
			[0.23, 0.045],
			[0.235, 0],
			[0.262, 0],
			...[0.16, 0.41, 0.66].map((y): [number, number] => [bulge(y), y]),
			[0.262, 0.82],
			[0.235, 0.82],
			[0.232, 0.775],
			[0, 0.775],
		],
		[0, 0, 0],
		sides,
	);
	for (const y of [0.05, 0.22, 0.6, 0.77])
		w.round(
			IRON,
			[
				[bulge(y - 0.022) - 0.004, y - 0.022],
				[bulge(y - 0.022) + 0.005, y - 0.022],
				[bulge(y + 0.022) + 0.005, y + 0.022],
				[bulge(y + 0.022) - 0.004, y + 0.022],
			],
			[0, 0, 0],
			sides,
		);
	if (w.far) return;
	// Where stave meets stave.
	for (let k = 0; k < 15; k++) {
		const a = (k / 15) * TAU;
		const on = (y: number): V => [
			cos(a) * (bulge(y) - 0.0015),
			y,
			sin(a) * (bulge(y) - 0.0015),
		];
		for (const y of [0, 0.205, 0.41, 0.615])
			w.bar(0x4a3825, on(y), on(y + 0.205), 0.007, 0.007, 3);
	}
	for (let k = -2; k <= 2; k++)
		w.beam(
			0x4f3c28,
			[k * 0.085 - 0.003, 0.774, -sin(Math.acos(Math.abs(k) * 0.37)) * 0.228],
			[k * 0.085 + 0.003, 0.779, sin(Math.acos(Math.abs(k) * 0.37)) * 0.228],
			0,
		);
}

/** A basket of what the gardens give. */
export function hamper(w: Work) {
	const wicker = 0x92754c;
	const sides = w.far ? 9 : 18;
	w.round(
		0x6d5636,
		[
			[0.17, 0],
			[0.235, 0.25],
			[0.215, 0.25],
			[0.2, 0.19],
			[0, 0.19],
		],
		[0, 0, 0],
		sides,
	);
	const random = randomOf(41);
	for (let row = 0; row < (w.far ? 2 : 6); row++) {
		const y = w.far ? 0.06 + row * 0.16 : 0.022 + row * 0.043;
		const r = 0.17 + 0.26 * y;
		w.round(
			row % 2 ? wicker : 0x84683f,
			[
				[r - 0.004, y - 0.02],
				[r + 0.012, y - 0.007],
				[r + 0.012, y + 0.007],
				[r - 0.004, y + 0.02],
			],
			[0, 0, 0],
			sides,
		);
	}
	const fruit = [0x7d4a36, 0x8a6a3a, 0x71753f];
	w.carved(fruit[0]!, (c) => {
		for (let k = 0; k < (w.far ? 3 : 7); k++) {
			const [a, d] = [k * 2.4, k ? 0.13 : 0];
			c.oval(
				cos(a) * d,
				0.215 + 0.02 * random(),
				sin(a) * d,
				0.052,
				0.048,
				0.052,
				0,
				w.far ? 5 : 8,
			);
		}
	});
	w.carved(fruit[2]!, (c) => {
		for (let k = 0; k < (w.far ? 2 : 5); k++) {
			const a = 1.1 + k * 2.4;
			c.oval(
				cos(a) * 0.075,
				0.255,
				sin(a) * 0.075,
				0.05,
				0.046,
				0.05,
				0,
				w.far ? 5 : 8,
			);
		}
	});
	for (const s of [-1, 1])
		w.along(
			wicker,
			[
				[s * 0.225, 0.21, -0.06],
				[s * 0.275, 0.29, -0.045],
				[s * 0.275, 0.29, 0.045],
				[s * 0.225, 0.21, 0.06],
			],
			0.018,
		);
}
