import type { europeanStreet } from "../../src/places/town/european";
import { gates, portico, type Site } from "../../src/algorithms/european-town";
import { lotsOf } from "../../src/algorithms/european-town/lots";
import type { Way } from "../../src/parts/walking/way";
import { cityWay } from "../../src/themes/walk/way";

/** The guide and the actual walk look at the same gate or tower. */
export function europeanWay(road: ReturnType<typeof europeanStreet>): Way {
	const usual = cityWay(road);
	let previous: Site | undefined;
	let sights: { s: number; point: readonly [number, number, number] }[] = [];
	const { town } = road;
	return {
		...usual,
		turn: 0.55,
		slowAt(s) {
			for (const site of town.range(s, s + 12))
				if (
					site.bend ||
					portico(site) ||
					gates(site).some((g) => g.roof && Math.abs(s + 5 - g.s) < 10)
				)
					return 0.74;
			return 1;
		},
		liftAt(s) {
			const site = town.siteAt(s);
			if (portico(site)) return 0.125;
			return site.district === "square" ? 0.15 : 0.095;
		},
		sightAt(s) {
			const site = town.siteAt(s);
			if (site !== previous) {
				previous = site;
				sights = [];
				const c = Math.cos(site.heading),
					sn = Math.sin(site.heading);
				for (const l of lotsOf(site).lots) {
					const court =
						site.district === "court" && l.role === "gate" && Math.abs(l.z) > 2;
					if (!court && !l.tower) continue;
					sights.push({
						s: site.from + l.x,
						point: [
							site.x + c * l.x - sn * l.z,
							site.y + l.y + (court ? 2.4 : l.floors * l.level + 5),
							site.z + sn * l.x + c * l.z,
						],
					});
				}
			}
			return sights.find((a) => a.s - s < 38 && a.s - s > 2)?.point;
		},
	};
}
