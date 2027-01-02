/**
 * A hand close beside its neck: the neck has to fold to get its mouth there, which the straight search of its motion
 * does not find, and it ends past the hand. Here it is looked for from a neck that is folded already, and it folds
 * before it turns, so that the head does not sweep through whoever holds the hand out.
 */
import type { HorseAct } from "../../algorithms/horse/motion/acts";
import {
	type Built,
	muzzleAt,
	reached,
	type Stance,
} from "../../algorithms/horse/motion/stance";
import { clamp, gently, smooth, type V } from "../../algorithms/vector";

/** `low`, `curl`, `left` and `nose`, and how far each may go. */
type Held = [number, number, number, number];
const MOST = [
	[-0.75, 2.3],
	[-0.8, 1],
	[-1.9, 1.9],
	[-0.12, 0.6],
] as const;
/** How much the motion itself holds its nose down as it takes something. */
const NOSE = -0.12;
/** Metres nearer to it than the middle of what is held, for a horse of `HIGH`: its lips take the near end. */
const SHORT = 0.08;
const HIGH = 1.62;

const dot = (one: readonly number[], other: readonly number[]) =>
	one.reduce((sum, much, i) => sum + much * other[i]!, 0);
/** What solves so many equations: `a` is the same both ways and has no nought along its middle. */
function solved(a: number[][], b: number[]) {
	const many = b.length;
	for (let i = 0; i < many; i++)
		for (let j = i + 1; j < many; j++) {
			const f = a[j]![i]! / a[i]![i]!;
			for (let k = i; k < many; k++) a[j]![k]! -= f * a[i]![k]!;
			b[j]! -= f * b[i]!;
		}
	for (let i = many - 1; i >= 0; i--) {
		for (let k = i + 1; k < many; k++) b[i]! -= a[i]![k]! * b[k]!;
		b[i]! /= a[i]![i]!;
	}
	return b;
}

const off = (horse: Built, [low, curl, left, nose]: Held, to: V) => {
	const at = muzzleAt(horse, { low, curl, left, nose, tilt: 0 });
	return Math.hypot(at[0] - to[0], at[1] - to[1], at[2] - to[2]);
};

/** How little it likes to bend, against metres that its mouth is off; and how much it is held back at each step. */
const [EASE, DAMP, STEPS] = [0.022, 0.02, 30] as const;
/** Metres to one side of its middle from which on it holds its neck all to that side as it begins to look. */
const ASIDE = 0.25;
/**
 * From one way to hold the neck, and by so many steps whatever comes of them: as the hand sways, the neck goes with it,
 * and does not leap from one way that would do to another.
 */
function sought(horse: Built, to: V): Held {
	const far = (it: Held) => {
		const at = muzzleAt(horse, {
			low: it[0],
			curl: it[1],
			left: it[2],
			nose: it[3],
			tilt: 0,
		});
		return [
			...at.map((much, i) => much - to[i]!),
			...[it[0], it[1], it[3]].map((much) => EASE * much),
		];
	};
	const own: Held = [0.2, 0, 1.3 * Math.tanh(to[0] / ASIDE), 0.2];
	for (let step = 0; step < STEPS; step++) {
		const now = far(own);
		const E = 1e-3;
		const by = own.map((_, i) => {
			const next: Held = [...own];
			next[i]! += E;
			return far(next).map((much, k) => (much - now[k]!) / E);
		});
		const goes = solved(
			by.map((one, i) =>
				by.map((other, j) => dot(one, other) + (i === j ? DAMP : 0)),
			),
			by.map((one) => -dot(one, now)),
		);
		for (let i = 0; i < 4; i++)
			own[i] = clamp(own[i]! + clamp(goes[i]!, -0.4, 0.4), ...MOST[i]!);
	}
	return own;
}

/** Puts its neck so that it gets to what it takes, if the way its motion has it there misses by much. */
export function folded(
	horse: Built,
	now: Stance,
	acts: readonly HorseAct[],
	second: number,
) {
	for (const { how, from, lasts, to } of acts) {
		const u = second - from;
		if (how !== "eat" || !to || u <= 0 || u >= lasts) continue;
		// (As its motion goes there and back.)
		const takes = Math.min(1.1, lasts * 0.4);
		const w = gently(u / 0.7) * (1 - gently((u - takes) / 0.8));
		if (w <= 0) continue;
		const [x, , z] = horse.skeleton.spots.neck1;
		const flat = Math.hypot(to[0] - x, to[2] - z) || 1;
		const short = (SHORT * horse.measures.high) / HIGH;
		const near: V = [
			to[0] - ((to[0] - x) / flat) * short,
			to[1],
			to[2] - ((to[2] - z) / flat) * short,
		];
		const theirs = reached(horse, to, NOSE);
		const its: Held = [theirs.low, theirs.curl, theirs.left, NOSE];
		const mine = sought(horse, near);
		const part = smooth(
			0.05,
			0.15,
			off(horse, its, near) - off(horse, mine, near),
		);
		if (!part) continue;
		const goes = [w, 1 - (1 - w) ** 2, w * w, w];
		const by = (i: 0 | 1 | 2 | 3) => part * (goes[i]! * mine[i] - w * its[i]);
		now.low += by(0);
		now.curl += by(1);
		now.left += by(2);
		now.nose += by(3);
	}
}
