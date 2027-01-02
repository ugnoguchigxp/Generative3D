import type { District } from "../../algorithms/european-town";
import { drawEurope } from "../../parts/european-town/three";
import { townOf } from "./european";
import type { TownView } from "./scene";

export const europeanView: TownView<District> = {
	create(renderer, heaven, road) {
		const view = drawEurope(renderer, heaven, townOf(road));
		return {
			...view,
			along(next) {
				view.change(townOf(next));
			},
		};
	},
	fov: () => 56,
	finish: {
		knee: 0.63,
		peak: 1.23,
		halvings: 4,
		glow: 0.61,
		veil: 0.044,
		shade: { strength: 0.73, wide: 0.72, reach: 70 },
		steady: true,
	},
};
