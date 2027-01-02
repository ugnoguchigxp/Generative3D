/** The ground in squares: how hard it is to come from one to another, how far they lie apart, and outlines of many of them. */
import { clamp } from "../vector";

/** Metres to a square, squares to a side, and metres from the middle to a side. */
export const STEP = 2;
export const N = 181;
export const HALF = ((N - 1) * STEP) / 2;
export const SIZE = N * N;
export type P = readonly [x: number, z: number];
export type Squares = Float32Array | Float64Array;

export const placeOf = (k: number): P => [
	(k % N) * STEP - HALF,
	((k / N) | 0) * STEP - HALF,
];
const lineOf = (x: number) => clamp(Math.round((x + HALF) / STEP), 0, N - 1);
export const squareOf = ([x, z]: P) => lineOf(z) * N + lineOf(x);
export const gap = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const between = (a: P, b: P, t: number): P => [
	a[0] + (b[0] - a[0]) * t,
	a[1] + (b[1] - a[1]) * t,
];

/** The height at any place, between those of the squares round it. */
export function heightAt(h: Squares, [x, z]: P) {
	const u = clamp((x + HALF) / STEP, 0, N - 1.0001);
	const v = clamp((z + HALF) / STEP, 0, N - 1.0001);
	const [i, j] = [u | 0, v | 0];
	const [s, t] = [u - i, v - j];
	const k = j * N + i;
	return (
		(h[k]! * (1 - s) + h[k + 1]! * s) * (1 - t) +
		(h[k + N]! * (1 - s) + h[k + N + 1]! * s) * t
	);
}

/** Those that wait for their turn, the least first. */
function queue() {
	const [keys, own]: [number[], number[]] = [[], []];
	return {
		put(key: number, k: number) {
			let i = keys.push(key) - 1;
			own.push(k);
			// (What is over it comes down, until it fits in: half the work of trading places.)
			while (i) {
				const up = (i - 1) >> 1;
				if (keys[up]! <= key) break;
				keys[i] = keys[up]!;
				own[i] = own[up]!;
				i = up;
			}
			keys[i] = key;
			own[i] = k;
		},
		/** The least of them, or -1. How much it was is in `least`. */
		take() {
			const many = keys.length - 1;
			if (many < 0) return -1;
			const first = own[0]!;
			this.least = keys[0]!;
			const [key, k] = [keys.pop()!, own.pop()!];
			if (!many) return first;
			let i = 0;
			for (let c = 1; c < many; c = 2 * i + 1) {
				if (c + 1 < many && keys[c + 1]! < keys[c]!) c++;
				if (keys[c]! >= key) break;
				keys[i] = keys[c]!;
				own[i] = own[c]!;
				i = c;
			}
			keys[i] = key;
			own[i] = k;
			return first;
		},
		least: 0,
	};
}

export type Ways = {
	/** What it costs to come there, in metres of level ground. (Not in 32 bits: they are compared.) */
	cost: Float64Array;
	/** The square before it on the way; -1 where it begins. */
	before: Int32Array;
};
/** The cheapest ways from some squares to all others: a slope of `steep` doubles what a step costs. */
export function waysFrom(
	h: Squares,
	from: Iterable<number>,
	open: (k: number) => boolean,
	{
		steep = 0.16,
		most = Infinity,
		dear = () => 1,
	}: { steep?: number; most?: number; dear?: (k: number) => number } = {},
): Ways {
	const cost = new Float64Array(SIZE).fill(Infinity);
	const before = new Int32Array(SIZE).fill(-1);
	const waiting = queue();
	for (const k of from) {
		cost[k] = 0;
		waiting.put(0, k);
	}
	for (let k = waiting.take(); k >= 0; k = waiting.take()) {
		const c = waiting.least;
		if (c > cost[k]!) continue;
		const i = k % N;
		const j = (k / N) | 0;
		for (let b = Math.max(0, j - 1); b <= j + 1 && b < N; b++)
			for (let a = Math.max(0, i - 1); a <= i + 1 && a < N; a++) {
				const q = b * N + a;
				// (What is reached for no more than this cannot be reached for less.)
				if (cost[q]! <= c || !open(q)) continue;
				const run = a !== i && b !== j ? STEP * Math.SQRT2 : STEP;
				const slope = Math.abs(h[q]! - h[k]!) / run;
				if (slope > most) continue;
				const d = c + run * dear(q) * (1 + (slope / steep) ** 2);
				if (d < cost[q]!) {
					cost[q] = d;
					before[q] = k;
					waiting.put(d, q);
				}
			}
	}
	return { cost, before };
}
/** The squares on the way there, from where it began. */
export function wayTo({ cost, before }: Ways, to: number) {
	const out: number[] = [];
	if (!Number.isFinite(cost[to]!)) return out;
	for (let k = to; k >= 0; k = before[k]!) out.push(k);
	return out.reverse();
}

/** Metres from each square to the nearest that is in; 0 in it. (Felzenszwalb and Huttenlocher: rows, then columns.) */
export function awayFrom(isIn: Uint8Array) {
	const far = 1e9;
	const d = Float64Array.from(isIn, (v) => (v ? 0 : far));
	const line = new Float64Array(N);
	const [at, edge] = [new Int32Array(N), new Float64Array(N + 1)];
	const pass = (first: number, step: number) => {
		for (let i = 0; i < N; i++) line[i] = d[first + i * step]!;
		let k = 0;
		at[0] = 0;
		edge[0] = -Infinity;
		edge[1] = Infinity;
		for (let q = 1; q < N; q++) {
			const meets = () => {
				const v = at[k]!;
				return (line[q]! + q * q - line[v]! - v * v) / (2 * (q - v));
			};
			let s = meets();
			while (s <= edge[k]!) {
				k--;
				s = meets();
			}
			at[++k] = q;
			edge[k] = s;
			edge[k + 1] = Infinity;
		}
		k = 0;
		for (let q = 0; q < N; q++) {
			while (edge[k + 1]! < q) k++;
			d[first + q * step] = (q - at[k]!) ** 2 + line[at[k]!]!;
		}
	};
	for (let j = 0; j < N; j++) pass(j * N, 1);
	for (let i = 0; i < N; i++) pass(i, N);
	return d.map((v) => Math.sqrt(v) * STEP);
}

/** Takes the best squares that hang together with the first, until there are enough; rounded off, and without holes. */
export function grown(first: number, score: Float32Array, many: number) {
	const isIn = new Uint8Array(SIZE);
	const seen = new Uint8Array(SIZE);
	const waiting = queue();
	waiting.put(score[first]!, first);
	seen[first] = 1;
	for (let n = 0; n < many; n++) {
		const k = waiting.take();
		if (k < 0 || !Number.isFinite(waiting.least)) break;
		isIn[k] = 1;
		for (const q of [k - 1, k + 1, k - N, k + N])
			if (q >= 0 && q < SIZE && !seen[q]) {
				seen[q] = 1;
				waiting.put(score[q]!, q);
			}
	}
	const soft = new Uint8Array(SIZE);
	for (let j = 2; j < N - 2; j++)
		for (let i = 2; i < N - 2; i++) {
			let sum = 0;
			for (let b = -2; b <= 2; b++)
				for (let a = -2; a <= 2; a++) sum += isIn[(j + b) * N + i + a]!;
			soft[j * N + i] = sum > 12 ? 1 : 0;
		}
	const outside = new Uint8Array(SIZE);
	const todo = [0];
	outside[0] = 1;
	for (let k = todo.pop(); k !== undefined; k = todo.pop()) {
		const i = k % N;
		for (const q of [i ? k - 1 : -1, i < N - 1 ? k + 1 : -1, k - N, k + N])
			if (q >= 0 && q < SIZE && !outside[q] && !soft[q]) {
				outside[q] = 1;
				todo.push(q);
			}
	}
	return outside.map((v) => 1 - v) as Uint8Array;
}

/** The outline of what is in, as few straight sides as stay within `slack` metres of it, none shorter than `least`. */
export function outlineOf(isIn: Uint8Array, slack: number, least: number): P[] {
	const next = new Map<number, number[]>();
	const side = (a: number, b: number) =>
		next.set(a, [...(next.get(a) ?? []), b]);
	const M = N + 1;
	for (let j = 1; j < N - 1; j++)
		for (let i = 1; i < N - 1; i++) {
			const k = j * N + i;
			if (!isIn[k]) continue;
			const c = j * M + i;
			if (!isIn[k - N]) side(c, c + 1);
			if (!isIn[k + 1]) side(c + 1, c + 1 + M);
			if (!isIn[k + N]) side(c + 1 + M, c + M);
			if (!isIn[k - 1]) side(c + M, c);
		}
	let longest: number[] = [];
	while (next.size) {
		const loop: number[] = [];
		let at = next.keys().next().value!;
		for (let to = next.get(at); to; to = next.get(at)) {
			loop.push(at);
			const here = at;
			at = to.pop()!;
			if (!to.length) next.delete(here);
		}
		if (loop.length > longest.length) longest = loop;
	}
	if (longest.length < 8) return [];
	const points = longest.map((c): P => [
		((c % M) - 0.5) * STEP - HALF,
		(((c / M) | 0) - 0.5) * STEP - HALF,
	]);
	const farthest = (from: P) =>
		points.reduce(
			(best, p, k) => (gap(p, from) > gap(points[best]!, from) ? k : best),
			0,
		);
	// It is begun at the corner farthest out: there, none is lost at the seam.
	points.push(...points.splice(0, farthest(middleOf(points))));
	const off = (p: P, a: P, b: P) => {
		const long = gap(a, b);
		return long
			? Math.abs(
					(p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0]),
				) / long
			: gap(p, a);
	};
	const thinned = (from: number, to: number): P[] => {
		let [far, at] = [slack, -1];
		for (let k = from + 1; k < to; k++) {
			const d = off(points[k]!, points[from]!, points[to % points.length]!);
			if (d > far) [far, at] = [d, k];
		}
		return at < 0
			? [points[from]!]
			: [...thinned(from, at), ...thinned(at, to)];
	};
	const half = farthest(points[0]!);
	return longSided(
		[...thinned(0, half), ...thinned(half, points.length)],
		least,
	);
}
/** Corners that lie too close to the next give way to one between them; those that hardly turn go. */
function longSided(rim: P[], least: number) {
	let out = rim;
	for (;;) {
		const many = out.length;
		if (many <= 4) return out;
		const k = out.findIndex((p, i) => gap(p, out[(i + 1) % many]!) < least);
		if (k >= 0) {
			const n = (k + 1) % many;
			const one = between(out[k]!, out[n]!, 0.5);
			out = out.map((p, i) => (i === k ? one : p)).filter((_, i) => i !== n);
			continue;
		}
		const flat = out.findIndex((p, i) => {
			const [a, b] = [out[(i + many - 1) % many]!, out[(i + 1) % many]!];
			const turn =
				((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) /
				(gap(p, a) * gap(p, b));
			return Math.abs(turn) < 0.13;
		});
		if (flat < 0) return out;
		out = out.filter((_, i) => i !== flat);
	}
}

// Outlines run so that who walks along them has the outside to the left: +x, then +z.
export type Side = {
	a: P;
	b: P;
	long: number;
	/** Outwards. */
	out: P;
	/** Along it, from `a` to `b`. */
	on: P;
};
export const sidesOf = (rim: readonly P[]): Side[] =>
	rim.map((a, i) => {
		const b = rim[(i + 1) % rim.length]!;
		const long = gap(a, b);
		const on: P = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
		return { a, b, long, on, out: [on[1], -on[0]] };
	});
export const onSide = ({ a, on, out }: Side, along: number, off = 0): P => [
	a[0] + on[0] * along + out[0] * off,
	a[1] + on[1] * along + out[1] * off,
];
export const middleOf = (points: readonly P[]): P => [
	points.reduce((s, p) => s + p[0], 0) / points.length,
	points.reduce((s, p) => s + p[1], 0) / points.length,
];
export const areaOf = (rim: readonly P[]) =>
	rim.reduce((s, [a, b], i) => {
		const [c, d] = rim[(i + 1) % rim.length]!;
		return s + a * d - c * b;
	}, 0) / 2;
export function isInside(rim: readonly P[], [x, z]: P) {
	let inside = false;
	for (let i = 0, j = rim.length - 1; i < rim.length; j = i++) {
		const [a, b] = rim[i]!;
		const [c, d] = rim[j]!;
		if (b > z !== d > z && x < a + ((c - a) * (z - b)) / (d - b))
			inside = !inside;
	}
	return inside;
}
/** How far a place is from a line between two. */
export function offLine(p: P, a: P, b: P) {
	const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
	const t = clamp(
		((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1),
	);
	return gap(p, [a[0] + dx * t, a[1] + dz * t]);
}
export const offRim = (rim: readonly P[], p: P) =>
	rim.reduce(
		(least, a, i) => Math.min(least, offLine(p, a, rim[(i + 1) % rim.length]!)),
		Infinity,
	);
/** The squares whose middles lie in an outline. */
export function filling(rim: readonly P[]) {
	const out = new Uint8Array(SIZE);
	const [xs, zs] = [rim.map(([x]) => x), rim.map(([, z]) => z)];
	const [x0, x1] = [lineOf(Math.min(...xs)), lineOf(Math.max(...xs))];
	const [z0, z1] = [lineOf(Math.min(...zs)), lineOf(Math.max(...zs))];
	for (let j = z0; j <= z1; j++)
		for (let i = x0; i <= x1; i++) {
			const k = j * N + i;
			out[k] = isInside(rim, placeOf(k)) ? 1 : 0;
		}
	return out;
}
/** An outline that goes round another, `by` metres off, its corners as sharp. For those that bend one way only. */
export function widened(rim: readonly P[], by: number): P[] {
	const sides = sidesOf(rim);
	return sides.map((side, i) => {
		const last = sides[(i + sides.length - 1) % sides.length]!;
		const n: P = [side.out[0] + last.out[0], side.out[1] + last.out[1]];
		const s = (2 * by) / (n[0] ** 2 + n[1] ** 2);
		return [side.a[0] + n[0] * s, side.a[1] + n[1] * s];
	});
}
