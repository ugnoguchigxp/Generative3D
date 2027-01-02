/** A hall for sports (../../algorithms/gym) for three.js. */
import type { Gym, Layer } from "../../algorithms/gym";
import { within } from "../../algorithms/stadium/ring";
import { seatedModel, type SeatedModel } from "../venues/seated";

export type GymModel = SeatedModel<Layer>;
/** `own`: with the things that stand in it among its `many` (./standing.ts). */
export function gymModel(own: Gym, how: { lamps?: boolean } = {}): GymModel {
	const { outer, roof } = own.plan.hall;
	const model = seatedModel(own, {
		...how,
		// (It is closed: the day within is what comes in at the windows, and that is reckoned as the sky's.)
		flat: ["floor", "sport", "outside", "roof", "walls"],
		inside: ({ x, y, z }) => y < roof.top && within(outer, [x, z]),
		day: [1.9, 1.9],
	});
	model.light(1, 0.5);
	return model;
}
