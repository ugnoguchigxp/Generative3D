/** 手のひらを運んだ腕は、手首が雑巾のように絞れて細くならない。 */
import { expect, test } from "bun:test";
import { join } from "node:path";
import { Matrix4, Object3D, Quaternion, Vector3 } from "three";
import { reach } from "../film/reach";
import { readModel } from "../src/people/model";
import { following } from "../src/people/rig";
import { builtOf, handsOn } from "../src/acting/built";
import { castOf } from "../src/acting/index";
import { dresser } from "../src/people";

const file = join(import.meta.dir, "../src/people/assets/people.bin");
const { rig, dress } = dresser(readModel(await Bun.file(file).bytes()));
const dressed = dress(castOf({ seed: 5, sex: 1, age: 35 }));
const { joints, idle, hands } = builtOf(rig, dressed);
const { at } = dressed.made;
const spot = (from: ArrayLike<number>, i: number) =>
	new Vector3().fromArray(from as number[], i * 3);

const root = new Object3D();
const bones = rig.names.map((name) => Object.assign(new Object3D(), { name }));
for (const [j, up] of rig.parents.entries()) {
	(bones[up] ?? root).add(bones[j]!);
	bones[j]!.position.copy(spot(joints, j));
	if (up >= 0) bones[j]!.position.sub(spot(joints, up));
}
handsOn.set(root, hands);
following(bones);
const { turns } = idle.at(0);
const stand = () => {
	for (const bone of bones)
		bone.quaternion.copy(turns.get(bone.name) ?? new Quaternion());
	root.updateMatrixWorld(true);
};

const sides = ["left", "right"] as const;
/** 手首のまわりの皮の頂点。 */
const ring = (side: string) => {
	const [elbow, wrist] = ["elbow", "hand"].map((name) =>
		spot(joints, rig.names.indexOf(`${side}_${name}`)),
	) as [Vector3, Vector3];
	const way = wrist.clone().sub(elbow);
	return Array.from({ length: at.length / 3 }, (_, v) => v).filter((v) => {
		const off = spot(at, v).sub(elbow);
		const along = off.dot(way) / way.lengthSq();
		return (
			along > 0.94 &&
			along < 1.06 &&
			off.addScaledVector(way, -along).length() < 0.07
		);
	});
};
const wide = (points: readonly Vector3[]) => {
	const middle = points
		.reduce((sum, p) => sum.add(p), new Vector3())
		.divideScalar(points.length);
	return Math.sqrt(
		points.reduce((sum, p) => sum + p.distanceToSquared(middle), 0) /
			points.length,
	);
};
const posed = (vertices: readonly number[]) => {
	const world = bones.map((bone, j) =>
		bone.matrixWorld
			.clone()
			.multiply(new Matrix4().setPosition(spot(joints, j).multiplyScalar(-1))),
	);
	return vertices.map((v) => {
		const out = new Vector3();
		for (let k = 0; k < 4; k++)
			out.addScaledVector(
				spot(at, v).applyMatrix4(world[rig.of[v * 4 + k]!]!),
				rig.hold[v * 4 + k]! / 255,
			);
		return out;
	});
};
const [X, Y, Z] = [
	new Vector3(1, 0, 0),
	new Vector3(0, 1, 0),
	new Vector3(0, 0, 1),
];
const ways = [X, Y, Z].flatMap((it) => [it, it.clone().negate()]);
/** 手首が、前腕の先からどれだけ折れているか（度）。 */
const bend = (side: string) => {
	const [elbow, hand, finger] = ["elbow", "hand", "hand_middle_1"].map((name) =>
		root.getObjectByName(`${side}_${name}`)!.getWorldPosition(new Vector3()),
	) as [Vector3, Vector3, Vector3];
	return (finger.sub(hand).angleTo(hand.clone().sub(elbow)) * 180) / Math.PI;
};

test.each(sides)(
	"the %s wrist keeps its width however it is turned",
	(side) => {
		const g = side === "left" ? 1 : -1;
		const vertices = ring(side);
		const whole = wide(vertices.map((v) => spot(at, v)));
		let seen = 0;
		for (const x of [-0.05, 0.1, 0.25])
			for (const y of [0.95, 1.15, 1.35])
				for (const fingers of ways)
					for (const palm of ways) {
						if (Math.abs(fingers.dot(palm)) > 0.5) continue;
						stand();
						const to = new Vector3(g * x, y, 0.32);
						reach(root, { side, to, fingers, palm, curl: 0.2 });
						// 人の手首が曲がらない所は、ここでは問わない。
						if (bend(side) > 60) continue;
						seen++;
						expect(wide(posed(vertices)) / whole).toBeGreaterThan(0.9);
					}
		expect(seen).toBeGreaterThan(40);
	},
);

test("the turn of the forearm does not spring from one end to the other within what a person can do", () => {
	const lower = root.getObjectByName("left_forearm_wrist")!;
	let last: Quaternion | undefined;
	// 手のひらを、伏せた所から、上を向く所まで返す。
	for (let i = 0; i <= 60; i++) {
		const angle = (Math.PI * i) / 60;
		stand();
		reach(root, {
			side: "left",
			to: new Vector3(0.12, 1.05, 0.36),
			fingers: Z,
			palm: new Vector3(-Math.sin(angle), -Math.cos(angle), 0),
		});
		if (last) expect(last.angleTo(lower.quaternion)).toBeLessThan(0.12);
		last = lower.quaternion.clone();
	}
});
