/** In the distant army a spear and tunic share the chest joint. Pivot just its shaft and point at the grip. */
import { Bone, Matrix4, Skeleton, Vector3, type SkinnedMesh } from "three";
import { gripsAt } from "../../src/crowd/carry";
import { joints } from "../../src/crowd/shape";

export function spears(mesh: SkinnedMesh, mounted: boolean[]) {
	const skin = mesh.skeleton,
		axis = new Vector3(0, 1, 0.24).normalize();
	const old = skin.bones.length;
	const poles = mounted.map((ride, i) => {
		const first = i * joints.length;
		const chest = first + joints.indexOf("spine_3");
		const hip =
			-skin.boneInverses[first + joints.indexOf("hips")]!.elements[13]!;
		const hand = gripsAt(hip, "shield", ride).right;
		return {
			bone: new Bone(),
			chest,
			hand,
			plus: new Matrix4().makeTranslation(hand.x, hand.y, hand.z),
			minus: new Matrix4().makeTranslation(-hand.x, -hand.y, -hand.z),
		};
	});
	const { position, skinIndex } = mesh.geometry.attributes;
	const p = new Vector3();
	for (let k = 0; k < position!.count; k++) {
		const joint = skinIndex!.getX(k),
			index = Math.floor(joint / joints.length);
		const pole = poles[index];
		if (!pole || joint !== pole.chest) continue;
		p.fromBufferAttribute(position!, k).sub(pole.hand);
		const d = p.dot(axis);
		if (
			d < -0.931 ||
			d > 1.621 ||
			p.addScaledVector(axis, -d).lengthSq() > 0.045 ** 2
		)
			continue;
		skinIndex!.setX(k, old + index);
	}
	const next = new Skeleton(
		[...skin.bones, ...poles.map((p) => p.bone)],
		[...skin.boneInverses, ...poles.map(() => new Matrix4())],
	);
	mesh.bind(next, mesh.bindMatrix);
	skin.dispose();
	const tilt = new Matrix4();
	return (index: number, pitch: number) => {
		const { bone, chest, plus, minus } = poles[index]!;
		bone.matrixWorld
			.copy(next.bones[chest]!.matrixWorld)
			.multiply(next.boneInverses[chest]!)
			.multiply(plus)
			.multiply(tilt.makeRotationX((pitch * Math.PI) / 180))
			.multiply(minus);
	};
}
