import { MathUtils, Vector3 } from "three";
import {
	createHorse,
	spotOf,
	type HorseAsked,
	type Bone,
	type Skinned,
} from "../../src/algorithms/horse";
import { pitched } from "../../src/algorithms/horse/motion/turn";
import { galloping } from "./run";
import { reshape, skeleton } from "./trace";
import { wrap } from "../gallop";
const ease = MathUtils.smoothstep;
const sq = (v: number) => v * v;
// Cross-sections measured in the standing pose. The hips must keep their width
// while the stifle swings towards the girth and the scapula slides over the ribs.
function relief(p: Vector3) {
	const { y, z } = p;
	const g = (a: number, b: number, c: number, d: number, k = 0) =>
		Math.exp(-sq((z - a + k * (y - b)) / c) - sq((y - b) / d));
	const hip = g(-0.574, 1.33, 0.277, 0.252, -0.21);
	const thigh = g(-0.482, 1.176, 0.128, 0.216, 0.71);
	const fold = g(-0.302, 1.205, 0.065, 0.177, 0.81);
	const barrel = g(0.019, 1.191, 0.363, 0.224);
	const blade = g(0.571, 1.283, 0.089, 0.285, 0.68);
	const chest = g(0.553, 1.114, 0.166, 0.177, -0.11);
	const triceps = g(0.419, 1.201, 0.093, 0.173, 0.13);
	const neck = g(0.819, 1.666, 0.098, 0.304, -0.87);
	const jugular = g(0.945, 1.637, 0.053, 0.262, -0.66);
	const rump = g(-0.79, 1.3, 0.142, 0.185);
	const cheek = g(1.335, 1.869, 0.078, 0.087);
	const mass =
		0.058 * hip +
		0.022 * thigh -
		0.016 * fold +
		0.011 * barrel +
		0.031 * blade +
		0.025 * chest +
		0.027 * triceps +
		0.021 * neck -
		0.009 * jugular +
		0.029 * rump +
		0.009 * cheek;
	const glint =
		0.54 * hip +
		0.32 * thigh -
		0.56 * fold +
		0.13 * barrel +
		0.84 * blade +
		0.38 * chest +
		0.26 * triceps +
		0.79 * neck -
		0.4 * jugular +
		0.18 * rump +
		0.7 * cheek;
	return { mass, glint };
}

/** The film gallop is calibrated to this skeleton. Markings and tack can vary independently. */
export function racehorse(
	colours: Pick<HorseAsked, "coat" | "tone" | "star" | "socks" | "leather">,
	seed: number,
) {
	const horse = createHorse(
		{
			breed: "thoroughbred",
			...colours,
			mane: "long",
			hair: 0.38,
			tack: "saddle",
		},
		seed,
		{ fine: 1.85, ridden: true },
	);
	const {
		skin,
		ears,
		eyes,
		lids,
		hair,
		cloth,
		leather,
		metal,
		bones,
		skeleton: rig,
	} = horse;
	const mount = horse.mount!;
	const p = new Vector3();
	const top = bones.findIndex((b) => b.name === "ribs");
	// When the carpus folds through a much greater angle than a canter,
	// blend the load along the shin rather than across its width.
	const anchors = new Map(bones.map(({ name }, n) => [name, n]));
	function flex(i: number, x: number, y: number, z: number) {
		const fore = z > 0,
			side = x > 0 ? "L" : "R";
		const mix = (a: Bone, b: Bone, t: number) => {
			skin.joints.set([anchors.get(a)!, anchors.get(b)!, 0, 0], 4 * i);
			skin.weights.set([1 - t, t, 0, 0], 4 * i);
		};
		const tip = fore ? "hoof" : "heel",
			end = fore ? "pastern" : "ankle",
			joint = fore ? "cannon" : "shank",
			upper = fore ? "forearm" : "tibia";
		const low = rig.spots[end][1],
			bend = rig.spots[joint][1];
		if (y < 0.182) mix(`${tip}${side}`, `${end}${side}`, ease(y, 0.093, 0.168));
		else if (y < 0.376)
			mix(
				`${end}${side}`,
				`${joint}${side}`,
				ease(y, low - 0.047, low + 0.055),
			);
		else if (y < 0.836)
			mix(
				`${joint}${side}`,
				`${upper}${side}`,
				ease(y, bend - 0.061, bend + 0.058),
			);
		else if (fore ? z > 0.235 : z < -0.186) {
			// The muscles along the back stay on the ribs as the larger joints swing.
			const fixed = ease(y, 1.003, 1.4);
			const holds = new Map<number, number>();
			const add = (bone: number, weight: number) =>
				holds.set(bone, (holds.get(bone) ?? 0) + weight);
			for (let k = 4 * i; k < 4 * i + 4; k++) {
				const n = skin.joints[k]!,
					name = bones[n]!.name,
					weight = skin.weights[k]!;
				const share = name.startsWith("tail")
					? 1
					: /^(tibia|femur|humerus|scapula|forearm)/.test(name)
						? fixed
						: 0;
				add(n, weight * (1 - share));
				add(0, weight * share);
			}
			const sorted = [...holds].sort((a, b) => b[1] - a[1]).slice(0, 4);
			const sum = sorted.reduce((s, p) => s + p[1], 0);
			for (let j = 0; j < 4; j++) {
				skin.joints[4 * i + j] = sorted[j]?.[0] ?? 0;
				skin.weights[4 * i + j] = (sorted[j]?.[1] ?? 0) / sum;
			}
		}
	}
	const fit = (mesh: Skinned) => {
		for (let i = 0; i < mesh.position.length / 3; i++) {
			p.fromArray(mesh.position, i * 3);
			const { x, y, z } = p;
			const name = bones[mesh.joints[i * 4]!]!.name;
			if (mesh === skin) {
				flex(i, x, y, z);
				const { mass, glint } = relief(p);
				p.x += Math.sign(x) * mass * ease(Math.abs(x), 0, 0.161);
				if (z < -0.49) {
					// Carry the underside of the dock into the rounded contour of the haunch.
					p.z +=
						0.13 *
						ease(-z, 0.705, 0.98) *
						(1 - ease(Math.abs(x), 0.012, 0.112)) *
						(1 - ease(y, 1.205, 1.476));
					p.y += 0.041 * ease(y, 1.24, 1.61) * ease(-z, 0.49, 0.71);
				}
				const pigment = mesh.extra.painted!.data;
				for (let j = 3 * i; j < 3 * i + 3; j++)
					pigment[j]! *= 1 + glint * 0.085;
			}
			// The pad and saddle stay on the barrel as the shoulder and thigh come past them.
			if (mesh === cloth || (mesh === leather && name !== "head")) {
				const lift = ease(y, 1.24, 1.55);
				p.x *= 1 + (mesh === cloth ? 0.135 : 0.171) * (1 - 0.82 * lift);
				p.y += 0.011 * lift;
				// Soften the two raised ends of the seat.
				if (mesh === leather && p.y > 1.594) p.y = 1.594 + 0.47 * (p.y - 1.594);
				mesh.joints[4 * i] = top;
				mesh.weights.set([1, 0, 0, 0], 4 * i);
			}
			if (mesh === hair[0]) {
				const along = mesh.extra.along!.data[i]!;
				p.z -= (0.13 + 0.13 * mesh.extra.shade!.data[i]!) * along ** 1.65;
				p.x -= 0.01 * along;
			}
			if (mesh === eyes || mesh === lids) {
				const [a, b, c] = horse.eye.at;
				p.set(
					Math.sign(x) * (a + 0.003 + (Math.abs(x) - a) * 1.08),
					b + (y - b) * 1.08,
					c + (z - c) * 1.1,
				);
			}
			const tail = mesh !== skin && name.startsWith("tail");
			mesh.position.set(reshape(p.x, p.y, p.z, tail), 3 * i);
		}
	};
	for (const mesh of [
		skin,
		ears,
		eyes,
		lids,
		...hair,
		cloth!,
		leather!,
		metal!,
	])
		fit(mesh);
	for (const part of ["seat", "left", "right"] as const)
		mount[part] = reshape(...mount[part]);
	mount.seat = [0, mount.seat[1] + 0.011, mount.seat[2]];
	// Flatten the bearing surface of the horn, and keep it rigid while the fetlock flexes.
	for (let i = 0; i < skin.position.length / 3; i++) {
		const y = skin.position[i * 3 + 1]!;
		if (y < 0) skin.position[i * 3 + 1] = 0;
	}
	skeleton(rig);
	for (const key of ["ear", "lid", "eye", "forelock", "jaw"] as const)
		rig.spots = { ...rig.spots, [key]: reshape(...rig.spots[key]) };
	for (const bone of bones) bone.at = spotOf(rig, bone.name);
	const run = galloping(horse);
	return {
		horse,
		run(f: number) {
			const pose = run(wrap(f));
			const phi = (f * 2 * Math.PI) / 11;
			for (const k of [1, 2, 3, 4] as const)
				pose.turns[`mane${k}`] = pitched(
					0.075 + 0.125 * Math.sin(phi * 2 + k * 1.7),
				);
			pose.turns.earR = pitched(-0.11 + 0.1 * Math.sin(phi));
			pose.turns.earL = pitched(-0.13 + 0.08 * Math.sin(phi - 0.7));
			return pose;
		},
	};
}
