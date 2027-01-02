/**
 * 手の動き。秒だけから決まり、どの秒から描いても同じ手になる。触っている間、触れる点は動かない。
 * `place(人, moved(置き方, 動き))` と重ねる。
 */
import { MathUtils, Quaternion, Vector3 } from "three";
import { clamp, ease, ramp } from "../ease";
import type { Place } from "./place";
import type { ShapeName } from "./shapes";

/** その秒の手。書かない値は、0か、置き方のまま。長さは m、角度は度。 */
export type Step = {
	shape?: Place["shape"];
	/** 頼んだ点からのずれ。手のひらの向く方、指の向く方、親指の方、場面の真上。 */
	into?: number;
	along?: number;
	aside?: number;
	up?: number;
	/** 手のひらを上へ返す角と、指先を手のひらの側へ倒す角。 */
	roll?: number;
	nod?: number;
};
/** 置き方に、その秒の動きを重ねる。 */
export function moved(how: Place, step: Step): Place {
	const g = how.side === "left" ? -1 : 1;
	const fingers = how.fingers.clone().normalize();
	const palm = how.palm.clone();
	palm.addScaledVector(fingers, -palm.dot(fingers)).normalize();
	const thumb = fingers.clone().cross(palm).multiplyScalar(g);
	const at = how.at
		.clone()
		.addScaledVector(palm, step.into ?? 0)
		.addScaledVector(fingers, step.along ?? 0)
		.addScaledVector(thumb, step.aside ?? 0);
	at.y += step.up ?? 0;
	const turn = (axis: Vector3, degrees = 0) =>
		new Quaternion().setFromAxisAngle(axis, MathUtils.degToRad(degrees));
	const turned = turn(fingers, g * (step.roll ?? 0)).multiply(
		turn(thumb.multiplyScalar(g), step.nod),
	);
	const { shape = how.shape } = step;
	return {
		...how,
		at,
		fingers: fingers.applyQuaternion(turned),
		palm: palm.applyQuaternion(turned),
		...(shape && { shape }),
	};
}

type Since = { from?: number };
/** `times` 回のうちの何回目かと、その中の進み（0〜1）。始まる前と終わった後は、端で止まる。 */
const turnOf = (t: number, from: number, every: number, times: number) => {
	const at = clamp((t - from) / every, 0, times);
	const n = Math.min(Math.floor(at), times - 1);
	return { n, u: at - n };
};
/** 0から1へ上がって、0へ戻る山。 */
const hill = (u: number) => Math.sin(Math.PI * clamp(u)) ** 2;

/** 脈をとる。二本の指の腹が、打つたびに `deep` だけ押し返される。 */
export function pulse(
	t: number,
	{ from = 0, every = 0.86, deep = 0.0028 } = {},
): Step {
	const u = t < from ? 1 : ((t - from) % every) / every;
	return { shape: "two", into: -deep * hill(u / 0.42) };
}
/** とんとんたたく。上げている間だけ、点から離れる。 */
export function taps(
	t: number,
	{
		from = 0,
		every = 0.42,
		times = 3,
		high = 0.03,
		shape = "point" as ShapeName,
	} = {},
): Step {
	const { u } = turnOf(t, from, every, times);
	const lift = hill(u / 0.72);
	return { shape, into: -high * lift, nod: -10 * lift };
}
/** なでる。指の先の方か親指の方（`way`）へ `far` だけ触れて動き、離れて戻る。 */
export function strokes(
	t: number,
	{
		from = 0,
		every = 1.6,
		times = 2,
		far = 0.12,
		high = 0.03,
		way = "aside" as "aside" | "along",
	} = {},
): Step {
	const { u } = turnOf(t, from, every, times);
	const back = ramp(u, 0.62, 1);
	return {
		shape: "flat",
		[way]: far * (ease(u, 0, 0.62) - ease(u, 0.62, 1)),
		into: -high * hill(back),
	};
}
/** つまんで持ち上げる。開いて近づき、`from` で点に着いて閉じ、`high` まで上げる。 */
export function lifts(
	t: number,
	{ from = 0.7, long = 0.9, high = 0.16 } = {},
): Step {
	const near = ease(t, from - 0.7, from);
	return {
		shape: ["rim", "pinch", ease(t, from, from + 0.22)],
		up: 0.09 * (1 - near) + high * ease(t, from + 0.28, from + 0.28 + long),
	};
}
/** 手のひらを返す。伏せた手を `to` 度まで上へ向ける。 */
export function turnsOver(
	t: number,
	{
		from = 0,
		long = 0.9,
		to = 170,
	}: Since & { long?: number; to?: number } = {},
): Step {
	const u = ease(t, from, from + long);
	return { shape: ["flat", "open", 0.5 * u], roll: to * u };
}
const fingers = ["fist", "one", "peace", "three", "four", "open"] as const;
/** 指で数える。一から `to`（五まで）へ、`every` 秒ごとに一本ずつ立てる。 */
export function counts(
	t: number,
	{ from = 0, every = 0.7, to = 5 } = {},
): Step {
	const at = clamp((t - from) / every, 0, clamp(to, 0, 5));
	const n = Math.min(Math.floor(at), 4);
	return { shape: [fingers[n]!, fingers[n + 1]!, ease(at - n, 0, 0.3)] };
}
/** 手招きする。手のひらを相手か上へ向けて置き、四本の指を手前へ折る。 */
export function beckons(
	t: number,
	{ from = 0, every = 0.55, times = 3 } = {},
): Step {
	const { u } = turnOf(t, from, every, times);
	const much = hill(u);
	return { shape: ["flat", "hook", 0.9 * much], nod: 26 * much };
}
