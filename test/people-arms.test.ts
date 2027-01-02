/** 腕と手の形のつまみ。0なら今の形のまま、両端でも皮が裏返らず、骨が付いてきて、置いた手が届く。 */
import { expect, test } from "bun:test";
import { Object3D, Quaternion, Vector3 } from "three";
import { place } from "../film/arm/place";
import { armShapings } from "../src/people/arm-form";
import type { Made } from "../src/people/person";
import { builtOf, handsOn } from "../src/acting/built";
import { castOf } from "../src/acting/index";
import { dresser } from "../src/people";
import { middling, model, stirred } from "./people.fixture";

const { names } = model.bones;
const joint = (made: Made, name: string) =>
	new Vector3().fromArray(made.joints, names.indexOf(name) * 3);
const own = new Set(
	names.flatMap((name, j) =>
		/^(left|right)_(arm|elbow|hand)/.test(name) ? [j] : [],
	),
);
/** 腕と手の骨だけに付いている面。 */
const faces = (() => {
	const { of, hold } = model.bones;
	const held = (v: number) =>
		[0, 1, 2, 3].every((k) => !hold[v * 4 + k] || own.has(of[v * 4 + k]!));
	const out: number[] = [];
	const { skin } = model.parts;
	for (let i = 0; i < skin.length; i += 3)
		if ([0, 1, 2].every((k) => held(skin[i + k]!))) out.push(i);
	return out;
})();
const across = (made: Made, i: number) => {
	const [a, b, c] = [0, 1, 2].map((k) =>
		new Vector3().fromArray(made.at, model.parts.skin[i + k]! * 3),
	) as [Vector3, Vector3, Vector3];
	return b.sub(a).cross(c.sub(a));
};
const normal = (made: Made, i: number) => across(made, i).normalize();
const plain = middling();
const every = (much: number) =>
	Object.fromEntries(armShapings.map((name) => [name, much]));

test("dials at nought leave every corner where it was", () => {
	expect(stirred(middling({ body: every(0) }), plain)).toBe(0);
});

test("each dial moves only the arms, and no skin turns inside out at either end", () => {
	// 0.5平方ミリより小さい切れ端は、向きが目に見えない。
	const seen = faces.filter((i) => across(plain, i).length() / 2 > 0.5e-6);
	expect(seen.length).toBeGreaterThan(3000);
	const asked = [
		...armShapings.flatMap((name) => [{ [name]: -2 }, { [name]: 2 }]),
		every(-2),
		every(2),
	];
	const before = seen.map((i) => normal(plain, i));
	for (const body of asked) {
		const made = middling({ body });
		expect(stirred(made, plain)).toBeGreaterThan(0.5);
		const turned = seen.filter((i, f) => normal(made, i).dot(before[f]!) < 0.2);
		expect({ body, turned: turned.length }).toEqual({ body, turned: 0 });
		for (let v = 0; v < model.head; v++)
			expect(made.at[v * 3 + 1]).toBe(plain.at[v * 3 + 1]!);
	}
});

test("a longer finger is longer in its bones, and the others stay", () => {
	const long = (made: Made, digit: string) =>
		joint(made, `left_hand_${digit}_1`).distanceTo(
			joint(made, `left_hand_${digit}_4`),
		);
	const made = middling({ body: { indexLong: 2 } });
	expect(long(made, "index") / long(plain, "index")).toBeCloseTo(
		Math.exp(0.1),
		2,
	);
	expect(long(made, "ring")).toBeCloseTo(long(plain, "ring"), 5);
});

test("a hand of either extreme still comes to the point it is asked to touch", () => {
	const { rig, dress } = dresser(model);
	for (const much of [-2, 2]) {
		const { joints, hands, idle } = builtOf(
			rig,
			dress(castOf({ seed: 8, sex: -1, age: 30, body: every(much) })),
		);
		const root = new Object3D();
		const bones = rig.names.map((name) =>
			Object.assign(new Object3D(), { name }),
		);
		const at = (j: number) => new Vector3().fromArray(joints, j * 3);
		for (const [j, up] of rig.parents.entries()) {
			(bones[up] ?? root).add(bones[j]!);
			bones[j]!.position.copy(at(j));
			if (up >= 0) bones[j]!.position.sub(at(up));
			bones[j]!.quaternion.copy(
				idle.at(0).turns.get(bones[j]!.name) ?? new Quaternion(),
			);
		}
		handsOn.set(root, hands);
		for (const [by, shape] of [
			["index", "point"],
			["two", "two"],
			["pinch", "pinch"],
		] as const) {
			const { miss } = place(root, {
				side: "right",
				at: new Vector3(-0.14, 1.12, 0.34),
				by,
				shape,
				fingers: new Vector3(0, -0.3, 1),
				palm: new Vector3(0, -1, 0),
			});
			expect(miss).toBeLessThan(0.001);
		}
	}
});
