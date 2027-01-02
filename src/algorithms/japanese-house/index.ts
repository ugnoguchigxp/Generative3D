import { builder } from "../edo/build";
import { built, frame } from "../house/pieces";
import { temple } from "./temple";
import { magistracy } from "./magistracy";
import { teaHouse } from "./tea";
import { audienceHall } from "./hiroma";
import { houseFrame, shutters } from "./joinery";
import { furnish } from "./life";
import { landscape, yard } from "./outside";
import { layout, views, type HomeValues, type Site } from "./plan";

/** Metres. From the street at +Z through the house to the garden at -Z. */
export function japaneseHouse(asked: Partial<HomeValues>, seed: number) {
	const p = layout(asked, seed);
	const site: Site = {
		p,
		ornaments: [],
		bushes: [],
		blocks: [],
		floors: [],
		items: [],
	};
	const house = built(),
		grounds = built();
	const b = builder(house, frame([0, 0, 0]));
	if (p.tea || p.audience || p.temple || p.office) {
		const make = p.temple
			? temple
			: p.office
				? magistracy
				: p.tea
					? teaHouse
					: audienceHall;
		return { site, house, grounds, ...make(site, b, builder(grounds, b.f)) };
	}
	houseFrame(b, site);
	furnish(b, site);
	yard(site, b);
	landscape(site, builder(grounds, b.f));
	return { site, house, grounds, panels: shutters(p), views: views(p) };
}
