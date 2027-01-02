import { ridgeFaces } from "../../src/algorithms/farmland";
import { shapeOf } from "./surface";

/** Worked soil with rounded shoulders and ends that taper down to the bed. */
export function furrowSurface(
	centres: readonly number[],
	size: { wide: number; high: number },
	deep: number,
	tails?: readonly [number, number],
) {
	return shapeOf(ridgeFaces(centres, size, deep, tails));
}
