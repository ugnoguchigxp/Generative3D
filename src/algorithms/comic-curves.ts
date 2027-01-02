import { face, type Point, type Ring } from "./comic-clip";
import { profile, stroke, type Brush } from "./comic-rays";

export const distance = (a: Point, b: Point) =>
	Math.hypot(b[0] - a[0], b[1] - a[1]);
export const between = (a: Point, b: Point, t: number): Point => [
	a[0] + (b[0] - a[0]) * t,
	a[1] + (b[1] - a[1]) * t,
];

function distanceToChord(p: Point, a: Point, b: Point) {
	const x = b[0] - a[0],
		y = b[1] - a[1];
	const t =
		x || y ? ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y) : 0;
	return distance(p, between(a, b, Math.max(0, Math.min(1, t))));
}

export function bezier(
	a: Point,
	b: Point,
	c: Point,
	d: Point,
	error: number,
): Ring | undefined {
	const points = [a];
	function visit(
		a: Point,
		b: Point,
		c: Point,
		d: Point,
		depth: number,
	): boolean {
		if (Math.max(distanceToChord(b, a, d), distanceToChord(c, a, d)) <= error) {
			points.push(d);
			return true;
		}
		if (depth === 12) return false;
		const e = between(a, b, 0.5),
			f = between(b, c, 0.5),
			g = between(c, d, 0.5);
		const h = between(e, f, 0.5),
			i = between(f, g, 0.5),
			middle = between(h, i, 0.5);
		return (
			visit(a, e, h, middle, depth + 1) && visit(middle, i, g, d, depth + 1)
		);
	}
	if (visit(a, b, c, d, 0)) return points;
}

export function arc(
	at: Point,
	radii: Point,
	from: number,
	sweep: number,
	error: number,
): Ring | undefined {
	const steps = Math.max(
		1,
		Math.ceil(
			Math.abs(sweep) /
				(2 * Math.acos(1 - Math.min(1, error / Math.max(...radii)))),
		),
	);
	if (steps > 4096) return;
	return Array.from({ length: steps + 1 }, (_, i) => {
		const t = from + (sweep * i) / steps;
		return [at[0] + radii[0] * Math.cos(t), at[1] + radii[1] * Math.sin(t)];
	});
}

export function polyline(input: readonly Point[]) {
	const points: Ring = [],
		lengths: number[] = [];
	let length = 0;
	for (const point of input) {
		const last = points.at(-1);
		const step = last ? distance(last, point) : 0;
		if (last && step <= 1e-10) continue;
		length += step;
		points.push(point);
		lengths.push(length);
	}
	function segment(s: number) {
		let left = 0,
			right = lengths.length - 1;
		while (right - left > 1) {
			const middle = (left + right) >> 1;
			if (lengths[middle]! <= s) left = middle;
			else right = middle;
		}
		return left;
	}
	function at(s: number) {
		if (s <= 0) return points[0]!;
		if (s >= length) return points.at(-1)!;
		const i = segment(s);
		return between(
			points[i]!,
			points[i + 1]!,
			(s - lengths[i]!) / (lengths[i + 1]! - lengths[i]!),
		);
	}
	return {
		points,
		lengths,
		length,
		segment,
		at,
		slice(from: number, to: number): Ring {
			return [
				at(from),
				...points.filter((_, i) => lengths[i]! > from && lengths[i]! < to),
				at(to),
			];
		},
	};
}

function offset([x, y]: Point, [a, b]: Point, d: number): Point {
	return [x + a * d, y + b * d];
}
function normal(a: Point, b: Point): Point {
	const length = distance(a, b);
	return [(a[1] - b[1]) / length, (b[0] - a[0]) / length];
}
function join(a: Point, b: Point): Point | undefined {
	const dot = 1 + a[0] * b[0] + a[1] * b[1];
	if (dot < 0.125) return;
	return [(a[0] + b[0]) / dot, (a[1] + b[1]) / dot];
}
function same(a: Point, b: Point) {
	return distance(a, b) <= 1e-10;
}
export function reverses(a: Point, b: Point, c: Point) {
	const n = normal(a, b),
		m = normal(b, c);
	return n[0] * m[0] + n[1] * m[1] < -1 + 1e-8;
}

/** Check non-neighbouring edges after expanding the brush. */
export function simple(ring: Ring) {
	const edges = ring
		.map((a, i) => {
			const b = ring[(i + 1) % ring.length]!;
			return {
				a,
				b,
				i,
				left: Math.min(a[0], b[0]),
				right: Math.max(a[0], b[0]),
			};
		})
		.filter(({ a, b }) => !same(a, b))
		.sort((a, b) => a.left - b.left);
	const side = (a: Point, b: Point, c: Point) =>
		(b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
	for (let i = 0; i < edges.length; i++) {
		const { a, b, i: index, right } = edges[i]!;
		for (let j = i + 1; j < edges.length && edges[j]!.left <= right; j++) {
			const { a: c, b: d, i: other } = edges[j]!;
			const span = Math.abs(index - other);
			if (
				span === 1 ||
				span === ring.length - 1 ||
				Math.min(a[1], b[1]) > Math.max(c[1], d[1]) ||
				Math.min(c[1], d[1]) > Math.max(a[1], b[1])
			)
				continue;
			if (
				side(a, b, c) * side(a, b, d) <= 0 &&
				side(c, d, a) * side(c, d, b) <= 0
			)
				return false;
		}
	}
	return true;
}

/** Miter joins up to four half-widths, then a bevel. */
export function curved(
	v: Brush,
	input: Ring,
	noise: (i: number) => number,
	error: number,
) {
	const { points, lengths, length, segment, at } = polyline(input);
	if (points.length < 2) return;
	if (points.length === 2)
		return stroke(v, points[0]!, points[1]!, noise, error);
	const normals = points.slice(1).map((b, i) => normal(points[i]!, b));
	const corners = lengths.map((s) => s / length);
	const byU = new Map(corners.map((u, i) => [u, i]));
	function direction(u: number) {
		const corner = byU.get(u);
		if (corner === undefined) {
			const n = normals[segment(u * length)]!;
			return [n, n] as const;
		}
		return [
			normals[Math.max(0, corner - 1)]!,
			normals[Math.min(corner, normals.length - 1)]!,
		] as const;
	}
	const shifts = new Map<number, number>();
	const samples = profile(
		v,
		(u, shift) => {
			shifts.set(u, shift);
			const [a, b] = direction(u);
			return offset(at(u * length), join(a, b) ?? a, shift);
		},
		noise,
		error / 4,
		corners,
	);
	if (!samples) return;
	function outline(rim: number) {
		const right: Ring = [],
			left: Ring = [];
		for (const { u, width } of samples!) {
			const centre = at(u * length),
				shift = shifts.get(u)!;
			const [a, b] = direction(u);
			const miter = join(a, b);
			for (const [ring, d] of [
				[right, shift - width / 2 - rim],
				[left, shift + width / 2 + rim],
			] as const) {
				const add = (n: Point) => {
					const point = offset(centre, n, d);
					if (!ring.length || !same(ring.at(-1)!, point)) ring.push(point);
				};
				if (miter) add(miter);
				else if (d * (a[0] * b[1] - a[1] * b[0]) <= 0) {
					add(a);
					add(b);
				} else add([0, 0]);
			}
		}
		if (same(right.at(-1)!, left.at(-1)!)) left.pop();
		if (left.length && same(right[0]!, left[0]!)) left.shift();
		return face(right.concat(left.reverse()));
	}
	return { points: samples, outline };
}

/** Expand a filled glyph in its local plane. */
export function rimmed(ring: Ring, rim: number) {
	return face(
		ring.flatMap((p, i) => {
			const a = normal(ring[(i + ring.length - 1) % ring.length]!, p);
			const b = normal(p, ring[(i + 1) % ring.length]!);
			const miter = join(a, b);
			return miter
				? [offset(p, miter, -rim)]
				: [offset(p, a, -rim), offset(p, b, -rim)];
		}),
	);
}
