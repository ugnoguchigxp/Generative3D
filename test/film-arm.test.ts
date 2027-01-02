/** 物に触れる所から決めて置いた手は、その点に届き、手首が人の限りを越えず、いつ描いても同じ姿勢になる。 */
import { expect, test } from "bun:test";
import { join } from "node:path";
import { Object3D, Quaternion, Vector3 } from "three";
import { type Contact, place } from "../film/arm/place";
import { mixed, shaped, type ShapeName, shapes } from "../film/arm/shapes";
import { readModel } from "../src/people/model";
import { builtOf, handsOn } from "../src/acting/built";
import { castOf } from "../src/acting/index";
import { dresser } from "../src/people";

const file = join(import.meta.dir, "../src/people/assets/people.bin");
const { rig, dress } = dresser(readModel(await Bun.file(file).bytes()));
const { joints, idle, hands } = builtOf(
	rig,
	dress(castOf({ seed: 8, sex: -1, age: 30 })),
);
const spot = (j: number) => new Vector3().fromArray(joints, j * 3);
const root = new Object3D();
const bones = rig.names.map((name) => Object.assign(new Object3D(), { name }));
for (const [j, up] of rig.parents.entries()) {
	(bones[up] ?? root).add(bones[j]!);
	bones[j]!.position.copy(spot(j));
	if (up >= 0) bones[j]!.position.sub(spot(up));
}
handsOn.set(root, hands);
const { turns } = idle.at(0);
const stand = () => {
	for (const bone of bones)
		bone.quaternion.copy(turns.get(bone.name) ?? new Quaternion());
	root.updateMatrixWorld(true);
};
const at = (name: string) =>
	root.getObjectByName(name)!.getWorldPosition(new Vector3());
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const sides = ["left", "right"] as const;
const how = (side: "left" | "right", by: Contact, shape: ShapeName) => {
	const g = side === "left" ? 1 : -1;
	return { side, by, shape, g };
};
const asks = [
	{ fingers: v(0, -0.3, 1), palm: v(0, -1, 0) },
	{ fingers: v(0, 0.4, 1), palm: v(0, -1, 0.2) },
	{ fingers: v(0, 1, 0.2), palm: v(0, 0, 1) },
];

test.each([
	["index", "point"],
	["two", "two"],
	["pinch", "pinch"],
	["tip", "point"],
	["palm", "rest"],
] as const)("the %s comes to the point it was asked to touch", (by, shape) => {
	for (const side of sides)
		for (const { fingers, palm } of asks) {
			stand();
			const { g, ...asked } = how(side, by, shape);
			const goal = v(g * 0.16, 1.12, 0.34);
			const { miss } = place(root, { ...asked, at: goal, fingers, palm });
			expect(miss).toBeLessThan(0.001);
			// 返した値だけでなく、骨の木の上でも合っている。
			if (by === "tip")
				expect(at(`${side}_hand_index_4`).distanceTo(goal)).toBeLessThan(0.001);
		}
});

test("a wrist gives way before it folds further than a person's", () => {
	for (const side of sides)
		for (const palm of [v(0, 1, 0), v(0, 0, -1), v(1, 0, 0), v(-1, 0, 0)])
			for (const fingers of [v(0, -1, 0), v(0, 0, -1), v(0, 1, 0)]) {
				if (Math.abs(palm.dot(fingers)) > 0.5) continue;
				stand();
				const { g, ...asked } = how(side, "palm", "rest");
				place(root, { ...asked, at: v(g * 0.15, 1.1, 0.3), fingers, palm });
				const [elbow, wrist, middle] = [
					at(`${side}_elbow`),
					at(`${side}_hand`),
					at(`${side}_hand_middle_1`),
				];
				const bend = middle.sub(wrist).angleTo(wrist.clone().sub(elbow));
				expect((bend * 180) / Math.PI).toBeLessThan(90);
			}
});

test("a hand asked to look ever further round never jumps from one end of its range to the other", () => {
	const step = 0.25;
	for (const side of sides)
		for (const y of [1.15, 1.4])
			for (const { fingers, palm } of [
				{ fingers: v(0, 0, 1), palm: v(0, 1, 0) },
				{ fingers: v(0, 1, 0), palm: v(0, 0, 1) },
			]) {
				const hand = root.getObjectByName(`${side}_hand`)!;
				const { g, ...asked } = how(side, "palm", "rest");
				let last: Quaternion | undefined;
				let most = 0;
				for (let round = 0; round <= 360; round += step) {
					stand();
					const to = palm
						.clone()
						.applyAxisAngle(fingers, (round * Math.PI) / 180);
					place(root, {
						...asked,
						at: v(g * 0.15, y, 0.32),
						fingers,
						palm: to,
					});
					const now = hand.getWorldQuaternion(new Quaternion());
					most = Math.max(most, last ? last.angleTo(now) : 0);
					last = now;
				}
				expect((most * 180) / Math.PI).toBeLessThan(15);
			}
});

test("placing the same hand twice gives the same pose, and does not lift the shoulder again", () => {
	const asked = {
		side: "right" as const,
		by: "index" as const,
		shape: "point" as const,
		at: v(-0.1, 1.5, 0.32),
		fingers: v(0, 1, 0.3),
		palm: v(0, 0, 1),
	};
	stand();
	place(root, asked);
	const once = bones.map(({ quaternion }) => quaternion.clone());
	place(root, asked);
	for (const [j, bone] of bones.entries())
		expect(bone.quaternion.angleTo(once[j]!)).toBeLessThan(0.02);
	stand();
	place(root, asked);
	for (const [j, bone] of bones.entries())
		expect(bone.quaternion.angleTo(once[j]!)).toBeLessThan(1e-6);
});

test("a point beyond the arm is reported as missed, without stretching the arm", () => {
	stand();
	const long = at("left_hand").distanceTo(at("left_elbow"));
	const { miss } = place(root, {
		side: "left",
		at: v(0.2, 1.2, 2),
		fingers: v(0, 0, 1),
		palm: v(0, -1, 0),
	});
	expect(miss).toBeGreaterThan(1);
	expect(at("left_hand").distanceTo(at("left_elbow"))).toBeCloseTo(long, 5);
});

test("every shape turns the bones of one hand, and half way lies between two shapes", () => {
	for (const side of sides)
		for (const name of Object.keys(shapes) as (keyof typeof shapes)[]) {
			const turned = shaped(name, hands[side], side);
			expect(turned.size).toBeGreaterThan(0);
			for (const bone of turned.keys())
				expect(bone).toStartWith(`${side}_hand_`);
		}
	const [a, b] = (["open", "fist"] as const).map((name) =>
		shaped(name, hands.left, "left"),
	) as [Map<string, Quaternion>, Map<string, Quaternion>];
	const half = mixed(a, b, 0.5);
	const joint = "left_hand_middle_2";
	const whole = a.get(joint)!.angleTo(b.get(joint)!);
	expect(half.get(joint)!.angleTo(a.get(joint)!)).toBeCloseTo(whole / 2, 3);
});

test("a body inside a moved container is placed right on the very first frame", () => {
	const stage = new Object3D();
	stage.position.set(0.4, 0.2, -1);
	stage.rotation.y = 0.7;
	stage.add(root);
	stand();
	const goal = stage.position
		.clone()
		.add(v(0.12, 1.1, 0.34).applyQuaternion(stage.quaternion));
	const { miss } = place(root, {
		side: "left",
		at: goal,
		by: "tip",
		shape: "point",
		fingers: v(0, 0, 1).applyQuaternion(stage.quaternion),
		palm: v(0, -1, 0),
	});
	expect(miss).toBeLessThan(0.001);
	stage.updateMatrixWorld(true);
	expect(at("left_hand_index_4").distanceTo(goal)).toBeLessThan(0.001);
	stage.remove(root);
});
