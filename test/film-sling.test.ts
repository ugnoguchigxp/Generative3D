/** The cloth that an arm hangs in lies on whoever wears it, however they are turned, and goes round under the arm. */
import { expect, test } from "bun:test";
import * as T from "three";
import { sling } from "../film/sling";

const ROUND = 0.15;
const SLEEVE = 0.05;
/** A trunk as round as a post, and a forearm across it. */
function person() {
	const root = new T.Group();
	const at: Record<string, [number, number, number]> = {
		neck: [0, 1.4, 0],
		spine_3: [0, 1.2, 0],
		left_arm: [0.18, 1.35, 0],
		right_arm: [-0.18, 1.35, 0],
		right_elbow: [-0.24, 1.08, 0.08],
		right_hand: [-0.01, 1.1, 0.24],
	};
	const bones = Object.entries(at).map(([name, place]) => {
		const bone = new T.Bone();
		bone.name = name;
		bone.position.set(...place);
		return bone;
	});
	root.add(...bones);
	root.updateMatrixWorld(true);
	const skeleton = new T.Skeleton(bones);
	const [elbow, hand] = [at.right_elbow!, at.right_hand!].map(
		(it) => new T.Vector3(...it),
	) as [T.Vector3, T.Vector3];
	const along = hand.clone().sub(elbow);
	const arm = new T.CylinderGeometry(SLEEVE, SLEEVE, along.length(), 16, 12)
		.applyQuaternion(
			new T.Quaternion().setFromUnitVectors(
				new T.Vector3(0, 1, 0),
				along.clone().normalize(),
			),
		)
		.translate(...elbow.clone().lerp(hand, 0.5).toArray());
	const trunk = new T.CylinderGeometry(ROUND, ROUND, 0.7, 48, 20);
	trunk.translate(0, 1.07, 0);
	for (const [shape, name] of [
		[trunk, "spine_3"],
		[arm, "right_elbow"],
	] as const) {
		const many = shape.attributes.position!.count;
		const own = bones.findIndex((it) => it.name === name);
		const four = (first: number) =>
			Array.from({ length: many * 4 }, (_, i) => (i % 4 ? 0 : first));
		shape.setAttribute("skinIndex", new T.Uint16BufferAttribute(four(own), 4));
		shape.setAttribute("skinWeight", new T.Float32BufferAttribute(four(1), 4));
		const mesh = new T.SkinnedMesh(shape, new T.MeshBasicMaterial());
		root.add(mesh);
		mesh.updateMatrixWorld(true);
		mesh.bind(skeleton);
	}
	return { root, elbow, hand };
}

test.each([0, 2.1, -1.2])(
	"it is outside of the trunk, under the arm, and by both sides of the neck: turned by %p",
	(yaw) => {
		const { root, elbow, hand } = person();
		root.position.set(1.5, 0.2, -0.6);
		root.rotation.y = yaw;
		const cloth = sling(new T.MeshBasicMaterial());
		cloth.fit(root);
		cloth.wrap(root);
		const { position } = (cloth.object as T.Mesh).geometry.attributes;
		const own = root.matrixWorld.clone().invert();
		const spots = Array.from({ length: position!.count }, (_, i) =>
			new T.Vector3().fromBufferAttribute(position!, i).applyMatrix4(own),
		);
		expect(spots.flatMap((it) => it.toArray()).every(Number.isFinite)).toBe(
			true,
		);
		const inside = spots.filter(
			(it) => it.y < 1.41 && Math.hypot(it.x, it.z) < ROUND - 0.003,
		);
		expect(inside).toEqual([]);
		const line = new T.Line3(elbow, hand);
		const near = new T.Vector3();
		const under = spots.filter((it) => {
			line.closestPointToPoint(it, true, near);
			return it.y < near.y - SLEEVE && near.distanceTo(it) < SLEEVE + 0.03;
		});
		expect(under.length).toBeGreaterThan(30);
		for (const side of [-1, 1])
			expect(
				spots.some(
					(it) => it.y > 1.4 && it.x * side > 0.05 && Math.abs(it.z) < 0.05,
				),
			).toBe(true);
	},
);

test("nobody is dressed in it who has not been measured", () => {
	expect(() => sling(new T.MeshBasicMaterial()).wrap(person().root)).toThrow(
		"fit",
	);
});
