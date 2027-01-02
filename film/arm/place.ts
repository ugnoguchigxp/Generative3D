/**
 * 人物の手を、物に触れる所から決めて置く。腕は芝居の腕（src/acting/arms.ts）と同じ計算で届かせる。
 * 触る点を先に守り、手首が曲がらない向きを頼まれたら、手の向きの方を譲る。姿勢を付けた後に呼ぶ。
 */
import { type Object3D, Quaternion, Vector3 } from "three";
import { arm } from "../../src/acting/arms";
import { type Digit, type Hand, handsOn } from "../../src/acting/built";
import type { Side } from "../../src/people";
import { Bones, frame, inverse, within, Z } from "../../src/acting/turns";
import {
	mixed,
	shaped,
	type Shape,
	type ShapeName,
	type Turns,
} from "./shapes";

const DEG = Math.PI / 180;
/** 手首が曲がる限り（度）。手のひらと甲の側へ、親指と小指の側へ。 */
const WRIST = { bends: 72, tilts: 36 };
/** 手の向きを譲り直す回数。手の向きを譲ると、触る点も前腕も動くため。 */
const PASSES = 6;
/** 向きを決めた後に、点だけを合わせ直す回数。 */
const SETTLES = 4;
/** 2つの譲り方の、頼みからの外れの差がこれ（度）より小さい間だけ、混ぜる。 */
const NEAR = 24;

/** 手の、物に触れる所。`two` は人さし指と中指の腹、`pinch` は親指と人さし指の腹の間、`tip` は人さし指の先。 */
export type Contact = Digit | "two" | "pinch" | "tip" | "palm";
type Posed = ShapeName | Shape | Turns;
export type Place = {
	side: Side;
	/** `by` の所が来る点。場面の座標。 */
	at: Vector3;
	/** 名前か、手首から見た手の中の点（体の向きのまま）。 */
	by?: Contact | Vector3;
	/** 指の付け根が向く方と、手のひらの向く方。直角でなければ、手のひらの方を合わせる。 */
	fingers: Vector3;
	palm: Vector3;
	/** 指の形。三つ組みは、一つめから二つめへ、その割合だけ移した形。書かなければ、今の指のまま。 */
	shape?: Posed | readonly [from: Posed, to: Posed, much: number];
	/** ひじの出る方。書かなければ、体から見て自然な方。 */
	elbow?: Vector3;
	/** 元の姿勢から、どれだけ移すか。0〜1。 */
	power?: number;
};
/** 描いている骨の木を、計算の骨として読む。 */
function read(root: Object3D) {
	const all: Object3D[] = [];
	const top = root.getObjectByName("left_hand");
	if (!top) throw new Error("人物の関節がありません");
	let first = top;
	while (first.parent && first.parent !== root && isBone(first.parent))
		first = first.parent;
	first.traverse((it) => {
		if (isBone(it)) all.push(it);
	});
	const base = first.parent!;
	const joints = new Float32Array(all.length * 3);
	const place = new Map(all.map((it, j) => [it, j]));
	const parents = all.map((it) => place.get(it.parent!) ?? -1);
	for (const [j, it] of all.entries()) {
		const at = it.position.clone();
		const up = parents[j]!;
		if (up >= 0) at.add(new Vector3().fromArray(joints, up * 3));
		at.toArray(joints, j * 3);
	}
	return {
		bones: new Map(all.map((it) => [it.name, it])),
		base,
		/** 今の姿勢の写し。 */
		posed: () =>
			new Bones(
				{ rig: { names: all.map(({ name }) => name), parents }, joints },
				{
					turns: new Map(all.map((it) => [it.name, it.quaternion])),
					hips: new Vector3(),
				},
			),
	};
}
const isBone = (it: Object3D) => it.name !== "" && !("isGroup" in it);

/** 手首から見た、触れる所。`turns` は指の形。 */
function contact(
	pose: Bones,
	hand: Hand,
	side: Side,
	turns: Turns,
	by: Contact,
): Vector3 {
	const pad = (digit: Digit, end = hand.pads[digit]) => {
		const at = end.clone();
		const name = (k: number) => `${side}_hand_${digit}_${k}`;
		for (let k = 3; k > 0; k--)
			at.applyQuaternion(turns.get(name(k)) ?? pose.own(name(k)))
				.add(pose.rest(name(k)))
				.sub(pose.rest(k > 1 ? name(k - 1) : `${side}_hand`));
		return at;
	};
	if (by === "palm") return hand.palm.clone();
	if (by === "two") return pad("index").lerp(pad("middle"), 0.5);
	if (by === "pinch") return pad("index").lerp(pad("thumb"), 0.5);
	if (by === "tip")
		return pad(
			"index",
			pose.rest(`${side}_hand_index_4`).sub(pose.rest(`${side}_hand_index_3`)),
		);
	return pad(by);
}
/**
 * 前腕の回りと手首の曲がりを、人が動かせる分だけにする。前腕の限りは、芝居の腕と同じ。
 * 前腕を回し切っても足りない時は、`over` の側の限りに留める。
 */
function eased(
	local: Quaternion,
	lower: Vector3,
	hand: Hand,
	g: 1 | -1,
	over: 1 | -1,
) {
	const s =
		2 * Math.atan2(new Vector3(local.x, local.y, local.z).dot(lower), local.w);
	const near = Math.atan2(
		Math.sin(over * g * s - over * 20 * DEG),
		Math.cos(over * g * s - over * 20 * DEG),
	);
	const twist = new Quaternion().setFromAxisAngle(
		lower,
		g *
			(20 * DEG +
				over *
					within(
						near < -100 * DEG ? near + 2 * Math.PI : near,
						108 * DEG,
						0.88,
					)),
	);
	const swing = new Quaternion().setFromAxisAngle(lower, -s).multiply(local);
	if (swing.w < 0) swing.set(-swing.x, -swing.y, -swing.z, -swing.w);
	const way = new Vector3(swing.x, swing.y, swing.z);
	const angle = 2 * Math.atan2(way.length(), swing.w);
	if (angle < 1e-6) return twist;
	way.setLength(angle / DEG);
	const bends = hand.across
		.clone()
		.addScaledVector(lower, -hand.across.dot(lower))
		.normalize();
	const tilts = lower.clone().cross(bends).normalize();
	const far = Math.hypot(
		way.dot(bends) / WRIST.bends,
		way.dot(tilts) / WRIST.tilts,
	);
	if (far > 0.8)
		swing.setFromAxisAngle(way.normalize(), (angle * within(far, 1)) / far);
	return twist.multiply(swing);
}

/** 腕を上げると、肩も少し上がる。同じ姿勢から2度置いた時に重ねて上げないよう、上げる前を覚える。 */
const raised = new WeakMap<Object3D, { from: Quaternion; to: Quaternion }>();
function unraised(
	{ quaternion }: Object3D,
	last: { from: Quaternion; to: Quaternion } | undefined,
) {
	if (last?.to.equals(quaternion)) quaternion.copy(last.from);
	return quaternion.clone();
}
function known(base: Object3D, side: Side) {
	const hands = handsOn.get(base);
	if (!hands) throw new Error("手の寸法の分からない人物です");
	return hands[side];
}
/** その人の手の寸法。体の向きのまま。 */
export const handOf = (root: Object3D, side: Side) =>
	known(read(root).base, side);

/** 触れる所が、頼んだ点からどれだけ離れたか（m）を返す。腕の長さが足りなければ、伸ばさずに離れたままにする。 */
export function place(root: Object3D, how: Place): { miss: number } {
	const { side, by = "index", shape, elbow, power = 1 } = how;
	if (power <= 0) return { miss: 0 };
	// 初めの1枚では、入れ物の行列もまだ古い。
	root.updateWorldMatrix(true, true);
	const { bones, base, posed } = read(root);
	const hand = known(base, side);
	const shoulder = bones.get(`${side}_shoulder`)!;
	const from = unraised(shoulder, raised.get(shoulder));
	const pose = posed();
	const turned = (it: Posed) =>
		it instanceof Map ? it : shaped(it as ShapeName | Shape, hand, side);
	const turns: Turns =
		shape === undefined
			? new Map()
			: Array.isArray(shape)
				? mixed(turned(shape[0]), turned(shape[1]), shape[2])
				: turned(shape as Posed);
	const spot =
		typeof by === "string" ? contact(pose, hand, side, turns, by) : by;
	// ここからは、体の座標で。
	const into = base.matrixWorld.clone().invert();
	const goal = how.at.clone().applyMatrix4(into);
	const way = (it: Vector3) => it.clone().transformDirection(into);
	const palm = way(how.palm);
	const fingers = way(how.fingers);
	palm.addScaledVector(fingers, -palm.dot(fingers)).normalize();
	const own = frame(hand.fingers, hand.faces, hand.across);
	const asked = frame(fingers, palm, fingers.clone().cross(palm)).multiply(
		inverse(own),
	);
	const pole = elbow && {
		aside: 0,
		low: 0,
		frame: new Quaternion().setFromUnitVectors(Z.clone().negate(), way(elbow)),
	};
	const lower = pose
		.rest(`${side}_hand`)
		.sub(pose.rest(`${side}_elbow`))
		.normalize();
	const name = `${side}_hand`;
	const g = side === "left" ? 1 : -1;
	const free = posed();
	let found = new Map<string, Quaternion>();
	/** 手をその向きにしたまま、触る所が点へ来るように腕を解く。 */
	const solve = (aim: Quaternion) => {
		const wrist = goal.clone().sub(spot.clone().applyQuaternion(aim));
		found = arm(
			free,
			{ hands: { left: hand, right: hand } },
			side,
			{
				palm: wrist.add(hand.palm.clone().applyQuaternion(aim)),
				into: hand.faces.clone().applyQuaternion(aim),
				along: hand.fingers.clone().applyQuaternion(aim),
			},
			{
				aside: 38,
				low: 0.6,
				...pole,
				curl: 0,
				along: hand.fingers.clone().applyQuaternion(aim),
				firm: 1,
			},
		).turns;
		for (const [joint, turn] of found)
			if (!joint.startsWith(`${name}_`)) pose.turns.set(joint, turn);
	};
	/** 前腕が動けば、譲る分も変わる。頼まれた向きから、少しずつ譲り直す。 */
	const given = (over: 1 | -1) => {
		let aim = asked;
		for (let pass = 0; pass < PASSES; pass++) {
			solve(aim);
			const fore = pose.turn(`${side}_elbow`);
			const local = inverse(fore).multiply(asked);
			aim = aim
				.clone()
				.slerp(
					fore.multiply(eased(local, lower, hand, g, over)),
					pass ? 0.5 : 1,
				);
		}
		return { aim, off: aim.angleTo(asked) / DEG };
	};
	// 前腕を手のひらの側と甲の側のどちらへ回し切るかで、姿勢は2つある。頼みに近い方を採り、同じくらい遠い間だけ、2つを混ぜる。
	// 混ぜないと、頼みがわずかに変わっただけで、手が一方の端から反対の端へ跳ぶ。
	const one = given(1);
	let aim = one.aim;
	if (one.off > 1) {
		const two = given(-1);
		const k = Math.min(1, Math.max(0, (one.off - two.off) / NEAR / 2 + 0.5));
		aim = one.aim.clone().slerp(two.aim, k * k * (3 - 2 * k));
	}
	for (let pass = 0; pass < SETTLES; pass++) solve(aim);
	pose.face(name, aim);
	const at = spot.clone().applyQuaternion(aim).add(pose.at(name));
	for (const [joint, turn] of [
		...[...found.keys()]
			.filter((it) => !it.startsWith(`${name}_`))
			.map((it) => [it, pose.own(it)] as const),
		...turns,
	])
		bones.get(joint)!.quaternion.slerp(turn, Math.min(1, power));
	raised.set(shoulder, { from, to: shoulder.quaternion.clone() });
	root.updateMatrixWorld(true);
	return {
		miss: at.distanceTo(goal) * base.getWorldScale(new Vector3()).x,
	};
}
