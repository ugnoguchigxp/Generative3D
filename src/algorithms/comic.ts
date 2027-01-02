/** Manga marks on a sheet. Coordinates and lengths in metres, +y up. */
import { both, listed, positive, seeded, within } from "./limits";
import {
	type Box,
	type Face,
	type Point,
	type Ring,
	apart,
	bounds,
	cut,
	ellipse,
	face,
	inStrip,
	rectangle,
} from "./comic-clip";
import { check, rays, stroke, type Rays } from "./comic-rays";
import {
	checkExtra,
	extraCount,
	extraGeometry,
	type Extra,
	type Geometry,
} from "./comic-marks";
import { simple } from "./comic-curves";
export type { Point, Rays };
export type Item = Rays | Extra;
export type { Stroke } from "./comic-rays";

export type Region = { id: string } & (
	| { kind: "rect"; at: Point; wide: number; high: number }
	| { kind: "ellipse"; at: Point; radii: Point; angle?: number }
	| { kind: "polygon"; points: readonly Point[] }
);
export type Page = { wide: number; high: number };
type Sheet = {
	page: Page;
	items: readonly Item[];
	reserved?: readonly Region[];
	metrics?: readonly never[];
};
export type Issue = {
	id: string;
	code:
		| "noRoom"
		| "outside"
		| "covered"
		| "precisionLimit"
		| "selfIntersection"
		| "budgetExceeded"
		| "hidden"
		| "missingDirection"
		| "unprepared"
		| "noPlacement";
	k?: number;
	frame?: number;
	candidate?: number;
	by?: string;
	actual?: number;
	limit?: number;
};
type Line = {
	id: string;
	k: number;
	g: number;
	j: number;
	theta: number;
	length: number;
	opacity: number;
};
type Path = Line & { points: { at: Point; u: number; width: number }[] };
type Fill = Line & Face & { paint: "rim" | "ink" };
export type Picture = {
	page: Page;
	paths: Path[];
	fills: Fill[];
	issues: Issue[];
	bounds: Map<string, Box>;
	visible: number;
};

function padded(points: readonly Point[], pad: number) {
	listed("polygon", points, 3, 128);
	for (const p of points) both("corner", p, -1e9, 1e9);
	const ring = face([...points]).outer;
	// Offset each supporting line, then intersect successive lines.
	const normals = ring.map(([x, y], i): Point => {
		const [u, v] = ring[(i + 1) % ring.length]!;
		const length = Math.hypot(u - x, v - y);
		positive("side", length);
		const nx = (v - y) / length,
			ny = (x - u) / length;
		for (const [a, b] of ring)
			if (nx * (a - x) + ny * (b - y) > 1e-10)
				throw new RangeError("polygon must be convex");
		return [nx, ny];
	});
	return ring.map(([x, y], i): Point => {
		const [a, b] = normals[(i + ring.length - 1) % ring.length]!;
		const [c, d] = normals[i]!;
		const div = 1 + a * c + b * d;
		if (div < 1e-8 || a * d - b * c <= 0)
			throw new RangeError("degenerate polygon");
		return [x + (pad * (a + c)) / div, y + (pad * (b + d)) / div];
	});
}

function protect(region: Region, pad: number) {
	if (region.kind === "polygon") return padded(region.points, pad);
	both("at", region.at, -1e9, 1e9);
	if (region.kind === "rect") {
		positive("wide", region.wide);
		positive("high", region.high);
		return rectangle(
			...region.at,
			region.wide / 2 + pad,
			region.high / 2 + pad,
		);
	}
	if (region.kind !== "ellipse")
		throw new RangeError("unknown protected region");
	both("radii", region.radii, 1e-6, 1e9);
	const angle = region.angle ?? 0;
	within("angle", angle, -2 * Math.PI, 2 * Math.PI);
	// Offset the supporting lines of the circumscribed polygon by a full pad.
	const [a, b] = region.radii,
		scale = 1 + pad / Math.min(a, b);
	return ellipse(region.at, [a * scale, b * scale], angle, pad / 16);
}

function inside(inner: Box, outer: Box) {
	return (
		inner.left >= outer.left &&
		inner.bottom >= outer.bottom &&
		inner.top <= outer.top &&
		inner.right <= outer.right
	);
}
function count(faces: Face[]) {
	return faces.reduce(
		(n, f) => n + f.outer.length + f.holes.reduce((k, h) => k + h.length, 0),
		0,
	);
}
function changed(before: Face, after: Face[]) {
	if (after.length !== 1 || after[0]!.holes.length) return true;
	const ring = after[0]!.outer;
	return (
		ring.length !== before.outer.length ||
		ring.some(
			([x, y], i) =>
				Math.abs(x - before.outer[i]![0]) + Math.abs(y - before.outer[i]![1]) >
				1e-9,
		)
	);
}

function* radial(
	v: ReturnType<typeof check>,
	{ wide, high }: Page,
	seed: number,
	epsilon: number,
	issues: Issue[],
): Generator<Geometry | number> {
	const [x, y] = v.at;
	let hole: Ring | undefined;
	for (const { k, g, j, theta, inner, alpha, fraction, noise } of rays(
		v,
		seed,
		epsilon / 4,
	)) {
		if (!alpha || !fraction) continue;
		const dx = Math.cos(theta),
			dy = Math.sin(theta);
		const toEdge = (p: number, d: number, limit: number) =>
			Math.abs(d) < 1e-15 ? Infinity : (Math.sign(d) * limit - p) / d;
		const outer = v.edge
			? Math.min(toEdge(x, dx, wide / 2), toEdge(y, dy, high / 2))
			: v.size;
		if (outer <= inner) {
			issues.push({ id: v.id, k, code: "noRoom" });
			if (v.whole) return;
			continue;
		}
		const length = (outer - inner) * fraction;
		const from = v.direction === "in" ? outer - length : inner;
		const point = (r: number): Point => [x + dx * r, y + dy * r];
		const path = stroke(
			v,
			point(from),
			point(from + length),
			noise,
			epsilon / 2,
		);
		if (!path) {
			yield k;
			continue;
		}
		// The support plane perpendicular to the ray usually rules out the hole at once.
		const t = theta - v.holeAngle;
		const support = Math.hypot(
			v.hole[0] * Math.cos(t),
			v.hole[1] * Math.sin(t),
		);
		const half = v.width * (0.5 + v.rough) + v.rim + epsilon;
		const strip = (mask: Ring) => inStrip(mask, x, y, -dy, dx, half);
		if (from < support - 1e-12)
			hole ??= ellipse(v.at, v.hole, v.holeAngle, epsilon / 4);
		yield {
			k,
			g,
			j,
			theta,
			length,
			opacity: alpha,
			strip,
			hole: from < support - 1e-12 ? strip(hole!) : undefined,
			...path,
		};
	}
}

export function comic(
	{ page, items, reserved = [], metrics = [] }: Sheet,
	seed: number,
): Picture {
	seeded(seed);
	const { wide, high } = page;
	positive("wide", wide);
	positive("high", high);
	const short = Math.min(wide, high),
		epsilon = short / 4320;
	const paper = rectangle(0, 0, wide / 2, high / 2),
		frame = bounds(paper);
	const out: Picture = {
		page,
		paths: [],
		fills: [],
		issues: [],
		bounds: new Map(),
		visible: 0,
	};
	const ids = new Set<string>();
	function identify(id: string) {
		if (typeof id !== "string" || !id.trim() || id.length > 128 || ids.has(id))
			throw new RangeError("invalid or duplicate comic id: " + id);
		ids.add(id);
	}
	listed("items", items, 0, 1024);
	listed("reserved", reserved, 0, Number.MAX_SAFE_INTEGER);
	listed("metrics", metrics, 0, 0);
	if (reserved.length > 32)
		return exceeded("page", "reserved", reserved.length, 32);
	const masks = reserved.map((r) => {
		identify(r.id);
		const ring = protect(r, short / 1080);
		return { ring, box: bounds(ring), id: r.id };
	});
	let candidates = 0,
		before = 0,
		after = 0,
		pairs = 0;
	const values = items.map((item) => {
		identify(item.id);
		const v =
			item.kind === "rays" ? check(item, short) : checkExtra(item, short);
		candidates += v.kind === "rays" ? v.groups * v.perGroup : extraCount(v);
		return v;
	});
	function exceeded(id: string, by: string, actual: number, limit: number) {
		out.issues.push({ id, code: "budgetExceeded", by, actual, limit });
		out.fills = [];
		out.paths = [];
		out.bounds.clear();
		out.visible = 0;
		return out;
	}
	if (candidates > 1024) return exceeded("page", "lines", candidates, 1024);
	for (const v of values) {
		const [x, y] = v.at;
		const id = v.id;
		if (Math.abs(x) > wide / 2 || Math.abs(y) > high / 2) {
			out.issues.push({ id, code: "outside" });
			continue;
		}
		if (v.opacity * v.grow * v.reach * v.density === 0) continue;
		const first = out.fills.length;
		const visible = new Set<number>();
		let blocked = false;
		let obstacle: string | undefined;
		const fills: Fill[] = [];
		const issueStart = out.issues.length;
		const geometry =
			v.kind === "rays"
				? radial(v, page, seed, epsilon, out.issues)
				: extraGeometry(v, seed, epsilon);
		for (const shape of geometry) {
			if (typeof shape === "number") {
				out.issues.push({ id, k: shape, code: "precisionLimit" });
				if (v.whole) break;
				continue;
			}
			const { k, g, j, theta, length, opacity, points } = shape;
			const line = { id, k, g, j, theta, length, opacity };
			if (points) out.paths.push({ ...line, points });
			const firstFace = fills.length;
			const near = shape.strip ?? ((mask: Ring) => mask);
			for (const paint of v.rim
				? (["rim", "ink"] as const)
				: (["ink"] as const)) {
				const outline = shape.outline(paint === "rim" ? v.rim : 0);
				const box = bounds(outline.outer);
				before += outline.outer.length;
				if (before > 65536)
					return exceeded(id, "input vertices", before, 65536);
				if (shape.checkOutline && !simple(outline.outer)) {
					out.issues.push({ id, k, code: "selfIntersection" });
					fills.length = firstFace;
					break;
				}
				if (v.whole && !inside(box, frame)) {
					obstacle = "page";
					blocked = true;
					break;
				}
				let pieces = inside(box, frame) ? [outline] : cut(outline, paper, true);
				if (shape.hole && shape.hole.length >= 3)
					pieces = pieces.flatMap((f) => cut(f, shape.hole!));
				for (const mask of masks) {
					if (!pieces.length || apart(box, mask.box)) continue;
					const strip = near(mask.ring);
					if (strip.length < 3) continue;
					const next: Face[] = [];
					for (const piece of pieces) {
						if (
							apart(piece === outline ? box : bounds(piece.outer), mask.box)
						) {
							next.push(piece);
							continue;
						}
						if (++pairs > 32768)
							return exceeded(id, "clip pairs", pairs, 32768);
						next.push(...cut(piece, strip));
					}
					if (v.whole && changed(outline, next)) {
						blocked = true;
						obstacle = mask.id;
						break;
					}
					if (!next.length) obstacle = mask.id;
					pieces = next;
				}
				after += count(pieces);
				if (after > 65536) return exceeded(id, "output vertices", after, 65536);
				for (const piece of pieces) fills.push({ ...line, ...piece, paint });
			}
			if (fills.length > firstFace) visible.add(k);
			if (v.whole && (blocked || out.issues.length > issueStart)) break;
		}
		if (v.whole && out.issues.length > issueStart) continue;
		if (blocked && v.whole) {
			out.issues.push({ id, code: "covered", by: obstacle });
			continue;
		}
		// All outlines behind all ink, even where adjacent lines overlap.
		for (const paint of ["rim", "ink"])
			for (const f of fills) if (f.paint === paint) out.fills.push(f);
		out.visible += visible.size;
		if (out.fills.length > first)
			out.bounds.set(id, bounds(fills.flatMap((f) => f.outer)));
		else if (out.paths.some((p) => p.id === id))
			out.issues.push({ id, code: "covered", by: obstacle });
	}
	return out;
}
