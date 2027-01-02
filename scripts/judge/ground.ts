import { madeOf, type Registered, type Work } from "../../src/play";
import { known } from "../../src/play/registered";
import { highAt } from "../../src/stages/rooms/set/plan";
import type { Acting } from "./rules";

/** How high the ground of a stage of a work is, with the platforms that the work has put on it. `stages`: with those of its own. */
export function groundOf(
	work: Work,
	stage: string,
	stages: Registered["stages"],
	groundAt: Acting["groundAt"],
): (x: number, z: number) => number {
	const { like, values } = madeOf(work, stage);
	const { levels = [] } = known(stages, stage, "stage").made ?? {};
	return (x, z) => groundAt(like, x, z, values) + highAt(levels, [x, z]);
}
