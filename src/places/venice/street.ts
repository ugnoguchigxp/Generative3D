import { Vector3 } from "three";
import { batches, type Place } from "../../algorithms/venice";
import type { Section } from "../../algorithms/venice/sections";
import { builtGeometry } from "../../parts/grounds/shape";

export type Placement = { x: number; y: number; z: number; turn: number };

/** Both cameras see the same canal. Each yield gives the shore or one house. */
export function street(t: Section, placement: Placement, distant = false) {
	const items: Place[] = [],
		lights: Vector3[] = [];
	function* build() {
		const { x, y, z, turn } = placement;
		const lots = distant
			? t.lots
					.filter((a) => Math.abs(a.x0 + a.x1) < 65)
					.map((a) => ({ ...a, near: false }))
			: t.lots;
		for (const b of batches({ ...t, lots })) {
			if (!distant) {
				items.push(...b.props);
				for (const [u, h, v] of b.lights)
					lights.push(
						new Vector3(
							x + Math.cos(turn) * u + Math.sin(turn) * v,
							y + h,
							z - Math.sin(turn) * u + Math.cos(turn) * v,
						),
					);
			}
			yield builtGeometry([{ shape: b.shape, ...placement }]);
		}
	}
	return { items, lights, build };
}
