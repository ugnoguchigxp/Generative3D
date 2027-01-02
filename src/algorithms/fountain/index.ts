import { seeded } from "../limits";
import { bowls, spring } from "./bowls";
import { spray, wall, steps, trevi } from "./square";
import { workshop } from "./stone";
import { settings } from "./types";

export { styles, fountainValues, type Style } from "./types";
export function fountainPlan(
	asked: Readonly<Record<string, unknown>> = {},
	seed = 41,
) {
	seeded(seed);
	const sizes = settings(asked);
	const w = workshop(seed, sizes.material);
	switch (sizes.style) {
		case "bethesda":
		case "tiered":
		case "buckingham":
			bowls(w, sizes);
			break;
		case "spring":
			spring(w, sizes);
			break;
		case "wall":
			wall(w, sizes);
			break;
		case "steps":
			steps(w, sizes);
			break;
		case "trevi":
			trevi(w, sizes);
			break;
		default:
			spray(w, sizes);
	}
	return { ...w, values: sizes };
}
export type Fountain = ReturnType<typeof fountainPlan>;
