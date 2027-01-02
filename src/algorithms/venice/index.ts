import { building } from "./buildings";
import type { DistrictPlan } from "./plan";
import { waterfront } from "./waterfront";
export * from "./plan";
export type { Model, Place } from "./kit";

export function* batches(t: DistrictPlan) {
	yield waterfront(t);
	for (const lot of t.lots) yield building(t, lot);
}
