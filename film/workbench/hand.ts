/**
 * 手もとの画に出る手。人物と同じ腕（film/arm/limb.ts）の、手首から先と袖だけを置く。
 * 手首が原点、指は +Y、手の甲が +Z。長さは 1 m が 10 で、大人の中指の先まで約 1.8。
 */
import * as T from "three";
import { heldPen, heldTurn, leanOf } from "../../src/acting/writing";
import type { Side } from "../../src/people";
import { about, frame, Y, Z } from "../../src/acting/turns";
import { type Asked, type Limb, limbs } from "../arm/limb";
import { mixed, shaped, type ShapeName } from "../arm/shapes";
import { pointed } from "../tabletop";
import type { Stuff } from "./kit";

const SIZE = 10;
/** 芯や羽根の先から後ろまでと、作り物の元の長さ。 */
const tools = {
	pencil: [1.75, 0.178],
	quill: [2.5, 0.217],
} as const;
/** 書く時に、机の右手前から来る前腕。左手なら左右が逆。 */
const DESK = [0.64, 0.05, 0.77] as const;
const LAMP = {
	light: [0.8, 0.73, 0.65],
	shade: [0.9, 0.9, 0.95],
	skin: [0.92, 0.88, 0.9],
	blush: 0.4,
	side: -1,
} as const;
type At = readonly [number, number, number];
type Tool = { kind: keyof typeof tools; stuff: Stuff };
export type Hand = ReturnType<Hands["hand"]>;
export type Hands = Awaited<ReturnType<typeof hands>>;

export async function hands(known?: Parameters<typeof limbs>[0]) {
	const make = await limbs(known);
	const made: Limb[] = [];
	/**
	 * 一人の手。`who` は配役と同じ書き方。`from` は手首から見てひじのある方で、`root` を置く場所の向き。
	 * 書かなければ、前腕は手とまっすぐ。
	 */
	function hand(
		shape: ShapeName,
		who: Asked,
		{ side = "right", from }: { side?: Side; from?: At } = {},
	) {
		const limb = make(who, side);
		made.push(limb);
		// 机の明かりは手もとに強く当たる。肌が白く飛ばないだけ、落とす。
		limb.lit(LAMP);
		const root = new T.Group();
		limb.root.scale.setScalar(SIZE);
		root.add(limb.root);
		let turns = shaped(shape, limb.hand, side);
		const elbow = from && new T.Vector3(...from).normalize();
		const tip = new T.Vector3();
		const it = {
			root,
			/** 物に触れる所。人さし指の先か、つまんだ所か、ペンの先。 */
			tip,
			limb,
			/** 形を変える。`to` を渡すと、その形との間を `much` だけ。 */
			bend(shape: ShapeName, to: ShapeName = shape, much = 0) {
				turns = mixed(
					shaped(shape, limb.hand, side),
					shaped(to, limb.hand, side),
					much,
				);
				it.settle();
				tip.copy(limb.at("index"));
				if (shape === "pinch") tip.lerp(limb.at("thumb"), 0.5);
				tip.multiplyScalar(SIZE);
			},
			/** `root` の向きを変えた後に、前腕を `from` の方へ向け直す。 */
			settle() {
				limb.pose(
					turns,
					elbow?.clone().applyQuaternion(root.quaternion.clone().invert()),
				);
			},
		};
		it.bend(shape);
		return it;
	}
	return {
		hand,
		/**
		 * 字を書く手。水平な紙に小指の側をのせ、共有の「書く」と同じ形で持つ。`round` は、指先を内へ向ける度合い（度）。
		 * 軸の後ろは、書き手の肩の方へ寝る。
		 */
		writer(
			who: Asked,
			{ kind, stuff }: Tool,
			{ side = "right", round = 24 }: { side?: Side; round?: number } = {},
		) {
			const g = side === "right" ? 1 : -1;
			const it = hand("pen", who, {
				side,
				from: [g * DESK[0], DESK[1], DESK[2]],
			});
			// 芝居では紙の奥が +Z、ここでは -Z。
			const lean = about(Y, 180).multiply(leanOf(side, 0, 0, g * round));
			const fingers = Z.clone().applyQuaternion(lean);
			const back = Y.clone().applyQuaternion(lean);
			it.root.quaternion.copy(
				frame(fingers.clone().cross(back), fingers, back),
			);
			it.settle();
			const [long, span] = tools[kind];
			const { nib, shaft } = heldPen(it.limb.hand, side, it.limb.long);
			const pen = pointed(stuff.tools[kind].clone(), long, span);
			pen.quaternion.copy(
				heldTurn(it.limb.own(shaft), it.limb.own(it.limb.hand.faces)),
			);
			it.tip.copy(it.limb.own(nib)).multiplyScalar(SIZE);
			pen.position.copy(it.tip);
			it.root.add(pen);
			return it;
		},
		dispose() {
			for (const it of made) it.dispose();
		},
	};
}
/** `hand` の先が `to` に来るように、手首ごと置く。向きは先に `root.rotation` で決めておく。 */
export function reach({ root, tip, settle }: Hand, to: At) {
	settle();
	const at = tip.clone().multiply(root.scale).applyQuaternion(root.quaternion);
	root.position.set(to[0] - at.x, to[1] - at.y, to[2] - at.z);
}
