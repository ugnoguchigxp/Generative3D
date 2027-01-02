/** How one comes in: the gate where the land lets a road come up, the way from ward to ward, and the ground made for it. */
import { clamp, mix, smooth } from "../vector";
import type { Told } from "../landmark/kit";
import {
	awayFrom,
	between,
	filling,
	gap,
	HALF,
	heightAt,
	N,
	offLine,
	offRim,
	onSide,
	type P,
	placeOf,
	type Side,
	sidesOf,
	SIZE,
	squareOf,
	STEP,
	waysFrom,
	wayTo,
} from "./ground";
import type { Idea } from "./ideas";
import type { Site, Ward } from "./wards";

export type Gate = {
	at: P;
	/** Which way it looks. */
	out: P;
	ward: number;
	level: number;
	/** Metres from its middle to the outer sides of its towers, and how thick those are. */
	half: number;
	wide: number;
	/** In from the world; in from the ward before; or out to the next ward. */
	role: "world" | "in" | "through";
};
/** A straight piece of the way, from `a` to `b`: over a ditch, or on ground made for it. */
export type Span = {
	kind: "bridge" | "passage" | "ramp";
	a: P;
	b: P;
	ya: number;
	yb: number;
	wide: number;
};
export type Road = { at: P; y: number }[];
/** A yard with a gate of its own before the bridge. Its back lies open to those on the walls. */
export type Barbican = { rim: P[]; level: number; gate: P; out: P };
export type Ways = {
	gates: Gate[];
	spans: Span[];
	road: Road;
	barbican?: Barbican;
	/** A ward had to be built up: what was led to it before no longer fits. */
	moved: boolean;
};
/** Metres from a wall to where its ditch ends, and how steep a road and a stair may be. */
const DITCH = 18;
/** How far from the road its banks reach. */
const BANK = 20;
const ROAD = 0.21;
const STAIR = 0.52;
export const PASS = 3.6;

export const flank = (idea: Idea, ward: Ward) =>
	ward.age === "timber"
		? 2.4
		: clamp(
				(ward.age === "concentric" ? Math.max(idea.thick, 4.4) : idea.thick) *
					(ward.role === "inner" ? 1.45 : 1.25),
				3.9,
				8.2,
			);
export const halfOf = (wide: number) => PASS / 2 + 0.3 + wide * 0.86;

/** By how much a bridge would cut into the towers of a gate it leaves aslant; `straight`: the cosine of its angle. */
const clips = (wide: number, straight: number) =>
	wide * 0.43 + PASS / 2 - (halfOf(wide) - wide * 0.43) * straight;

type Spot = {
	side: Side;
	t: number;
	/** How little it is liked. */ tight: number;
};
/** Places for a gate, every two metres along the sides that have room for one between their towers; and the middles of the rest. */
function roomy(ward: Ward, half: number, corner: number): Spot[] {
	return sidesOf(ward.rim).flatMap((side): Spot[] => {
		const from = corner + half + 0.8;
		const room = side.long - 2 * from;
		if (room < 0)
			return side.long < half * (corner ? 1.7 : 1.15)
				? []
				: [{ side, t: side.long / 2, tight: 8 - room }];
		const many = Math.max(1, Math.round(room / 2));
		return Array.from({ length: many + 1 }, (_, k) => ({
			side,
			t: from + (room * k) / many,
			tight: 0,
		}));
	});
}

/** All of it; or why there is none. */
export function waysIn(
	site: Site,
	idea: Idea,
	wards: Ward[],
	r: () => number,
	told: Told,
): Ways | string {
	const { h, wet, town } = site;
	const gates: Gate[] = [];
	const spans: Span[] = [];
	let moved = false;
	const isIn = new Uint8Array(SIZE);
	for (const { rim } of wards)
		for (const [k, v] of filling(rim).entries()) if (v) isIn[k] = 1;
	const away = awayFrom(isIn);
	// (The road keeps off the walls, and still more off the towers that will stand at their corners.)
	const corners = wards.flatMap(({ rim }) => rim);
	const off = (p: P) =>
		Math.min(
			away[squareOf(p)]!,
			...corners.map((at) => gap(at, p) - idea.thick * 1.12 + 4.5),
		);
	const near = Float32Array.from({ length: SIZE }, (_, k) =>
		away[k]! > 6 && away[k]! < 12 ? off(placeOf(k)) : away[k]!,
	);
	const over = waysFrom(h, [town], (k) => !wet(k) && near[k]! > 6);
	const [last, outer] = [wards.length - 1, wards.at(-1)!];
	const inTheWay = new Uint8Array(SIZE);
	for (const { rim, role } of wards.slice(0, -1))
		if (outer.role !== "ring" || role === "ring")
			for (const [k, v] of filling(rim).entries()) if (v) inTheWay[k] = 1;
	const others = wards.length > 1 ? awayFrom(inTheWay) : undefined;

	// From the world: over a bridge if there is a ditch and level ground beyond it, or up along the wall.
	const wide = flank(idea, outer);
	const half = halfOf(wide);
	type Way = {
		score: number;
		side: Side;
		t: number;
		on: P;
		far: number;
		bridge: boolean;
	};
	let best: Way | undefined;
	const whims = new Map<number, number>();
	// (With water all round, the bridge is as long as it has to be.)
	const isle = !over.cost.some(
		(c, k) => Number.isFinite(c) && away[k]! > 7 && away[k]! < 30,
	);
	for (const { side, t, tight } of roomy(outer, half, idea.thick)) {
		const key = Math.round(side.long * 1000);
		if (!whims.has(key)) whims.set(key, r() * 38);
		const whim = whims.get(key)! + tight * 1.5;
		const at = onSide(side, t);
		const consider = (way: Way) => {
			if (Number.isFinite(way.score) && (!best || way.score < best.score))
				best = way;
		};
		for (const lean of isle ? [0, 0.15, -0.15, 0.3, -0.3, 0.45, -0.45] : [0]) {
			const [c, s] = [Math.cos(lean), Math.sin(lean)];
			const on: P = [
				side.out[0] * c - side.out[1] * s,
				side.out[0] * s + side.out[1] * c,
			];
			for (let far = 6; far <= (isle ? 150 : DITCH + 6); far += 3) {
				const end: P = [at[0] + on[0] * far, at[1] + on[1] * far];
				// (Not over another ward.)
				if (others && others[squareOf(end)]! < 6) break;
				if (far < DITCH) continue;
				if (Math.abs(end[0]) > HALF - 12 || Math.abs(end[1]) > HALF - 12) break;
				const k = squareOf(end);
				const cost = over.cost[k]!;
				const fall = Math.abs(h[k]! - outer.level);
				if (!Number.isFinite(cost) || fall > far * 0.1 + 1.4) continue;
				consider({
					score:
						cost + whim + 2.4 * (far - DITCH) + 5 * fall + 60 * Math.abs(lean),
					side,
					t,
					on,
					far,
					bridge: true,
				});
				break;
			}
		}
		const near = onSide(side, t, 8);
		const k = squareOf(near);
		consider({
			score:
				over.cost[k]! +
				whim +
				(idea.ditch ? 45 : 0) +
				6 * Math.max(0, Math.abs(h[k]! - outer.level) - 1.5),
			side,
			t,
			on: side.out,
			far: 8,
			bridge: false,
		});
	}
	if (!best) return "no road can be led to it";

	const { side, t, on, far, bridge } = best;
	const at = onSide(side, t);
	const end: P = [at[0] + on[0] * far, at[1] + on[1] * far];
	gates.push({
		at,
		out: side.out,
		ward: last,
		level: outer.level,
		half,
		wide,
		role: "world",
	});
	let landing = end;
	let y = bridge
		? h[squareOf(end)]!
		: clamp(
				heightAt(h, end),
				outer.level - far * 0.26,
				outer.level + far * 0.18,
			);
	spans.push({
		kind: bridge ? "bridge" : "ramp",
		a: at,
		b: end,
		ya: outer.level,
		yb: y,
		wide: PASS + 0.6,
	});
	let barbican: Barbican | undefined;
	let lead: number[] | undefined;
	let clear = (p: P) => off(p) > 5.5;
	if (idea.barbican && bridge && !isle) {
		const [deep, broad] = [13 + r() * 5, 8.5 + r() * 2.5];
		const corner = (u: number, v: number): P => [
			end[0] + on[0] * u - on[1] * v,
			end[1] + on[1] * u + on[0] * v,
		];
		const rim = [
			corner(-1, broad),
			corner(-1, -broad),
			corner(deep, -broad * 0.8),
			corner(deep, broad * 0.8),
		];
		const before = corner(deep + 7, 0);
		const level = y;
		const flat = filling(rim).every(
			(v, k) => !v || (Math.abs(h[k]! - level) < 2.4 && !wet(k)),
		);
		// (The road is led to where the way in begins, not through this yard.)
		const yard = awayFrom(filling(rim));
		const line = wayTo(
			waysFrom(h, [town], (k) => !wet(k) && near[k]! > 6 && yard[k]! > 6),
			squareOf(before),
		);
		if (flat && line.length > 1) {
			lead = line;
			clear = (p) => off(p) > 5.5 && yard[squareOf(p)]! > 5.5;
			barbican = { rim, level, gate: corner(deep, 0), out: on };
			landing = before;
			y = clamp(heightAt(h, before), level - 1.4, level + 1.2);
			spans.push({
				kind: "ramp",
				a: barbican.gate,
				b: before,
				ya: level,
				yb: y,
				wide: PASS,
			});
		} else
			told.push(
				"no barbican stands before its bridge: the ground there is not level",
			);
	}
	const line = lead ?? wayTo(over, squareOf(landing));
	if (line.length < 2) return "no road can be led to it";
	const road = graded(h, line.map(placeOf).reverse(), landing, y, clear);

	// From ward to ward.
	for (let i = last - 1; i >= 0; i--) {
		const [ward, before] = [wards[i]!, wards[i + 1]!];
		const wide = flank(idea, ward);
		const half = halfOf(wide);
		const corner = ward.role === "motte" ? 0 : idea.thick;
		const came = gates.findLast(
			(g) => g.ward === i + 1 && g.role !== "through",
		)!;
		if (before.role === "ring") {
			// One walks along under the wall before one comes to the next gate.
			before.level = clamp(before.level, ward.level - 3.6, ward.level + 0.6);
			came.level = before.level;
			const spots = roomy(ward, half, corner);
			const easy = spots.filter((p) => !p.tight);
			const all = easy.length ? easy : spots;
			const want = (0.02 + r() * 0.46) * all.length;
			const nearest = all.reduce(
				(a, p, k) =>
					gap(onSide(p.side, p.t), came.at) <
					gap(onSide(all[a]!.side, all[a]!.t), came.at)
						? k
						: a,
				0,
			);
			const { side, t } =
				all[
					Math.round(nearest + want * (r() < 0.5 ? 1 : -1) + all.length * 2) %
						all.length
				]!;
			const at = onSide(side, t);
			gates.push({
				at,
				out: side.out,
				ward: i,
				level: ward.level,
				half,
				wide,
				role: "in",
			});
			spans.push({
				kind: "ramp",
				a: at,
				b: onSide(side, t, 9),
				ya: ward.level,
				yb: before.level,
				wide: PASS + 0.4,
			});
			continue;
		}
		const back = flank(idea, before) * 0.85;
		const backHalf = halfOf(back);
		type Join = { score: number; from: Spot; to: Spot };
		let join: Join | undefined;
		const others = roomy(
			before,
			backHalf,
			before.age === "timber" ? 0 : idea.thick,
		);
		for (const from of roomy(ward, half, corner)) {
			const a = onSide(from.side, from.t);
			for (const to of others) {
				const b = onSide(to.side, to.t);
				const d = gap(a, b);
				const on: P = [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
				const straight = on[0] * from.side.out[0] + on[1] * from.side.out[1];
				const facing = -(on[0] * to.side.out[0] + on[1] * to.side.out[1]);
				// (Too much aslant, one would come out through a tower of the gate.)
				const [here, there] = [clips(wide, straight), clips(back, facing)];
				if (Math.max(here, there) > PASS / 2 - 0.5) continue;
				const score =
					d +
					from.tight +
					to.tight +
					14 * (Math.max(0, here) + Math.max(0, there)) +
					34 * (1 - straight) +
					34 * (1 - facing) +
					3 * Math.max(0, came.half + backHalf + 5 - gap(b, came.at));
				if (!join || score < join.score) join = { score, from, to };
			}
		}
		if (!join) return "no way leads from one ward to the next";
		const [a, b] = [
			onSide(join.from.side, join.from.t),
			onSide(join.to.side, join.to.t),
		];
		const long = gap(a, b);
		const lift = clamp(
			before.level,
			ward.level - long * STAIR,
			ward.level + long * STAIR,
		);
		if (Math.abs(lift - before.level) > 9)
			told.push(
				`a ward is built up by ${Math.round(Math.abs(lift - before.level))} m: the stairs to the next would be too steep`,
			);
		if (lift !== before.level) {
			before.level = lift;
			moved = true;
			for (const g of gates) if (g.ward === i + 1) g.level = lift;
		}
		gates.push(
			{
				at: b,
				out: join.to.side.out,
				ward: i + 1,
				level: before.level,
				half: backHalf,
				wide: back,
				role: "through",
			},
			{
				at: a,
				out: join.from.side.out,
				ward: i,
				level: ward.level,
				half,
				wide,
				role: "in",
			},
		);
		const mid = between(a, b, 0.5);
		const deep =
			ward.role === "motte" ||
			wet(squareOf(mid)) ||
			(ward.level + before.level) / 2 - heightAt(h, mid) > 2.6 ||
			idea.apart > 13;
		spans.push({
			kind: deep ? "bridge" : "passage",
			a,
			b,
			ya: ward.level,
			yb: before.level,
			wide: PASS + (deep ? 0 : 1.4),
		});
	}
	return { gates, spans, road, moved, ...(barbican && { barbican }) };
}

/** A way over the land, from its end at the castle: rounded where that is `clear`, and nowhere steeper than carts can go. */
function graded(
	h: Float32Array,
	squares: P[],
	first: P,
	y: number,
	clear: (p: P) => boolean,
): Road {
	let line: P[] = [
		first,
		...squares.filter((p, i) => i > 2 && i % 3 === 0),
		squares.at(-1)!,
	];
	for (let n = 0; n < 2; n++)
		line = line.map((p, i) => {
			if (!i || i === line.length - 1) return p;
			const to = between(p, between(line[i - 1]!, line[i + 1]!, 0.5), 0.55);
			return clear(to) ? to : p;
		});
	const road: Road = [{ at: first, y }];
	for (let i = 1; i < line.length; i++) {
		const [a, b] = [line[i - 1]!, line[i]!];
		const many = Math.max(1, Math.round(gap(a, b) / 1.5));
		for (let k = 1; k <= many; k++) {
			const at = between(a, b, k / many);
			const last = road.at(-1)!;
			const run = gap(at, last.at) * ROAD;
			road.push({ at, y: clamp(heightAt(h, at), last.y - run, last.y + run) });
		}
	}
	return road;
}

export type Shaped = {
	/** Heights of the squares as the builders have left them. */
	land: Float32Array;
	water: number;
};
/** Levels the wards, throws up a mound, digs the ditches and leads the road up. */
export function shaped(
	site: Site,
	idea: Idea,
	wards: readonly Ward[],
	{ gates, spans, road, barbican }: Ways,
	water: number,
	moat: boolean,
): Shaped {
	const land = site.h.slice();
	const isIn = new Uint8Array(SIZE);
	const level = moat ? -1.9 : water;
	const before = new Float32Array(SIZE);
	for (const ward of wards.toReversed()) {
		before.set(land);
		const own = filling(ward.rim);
		const away = awayFrom(own);
		for (let k = 0; k < SIZE; k++) {
			const d = away[k]!;
			if (own[k]) {
				isIn[k] = 1;
				const level =
					ward.level + clamp((site.h[k]! - ward.level) * 0.06, -0.25, 0.25);
				// (Under the wall the ground goes down to what lies before it.)
				const off = offRim(ward.rim, placeOf(k));
				land[k] = mix(
					Math.min(level, before[k]!),
					level,
					smooth(0, ward.age === "timber" ? 1.3 : 2, off),
				);
			} else if (d < 22) {
				// What stands higher than its foot before a wall is cut away.
				land[k] = Math.min(
					land[k]!,
					ward.level + 0.2 + Math.max(0, d - 4) * 0.42,
				);
				// Stakes stand on a bank of earth.
				if (ward.role === "motte" || ward.age === "timber")
					land[k] = Math.max(land[k]!, ward.level - Math.max(0, d - 1) * 0.66);
			}
		}
	}
	if (idea.ditch) {
		const mound =
			wards[0]!.role === "motte" ? awayFrom(filling(wards[0]!.rim)) : undefined;
		const foot = mound ? (wards[0]!.level - site.h[site.core]!) / 0.66 : 0;
		const away = awayFrom(isIn);
		for (let k = 0; k < SIZE; k++) {
			const d =
				mound && mound[k]! < foot + 18
					? Math.min(mound[k]! - foot, Math.max(away[k]!, 0))
					: away[k]!;
			if (d < 2 || d > DITCH) continue;
			const [i, j] = [k % N, (k / N) | 0];
			if (i < 6 || j < 6 || i > N - 7 || j > N - 7) continue;
			const deep = smooth(2.4, 6.4, d) * smooth(DITCH - 0.6, DITCH - 5, d);
			if (moat) {
				land[k] = mix(land[k]!, level - 1.9, deep);
				continue;
			}
			const slope =
				Math.hypot(
					site.h[k + 5]! - site.h[k - 5]!,
					site.h[k + 5 * N]! - site.h[k - 5 * N]!,
				) /
				(10 * STEP);
			// (None is dug where the land falls away by itself, nor where there is water.)
			land[k]! -=
				4.8 *
				deep *
				smooth(0.52, 0.2, slope) *
				smooth(water + 0.5, water + 4, site.h[k]!);
		}
	}
	if (barbican)
		for (const [k, v] of filling(barbican.rim).entries())
			if (v) land[k] = barbican.level;
	const near = (
		from: P,
		to: P,
		by: number,
		each: (k: number, p: P) => void,
	) => {
		const [x0, x1] = [
			Math.min(from[0], to[0]) - by,
			Math.max(from[0], to[0]) + by,
		];
		const [z0, z1] = [
			Math.min(from[1], to[1]) - by,
			Math.max(from[1], to[1]) + by,
		];
		for (let x = x0; x <= x1 + STEP; x += STEP)
			for (let z = z0; z <= z1 + STEP; z += STEP) {
				const k = squareOf([x, z]);
				each(k, placeOf(k));
			}
	};
	// Nobody steps on to a bridge from beside it: the ditch goes on under it.
	for (const { kind, a, b, ya, yb } of spans) {
		if (kind !== "bridge") continue;
		const long = gap(a, b);
		near(a, b, 11, (k, p) => {
			if (isIn[k]) return;
			const t =
				((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) /
				long ** 2;
			const off = offLine(p, a, b);
			if (t < 0 || t > 1 || off > 11) return;
			const deep =
				3.4 * smooth(0.04, 3 / long, t) * smooth(0.98, 1 - 4 / long, t);
			land[k] = Math.min(
				land[k]!,
				mix(land[k]!, mix(ya, yb, t) - deep, smooth(11, 6, off)),
			);
		});
	}
	// The road lies on banks and in cuttings that earth can stand at; close to the ditch there is no room for them.
	const nearest = new Float32Array(SIZE).fill(Infinity);
	const made = new Float32Array(SIZE);
	const [least, most] = [
		new Float32Array(SIZE).fill(-Infinity),
		new Float32Array(SIZE).fill(Infinity),
	];
	const apart = awayFrom(isIn);
	for (const { at, y } of road)
		near(at, at, BANK, (k, p) => {
			const d = gap(p, at);
			if (d > BANK) return;
			const off = Math.max(0, d - 2.7);
			least[k] = Math.max(
				least[k]!,
				y - off * mix(1.05, 0.58, smooth(DITCH - 2, DITCH + 7, apart[k]!)),
			);
			most[k] = Math.min(most[k]!, y + off * 0.8);
			if (d < nearest[k]!) {
				nearest[k] = d;
				made[k] = y;
			}
		});
	for (let k = 0; k < SIZE; k++) {
		if (nearest[k]! > BANK || isIn[k]) continue;
		const banked = Math.min(most[k]!, Math.max(least[k]!, land[k]!));
		const room =
			(moat ? smooth(DITCH - 2, DITCH + 7, apart[k]!) : 1) *
			smooth(BANK, BANK - 4, nearest[k]!);
		land[k] = mix(
			mix(land[k]!, banked, room),
			made[k]!,
			smooth(mix(7, 4.4, room), 2.7, nearest[k]!),
		);
	}
	for (const { kind, a, b, ya, yb, wide } of spans) {
		if (kind === "bridge") continue;
		const long = gap(a, b);
		near(a, b, wide, (k, p) => {
			if (offLine(p, a, b) > wide / 2 + 1.3) return;
			const t =
				((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) /
				long ** 2;
			// (Behind the gate the ward's own ground goes on.)
			if (t > 0) land[k] = mix(ya, yb, clamp(t));
		});
	}
	// Under a gate the ground is as high as in its ward.
	for (const { at, out, level } of gates) {
		const in_: P = [at[0] - out[0] * 7, at[1] - out[1] * 7];
		near(at, in_, 3, (k, p) => {
			// (So far out that the ground does not fall away before the bridge begins.)
			const before = (p[0] - at[0]) * out[0] + (p[1] - at[1]) * out[1];
			if (before < STEP * 1.1 && offLine(p, at, in_) < PASS / 2 + 1.3)
				land[k] = level;
		});
	}
	return { land, water: level };
}
