/** Faces that run along the stands: each between two lines beside the front line, straight or bent as it is. */
import type { V } from "../vector";
import type { Of, Writer } from "../venue/writer";
import type { Ring } from "./ring";

/** So far out from where the stands begin, and so high. */
export type Edge = readonly [off: number, y: number];
export type Way = "up" | "down" | "in" | "out";
export type Span = readonly [from: number, to: number];

export const spot = (ring: Ring, u: number, [off, y]: Edge): V => {
	const { at } = ring.at(u, off);
	return [at[0], y, at[1]];
};
/** How often a deck has to be cut along a bend so that it lies nowhere more than a hand's breadth from it. */
export const cutting = (ring: Ring, { back }: { back: number }) =>
	ring.square > 2
		? 0.085
		: Math.min(0.17, Math.max(0.085, Math.sqrt(0.72 / (ring.radius + back))));
/** From one edge to another, seen from a side; upright ones look round where the line bends. */
export function strip(
	out: Writer,
	ring: Ring,
	[from, to]: Span,
	a: Edge,
	b: Edge,
	way: Way,
	of: Of,
	step = 0.085,
) {
	if (to - from < 1e-3 || Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-3) return;
	const us = ring.stations(from, to, step);
	const upright = way === "in" || way === "out";
	const s = way === "in" ? -1 : 1;
	const lines = us.map((u) => {
		const { at, out: n } = ring.across(u);
		const [p, q] = [at(a[0]), at(b[0])];
		return { a: [p[0], a[1], p[1]] as V, b: [q[0], b[1], q[1]] as V, n };
	});
	for (let i = 1; i < lines.length; i++) {
		const [one, next] = [lines[i - 1]!, lines[i]!];
		const [p, q] = [one.n, next.n];
		const four = [one.a, next.a, next.b, one.b];
		if (!upright) {
			out.face(four, [0, way === "up" ? 1 : -1, 0], of);
			continue;
		}
		const towards: V = [s * (p[0] + q[0]), 0, s * (p[1] + q[1])];
		const level = Math.abs(a[0] - b[0]) < 1e-6;
		const n: V[] = [
			[s * p[0], 0, s * p[1]],
			[s * q[0], 0, s * q[1]],
		];
		out.face(
			four,
			towards,
			of,
			level ? [n[0]!, n[1]!, n[1]!, n[0]!] : undefined,
		);
	}
}
/** A wall, a beam, a slab: a box that runs along. `but`: the sides that nobody sees, of i o (in, out), t d (top, down), e (ends). */
export function bar(
	out: Writer,
	ring: Ring,
	span: Span,
	[d0, y0]: Edge,
	[d1, y1]: Edge,
	of: Of,
	but = "",
	step = 0.085,
) {
	if (!but.includes("i"))
		strip(out, ring, span, [d0, y0], [d0, y1], "in", of, step);
	if (!but.includes("o"))
		strip(out, ring, span, [d1, y0], [d1, y1], "out", of, step);
	if (!but.includes("t"))
		strip(out, ring, span, [d0, y1], [d1, y1], "up", of, step);
	if (!but.includes("d"))
		strip(out, ring, span, [d0, y0], [d1, y0], "down", of, step);
	if (but.includes("e")) return;
	for (const [u, s] of [
		[span[0], -1],
		[span[1], 1],
	] as const)
		across(
			out,
			ring,
			u,
			s,
			[
				[d0, y0],
				[d1, y0],
				[d1, y1],
				[d0, y1],
			],
			of,
		);
}
/** An upright face across the stands, seen from where u grows (1) or from the other side (-1). */
export function across(
	out: Writer,
	ring: Ring,
	u: number,
	s: 1 | -1,
	edges: readonly Edge[],
	of: Of,
) {
	const [x, z] = ring.at(u, 0).out;
	out.face(
		edges.map((edge) => spot(ring, u, edge)),
		[s * z, 0, -s * x],
		of,
	);
}
/** What is left of a span when others are taken out of it. */
export function without(span: Span, holes: readonly Span[]): Span[] {
	let left: Span[] = [span];
	for (const [a, b] of holes)
		left = left.flatMap(([from, to]): Span[] =>
			b <= from || a >= to
				? [[from, to]]
				: ([
						[from, Math.max(from, a)],
						[Math.min(to, b), to],
					] as Span[]),
		);
	return left.filter(([a, b]) => b - a > 1e-3);
}
/** A span cut into parts about so long. */
export function parted([from, to]: Span, long: number): number[] {
	const many = Math.max(1, Math.round((to - from) / long));
	return Array.from(
		{ length: many + 1 },
		(_, i) => from + ((to - from) * i) / many,
	);
}
