/** The bones of a person, those that share a twist or carry a hem among them, and how a stance turns them. */
import { Matrix4, Object3D, Quaternion, Vector3 } from "three";
import type { Model } from "./model";
import type { Held } from "./piece";

/** The bones of the model, with three more in each forearm and eight that long hems hang on. */
export interface Rig extends Held {
	names: string[];
	parents: number[];
	/** Corners that have a name: of the lips, of the ears and so on. */
	marks: Model["marks"];
}
export const sides = [
	{ side: "left", g: 1 },
	{ side: "right", g: -1 },
] as const;
export type Side = (typeof sides)[number]["side"];
/** What hangs before the legs and what hangs behind them: each goes with whichever leg is further that way. */
export const hems = [
	{ hem: "front", way: 1 },
	{ hem: "back", way: -1 },
] as const;

/** What of a skirt lies on one thigh: these go as that leg does, but where a stance has them come nearer to it. */
const onLegs = new Map(
	sides.flatMap(({ side }) => [
		[`hem_${side}`, `${side}_leg`],
		[`hem_${side}_low`, `${side}_knee`],
	]),
);
/** The turn of a bone of its own; or of the one that it goes with, where nothing is said. */
export const ownOf = (turns: Stance["turns"], name: string) =>
	turns.get(name) ?? turns.get(onLegs.get(name) ?? "");
/** The bone that lies on a leg's, for what hangs before that. */
export const overLeg = new Map([...onLegs].map(([over, leg]) => [leg, over]));

/** A bone between the forearm and the hand that takes half of their bend, or the skin caves in at the wrist. */
const between = new Map(
	sides.map(({ side }) => [
		`${side}_forearm_hand`,
		[`${side}_forearm_wrist`, `${side}_hand`] as const,
	]),
);
/** How a stance turns a bone. One that lies between two others goes by them. */
export function turnOf(turns: Stance["turns"], name: string): Quaternion {
	const by = between.get(name);
	return by
		? turnOf(turns, by[0]).clone().slerp(turnOf(turns, by[1]), 0.5)
		: (ownOf(turns, name) ?? new Quaternion());
}
/** Bones of three.js that lie between two others follow them from now on, whoever turns those. */
export function following(bones: readonly Object3D[]) {
	const named = new Map(bones.map((it) => [it.name, it]));
	for (const [name, by] of between) {
		const own = named.get(name);
		const [from, to] = by.map((it) => named.get(it));
		if (!own || !from || !to) continue;
		own.updateMatrix = () => {
			own.quaternion.slerpQuaternions(from.quaternion, to.quaternion, 0.5);
			Object3D.prototype.updateMatrix.call(own);
		};
	}
}

export function rigOf(model: Model): Rig {
	const names = [...model.bones.names];
	const parents = [...model.bones.parents];
	const of = model.bones.of.slice();
	const hold = model.bones.hold.slice();
	for (const { side } of sides) {
		const arm = names.indexOf(`${side}_arm`);
		const elbow = names.indexOf(`${side}_elbow`);
		const hand = names.indexOf(`${side}_hand`);
		const armTwist = names.push(`${side}_arm_twist`) - 1;
		parents.push(arm);
		const twist = names.push(`${side}_forearm_twist`) - 1;
		parents.push(elbow);
		const wrist = names.push(`${side}_forearm_wrist`) - 1;
		parents.push(elbow);
		const half = names.push(`${side}_forearm_hand`) - 1;
		parents.push(elbow);
		const onHand = names.flatMap((name, j) =>
			name.startsWith(`${side}_hand`) ? [j] : [],
		);
		const [u0, a, b] = [arm, elbow, hand].map((j) =>
			new Vector3().fromArray(model.bones.at, j * 3),
		) as [Vector3, Vector3, Vector3];
		const upperWay = a.clone().sub(u0);
		const way = b.clone().sub(a);
		for (let v = 0; v < model.corners; v++) {
			const own = new Map<number, number>();
			for (let k = 0; k < 4; k++) {
				const w = hold[v * 4 + k]!;
				if (w) own.set(of[v * 4 + k]!, (own.get(of[v * 4 + k]!) ?? 0) + w);
			}
			const upperHeld = own.get(arm);
			const held = own.get(elbow);
			if (!upperHeld && !held) continue;
			const pos = new Vector3().fromArray(model.at, v * 3);
			if (upperHeld) {
				const t = pos.clone().sub(u0).dot(upperWay) / upperWay.lengthSq();
				const prox = Math.max(0, Math.min(1, (0.72 - t) / 0.72));
				own.set(arm, upperHeld * (1 - prox));
				own.set(armTwist, (own.get(armTwist) ?? 0) + upperHeld * prox);
			}
			if (held) {
				const t = pos.clone().sub(a).dot(way) / way.lengthSq();
				const s = Math.min(1, Math.max(0, (t - 0.12) / 0.8)) * 2;
				own.set(elbow, held * Math.max(0, 1 - s));
				own.set(twist, held * (1 - Math.abs(1 - s)));
				own.set(wrist, (own.get(wrist) ?? 0) + held * Math.max(0, s - 1));
				const much = onHand.reduce((sum, j) => sum + (own.get(j) ?? 0), 0);
				const both = Math.min(much, own.get(wrist)!);
				if (both) {
					for (const j of onHand)
						if (own.has(j)) own.set(j, own.get(j)! * (1 - both / much));
					own.set(wrist, own.get(wrist)! - both);
					own.set(half, 2 * both);
				}
			}
			const best = [...own].sort((p, q) => q[1] - p[1]).slice(0, 4);
			const sum = best.reduce((n, [, w]) => n + w, 0);
			const whole = best.map(([, w]) => Math.round((w / sum) * 255));
			whole[0]! += 255 - whole.reduce((n, w) => n + w, 0);
			for (let k = 0; k < 4; k++) {
				of[v * 4 + k] = best[k]?.[0] ?? 0;
				hold[v * 4 + k] = whole[k] ?? 0;
			}
		}
	}
	for (const { hem } of hems) {
		const upper = names.push(`hem_${hem}`) - 1;
		parents.push(names.indexOf("hips"));
		names.push(`hem_${hem}_low`);
		parents.push(upper);
	}
	for (const { side } of sides) {
		const upper = names.push(`hem_${side}`) - 1;
		parents.push(names.indexOf("hips"));
		names.push(`hem_${side}_low`);
		parents.push(upper);
	}
	return { names, parents, of, hold, marks: model.marks };
}
/** The rig's joints of a person whose model joints these are. */
export function jointsOf(rig: Rig, joints: Float32Array) {
	const out = new Float32Array(rig.names.length * 3);
	out.set(joints);
	for (const { side } of sides) {
		const [u, uTwist, a, b, t, w, h] = [
			"arm",
			"arm_twist",
			"elbow",
			"hand",
			"forearm_twist",
			"forearm_wrist",
			"forearm_hand",
		].map((n) => rig.names.indexOf(`${side}_${n}`)) as [
			number,
			number,
			number,
			number,
			number,
			number,
			number,
		];
		for (let k = 0; k < 3; k++) {
			out[uTwist * 3 + k] = joints[u * 3 + k]!;
			out[t * 3 + k] = (joints[a * 3 + k]! + joints[b * 3 + k]!) / 2;
			out[w * 3 + k] = joints[b * 3 + k]!;
			out[h * 3 + k] = joints[b * 3 + k]!;
		}
	}
	for (const { hem } of hems)
		for (const [name, by] of [
			[`hem_${hem}`, "leg"],
			[`hem_${hem}_low`, "knee"],
		] as const) {
			const [a, b, t] = [`left_${by}`, `right_${by}`, name].map((n) =>
				rig.names.indexOf(n),
			) as [number, number, number];
			for (let k = 0; k < 3; k++)
				out[t * 3 + k] = (joints[a * 3 + k]! + joints[b * 3 + k]!) / 2;
		}
	for (const [over, leg] of onLegs) {
		const [from, to] = [leg, over].map((n) => rig.names.indexOf(n) * 3) as [
			number,
			number,
		];
		out.set(joints.subarray(from, from + 3), to);
	}
	return out;
}

/** How each bone is turned against the one it hangs on, and where the hips have gone. */
export interface Stance {
	turns: Map<string, Quaternion>;
	hips: Vector3;
}
/** Where every bone is in a stance: what takes a corner of the shape there. */
export function moved(rig: Rig, joints: Float32Array, stance: Stance) {
	const world: Matrix4[] = [];
	const one = new Vector3(1, 1, 1);
	const at = (j: number) => new Vector3().fromArray(joints, j * 3);
	// A bone that was added stands after its parent, but not after every child's: go down from the top.
	const make = (j: number): Matrix4 => {
		if (world[j]) return world[j];
		const up = rig.parents[j]!;
		const from = up < 0 ? at(j).add(stance.hips) : at(j).sub(at(up));
		const own = new Matrix4().compose(
			from,
			turnOf(stance.turns, rig.names[j]!),
			one,
		);
		world[j] = up < 0 ? own : make(up).clone().multiply(own);
		return world[j];
	};
	return rig.names.map((_, j) => {
		const here = at(j);
		return make(j)
			.clone()
			.multiply(new Matrix4().makeTranslation(-here.x, -here.y, -here.z));
	});
}
/** The corners of a shape or a piece in a stance. */
export function bent(at: Float32Array, held: Held, bones: Matrix4[]) {
	const out = new Float32Array(at.length);
	for (let v = 0; v < at.length / 3; v++) {
		const [x, y, z] = [at[v * 3]!, at[v * 3 + 1]!, at[v * 3 + 2]!];
		for (let k = 0; k < 4; k++) {
			const w = held.hold[v * 4 + k]! / 255;
			if (!w) continue;
			const e = bones[held.of[v * 4 + k]!]!.elements;
			for (let a = 0; a < 3; a++)
				out[v * 3 + a]! +=
					w * (e[a]! * x + e[4 + a]! * y + e[8 + a]! * z + e[12 + a]!);
		}
	}
	return out;
}
