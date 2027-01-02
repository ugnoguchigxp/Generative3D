/** 手の形。関節の角度（度）で書いた表と、その混ぜ方。 */
import { Quaternion } from "three";
import type { Hand } from "../../src/acting/built";
import type { Side } from "../../src/people";
import { about, all } from "../../src/acting/turns";
import { pinched } from "../../src/acting/writing";

const FINGERS = ["index", "middle", "ring", "pinky"] as const;
type Finger = (typeof FINGERS)[number];
/** 付け根、中、先の曲がりと、親指の側への開き。 */
type Bent = readonly [base: number, middle: number, end: number, open: number];
/** 付け根のひねり（正で、腹がほかの指に向かい合う）、手のひらの面での開き、付け根の曲がり、続けて二つの関節の曲がり。 */
type Thumb = readonly [
	twist: number,
	open: number,
	base: number,
	middle: number,
	end: number,
];
export type Shape = Readonly<Record<Finger, Bent>> & { readonly thumb: Thumb };
type Bend = readonly [number, number, number];
/** 人さし指の曲がりと、小指へ一本ずつ移るごとに足す曲がり。 */
const four = (bend: Bend, more: Bend, open: number): Pick<Shape, Finger> => {
	const at = (f: number): Bent => [
		bend[0] + more[0] * f,
		bend[1] + more[1] * f,
		bend[2] + more[2] * f,
		(1.4 - f) * 2.9 * open,
	];
	return { index: at(0), middle: at(1), ring: at(2), pinky: at(3) };
};
const folded = four([62, 86, 50], [4, 0, 0], 0.6);
const tucked: Thumb = [66, -1, -14, -2, 47];
const straight = (open: number): Bent => [4, 6, 4, open];
/**
 * 親指の角度は、二人の体（35歳の男性と30歳の女性）で、相手の指の皮に触れてめり込まない所を探した値。
 * 字を書く手の形はここに無い。`pen` が、共有の「書く」（src/acting/writing.ts）をそのまま使う。
 */
export const shapes = {
	/** 力を抜いて、置く。 */
	rest: {
		...four([12, 20, 12], [2.6, 2, 1.4], 0.8),
		thumb: [10, -4, 2, 6, 10],
	},
	/** 手のひらを見せて、開く。 */
	open: { ...four([2, 5, 3], [0.6, 0.4, 0.3], 2.4), thumb: [0, 20, 2, 2, 2] },
	/** 指をそろえて、平らに。 */
	flat: { ...four([2, 4, 3], [0, 0, 0], 0.2), thumb: [4, -10, 2, 2, 4] },
	/** 物をのせる、くぼめた手。 */
	cup: { ...four([22, 26, 16], [2, 1, 1], 0.3), thumb: [22, -4, -4, 6, 12] },
	/** 人さし指だけを伸ばす。 */
	point: { ...folded, index: [6, 8, 5, 2], thumb: tucked },
	/** 二本の指の腹を、そろえて当てる。脈をとる。 */
	two: {
		...four([58, 74, 42], [4, 2, 0], 0.4),
		index: [16, 14, 10, 0],
		middle: [20, 18, 10, 3],
		thumb: [65, -9, 0, 5, 41],
	},
	/** 親指と人さし指の腹で、うすい物をつまむ。 */
	pinch: {
		...four([44, 44, 24], [8, 5, 3], 0.4),
		index: [53, 41, -6, -8],
		thumb: [72, 4, -24, -7, -6],
	},
	/** かごや本のふちを、親指と四本の指ではさむ。腹の間は、3センチほど。 */
	rim: {
		...four([34, 34, 16], [2, 1, 0.5], 0.3),
		index: [34, 34, 16, -4],
		thumb: [62, 2, -10, -4, 2],
	},
	/** 棒や取っ手を、にぎる。 */
	fist: {
		...four([72, 92, 52], [2.6, 0.6, 0], 0.4),
		thumb: [68, 10, -22, 11, 50],
	},
	/** ふちに、四本の指を引っかける。 */
	hook: { ...four([14, 70, 46], [3, 2, 0], 0.5), thumb: [30, -8, -6, 8, 20] },
	/** 指で数える。三は人さし指から薬指。 */
	one: { ...folded, index: straight(1), thumb: tucked },
	peace: {
		...folded,
		index: straight(8),
		middle: straight(-6),
		thumb: [65, -9, 0, 5, 41],
	},
	three: {
		...folded,
		index: straight(8),
		middle: straight(0),
		ring: straight(-8),
		thumb: [68, -14, -2, 14, 46],
	},
	four: { ...four([3, 5, 4], [0, 0, 0], 1.8), thumb: [70, -20, -4, 16, 40] },
} as const satisfies Record<string, Shape>;
export type ShapeName = keyof typeof shapes | "pen";
/** 手の骨の名前ごとの向き。 */
export type Turns = ReadonlyMap<string, Quaternion>;

/** 名前か、角度の表から。`pen` は、軸を三本の指で持つ形。 */
export function shaped(
	shape: ShapeName | Shape,
	hand: Hand,
	side: Side,
): Turns {
	if (shape === "pen") return pinched(hand, side);
	const it: Shape = typeof shape === "string" ? shapes[shape] : shape;
	const g = side === "left" ? 1 : -1;
	const out = new Map<string, Quaternion>();
	const joint = (name: string, ...turns: readonly Quaternion[]) => {
		for (const [k, turn] of turns.entries())
			out.set(`${side}_hand_${name}_${k + 1}`, turn);
	};
	const bend = (degrees: number) => about(hand.across, degrees);
	for (const name of FINGERS) {
		const [base, middle, end, open] = it[name];
		joint(
			name,
			all(about(hand.faces, g * open), bend(base)),
			bend(middle),
			bend(end),
		);
	}
	const [twist, open, base, middle, end] = it.thumb;
	joint(
		"thumb",
		all(
			about(hand.fingers, g * twist),
			about(hand.faces, g * open),
			bend(base),
		),
		about(hand.thumb, middle),
		about(hand.thumb, end),
	);
	return out;
}
/** 二つの形のあいだ。0 で `a`、1 で `b`。 */
export function mixed(a: Turns, b: Turns, much: number): Turns {
	if (much <= 0) return a;
	if (much >= 1) return b;
	return new Map(
		[...a].map(([name, turn]) => [
			name,
			turn.clone().slerp(b.get(name) ?? new Quaternion(), much),
		]),
	);
}
