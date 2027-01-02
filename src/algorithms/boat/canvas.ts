import { mix, type V } from "../vector";
import { net } from "./hull";
import { both, surface } from "./outfit";
import { brass, teak, red, bone, type Painter } from "./paint";
import type { ShipPlan } from "./ship";

const rope: V = [0.049, 0.031, 0.023],
	flax: V = [0.61, 0.428, 0.231],
	spar: V = [0.324, 0.132, 0.049];
const linen: V = [0.941, 0.837, 0.624],
	edge: V = [0.514, 0.363, 0.223];
const pi = Math.PI;
type Cloth = (u: number, v: number) => V;
export const line = (a: V, b: V, t: number): V => [
	mix(a[0], b[0], t),
	mix(a[1], b[1], t),
	mix(a[2], b[2], t),
];

/** Shared vertices give the belly a continuous normal. Seams, reef points and hems follow the same surface. */
export function cloth(
	p: Painter,
	at: Cloth,
	panels: number,
	tint: V = linen,
	hem = 1,
) {
	const samples = (n: number, point: (t: number) => V) =>
		Array.from({ length: n + 1 }, (_, j) => point(j / n));
	const columns = panels * 4;
	const grid = Array.from({ length: columns + 1 }, (_, i) =>
		samples(12, (v) => at(i / columns, v)),
	);
	net(p.out, grid, 1);
	for (let j = 0; j <= columns; j++)
		for (let k = 0; k <= 12; k++) {
			const u = j / columns,
				v = k / 12;
			const f =
				(j % 4 === 0 ? 0.784 : 1) *
				(0.93 + 0.07 * Math.sin(pi * u)) *
				(1 - 0.136 * v ** 8) *
				(k % 3 === 0 ? 0.938 : 1);
			p.out.tint.push(tint[0] * f, tint[1] * f, tint[2] * f);
		}
	for (const v of [0, 1])
		for (let i = 0; i < 16; i++)
			p.pipe(edge, at(i / 16, v), at((i + 1) / 16, v), 0.052 * hem, 5);
	for (const u of [0, 1])
		for (let i = 0; i < 12; i++)
			p.pipe(edge, at(u, i / 12), at(u, (i + 1) / 12), 0.06 * hem, 5);
}

/** A jib or lateen sail, with a narrow reinforced head instead of a zero-area tip. */
export function triangle(p: Painter, a: V, b: V, c: V, draft: number, hem = 1) {
	cloth(
		p,
		(u, v) => {
			const [x, y, z] = line(line(a, b, u), c, v * 0.996);
			const fill =
				draft * Math.sin(pi * u) * (1 - v) * (0.49 + Math.sin(pi * v));
			return [x + fill, y + fill * 0.264, z + fill * 0.31];
		},
		8,
		linen,
		hem,
	);
}

export function spread(
	lower: Painter,
	roof: Painter,
	p: Painter,
	sheets: Painter,
	plan: ShipPlan,
) {
	const { sails, asked, deck, bridge } = plan;
	if (!sails) return;
	const { long: L, wide } = asked,
		H = sails.height,
		Y = deck.floor,
		early = sails.rows === 0;
	const Z = (t: number) => L * (t - 0.5);
	const stations = [sails.mizzen, sails.main, sails.fore];
	const height = [early ? 0.722 : 0.797, 1, early ? 0.925 : 0.932];
	const mast = (j: number, f: number): V => [
		0,
		Y + H * height[j]! * f,
		Z(stations[j]!) - f * H * 0.037,
	];
	const bow = Z(0.977);
	const tack = (f: number): V => [
		0,
		surface(plan, bow) + 0.56 + f * L * 0.098,
		mix(bow, L / 2 + sails.head, f),
	];
	lower.pipe(spar, [0, Y, Z(0.862)], tack(0.279), 0.704, 14, 0.577);
	p.pipe(spar, tack(0.279), tack(0.8), 0.577, 14, 0.369);
	p.pipe(teak, tack(0.59), tack(1), 0.418, 12, 0.123);
	for (let i = 0; i < 10; i++)
		p.pipe(
			i % 2 ? rope : brass,
			tack(i * 0.093),
			tack(i * 0.093 + 0.014),
			0.787 - i * 0.056,
			12,
		);
	for (const side of both) {
		const heel: V = [side * 1.153, Y - 0.974, bow - L * 0.025];
		p.pipe(rope, heel, tack(0.616), 0.104, 6);
		p.pipe(rope, heel, tack(0.931), 0.069, 6);
	}
	if (early) {
		const sprit = (u: number): V => [
			(u - 0.5) * 4.96,
			tack(0.71)[1],
			tack(0.71)[2] - (u - 0.5) * 5.135,
		];
		p.pipe(spar, sprit(-0.05), sprit(1.05), 0.206, 9);
		cloth(
			sheets,
			(u, v) => [
				sprit(u)[0] + 0.691 * Math.sin(pi * v),
				sprit(u)[1] - (1 - v) * (2.995 - 0.709 * Math.sin(pi * u)),
				sprit(u)[2] + 0.671 * Math.sin(pi * v),
			],
			7,
		);
	} else {
		for (let i = 0; i < 3; i++) {
			const foot = tack(0.985 - i * 0.259),
				head = mast(2, 0.955 - i * 0.151);
			const clew: V = [
				1.98 - i * 0.74,
				foot[1] + H * (0.068 - 0.062 * i),
				Z(1.052 - i * 0.076),
			];
			p.pipe(rope, foot, head, 0.082, 6);
			triangle(
				sheets,
				line(foot, head, 0.038),
				clew,
				line(foot, head, 0.812 - 0.079 * i),
				2.18 - 0.24 * i,
			);
			for (const side of both)
				p.pipe(rope, clew, [side * wide * 0.31, Y + 1, Z(0.83)], 0.048, 5);
		}
	}
	for (let j = 0; j < 3; j++) {
		const center = Z(stations[j]!),
			length = H * height[j]!;
		const foot =
			j === 0 ? bridge.floor + bridge.high + 0.22 : surface(plan, center);
		const P = (k: number) => mast(j, k);
		const radius = length * 0.023;
		// The heel and lower mast stay with the deck they were stepped in.
		const base: V = [0, foot, center],
			split = line(base, P(0.596), [0.398, 0.377, 0.539][j]!);
		const neck = radius * 0.882;
		const mount = j === 0 ? roof : lower;
		mount.pipe(spar, base, split, radius, 16, neck);
		p.pipe(spar, split, P(0.596), neck, 16, radius * 0.743);
		p.pipe(teak, P(0.552), P(0.847), radius * 0.671, 12, radius * 0.408);
		p.pipe(spar, P(0.804), P(1), radius * 0.464, 12, 0.106);
		for (const k of [0.41, 0.492, 0.571, 0.611, 0.736, 0.827, 0.946, 0.991])
			if (P(k)[1] > foot)
				p.pipe(
					k > 0.9 ? brass : rope,
					P(k),
					P(k + 0.008),
					radius * (1.416 - k),
					10,
				);
		const nest = j === 0 ? 0.636 : early ? 0.736 : 0.405;
		const [x, h, z] = P(nest);
		const R = Math.min(wide * 0.15, length * 0.052);
		p.pipe(spar, [x, h - 0.671, z], [x, h, z], R * 1.138, 16, R * 2);
		p.pipe(teak, [x, h, z], [x, h + 0.17, z], R * 2.147, 18);
		const rim = (i: number, v: number): V => [
			x + R * Math.sin((i * pi) / 8),
			h + v,
			z + R * Math.cos((i * pi) / 8),
		];
		for (let i = 0; i < 16; i++) {
			p.pipe(
				early ? teak : rope,
				rim(i, 0),
				rim(i, 0.959),
				early ? 0.194 : 0.074,
				6,
			);
			p.pipe(spar, rim(i, 0.959), rim(i + 1, 0.959), 0.115, 6);
		}
		if (j > 0) p.pipe(rope, P(0.992), mast(j - 1, 0.864), 0.073, 6);
		for (const s of both) {
			const span = spanOf(j, L);
			const low = (i: number): V => [
				s * (j === 0 ? bridge.half - 0.184 : wide / 2 - 0.264),
				j === 0 ? foot : foot + 0.325,
				center - span * (0.189 + i * 0.183),
			];
			const crow = (i: number): V => [
				s * R * 0.521,
				h + 0.095,
				z - R * (0.409 + i * 0.074),
			];
			const n = 6;
			for (let i = 0; i < n; i++) {
				const a = low(i),
					b = crow(i);
				p.pipe(rope, a, b, 0.073, 5);
				// The shrouds part at their deadeyes. The pins and channel are bolted to the deck.
				mount.pipe(
					spar,
					[a[0], foot, a[2]],
					[a[0], a[1] + 0.327, a[2]],
					0.217,
					8,
				);
				mount.pipe(
					rope,
					[a[0], a[1] + 0.212, a[2]],
					[a[0], a[1] + 0.305, a[2]],
					0.25,
					8,
				);
				if (i % 2 === 0) p.pipe(rope, b, P(0.838), 0.056, 5);
			}
			mount.pipe(spar, low(0), low(5), 0.195, 7);
			for (let k = 1; k < 26; k++) {
				const f = k / 27;
				p.pipe(
					rope,
					line(low(0), crow(0), f),
					line(low(5), crow(5), f),
					0.044,
					5,
				);
			}
			p.pipe(
				rope,
				[s * wide * 0.396, low(5)[1], center - span * 1.234],
				P(0.901),
				0.059,
				6,
			);
		}
		// The pennants are lost with the sails when the ship breaks up.
		const flag = (t: number, f: number): V => [
			0.36 * Math.sin(t * 7),
			P(1)[1] -
				0.22 -
				0.735 * f * (1 - t * 0.89) -
				t * 0.61 +
				0.163 * Math.sin(3 * pi * t),
			P(1)[2] - t * L * 0.118,
		];
		for (let i = 0; i < 12; i++)
			sheets.panel(
				early ? red : bone,
				flag(i / 12, 0),
				flag((i + 1) / 12, 0),
				flag((i + 1) / 12, 1),
				flag(i / 12, 1),
			);
		const count = sails.tiers[j]!;
		const bottom = j === 0 ? (early ? 0.686 : 0.55) : early ? 0.273 : 0.147;
		const yaw = j === 0 ? 0.79 : 0.824;
		let previous: ((u: number) => V) | undefined;
		for (let k = 0; k < count; k++) {
			const from = k / count,
				to = (k + 1) / count;
			const rise = (t: number) =>
				mix(bottom, 0.915, 1 - (1 - t) ** (early ? 1.811 : 1.351));
			const floor = rise(from) + (early && k === 1 ? 0.043 : 0),
				head = rise(to),
				gap = (head - floor) * length;
			const width =
				L * (j === 0 ? 0.213 : j === 1 ? 0.357 : 0.316) * (early ? 1.018 : 1);
			const w = width * (1 - (early ? 1.147 : 0.516) * from),
				spread = width * (early ? (k === 0 ? 0.86 : 0.314) : 1 - 0.512 * to);
			const yard = (u: number): V => {
				const d = (u - 0.5) * spread;
				return [
					d * Math.cos(yaw),
					P(head)[1] + d * 0.054,
					P(head)[2] - d * Math.sin(yaw) + 0.33,
				];
			};
			const at: Cloth = (u, v) => {
				const a = 2 * u - 1,
					s = 1 - a * a;
				const d = a * 0.5 * mix(w, spread, v) * (1 - 0.045 * Math.sin(pi * v));
				// Ease the lower leech outboard of the shrouds. The topsails sheet to the yard below.
				const footDraft =
					k === 0
						? wide * (j === 0 ? 0.111 : early ? 0.177 : 0.212)
						: gap * 0.099;
				const curve =
					footDraft * s * (1 - v) ** 2 +
					(0.133 + 0.118 * s + 0.0029 * Math.sin(u * pi * 34)) *
						Math.sin(pi * v) *
						gap;
				return [
					d * Math.cos(yaw) + curve * Math.sin(yaw),
					P(mix(floor, head, v))[1] +
						d * 0.054 +
						gap * (0.071 + 0.166 * s) * (1 - v),
					P(mix(floor, head, v))[2] -
						d * Math.sin(yaw) +
						0.33 +
						curve * Math.cos(yaw),
				];
			};
			p.pipe(spar, yard(-0.066), yard(1.066), L * 0.00511, 12);
			for (const i of [0, 1]) {
				const end = yard(i ? 1.063 : -0.063);
				p.pipe(rope, end, P(head + (1 - head) * 0.71), 0.053, 5);
				p.pipe(rope, end, at(i, 0), 0.051, 5);
				p.pipe(
					rope,
					at(i, 0),
					previous
						? previous(i)
						: [
								i ? wide * 0.391 : -wide * 0.391,
								j === 0 ? foot : Y + 0.82,
								center - spanOf(j, L),
							],
					0.049,
					5,
				);
				p.pipe(brass, end, yard(i ? 1.041 : -0.041), 0.292, 9);
			}
			previous = yard;
			cloth(
				sheets,
				at,
				Math.round(10 + 7 * (1 - from)),
				early ? [0.87, 0.732, 0.476] : linen,
			);
			for (let q = 1; q < 10; q++) {
				const [x, y, z] = at(q / 10, 0.807);
				sheets.pipe(
					flax,
					[x, y, z],
					[x + 0.049, y - 0.204, z + 0.039],
					0.036,
					5,
				);
			}
		}
	}
	const miz = mast(0, early ? 0.653 : 0.523);
	const end: V = [0, Y + H * (early ? 0.511 : 0.393), Z(0.012)];
	const heel: V = [0, Y + H * (early ? 0.424 : 0.301), Z(sails.mizzen + 0.073)];
	if (early) {
		const peak: V = [0, Y + H * 0.728, Z(0.011)];
		p.pipe(teak, heel, peak, 0.241, 10);
		triangle(sheets, heel, end, peak, 1.03);
		p.pipe(rope, mast(0, 0.986), peak, 0.065);
	} else {
		const peak: V = [0, Y + H * 0.446, Z(0.047)];
		p.pipe(spar, miz, peak, 0.214, 9);
		p.pipe(teak, heel, end, 0.261, 10);
		cloth(
			sheets,
			(u, v) => {
				const [x, y, z] = line(line(heel, end, u), line(miz, peak, u), v);
				return [x + 0.818 * Math.sin(pi * u) * Math.sin(pi * v), y, z];
			},
			9,
		);
		p.pipe(rope, mast(0, 0.965), peak, 0.06);
	}
	p.pipe(rope, tack(0.982), mast(2, 0.987), 0.083);
}
function spanOf(mast: number, long: number) {
	return long * (mast === 0 ? 0.039 : 0.05);
}
