import { both, counted, listed, placed, positive, within } from "../limits";
import type { Opening, Point } from "./field";

export type Lining = "earth" | "stone" | "concrete";
export type DitchAsked = {
	path: readonly Point[];
	/** Height at the first bank, with a drop per metre toward the end. */
	bankY?: number;
	grade?: number;
	/** Optional bank elevations at each waypoint, ordered downstream. */
	levels?: readonly number[];
	wide: number;
	deep: number;
	slope: number;
	waterDepth: number;
	lining?: Lining;
	/** Side opening in one straight reach, aligned with the adjacent field gate. */
	inlet?: { gate: Opening; segment: number };
};
type Section = {
	at: Point;
	side: Point;
	bankY: number;
};
const along = ([ax, az]: Point, [bx, bz]: Point): Point => {
	const length = Math.hypot(bx - ax, bz - az);
	positive("length of a ditch segment", length);
	return [(bx - ax) / length, (bz - az) / length];
};
const cross = ([x, z]: Point): Point => [-z, x];

export function ditchPlan({
	path,
	bankY = 0,
	grade = 0,
	levels,
	wide,
	deep,
	slope,
	waterDepth,
	lining = "earth",
	inlet,
}: DitchAsked) {
	listed("ditch points", path, 2, 128);
	for (const p of path) both("ditch endpoint", p, -1e9, 1e9);
	placed("ditch bank elevation", bankY);
	within("ditch gradient", grade, 0, 1);
	if (levels) {
		listed("ditch bank levels", levels, path.length, path.length);
		for (const [i, level] of levels.entries())
			within("ditch bank level", level, -1e9, levels[i - 1] ?? 1e9);
	}
	positive("ditch bed width", wide);
	positive("ditch depth", deep);
	within("ditch side slope", slope, 0, 10);
	within("ditch water depth", waterDepth, 0, deep);
	if (!["earth", "stone", "concrete"].includes(lining))
		throw new RangeError(`unknown ditch lining ${lining}`);

	const directions = path.slice(1).map((to, i) => along(path[i]!, to));
	let distance = 0;
	const points: Section[] = path.map((at, i) => {
		const a = cross(directions[Math.max(0, i - 1)]!);
		const b = cross(directions[Math.min(i, directions.length - 1)]!);
		const join = 1 + a[0] * b[0] + a[1] * b[1];
		within("inside bend of ditch", join, 0.16, 2.0000001);
		if (i > 0)
			distance += Math.hypot(at[0] - path[i - 1]![0], at[1] - path[i - 1]![1]);
		return {
			at,
			side: [(a[0] + b[0]) / join, (a[1] + b[1]) / join],
			bankY: levels?.[i] ?? bankY - distance * grade,
		};
	});
	const spans = points.slice(1).map((to, i) => ({
		from: points[i]!,
		to,
		gap: undefined as undefined | { side: number; from: Section; to: Section },
	}));
	let upstreamY: number | undefined;
	if (inlet) {
		counted("inlet segment", inlet.segment, 0, spans.length - 1);
		const span = spans[inlet.segment]!;
		const a = span.from.at;
		const way = directions[inlet.segment]!;
		const side = cross(way);
		const [dx, dz] = [inlet.gate.at[0] - a[0], inlet.gate.at[1] - a[1]];
		const length = Math.hypot(span.to.at[0] - a[0], span.to.at[1] - a[1]);
		const u = dx * way[0] + dz * way[1];
		const half = inlet.gate.wide / 2;
		within("inlet on the ditch", u - half, 0, length - inlet.gate.wide);
		const section = (d: number): Section => ({
			at: [a[0] + d * way[0], a[1] + d * way[1]],
			side,
			bankY: span.from.bankY + ((span.to.bankY - span.from.bankY) * d) / length,
		});
		span.gap = {
			side: dx * side[0] + dz * side[1] >= 0 ? 1 : -1,
			from: section(u - half),
			to: section(u + half),
		};
		upstreamY = section(u).bankY - deep + waterDepth;
		if (waterDepth === 0) upstreamY = Math.min(upstreamY, inlet.gate.sillY);
	}
	return { spans, wide, deep, slope, waterDepth, lining, upstreamY };
}
export type DitchPlan = ReturnType<typeof ditchPlan>;

export type GateState = { open: number; upstream: number; downstream: number };
export function gateWater(
	gate: Opening,
	{ open, upstream, downstream }: GateState,
) {
	within("gate opening", open, 0, 1);
	placed("upstream water elevation", upstream);
	placed("downstream water elevation", downstream);
	const lift = open * gate.lift;
	const head = Math.max(0, upstream - Math.max(gate.sillY, downstream));
	return {
		lift,
		gap: head > 0 ? Math.min(lift, upstream - gate.sillY) : 0,
		head,
	};
}
