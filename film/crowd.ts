/** Extras for a shot. Add the group's object, pose each member by index, dispose when finished. */
import { type Extra, makeCrowd } from "../src/crowd";
import { steed } from "../src/crowd/steed";
import { type GaitName, paced } from "../src/algorithms/horse/motion";
import { people } from "./people";
export type { Extra };
let model: ReturnType<typeof people> | undefined;
export async function crowd(extras: readonly Extra[]) {
	return makeCrowd(await (model ??= people()), extras);
}

/** Duration and metres travelled for a crowd horse, including starting and stopping. */
export function horsePace(gait: GaitName, total: number) {
	return paced(gait, total, steed.measures.high);
}
