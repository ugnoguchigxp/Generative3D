/**
 * A string that folds itself up as a protein does: loose it lies in waves; then parts of it wind up into coils, and all of
 * it goes together, flat bands side by side with the coils before and behind them. Numbers alone: where each place of the
 * string is, and how broad it is seen there from the front. A whole one is about 1 wide and 1 high.
 */
import { randomOf } from "../../algorithms/random";
import {
	add,
	cross,
	dot,
	length,
	mix,
	scale,
	smooth,
	sub,
	unit,
	type V,
} from "../../algorithms/vector";

type Kind = "coil" | "band";
type Element = { kind: Kind; from: V; to: V };
export type Recipe = {
	/** Bands with coils between them, coils alone, or bands alone. */
	of: "both" | "coils" | "bands";
	many: number;
	/** How wide and how high it lies as long as it is loose. */
	loose: readonly [wide: number, high: number];
};
/** How far a coil goes round its middle, and how far it gets with each turn. */
const [ROUND, TURN] = [0.082, 0.18];
/** Half of how broad the string is where it is round, and where it is a flat band. */
const [THIN, BROAD] = [0.017, 0.058];

const turnedBy = ([x, y, z]: V, angle: number): V => [
	x * Math.cos(angle) + z * Math.sin(angle),
	y,
	z * Math.cos(angle) - x * Math.sin(angle),
];
function elementsOf({ of, many }: Recipe, seed: number): Element[] {
	const chance = randomOf(seed, 71);
	const off = (by: number) => (chance() - 0.5) * by;
	const band = (nth: number, all: number, up: boolean): Element => {
		// (Side by side, each a little further turned than the one before.)
		const place = nth - (all - 1) / 2;
		const lean = 0.3 * place + off(0.08);
		const long = 0.27 + off(0.05);
		const end = (s: number): V => [
			place * 0.17 + s * 0.1 * Math.sin(lean),
			s * long,
			s * 0.24 * Math.sin(lean),
		];
		return { kind: "band", from: end(up ? -1 : 1), to: end(up ? 1 : -1) };
	};
	if (of === "coils") {
		const spots = [
			[-0.2, 0.13],
			[0.03, -0.15],
			[0.24, 0.1],
			[-0.02, 0.27],
			[-0.27, -0.16],
		] as const;
		return spots.slice(0, many).map(([x, z], i) => {
			const long = 0.34 + off(0.08);
			const [a, b] = [off(0.2), off(0.16)];
			const s = i % 2 ? -1 : 1;
			return {
				kind: "coil",
				from: [x - a, -s * long, z - b],
				to: [x + a, s * long, z + b],
			};
		});
	}
	const order =
		many === 3 ? [1, 0, 2] : many === 4 ? [1, 0, 2, 3] : [2, 1, 3, 0, 4];
	if (of === "bands")
		return order.slice(0, many).map((nth, i) => band(nth, many, i % 2 === 0));
	return order.slice(0, many).flatMap((nth, i): Element[] => {
		const now = band(nth, many, true);
		const next = order[i + 1];
		if (next === undefined || i + 1 >= many) return [now];
		const x = ((nth + next) / 2 - (many - 1) / 2) * 0.2;
		const z = i % 2 ? -0.25 : 0.25;
		const [a, b] = [off(0.16), off(0.1)];
		return [
			now,
			{ kind: "coil", from: [x + a, 0.31, z + b], to: [x - a, -0.33, z - b] },
		];
	});
}

type Place = {
	/** Where the middle of what winds is; and how far round that the string is, and at what turn of it. */
	at: V;
	round: number;
	turn: number;
	/** How much of a flat band it is, and which way that is broad. */
	flat: number;
	broad: V;
};
/** All of it folded, in so many places as far apart along the string as one another. */
function placesOf(elements: readonly Element[], many: number): Place[] {
	const fine: Place[] = [];
	let turns = 0;
	for (const [i, { kind, from, to }] of elements.entries()) {
		const way = sub(to, from);
		const long = length(way);
		const before = elements[i - 1];
		if (before) {
			// A bend from the end of the one before.
			const [a, b] = [before.to, from];
			const far = 0.55 * length(sub(b, a)) + 0.08;
			const [u, v] = [
				scale(unit(sub(before.to, before.from)), far),
				scale(unit(way), far),
			];
			for (let k = 1; k < 24; k++) {
				const t = k / 24;
				const [p, q, r, s] = [
					(1 - t) ** 3,
					3 * t * (1 - t) ** 2,
					3 * t * t * (1 - t),
					t ** 3,
				];
				const [c, d] = [add(a, u, 0.6), add(b, v, -0.6)];
				fine.push({
					at: add(add(scale(a, p), c, q), add(scale(d, r), b, s)),
					round: 0,
					turn: turns,
					flat: 0,
					broad: [1, 0, 0],
				});
			}
		}
		const steps = kind === "coil" ? 90 : 24;
		const winds = (2 * Math.PI * long) / TURN;
		const sideways = unit(cross(unit(way), [0, 0, 1]));
		for (let k = 0; k <= steps; k++) {
			const t = k / steps;
			const ends = smooth(0, 0.1, t) * smooth(1, 0.9, t);
			// (A band ends as an arrow does.)
			const arrow = t > 0.74 ? 1.75 * (1 - (t - 0.74) / 0.27) : 1;
			fine.push({
				at: add(from, way, t),
				round: kind === "coil" ? ROUND * ends : 0,
				turn: turns + (kind === "coil" ? winds * t : 0),
				flat: kind === "band" ? smooth(0, 0.06, t) * arrow : 0.62 * ends,
				broad: kind === "band" ? sideways : unit(way),
			});
		}
		if (kind === "coil") turns += winds;
	}
	const along = [0];
	for (let i = 1; i < fine.length; i++) {
		const [a, b] = [fine[i - 1]!, fine[i]!];
		const wound = ((a.round + b.round) / 2) * (b.turn - a.turn);
		along.push(along[i - 1]! + Math.hypot(length(sub(b.at, a.at)), wound));
	}
	const whole = along.at(-1)!;
	let k = 0;
	return Array.from({ length: many }, (_, i) => {
		const far = (whole * i) / (many - 1);
		while (k < fine.length - 2 && along[k + 1]! < far) k++;
		const [a, b] = [fine[k]!, fine[k + 1]!];
		const t = Math.min(
			1,
			(far - along[k]!) / Math.max(1e-6, along[k + 1]! - along[k]!),
		);
		const between = (p: number, q: number) => mix(p, q, t);
		const v = (p: V, q: V) =>
			p.map((it, n) => mix(it, q[n]!, t)) as unknown as V;
		return {
			at: v(a.at, b.at),
			round: between(a.round, b.round),
			turn: between(a.turn, b.turn),
			flat: between(a.flat, b.flat),
			broad: unit(v(a.broad, b.broad)),
		};
	});
}

/** Six numbers for each place: where it is, half of how broad it is seen from the front, how much light its face has, and how much of a flat band it is. */
export const EACH = 6;
export type Folding = {
	many: number;
	/**
	 * Has all of it in `out` as it is when so much of it is folded, 0 to 1. `turned`: about the upright, in radians;
	 * `second`: what is loose sways by that.
	 */
	at(
		out: Float32Array,
		much: number,
		more?: { turned?: number; second?: number },
	): void;
};
/** The same recipe and the same seed give the same string. */
export function foldOf(recipe: Recipe, many: number, seed = 1): Folding {
	const places = placesOf(elementsOf(recipe, seed), many);
	// Folded, it has its middle in the middle.
	const middle = [0, 1, 2].map((k) => {
		const all = places.map(({ at }) => at[k]!);
		return (Math.min(...all) + Math.max(...all)) / 2;
	}) as unknown as V;
	const [wide, tall] = recipe.loose;
	const chance = randomOf(seed, 5);
	const [p, q, r] = [chance() * 6, chance() * 6, chance() * 6];
	const guides: V[] = Array.from({ length: many }, () => [0, 0, 0]);
	const line: V[] = Array.from({ length: many }, () => [0, 0, 0]);
	const towards = (all: readonly V[], i: number) =>
		unit(sub(all[Math.min(many - 1, i + 1)]!, all[Math.max(0, i - 1)]!));
	return {
		many,
		at(out, much, { turned = 0, second = 0 } = {}) {
			const winds = smooth(0.02, 0.5, much);
			for (const [i, { at }] of places.entries()) {
				const u = i / (many - 1);
				// (It goes together from its middle on.)
				const late = 0.24 * Math.abs(2 * u - 1);
				const gone = smooth(0.26 + late, 0.76 + late, much);
				const sway = (1 - gone) * 0.05 * tall;
				const loose: V = [
					(u - 0.5) * wide + 0.05 * wide * Math.sin(9 * u + p),
					tall * (0.3 * Math.sin(17 * u + q) + 0.2 * Math.sin(7.3 * u + r)) +
						sway * Math.sin(1.15 * second + 6 * u),
					0.12 * Math.sin(12 * u + p) + sway * Math.sin(0.9 * second + 8 * u),
				];
				guides[i] = at.map((it, k) =>
					mix(loose[k]!, it - middle[k]!, gone),
				) as unknown as V;
			}
			let side: V = [0, 0, 1];
			for (const [i, { round, turn }] of places.entries()) {
				const way = towards(guides, i);
				side = unit(sub(side, scale(way, dot(side, way))));
				const up = cross(way, side);
				const far = round * winds;
				line[i] = turnedBy(
					add(
						add(guides[i]!, side, far * Math.cos(turn)),
						up,
						far * Math.sin(turn),
					),
					turned,
				);
			}
			for (const [i, { flat, broad }] of places.entries()) {
				const [x, y, z] = line[i]!;
				const way = towards(line, i);
				const much = flat * winds;
				const about = turnedBy(broad, turned);
				const across = unit(sub(about, scale(way, dot(about, way))));
				const face = cross(across, way);
				const long = Math.hypot(way[0], way[1]) || 1;
				// How much of its breadth is seen across the way that it goes in the picture.
				const seen = Math.abs(
					(-way[1] * across[0] + way[0] * across[1]) / long,
				);
				const half = Math.max(
					THIN,
					mix(THIN, BROAD * seen, Math.min(1, much)) * Math.max(1, much),
				);
				out.set(
					[
						x,
						y,
						z,
						half,
						mix(0.86, Math.abs(face[2]), Math.min(1, much)),
						much,
					],
					i * EACH,
				);
			}
		},
	};
}
