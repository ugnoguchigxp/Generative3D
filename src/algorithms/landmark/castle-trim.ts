/** Small details shared by the keep, its turrets and the gatehouse. */
import {
	board,
	corner,
	quad,
	sheet,
	toned,
	type Frame,
	type Of,
	type P,
} from "../house/pieces";
import type { V } from "../vector";
import {
	manyIn,
	seedOf,
	sidesOf,
	oblongOf,
	pierced,
	type Opening,
	type Work,
} from "./kit";

const recess: Of = { stuff: "dark", tint: [0.115, 0.11, 0.105] };
const iron: Of = { stuff: "iron", tint: [0.21, 0.226, 0.246] };

/** Triangulate one bay at a time. The long straight rows of alternating
 * windows and loopholes can otherwise give overlapping bridges between holes. */
export function windowBays(
	work: Work,
	f: Frame,
	wide: number,
	base: number,
	top: number,
	openings: Opening[],
	wall: Of,
) {
	let left = -wide / 2;
	for (const [i, hole] of openings.entries()) {
		const next = openings[i + 1];
		const right = next ? (hole.x + next.x) * 0.5 : wide / 2;
		pierced(work, f, oblongOf(left, right, base, top), [hole], wall);
		left = right;
	}
}

/** A stone course follows the same batter as its backing. At a corner, the
 * long and short returns of the quoin trade places in each successive course. */
export function stoneCourses(
	{ out, detail, chance }: Work,
	f: Frame,
	at: P,
	w: number,
	d: number,
	high: number,
	reach: (y: number) => number,
) {
	const count = manyIn(high, 0.89);
	const levels = Array.from(
		{ length: count + 1 },
		(_, i) =>
			(high * (i + (i === 0 || i === count ? 0 : (chance() - 0.5) * 0.26))) /
			count,
	);
	for (const { own, wide } of sidesOf(f, at, w, d)) {
		for (let row = 0; row < count; row++) {
			const y = levels[row]!,
				top = levels[row + 1]!;
			const a = wide / 2 + reach(y),
				b = wide / 2 + reach(top);
			const left = row % 2 ? 1.04 : 2.23,
				right = 3.27 - left;
			const n = manyIn(a + b - left - right, 1.62);
			const joint = (u: number, t: number, skew: number) =>
				-t + left + (2 * t - left - right) * u + skew;
			let l = -a,
				m = -b;
			for (let i = 0; i <= n + 1; i++) {
				const end = i === 0 || i > n;
				const u =
					i === 0 || i === n ? i / n : (i + (chance() - 0.5) * 0.48) / n;
				const skew = i === 0 || i === n ? 0 : 0.25 * (chance() - 0.5);
				const r = i > n ? a : joint(u, a, skew),
					s = i > n ? b : joint(u, b, -skew);
				const warm = chance();
				const tint = toned(
					[0.446 + 0.062 * warm, 0.457 + 0.025 * warm, 0.475 - 0.07 * warm],
					(end ? 1.13 : 0.83 + chance() * 0.36) * (0.79 + (0.21 * top) / high),
				);
				const rock: Of = { stuff: "concrete", tint, seed: seedOf(chance) };
				const relief = end ? 0.115 : 0.055 + chance() * 0.085;
				const rim = 0.037 + chance() * 0.044;
				function face(inset: number, push: number): [V, V, V, V] {
					const lo = y + inset,
						hi = top - inset;
					const t = inset / (top - y);
					return [
						[l + (m - l) * t + inset, lo, reach(lo) + push],
						[r + (s - r) * t - inset, lo, reach(lo) + push],
						[s + (r - s) * t - inset, hi, reach(hi) + push],
						[m + (l - m) * t + inset, hi, reach(hi) + push],
					];
				}
				const front = face(detail === 2 ? rim : 0.022, relief);
				quad(out, own, front, rock, { open: [0.8, 0.84, 1, 0.97] });
				if (detail === 2) {
					const back = face(0, -0.015);
					for (let k = 0; k < 4; k++) {
						const j = (k + 1) % 4;
						quad(out, own, [back[k]!, back[j]!, front[j]!, front[k]!], rock, {
							open: [0.42, 0.42, 0.94, 0.94],
						});
					}
				}
				l = r;
				m = s;
			}
		}
	}
}

/** A domed tile end or pin head facing out along local +z. */
export function boss(
	{ out }: Work,
	f: Frame,
	x: number,
	y: number,
	z: number,
	r: number,
	of: Of,
) {
	const c = corner(out, f, [x, y, z + r * 0.45], [0, 0, 1], of, [0, 0]);
	for (let i = 0; i < 8; i++) {
		const a = (i * Math.PI) / 4,
			u = Math.cos(a),
			v = Math.sin(a);
		corner(
			out,
			f,
			[x + r * u, y + r * v, z],
			[0.8 * u, 0.8 * v, 0.6],
			of,
			[r * u, r * v],
			0.76,
		);
		out.index.push(c, c + 1 + i, c + 1 + ((i + 1) % 8));
	}
}

/** A six-petal metal fitting on a dark circular seat. */
function rosette(
	work: Work,
	f: Frame,
	y: number,
	z: number,
	r: number,
	metal: Of,
) {
	boss(work, f, 0, y, z, r, iron);
	for (let petal = 0; petal < 6; petal++) {
		const a = (petal * Math.PI) / 3;
		const point = (x: number, h: number): P => [
			r * (x * Math.cos(a) - h * Math.sin(a)),
			y + r * (h * Math.cos(a) + x * Math.sin(a)),
		];
		sheet(
			work.out,
			f,
			[
				point(0, 0.12),
				point(0.194, 0.58),
				point(0, 0.918),
				point(-0.194, 0.58),
			],
			[],
			z + r * 0.435,
			metal,
		);
	}
	boss(work, f, 0, y, z + r * 0.45, r * 0.215, metal);
}

/** The grille lies behind the bargeboards. The pendent and its pin sit in front. */
export function gableTrim(
	work: Work,
	f: Frame,
	half: number,
	high: number,
	over: number,
	profile: (x: number) => number,
	edge: Of,
	metal: Of,
) {
	const { out, detail } = work;
	if (!detail) return;
	const a = half * 0.365,
		h = Math.min(high * 0.43, profile(a) * 0.84);
	const foot = high * 0.09;
	const n = manyIn(2 * a, 0.24);
	board(out, f, [-a, foot, 0], [a, h, 0.048], recess);
	for (let i = 0; i <= n; i++) {
		const x = a * ((2 * i) / n - 1);
		board(out, f, [x - 0.045, foot, 0.044], [x + 0.045, h, 0.13], edge, {
			but: "bud",
		});
	}
	for (const y of [foot, h]) {
		const w = y === foot ? half * 0.64 : a * 1.12;
		board(out, f, [-w, y - 0.05, 0], [w, y + 0.06, 0.15], edge, { but: "b" });
	}
	const r = Math.min(0.52, high * 0.19),
		tip = high - r * 1.7;
	const pendant: P[] = [
		[-0.42, 1.7],
		[-0.42, 0.98],
		[-1, 0.32],
		[-0.55, 0.37],
		[-0.63, -0.14],
		[-0.27, 0],
		[0, -0.58],
		[0.27, 0],
		[0.63, -0.14],
		[0.55, 0.37],
		[1, 0.32],
		[0.42, 0.98],
		[0.42, 1.7],
	];
	sheet(
		out,
		f,
		pendant.map(([x, y]): P => [x * r, tip + y * r]),
		[],
		over + 0.073,
		edge,
	);
	rosette(work, f, tip + r * 0.45, over + 0.08, 0.47 * r, metal);
	if (detail < 2) return;
	for (const side of [-1, 1]) {
		for (const t of [0.49, 0.62, 0.75]) {
			const x = side * half * t;
			const y = profile(x);
			if (y > foot + 0.15)
				board(out, f, [x - 0.055, 0.03, 0], [x + 0.055, y, 0.085], edge, {
					but: "bud",
				});
		}
		for (const t of [0.21, 0.7, 0.86, 0.93]) {
			const x = side * half * t;
			boss(
				work,
				f,
				x,
				profile(x) + 0.24 - Math.min(0.42, high * 0.2) * 0.42,
				over + 0.036,
				Math.min(0.087, high * 0.07),
				metal,
			);
		}
	}
	rosette(work, f, high + 0.51, over + 0.185, 0.19, metal);
}

/** The short beams, block capitals and pin heads under the eaves. */
export function brackets(
	work: Work,
	f: Frame,
	wide: number,
	top: number,
	under: Of,
	metal: Of,
) {
	const { out, detail } = work;
	if (!detail) return;
	const n = manyIn(wide - 0.62, 1.6);
	const trim = { ...under, tint: toned(under.tint, 0.79) };
	board(
		out,
		f,
		[-wide / 2 - 0.15, top - 0.22, -0.05],
		[wide / 2 + 0.15, top, 0.25],
		under,
		{ but: "bu" },
	);
	for (let i = 0; i <= n; i++) {
		const x = (wide - 0.62) * (i / n - 0.5);
		board(
			out,
			f,
			[x - 0.115, top - 0.46, 0],
			[x + 0.115, top - 0.2, 0.49],
			trim,
			{ but: "bu" },
		);
		if (detail < 2) continue;
		board(
			out,
			f,
			[x - 0.29, top - 0.27, 0.22],
			[x + 0.29, top - 0.105, 0.57],
			under,
			{ but: "b" },
		);
		for (const dx of [-0.18, 0.18]) {
			board(
				out,
				f,
				[x + dx - 0.069, top - 0.15, 0.12],
				[x + dx + 0.069, top + 0.07, 0.77],
				under,
				{ but: "bu" },
			);
			boss(work, f, x + dx, top - 0.047, 0.775, 0.057, metal);
		}
	}
}

/** Shallow iron-bound hoods covering the openings above the stone face. */
export function drops(
	{ out, detail }: Work,
	f: Frame,
	w: number,
	y: number,
	h: number,
	wall: Of,
	lid: Of,
) {
	if (!detail || w < 7) return;
	const wide = Math.min(1.42, w * 0.122),
		top = y + Math.min(h * 0.29, 1.3);
	for (const side of [-1, 1]) {
		const x = side * (w / 2 - wide - 0.18);
		board(out, f, [x - wide, y + 0.06, 0], [x + wide, top, 0.56], wall, {
			but: "b",
		});
		board(
			out,
			f,
			[x - wide - 0.08, y, -0.03],
			[x + wide + 0.08, y + 0.14, 0.6],
			iron,
		);
		const a = wide + 0.14;
		quad(
			out,
			f,
			[
				[x - a, top, 0.72],
				[x + a, top, 0.72],
				[x + a, top + 0.32, 0],
				[x - a, top + 0.32, 0],
			],
			lid,
		);
		board(out, f, [x - a, top - 0.1, 0], [x + a, top, 0.72], lid);
		for (const u of [-0.55, 0, 0.55])
			board(
				out,
				f,
				[x + u * wide - 0.076, y + 0.22, 0.55],
				[x + u * wide + 0.076, y + 0.48, 0.58],
				recess,
			);
	}
}
