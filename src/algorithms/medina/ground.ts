/**
 * Outlines on the ground: x east, z south. They go round so that whoever walks along one has the outside on the right hand as
 * seen from above with north up: south side to the east, east side to the north.
 */
import { randomOf } from "../random";

export type At = readonly [x: number, z: number];
/** An outline whose corners bulge nowhere inward; `open`: whether one walks along the side from each corner to the next. */
export type Region = { line: At[]; open: boolean[] };

export const from = (a: At, b: At): At => [b[0] - a[0], b[1] - a[1]];
export const far = (a: At, b: At) => Math.hypot(b[0] - a[0], b[1] - a[1]);
export const between = (a: At, b: At, t: number): At => [
	a[0] + (b[0] - a[0]) * t,
	a[1] + (b[1] - a[1]) * t,
];
/** Which way a side looks out. */
export function outward(a: At, b: At): At {
	const long = far(a, b) || 1;
	return [(a[1] - b[1]) / long, (b[0] - a[0]) / long];
}
export const sidesOf = (line: readonly At[]) =>
	line.map((a, i) => [a, line[(i + 1) % line.length]!] as const);
export const areaOf = (line: readonly At[]) =>
	sidesOf(line).reduce((sum, [a, b]) => sum + b[0] * a[1] - a[0] * b[1], 0) / 2;
export function middleOf(line: readonly At[]): At {
	let [x, z, all] = [0, 0, 0];
	for (const [a, b] of sidesOf(line)) {
		const w = b[0] * a[1] - a[0] * b[1];
		all += w;
		x += (a[0] + b[0]) * w;
		z += (a[1] + b[1]) * w;
	}
	return [x / (3 * all), z / (3 * all)];
}
/** Whether a place lies inside, at least `off` from every side. Good for outlines that are as good as convex. */
export const holds = (line: readonly At[], [x, z]: At, off = 0) =>
	sidesOf(line).every(([a, b]) => {
		const n = outward(a, b);
		return (x - a[0]) * n[0] + (z - a[1]) * n[1] <= -off;
	});
/** Whether a place lies inside any outline at all. */
export function within(line: readonly At[], [x, z]: At) {
	let odd = false;
	for (const [a, b] of sidesOf(line))
		if (
			a[1] > z !== b[1] > z &&
			x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]
		)
			odd = !odd;
	return odd;
}
export function apart(line: readonly At[], p: At) {
	let least = Infinity;
	for (const [a, b] of sidesOf(line)) {
		const d = from(a, b);
		const t = Math.max(
			0,
			Math.min(
				1,
				((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) /
					(d[0] ** 2 + d[1] ** 2 || 1),
			),
		);
		least = Math.min(least, far(p, between(a, b, t)));
	}
	return least;
}

export const oblong = (
	x0: number,
	z0: number,
	x1: number,
	z1: number,
	open = true,
): Region => ({
	line: [
		[x0, z1],
		[x1, z1],
		[x1, z0],
		[x0, z0],
	],
	open: [open, open, open, open],
});
/** What lies on the far side of a line from where `way` points; the side cut there is `open` or not. */
function kept({ line, open }: Region, at: At, way: At, cut: boolean): Region {
	const out: Region = { line: [], open: [] };
	const add = (p: At, o: boolean) => {
		const last = out.line.at(-1);
		if (last && far(last, p) < 0.02) out.open[out.open.length - 1] = o;
		else {
			out.line.push(p);
			out.open.push(o);
		}
	};
	const off = (p: At) => (p[0] - at[0]) * way[0] + (p[1] - at[1]) * way[1];
	for (const [i, [a, b]] of sidesOf(line).entries()) {
		const [da, db] = [off(a), off(b)];
		if (da <= 0) add(a, open[i]!);
		if (da <= 0 !== db <= 0)
			add(between(a, b, da / (da - db)), da <= 0 ? cut : open[i]!);
	}
	while (out.line.length > 2 && far(out.line[0]!, out.line.at(-1)!) < 0.02) {
		out.line.pop();
		out.open.pop();
	}
	return out;
}
/** Cuts in two, square to `way`, with a gap to walk through or none. */
export function parted(
	it: Region,
	at: At,
	way: At,
	gap: number,
): [Region, Region] {
	const h = gap / 2;
	return [
		kept(it, [at[0] - way[0] * h, at[1] - way[1] * h], way, gap > 0),
		kept(
			it,
			[at[0] + way[0] * h, at[1] + way[1] * h],
			[-way[0], -way[1]],
			gap > 0,
		),
	];
}
/** How far it goes along the way it is longest, and across that. */
export function reach({ line }: Pick<Region, "line">) {
	const spans = (way: At) => {
		const all = line.map((p) => p[0] * way[0] + p[1] * way[1]);
		return [Math.min(...all), Math.max(...all)] as const;
	};
	const [a, b] = sidesOf(line).reduce((best, own) =>
		far(...own) > far(...best) ? own : best,
	);
	const long = far(a, b);
	const u: At = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
	const v: At = [-u[1], u[0]];
	const [su, sv] = [spans(u), spans(v)];
	const [lu, lv] = [su[1] - su[0], sv[1] - sv[0]];
	const [cu, cv] = [(su[0] + su[1]) / 2, (sv[0] + sv[1]) / 2];
	const middle: At = [u[0] * cu + v[0] * cv, u[1] * cu + v[1] * cv];
	return lu >= lv
		? { way: u, long: lu, wide: lv, middle }
		: { way: v, long: lv, wide: lu, middle };
}
export const turned = ([x, z]: At, a: number): At => [
	x * Math.cos(a) - z * Math.sin(a),
	x * Math.sin(a) + z * Math.cos(a),
];
export const frontage = ({ line, open }: Region) =>
	Math.max(0, ...sidesOf(line).map(([a, b], i) => (open[i] ? far(a, b) : 0)));

/** An outline so far within another. A side too short to be there any more is left out: the two beside it meet. */
export function inset(line: readonly At[], by: number): At[] {
	const sides = sidesOf(line).map(([a, b]) => outward(a, b));
	const inner = line.map((p, i): At => {
		const [m, n] = [sides[(i + line.length - 1) % line.length]!, sides[i]!];
		const k = by / Math.max(0.08, 1 + m[0] * n[0] + m[1] * n[1]);
		return [p[0] - (m[0] + n[0]) * k, p[1] - (m[1] + n[1]) * k];
	});
	if (line.length < 4) return inner;
	const gone = sidesOf(inner).findIndex(([a, b], i) => {
		const way = from(line[i]!, line[(i + 1) % line.length]!);
		return (b[0] - a[0]) * way[0] + (b[1] - a[1]) * way[1] <= 0;
	});
	if (gone < 0) return inner;
	const at = (i: number) => line[(gone + i + line.length) % line.length]!;
	const [p, q] = [at(0), at(1)];
	const [before, after] = [from(at(-1), p), from(at(2), q)];
	const det = before[0] * after[1] - before[1] * after[0];
	const t = ((q[0] - p[0]) * after[1] - (q[1] - p[1]) * after[0]) / (det || 1);
	const met: At = [p[0] + before[0] * t, p[1] + before[1] * t];
	const corner =
		det && Math.min(far(met, p), far(met, q)) < far(p, q) / 2
			? met
			: between(p, q, 0.5);
	return inset(
		line.flatMap((it, i) =>
			i === gone ? [corner] : i === (gone + 1) % line.length ? [] : [it],
		),
		by,
	);
}
/**
 * Moves the whole town about in broad waves, so that streets bend and no two walls run quite alike. About `still` nothing is
 * moved: there things stand square.
 */
export function bending(seed: number, much: number, still: At, clear: number) {
	const chance = randomOf(seed, 77);
	// Each pushes square to the way it runs: lanes bend by it and keep most of their width.
	const waves = [88, 107, 47].map((long, i) => {
		const way = chance() * Math.PI * 2;
		return {
			k: (Math.PI * 2) / long,
			way,
			phase: chance() * Math.PI * 2,
			high: [4.2, 3.4, 0.95][i]! * much,
			push: way + Math.PI / 2,
		};
	});
	return (p: At): At => {
		const t = Math.max(0, Math.min(1, (far(p, still) - clear) / 44));
		const own = t * t * (3 - 2 * t);
		let [x, z] = p;
		for (const { k, way, phase, high, push } of waves) {
			const s =
				own *
				high *
				Math.sin(k * (p[0] * Math.cos(way) + p[1] * Math.sin(way)) + phase);
			x += s * Math.cos(push);
			z += s * Math.sin(push);
		}
		return [x, z];
	};
}
