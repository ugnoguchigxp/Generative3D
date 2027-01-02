import { corner, quad, turned, type Rgb, type Of } from "../house/pieces";
import { randomOf } from "../random";
import { unit, type V } from "../vector";
import { cedar, iron, panel, soot, wood, type Builder } from "./build";

const bronze: Of = { stuff: "iron", tint: [0.6, 0.457, 0.247] };
const bamboo: Of = { stuff: "timber", tint: [0.64, 0.5, 0.296] };
const rope: Of = { stuff: "timber", tint: [0.738, 0.577, 0.344] };

/** A cloth hung from a beam projecting out from a post on the upper floor. */
export function banner(b: Builder, top: number, sign: number, dye: Rgb) {
	const { box, out, f } = b;
	box(-0.053, 0.053, top - 0.046, top + 0.048, -0.04, 1.396, soot);
	box(-0.089, 0.089, top - 0.384, top + 0.088, 0.067, 0.159, iron);
	box(-0.062, 0.062, top - 0.033, top + 0.033, 1.34, 1.422, bronze);
	b.bar([0, top - 0.353, 0.134], [0, top, 0.429], 0.057, 0.057, wood);
	const length = Math.min(top - 2.905, 2.55);
	for (let i = 0; i < 6; i++) {
		const z = 0.586 + 0.145 * i;
		box(-0.022, 0.022, top - 0.146, top + 0.058, z - 0.023, z + 0.023, rope);
	}
	// The top stays fixed to the ties, the free bottom edge billows.
	const sections = 16;
	const start = out.position.length / 3;
	for (let j = 0; j <= sections; j++) {
		const v = j / sections;
		for (let i = 0; i <= sections; i++) {
			const u = i / sections;
			const a = 11 * u + 2.8 * v + sign;
			const x = (1 - v) * (0.067 * Math.sin(a) + 0.066 * Math.cos(4 * v));
			const h = top - 0.105 - length * (1 - v) + 0.033 * Math.cos(a) * (1 - v);
			const normal = unit([1, x / length, (1 - v) * 0.82 * Math.cos(a)]);
			corner(
				out,
				f,
				[x, h, 1.367 - 0.824 * u],
				normal,
				{ stuff: "lettered", seed: sign, tint: dye },
				[u, v],
				0.89 + 0.105 * Math.sin(a),
			);
			if (i > 0 && j > 0) {
				const k = start + j * (sections + 1) + i,
					p = k - sections - 1;
				out.index.push(p - 1, p, k, p - 1, k, k - 1);
			}
		}
	}
}

/** Thin split bamboo laced with dark thread, from hooks to the heavy bottom rail. */
export function blind(b: Builder, w: number, top: number, bottom: number) {
	const { box } = b;
	const n = Math.ceil((top - bottom) / 0.036);
	const step = (top - bottom) / n;
	for (let i = 0; i < n; i++) {
		const y = bottom + step * i;
		box(-w, w, y, y + step * 0.87, 0.194, 0.213, i % 5 ? bamboo : cedar);
	}
	for (const s of [-1, 1]) {
		box(
			-w - 0.038,
			w + 0.038,
			(s < 0 ? bottom : top) - 0.036,
			(s < 0 ? bottom : top) + 0.036,
			0.163,
			0.229,
			wood,
		);
		box(
			s * w * 0.79 - 0.024,
			s * w * 0.79 + 0.024,
			top - 0.04,
			top + 0.059,
			0.015,
			0.201,
			iron,
		);
		for (const dx of [0, 0.022]) {
			const x = s * (w * 0.77 + dx);
			box(
				x - 0.005,
				x + 0.005,
				bottom - 0.042,
				top + 0.039,
				0.209,
				0.235,
				soot,
			);
		}
	}
}

/** Frame, brass pulls and narrow paper labels on the drawers of a merchant's counter. */
export function drawers(b: Builder, width: number) {
	const { box } = b;
	const n = Math.max(1, Math.round(width / 0.53));
	const d = width / n;
	for (let i = 0; i < n; i++) {
		const unit = b.here([(i + 0.5) * d - width / 2, 0, 0]);
		for (const y of [0.272, 0.486]) {
			unit.box(
				-d / 2 + 0.009,
				d / 2 - 0.009,
				y - 0.101,
				y + 0.101,
				0,
				0.024,
				wood,
			);
			unit.box(-0.056, 0.056, y - 0.034, y + 0.036, 0.022, 0.04, iron);
			for (const x of [-0.036, 0.036])
				unit.box(
					x - 0.007,
					x + 0.007,
					y - 0.031,
					y + 0.005,
					0.037,
					0.071,
					bronze,
				);
			unit.box(-0.042, 0.042, y - 0.042, y - 0.026, 0.058, 0.079, bronze);
			if (d > 0.39)
				unit.box(-d * 0.429, -d * 0.246, y - 0.038, y + 0.038, 0.023, 0.029, {
					stuff: "paper",
					tint: [0.86, 0.73, 0.52],
				});
		}
	}
	for (const x of [-width / 2, width / 2])
		box(x - 0.021, x + 0.021, 0.14, 0.61, 0, 0.054, soot);
}

/** Staves, three pairs of hoops and a water surface, with a bamboo spout. */
export function rainTub(b: Builder) {
	const { out, f, box } = b;
	const c: V = [0, 0, 0];
	for (let i = 0; i < 22; i++) {
		const side = b.here([0, 0, 0], (i * Math.PI) / 11);
		const w = 0.049;
		const of: Of = {
			stuff: "timber",
			tint: [0.48 + 0.031 * (i % 5), 0.354 + 0.017 * (i % 5), 0.21],
		};
		side.box(-w, w, 0.025, 0.761, 0.313, 0.349, of);
	}
	turned(
		out,
		f,
		c,
		[
			[0.31, 0],
			[0.326, 0.755],
			[0.3, 0.755],
			[0.304, 0.633],
		],
		wood,
		24,
	);
	for (const y of [0.098, 0.16, 0.578, 0.66])
		turned(
			out,
			f,
			c,
			[
				[0.345, y],
				[0.357, y + 0.008],
				[0.357, y + 0.035],
				[0.345, y + 0.043],
			],
			soot,
			24,
		);
	turned(
		out,
		f,
		c,
		[
			[0.32, 0.645],
			[0.001, 0.645],
		],
		{ stuff: "water", tint: [0.2, 0.3, 0.29] },
		24,
	);
	for (const x of [-0.192, 0.192])
		box(x - 0.046, x + 0.046, 0, 0.052, -0.296, 0.296, soot);
	box(-0.103, 0.103, 0.185, 0.562, 0.343, 0.36, wood);
	panel(b.here([0, 0, 0.362]), 0.183, 0.206, 0.545, 54, [0.268, 0.19, 0.129]);
}

/** Household fabrics strung over a rail. The lower end leaves the way clear. */
export function dryingRack(
	b: Builder,
	seed: number,
	width: number,
	high: number,
) {
	const pick = randomOf(seed, 114);
	const { box } = b;
	for (const s of [-1, 1]) {
		const x = s * (width / 2 - 0.062);
		box(x - 0.033, x + 0.033, 0, high + 0.091, -0.031, 0.031, wood);
		box(x - 0.051, x + 0.051, high - 0.045, high + 0.056, -0.043, 0.113, rope);
		box(x - 0.077, x + 0.077, 0, 0.22, -0.083, 0.083, stoneFoot);
	}
	box(-width / 2, width / 2, high - 0.023, high + 0.024, 0.033, 0.092, bamboo);
	const dyes: Rgb[] = [
		[0.195, 0.311, 0.395],
		[0.79, 0.757, 0.632],
		[0.472, 0.268, 0.208],
		[0.275, 0.383, 0.355],
	];
	const count = Math.max(2, Math.floor((width - 0.22) / 0.47));
	const cut = (width - 0.23) / count;
	for (let i = 0; i < count; i++) {
		const x = cut * (i - (count - 1) / 2);
		const cloth = dyes[(i + seed) & 3]!;
		const z = 0.095;
		panel(
			b.here([x, 0, z]),
			cut - 0.048,
			high - 0.38 - pick() * 0.506,
			high + 0.03,
			14 + (i % 3),
			cloth,
			true,
		);
		quad(
			b.out,
			b.f,
			[
				[x - cut / 2 + 0.024, high + 0.03, 0.02],
				[x - cut / 2 + 0.024, high + 0.03, z],
				[x + cut / 2 - 0.024, high + 0.03, z],
				[x + cut / 2 - 0.024, high + 0.03, 0.02],
			],
			{ stuff: "cloth", tint: cloth },
		);
		box(x - 0.013, x + 0.013, high - 0.064, high + 0.052, 0.013, 0.112, cedar);
	}
}
const stoneFoot: Of = { stuff: "ashlar", tint: [0.415, 0.401, 0.374] };
