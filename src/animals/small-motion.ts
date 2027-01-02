import type { MadeAnimal } from "./animal";
import type { AnimalMotion } from "./motion";
import { smooth } from "./paint-math";
import type { BoneRots } from "./pose";
import { BONE_INDEX as B, rotateBoneChain } from "./rig";
import { legs, plant } from "./support";

export const smallMotions = ["hop", "rear"] as const;
type Action = (typeof smallMotions)[number];

/** A stationary jump and a lookout pose. Lift the body about the pelvis,
 * solving the planted legs in world space. Feet tuck only after release. */
export function smallMotion(a: MadeAnimal, name: Action): AnimalMotion<Action> {
	const { rest, shoulderHeight: h, settled: s } = a;
	const rabbit = s.species === "rabbit",
		mouse = s.species === "mouse";
	const rear = name === "rear";
	const rise = rabbit ? 0.821 : mouse ? 0.469 : 0.676;
	const flight = Math.sqrt((8 * h * rise) / 9.81);
	const seconds = rear ? (mouse ? 1.73 : 2.38) : flight / 0.386;
	return {
		name,
		seconds,
		speed: 0,
		at(second) {
			const t = second / seconds - Math.floor(second / seconds);
			const arch = rear ? smooth(0.028, 0.263, t) * smooth(0.973, 0.697, t) : 0;
			const u = Math.min(1, Math.max(0, (t - 0.268) / 0.386));
			const arc = rear ? 0 : 4 * u * (1 - u);
			const spring = rear
				? 0
				: smooth(0.001, 0.139, t) * smooth(0.268, 0.139, t) +
					smooth(0.654, 0.752, t) * smooth(0.989, 0.752, t);
			const tuck = rear ? 0 : Math.sin(Math.PI * u) ** 2;
			const lift = rear ? 0 : smooth(0.166, 0.334, t) * smooth(0.628, 0.463, t);
			const crouch = rear
				? arch * (mouse ? 0.142 : rabbit ? 0.263 : 0.273)
				: spring * (mouse ? 0.082 : 0.142);
			const pitch = rear ? -(rabbit ? 1.253 : 1.352) * arch : 0;
			const nod = rear ? Math.sin(4 * Math.PI * t) * arch : 0;
			const tip = rear ? 0 : 0.243 * (2 * u - 1) * arc;
			const rotations: BoneRots = {
				[B.pelvis]: [pitch, 0, 0],
				[B.spine1]: [0.044 * arch, 0, 0],
				[B.spine2]: [0.11 * arch + tip * 0.478, 0, 0],
				[B.spine3]: [-0.153 * arch + tip * 0.522, 0, 0],
				[B.neck1]: [-0.323 * pitch - 0.098 * lift, 0, 0],
				[B.neck2]: [-0.243 * pitch + 0.071 * spring, 0, 0],
				[B.head]: [
					-0.431 * pitch + 0.083 * nod - 0.099 * spring,
					-0.223 * nod,
					0.072 * nod,
				],
				[B.tail1]: [
					-pitch +
						(mouse ? 0.178 : rabbit ? 0.187 : -0.152) * arch -
						0.121 * arc,
					0.117 * nod,
					0,
				],
				[B.tail2]: [0.193 * tuck, -0.189 * nod, 0],
				[B.ear_l_1]: [-0.427 * lift + 0.153 * nod, 0, -0.095 * arch],
				[B.ear_r_1]: [-0.476 * lift - 0.091 * nod, 0, 0.095 * arch],
			};
			const fk = rotateBoneChain(rest, rotations).positions;
			for (const { joint: j, front } of legs) {
				const left = j === B.upper_arm_l;
				const idx = 3 * j,
					ankle = idx + 6;
				const distal = Math.atan2(
					rest.head[ankle + 2]! - rest.tail[ankle + 2]!,
					rest.head[ankle + 1]! - rest.tail[ankle + 1]!,
				);
				const parent = front ? pitch + 0.001 * arch + tip : pitch;
				// Front paws leave first. The hind paws remain tucked for the
				// first instant of landing, then take the body's weight.
				const landing = rear
					? 0
					: smooth(0.561, 0.648, t) * smooth(0.763, 0.648, t);
				const wrist = front
					? 0.222 * lift + 0.062 * tuck
					: 0.209 * tuck + 0.139 * landing;
				const shift = front ? 0.088 * lift + 0.026 * tuck : -0.131 * tuck;
				const reach = rest.head[ankle + 2]! - fk[idx + 2]! + shift * h;
				const drop =
					fk[idx + 1]! - rest.head[ankle + 1]! - (crouch + wrist) * h;
				plant(rest, rotations, j, front, parent, distal, reach, drop);
				if (front && rear) {
					// Fold the wrists inward under the chin, keeping the forearms apart.
					const pose = rabbit
						? [0.816, -1.109, 1.369, 0.967]
						: [0.668, -1.273, 1.474, 1.012];
					for (let i = 0; i < 4; i++) {
						const r = rotations[j + i]!;
						r[0] += (pose[i]! - r[0]) * smooth(0, 0.775, arch);
						if (i === 1) r[2] = (left ? -0.452 : 0.452) * arch;
					}
				}
			}
			return { rotations, rootOffsetY: h * (rise * arc - crouch) };
		},
	};
}
