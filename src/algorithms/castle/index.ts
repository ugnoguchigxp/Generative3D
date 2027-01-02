/**
 * Castles of Europe, planned from the land they stand on: `castle(values, seed)`. Where it stands, how its yards run,
 * where the road comes in, how strong each wall is and what stands in the yards follow from one another; what an idea
 * of the time leaves open, chance decides. Metres; +x to the right, +y up, +z towards the visitor. A plan only:
 * ./shape.ts makes its shape.
 */
import type { Told } from "../landmark/kit";
import { randomOf } from "../random";
import { understood } from "../values";
import { clamp, smooth } from "../vector";
import { type Gate, shaped, type Span, waysIn } from "./gates";
import { gap, HALF, heightAt, type P, placeOf, SIZE } from "./ground";
import { housed, openPlace } from "./houses";
import { ideaOf } from "./ideas";
import { clashes, featuresOf, walked } from "./inspect";
import { landOf } from "../terrain/wide";
import { type CastleValues, castleValues, matched } from "./values";
import { floorAt, type Parts } from "./stroll";
import { walled } from "./walls";
import { siteOf, wardsOf } from "./wards";

export type { P } from "./ground";
export {
	type CastleValues,
	castleValues,
	known,
	type KnownName,
	knownSeeds,
	type Region,
} from "./values";

/** Where the town's road takes over: a place, its height, which way the road leaves the castle, and how wide it is. */
export type Joint = { at: P; y: number; towards: P; wide: number };

export function castle(asked: Partial<CastleValues>, seed: number) {
	if (!Number.isInteger(seed))
		throw new RangeError("the seed has to be a whole number");
	const told: Told = [];
	const values = matched(understood(castleValues, asked), told);
	const { land, age, rank, added } = values;
	const own = (n: number) =>
		randomOf(
			seed,
			23 + n,
			castleValues.age.of.indexOf(age),
			castleValues.land.of.indexOf(land),
		);
	const natural = landOf(land, values.relief, seed);
	const h = new Float32Array(SIZE);
	for (let k = 0; k < SIZE; k++) h[k] = natural.height(...placeOf(k));
	const idea = ideaOf(age, land, rank, own(0));
	const site = siteOf(h, natural.water, land, idea.area, own(1));
	const moat = land === "flat" && idea.ditch && age !== "timber";
	const late = added === "walls" || added === "both";
	const wards = wardsOf(site, idea, age, late, told);
	/** All that follows from the wards; or why they will not do. */
	const built = () => {
		const said: Told = [];
		// (Stairs too steep build up a ward, and that the next: until all of them lie as they will.)
		let ways = waysIn(site, idea, wards, own(2), said);
		for (let n = 0; n < 4 && typeof ways === "object" && ways.moved; n++)
			ways = waysIn(site, idea, wards, own(2), said);
		if (typeof ways === "string") return ways;
		const shape = shaped(site, idea, wards, ways, natural.water, moat);
		const { walls, towers } = walled(site, idea, wards, ways, shape, own(3));
		const { houses, keep } = housed(
			idea,
			wards,
			ways,
			shape,
			walls,
			towers,
			added,
			own(4),
			said,
		);
		let parts: Parts = {
			wards,
			walls,
			towers,
			houses,
			...(keep && { keep }),
		};
		let walk = walked(site.town, parts, ways, shape);
		/** What matters least gives way, one after another, where it bars the way. */
		const without = (why: string, fewer: Parts) => {
			const again = walked(site.town, fewer, ways, shape);
			if (again.faults.length >= walk.faults.length) return;
			said.push(why);
			[parts, walk] = [fewer, again];
		};
		if (walk.faults.length && houses.some((h) => h.kind === "barn"))
			without("no barns stand in the outer wards: they would bar the way", {
				...parts,
				houses: houses.filter((h) => h.kind !== "barn"),
			});
		// (Before that, though, there is a ward less.)
		if (walk.faults.length && wards.length === 1)
			without("only wings stand in its ward: there is no room for more", {
				...parts,
				houses: houses.filter((h) => h.off === 0 || h === keep),
			});
		if (walk.faults.length && wards.length === 1 && keep)
			without("it has no keep: it would bar the way", {
				wards,
				walls,
				towers: towers.filter((t) => t !== keep),
				houses: parts.houses.filter((h) => h !== keep),
			});
		return { ways, shape, parts, walk, said };
	};
	let all = built();
	while (
		wards.length > 1 &&
		(typeof all === "string" || all.walk.faults.length)
	) {
		wards.pop();
		told.push(
			`it has ${wards.length} wards, not ${wards.length + 1}: ${typeof all === "string" ? all : all.walk.faults[0]}`,
		);
		all = built();
	}
	if (typeof all === "string") throw new RangeError(`no castle: ${all}`);
	const { ways, shape, parts, walk, said } = all;
	const { route, faults } = walk;
	told.push(...new Set(said));
	// A well where all come by, and an engine where there is room to swing its arm.
	const { houses, towers } = parts;
	const inside = route.filter((p) => gap(p, placeOf(site.core)) < 150);
	const yard = wards[0]!.role === "motte" ? wards[1] : wards[0];
	const well = yard && openPlace(yard, { houses, towers, route: inside }, 2, 5);
	const engine =
		values.state === "used" && (age === "keep" || age === "concentric" || late)
			? wards
					.toReversed()
					.filter((w) => w.role !== "ring" && w.role !== "motte")
					.map((w) =>
						openPlace(
							w,
							{ houses, towers, route: inside, ...(well && { well }) },
							5.2,
							8,
						),
					)
					.find((v) => v)
			: undefined;
	const road = ways.road;
	const [end, before] = [road.at(-1)!, road.at(-6) ?? road[0]!];
	const long = gap(end.at, before.at) || 1;
	const town: Joint = {
		at: end.at,
		y: end.y,
		wide: 4,
		towards: [
			(end.at[0] - before.at[0]) / long,
			(end.at[1] - before.at[1]) / long,
		],
	};
	const edge = HALF - 14;
	return {
		values,
		seed,
		told,
		...parts,
		...(well && { well }),
		...(engine && { engine }),
		gates: ways.gates as readonly Gate[],
		spans: ways.spans as readonly Span[],
		...(ways.barbican && { barbican: ways.barbican }),
		road,
		route,
		town,
		water: shape.water,
		far: natural.far,
		/** Whether the walls are those of a yard thrown up with a line and a peg, or follow the land; and the rest of the idea. */
		idea,
		faults: [...faults, ...clashes(parts, ways)],
		features: featuresOf(parts, route),
		/** The ground at any place, as far out as one likes. */
		ground(x: number, z: number) {
			const off = Math.max(Math.abs(x), Math.abs(z));
			if (off >= HALF) return natural.height(x, z);
			const made = heightAt(shape.land, [x, z]);
			const t = smooth(edge, HALF, off);
			return t ? made + (natural.height(x, z) - made) * clamp(t) : made;
		},
		/** What one stands on there: that, or a bridge. */
		floor: (x: number, z: number) => floorAt(shape, ways.spans, [x, z]),
	};
}
export type Castle = ReturnType<typeof castle>;
