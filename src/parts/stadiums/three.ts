/** A ground (../../algorithms/stadium) for three.js. */
import type { Layer, Stadium } from "../../algorithms/stadium";
import {
	type GivenThings,
	seatedModel,
	type SeatedModel,
} from "../venues/seated";

export { type GivenThings, NEAR } from "../venues/seated";
export type StadiumModel = SeatedModel<Layer>;
export function stadiumModel(
	own: Stadium,
	how: { lamps?: boolean; things?: GivenThings } = {},
): StadiumModel {
	const { dome } = own.plan.roof;
	const model = seatedModel(own, {
		...how,
		// (The sheet of a dome lets the day through.)
		flat: ["field", "outside", "shell", ...(dome ? (["roof"] as const) : [])],
	});
	model.light(1, dome ? 0.6 : 0);
	return model;
}
