/** A dry plain behind a stage that is under the open sky: table mountains of red rock far off, and what little grows between. */
import type { Land } from "../algorithms/grounds";
import {
	type Built,
	corner,
	frame,
	type Frame,
	type Of,
	type P,
	type Rgb,
	turned,
} from "../algorithms/house/pieces";
import { randomOf } from "../algorithms/random";
import { fbm2 } from "../algorithms/value-noise";

/** Nobody sees what is behind the houses near by: from so far out it grows. */
const FREE = 27;

/** Where they stand: which way from the middle (0: straight ahead), how far off, how wide and how high; and a needle beside one. */
const mesas = [
	{ turn: -0.33, far: 1500, wide: 330, high: 205, long: 0.7 },
	{ turn: -0.13, far: 2300, wide: 120, high: 285, long: 0.8 },
	{ turn: -0.075, far: 2350, wide: 46, high: 250, long: 1 },
	{ turn: 0.09, far: 2050, wide: 300, high: 240, long: 0.55 },
	{ turn: 0.33, far: 1350, wide: 210, high: 215, long: 0.8 },
	{ turn: 0.47, far: 1500, wide: 60, high: 200, long: 1 },
	{ turn: 0.8, far: 1600, wide: 420, high: 230, long: 0.5 },
	{ turn: -0.75, far: 1450, wide: 260, high: 240, long: 0.8 },
	{ turn: -1.3, far: 1800, wide: 520, high: 220, long: 0.5 },
	{ turn: 1.35, far: 1700, wide: 300, high: 260, long: 0.7 },
	{ turn: 2.2, far: 1900, wide: 450, high: 230, long: 0.6 },
	{ turn: -2.3, far: 1700, wide: 380, high: 250, long: 0.6 },
] as const;
const ROUND = 72;

/**
 * One of them: a heap of broken rock with a steep wall on it, cut by gullies, and level on top. Its rows go round it from
 * the plain up; `out` is how far each goes beyond the wall, for each metre that the whole is high.
 */
function mesa(
	out: Built,
	f: Frame,
	{ wide, high, long }: { wide: number; high: number; long: number },
	seed: number,
) {
	const of: Of = { stuff: "redrock", tint: [0.6, 0.4, 0.31], seed: seed % 256 };
	const rows = [
		{ out: 1.05, up: -0.1, cut: 0.25 },
		{ out: 0.62, up: 0.16, cut: 0.4 },
		{ out: 0.3, up: 0.36, cut: 0.6 },
		{ out: 0.1, up: 0.52, cut: 0.8 },
		{ out: 0.075, up: 0.7, cut: 1 },
		{ out: 0.035, up: 0.72, cut: 1 },
		{ out: 0.01, up: 0.97, cut: 1 },
		{ out: -0.03, up: 1, cut: 1 },
	] as const;
	const at = (k: number, row: (typeof rows)[number]) => {
		const a = (k / ROUND) * 2 * Math.PI;
		const [c, s] = [Math.cos(a), Math.sin(a)];
		// (Its outline is no oval: broad bays, and gullies in those.)
		const bays = fbm2(3 + 1.6 * c, 3 + 1.6 * s, seed) - 0.5;
		const gully = fbm2(9 + 6 * c, 9 + 6 * s, seed + 1) - 0.5;
		const r =
			(wide / 2) * (1 + 0.75 * bays) +
			high * (row.out + 0.42 * gully * row.cut * Math.min(1, wide / 160));
		return [r * c, high * row.up, r * s * long] as const;
	};
	const places = rows.map((row) =>
		Array.from({ length: ROUND + 1 }, (_, k) => at(k, row)),
	);
	const wayOf = (r: number, k: number) => {
		const all = (n: number) =>
			places[Math.max(0, Math.min(rows.length - 1, n))]!;
		const [a, b] = [all(r - 1)[k]!, all(r + 1)[k]!];
		const own = places[r]!;
		const [c, d] = [own[(k + ROUND - 1) % ROUND]!, own[(k + 1) % ROUND]!];
		const [u, w] = [
			[b[0] - a[0], b[1] - a[1], b[2] - a[2]],
			[d[0] - c[0], d[1] - c[1], d[2] - c[2]],
		] as const;
		const n = [
			u[1]! * w[2]! - u[2]! * w[1]!,
			u[2]! * w[0]! - u[0]! * w[2]!,
			u[0]! * w[1]! - u[1]! * w[0]!,
		] as const;
		const size = Math.hypot(...n) || 1;
		return [n[0]! / size, n[1]! / size, n[2]! / size] as const;
	};
	const first = out.position.length / 3;
	for (const [r, own] of places.entries())
		for (const [k, p] of own.entries()) {
			corner(out, f, p, wayOf(r, k), of, [(k / ROUND) * Math.PI * wide, p[1]]);
			if (!r || !k) continue;
			const v = first + r * (ROUND + 1) + k;
			const u = v - ROUND - 1;
			out.index.push(u - 1, v - 1, u, u, v - 1, v);
		}
	// Its top: level, and one sees it only from high up.
	const middle = corner(out, f, [0, high, 0], [0, 1, 0], of, [0, high]);
	const rim = places
		.at(-1)!
		.map((p) => corner(out, f, p, [0, 1, 0], of, [p[0], high]));
	for (let k = 1; k <= ROUND; k++) out.index.push(middle, rim[k]!, rim[k - 1]!);
}

const greens: readonly Rgb[] = [
	[0.45, 0.46, 0.36],
	[0.4, 0.42, 0.32],
	[0.5, 0.47, 0.36],
];
/** A low bush, as wide as it is high: three crooked rounds of leaves. */
function bush(out: Built, f: Frame, size: number, seed: number) {
	const chance = randomOf(seed, 29);
	const tint = greens[Math.floor(chance() * greens.length)]!;
	for (let k = 0; k < 3; k++) {
		const own = size * (0.75 + 0.4 * chance());
		const turn = chance() * 6.28;
		const off = k ? 0.42 * size : 0;
		const rows: P[] = [
			[0.12 * own, 0],
			[0.44 * own, 0.2 * own],
			[0.42 * own, 0.46 * own],
			[0.05 * own, 0.72 * own],
		];
		turned(
			out,
			f,
			[off * Math.cos(turn), -0.03, off * Math.sin(turn)],
			rows,
			// (An even seed has no flowers: see ../parts/grounds/built.ts.)
			{ stuff: "leaves", tint, seed: 16 * Math.floor(chance() * 8) },
			6,
		);
	}
}

/** All of it. `houses`: whether something stands on a place. */
export function desert(
	out: Built,
	land: Land,
	stands: (x: number, z: number) => boolean,
	seed: number,
) {
	for (const [k, { turn, far, ...own }] of mesas.entries()) {
		const [x, z] = [far * Math.sin(turn), -far * Math.cos(turn)];
		mesa(out, frame([x, land.at(x, z) - 6, z], 0.6 * k), own, seed + 31 * k);
	}
	const chance = randomOf(seed, 27);
	for (let k = 0; k < 420; k++) {
		const turn = (chance() - 0.5) * 2 * Math.PI;
		const off = FREE + 190 * chance() ** 1.7;
		const [x, z] = [off * Math.sin(turn), -off * Math.cos(turn)];
		if (stands(x, z)) continue;
		bush(
			out,
			frame([x, land.at(x, z), z], turn),
			0.5 + 0.7 * chance(),
			seed * 7 + k,
		);
	}
}
/** Of the cactuses that stand like pillars, where some are: nearer the town, one here and there. */
export function cactuses(
	stands: (x: number, z: number) => boolean,
	seed: number,
) {
	const chance = randomOf(seed, 28);
	return Array.from({ length: 60 }, () => {
		const turn = (chance() - 0.5) * 2.6;
		const off = 48 + 150 * chance();
		return {
			x: off * Math.sin(turn),
			z: -off * Math.cos(turn),
			high: 2.6 + 3 * chance(),
			arms: Math.floor(chance() * 4),
			seed: Math.floor(chance() * 1000),
		};
	})
		.filter(({ x, z }) => !stands(x, z))
		.slice(0, 16);
}
