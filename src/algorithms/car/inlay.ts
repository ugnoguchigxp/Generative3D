/**
 * Openings of any outline in the smooth skin of a car, and what fills them: lamps, mouths and vents. One looks at the skin
 * from somewhere, draws an outline there in metres, and the skin is cut along it. What was cut out comes back as the lens and
 * as the ground of the opening: so it fits, however the skin is bent there.
 */
import type { Solid } from "../solid";
import {
	add,
	clamp,
	cross,
	dot,
	length,
	mix,
	scale,
	sub,
	unit,
	type V,
} from "../vector";
import type { Fine } from "./cage";
import { box, put, type On } from "./panels";

export type P = readonly [number, number];
/** An outline without hollows, going round either way. What has hollows is put together from several that overlap. */
export type Ring = readonly P[];
/** From where it is looked at: the place in the middle, the way back to the eye, and what is to the right and up there. */
export type Sight = { at: V; way: V; right: V; up: V };

/** `yaw`: 0 from before the car, 90 from its left side, 180 from behind; `pitch`: from so far above. In degrees. To the right is away from the car's middle, for one who looks at its left half. */
export function sight(at: V, yaw: number, pitch = 0): Sight {
	const [a, b] = [(yaw * Math.PI) / 180, (pitch * Math.PI) / 180];
	const way: V = [
		Math.sin(a) * Math.cos(b),
		Math.sin(b),
		Math.cos(a) * Math.cos(b),
	];
	const side: V = [Math.cos(a), 0, -Math.sin(a)];
	const right = yaw > 90 ? scale(side, -1) : side;
	const up = cross(way, right);
	return { at, way, right, up: up[1] < 0 ? scale(up, -1) : up };
}
const other = ([x, y, z]: V): V => [-x, y, z];
const twin = (s: Sight): Sight => ({
	at: other(s.at),
	way: other(s.way),
	right: other(s.right),
	up: other(s.up),
});

/** Its corners are drawn round, each as far as there is room. */
export function rounded(
	ring: Ring,
	far: number | readonly number[],
	steps = 4,
) {
	return ring.flatMap((q, i): P[] => {
		const [p, r] = [ring.at(i - 1)!, ring[(i + 1) % ring.length]!];
		const [a, b] = [
			Math.hypot(p[0] - q[0], p[1] - q[1]),
			Math.hypot(r[0] - q[0], r[1] - q[1]),
		];
		const own = Math.min(
			typeof far === "number" ? far : far[i]!,
			a * 0.49,
			b * 0.49,
		);
		if (own < 1e-4) return [q];
		const from: P = [mix(q[0], p[0], own / a), mix(q[1], p[1], own / a)];
		const to: P = [mix(q[0], r[0], own / b), mix(q[1], r[1], own / b)];
		return Array.from({ length: steps + 1 }, (_, k): P => {
			const t = k / steps;
			return [
				mix(mix(from[0], q[0], t), mix(q[0], to[0], t), t),
				mix(mix(from[1], q[1], t), mix(q[1], to[1], t), t),
			];
		});
	});
}
export const ellipse = (
	wide: number,
	high: number,
	many = 28,
	lean = 0,
): Ring =>
	Array.from({ length: many }, (_, k): P => {
		const a = (k / many) * Math.PI * 2;
		const [x, y] = [wide * Math.cos(a), high * Math.sin(a)];
		return [
			x * Math.cos(lean) - y * Math.sin(lean),
			x * Math.sin(lean) + y * Math.cos(lean),
		];
	});
const area = (ring: Ring) =>
	ring.reduce((sum, [x, y], i) => {
		const [u, v] = ring[(i + 1) % ring.length]!;
		return sum + x * v - u * y;
	}, 0) / 2;
/** Drawn in from its edges by so much: what is left where a corner is too sharp for that has fewer places. */
export function within(ring: Ring, by: number): Ring {
	if (!by) return ring;
	const way = area(ring) > 0 ? 1 : -1;
	let left = [...ring];
	for (const [i, p] of ring.entries()) {
		const q = ring[(i + 1) % ring.length]!;
		const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
		if (long < 1e-9) continue;
		const [u, v] = [
			(-(q[1] - p[1]) / long) * way,
			((q[0] - p[0]) / long) * way,
		];
		const far = left.map(([x, y]) => (x - p[0]) * u + (y - p[1]) * v - by);
		left = left.flatMap((own, k) => {
			const next = left[(k + 1) % left.length]!;
			const [d, e] = [far[k]!, far[(k + 1) % left.length]!];
			const kept = d >= 0 ? [own] : [];
			if (d < 0 === e < 0) return kept;
			const t = d / (d - e);
			return [...kept, [mix(own[0], next[0], t), mix(own[1], next[1], t)]];
		});
	}
	// (Places that came to lie on one another)
	return left.filter(([x, y], i) => {
		const [u, v] = left.at(i - 1)!;
		return Math.hypot(x - u, y - v) > 1e-6;
	});
}
/** From where to where a level line (or, with `turned`, an upright one) at `t` lies in it. */
export function chord(
	ring: Ring,
	t: number,
	turned = false,
): [number, number] | undefined {
	const [k, o] = turned ? [0, 1] : [1, 0];
	const hits = ring.flatMap((p, i) => {
		const q = ring[(i + 1) % ring.length]!;
		if (p[k]! < t === q[k]! < t) return [];
		return [mix(p[o]!, q[o]!, (t - p[k]!) / (q[k]! - p[k]!))];
	});
	return hits.length < 2 ? undefined : [Math.min(...hits), Math.max(...hits)];
}

type Spot = { at: V; look: V; p: P };
type Piece = Spot[];
const between = (a: Spot, b: Spot, t: number): Spot => ({
	at: add(scale(a.at, 1 - t), b.at, t),
	look: unit(add(scale(a.look, 1 - t), b.look, t)),
	p: [mix(a.p[0], b.p[0], t), mix(a.p[1], b.p[1], t)],
});
const NEAR = 1e-7;
/** What of it lies to either side of a line. */
function halved(piece: Piece, a: P, b: P, way: number) {
	const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
	const far = piece.map(
		({ p }) =>
			(((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) * way) /
			long,
	);
	const [inner, outer]: [Piece, Piece] = [[], []];
	for (const [i, own] of piece.entries()) {
		const j = (i + 1) % piece.length;
		const [d, e] = [far[i]!, far[j]!];
		if (d >= -NEAR) inner.push(own);
		if (d <= NEAR) outer.push(own);
		if ((d > NEAR && e < -NEAR) || (d < -NEAR && e > NEAR)) {
			const cut = between(own, piece[j]!, d / (d - e));
			inner.push(cut);
			outer.push(cut);
		}
	}
	const whole = (list: Piece, sign: number) =>
		list.length > 2 && far.some((d) => d * sign > NEAR) ? list : undefined;
	return [whole(inner, 1), whole(outer, -1)] as const;
}
type Outlined = { ring: Ring; way: number; low: P; high: P };
const outlined = (ring: Ring): Outlined => ({
	ring,
	way: area(ring) > 0 ? 1 : -1,
	low: [Math.min(...ring.map((p) => p[0])), Math.min(...ring.map((p) => p[1]))],
	high: [
		Math.max(...ring.map((p) => p[0])),
		Math.max(...ring.map((p) => p[1])),
	],
});
/** What of a piece lies in the outlines, and what is left of it. */
function parted(piece: Piece, rings: readonly Outlined[]) {
	let left: Piece[] = [piece];
	const taken: Piece[] = [];
	for (const { ring, way, low, high } of rings) {
		const next: Piece[] = [];
		for (const own of left) {
			if (
				[0, 1].some(
					(k) =>
						own.every(({ p }) => p[k]! <= low[k]!) ||
						own.every(({ p }) => p[k]! >= high[k]!),
				)
			) {
				next.push(own);
				continue;
			}
			const off: Piece[] = [];
			let rest: Piece | undefined = own;
			for (let i = 0; rest && i < ring.length; i++) {
				const [inner, outer]: readonly [Piece | undefined, Piece | undefined] =
					halved(rest, ring[i]!, ring[(i + 1) % ring.length]!, way);
				if (outer) off.push(outer);
				rest = inner;
			}
			if (rest) {
				taken.push(rest);
				next.push(...off);
			} else next.push(own);
		}
		left = next;
	}
	return { taken, left };
}

const spotAt = (s: Sight, at: V, look: V): Spot => {
	const d = sub(at, s.at);
	return { at, look, p: [dot(d, s.right), dot(d, s.up)] };
};
const three = (list: readonly number[], i: number): V => [
	list[i * 3]!,
	list[i * 3 + 1]!,
	list[i * 3 + 2]!,
];
const pieceOn = (out: Solid, piece: Piece, looks: V) => {
	const ids = piece.map(({ at, look }) => put(out, at, look));
	const turned = cross(
		sub(piece[1]!.at, piece[0]!.at),
		sub(piece[2]!.at, piece[0]!.at),
	);
	const right = dot(turned, looks) >= 0;
	for (let k = 2; k < ids.length; k++)
		out.index.push(
			ids[0]!,
			right ? ids[k - 1]! : ids[k]!,
			right ? ids[k]! : ids[k - 1]!,
		);
};
/** Which faces of a skin an outline is drawn on, for one who looks at them from there. */
type Reach = {
	/** Whether a corner is too far off for its face to be one of them. */
	off: (x: number, y: number, z: number) => boolean;
	/** Whether a face is one of them, which looks so. */
	on: (spots: readonly Spot[], every?: boolean) => boolean;
};
function reached(s: Sight, rings: readonly Ring[], longest: number): Reach {
	const wide = Math.max(...rings.flat().map(([x, y]) => Math.hypot(x, y)));
	const deep = wide * 1.35 + 0.12;
	const most = (Math.hypot(wide, deep) + longest) ** 2;
	return {
		off: (x, y, z) =>
			(x - s.at[0]) ** 2 + (y - s.at[1]) ** 2 + (z - s.at[2]) ** 2 > most,
		on: (spots, every = false) =>
			spots.some(({ at }) => Math.abs(dot(sub(at, s.at), s.way)) < deep) &&
			(every ||
				spots.reduce((sum, { look }) => sum + dot(look, s.way), 0) >
					0.08 * spots.length),
	};
}
/** Takes what lies in the outlines out of a shape; `every`: whichever way its faces look. */
function holed(
	shape: Solid,
	s: Sight,
	rings: readonly Outlined[],
	reach: Reach,
	every: boolean,
) {
	const { position, normal } = shape;
	const index: number[] = [];
	const own: Solid = { ...shape, index };
	for (let i = 0; i < shape.index.length; i += 3) {
		const [a, b, c] = [
			shape.index[i]!,
			shape.index[i + 1]!,
			shape.index[i + 2]!,
		];
		if (
			reach.off(position[a * 3]!, position[a * 3 + 1]!, position[a * 3 + 2]!)
		) {
			index.push(a, b, c);
			continue;
		}
		const spots = [a, b, c].map((k) =>
			spotAt(s, three(position, k), three(normal, k)),
		);
		const { taken, left } = reach.on(spots, every)
			? parted(spots, rings)
			: { taken: [], left: [] };
		if (!taken.length) index.push(a, b, c);
		else {
			const looks = cross(
				sub(spots[1]!.at, spots[0]!.at),
				sub(spots[2]!.at, spots[0]!.at),
			);
			for (const piece of left) pieceOn(own, piece, looks);
		}
	}
	shape.index = index;
}

export type Opening = {
	/** A place on the skin, in metres from the middle of the sight, so far under it. */
	on: On;
	/** The skin that was there, drawn in from the edge, and so far under itself. */
	cover: (inward: number, under: number) => Solid;
	/** The same, further in along the sight, looking out. */
	ground: (deep: number) => Solid;
	/** What goes in round it, from the skin to so deep. */
	edge: (deep: number) => Solid;
	sight: Sight;
};
/** The skin of one car while things are let into it. `shapes`: what of it is to be cut, its panels first and their joints after. */
export function inlaid(
	fine: Fine,
	panels: readonly Solid[],
	seams: readonly Solid[],
) {
	const longest = Math.max(
		...fine.faces.map(({ v: [a, b, c, d] }) =>
			Math.max(
				length(sub(fine.at[a]!, fine.at[c]!)),
				length(sub(fine.at[b]!, fine.at[d]!)),
			),
		),
	);
	/** `both`: there is one on the other side as well; what comes back is the left one. */
	return (s: Sight, rings: readonly Ring[], both = true): Opening => {
		const own = rings.map(outlined);
		for (const each of both ? [s, twin(s)] : [s]) {
			const reach = reached(each, rings, longest);
			for (const shape of panels) holed(shape, each, own, reach, false);
			for (const shape of seams) holed(shape, each, own, reach, true);
		}
		const reach = reached(s, rings, longest);
		const skin = fine.faces.flatMap(({ v }) => {
			const [x, y, z] = fine.at[v[0]]!;
			if (reach.off(x, y, z)) return [];
			const [a, b, c, d] = v.map((i) =>
				spotAt(s, fine.at[i]!, fine.look[i]!),
			) as [Spot, Spot, Spot, Spot];
			return [
				[a, b, c],
				[a, c, d],
			].filter((piece) => reach.on(piece));
		});
		if (!skin.length) throw new RangeError("there is no skin to be cut there");
		const taken = (of: readonly Outlined[]) =>
			skin.flatMap((piece) => parted(piece, of).taken);
		const laid = (pieces: readonly Piece[], to: (spot: Spot) => V) => {
			const out = box();
			for (const piece of pieces)
				pieceOn(
					out,
					piece.map((spot) => ({ ...spot, at: to(spot) })),
					s.way,
				);
			return out;
		};
		return {
			sight: s,
			on(x, y, under = 0) {
				let best: { off: number; at: V; look: V } | undefined;
				for (const [a, b, c] of skin as [Spot, Spot, Spot][]) {
					const d =
						(b.p[0] - a.p[0]) * (c.p[1] - a.p[1]) -
						(c.p[0] - a.p[0]) * (b.p[1] - a.p[1]);
					if (Math.abs(d) < 1e-10) continue;
					const u =
						((x - a.p[0]) * (c.p[1] - a.p[1]) -
							(c.p[0] - a.p[0]) * (y - a.p[1])) /
						d;
					const w =
						((b.p[0] - a.p[0]) * (y - a.p[1]) -
							(x - a.p[0]) * (b.p[1] - a.p[1])) /
						d;
					const off = Math.max(0, -u, -w, u + w - 1);
					if (best && off >= best.off) continue;
					// (Beside the skin it is as at its edge.)
					const [p, q] = [clamp(u), clamp(w)];
					best = {
						off,
						at: add(add(scale(a.at, 1 - p - q), b.at, p), c.at, q),
						look: unit(
							add(add(scale(a.look, 1 - p - q), b.look, p), c.look, q),
						),
					};
					if (!off) break;
				}
				const { at, look } = best!;
				return { at: add(at, look, -under), look };
			},
			cover: (inward, under) =>
				laid(
					taken(rings.map((ring) => outlined(within(ring, inward)))),
					({ at, look }) => add(at, look, -under),
				),
			ground: (deep) => laid(taken(own), ({ at }) => add(at, s.way, -deep)),
			edge(deep) {
				const out = box();
				for (const piece of taken(own))
					for (const [i, a] of piece.entries()) {
						const b = piece[(i + 1) % piece.length]!;
						const [x, y] = [(a.p[0] + b.p[0]) / 2, (a.p[1] + b.p[1]) / 2];
						const inward = edgeAt(own, [x, y]);
						if (!inward) continue;
						const look = add(scale(s.right, inward[0]), s.up, inward[1]);
						const four = [
							a.at,
							b.at,
							add(b.at, s.way, -deep),
							add(a.at, s.way, -deep),
						].map((at) => ({ at, look, p: [0, 0] as P }));
						pieceOn(out, four, look);
					}
				return out;
			},
		};
	};
}
/** If a place lies on the edge of all of them together: the way in from there. */
function edgeAt(rings: readonly Outlined[], [x, y]: P): P | undefined {
	let found: P | undefined;
	for (const { ring, way } of rings) {
		let least = Infinity;
		let own: P = [0, 0];
		for (const [i, a] of ring.entries()) {
			const b = ring[(i + 1) % ring.length]!;
			const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
			const [u, v] = [
				((b[0] - a[0]) / long) * way,
				((b[1] - a[1]) / long) * way,
			];
			const off = u * (y - a[1]) - v * (x - a[0]);
			if (off < least) [least, own] = [off, [-v, u]];
		}
		if (least > 1e-5) return undefined;
		if (least > -1e-5) found = own;
	}
	return found;
}
