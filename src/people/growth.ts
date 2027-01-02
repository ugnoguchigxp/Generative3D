/**
 * Body proportions until adulthood, and how far an adult face and posture
 * have changed before the later signs of age take over.
 */
import { randomOf } from "../algorithms/random";
import type { Person } from "./asked";
import type { Model } from "./model";

export const YOUNGEST = 5;
export const GROWN = 18;

/** Centimetres that girls and boys are tall on the whole, from five years to seventeen (Aichi prefecture, school health survey of 2019). */
const girls = [
	109.1, 115.4, 121.1, 127.1, 132.9, 140.4, 146.4, 151.3, 154.4, 156.4, 157.1,
	157.4, 157.5,
];
const boys = [
	110.2, 116.2, 122.5, 127.8, 133.1, 138.4, 144.9, 152.3, 159.4, 164.8, 168.2,
	169.6, 170.5,
];
/**
 * Centimetres from five years to eighteen, girls and boys together: how tall they are, their head from the chin up, how
 * tall as they sit, and across the shoulders (Snyder and others, Anthropometry of Infants, Children, and Youths, 1977).
 */
const tall = [
	108.3, 114.6, 121.2, 126.9, 133.0, 137.7, 143.3, 148.8, 154.6, 160.1, 164.2,
	168.4, 168.8, 170.9,
];
const heads = [
	17.9, 18.4, 18.7, 18.8, 19.0, 19.5, 19.9, 20.0, 20.3, 20.6, 20.8, 21.3, 21.2,
	21.4,
];
const sitting = [
	60.5, 63.4, 65.8, 68.2, 70.3, 72.1, 74.5, 76.7, 79.7, 82.4, 85.2, 87.7, 88.5,
	89.4,
];
const shoulders = [
	26.8, 28.1, 29.5, 30.7, 32.1, 33.1, 34.4, 35.3, 36.9, 38.6, 39.9, 41.4, 42.0,
	43.2,
];

const clamp = (t: number) => Math.min(1, Math.max(0, t));
/** What a list has for an age, between two of its years as well; before and after it, what it has at its ends. */
function at(list: readonly number[], age: number) {
	const t = Math.min(list.length - 1, Math.max(0, age - YOUNGEST));
	const k = Math.min(list.length - 2, Math.floor(t));
	return list[k]! + (list[k + 1]! - list[k]!) * (t - k);
}
/** How large a part of their height something is, 1 being that of whoever is eighteen. */
const share = (list: readonly number[], age: number) =>
	at(list, age) / at(tall, age) / (list.at(-1)! / tall.at(-1)!);
const legs = sitting.map((n, i) => tall[i]! - n);

/** Of the height that they will have, how much they have by now. */
export function heightAt(age: number, sex: number) {
	if (age >= GROWN) return 1;
	const [girl, boy] = [girls, boys].map(
		(list) => at(list, age) / list.at(-1)!,
	) as [number, number];
	return girl + (boy - girl) * clamp((sex + 1) / 2);
}
/** How many times as large as a grown person somebody is: a child less than once, a giant more. */
export const sizeOf = ({
	age,
	sex,
	times = 1,
}: {
	age: number;
	sex: number;
	times?: number | undefined;
}) => times * heightAt(age, sex);
/** How much of a child's face and flesh they have: all of it at five years, none from eighteen on. */
export const childish = (age: number) =>
	clamp((GROWN - age) / (GROWN - YOUNGEST));
/** Adult changes that merge into the existing older face and posture. */
export const middleAge = (age: number) => {
	// Let the lids and cheeks begin to settle in the thirties, easing
	// towards the same shape at fifty. Keep the older profile unchanged.
	const adult = clamp((age - 28) / 22);
	return Math.min(adult * (1 + 0.65 * (1 - adult)), clamp((72 - age) / 15));
};

/** Effective years for each part of a portrait. The same person keeps the
 * same order of changes across roles, expressions and ages. Leave the
 * child's face and the later signs of age alone. */
export function faceYears({ age, seed, portrait, variety }: Person) {
	const shift = portrait
		? clamp(3 * variety) * clamp((age - 28) / 12) * clamp((64 - age) / 18)
		: 0;
	if (!shift) return { lids: age, cheeks: age, jaw: age, crease: age };
	const draw = randomOf(seed, 613);
	return {
		lids: age + (11 * draw() - 5) * shift,
		cheeks: age + (13 * draw() - 6) * shift,
		jaw: age + (15 * draw() - 8) * shift,
		// The hollow of the cheek often precedes the fine line beside the mouth.
		crease: age - 12 * draw() * shift,
	};
}

/** How much of what sets women and men apart in their build has come: none up to ten years, all of it at seventeen. */
export function ripe(age: number) {
	const t = clamp((age - 10) / 7);
	return t * t * (3 - 2 * t);
}

type Three = [number, number, number];
/** How large each part of them is beside that of a grown body as tall: across, along and from front to back. */
function sizesAt(age: number) {
	const young = childish(age);
	const head = share(heads, age);
	const leg = Math.min(1, share(legs, age));
	const wide = share(shoulders, age);
	return (bone: string): Three => {
		if (/^(head|.*_eye)$/.test(bone)) return [head, head, head];
		// (The neck is short, and as slender as the head is large.)
		if (bone === "neck")
			return [1 - 0.13 * young, 1 - 0.3 * young, 1 - 0.13 * young];
		if (/_(leg|knee)$/.test(bone))
			return [1 + 0.03 * young, leg, 1 + 0.03 * young];
		if (/_(foot|toe_base)$/.test(bone)) return [1 + 0.02 * young, 1, 1];
		if (/_(shoulder|arm|elbow)$/.test(bone))
			return [wide * (1 - 0.03 * young), 1 - 0.04 * young, 1 - 0.04 * young];
		if (/_hand/.test(bone)) {
			const much = 1 - 0.05 * young;
			return [much, much, much];
		}
		// A child's trunk is as deep as it is wide.
		return [wide, 1 - 0.02 * young, 1 + 0.05 * young];
	};
}

/** The lowest and the highest of some places. */
function ends(at: Float32Array) {
	let [low, high] = [Infinity, -Infinity];
	for (let i = 1; i < at.length; i += 3) {
		low = Math.min(low, at[i]!);
		high = Math.max(high, at[i]!);
	}
	return [low, high] as const;
}
/**
 * Gives a grown body the build of an age, as tall as it was: each bone has a size of its own, what hangs on it goes with
 * it, and a corner that several hold lies between where they would have it.
 */
export function younger({ corners, bones }: Model) {
	const { names, parents, of, hold } = bones;
	return (skin: Float32Array, joints: Float32Array, age: number) => {
		if (age >= GROWN) return;
		const sizes = names.map(sizesAt(age));
		const was = joints.slice();
		const [floor, top] = ends(skin);
		// (Each bone comes after the one that it hangs on.)
		for (const [j, up] of parents.entries())
			if (up >= 0)
				for (let k = j * 3; k < j * 3 + 3; k++) {
					const own = up * 3 + (k % 3);
					joints[k] = joints[own]! + (was[k]! - was[own]!) * sizes[up]![k % 3]!;
				}
		for (let v = 0; v < corners; v++) {
			const from = [skin[v * 3]!, skin[v * 3 + 1]!, skin[v * 3 + 2]!];
			for (let k = 0; k < 3; k++) {
				let [sum, all] = [0, 0];
				for (let i = v * 4; i < v * 4 + 4; i++) {
					const j = of[i]!;
					sum +=
						hold[i]! *
						(joints[j * 3 + k]! + (from[k]! - was[j * 3 + k]!) * sizes[j]![k]!);
					all += hold[i]!;
				}
				skin[v * 3 + k] = sum / all;
			}
		}
		const [low, high] = ends(skin);
		const much = (top - floor) / (high - low);
		for (const list of [skin, joints])
			for (let i = 0; i < list.length; i += 3) {
				list[i]! *= much;
				list[i + 1] = floor + (list[i + 1]! - low) * much;
				list[i + 2]! *= much;
			}
	};
}
