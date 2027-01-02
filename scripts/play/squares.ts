/** The stages out of doors, on whose open ground a work can put things together as in a room. */
import { mended } from "../../src/algorithms/values";
import { grounds, openGrounds } from "../../src/stages/grounds/presets";
import { plansByName } from "../../src/stages/plans";
import { setOn } from "../../src/stages/rooms/set/plan";

export const squares = plansByName(
	Object.keys(grounds) as (keyof typeof grounds)[],
	(name) => {
		const plan = grounds[name];
		const sites = openGrounds[name];
		if (!sites) return plan;
		return {
			...plan,
			with: (given, set, props) => {
				const asked = mended(plan.values!, given);
				return {
					...setOn(sites, asked, set, props),
					version: plan.version,
				};
			},
		};
	},
);
