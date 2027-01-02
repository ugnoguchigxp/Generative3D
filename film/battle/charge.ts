import { smooth } from "../../src/algorithms/vector";
import { between } from "../../src/acting/keys";
import { Bones } from "../../src/acting/turns";
import type { Built } from "../../src/acting/built";
import { trajectory } from "../animation";
import type { Action, Order } from "./drill";

// The last right heel strike of the run becomes the support for the left lunge.
// Arrest the body's momentum after the shield meets the weapon.
const thrust = trajectory([
	[-0.39, -0.406, 2.14],
	[-0.12, 0.074, 0.92],
	[0, 0.161, 0.79],
	[0.107, 0.208, 0],
	[0.245, 0.125, -0.42],
]);
const receive = trajectory([
	[-0.39, -0.406, 2.12],
	[-0.14, -0.085, 0.68],
	[0, 0.024, 0.52],
	[0.038, 0.033, 0],
	[0.18, -0.13, -0.36],
]);
export function lastStep(beat: NonNullable<Action["charge"]>) {
	const { d, attacking } = beat;
	return {
		forward: (attacking ? thrust : receive)(d),
		amount: 1 - smooth(0.1, attacking ? 0.245 : 0.18, d),
		swing: smooth(-0.39, attacking ? -0.12 : -0.18, d),
	};
}
export function approach(
	o: Order,
	beat: NonNullable<Action["charge"]>,
	built: Built,
) {
	const [from, metres] = o.charge!;
	const { d, until } = beat;
	const elapsed = Math.max(0, until + d - from);
	const ramp = 0.32;
	// At the right heel strike the run clip places the hips 18 mm in
	// front of its root. Transfer that offset to the planted stance.
	const lead = 0.018 - thrust(-0.39);
	const pace = (metres - lead) / (until - from - 0.39 - ramp / 2);
	const distance =
		pace *
		(elapsed < ramp ? (elapsed * elapsed) / (2 * ramp) : elapsed - ramp / 2);
	const left = Math.max(0, metres - distance);
	const plant = smooth(-0.53, -0.39, d);
	const running = smooth(0, 0.28, elapsed) * (1 - plant);
	return {
		plant,
		running,
		x: o.at[0] + o.facing * (metres - left * (1 - plant)),
		blend(stance: Bones) {
			if (!running) return stance;
			const gait = built.run;
			const phase = 0.5 * gait.seconds + (lead - left) / gait.speed;
			const step = new Bones(built, gait.at(phase));
			step.hips.z -= left * plant;
			if (plant > 0) stance.hips.z = step.hips.z;
			return between(built, stance, step, running, { legs: 0 });
		},
	};
}
