/**
 * 人物から、腕と袖だけを取り出した一本。手もとの寄りで、体のない所に手だけを出す時に使う。
 * 肩が無いので、触る点、手の向き、前腕の来る方から、すぐに決まる。
 */
import {
	BufferAttribute,
	Group,
	type Object3D,
	Quaternion,
	SkinnedMesh,
	Vector3,
} from "three";
import { createActors } from "../../src/acting";
import type { Digit } from "../../src/acting/built";
import type { Side } from "../../src/people";
import type { Lit } from "../../src/player";
import { about, frame, X, Y, Z } from "../../src/acting/turns";
import { people } from "../people";
import { rounded } from "./round";
import type { Turns } from "./shapes";

/** その腕の骨に、半分より多く付いている面だけを残す。 */
function cut(mesh: SkinnedMesh, own: ReadonlySet<number>) {
	const { index, attributes } = mesh.geometry;
	const [of, hold] = [attributes.skinIndex!, attributes.skinWeight!];
	const kept: number[] = [];
	const holds = (v: number) => {
		let sum = 0;
		for (let k = 0; k < 4; k++)
			if (own.has(of.getComponent(v, k))) sum += hold.getComponent(v, k);
		return sum > 0.5;
	};
	for (let i = 0; i < index!.count; i += 3) {
		const face = [0, 1, 2].map((k) => index!.getX(i + k));
		if (face.every(holds)) kept.push(...face);
	}
	mesh.geometry.setIndex(new BufferAttribute(new Uint32Array(kept), 1));
	return kept.length > 0;
}

export type Asked = Parameters<ReturnType<typeof createActors>["person"]>[0];
/** `known` は、同じ人たちが体でも出る時の、その配役の `actors`（film/cast.ts）。仕立てを使い回して、早く始まる。 */
export async function limbs(known?: ReturnType<typeof createActors>) {
	const actors = known ?? createActors(await people());
	return (asked: Asked, side: Side) => {
		const actor = actors.person(asked);
		const built = actors.built(asked);
		const stage = (name: string): never => {
			throw new Error(`腕だけの人に ${name} はありません`);
		};
		actor.stand({ at: [0, 0], yaw: 0 }, 0, {
			groundAt: () => 0,
			prop: stage,
			lying: stage,
			worn: stage,
			reach: stage,
			stature: stage,
			facing: stage,
			feels: stage,
			sits: () => false,
			seen: stage,
		});
		const { names } = built.rig;
		const own = new Set(
			names.flatMap((name, j) =>
				new RegExp(`^${side}_(arm|elbow|forearm|hand)`).test(name) ? [j] : [],
			),
		);
		const body = actor.object;
		const extra: Object3D[] = [];
		body.traverse((it) => {
			if (it instanceof SkinnedMesh && !cut(it, own)) extra.push(it);
		});
		for (const it of extra) it.removeFromParent();
		rounded(body, new RegExp(`^${side}_(arm|elbow|forearm|hand)`));
		const bones = new Map(
			names.map((name) => [name, body.getObjectByName(name)!]),
		);
		const bone = (name: string) => bones.get(`${side}_${name}`)!;
		const root = new Group();
		root.add(body);
		/** 子どもは、体ごと小さい。 */
		const size = body.scale.x;
		const hand = built.hands[side];
		const lower = bone("hand").position.clone().normalize();
		const upper = bone("elbow").position.clone().normalize();
		/** 体の向きで書いた手を、指が +Y、甲が +Z へ。 */
		const back = hand.faces.clone().negate();
		const aim = frame(X, Y, Z).multiply(
			frame(hand.fingers.clone().cross(back), hand.fingers, back).invert(),
		);
		/** ひじは、手のひらの側へ曲がる。 */
		const hinge = hand.across
			.clone()
			.addScaledVector(upper, -hand.across.dot(upper))
			.normalize();
		return {
			root,
			hand,
			/** 手首から、中指の付け根まで。 */
			long: bone("hand_middle_1").position.length() * size,
			/** 体の向きで書いた手の中の向きや場所を、`root` の向きで。 */
			own: (it: Vector3) => it.clone().applyQuaternion(aim),
			/** 今の形の、指の先。手首から、`root` の向きで。 */
			at(digit: Digit) {
				const at = new Vector3();
				for (let k = 4; k > 0; k--) {
					const joint = bone(`hand_${digit}_${k}`);
					at.applyQuaternion(joint.quaternion).add(joint.position);
				}
				return at.applyQuaternion(aim).multiplyScalar(size);
			},
			/**
			 * 手首を `root` の原点に置く。指は +Y、手の甲は +Z。`from` は、手首から見てひじのある方。
			 * `elbow` はひじの曲がり（度）。
			 */
			pose(shape: Turns, from = new Vector3(0, -1, 0), elbow = 24) {
				for (const it of bones.values()) it.quaternion.identity();
				for (const [name, turn] of shape)
					bones.get(name)!.quaternion.copy(turn);
				// 前腕は、手の向きから、いちばん短い回り方で `from` へ折る。手首では軸まわりにひねらない。
				const way = from.clone().negate().normalize();
				const fore = new Quaternion()
					.setFromUnitVectors(lower.clone().applyQuaternion(aim), way)
					.multiply(aim);
				bone("hand").quaternion.copy(fore.clone().invert().multiply(aim));
				const bend = about(hinge, elbow);
				bone("elbow").quaternion.copy(bend);
				body.quaternion.copy(fore).multiply(bend.clone().invert());
				// 手首は、骨の木をたどって原点へ。
				const wrist = new Vector3();
				for (
					let it: Object3D = bone("hand");
					it !== body && it.parent;
					it = it.parent
				)
					wrist.applyQuaternion(it.quaternion).add(it.position);
				body.position.copy(
					wrist.applyQuaternion(body.quaternion).multiplyScalar(-size),
				);
			},
			/** 当たる光の色。人物と同じ指定（src/player の `Lit`）。 */
			lit: (how: Lit) => actor.lit?.(how),
			dispose: () => actor.dispose(),
		};
	};
}
export type Limb = ReturnType<Awaited<ReturnType<typeof limbs>>>;
