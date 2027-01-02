import type { EuropeanTown, Site } from "../../src/algorithms/european-town";
import { lotsOf, type Lot } from "../../src/algorithms/european-town/lots";

/** A station on the axis of a real entrance. A side court faces out towards the road,
 * whereas the plaza fronts face in. Look back before reaching the opposite wall. */
function station(site: Site, lot: Lot, stage: number) {
	const court = lot.id.endsWith("/court");
	const through = site.district === "court" && !court;
	const across = Math.abs(Math.sin(lot.turn)) > 0.9;
	const d = (
		court
			? [Math.abs(lot.z), -lot.depth / 2, -9, -10]
			: [-lot.depth - (through ? 3 : across ? 0 : 2), -lot.depth / 2, 5.5, 6.5]
	)[stage]!;
	const x = lot.x + d * Math.sin(lot.turn);
	const aside = lot.z + d * Math.cos(lot.turn);
	return {
		s: site.from + Math.max(0.01, Math.min(site.to - site.from - 0.01, x)),
		aside,
		yaw:
			Math.PI / 2 -
			lot.turn +
			(court ? Math.PI : 0) +
			(stage === 3 ? Math.PI : 0),
		pitch: stage === 1 ? 0.26 : 0.1,
	};
}
export function entrances(town: EuropeanTown) {
	const result = new Map<
		string,
		{ name: string; at: (stage: number) => ReturnType<typeof station> }
	>();
	const sites = town.range(0, town.boundary(1) - 0.01);
	for (const site of sites) {
		let number = 0;
		for (const lot of lotsOf(site).lots) {
			if (lot.role !== "gate" && lot.role !== "gap") continue;
			const where = site.district === "square" ? "広場" : "中庭";
			result.set(lot.id, {
				name:
					where +
					" " +
					++number +
					(lot.role === "gap" ? "・空の見える道" : "・門"),
				at: (stage) => station(site, lot, stage),
			});
		}
	}
	return result;
}
