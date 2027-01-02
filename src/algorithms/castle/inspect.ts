/** Walks through a castle before it is built: from the town to the keep, through every ward and through nothing else. */
import { clamp } from "../vector";
import { halfOf, PASS, type Shaped, type Ways } from "./gates";
import {
	areaOf,
	between,
	filling,
	gap,
	isInside,
	middleOf,
	offLine,
	offRim,
	type P,
	placeOf,
	SIZE,
	squareOf,
	waysFrom,
	wayTo,
	awayFrom,
} from "./ground";
import { cornersOf, type House, overlaps, roomTo } from "./houses";
import { onSpan, type Parts, strolled } from "./stroll";

/** Where nobody goes: walls, towers, houses and water. Two squares wide, so that none slips through at a corner. */
function shutOf(parts: Parts, ways: Ways, shape: Shaped) {
	const { walls, towers, houses } = parts;
	const floor = new Float32Array(SIZE);
	const bridge = new Uint8Array(SIZE);
	const gate = new Uint8Array(SIZE);
	const shut = new Uint8Array(SIZE);
	const around = (
		points: readonly P[],
		by: number,
		each: (k: number, p: P) => void,
	) => {
		const [xs, zs] = [points.map((p) => p[0]), points.map((p) => p[1])];
		for (let x = Math.min(...xs) - by; x <= Math.max(...xs) + by + 2; x += 2)
			for (
				let z = Math.min(...zs) - by;
				z <= Math.max(...zs) + by + 2;
				z += 2
			) {
				const k = squareOf([x, z]);
				each(k, placeOf(k));
			}
	};
	for (const span of ways.spans)
		if (span.kind === "bridge")
			around([span.a, span.b], 4, (k, p) => {
				const { t, off } = onSpan(span, p);
				if (t < -0.02 || t > 1.02 || off > span.wide / 2 + 0.2) return;
				bridge[k] = 1;
				floor[k] = span.ya + (span.yb - span.ya) * clamp(t);
			});
	const through = [
		...ways.gates.map((g) => ({ at: g.at, out: g.out })),
		...(ways.barbican
			? [{ at: ways.barbican.gate, out: ways.barbican.out }]
			: []),
	];
	for (const { at, out } of through)
		around([at], 6, (k, p) => {
			const [x, z] = [p[0] - at[0], p[1] - at[1]];
			const before = x * out[0] + z * out[1];
			if (
				before < 0.8 &&
				before > -5 &&
				Math.abs(x * out[1] - z * out[0]) < PASS / 2 - 0.2
			)
				gate[k] = 1;
		});
	// (A way may leave a gate at an angle: what of it lies under the gate is the gate's.)
	const line = new Uint8Array(SIZE);
	for (const { a, b, wide } of ways.spans)
		around([a, b], 6, (k, p) => {
			if (offLine(p, a, b) > Math.min(1.7, wide / 2)) return;
			line[k] = 1;
			if (through.some(({ at }) => gap(p, at) < 5)) gate[k] = 1;
		});
	for (let k = 0; k < SIZE; k++) {
		if (!bridge[k]) floor[k] = shape.land[k]!;
		if (floor[k]! < shape.water + 0.15) shut[k] = 1;
	}
	// (Over the parapets of a bridge nobody goes, nor under it.)
	for (const span of ways.spans)
		if (span.kind === "bridge") {
			const last = span === ways.spans[0] ? 0.98 : 1.1;
			around([span.a, span.b], 6, (k, p) => {
				const { t, off } = onSpan(span, p);
				if (!bridge[k] && t > 0 && t < last && off < span.wide / 2 + 2.9)
					shut[k] = 1;
			});
		}
	// (A wall stands inwards from the line it is drawn on.)
	for (const { a, b, out, thick } of walls)
		around([a, b], 5, (k, p) => {
			const deep = (a[0] - p[0]) * out[0] + (a[1] - p[1]) * out[1];
			if (offLine(p, a, b) < (deep > 0 ? Math.max(2.1, thick + 0.5) : 2.1))
				shut[k] = 1;
		});
	for (const { at, r } of towers)
		around([at], r + 1, (k, p) => {
			if (gap(p, at) < r + 0.5) shut[k] = 1;
		});
	for (const { at, out, wide } of ways.gates)
		for (const s of [-1, 1]) {
			const off = halfOf(wide) - wide * 0.43;
			const own: P = [at[0] + out[1] * off * s, at[1] - out[0] * off * s];
			around([own], wide / 2 + 1, (k, p) => {
				if (gap(p, own) < Math.max(1.6, wide * 0.43 + 0.3)) shut[k] = 1;
			});
		}
	for (const house of houses) {
		const own = cornersOf(house, 0.5);
		around(own, 1, (k, p) => {
			if (isInside(own, p)) shut[k] = 1;
		});
	}
	for (let k = 0; k < SIZE; k++) if (gate[k] || line[k]) shut[k] = 0;
	return { floor, shut, gate };
}

export type Walk = {
	/** The way on foot from the town to the door of the keep, or into the middle of the last ward. */
	route: P[];
	faults: string[];
};
export function walked(
	town: number,
	parts: Parts,
	ways: Ways,
	shape: Shaped,
): Walk {
	const { wards, keep } = parts;
	const faults: string[] = [];
	const { floor, shut, gate } = shutOf(parts, ways, shape);
	// One does not walk along the walls where there is room.
	const apart = awayFrom(shut);
	const steps = (open: (k: number) => boolean) =>
		waysFrom(floor, [town], open, {
			steep: 0.3,
			most: 0.86,
			dear: (k) => 1 + Math.max(0, 1 - apart[k]! / 6) * 1.5,
		});
	const inner = wards[0]!;
	const isIn = filling(inner.rim);
	const entry = ways.gates.findLast((g) => g.ward === 0)!;
	// Next to the keep, or as near the middle as one can stand.
	const aim = keep ? keep.at : middleOf(inner.rim);
	const round = keep
		? ("kind" in keep ? Math.max(keep.long, keep.broad) / 2 : keep.r) + 8
		: 0;
	const walk = steps((k) => !shut[k]);
	let [goal, least] = [-1, Infinity];
	for (let k = 0; k < SIZE; k++) {
		if (!isIn[k] || shut[k] || !Number.isFinite(walk.cost[k]!)) continue;
		const off =
			Math.abs(gap(placeOf(k), aim) - round) * 3 +
			(keep ? gap(placeOf(k), entry.at) * 0.1 : 0);
		if (off < least) [goal, least] = [k, off];
	}
	if (goal < 0) {
		faults.push("no way leads from the town into the innermost ward");
		return { route: [], faults };
	}
	const line = wayTo(walk, goal);
	const met = wards.map(({ rim }) =>
		line.findIndex((k) => isInside(rim, placeOf(k))),
	);
	for (let i = 0; i < wards.length; i++) {
		if (met[i]! < 0) faults.push(`the way does not go through ward ${i}`);
		else if (i && met[i]! >= met[i - 1]!)
			faults.push(`one is in ward ${i - 1} before ward ${i}`);
	}
	// With the gates shut nobody comes in.
	const closed = steps((k) => !shut[k] && !gate[k]);
	for (const [i, { rim }] of wards.entries()) {
		const own = filling(rim);
		if (
			own.some(
				(v, k) =>
					v &&
					!shut[k] &&
					offRim(rim, placeOf(k)) > 2.5 &&
					Number.isFinite(closed.cost[k]!),
			)
		)
			faults.push(`one gets into ward ${i} past its gate`);
	}
	const free = (a: P, b: P) => {
		const many = Math.ceil(gap(a, b) / 0.8);
		const room = Math.min(4, apart[squareOf(a)]!, apart[squareOf(b)]!) - 0.4;
		for (let i = 1; i < many; i++) {
			const p = between(a, b, i / many);
			if (shut[squareOf(p)] || apart[squareOf(p)]! < room) return false;
			const [y0, y1] = [
				floor[squareOf(between(a, b, (i - 1) / many))]!,
				floor[squareOf(p)]!,
			];
			if (Math.abs(y1 - y0) > 1.3) return false;
		}
		return true;
	};
	const own = strolled(line.map(placeOf), free, parts, ways, shape);
	return { route: own.route, faults: [...faults, ...own.faults] };
}

/** What stands in one another's place. Wings of one house, and the towers at their ends, are one body. */
export function clashes(
	{ wards, walls, towers, houses }: Parts,
	{ gates }: Ways,
) {
	const out: string[] = [];
	const own = houses.map((h) => cornersOf(h));
	const wing = (h: House) => h.off === 0;
	for (const [i, a] of towers.entries())
		for (const b of towers.slice(i + 1))
			if (gap(a.at, b.at) < (a.r + b.r) * 0.99)
				out.push(`${a.role} tower into ${b.role} tower`);
	for (const t of towers)
		for (const g of gates)
			if (gap(t.at, g.at) < t.r + g.half * 0.98)
				out.push(`${t.role} tower into a gate`);
	for (const [i, h] of houses.entries()) {
		for (const t of towers)
			if (!(wing(h) && t.role !== "keep") && roomTo(own[i]!, t.at, t.r) < -0.05)
				out.push(`${h.kind} into ${t.role} tower`);
		for (const [k, o] of houses.entries())
			if (k > i && !(wing(h) && wing(o)) && overlaps(own[i]!, own[k]!))
				out.push(`${h.kind} into ${o.kind}`);
		if (!wing(h)) {
			if (own[i]!.some((p) => !isInside(wards[h.ward]!.rim, p)))
				out.push(`${h.kind} outside its ward`);
			for (const w of walls)
				if (
					w.role === "ward" &&
					w.ward === h.ward &&
					own[i]!.some((p) => offLine(p, w.a, w.b) < w.thick - 0.05)
				)
					out.push(`${h.kind} into a wall`);
		}
	}
	return out;
}

export type Features = {
	corners: number;
	area: number;
	wards: number;
	towers: number;
	round: number;
	houses: number;
	/** How high the highest goes, over the walls next to it. */
	reach: number;
	/** How wide it is, for its depth. */
	long: number;
	walk: number;
	turns: number;
};
/** What tells one castle from another, in numbers. */
export function featuresOf(
	{ wards, walls, towers, houses, keep }: Parts,
	route: readonly P[],
): Features {
	const inner = wards[0]!;
	const all = wards.flatMap((w) => w.rim);
	const spread = (i: 0 | 1) =>
		Math.max(...all.map((p) => p[i])) - Math.min(...all.map((p) => p[i]));
	const tops = [
		...towers.map((t) => t.level + t.high),
		...(keep && "kind" in keep ? [keep.level + keep.eaves * 1.6] : []),
		...houses.map((h) => h.level + h.eaves),
	];
	const wall = Math.max(...walls.map((w) => w.high), 1);
	const inside = route.filter((p) => wards.some((w) => isInside(w.rim, p)));
	let [turns, walk, heading] = [0, 0, Number.NaN];
	for (const [i, p] of inside.entries()) {
		const last = inside[i - 1];
		if (!last) continue;
		walk += gap(p, last);
		const now = Math.atan2(p[0] - last[0], p[1] - last[1]);
		if (!Number.isNaN(heading))
			turns +=
				Math.abs(Math.atan2(Math.sin(now - heading), Math.cos(now - heading))) /
				(Math.PI / 2);
		heading = now;
	}
	return {
		corners: inner.rim.length,
		area: areaOf(inner.rim),
		wards: wards.length,
		towers: towers.length,
		round: towers.length
			? towers.filter((t) => t.round).length / towers.length
			: 0,
		houses: houses.length,
		reach: tops.length ? (Math.max(...tops) - inner.level) / wall : 0,
		long: Math.log(spread(0) / spread(1)),
		walk,
		turns,
	};
}
