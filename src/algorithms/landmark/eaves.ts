/** Roofs of Japan: they sag between ridge and eaves, and their corners go up. */
import {
	board,
	corner,
	quad,
	sheet,
	within,
	type Frame,
	type Of,
	type P,
} from "../house/pieces";
import { rounded, swept } from "../house/swept";
import { cross, sub, unit, type V } from "../vector";
import { boss, gableTrim } from "./castle-trim";
import type { Work } from "./kit";

export type Tiling = { tile: Of; under: Of; ridge: Of; fittings?: Of };
export const THICK = 0.24;
/** How high a roof is so far in from its eaves: steeper the nearer to its ridge. */
export const sag = (pitch: number, far: number) => (r: number) =>
	pitch * r * (0.78 + 0.32 * (r / far));

const ACROSS = [
	[-1, -0.8, 0, 0.8, 1],
	[-1, -0.92, -0.8, -0.55, 0, 0.55, 0.8, 0.92, 1],
	[-1, -0.96, -0.9, -0.8, -0.64, -0.4, 0, 0.4, 0.64, 0.8, 0.9, 0.96, 1],
];
/** A bent sheet over rows and columns of places, its other side `thick` below it, and the edge between the two along its first row. */
function bent(
	{ out }: Work,
	f: Frame,
	us: readonly number[],
	rs: readonly number[],
	at: (u: number, r: number) => V,
	tile: Of,
	under: Of,
	alongOf: (p: V) => number = (p) => p[0],
) {
	const e = 1e-3;
	const wide = us.length;
	const look = (u: number, r: number) => {
		const [u0, u1] = [Math.max(us[0]!, u - e), Math.min(us.at(-1)!, u + e)];
		const [r0, r1] = [Math.max(rs[0]!, r - e), Math.min(rs.at(-1)!, r + e)];
		return unit(cross(sub(at(u1, r), at(u0, r)), sub(at(u, r1), at(u, r0))));
	};
	const [top, low] = [0, 1].map((k) => {
		const first = out.position.length / 3;
		for (const r of rs)
			for (const u of us) {
				const p = at(u, r);
				const n = look(u, r);
				corner(
					out,
					f,
					k ? [p[0], p[1] - THICK, p[2]] : p,
					k ? [-n[0], -n[1], -n[2]] : n,
					k ? under : tile,
					[alongOf(p), r * 1.12],
					k ? 0.55 : 1,
				);
			}
		for (let i = 1; i < rs.length; i++)
			for (let j = 1; j < wide; j++) {
				const b = first + i * wide + j;
				const [a, d, c] = [b - 1, b - wide, b - wide - 1];
				if (k) out.index.push(c, b, d, c, a, b);
				else out.index.push(c, d, b, c, b, a);
			}
		return first;
	}) as [number, number];
	void top;
	void low;
	for (let j = 1; j < wide; j++) {
		const [p, q] = [at(us[j - 1]!, rs[0]!), at(us[j]!, rs[0]!)];
		const n = unit([p[2] - q[2], 0, q[0] - p[0]]);
		const own = (
			[
				[p, 1],
				[q, 1],
				[q, 0],
				[p, 0],
			] as const
		).map(([c, down]) =>
			corner(
				out,
				f,
				[c[0], c[1] - THICK * down, c[2]],
				n,
				{ ...tile, stuff: "plaster" },
				[c[0], down * THICK],
			),
		) as [number, number, number, number];
		out.index.push(own[0], own[1], own[2], own[0], own[2], own[3]);
	}
}
type Skirt = {
	/** Half of how far its eaves go, across and along. */
	out: P;
	/** So far in from the eaves it goes up on all four sides. */
	run: number;
	/** The eaves' height, and how much higher than that it is so far in. */
	eaves: number;
	rise: (r: number) => number;
	/** Metres that its corners go up. */
	lift: number;
	/** So far in from the eaves the wall under it stands. */
	over: number;
};
/** A roof round all four sides of a storey, with a ridge down each corner. */
export function skirt(
	work: Work,
	f: Frame,
	{ out: [w, d], run, eaves, rise, lift, over }: Skirt,
	{ tile, under, ridge, fittings }: Tiling,
) {
	const { out, detail } = work;
	const us = ACROSS[detail]!;
	const rs = Array.from(
		{ length: detail + 3 },
		(_, i) => (run * i) / (detail + 2),
	);
	const up = (u: number, r: number) =>
		eaves + rise(r) + lift * Math.abs(u) ** 7 * Math.max(0, 1 - r / run) ** 1.6;
	for (const [half, far, turn] of [
		[w, d, 0],
		[d, w, Math.PI / 2],
		[w, d, Math.PI],
		[d, w, -Math.PI / 2],
	] as const) {
		const own = within(f, [0, 0, 0], turn);
		bent(
			work,
			own,
			us,
			rs,
			(u, r) => [u * (half - r), up(u, r), far - r],
			tile,
			under,
		);
		// What carries the eaves: ends of beams, close together.
		if (!detail) continue;
		if (fittings && detail === 2) {
			// Ends of the round tiles line up with the 26 cm rows on the slope.
			const rim = { ...ridge, stuff: "iron" as const };
			const columns = Math.floor((half - 0.1) / 0.26);
			for (let k = -columns; k <= columns; k++) {
				const x = k * 0.26;
				const start = up(x / half, 0);
				boss(work, own, x, start - 0.034, far + 0.012, 0.102, rim);
				const to = Math.min(run, half - Math.abs(x) - 0.1, 0.67);
				if (to < 0.13) continue;
				const end = up(x / (half - to), to);
				for (const s of [-1, 1]) {
					const a: V = [x + s * 0.087, start - 0.025, far];
					const b: V = [x, start + 0.069, far];
					const c: V = [x, end + 0.061, far - to];
					const d: V = [x + s * 0.087, end - 0.025, far - to];
					quad(out, own, s < 0 ? [a, b, c, d] : [b, a, d, c], rim);
				}
			}
		}
		const apart = detail > 1 ? 0.5 : 1;
		const many = Math.round(((half - 0.4) * 2) / apart);
		for (let k = 0; k <= many; k++) {
			const x = -half + 0.4 + ((half - 0.4) * 2 * k) / many;
			const u = x / half;
			const from = Math.min(over, half - Math.abs(x)) - 0.02;
			if (from < 0.25) continue;
			const [y0, y1] = [
				up(u, 0.12) - THICK,
				up(x / Math.max(half - from, 0.1), from) - THICK,
			];
			const section: P[] = [
				[-0.06, -0.14],
				[0.06, -0.14],
				[0.06, 0.02],
				[-0.06, 0.02],
			];
			swept(
				out,
				own,
				[
					[x, y0, far - 0.12],
					[x, y1, far - from],
				],
				section,
				under,
				{ right: [1, 0, 0], ends: true, open: 0.75 },
			);
		}
	}
	for (const [sx, sz] of [
		[1, 1],
		[1, -1],
		[-1, -1],
		[-1, 1],
	] as const) {
		const line = rs.map((r): V => [
			sx * (w - r),
			up(1, r) + 0.08,
			sz * (d - r),
		]);
		swept(out, f, line, rounded(0.36, detail ? 8 : 5, 0.42), ridge, {
			smooth: true,
			ends: true,
		});
		const [x, y, z] = line[0]!;
		if (fittings && detail) {
			const end = within(f, [x, y, z], Math.atan2(sx, sz));
			boss(work, end, 0, 0.17, 0.067, 0.166, fittings);
			for (const sign of [-1, 1])
				boss(work, end, sign * 0.213, 0, 0.058, 0.113, ridge);
		}
		board(
			out,
			within(f, [x, y, z], Math.atan2(sx, sz)),
			[-0.2, -0.16, -0.08],
			[0.2, 0.42, 0.06],
			ridge,
		);
	}
}
/** How high each place of a gable's edge is, 1 at its middle to 0 at its ends. */
const profiles = {
	/** Straight, or a little hollow. */
	peaked: (s: number) => (1 - s) * (0.76 + 0.24 * (1 - s)),
	/** Round in the middle and turned out at the ends. */
	rolling: (s: number) =>
		0.5 + 0.5 * Math.cos(Math.PI * Math.min(1, s * 1.02)) - 0.08 * s * (1 - s),
} as const;
/** A small roof that looks out over a larger one: its front at z = 0, and it goes back into what is behind it. */
export function gable(
	work: Work,
	f: Frame,
	{
		wide,
		high,
		back,
		kind,
		over = 0.45,
	}: {
		wide: number;
		high: number;
		back: number;
		kind: keyof typeof profiles;
		over?: number;
	},
	{ tile, under, ridge, fittings }: Tiling,
	face: Of,
	edge: Of,
) {
	const { out, detail } = work;
	const half = wide / 2;
	const steps = kind === "peaked" ? [2, 4, 6][detail]! : [6, 10, 14][detail]!;
	const y = (x: number) => profiles[kind](Math.abs(x) / half) * high;
	for (const side of [1, -1]) {
		const own = within(f, [0, 0, 0], (side * Math.PI) / 2);
		// (There z goes out to that side, and x back into the roof, or out of it.)
		const rs = Array.from({ length: steps + 1 }, (_, i) => (half * i) / steps);
		bent(
			work,
			own,
			side > 0 ? [-over, back] : [-back, over],
			rs,
			(u, r) => [u, y(half - r) + THICK, half - r],
			tile,
			under,
		);
	}
	const xs = Array.from(
		{ length: steps * 2 + 1 },
		(_, i) => -half + (wide * i) / (steps * 2),
	);
	sheet(out, f, xs.map((x): P => [x, y(x) + 0.02]).toReversed(), [], 0, face);
	if (fittings) gableTrim(work, f, half, high, over, y, edge, fittings);
	// The board along its edge, and what hangs from the middle of it.
	const deep = Math.min(0.42, high * 0.2);
	const line = xs.map((x): V => [x, y(x) + THICK - deep * 0.42, over - 0.02]);
	swept(
		out,
		f,
		line,
		[
			[-0.05, -deep / 2],
			[0.05, -deep / 2],
			[0.05, deep / 2],
			[-0.05, deep / 2],
		],
		edge,
		{ right: [0, 0, 1], ends: true },
	);
	if (fittings && detail) {
		const band = line.map(([x, y, z]): V => [x, y - deep * 0.47, z + 0.054]);
		swept(
			out,
			f,
			band,
			[
				[-0.021, -0.036],
				[0.021, -0.036],
				[0.021, 0.036],
				[-0.021, 0.036],
			],
			fittings,
			{ right: [0, 0, 1], ends: true },
		);
	}
	const h = Math.min(0.9, high * 0.3);
	board(
		out,
		f,
		[-h * 0.28, high - deep - h * 0.8, over - 0.1],
		[h * 0.28, high - deep * 0.5, over + 0.06],
		edge,
	);
	swept(
		out,
		f,
		[
			[0, high + THICK + 0.1, over + 0.1],
			[0, high + THICK + 0.1, -back],
		],
		rounded(0.34, detail ? 8 : 5, 0.44),
		ridge,
		{ smooth: true, ends: true },
	);
	board(
		out,
		f,
		[-0.22, high + THICK - 0.05, over + 0.04],
		[0.22, high + THICK + 0.55, over + 0.18],
		ridge,
	);
}
/** A hipped roof with a gable at either end of its ridge, that runs along x. Answers how high its ridge is. */
export function hipAndGable(
	work: Work,
	f: Frame,
	{ out: [w, d], eaves, rise, lift, over }: Omit<Skirt, "run">,
	tiling: Tiling,
	face: Of,
	edge: Of,
) {
	const { out, detail } = work;
	const { tile, under, ridge } = tiling;
	// So far in the ends go up, and there the gables stand.
	const run = Math.min(d * 0.52, w * 0.4);
	skirt(work, f, { out: [w, d], run, eaves, rise, lift, over }, tiling);
	const g = w - run;
	const steps = detail + 3;
	const rs = Array.from(
		{ length: steps + 1 },
		(_, i) => run + ((d - run) * i) / steps,
	);
	const reach = Math.min(0.6, run * 0.5);
	for (const turn of [0, Math.PI])
		bent(
			work,
			within(f, [0, 0, 0], turn),
			[-1, 0, 1],
			rs,
			(u, r) => [u * (g + reach), eaves + rise(r), d - r],
			tile,
			under,
		);
	const y = (z: number) => eaves + rise(d - Math.abs(z));
	const half = d - run;
	const zs = Array.from(
		{ length: steps * 2 + 1 },
		(_, i) => -half + (half * i) / steps,
	);
	for (const side of [1, -1]) {
		const own = within(f, [side * g, 0, 0], (side * Math.PI) / 2);
		if (tiling.fittings) {
			const base = y(half) - THICK * 0.6;
			gableTrim(
				work,
				within(own, [0, base, -0.1]),
				half,
				y(0) - base - 0.33,
				reach - 0.04,
				(x) => y(x) - base - 0.22,
				edge,
				tiling.fittings,
			);
		}
		sheet(
			out,
			own,
			zs.map((z): P => [z, y(z) - THICK * 0.6]).toReversed(),
			[],
			-0.1,
			face,
		);
		swept(
			out,
			own,
			zs.map((z): V => [z, y(z) - 0.12, reach - 0.03]),
			[
				[-0.06, -0.24],
				[0.06, -0.24],
				[0.06, 0.18],
				[-0.06, 0.18],
			],
			edge,
			{ right: [0, 0, 1], ends: true },
		);
		board(
			out,
			own,
			[-0.24, y(0) - 1.05, reach - 0.12],
			[0.24, y(0) - 0.3, reach + 0.07],
			edge,
		);
	}
	const top = y(0);
	const far = g + reach;
	board(out, f, [-far, top - 0.12, -0.24], [far, top + 0.42, 0.24], ridge);
	swept(
		out,
		f,
		[
			[-far - 0.05, top + 0.46, 0],
			[far + 0.05, top + 0.46, 0],
		],
		rounded(0.52, detail ? 8 : 5, 0.34),
		ridge,
		{ smooth: true, ends: true },
	);
	for (const side of [1, -1])
		board(
			out,
			f,
			[side * far - 0.08, top - 0.3, -0.36],
			[side * far + 0.08, top + 0.72, 0.36],
			ridge,
		);
	return { top: top + 0.63, end: far };
}
/** A fish that stands on its head at the end of a ridge, its tail up and turned in. */
export function fish(
	{ out, detail }: Work,
	f: Frame,
	[x, y]: P,
	side: number,
	high: number,
	of: Of,
) {
	const at = (a: number, b: number): V => [
		x + side * a * high,
		y + b * high,
		0,
	];
	const line = [
		at(-0.2, 0.16),
		at(-0.06, 0.18),
		at(0.05, 0.28),
		at(0.09, 0.44),
		at(0.05, 0.6),
		at(-0.03, 0.72),
	];
	// (Its head is thick and its body thins out up to the tail.)
	swept(out, f, line, rounded(high * 0.42, detail ? 10 : 6), of, {
		right: [0, 0, 1],
		smooth: true,
		ends: true,
		taper: (t) => [
			0.82 + 0.3 * Math.sin(t * 2.6) - 0.72 * t,
			0.8 + 0.42 * Math.sin(t * 2.6) - 0.62 * t,
		],
	});
	const fin = (from: V, to: V, wide: number) =>
		swept(
			out,
			f,
			[from, to],
			[
				[-0.025, -wide],
				[0.025, -wide],
				[0.025, wide],
				[-0.025, wide],
			].map(([a, b]): P => [a! * high, b! * high]),
			of,
			{ right: [0, 0, 1], ends: true, taper: (t) => [1, 0.55 + 0.6 * t] },
		);
	for (const [a, b] of [
		[-0.3, 0.92],
		[-0.12, 1],
		[0.09, 0.98],
	] as const)
		fin(at(-0.03, 0.68), at(a, b - 0.03), 0.075);
	if (!detail) return;
	for (const [a, b] of [
		[0.27, 0.42],
		[0.25, 0.62],
	] as const)
		fin(at(0.07, b - 0.06), at(a, b + 0.04), 0.05);
}
/** So many metres apart along a line that begins and ends with one. */
export function railing(
	{ out }: Work,
	f: Frame,
	[x0, x1]: P,
	y: number,
	high: number,
	of: Of,
) {
	const many = Math.max(1, Math.round((x1 - x0) / 1.3));
	for (let k = 0; k <= many; k++) {
		const x = x0 + ((x1 - x0) * k) / many;
		board(out, f, [x - 0.06, y, -0.12], [x + 0.06, y + high * 0.94, 0], of, {
			but: "d",
		});
	}
	for (const [share, w] of [
		[1, 0.07],
		[0.62, 0.045],
		[0.24, 0.045],
	] as const)
		board(
			out,
			f,
			[x0 - 0.16, y + high * share - w * 2, -0.06 - w],
			[x1 + 0.16, y + high * share, -0.06 + w],
			of,
		);
}
