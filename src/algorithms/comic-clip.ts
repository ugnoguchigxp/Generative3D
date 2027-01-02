/** Planar outlines, in metres, with filled material on the left of every edge. */
export type Point = readonly [number, number];
export type Ring = Point[];
export type Face = { outer: Ring; holes: Ring[] };
export type Box = { left: number; right: number; bottom: number; top: number };

export function bounds(points: Ring): Box {
	let left = Infinity,
		right = -Infinity,
		bottom = Infinity,
		top = -Infinity;
	for (const [x, y] of points) {
		left = Math.min(left, x);
		right = Math.max(right, x);
		bottom = Math.min(bottom, y);
		top = Math.max(top, y);
	}
	return { left, right, bottom, top };
}

export function apart(a: Box, b: Box) {
	return (
		a.right <= b.left ||
		b.right <= a.left ||
		a.top <= b.bottom ||
		b.top <= a.bottom
	);
}
export function rectangle(x: number, y: number, w: number, h: number): Ring {
	return [
		[x - w, y - h],
		[x + w, y - h],
		[x + w, y + h],
		[x - w, y + h],
	];
}

/** A circumscribed ellipse. Bound the error by that of the larger radius. */
export function ellipse(
	[x, y]: Point,
	[a, b]: Point,
	angle: number,
	error: number,
): Ring {
	const count =
		4 *
		Math.max(
			3,
			Math.ceil(Math.PI / (4 * Math.acos(1 / (1 + error / Math.max(a, b))))),
		);
	if (count > 4096) throw new RangeError("ellipse exceeds the vertex budget");
	const r = 1 / Math.cos(Math.PI / count),
		c = Math.cos(angle),
		s = Math.sin(angle);
	return Array.from({ length: count }, (_, i) => {
		const t = ((i + 0.5) * 2 * Math.PI) / count,
			dx = a * r * Math.cos(t),
			dy = b * r * Math.sin(t);
		return [x + c * dx - s * dy, y + s * dx + c * dy];
	});
}

const tolerance = 1e-10;
// A short cut across a pointed tip can be barely longer than the distance
// for joining vertices. Its midpoint still lies strictly inside the tip.
const coincident = 16 * Number.EPSILON;
const order = (a: Point, b: Point) => a[0] - b[0] || a[1] - b[1];
const same = (a: Point, b: Point) =>
	Math.abs(a[0] - b[0]) < tolerance && Math.abs(a[1] - b[1]) < tolerance;
const cross = (x: number, y: number, u: number, v: number) => x * v - y * u;
const area = (ring: Ring) =>
	ring.reduce((sum, [x, y], i) => {
		const [u, v] = ring[(i + 1) % ring.length]!;
		return sum + cross(x, y, u, v);
	}, 0);
function startAtLeast(ring: Ring) {
	let start = 0;
	for (let i = 1; i < ring.length; i++)
		if (order(ring[i]!, ring[start]!) < 0) start = i;
	return start ? ring.slice(start).concat(ring.slice(0, start)) : ring;
}
export function face(points: Ring): Face {
	return {
		outer: startAtLeast(area(points) < 0 ? points.toReversed() : points),
		holes: [],
	};
}

/** A convex mask can have hundreds of sides. Keep only the strip around the
 * stroke before intersecting perimeters. Both new edges lie clear of the ink. */
export function inStrip(
	mask: Ring,
	x: number,
	y: number,
	nx: number,
	ny: number,
	half: number,
) {
	if (mask.length <= 12) return mask;
	let ring = mask;
	for (const side of [-1, 1]) {
		if (!ring.length) break;
		const wanted: Ring = [];
		let a = ring[ring.length - 1]!;
		let prev = half - side * (nx * (a[0] - x) + ny * (a[1] - y));
		for (const b of ring) {
			const next = half - side * (nx * (b[0] - x) + ny * (b[1] - y));
			if ((prev < 0 && next > 0) || (prev > 0 && next < 0)) {
				const t = prev / (prev - next);
				wanted.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
			}
			if (next >= 0) wanted.push(b);
			prev = next;
			a = b;
		}
		ring = wanted;
	}
	return ring;
}

/** 1 inside, -1 outside, 0 on the boundary. */
function locate([x, y]: Point, ring: Ring) {
	let inside = false;
	for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
		const [a, b] = ring[j]!,
			[c, d] = ring[i]!;
		if (
			Math.abs(cross(c - a, d - b, x - a, y - b)) <=
				coincident * (Math.abs(c - a) + Math.abs(d - b)) &&
			x >= Math.min(a, c) - tolerance &&
			x <= Math.max(a, c) + tolerance &&
			y >= Math.min(b, d) - tolerance &&
			y <= Math.max(b, d) + tolerance
		)
			return 0;
		if (b > y !== d > y && x < a + ((c - a) * (y - b)) / (d - b))
			inside = !inside;
	}
	return inside ? 1 : -1;
}
function inFace(p: Point, f: Face) {
	const outside = locate(p, f.outer);
	if (outside !== 1) return outside;
	for (const hole of f.holes) {
		const at = locate(p, hole);
		if (at >= 0) return -at;
	}
	return 1;
}

type Edge = { a: Point; b: Point; cuts: Ring };
const edges = (ring: Ring): Edge[] =>
	ring.map((a, i) => ({ a, b: ring[(i + 1) % ring.length]!, cuts: [] }));
function split(e: Edge, f: Edge) {
	if (
		Math.min(e.a[0], e.b[0]) > Math.max(f.a[0], f.b[0]) + tolerance ||
		Math.max(e.a[0], e.b[0]) < Math.min(f.a[0], f.b[0]) - tolerance ||
		Math.min(e.a[1], e.b[1]) > Math.max(f.a[1], f.b[1]) + tolerance ||
		Math.max(e.a[1], e.b[1]) < Math.min(f.a[1], f.b[1]) - tolerance
	)
		return;
	const [x, y] = e.a,
		[u, v] = f.a,
		dx = e.b[0] - x,
		dy = e.b[1] - y,
		du = f.b[0] - u,
		dv = f.b[1] - v;
	const det = cross(dx, dy, du, dv);
	if (Math.abs(det) < 1e-16) {
		if (
			Math.abs(cross(u - x, v - y, dx, dy)) >
			coincident * (Math.abs(dx) + Math.abs(dy))
		)
			return;
		for (const [line, other] of [
			[e, f],
			[f, e],
		] as const) {
			for (const p of [other.a, other.b]) {
				if (
					(p[0] - line.a[0]) * (p[0] - line.b[0]) +
						(p[1] - line.a[1]) * (p[1] - line.b[1]) <
					0
				)
					line.cuts.push(p);
			}
		}
		return;
	}
	const t = cross(u - x, v - y, du, dv) / det,
		k = cross(u - x, v - y, dx, dy) / det;
	if (
		t < -tolerance ||
		t > 1 + tolerance ||
		k < -tolerance ||
		k > 1 + tolerance
	)
		return;
	const p: Point =
		t <= tolerance
			? e.a
			: t >= 1 - tolerance
				? e.b
				: k <= tolerance
					? f.a
					: k >= 1 - tolerance
						? f.b
						: [x + t * dx, y + t * dy];
	e.cuts.push(p);
	f.cuts.push(p);
}

type Segment = { a: Point; b: Point };
/** At a shared vertex, take the first outgoing edge clockwise from the incoming edge reversed. */
function turn(prev: Segment, next: Segment) {
	const dx = prev.a[0] - prev.b[0],
		dy = prev.a[1] - prev.b[1];
	const x = next.b[0] - next.a[0],
		y = next.b[1] - next.a[1];
	return (
		(Math.atan2(-cross(dx, dy, x, y), dx * x + dy * y) + 2 * Math.PI) %
		(2 * Math.PI)
	);
}
function loops(parts: Segment[]): Face[] {
	const faces: Face[] = [],
		holes: Ring[] = [];
	while (parts.length) {
		let e = parts.pop()!;
		const ring = [e.a];
		while (!same(ring[0]!, e.b)) {
			ring.push(e.b);
			let index = -1;
			for (let i = 0; i < parts.length; i++) {
				const next = parts[i]!;
				if (
					same(next.a, e.b) &&
					(index < 0 || turn(e, next) < turn(e, parts[index]!))
				)
					index = i;
			}
			if (index < 0) throw new RangeError("open comic outline");
			e = parts.splice(index, 1)[0]!;
		}
		const twice = area(ring);
		if (Math.abs(twice) < 1e-16) continue;
		if (twice > 0) faces.push({ outer: startAtLeast(ring), holes: [] });
		else holes.push(startAtLeast(ring));
	}
	const byFirst = (a: Ring, b: Ring) => order(a[0]!, b[0]!);
	for (const hole of holes.sort(byFirst)) {
		const owner = faces.find((f) => locate(hole[0]!, f.outer) >= 0);
		if (!owner) throw new RangeError("uncontained comic hole");
		owner.holes.push(hole);
	}
	return faces.sort((a, b) => byFirst(a.outer, b.outer));
}

/** Intersect with the paper or subtract a mask. Split both perimeters at crossings,
 * then retain just the directed sections bordering visible paint. */
export function cut(f: Face, mask: Ring, keepInside = false): Face[] {
	const border = edges(f.outer).concat(f.holes.flatMap(edges));
	const cutter = edges(keepInside ? mask : mask.toReversed());
	for (const e of border) for (const m of cutter) split(e, m);
	const parts: Segment[] = [],
		shared: Segment[] = [];
	function section(edge: Edge, own: boolean) {
		const { a, b, cuts } = edge;
		const dx = b[0] - a[0],
			dy = b[1] - a[1];
		cuts.sort((p, q) => (p[0] - q[0]) * dx + (p[1] - q[1]) * dy);
		let start = a;
		for (const end of [...cuts, b]) {
			if (same(start, end)) continue;
			const mid: Point = [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2];
			const point = own
				? locate(mid, mask) * (keepInside ? 1 : -1)
				: inFace(mid, f);
			if (point > 0) parts.push({ a: start, b: end });
			else if (point === 0) {
				// Coincident edges bound filled area only if they run in the same direction.
				if (own) shared.push({ a: start, b: end });
				else if (shared.some((s) => same(s.a, start) && same(s.b, end)))
					parts.push({ a: start, b: end });
			}
			start = end;
		}
	}
	for (const e of border) section(e, true);
	for (const m of cutter) section(m, false);
	return loops(parts);
}
