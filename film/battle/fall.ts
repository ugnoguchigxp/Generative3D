import { type Group, Mesh, Vector3 } from "three";
import { smooth } from "../../src/algorithms/vector";
import type { Built } from "../../src/acting/built";
import { lowest, between, cleared, key } from "../../src/acting/keys";
import { hangs, lain, type Lain } from "../../src/acting/lying";
import { about, Bones, X, Y, Z } from "../../src/acting/turns";
import type { Order } from "./drill";

const ground = () => 0;
export const releaseAt = 0.19;

// A knee catches the first fall. A shoulder takes the second. Use the standard
// prone action for the third so it still reaches out and catches itself.
export function topple(built: Built, style: Order["collapse"]) {
	const turning = style === "twist";
	const pose = (at: number, how: Lain, yaw: number) =>
		key(at, () => {
			const bones = new Bones(built, built.idle.at(0));
			const side = smooth(33, 71, Math.abs(how.roll ?? 0));
			hangs(bones, "right", {
				fore: 57 + side * 33,
				bend: 33 - side * 7,
				out: 16 - 39 * side,
			});
			hangs(bones, "left", {
				fore: 58 + side * 4,
				bend: 38 + side * 21,
				out: 22 - 67 * side,
			});

			lain(bones, built, how, ground);
			if (side === 1) {
				// Let the head settle onto the lower shoulder.
				bones.add("neck", about(Z, 34));
				bones.add("spine_3", about(Z, 21));
			}
			bones.add("hips", about(Y, yaw));
			if (side === 1) {
				hangs(bones, "left", { fore: 46, bend: 10, out: -33 });
				hangs(bones, "right", { fore: 86, bend: 0, out: 10 });
				bones.hips.y -= lowest(bones, built, ground);
			}
			return bones;
		});
	const keys = turning
		? [
				pose(
					0.24,
					{
						hips: { ahead: -0.21, high: 0.78 * built.leg, aside: -0.11 },
						pitch: -22,
						roll: -19,
						bend: 24,
						looks: 32,
						legs: {
							left: { thigh: 53, shin: 4, toes: -6 },
							right: { thigh: 14, shin: -47, toes: 34 },
						},
					},
					24,
				),
				pose(
					0.47,
					{
						hips: { ahead: -0.43, high: 0.37 * built.leg, aside: -0.23 },
						pitch: -22,
						roll: -48,
						bend: 22,
						head: 17,
						legs: {
							left: { thigh: 71, shin: 12, toes: -27 },
							right: { thigh: 46, shin: -44, toes: 30 },
						},
					},
					-4,
				),
				pose(
					0.66,
					{
						hips: { ahead: -0.55, aside: -0.33 },
						pitch: -15,
						roll: -75,
						bend: 13,
						head: 14,
						looks: 28,
						legs: {
							left: { thigh: 44, shin: -3, toes: -9, out: -21 },
							right: { thigh: 17, shin: -28, toes: 31, out: -6 },
						},
					},
					-15,
				),
				pose(
					0.85,
					{
						hips: { ahead: -0.58, aside: -0.38 },
						pitch: -7,
						roll: -75,
						bend: 14,
						head: 8,
						looks: 19,
						legs: {
							left: { thigh: 38, shin: -18, toes: 5, out: -21 },
							right: { thigh: 9, shin: -38, toes: 37, out: -6 },
						},
					},
					-16,
				),
			]
		: [
				pose(
					0.265,
					{
						hips: { ahead: -0.21, high: 0.75 * built.leg, aside: -0.034 },
						pitch: 8,
						roll: -6,
						bend: 21,
						head: -6,
						legs: {
							left: { thigh: 60, shin: 0, toes: 0 },
							right: { thigh: 25, shin: -56, toes: 49 },
						},
					},
					-8,
				),
				pose(
					0.475,
					{
						hips: { ahead: -0.19, aside: -0.088 },
						pitch: 16,
						roll: -9,
						bend: 25,
						head: 8,
						legs: {
							left: { thigh: 74, shin: -13, toes: 4 },
							right: { thigh: 8, shin: -90, toes: 88 },
						},
					},
					-13,
				),
				pose(
					0.66,
					{
						hips: { ahead: -0.31, aside: -0.21 },
						pitch: 22,
						roll: -42,
						bend: 27,
						head: 11,
						looks: 23,
						legs: {
							left: { thigh: 73, shin: -33, toes: 31 },
							right: { thigh: 28, shin: -89, toes: 86 },
						},
					},
					-23,
				),
				pose(
					0.86,
					{
						hips: { ahead: -0.42, aside: -0.29 },
						pitch: 16,
						roll: -75,
						bend: 19,
						head: 15,
						looks: 33,
						legs: {
							left: { thigh: 47, shin: -62, toes: 62, out: -21 },
							right: { thigh: 23, shin: -90, toes: 92, out: -6 },
						},
					},
					-50,
				),
				pose(
					1.04,
					{
						hips: { ahead: -0.46, aside: -0.32 },
						pitch: 19,
						roll: -75,
						bend: 12,
						head: 6,
						looks: 28,
						legs: {
							left: { thigh: 42, shin: -71, toes: 66, out: -21 },
							right: { thigh: 15, shin: -86, toes: 89, out: -6 },
						},
					},
					-58,
				),
			];
	return (now: Bones, down: number) => {
		if (down <= 0 || style === "forward") return now;
		const at = cleared(built, keys, down, ground);
		return between(built, now, at, smooth(0.042, keys[0]!.at, down), {
			legs: 0,
		});
	};
}

// The release frame is sampled once. Integrate from it even on a backwards seek.
// Rest a prop on the actual lowest vertex of its final orientation.
export function drop(group: Group, facing: number, shield: boolean) {
	const origin = group.position.clone(),
		initial = group.quaternion.clone();
	const flat = about(Y, facing * (shield ? 52 : 71)).multiply(
		about(shield ? X : Z, shield ? -90 : 90),
	);
	let bottom = Infinity;
	const point = new Vector3();
	group.updateMatrixWorld(true);
	const local = group.matrixWorld.clone().invert();
	group.traverse((obj) => {
		if (!(obj instanceof Mesh)) return;
		const pos = obj.geometry.attributes.position;
		const frame = local.clone().multiply(obj.matrixWorld);
		for (let i = 0; i < pos.count; i++)
			bottom = Math.min(
				bottom,
				point
					.fromBufferAttribute(pos, i)
					.applyMatrix4(frame)
					.applyQuaternion(flat).y,
			);
	});
	const floor = 0.008 - bottom;
	const lift = shield ? 0.31 : 0.77;
	const flight =
		(lift + Math.sqrt(lift * lift + 19.62 * Math.max(0, origin.y - floor))) /
		9.81;
	const slide = new Vector3(
		shield ? -0.64 : -1.67,
		0,
		shield ? -1.06 : 1.82,
	).multiplyScalar(facing);
	return (time: number) => {
		const t = time - releaseAt;
		if (t < 0) return;
		const bounce = Math.max(0, t - flight);
		const glide = Math.min(t, flight) + 0.13 * (1 - Math.exp(-bounce * 8));
		group.position.copy(origin).addScaledVector(slide, glide);
		group.position.y =
			t < flight
				? origin.y + lift * t - 4.905 * t * t
				: floor + 4.905 * bounce * Math.max(0, 0.16 - bounce);
		group.quaternion.copy(initial).slerp(flat, smooth(0, flight * 0.94, t));
		group.updateMatrixWorld(true);
	};
}
