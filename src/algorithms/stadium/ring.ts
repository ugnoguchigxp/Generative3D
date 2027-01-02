/**
 * The line that the stands begin at, and every line that runs beside it: a convex shape with round corners. It is kept as
 * a smaller shape and how far off it lies, so that a row 40 m further out is as exact as the first one.
 */
import type { P } from "../venue/outline";

export type { P } from "../venue/outline";
export const away = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** The corners round the outside of some places, so that one goes from +z to +x to -z. */
export function hull(points: readonly P[]): P[] {
	const all = points.toSorted((a, b) => a[0] - b[0] || a[1] - b[1]);
	const half = (list: readonly P[]) => {
		const out: P[] = [];
		for (const p of list) {
			while (out.length > 1) {
				const [a, b] = [out.at(-2)!, out.at(-1)!];
				if (
					(b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) <
					-1e-7
				)
					break;
				out.pop();
			}
			out.push(p);
		}
		return out.slice(0, -1);
	};
	return [...half(all), ...half(all.toReversed())];
}
/** What is left of a shape on the inner side of a line: `n` looks outward, `far` is how far out it may go. */
export function clipped(shape: readonly P[], n: P, far: number): P[] {
	const off = (p: P) => p[0] * n[0] + p[1] * n[1] - far;
	return shape.flatMap((a, i): P[] => {
		const b = shape[(i + 1) % shape.length]!;
		const [s, t] = [off(a), off(b)];
		const between: P[] =
			s < 0 !== t < 0 && Math.abs(s - t) > 1e-12
				? [
						[
							a[0] + ((b[0] - a[0]) * s) / (s - t),
							a[1] + ((b[1] - a[1]) * s) / (s - t),
						],
					]
				: [];
		return s < 0 ? [a, ...between] : between;
	});
}
const outwards = (a: P, b: P): P => {
	const long = away(a, b) || 1;
	return [-(b[1] - a[1]) / long, (b[0] - a[0]) / long];
};
/** A convex shape made smaller (or larger, its corners kept) on all sides. */
export function shrunk(shape: readonly P[], by: number): P[] {
	let left: P[] =
		by < 0
			? [
					[-900, 900],
					[900, 900],
					[900, -900],
					[-900, -900],
				]
			: [...shape];
	shape.forEach((a, i) => {
		const b = shape[(i + 1) % shape.length]!;
		if (away(a, b) < 1e-6) return;
		const n = outwards(a, b);
		left = clipped(left, n, a[0] * n[0] + a[1] * n[1] - by);
	});
	return left.filter((p, i) => away(p, left[(i + 1) % left.length]!) > 1e-4);
}
export const inside = (shape: readonly P[], p: P, by = 0) =>
	shape.every((a, i) => {
		const b = shape[(i + 1) % shape.length]!;
		const n = outwards(a, b);
		return (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1] <= -by + 1e-9;
	});
/** The same of any shape, round which one may go either way. */
export function within(shape: readonly P[], [x, z]: P) {
	let odd = false;
	shape.forEach((a, i) => {
		const b = shape[(i + 1) % shape.length]!;
		if (
			a[1] > z !== b[1] > z &&
			x < a[0] + ((z - a[1]) * (b[0] - a[0])) / (b[1] - a[1])
		)
			odd = !odd;
	});
	return odd;
}
export const areaOf = (shape: readonly P[]) =>
	Math.abs(
		shape.reduce((sum, a, i) => {
			const b = shape[(i + 1) % shape.length]!;
			return sum + a[0] * b[1] - a[1] * b[0];
		}, 0),
	) / 2;

type Piece = {
	from: number;
	long: number;
	foot: P;
	along: P;
	/** Radians from +z towards +x, at its beginning, and how much it turns. */
	angle: number;
	turn: number;
};
export class Ring {
	readonly long: number;
	private readonly pieces: Piece[] = [];
	constructor(
		core: readonly P[],
		readonly radius: number,
		/** 2: a right corner is a quarter of a circle, and the further out the rounder; more: it stays a corner. */
		readonly square = 2,
	) {
		// It begins at the back: in the middle of the last side there, or at the corner.
		const n = core.length;
		const angles = core.map((a, i) => {
			const [x, z] = outwards(a, core[(i + 1) % n]!);
			return Math.atan2(x, z);
		});
		let u = 0;
		const back = Math.max(...core.map((p) => p[1]));
		const first = core.findLastIndex((p) => p[1] > back - 1e-6);
		for (let k = 0; k < n; k++) {
			const i = (first + k) % n;
			const [a, b] = [core[i]!, core[(i + 1) % n]!];
			const before = angles[(i + n - 1) % n]!;
			const turn =
				(((angles[i]! - before) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
			if (turn > 1e-7) {
				this.pieces.push({
					from: u,
					long: turn * radius,
					foot: a,
					along: [0, 0],
					angle: before,
					turn,
				});
				u += turn * radius;
			}
			const long = away(a, b);
			if (long > 1e-6) {
				this.pieces.push({
					from: u,
					long,
					foot: a,
					along: [(b[0] - a[0]) / long, (b[1] - a[1]) / long],
					angle: angles[i]!,
					turn: 0,
				});
				u += long;
			}
		}
		this.long = u;
		// (What lies over x = 0 at the back is where one begins to count.)
		const start = this.near([0, 1e4]);
		if (start > 1e-6) this.shift = start;
	}
	private shift = 0;
	private piece(u: number) {
		const all = this.long;
		const own = (((u + this.shift) % all) + all) % all;
		let [low, high] = [0, this.pieces.length - 1];
		while (low < high) {
			const middle = (low + high + 1) >> 1;
			if (this.pieces[middle]!.from <= own) low = middle;
			else high = middle - 1;
		}
		return { piece: this.pieces[low]!, t: own - this.pieces[low]!.from };
	}
	/** How much further a squared corner reaches in that direction, which way it looks there, and how long it is. */
	private corner({ angle, turn }: Piece, by: number) {
		if (this.square <= 2 || Math.abs(turn - Math.PI / 2) > 0.02)
			return { reach: 1, out: angle + by, long: 1 };
		const n = this.square;
		const t = Math.min(Math.PI / 2, Math.max(0, (by / turn) * (Math.PI / 2)));
		const reach = (a: number) =>
			(Math.cos(a) ** n + Math.sin(a) ** n) ** (-1 / n);
		const own = reach(t);
		const e = 1e-4;
		const [a, b] = [Math.max(0, t - e), Math.min(Math.PI / 2, t + e)];
		const change = (reach(b) - reach(a)) / (b - a);
		return {
			reach: own,
			out: angle + Math.atan2(Math.sin(t) ** (n - 1), Math.cos(t) ** (n - 1)),
			long: Math.hypot(own, change),
		};
	}
	/** The place so many metres round the front line and so many out from it, and which way is out. */
	at(u: number, off: number): { at: P; out: P } {
		const { at, out } = this.across(u);
		return { at: at(off), out };
	}
	/** All places over one of the front line: each by how far out it is. */
	across(u: number): { at: (off: number) => P; out: P } {
		const { piece, t } = this.piece(u);
		const by = piece.turn ? t / this.radius : 0;
		const way: P = [Math.sin(piece.angle + by), Math.cos(piece.angle + by)];
		const { reach, out } = piece.turn
			? this.corner(piece, by)
			: { reach: 1, out: piece.angle };
		const along = piece.turn ? 0 : t;
		const foot: P = [
			piece.foot[0] + piece.along[0] * along,
			piece.foot[1] + piece.along[1] * along,
		];
		const { radius } = this;
		return {
			at: (off) => {
				const far = (radius + off) * reach;
				return [foot[0] + way[0] * far, foot[1] + way[1] * far];
			},
			out: [Math.sin(out), Math.cos(out)],
		};
	}
	/** How much longer a metre of the front line is, so far out. */
	scale(u: number, off: number) {
		const { piece, t } = this.piece(u);
		if (!piece.turn) return 1;
		return (
			((this.radius + off) / this.radius) *
			this.corner(piece, t / this.radius).long
		);
	}
	/** Where the line has to be given so that it is true: the ends, each corner, and along the bends. */
	stations(from: number, to: number, step = 0.085): number[] {
		const out = [from];
		const all = this.long;
		for (
			let lap = Math.floor((from + this.shift) / all);
			lap * all - this.shift < to;
			lap++
		)
			for (const { from: a, long, turn } of this.pieces) {
				const base = lap * all + a - this.shift;
				const many = turn ? Math.ceil(turn / step) : 1;
				for (let i = 0; i < many; i++) {
					const u = base + (long * i) / many;
					if (u > from + 1e-4 && u < to - 1e-4) out.push(u);
				}
			}
		out.push(to);
		return out;
	}
	/** How long it is between two places, so far out. */
	between(from: number, to: number, off: number) {
		let sum = 0;
		const us = this.stations(from, to, this.square > 2 ? 0.02 : 9);
		for (let i = 1; i < us.length; i++) {
			const [a, b] = [us[i - 1]!, us[i]!];
			sum += (b - a) * this.scale((a + b) / 2, off);
		}
		return sum;
	}
	/** Where one is after so many metres from a place, each as long as it is so far out. */
	after(from: number, metres: number, off: number) {
		let left = metres;
		const us = this.stations(
			from,
			from + this.long,
			this.square > 2 ? 0.02 : 9,
		);
		for (let i = 1; i < us.length; i++) {
			const [a, b] = [us[i - 1]!, us[i]!];
			const each = this.scale((a + b) / 2, off);
			if ((b - a) * each >= left) return a + left / each;
			left -= (b - a) * each;
		}
		return from + this.long;
	}
	/** The middles of so many places side by side, each as long as the others where it is, so far out. */
	spread(from: number, to: number, many: number, off: number) {
		const us = this.stations(from, to, this.square > 2 ? 0.02 : 9);
		const each = this.between(from, to, off) / many;
		const out: number[] = [];
		let gone = 0;
		for (let i = 1; i < us.length; i++) {
			const [a, b] = [us[i - 1]!, us[i]!];
			const scale = this.scale((a + b) / 2, off);
			const long = (b - a) * scale;
			while (out.length < many && (out.length + 0.5) * each <= gone + long)
				out.push(a + ((out.length + 0.5) * each - gone) / scale);
			gone += long;
		}
		while (out.length < many) out.push(to);
		return out;
	}
	/** Where on the front line one is nearest to a place, as 0 to `long`. */
	near(p: P) {
		let [best, least] = [0, Infinity];
		for (const { from, long, foot, along, angle, turn } of this.pieces) {
			let t: number;
			if (turn) {
				const to = Math.atan2(p[0] - foot[0], p[1] - foot[1]);
				let by = (to - angle) % (2 * Math.PI);
				if (by < 0) by += 2 * Math.PI;
				if (by > turn) by = by - turn < 2 * Math.PI - by ? turn : 0;
				t = by * this.radius;
			} else
				t = Math.min(
					long,
					Math.max(
						0,
						(p[0] - foot[0]) * along[0] + (p[1] - foot[1]) * along[1],
					),
				);
			const u = from + t - this.shift;
			const far = away(p, this.at(u, 0).at);
			if (far < least - 1e-9) [best, least] = [u, far];
		}
		return ((best % this.long) + this.long) % this.long;
	}
	/** All of it, so far out. */
	line(off: number, step = 0.085): P[] {
		return this.stations(0, this.long, step)
			.slice(0, -1)
			.map((u) => this.at(u, off).at);
	}
}
/** The ring whose sides are those of a shape, its corners as round as asked for, or as they can be. */
export function ringOf(shape: readonly P[], round: number, square = 2) {
	let radius = round;
	for (;;) {
		const core = shrunk(shape, radius);
		if (core.length > 2 && areaOf(core) > 1)
			return new Ring(core, radius, square);
		radius *= 0.85;
	}
}
