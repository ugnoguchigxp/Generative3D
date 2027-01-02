/** Lines on the ground: the walls' outline, which nowhere bends inward, and the curves that the rows go along. */
import { clamp, mix } from "../vector";

export type P = readonly [x: number, z: number];

/** The walls seen from above, going from the front on the right (+x) round the back to the front on the left. */
export class Outline {
	readonly corners: readonly P[];
	private readonly sides: { at: P; out: P }[];
	constructor(line: readonly P[]) {
		// (Whichever way round it is given.)
		const area = line.reduce((sum, [x, z], i) => {
			const [u, v] = line[(i + 1) % line.length]!;
			return sum + x * v - u * z;
		}, 0);
		const corners = area > 0 ? line : line.toReversed();
		this.corners = corners;
		this.sides = corners.map((a, i) => ({
			at: a,
			out: outward(a, corners[(i + 1) % corners.length]!),
		}));
	}
	/** How far within the walls a place lies: less than 0 is outside. */
	depth(x: number, z: number) {
		let least = Infinity;
		for (const { at, out } of this.sides)
			least = Math.min(least, (at[0] - x) * out[0] + (at[1] - z) * out[1]);
		return least;
	}
	/** How far it is from a place to the wall, one way. */
	reach(x: number, z: number, [dx, dz]: P) {
		let least = Infinity;
		for (const { at, out } of this.sides) {
			const goes = dx * out[0] + dz * out[1];
			if (goes < 1e-9) continue;
			least = Math.min(
				least,
				((at[0] - x) * out[0] + (at[1] - z) * out[1]) / goes,
			);
		}
		return Math.max(0, least);
	}
	/** The place on the wall nearest to one, and the way out of the room there. */
	nearest(x: number, z: number): { at: P; out: P } {
		let least = Infinity;
		let best = this.sides[0]!;
		for (const side of this.sides) {
			const off =
				(side.at[0] - x) * side.out[0] + (side.at[1] - z) * side.out[1];
			if (Math.abs(off) < least) [least, best] = [Math.abs(off), side];
		}
		const off = (best.at[0] - x) * best.out[0] + (best.at[1] - z) * best.out[1];
		return {
			at: [x + best.out[0] * off, z + best.out[1] * off],
			out: best.out,
		};
	}
	/** How far to the right the wall stands at `z`. */
	half(z: number) {
		return this.reach(0, z, [1, 0]);
	}
}
/** Straight away from the side that goes from `a` to `b`. */
function outward(a: P, b: P): P {
	const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
	const long = Math.hypot(dx, dz) || 1;
	return [dz / long, -dx / long];
}
/** What of a shape lies on the inner side of a line through `at`, `out` pointing away from what is kept. */
export function cut(line: readonly P[], at: P, out: P): P[] {
	// (Two corners in one place are one.)
	const shape = line.filter((p, i) => {
		const q = line[(i + 1) % line.length]!;
		return Math.hypot(q[0] - p[0], q[1] - p[1]) > 1e-6;
	});
	const over = (p: P) => (p[0] - at[0]) * out[0] + (p[1] - at[1]) * out[1];
	return shape.flatMap((a, i) => {
		const b = shape[(i + 1) % shape.length]!;
		const [u, v] = [over(a), over(b)];
		const kept: P[] = u <= 1e-9 ? [a] : [];
		if ((u < -1e-9 && v > 1e-9) || (u > 1e-9 && v < -1e-9)) {
			const t = u / (u - v);
			kept.push([mix(a[0], b[0], t), mix(a[1], b[1], t)]);
		}
		return kept;
	});
}
/** The shape with each of its sides moved inward by `by` metres, told from the side's middle and its way out. */
export function inset(
	shape: readonly P[],
	by: (middle: P, out: P) => number,
): P[] {
	return shape.reduce<P[]>(
		(left, a, i) => {
			const b = shape[(i + 1) % shape.length]!;
			const out = outward(a, b);
			const middle: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
			const d = by(middle, out);
			return cut(left, [a[0] - out[0] * d, a[1] - out[1] * d], out);
		},
		[...shape],
	);
}
/** A line with its corners made round, as far as the sides beside them let it. */
export function rounded(
	line: readonly P[],
	radius: number,
	closed = false,
	each = 0.16,
) {
	const n = line.length;
	return line.flatMap((b, i): P[] => {
		if (!closed && (i === 0 || i === n - 1)) return [b];
		const [a, c] = [line[(i + n - 1) % n]!, line[(i + 1) % n]!];
		const [u, v] = [outward(a, b), outward(b, c)];
		const turn = Math.acos(clamp(u[0] * v[0] + u[1] * v[1], -1, 1));
		if (turn < 0.2) return [b];
		const [from, to] = [
			Math.hypot(b[0] - a[0], b[1] - a[1]),
			Math.hypot(c[0] - b[0], c[1] - b[1]),
		];
		const back = Math.min(radius * Math.tan(turn / 2), from * 0.48, to * 0.48);
		const r = back / Math.tan(turn / 2);
		const start: P = [
			b[0] - ((b[0] - a[0]) / from) * back,
			b[1] - ((b[1] - a[1]) / from) * back,
		];
		const middle: P = [start[0] - u[0] * r, start[1] - u[1] * r];
		const many = Math.ceil(turn / each);
		const first = Math.atan2(u[1], u[0]);
		let sweep = Math.atan2(v[1], v[0]) - first;
		if (sweep > Math.PI) sweep -= 2 * Math.PI;
		if (sweep < -Math.PI) sweep += 2 * Math.PI;
		return Array.from({ length: many + 1 }, (_, k) => {
			const angle = first + (sweep * k) / many;
			return [middle[0] + r * Math.cos(angle), middle[1] + r * Math.sin(angle)];
		});
	});
}

/** A place on a curve: how far along it (whole numbers are its corners), and the way outward there. */
export type Along = { at: P; out: P };
/** A curve that rows run along: the front one along it, the others outward from it, side by side. */
export class Curve {
	readonly points: readonly P[];
	readonly outs: readonly P[];
	constructor(points: readonly P[], closed = false, outs?: readonly P[]) {
		const n = points.length;
		this.points = points;
		this.outs =
			outs ??
			points.map((p, i) => {
				const [a, c] = closed
					? [points[(i + n - 2) % (n - 1)]!, points[(i % (n - 1)) + 1]!]
					: [points[Math.max(0, i - 1)]!, points[Math.min(n - 1, i + 1)]!];
				const [u, v] = [
					a === p ? outward(p, c) : outward(a, p),
					c === p ? outward(a, p) : outward(p, c),
				];
				const [x, z] = [u[0] + v[0], u[1] + v[1]];
				const long = Math.hypot(x, z) || 1;
				return [x / long, z / long];
			});
	}
	get last() {
		return this.points.length - 1;
	}
	/** A place on it, `off` metres outward. */
	at(u: number, off = 0): Along {
		const i = clamp(Math.floor(u), 0, this.last - 1);
		const t = u - i;
		const [a, b, m, n] = [
			this.points[i]!,
			this.points[i + 1]!,
			this.outs[i]!,
			this.outs[i + 1]!,
		];
		const [x, z] = [mix(m[0], n[0], t), mix(m[1], n[1], t)];
		const long = Math.hypot(x, z) || 1;
		// (Between two corners all goes straight, as the floors that are laid there do.)
		return {
			at: [
				mix(a[0] + m[0] * off, b[0] + n[0] * off, t),
				mix(a[1] + m[1] * off, b[1] + n[1] * off, t),
			],
			out: [x / long, z / long],
		};
	}
	/** Which place on it lies straight inward of `p`, and how far; nothing where none does. */
	under([x, z]: P): { u: number; off: number } | undefined {
		const side = (u: number) => {
			const { at, out } = this.at(u);
			return (x - at[0]) * out[1] - (z - at[1]) * out[0];
		};
		let best: { u: number; off: number } | undefined;
		const corner = (i: number) => {
			const [p, o] = [this.points[i]!, this.outs[i]!];
			return (x - p[0]) * o[1] - (z - p[1]) * o[0];
		};
		let before = corner(0);
		for (let i = 1; i <= this.last; i++) {
			const here = corner(i);
			if (before === 0 || before * here < 0 || here === 0) {
				let [low, high] = [i - 1, i];
				for (let k = 0; k < 24; k++) {
					const middle = (low + high) / 2;
					if (side(middle) * before > 0) low = middle;
					else high = middle;
				}
				const u = (low + high) / 2;
				const { at, out } = this.at(u);
				const off = (x - at[0]) * out[0] + (z - at[1]) * out[1];
				if (off > -0.6 && (!best || off < best.off)) best = { u, off };
			}
			before = here;
		}
		return best;
	}
	/** Its corners between two places, and those places themselves, `off` metres outward. */
	between(from: number, to: number, off: number): Along[] {
		const inner: number[] = [];
		for (let i = Math.floor(from) + 1; i < to; i++) inner.push(i);
		return [from, ...inner, to].map((u) => this.at(u, off));
	}
}
/** The same line with no two corners more than `step` apart. */
export function finer(line: readonly P[], step: number): P[] {
	return line.flatMap((a, i) => {
		const b = line[i + 1];
		if (!b) return [a];
		const many = Math.max(
			1,
			Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step),
		);
		return Array.from({ length: many }, (_, k): P => [
			mix(a[0], b[0], k / many),
			mix(a[1], b[1], k / many),
		]);
	});
}
/** A row across the room from wall to wall, its middle at `z`, bent about a place `radius` before it. */
export function across(walls: Outline, z: number, radius: number): P[] {
	const place = (turn: number): P => [
		radius * Math.sin(turn),
		z - radius + radius * Math.cos(turn),
	];
	const inside = (turn: number) => walls.depth(...place(turn)) > 0;
	let [low, high] = [0, Math.PI / 2];
	for (let k = 0; k < 40; k++) {
		const middle = (low + high) / 2;
		if (inside(middle)) low = middle;
		else high = middle;
	}
	const many = Math.max(6, Math.ceil((radius * low * 2) / 0.5));
	return Array.from({ length: many + 1 }, (_, i) =>
		place(low - (2 * low * i) / many),
	);
}
/** A curve with a corner of its own wherever the way outward meets a corner of the walls, so that floors end right in it. */
export function meeting(
	walls: Outline,
	line: readonly P[],
	closed = false,
): Curve {
	const curve = new Curve(line, closed);
	const more = walls.corners.flatMap((p) => {
		const on = curve.under(p);
		return on && Math.abs(on.u - Math.round(on.u)) > 0.02 ? [on.u] : [];
	});
	if (!more.length) return curve;
	const all = [...line.keys(), ...more].toSorted((a, b) => a - b);
	const own = all.map((u) =>
		Number.isInteger(u)
			? { at: curve.points[u]!, out: curve.outs[u]! }
			: curve.at(u),
	);
	return new Curve(
		own.map(({ at }) => at),
		closed,
		own.map(({ out }) => out),
	);
}
