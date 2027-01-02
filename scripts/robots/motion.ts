import { type Group, Vector3 } from "three";
import { within } from "../../src/algorithms/limits";
import { motions } from "../../src/people/motion";
import { poses } from "../../src/people/pose";
import { type Rig, sides, type Stance } from "../../src/people/rig";

/** The human solver works in metres. Meshes here are rigid children, with no weighted vertices. */
export function motionOf(
	hips: Group,
	height: number,
	grip: (open: number) => void,
) {
	const rig: Rig = {
		names: [],
		parents: [],
		of: new Uint8Array(),
		hold: new Uint8Array(),
		marks: {},
	};
	const points: number[] = [];
	const bones: Group[] = [];
	const level = hips.position.y;
	hips.updateWorldMatrix(true, true);
	function landmark(name: string, parent: number, at: Vector3) {
		rig.names.push(name);
		rig.parents.push(parent);
		points.push(...at.toArray());
		return rig.names.length - 1;
	}
	const bone = (name: string, parent = -1) => {
		const part = hips.getObjectByName(name) as Group;
		bones.push(part);
		return landmark(name, parent, part.getWorldPosition(new Vector3()));
	};
	const pelvis = bone("hips");
	const chest = bone("spine_3", bone("spine_2", bone("spine_1", pelvis)));
	const head = bone("head", bone("neck", chest));
	for (const { side } of sides) {
		const arm = bone(side + "_arm", bone(side + "_shoulder", chest));
		bone(side + "_hand", bone(side + "_elbow", arm));
		const leg = bone(side + "_leg", pelvis);
		bone(side + "_toe_base", bone(side + "_foot", bone(side + "_knee", leg)));
	}
	// Wrist rotation uses a palm direction, even when the hand is a pair of jaws.
	for (const { side } of sides) {
		const hand = rig.names.indexOf(side + "_hand");
		const palm = new Vector3().fromArray(points, hand * 3);
		for (const [name, y, z] of [
			["middle_1", -0.05, 0],
			["index_1", -0.05, 0.02],
			["pinky_1", -0.05, -0.02],
			["thumb_2", -0.01, 0.024],
			["thumb_3", -0.036, 0.04],
		] as const)
			landmark(
				side + "_hand_" + name,
				hand,
				palm.clone().add(new Vector3(0, y, z)),
			);
		landmark(side + "_eye", head, new Vector3().fromArray(points, head * 3));
	}
	const pose = poses.plain!.make();
	for (const { side } of sides)
		Object.assign(pose.arms[side], { out: 13, twist: 18 });
	const joints = Float32Array.from(points);
	const sight: [Vector3, Vector3] = [
		new Vector3(0, 0, 1),
		new Vector3(0, 0, 1),
	];
	const clips = motions({ rig, joints, sight, age: 30 }, pose);

	function stand(stance: Stance, open = 0.8) {
		within("open", open, 0, 1);
		hips.position.copy(stance.hips).multiplyScalar(1 / height);
		hips.position.y += level;
		for (const part of bones) {
			const q = stance.turns.get(part.name);
			if (q) part.quaternion.copy(q);
			else part.quaternion.identity();
		}
		grip(open);
	}
	return { clips, stand };
}
