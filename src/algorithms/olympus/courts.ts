/** The ground about each hall: its walls, its garden, and the sign by which one knows whose house it is. */
import { forge } from "./forge";
import { lower } from "./lower";
import { upper } from "./upper";
import { type Court } from "./grounds";
import { hallFrame } from "./houses";
import { type HouseName, type Plan } from "./plan";
import { type Yard } from "./yard";

const makers: Record<HouseName, (it: Court) => void> = {
	...upper,
	...lower,
	hephaestus: (it) => forge(it.yard, it.f, it),
};
export function court(
	yard: Yard,
	plan: Plan,
	name: HouseName,
	seed: number,
	ruin: number,
) {
	makers[name]({ yard, plan, name, f: hallFrame(plan, name), seed, ruin });
}
