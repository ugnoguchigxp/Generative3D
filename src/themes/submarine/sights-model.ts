import { Matrix4, Vector3 } from "three";
import { wrecked } from "../../algorithms/boat/shaped";
import { centreBreak, wreckPoses } from "../../algorithms/boat/wreck";
import { planOf, type Vessel } from "./fleet";
import {
	between,
	dwellers,
	frameOf,
	iron,
	wood,
	type Context,
} from "./sight-kit";
import { wreckFish } from "./sights-warship";

/** The detailed shell, placed once. Use its turned bounds for the floor and actual upward
 * triangles for growth. The box never goes into the batch of instanced silhouettes. */
export function modelWreck(c: Context, kind: Vessel) {
	const { sight, build, out, next, floor } = c;
	const pose = wreckPoses[sight.pose]!;
	const plan = planOf(kind, sight.seed);
	const sunk = wrecked(plan, pose === "broken" ? centreBreak : { pose });
	const { length, beam, depth, material } = sunk.record.hull;
	build.wreck = sunk.record;
	const timber = material === "wood";
	const finish = timber
		? { colour: wood, rot: 0.82 }
		: { colour: iron, rust: 0.79 };
	const { at, yaw } = frameOf(sight);
	const frame = new Matrix4().makeRotationY(yaw).setPosition(...at);
	// Look into the deck when the vessel lies on its side.
	const turn = pose === "side" ? sight.side : 1;
	const burial = floor(0, 0) - 0.38;
	for (const section of sunk.sections) {
		const local = new Matrix4()
			.makeRotationY((turn * Math.PI) / 2)
			.multiply(new Matrix4().makeTranslation(...section.at))
			.multiply(new Matrix4().makeRotationZ(section.roll));
		local.elements[13]! += burial;
		const min = new Vector3(Infinity, Infinity, Infinity),
			max = min.clone().negate(),
			p = new Vector3();
		for (const piece of section.pieces) {
			const xyz = piece.surface.position;
			const transform = local
				.clone()
				.multiply(new Matrix4().makeTranslation(...piece.at));
			for (let i = 0; i < xyz.length; i += 3) {
				p.fromArray(xyz, i).applyMatrix4(transform);
				min.min(p);
				max.max(p);
			}
		}
		const size = max.clone().sub(min),
			centre = min.clone().lerp(max, 0.5);
		out.put(
			section.side < 0 ? "hullAft" : section.side > 0 ? "hullFore" : "hull",
			[centre.x, min.y, centre.z],
			[size.x, size.y, size.z],
			finish,
		);
		out.list.at(-1)!.vessel = { section, world: frame.clone().multiply(local) };
	}
	// Fallen plates and timbers on the sand. The same encrusting pass covers these and the hull.
	const n = 24 + Math.floor(next() * 15);
	for (let i = 0; i < n; i++) {
		const x = (next() - 0.5) * length,
			z = (i % 2 ? 1 : -1) * (beam * 0.51 + between(next, 1, 6));
		const h = between(next, 0.26, 0.73);
		out.put(
			"box",
			[x, floor(x, z) - 0.11, z],
			[between(next, 1.65, 4.2), h, timber ? 0.41 : between(next, 0.63, 1.9)],
			{
				...finish,
				turn: [next() * Math.PI, (next() - 0.5) * 0.12, (next() - 0.5) * 0.12],
			},
		);
	}
	if (!timber) wreckFish(c, length, beam, depth);
	else {
		const side = -sight.side;
		dwellers(c, 140, 14, {
			open: [0, depth + 5, side * beam * 0.34],
			among: [-length * 0.2, depth * 0.55, side * (beam * 0.5 + 4)],
			foot: [length * 0.15, 1.45, side * (beam * 0.5 + 4)],
			lights: [0, depth + 2, side * beam * 0.52],
		});
	}
}
