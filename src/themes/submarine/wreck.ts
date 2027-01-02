import {
	wreckPlan,
	type Damage,
	type WreckHull,
	type Placement,
	type Reach,
} from "../../algorithms/boat/wreck";
import type { Context } from "./sight-kit";

/** A ship's +Z, +Y, -X become the sight's +X, +Y, +Z. Pitch about +X therefore changes sign. */
export function layWreck(
	c: Context,
	hull: WreckHull,
	damage: Damage,
	place: (piece: Reach) => Placement,
	draw: (piece: Reach) => void,
) {
	// The old scene consumes its seed between the two placements. Keep that order.
	c.build.wreck = wreckPlan(hull, damage, (piece) => {
		const frame = place(piece);
		const {
			at: [x, y, z],
			pivot,
			yaw,
			roll,
			pitch,
		} = frame;
		c.out.within([z, y, -x], [yaw, roll, -pitch], () => {
			if (pivot) c.out.within([-pivot, 0, 0], [0, 0, 0], () => draw(piece));
			else draw(piece);
		});
		return frame;
	});
}
