import { swept, rounded } from "../house/swept";
import { wood, type Builder } from "../edo/build";
import { quad, turned, type Of, type P } from "../house/pieces";
import type { V } from "../vector";
import { gilt, bronze, vermilion } from "./compound";
import { ink, rod, painting } from "./fittings";
import { desk } from "./life";

const gold: Of = { ...gilt, tint: [0.837, 0.564, 0.239] };
const jade: Of = { stuff: "paint", tint: [0.094, 0.29, 0.248] };
const indigo: Of = { stuff: "paint", tint: [0.125, 0.192, 0.265] };
const fire: Of = { stuff: "lamp", tint: [0.984, 0.698, 0.287], seed: 231 };
const tau = 2 * Math.PI;

function spin(b: Builder, p: V, profile: P[], mat: Of, n = 24) {
	turned(b.out, b.f, p, profile, mat, n);
}
function oval(
	b: Builder,
	at: V,
	w: number,
	h: number,
	d: number,
	mat: Of,
	n = 16,
) {
	const { x, y, z, at: origin } = b.here(at).f;
	const rows: P[] = [];
	for (let j = 0; j <= 8; j++) {
		const a = Math.PI * (j / 8 - 0.5);
		rows.push([Math.max(0.002, Math.cos(a)) * w, Math.sin(a) * h]);
	}
	turned(
		b.out,
		{ at: origin, x, y, z: [(z[0] * d) / w, 0, (z[2] * d) / w] },
		[0, 0, 0],
		rows,
		mat,
		n,
	);
}

// A folded lotus petal, with a raised midrib, flared sides and the tip turning back.
function petal(b: Builder, span: number, height: number, out: number, of: Of) {
	const at = (t: number, x: number): V => {
		const swell = Math.sin(Math.PI * t);
		const half = span * (0.018 + 0.234 * (1 - t) + 0.864 * swell ** 0.95);
		return [
			x * half,
			height * t + span * 0.17 * x * x * swell,
			out * (t + 0.134 * Math.sin(t * 5.8)) +
				span * (0.305 - 0.22 * x * x) * swell,
		];
	};
	for (let j = 0; j < 6; j++)
		for (let k = -2; k < 2; k++) {
			const a = j / 6,
				d = (j + 1) / 6,
				u = k / 2,
				v = (k + 1) / 2;
			const shade = 0.58 + 0.39 * a;
			quad(b.out, b.f, [at(a, u), at(a, v), at(d, v), at(d, u)], of, {
				open: [shade, shade, shade + 0.061, shade + 0.061],
			});
		}
}

const smoked: Of = { stuff: "iron", tint: [0.217, 0.143, 0.096] };
const oldGold: Of = { ...gilt, tint: [0.65, 0.423, 0.168] };

// Two recessed discs sit behind the head and body. A raised fillet and
// strings of beads separate the dark well of each disc from the open scrolls.
function nimbus(b: Builder, r: number) {
	const f = b.f;
	const mount = { ...f, y: f.z, z: [0, -1, 0] as V };
	turned(
		b.out,
		mount,
		[0, 0, 0],
		[
			[0.002, -0.02],
			[r, -0.02],
			[r, 0.019],
			[r * 0.92, 0.039],
			[r * 0.84, 0.02],
			[r * 0.71, 0.007],
			[r * 0.31, 0.008],
			[0.002, 0.004],
		],
		smoked,
		72,
	);
	for (const fraction of [0.73, 0.87, 0.985]) {
		const n = r * fraction,
			h = fraction === 0.87 ? 0.031 : 0.02;
		turned(
			b.out,
			mount,
			[0, 0, 0],
			[
				[n + 0.011, h - 0.008],
				[n + 0.008, h + 0.007],
				[n, h + 0.011],
				[n - 0.009, h + 0.005],
				[n - 0.011, h - 0.012],
			],
			oldGold,
			80,
		);
	}
	for (let j = 0; j < 72; j++) {
		const a = (tau * j) / 72,
			x = Math.cos(a),
			y = Math.sin(a);
		const size = r * 0.022;
		oval(b, [r * 0.919 * x, r * 0.919 * y, 0.036], size, size, size, gold, 6);
		if (j % 3) continue;
		const line: V[] = [];
		for (let i = 0; i < 9; i++) {
			const t = i / 8,
				angle = a + t * 0.236,
				rad = r * (0.79 + 0.046 * Math.sin(t * tau));
			line.push([rad * Math.cos(angle), rad * Math.sin(angle), 0.034]);
		}
		swept(b.out, f, line, rounded(0.012, 5), oldGold, {
			smooth: true,
			right: [0, 0, 1],
		});
	}
}

// The outline tapers above the head. Each loop carries two opposing tendrils,
// broad where they spring from the stem and pointed at the return.
function halo(b: Builder) {
	nimbus(b.here([0, 0.937, 0.012]), 0.637);
	nimbus(b.here([0, 1.604, 0.076]), 0.391);
	const point = (a: number, r: number, z: number): V => [
		0.987 * r * Math.sin(a) * (1 - 0.136 * Math.cos(a)),
		1.118 + 1.087 * r * Math.cos(a),
		z,
	];
	for (const scale of [0.719, 0.952, 1]) {
		const line = Array.from({ length: 101 }, (_, i) =>
			point((tau * i) / 100, scale, 0.01),
		);
		swept(
			b.out,
			b.f,
			line,
			rounded(scale === 1 ? 0.038 : 0.019, 7),
			scale === 1 ? oldGold : gold,
			{ smooth: true, right: [0, 0, 1] },
		);
	}
	for (let j = 0; j < 24; j++) {
		const a = (tau * j) / 24;
		for (const sign of [-1, 1]) {
			const line: V[] = [];
			for (let k = 0; k < 22; k++) {
				const t = k / 21;
				const phi = 6.88 * t;
				const ang = a + sign * (0.066 + (0.091 - 0.084 * t) * Math.sin(phi));
				const r = 0.835 + sign * 0.053 - (0.175 - 0.164 * t) * Math.cos(phi);
				line.push(point(ang, r, 0.028 + 0.019 * Math.sin(t * 4)));
			}
			swept(b.out, b.f, line, rounded(0.042, 6), sign > 0 ? gold : oldGold, {
				right: [0, 0, 1],
				smooth: true,
				taper: (t) => [0.68, 0.23 + 0.92 * Math.sin(Math.PI * t) ** 0.48],
			});
			oval(b, line.at(-1)!, 0.021, 0.022, 0.013, gold, 7);
		}
		const stem = Array.from({ length: 13 }, (_, i) =>
			point(a + 0.036 * Math.sin(i * 0.53), 0.657 + 0.029 * i, 0.046),
		);
		swept(b.out, b.f, stem, rounded(0.029, 6), gold, {
			right: [0, 0, 1],
			smooth: true,
			taper: (t) => [0.7, 0.42 + 0.69 * Math.sin(t * 7) ** 2],
		});
	}
}

function lotus(b: Builder) {
	halo(b.here([0, 0, -0.466]));
	spin(
		b,
		[0, 0, 0],
		[
			[0.689, 0],
			[0.683, 0.038],
			[0.58, 0.081],
			[0.728, 0.173],
			[0.809, 0.235],
			[0.82, 0.257],
			[0.802, 0.267],
			[0.003, 0.267],
		],
		oldGold,
		64,
	);
	for (let j = 0; j < 3; j++) {
		const count = 16 + j;
		for (let k = 0; k < count; k++) {
			const ring = b.here(
				[0, 0.006 + 0.052 * j, 0],
				((k + 0.5 * j) * tau) / count,
			);
			const base = ring.here([0, 0, 0.592 + 0.059 * j]);
			const mat = j === 2 ? gold : oldGold;
			const pt = (x: number, t: number): V => {
				const wide = 0.163 * Math.sin(t * Math.PI * 0.65) ** 0.5;
				return [
					x * wide,
					0.185 * t - 0.084 * x * x * t + 0.017 * Math.cos(x * Math.PI) * t * t,
					0.193 * t + 0.055 * Math.sin(Math.PI * t) - 0.052 * x * x * t,
				];
			};
			for (let l = 0; l < 6; l++)
				for (let m = -4; m < 4; m++) {
					const u = m / 4,
						v = (m + 1) / 4,
						a = 0.012 + (0.988 * l) / 6,
						d = 0.012 + (0.988 * (l + 1)) / 6;
					const c = 0.34 + 0.51 * a - 0.12 * u * u;
					quad(b.out, base.f, [pt(u, a), pt(v, a), pt(v, d), pt(u, d)], mat, {
						open: [c, c, c + 0.105, c + 0.105],
					});
				}
			const line = Array.from({ length: 13 }, (_, i) => pt(i / 6 - 1, 1));
			swept(b.out, base.f, line, rounded(0.008, 5), gilt, { smooth: true });
		}
	}
}

function lamp(b: Builder) {
	spin(
		b,
		[0, -0.61, 0],
		[
			[0.009, 0],
			[0.049, 0.041],
			[0.126, 0.123],
			[0.124, 0.158],
			[0.184, 0.205],
			[0.13, 0.23],
			[0.134, 0.467],
			[0.212, 0.501],
			[0.208, 0.526],
			[0.073, 0.584],
			[0.021, 0.61],
		],
		gilt,
		8,
	);
	spin(
		b,
		[0, -0.377, 0],
		[
			[0.136, 0],
			[0.136, 0.227],
		],
		fire,
		8,
	);
	for (let i = 0; i < 8; i++) {
		const a = b.here([0, 0, 0], (i * tau) / 8);
		a.box(-0.01, 0.01, -0.387, -0.123, 0.124, 0.144, bronze);
		rod(a, [0, -0.41, 0.162], [0, -0.691, 0.162], 0.006, gold);
		oval(a, [0, -0.698, 0.162], 0.024, 0.042, 0.024, gilt, 8);
	}
}

// A canopy hung with short strings of gilt pendants. The longer silk banners
// hang to either side of the central opening, clear of the worshippers' aisle.
function ornaments(b: Builder) {
	for (let n = 0; n < 6; n++) {
		const x = (n - 3) * 0.556;
		const arc = (u: number): V => [
			x + 0.556 * u,
			3.121 - 0.193 * Math.sin(Math.PI * u) ** 0.77,
			0.812,
		];
		const points = Array.from({ length: 25 }, (_, i) => arc(i / 24));
		swept(b.out, b.f, points, rounded(0.012, 5), gold, { smooth: true });
		for (let j = 0; j < 12; j++) {
			const [x, y, z] = arc(j / 12);
			oval(b, [x, y, z], 0.014, 0.018, 0.012, j % 3 ? gold : jade, 6);
			if (j % 2) continue;
			const h = j === 6 ? 0.139 : 0.075;
			rod(b, [x, y, z], [x, y - h, z], 0.004, gold, 0.004, 5);
			oval(b, [x, y - h, z], 0.024, 0.041, 0.013, gilt, 6);
			rod(
				b,
				[x, y - h - 0.029, z],
				[x, y - h - 0.064, z],
				0.013,
				gold,
				0.001,
				6,
			);
		}
	}
	for (const s of [-1, 1]) {
		const banner = b.here([s * 2.279, 0, 0.681], -s * 0.245);
		rod(banner, [0, 3.924, 0], [0, 2.969, 0], 0.008, bronze);
		for (const k of [-1, 1]) {
			rod(banner, [0, 3.014, 0], [k * 0.247, 2.791, 0], 0.012, gilt);
			rod(banner, [0, 2.791, 0], [k * 0.26, 2.791, 0], 0.014, gold);
			oval(banner, [k * 0.261, 2.791, 0], 0.025, 0.024, 0.029, bronze, 7);
		}
		for (const i of [-1, 0, 1]) {
			const w = i === 0 ? 0.124 : 0.023,
				dx = i * 0.182;
			const pt = (u: number, t: number): V => [
				dx + u * w,
				2.79 - t * (i === 0 ? 1.239 : 1.506),
				0.029 * Math.sin(t * 7 + dx * 8) + 0.013 * Math.cos(4 * u + t),
			];
			for (let j = 0; j < 14; j++)
				for (let k = 0; k < 6; k++) {
					const u = k / 3 - 1,
						v = (k + 1) / 3 - 1,
						a = j / 14,
						d = (j + 1) / 14;
					quad(
						b.out,
						banner.f,
						[pt(u, d), pt(v, d), pt(v, a), pt(u, a)],
						i === 0 ? { ...navyBrocade, seed: 246 } : gold,
					);
					if (!i)
						b.out.grain.splice(
							-8,
							8,
							k / 6,
							d,
							(k + 1) / 6,
							d,
							(k + 1) / 6,
							a,
							k / 6,
							a,
						);
				}
			const [x, y, z] = pt(0, 1);
			rod(banner, [x - w, y, z], [x + w, y, z], 0.014, bronze);
			const many = i === 0 ? 4 : 1;
			for (let k = -many; k <= many; k++) {
				const u = x + (0.94 * w * k) / many;
				rod(banner, [u, y, z], [u, y - 0.139, z], 0.007, gilt, 0.005, 6);
				oval(banner, [u, y - 0.134, z], 0.013, 0.034, 0.01, gold, 6);
			}
		}
	}
}
export function sanctuary(b: Builder) {
	b.box(-2.138, 2.138, 0, 3.77, -0.706, -0.603, indigo);
	painting(b.here([-2.105, 0.786, -0.599]), 4.21, 2.506, 236);
	for (const s of [-1, 1]) {
		for (const x of [0.695, 1.408, 2.094]) {
			const at = s * x;
			b.box(at - 0.013, at + 0.013, 0.75, 3.293, -0.606, -0.563, ink);
			b.box(at - 0.003, at + 0.003, 0.78, 3.273, -0.57, -0.556, gold);
		}
		rod(b, [s * 1.414, 0.01, -0.3], [s * 1.414, 3.521, -0.3], 0.133, vermilion);
		for (const h of [0.767, 0.968, 2.914, 3.106])
			rod(b, [s * 1.414, h, -0.3], [s * 1.414, h + 0.073, -0.3], 0.147, gilt);
	}
	for (const [y, w, h, mat] of [
		[0, 1.97, 0.143, ink],
		[0.143, 1.92, 0.046, gilt],
		[0.189, 1.784, 0.404, vermilion],
		[0.59, 1.85, 0.056, ink],
		[0.646, 1.92, 0.05, gold],
		[0.696, 2.013, 0.076, ink],
		[0.772, 2.04, 0.043, gilt],
	] as const)
		b.box(-w, w, y, y + h, -0.578, 0.28 + w * 0.191, mat);
	for (let j = -3; j <= 3; j++) {
		const x = j * 0.478;
		b.box(x - 0.22, x + 0.22, 0.231, 0.557, 0.62, 0.64, gold);
		b.box(x - 0.194, x + 0.194, 0.254, 0.537, 0.639, 0.651, jade);
		for (let k = 0; k < 8; k++) {
			const a = (k * tau) / 8;
			rod(
				b,
				[x, 0.394, 0.669],
				[x + 0.119 * Math.sin(a), 0.395 + 0.107 * Math.cos(a), 0.667],
				0.033,
				gilt,
				0.004,
				7,
			);
		}
	}
	lotus(b.here([0, 0.817, 0.017]));
	for (let j = 0; j < 5; j++) {
		const w = 1.391 + 0.117 * j;
		b.box(
			-w,
			w,
			3.041 + j * 0.106,
			3.136 + j * 0.106,
			-0.667,
			0.57 + j * 0.122,
			j % 2 ? jade : gilt,
		);
	}
	ornaments(b);
	for (const s of [-1, 1]) {
		const x = 1.648 * s;
		rod(b, [x, 3.924, 0.953], [x, 2.691, 0.953], 0.012, gold);
		lamp(b.here([x, 2.693, 0.953]));
	}
	// Bands of the canopy turn under the soffit and are visible from below.
	for (const r of [0.318, 0.343, 0.622, 0.638, 0.811]) {
		spin(
			b,
			[0, 3.02, -0.008],
			[
				[r, 0.024],
				[r - 0.007, 0.009],
				[r - 0.019, 0.011],
				[r - 0.024, 0.023],
			],
			r === 0.622 ? jade : oldGold,
			60,
		);
	}
	const table = b.here([0, 0, 1.425]);
	desk(table, 1.596, 0.598, ink);
	// A woven runner folded over the lip of the offering table.
	const hang = (u: number, t: number): V => {
		const fold = 0.014 * Math.sin(u * tau * 7) + 0.006 * Math.cos(u * tau * 4);
		return [
			(u - 0.5) * 1.22,
			0.585 - t * (0.479 + 0.016 * Math.sin(u * tau * 2)),
			0.312 + fold * t,
		];
	};
	const cloth = { ...navyBrocade, seed: 245 };
	for (let i = 0; i < 84; i++) {
		const u = i / 84,
			v = (i + 1) / 84;
		for (let j = 0; j < 4; j++) {
			const a = j / 4,
				d = (j + 1) / 4;
			quad(
				b.out,
				table.f,
				[hang(u, d), hang(v, d), hang(v, a), hang(u, a)],
				cloth,
			);
			b.out.grain.splice(-8, 8, u, d, v, d, v, a, u, a);
		}
		const [x, h, z] = hang(u, 1);
		rod(
			table,
			[x, h, z],
			[x + 0.002, h - 0.028, z + 0.002],
			0.0034,
			gold,
			0.003,
			5,
		);
	}
	table.box(-0.61, 0.61, 0.574, 0.604, 0.17, 0.314, navyBrocade);
	spin(
		table,
		[0, 0.601, 0.036],
		[
			[0.123, 0],
			[0.12, 0.061],
			[0.194, 0.151],
			[0.184, 0.239],
			[0.147, 0.257],
			[0.199, 0.279],
			[0.171, 0.305],
			[0.006, 0.269],
		],
		bronze,
		36,
	);
	spin(
		table,
		[0, 0.887, 0.036],
		[
			[0.158, 0],
			[0.099, 0.009],
			[0.002, 0.007],
		],
		{ stuff: "earth", tint: [0.598, 0.551, 0.482] },
		32,
	);
	for (const [y, r] of [
		[0.636, 0.117],
		[0.705, 0.166],
		[0.827, 0.191],
		[0.876, 0.198],
	] as const)
		spin(
			table,
			[0, y, 0.036],
			[
				[r, 0],
				[r + 0.006, 0.005],
				[r, 0.012],
			],
			gold,
			36,
		);
	for (let i = 0; i < 12; i++) {
		const rim = table.here([0, 0.766, 0.036], (i * tau) / 12);
		const badge = rim.here([0, 0, 0.194]);
		for (let j = 0; j < 7; j++) {
			const a = (j * tau) / 7;
			rod(
				badge,
				[0, 0, 0.003],
				[0.036 * Math.sin(a), 0.038 * Math.cos(a), -0.004],
				0.009,
				gold,
				0.002,
				6,
			);
		}
		oval(badge, [0, 0, 0.009], 0.009, 0.009, 0.004, gold, 7);
	}
	for (const side of [-1, 1]) {
		const line: V[] = [];
		for (let k = 0; k <= 24; k++) {
			const a = (tau * k) / 24;
			line.push([
				side * (0.212 + 0.056 * Math.sin(a)),
				0.795 + 0.046 * Math.cos(a),
				0.036,
			]);
		}
		swept(b.out, table.f, line, rounded(0.016, 7), gold, {
			right: [0, 0, 1],
			smooth: true,
		});
		const bail = table.here([0.247 * side, 0.739, 0.036], Math.PI / 2);
		spin(
			bail,
			[0, 0, 0],
			[
				[0.008, 0],
				[0.022, 0.023],
				[0.019, 0.039],
				[0.006, 0.059],
			],
			bronze,
			9,
		);
	}
	for (let i = 0; i < 3; i++)
		rod(
			table,
			[i * 0.029 - 0.028, 0.883, 0.012],
			[i * 0.043 - 0.047, 1.11, 0.015],
			0.003,
			wood,
		);
	for (const s of [-1, 1]) {
		const x = s * 0.678;
		spin(
			table,
			[x, 0.601, 0],
			[
				[0.112, 0],
				[0.113, 0.037],
				[0.035, 0.112],
				[0.021, 0.277],
				[0.103, 0.316],
				[0.11, 0.355],
				[0.004, 0.34],
			],
			gilt,
		);
		rod(table, [x, 0.941, 0], [x, 1.204, 0], 0.036, {
			stuff: "paint",
			tint: [0.92, 0.82, 0.61],
		});
		spin(
			table,
			[x, 1.205, 0],
			[
				[0.003, 0.009],
				[0.014, 0.015],
				[0.018, 0.026],
				[0.017, 0.039],
				[0.011, 0.058],
				[0.006, 0.075],
				[0.001, 0.098],
			],
			fire,
			12,
		);
		rod(table, [x, 1.2, 0], [x + 0.003, 1.225, 0], 0.003, ink);
		for (const [h, r] of [
			[0.614, 0.113],
			[0.698, 0.052],
			[0.811, 0.035],
			[0.888, 0.069],
			[0.936, 0.111],
		] as const)
			spin(
				table,
				[x, h, 0],
				[
					[r - 0.005, 0],
					[r + 0.003, 0.005],
					[r + 0.003, 0.012],
					[r - 0.005, 0.017],
				],
				gold,
			);
		const vase = table.here([s * 1.214, 0.604, 0]);
		spin(
			vase,
			[0, 0, 0],
			[
				[0.112, 0],
				[0.064, 0.06],
				[0.126, 0.149],
				[0.092, 0.241],
				[0.059, 0.264],
				[0.089, 0.354],
			],
			bronze,
		);
		for (let k = 0; k < 5; k++) {
			const a = vase.here([0, 0.303, 0], k * 2.4);
			const h = 0.32 + 0.087 * k;
			rod(a, [0, 0, 0], [0, h, 0.219], 0.008, jade);
			const flower = a.here([0, h, 0.219]);
			oval(flower, [0, 0.023, 0], 0.036, 0.032, 0.036, gilt, 9);
			for (let j = 0; j < 12; j++) {
				const inner = j % 2 === 1;
				const t = flower.here([0, 0, 0], (j * tau) / 12);
				petal(
					t,
					0.046,
					inner ? 0.125 : 0.076,
					inner ? 0.056 : 0.101,
					k % 2
						? { ...gold, tint: [0.919, 0.767, 0.465] }
						: { ...vermilion, stuff: "paint", tint: [0.806, 0.403, 0.316] },
				);
			}
			const leaves = a.here([0, h * 0.47, 0.11], k * 1.83);
			for (const t of [0, Math.PI])
				petal(leaves.here([0, 0, 0], t), 0.07, 0.085, 0.145, jade);
		}
	}
}
const navyBrocade: Of = { stuff: "cloth", tint: [0.197, 0.226, 0.304] };

export function bell(b: Builder) {
	spin(
		b,
		[0, 0, 0],
		[
			[0.481, 0.091],
			[0.522, 0.013],
			[0.559, 0.042],
			[0.569, 0.086],
			[0.526, 0.147],
			[0.488, 0.992],
			[0.442, 1.156],
			[0.294, 1.24],
			[0.113, 1.273],
			[0.012, 1.278],
		],
		bronze,
		44,
	);
	for (const y of [0.137, 0.248, 0.286, 0.739, 0.782, 1.024]) {
		const r = 0.53 - 0.046 * y;
		spin(
			b,
			[0, y, 0],
			[
				[r, 0],
				[r + 0.006, 0.024],
				[r, 0.038],
			],
			bronze,
			40,
		);
	}
	for (let i = 0; i < 4; i++) {
		const q = b.here([0, 0, 0], (i * tau) / 4);
		rod(q, [0, 0.134, 0.531], [0, 1.099, 0.48], 0.027, bronze);
		rod(q, [0, 0.464, 0.49], [0, 0.464, 0.563], 0.127, bronze);
		for (let j = 1; j < 8; j++)
			for (let k = 0; k < 3; k++) {
				const a = q.here([0, 0.849 + k * 0.072, 0], (j * tau) / 32);
				rod(a, [0, 0, 0.474], [0, 0, 0.561], 0.027, bronze, 0.023, 9);
			}
	}
	for (const s of [-1, 1])
		rod(b, [s * 0.133, 1.239, 0], [0, 1.621, 0], 0.043, bronze);
}
