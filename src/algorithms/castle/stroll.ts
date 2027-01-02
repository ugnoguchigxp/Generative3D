/** The line somebody walks on, told from the true size of all that stands there: squares only say about where it runs. */
import { PASS, type Shaped, type Span, type Ways } from "./gates";
import { between, gap, heightAt, isInside, offRim, type P } from "./ground";
import { cornersOf, type House } from "./houses";
import type { Tower, Wall } from "./walls";
import type { Ward } from "./wards";

export type Parts = {
	wards: Ward[];
	walls: Wall[];
	towers: Tower[];
	houses: House[];
	keep?: Tower | House;
};
/** How far along a span a place is, 0 to 1, and how far off its middle line. */
export const onSpan = ({ a, b }: Span, p: P) => {
	const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
	const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz);
	return {
		t,
		off: Math.abs((p[0] - a[0]) * dz - (p[1] - a[1]) * dx) / Math.hypot(dx, dz),
	};
};
/** The height that one stands on at a place: the ground, or the bridge over it. */
export function floorAt({ land }: Shaped, spans: readonly Span[], p: P) {
	for (const span of spans) {
		if (span.kind !== "bridge") continue;
		const { t, off } = onSpan(span, p);
		if (t >= 0 && t <= 1 && off <= span.wide / 2)
			return span.ya + (span.yb - span.ya) * t;
	}
	return heightAt(land, p);
}

/** Metres from a gate into its ward, where one is through it. */
const IN = 4;
/** Half as wide as somebody who walks, and some room for their elbows. */
const ELBOW = 0.45;

/** What one would walk into at a place, with so much room asked for on all sides. */
function bodiesOf({ walls, towers, houses }: Parts, ways: Ways) {
	const rims = houses.map((h) => ({ rim: cornersOf(h), kind: h.kind }));
	const doors = [
		...ways.gates,
		...(ways.barbican
			? [{ at: ways.barbican.gate, out: ways.barbican.out }]
			: []),
	];
	const blocks = ways.gates.flatMap(({ at, out, half, wide }) =>
		[-1, 1].map((s) => {
			const r = wide * 0.43;
			const off = (half - r) * s;
			return { r, at: [at[0] + out[1] * off, at[1] - out[0] * off] as const };
		}),
	);
	return ([x, z]: P, by: number): string | undefined => {
		for (const { at, out } of doors) {
			const [u, v] = [x - at[0], z - at[1]];
			const deep = u * out[0] + v * out[1];
			// (Under the arch: what stands on both sides of it is no hindrance.)
			if (deep > -IN - 1 && deep < 2.5)
				if (Math.abs(u * out[1] - v * out[0]) < PASS / 2 - 0.2) return;
		}
		for (const { at, r } of blocks)
			if (gap(at, [x, z]) < r + by) return "a gate";
		for (const { at, r, round, turn, role } of towers) {
			const [u, v] = [x - at[0], z - at[1]];
			const [s, c] = [Math.sin(turn), Math.cos(turn)];
			const off = round
				? Math.hypot(u, v)
				: Math.max(Math.abs(u * s + v * c), Math.abs(u * c - v * s));
			if (off < r + by) return `a ${role} tower`;
		}
		for (const { rim, kind } of rims)
			if (isInside(rim, [x, z]) || offRim(rim, [x, z]) < by) return `a ${kind}`;
		for (const { a, b, out, thick } of walls) {
			const long = gap(a, b);
			if (long < 0.3) continue;
			const [u, v] = [x - a[0], z - a[1]];
			const along = (u * (b[0] - a[0]) + v * (b[1] - a[1])) / long;
			const deep = u * out[0] + v * out[1];
			if (along > -by && along < long + by && deep < by && deep > -thick - by)
				return "a wall";
		}
	};
}

/**
 * On the road as it was built, down the middle of each bridge and through each gate, and between them as one would go.
 * `line`: the squares of the way; `free`: whether one may go straight from one place to another, as the squares tell.
 */
export function strolled(
	line: readonly P[],
	free: (a: P, b: P) => boolean,
	parts: Parts,
	ways: Ways,
	shape: Shaped,
): { route: P[]; faults: string[] } {
	const hit = bodiesOf(parts, ways);
	const clear = (a: P, b: P) => {
		if (!free(a, b)) return false;
		const many = Math.ceil(gap(a, b) / 0.4);
		for (let i = 1; i < many; i++)
			if (hit(between(a, b, i / many), ELBOW)) return false;
		return true;
	};
	// From the world inwards: first into the yard before the bridge, if there is one.
	const [first, second, ...more] = ways.spans as [Span, ...Span[]];
	const order = ways.barbican && second ? [second, first, ...more] : ways.spans;
	const route: P[] = ways.road.map(({ at }) => at).reverse();
	const inside = (end: P): P[] => {
		const gate = [
			...ways.gates,
			...(ways.barbican
				? [{ at: ways.barbican.gate, out: ways.barbican.out }]
				: []),
		].find(({ at }) => gap(at, end) < 0.5);
		return gate ? [[end[0] - gate.out[0] * IN, end[1] - gate.out[1] * IN]] : [];
	};
	/** Pulls the squares between two places as straight as what stands there allows. */
	const lead = (squares: readonly P[], to?: P) => {
		const rest = [route.at(-1)!, ...squares, ...(to ? [to] : [])];
		for (let i = 0; i < rest.length - 1;) {
			let next = i + 1;
			for (let k = Math.min(rest.length - 1, i + 40); k > next; k--)
				if (clear(rest[i]!, rest[k]!)) {
					next = k;
					break;
				}
			route.push(rest[next]!);
			i = next;
		}
	};
	let done = 0;
	for (const [n, span] of order.entries()) {
		const on = (p: P) => {
			const { t, off } = onSpan(span, p);
			return t > -0.02 && t < 1.02 && off < span.wide / 2 + 0.8;
		};
		const from = line.findIndex((p, i) => i >= done && on(p));
		const to = line.findLastIndex(on);
		const [before = span.b] = inside(span.b);
		// (The road ends where the first begins.)
		if (n) lead(line.slice(done, Math.max(done, from)), before);
		if (before !== span.b) route.push(span.b);
		route.push(span.a, ...inside(span.a));
		done = Math.max(done, to + 1);
	}
	lead(line.slice(done));

	const faults = new Set<string>();
	const stands = (p: P) => floorAt(shape, ways.spans, p);
	let under = stands(route[0]!);
	for (let i = 1; i < route.length; i++) {
		const many = Math.max(1, Math.ceil(gap(route[i - 1]!, route[i]!) / 0.5));
		for (let k = 1; k <= many; k++) {
			const p = between(route[i - 1]!, route[i]!, k / many);
			const what = hit(p, 0);
			if (what) faults.add(`one walks into ${what}`);
			const y = stands(p);
			if (y < shape.water) faults.add("one walks through water");
			if (Math.abs(y - under) > 0.8) faults.add("a step is too high to climb");
			under = y;
		}
	}
	return { route, faults: [...faults] };
}
