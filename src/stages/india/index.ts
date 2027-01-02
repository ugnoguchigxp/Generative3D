import type { Site } from "../../algorithms/india";
import { createLaboratory } from "./laboratory";
import { createOutdoorStage } from "./outdoors";
export { views, sets, walkingView } from "./plan";

/** Keep the shooting API independent of how the previews are distributed. */
export function createIndiaStage(site: Site, seed = 41) {
	return site === "laboratory"
		? createLaboratory(seed)
		: createOutdoorStage(site, seed);
}
