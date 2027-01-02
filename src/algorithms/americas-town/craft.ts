import {
	bar,
	board,
	built,
	frame,
	quad,
	turned,
	type Of,
	type Rgb,
	type Frame,
} from "../house/pieces";
import type { HouseStuff } from "../house/stuffs";
import type { V } from "../vector";

/** Local finish codes occupy the seed byte of the built surface. */
export const finish = {
	post: 171,
	adobe: 172,
	plaster: 173,
	stone: 190,
	ground: 200,
	quay: 201,
	clearing: 202,
} as const;
export const batch = () => ({ shape: built(), thatch: built() });
export type Batch = ReturnType<typeof batch>;
export const origin = frame([0, 0, 0]);
export const tint = (stuff: HouseStuff, rgb: Rgb, k = 1, seed = 0): Of => ({
	stuff,
	tint: rgb.map((v) => Math.min(1, k * v)) as unknown as Rgb,
	seed,
});
export const timber = tint("timber", [0.39, 0.266, 0.167]),
	reed = tint("timber", [0.64, 0.46, 0.244]),
	stone = tint("rubble", [0.52, 0.486, 0.409]),
	soil = tint("earth", [0.59, 0.466, 0.313]);
export const thread = tint("cloth", [0.77, 0.6, 0.363]),
	dark = tint("earth", [0.19, 0.125, 0.08]);
export const tau = Math.PI * 2;
export function pot(
	{ shape }: Batch,
	f: Frame,
	x: number,
	y: number,
	z: number,
	size: number,
	k = 1,
) {
	const of = tint("earth", [0.69, 0.346, 0.19], k);
	turned(
		shape,
		f,
		[x, y, z],
		[
			[0, 0],
			[0.23, 0],
			[0.38, 0.2],
			[0.412, 0.49],
			[0.35, 0.67],
			[0.174, 0.85],
			[0.173, 0.935],
			[0.222, 0.97],
			[0.21, 1],
			[0.125, 1],
			[0.11, 0.66],
			[0, 0.57],
		].map(([r, h]) => [r! * size, h! * size]),
		of,
		16,
	);
	for (const h of [0.46, 0.54, 0.6]) {
		const r = 0.42 - Math.max(0, h - 0.49) * 0.365;
		turned(
			shape,
			f,
			[x, y, z],
			[
				[r * size, (h - 0.018) * size],
				[r * size, (h + 0.017) * size],
			],
			h === 0.54 ? dark : thread,
			16,
		);
	}
}

/** Weaving in progress. The two uprights lean against the wall, leaving the warp exposed at the top. */
export function loom(b: Batch, f: Frame) {
	for (const x of [-0.61, 0.61]) {
		bar(b.shape, f, [x, 0.01, 0.46], [x, 2.11, 0.074], 0.079, 0.076, timber);
		for (const y of [0.36, 1.02, 1.84]) {
			const z = 0.47 - y * 0.185;
			for (let k = 0; k < 3; k++)
				board(
					b.shape,
					f,
					[x - 0.053, y + 0.021 * k, z - 0.061],
					[x + 0.053, y + 0.021 * k + 0.013, z + 0.063],
					thread,
				);
		}
	}
	for (const y of [0.34, 1, 1.85]) {
		const z = 0.47 - y * 0.185;
		bar(b.shape, f, [-0.755, y, z], [0.755, y, z], 0.071, 0.065, reed);
	}
	for (let j = 0; j < 53; j++) {
		const x = -0.48 + j * 0.0184;
		bar(
			b.shape,
			f,
			[x, 0.36, 0.439],
			[x, 1.88, 0.15],
			0.009,
			0.008,
			j % 6 === 0 ? dark : thread,
		);
	}
	const dyes = [
		thread,
		tint("cloth", [0.572, 0.19, 0.12]),
		tint("cloth", [0.17, 0.265, 0.287]),
		tint("cloth", [0.798, 0.521, 0.196]),
	];
	for (let j = 0; j < 21; j++) {
		const y = 0.34 + 0.035 * j;
		const z = 0.52 - y * 0.19;
		for (let k = 0; k < 23; k++) {
			const x = -0.49 + 0.0425 * k;
			const diamond = Math.abs(j - 10) + Math.abs(((k + 1) % 8) - 4);
			const color =
				k < 2 || k >= 21
					? 2
					: j < 2 || j > 18
						? 3
						: diamond < 4
							? diamond % 2
							: diamond < 7
								? 2
								: diamond < 9
									? 0
									: 1;
			quad(
				b.shape,
				f,
				[
					[x, y, z],
					[x + 0.0425, y, z],
					[x + 0.0425, y + 0.035, z - 0.00665],
					[x, y + 0.035, z - 0.00665],
				],
				dyes[color]!,
				// Each piece of dyed yarn belongs in the coloured centre of a fabric stripe.
				{ from: [0.2, y] },
			);
		}
	}
}

/** Round lashings, handles and hanging rope. The cross section stays square at this scale. */
export function line(
	b: Batch,
	f: Frame,
	a: V,
	c: V,
	diameter: number,
	of: Of = thread,
) {
	const up: V =
		Math.abs(a[0] - c[0]) + Math.abs(a[2] - c[2]) < 0.00001
			? [0, 0, 1]
			: [0, 1, 0];
	bar(b.shape, f, a, c, diameter, diameter, of, up);
}

export function loop(
	b: Batch,
	f: Frame,
	at: V,
	r: number,
	thick: number,
	of: Of,
	vertical = false,
) {
	const p = (i: number): V => {
		const a = (tau * i) / 16,
			k = r * Math.sin(a);
		return [
			at[0] + r * Math.cos(a),
			at[1] + (vertical ? k : 0),
			at[2] + (vertical ? 0 : k),
		];
	};
	for (let i = 0; i < 16; i++) line(b, f, p(i), p(i + 1), thick, of);
}

const wool = [
	tint("cloth", [0.83, 0.711, 0.495]),
	tint("cloth", [0.512, 0.19, 0.126]),
	tint("cloth", [0.142, 0.279, 0.302]),
	tint("cloth", [0.773, 0.443, 0.154]),
	tint("cloth", [0.325, 0.181, 0.153]),
	tint("cloth", [0.669, 0.268, 0.149]),
];
export function hanging(
	b: Batch,
	f: Frame,
	x: number,
	y: number,
	z: number,
	w: number,
	h: number,
	pattern: number,
) {
	const dye = pattern % 2 ? 2 : 1,
		border = pattern % 3 ? 4 : 3;
	const at = (i: number, j: number): V => {
		const u = i / 25,
			v = j / 22;
		return [
			x + w * (u - 0.5),
			y -
				h * v -
				0.046 * Math.sin(Math.PI * u) +
				v * 0.017 * Math.sin(8 * u + pattern),
			z +
				0.016 * Math.cos(19 * u + pattern) +
				v * (0.05 + 0.024 * Math.sin(14 * u)),
		];
	};
	const a = x - w / 2 - 0.055,
		c = x + w / 2 + 0.055;
	line(b, f, [a, y, z], [c, y, z], 0.048, timber);
	for (const k of [a, c])
		line(b, f, [k, y, -0.05], [k, y, z + 0.04], 0.037, timber);
	for (let i = 0; i < 25; i++) {
		for (let j = 0; j < 22; j++) {
			const hem = Math.min(j, 21 - j);
			const motif = Math.abs((i % 8) - 4) + Math.abs(j - 10);
			const color =
				i < 2 || i > 22
					? border
					: hem === 0 || hem === 3
						? 0
						: hem < 5
							? dye
							: motif <= 2
								? 3
								: motif === 3
									? 0
									: motif === 4
										? border
										: motif <= 6
											? dye
											: pattern % 2
												? 1
												: 2;
			quad(
				b.shape,
				f,
				[at(i + 1, j), at(i, j), at(i, j + 1), at(i + 1, j + 1)],
				wool[color]!,
				{ from: [0.19, j * 0.05] },
			);
		}
		const end = at(i, 22);
		line(
			b,
			f,
			end,
			[
				end[0] + 0.008,
				end[1] - 0.045 - 0.036 * Math.abs(Math.sin(i)),
				end[2] + 0.012,
			],
			0.012,
			wool[i % 4 === 0 ? dye : 0]!,
		);
	}
}

/** A sloping wicker body with a double rim, wrapped in alternate courses. */
export function hamper(
	b: Batch,
	f: Frame,
	x: number,
	y: number,
	z: number,
	r: number,
	h: number,
	lidded: boolean,
) {
	const tan = tint("straw", [0.578, 0.38, 0.195]);
	const radius = (t: number) =>
		r * (0.77 + 0.23 * t + 0.095 * Math.sin(t * Math.PI));
	turned(
		b.shape,
		f,
		[x, y, z],
		[
			[0, 0],
			[r * 0.77, 0],
			[r, 0.56 * h],
			[r, h],
			[r * 0.91, h],
			[r * 0.85, h * 0.65],
			[0, h * 0.64],
		],
		tan,
		16,
	);
	for (let i = 0; i <= 10; i++) {
		const v = i / 10,
			rr = radius(v);
		turned(
			b.shape,
			f,
			[x, y + h * v, z],
			[
				[rr, -0.011],
				[rr + 0.008, 0],
				[rr, 0.011],
			],
			i % 4 === 1 ? timber : reed,
			16,
		);
	}
	for (let i = 0; i < 16; i++) {
		const a = (tau * i) / 16,
			c = Math.cos(a),
			s = Math.sin(a);
		line(
			b,
			f,
			[x + r * 0.78 * c, y, z + r * 0.78 * s],
			[x + r * 1.03 * c, y + h, z + r * 1.03 * s],
			0.014,
			reed,
		);
	}
	loop(b, f, [x, y + h, z], r, 0.025, reed);
	if (lidded) {
		turned(
			b.shape,
			f,
			[x, y + h, z],
			[
				[r + 0.018, 0],
				[r, 0.042],
				[0.061, 0.113],
				[0, 0.113],
			],
			tan,
			16,
		);
		loop(b, f, [x, y + h + 0.116, z], 0.054, 0.016, timber, true);
	}
}

/** Baked clay dishes, including a lip above the inside surface. */
export function bowl(
	b: Batch,
	f: Frame,
	x: number,
	y: number,
	z: number,
	r: number,
	full: boolean,
) {
	turned(
		b.shape,
		f,
		[x, y, z],
		[
			[0, 0],
			[0.46 * r, 0],
			[0.93 * r, 0.44 * r],
			[r, 0.73 * r],
			[0.92 * r, 0.73 * r],
			[0.82 * r, 0.5 * r],
			[0.39 * r, 0.12 * r],
			[0, 0.12 * r],
		],
		tint("earth", [0.584, 0.275, 0.153]),
		20,
	);
	loop(b, f, [x, y + r * 0.7, z], 0.98 * r, 0.014, thread);
	if (full)
		for (let i = 0; i < 14; i++) {
			const angle = 2.4 * i,
				d = r * 0.195 * Math.sqrt(i);
			const size = r * (0.145 + 0.043 * (1 + Math.sin(i)));
			turned(
				b.shape,
				f,
				[
					x + d * Math.sin(angle),
					y + r * (0.72 - i * 0.018),
					z + d * Math.cos(angle),
				],
				[
					[0, 0],
					[size, size],
					[size * 0.72, 1.64 * size],
					[0, 1.76 * size],
				],
				wool[i % 3 ? 3 : 5]!,
				7,
			);
		}
}
