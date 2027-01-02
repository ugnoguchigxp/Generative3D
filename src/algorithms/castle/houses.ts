/** What stands in the wards: the keep, the hall, the chapel and the rest with their backs to the walls. */
import { clamp, mix } from "../vector";
import type { Told } from "../landmark/kit";
import type { Shaped, Ways } from "./gates";
import {
	between,
	filling,
	gap,
	isInside,
	offLine,
	offRim,
	onSide,
	type P,
	placeOf,
	middleOf,
	type Side,
	sidesOf,
	SIZE,
} from "./ground";
import type { Idea } from "./ideas";
import type { Age, CastleValues } from "./values";
import { lowestBy, type Tower, turnOf, type Wall } from "./walls";
import type { Ward } from "./wards";

export type House = {
	kind: "hall" | "chapel" | "lodging" | "kitchen" | "barn" | "wing" | "keep";
	at: P;
	/** Which way its door looks: the angle about the upright. */
	turn: number;
	/** Metres along the wall behind it, and from there into the yard. */
	long: number;
	broad: number;
	level: number;
	eaves: number;
	/** How far its walls go below its floor. */
	deep: number;
	age: Age;
	ward: number;
	/** Metres between its back and the outer face of the wall behind it; 0 if it is the wall there. */
	off: number;
};
/** Something that stands in the open, and which way it looks. */
export type Placed = { at: P; level: number; turn: number };

/** The corners of a house, with so much room round it. */
export function cornersOf({ at, turn, long, broad }: House, by = 0): P[] {
	const [c, s] = [Math.cos(turn), Math.sin(turn)];
	const [u, v] = [long / 2 + by, broad / 2 + by];
	return (
		[
			[-u, -v],
			[u, -v],
			[u, v],
			[-u, v],
		] as const
	).map(([x, z]): P => [at[0] + x * c + z * s, at[1] - x * s + z * c]);
}
/** Whether two outlines that bend one way only have ground in common. */
export function overlaps(a: readonly P[], b: readonly P[]) {
	for (const rim of [a, b])
		for (const { out } of sidesOf(rim)) {
			const on = (points: readonly P[]) =>
				points.map((p) => p[0] * out[0] + p[1] * out[1]);
			const [u, v] = [on(a), on(b)];
			if (Math.max(...u) <= Math.min(...v) || Math.max(...v) <= Math.min(...u))
				return false;
		}
	return true;
}
/** How much room is left between an outline and a round thing: less than nothing if they meet. */
export const roomTo = (rim: readonly P[], at: P, radius: number) =>
	(isInside(rim, at) ? -1 : 1) * offRim(rim, at) - radius;

export function housed(
	idea: Idea,
	wards: readonly Ward[],
	ways: Ways,
	shape: Shaped,
	walls: Wall[],
	towers: Tower[],
	added: CastleValues["added"],
	r: () => number,
	told: Told,
): { houses: House[]; keep?: Tower | House } {
	const houses: House[] = [];
	const inner = wards[0]!;
	const entry = ways.gates.findLast((g) => g.ward === 0)!;
	const middle = middleOf(inner.rim);
	const inside = filling(inner.rim);
	const door: P = [
		entry.at[0] - entry.out[0] * 7,
		entry.at[1] - entry.out[1] * 7,
	];
	const deepAt = (rim: readonly P[], level: number) =>
		Math.max(0, level - lowestBy(shape.land, rim)) + 0.8;

	// The keep: far from the gate, and in the place of the towers that would stand in its way.
	let keep: Tower | House | undefined;
	if (idea.keep !== "none") {
		const area =
			inner.role === "motte"
				? 1
				: clamp(Math.sqrt(offRim(inner.rim, middle) / 15), 0.62, 1);
		const wide = idea.keepWide * area;
		// (A square one needs room for its corners.)
		const radius = (wide / 2) * (idea.keep === "round" ? 1 : 1.42);
		let [seat, best]: [P | undefined, number] = [undefined, -Infinity];
		for (let k = 0; k < SIZE; k++) {
			if (!inside[k]) continue;
			const p = placeOf(k);
			const off = offRim(inner.rim, p);
			if (off < radius + (inner.role === "motte" ? 0.6 : 1.2)) continue;
			if (inner.role !== "motte" && offLine(p, entry.at, door) < radius + 4)
				continue;
			const score =
				idea.keepAt === "middle"
					? -gap(p, middle)
					: idea.keepAt === "back"
						? gap(p, entry.at) - off * 0.7
						: -off - Math.abs(gap(p, entry.at) - 24) * 0.6;
			if (score > best) [seat, best] = [p, score];
		}
		if (!seat)
			told.push("it has no keep: the innermost ward is too narrow for one");
		else {
			const near = sidesOf(inner.rim).reduce((a, b) =>
				offLine(seat, b.a, b.b) < offLine(seat, a.a, a.b) ? b : a,
			);
			// (Its door looks away from the wall next to it.)
			const turn = turnOf(near.out) + Math.PI;
			const common = {
				at: seat,
				turn,
				level: inner.level,
				age: inner.age,
				ward: 0,
			};
			const high =
				idea.keepHigh * (inner.role === "motte" ? 1 : mix(0.8, 1, area));
			keep =
				idea.keep === "house"
					? {
							...common,
							kind: "keep",
							long: wide,
							broad: wide * 0.86,
							eaves: high * 0.62,
							deep: 1,
							off: 1,
						}
					: {
							...common,
							r: wide / 2,
							high,
							deep: 1,
							round: idea.keep === "round",
							pointed: idea.pointed || inner.age === "timber",
							stair: false,
							role: "keep",
						};
			const clear = (t: Tower) =>
				t.ward !== 0 ||
				t.role === "barbican" ||
				gap(t.at, seat) > t.r * (t.round ? 1 : 1.42) + radius + 0.4;
			towers.splice(0, towers.length, ...towers.filter(clear));
			if ("kind" in keep) houses.push(keep);
			else towers.push(keep);
		}
	}

	const court = clearance(ways, walls, houses, towers, keep);
	/** Puts a house with its back to a side, as long as there is room. */
	const against = (
		ward: number,
		side: Side,
		wish: Pick<House, "kind" | "eaves" | "age"> & {
			broad: number;
			most: number;
			least: number;
			off: number;
		},
	) => {
		const { rim, level } = wards[ward]!;
		const shares = r() < 0.5 ? [0.5, 0.2, 0.8, 0, 1] : [0.5, 0.8, 0.2, 1, 0];
		for (
			let long = Math.min(wish.most, side.long - 4);
			long >= wish.least;
			long -= 2
		)
			for (const share of shares) {
				const along = mix(long / 2 + 2, side.long - long / 2 - 2, share);
				const house: House = {
					kind: wish.kind,
					eaves: wish.eaves,
					age: wish.age,
					broad: wish.broad,
					long,
					level,
					ward,
					off: wish.off,
					at: onSide(side, along, -(wish.off + wish.broad / 2)),
					turn: turnOf(side.out) + Math.PI,
					deep: 0.8,
				};
				const own = cornersOf(house, 0.3);
				if (!own.every((p) => isInside(rim, p))) continue;
				if (!court(house, own)) continue;
				houses.push(house);
				return house;
			}
		return undefined;
	};
	const thickBy = (side: Side) =>
		walls.reduce(
			(most, w) =>
				offLine(between(w.a, w.b, 0.5), side.a, side.b) < 0.3
					? Math.max(most, w.thick)
					: most,
			0.4,
		);
	const sides = sidesOf(inner.rim).sort((a, b) => b.long - a.long);
	if (idea.wings) wings(sides);
	else if (inner.role !== "motte") {
		const timber = inner.age === "timber";
		const kinds = ["hall", "chapel", "lodging", "kitchen", "lodging"] as const;
		let n = 0;
		for (const side of sides) {
			if (side.long < 13 || (n > 1 && r() > idea.housed)) continue;
			const kind = kinds[Math.min(n, 4)]!;
			const grand = (added === "house" || added === "both") && n === 0;
			const broad = grand
				? 10.5
				: kind === "hall"
					? mix(8, 9.6, r())
					: mix(5.8, 7.6, r());
			const house = against(0, side, {
				kind: grand ? "wing" : kind,
				broad,
				age: grand ? "palace" : inner.age,
				eaves: grand
					? 11.5
					: timber
						? 3.1
						: idea.eaves * (kind === "hall" ? 1 : mix(0.62, 0.86, r())),
				most: grand ? 46 : kind === "hall" ? 27 : kind === "chapel" ? 17 : 21,
				least: kind === "kitchen" ? 7 : 9,
				off: thickBy(side) + 0.25,
			});
			if (house) n++;
			// A long side has room for another.
			if (house && side.long - house.long > 20 && r() < idea.housed)
				if (
					against(0, side, {
						kind: "lodging",
						broad: mix(5.6, 6.8, r()),
						age: inner.age,
						eaves: timber ? 2.8 : idea.eaves * 0.66,
						most: 15,
						least: 8,
						off: thickBy(side) + 0.25,
					})
				)
					n++;
		}
		if (!n)
			told.push(
				"no house stands in the innermost ward: there is no room by its walls",
			);
	}
	// Stables and barns in the wards before it.
	for (const [i, ward] of wards.entries()) {
		if (!i && inner.role !== "motte") continue;
		if (ward.role === "ring" || ward.role === "motte") continue;
		const own = sidesOf(ward.rim).sort((a, b) => b.long - a.long);
		const hall = inner.role === "motte" && i === 1;
		for (const [n, side] of own.entries()) {
			if (side.long < 13 || (n > 1 && r() > 0.45)) continue;
			against(i, side, {
				kind: hall && !n ? "hall" : "barn",
				broad: mix(5.4, 7.4, r()),
				age: ward.age,
				eaves: ward.age === "timber" ? 2.8 : 3.6,
				most: mix(11, 21, r()),
				least: 8,
				off: thickBy(side) + 0.25,
			});
		}
	}

	/** One body of a house on the ward's own walls: from tower to tower, on as many sides as were wished. */
	function wings(sides: Side[]) {
		const front = sides.reduce((a, b) =>
			offLine(entry.at, b.a, b.b) < offLine(entry.at, a.a, a.b) ? b : a,
		);
		const broad = clamp(Math.sqrt(offRim(inner.rim, middle)) * 2.1, 7, 11.5);
		const wanted = Math.max(
			1,
			Math.round(
				idea.housed *
					(sides.length > 4 ? Math.min(5, sides.length) : sides.length),
			),
		);
		for (const [n, side] of sides
			.filter((s) => s !== front)
			.slice(0, wanted)
			.entries()) {
			const house: House = {
				kind: n === 1 && r() < 0.5 ? "chapel" : "wing",
				broad,
				level: inner.level,
				ward: 0,
				age: inner.age,
				long: side.long,
				at: onSide(side, side.long / 2, -broad / 2),
				turn: turnOf(side.out) + Math.PI,
				eaves: idea.eaves * (n ? mix(0.7, 1, r()) : 1),
				deep: 1,
				off: 0,
			};
			const own = cornersOf(house, -0.2);
			if (
				keep &&
				!("kind" in keep) &&
				roomTo(own, keep.at, keep.r * (keep.round ? 1 : 1.42)) < 0.3
			)
				continue;
			if (keep && "kind" in keep && overlaps(own, cornersOf(keep, 3.5)))
				continue;
			if (
				ways.gates.some(
					(g) =>
						g.ward === 0 &&
						roomTo(own, [g.at[0] - g.out[0] * 5, g.at[1] - g.out[1] * 5], 4.5) <
							0,
				)
			)
				continue;
			house.deep = deepAt(
				[0, 0.25, 0.5, 0.75, 1].map((t) => onSide(side, side.long * t, 1.6)),
				inner.level,
			);
			houses.push(house);
			// It is the wall there.
			walls.splice(
				0,
				walls.length,
				...walls.filter(
					(w) =>
						w.ward !== 0 ||
						w.role !== "ward" ||
						offLine(between(w.a, w.b, 0.5), side.a, side.b) > 0.3,
				),
			);
		}
	}

	return { houses, ...(keep && { keep }) };
}
/** The most open place in a ward, at least so far from all that stands and from where one walks; none, if there is none. */
export function openPlace(
	ward: Ward,
	{
		houses,
		towers,
		route,
		well,
	}: {
		houses: readonly House[];
		towers: readonly Tower[];
		route: readonly P[];
		well?: Placed;
	},
	least: number,
	most: number,
): Placed | undefined {
	const isIn = filling(ward.rim);
	const own = houses.map((h) => cornersOf(h));
	let best: Placed | undefined;
	let widest = least;
	for (let k = 0; k < SIZE; k++) {
		if (!isIn[k]) continue;
		const at = placeOf(k);
		const wall = offRim(ward.rim, at) - 2.6;
		if (wall <= widest) continue;
		const off = Math.min(
			wall,
			most,
			...own.map((rim) => roomTo(rim, at, 0)),
			...towers.map((t) => gap(t.at, at) - t.r * 1.42),
			...route.map((p, i) => offLine(at, p, route[i + 1] ?? p) - 1.2),
			...(well ? [gap(well.at, at) - 2.5] : []),
		);
		if (off > widest) {
			widest = off;
			const turn = turnOf([
				at[0] - middleOf(ward.rim)[0],
				at[1] - middleOf(ward.rim)[1],
			]);
			best = { at, level: ward.level, turn };
		}
	}
	return best;
}
/** Whether a house keeps clear of all that stands, and of the ways in. */
function clearance(
	ways: Ways,
	walls: readonly Wall[],
	houses: readonly House[],
	towers: readonly Tower[],
	keep?: Tower | House,
) {
	return (house: House, own: readonly P[]) =>
		walls.every(
			(w) =>
				w.ward !== house.ward ||
				w.role !== "ward" ||
				own.every((p) => offLine(p, w.a, w.b) > w.thick - 0.1),
		) &&
		houses.every(
			(h) =>
				h.ward !== house.ward ||
				!overlaps(own, cornersOf(h, h === keep ? 3 : 0.8)),
		) &&
		towers.every(
			(t) =>
				roomTo(own, t.at, t.r * (t.round ? 1.05 : 1.45)) >
				(t === keep ? 2.4 : 0.2),
		) &&
		ways.gates.every((g) => {
			if (g.ward !== house.ward) return true;
			const on: P = [-g.out[1], g.out[0]];
			const spot = (u: number, v: number): P => [
				g.at[0] + on[0] * u - g.out[0] * v,
				g.at[1] + on[1] * u - g.out[1] * v,
			];
			return (
				!overlaps(own, [
					spot(-g.half, -1),
					spot(-g.half, 5),
					spot(g.half, 5),
					spot(g.half, -1),
				]) &&
				!overlaps(own, [
					spot(-2.8, -1),
					spot(-2.8, 10),
					spot(2.8, 10),
					spot(2.8, -1),
				])
			);
		});
}
