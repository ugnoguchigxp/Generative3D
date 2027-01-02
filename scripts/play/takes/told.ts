/** Tells a clip by the numbers of src/acting/takes.ts, at as few moments as will do. */
import { Quaternion, Vector3 } from "three";
import {
	CHANNELS,
	FINE,
	letters,
	type Take,
	through,
	WIDTH,
} from "../../../src/acting/takes";
import { type Clip, copy, EVERY, eased, SIDES, UP } from "./clip";

/** The axis of a turn, as long as it is far; of two that say the same, the one that goes on from the last. */
const axisOf = (q: Quaternion, near?: Vector3) => {
	const it = q.clone();
	if (it.w < 0) it.set(-it.x, -it.y, -it.z, -it.w);
	const s = Math.hypot(it.x, it.y, it.z);
	const angle = 2 * Math.atan2(s, it.w);
	const v = new Vector3(it.x, it.y, it.z);
	if (s > 1e-9) v.multiplyScalar(angle / s);
	if (near && angle > 1e-6) {
		const other = v.clone().multiplyScalar((angle - 2 * Math.PI) / angle);
		if (other.distanceTo(near) < v.distanceTo(near)) return other;
	}
	return v;
};
/** What is slow and low stands: it stays where it is, and its sole lies on the ground. Markers on a shoe tell neither well. */
const STANDS = { slow: 0.8, low: 0.04, wide: 0.04 };

export function standing(clip: Clip): Clip {
	const out = clip.map(copy);
	for (const side of SIDES) {
		const raw = clip.map((f, i) => {
			const [a, b] = [f, clip[i + 1] ?? f].map((it) => it[side].toe) as [
				Vector3,
				Vector3,
			];
			return a.distanceTo(b) / EVERY < STANDS.slow && a.y < STANDS.low ? 1 : 0;
		});
		const wide = Math.round(STANDS.wide / EVERY);
		const firm = raw.map((_, i) => {
			const near = raw.slice(Math.max(0, i - wide), i + wide + 1);
			return eased(near.reduce<number>((a, b) => a + b, 0) / near.length);
		});
		for (let i = 0; i < clip.length;) {
			if (!firm[i]) {
				i++;
				continue;
			}
			// (Where it stands all that time: in the middle of where it seems to.)
			let j = i;
			const sum = new Vector3();
			let all = 0;
			for (; j < clip.length && firm[j]; j++) {
				sum.addScaledVector(clip[j]![side].toe, firm[j]!);
				all += firm[j]!;
			}
			const there = sum.divideScalar(all).setY(0);
			for (; i < j; i++) out[i]![side].toe.lerp(there, firm[i]!);
		}
		for (const [i, f] of out.entries()) {
			const it = f[side];
			it.toe.y = Math.max(0, it.toe.y);
			const ahead = new Vector3(0, 0, 1).applyQuaternion(it.foot);
			const pitch = Math.asin(Math.min(1, Math.max(-1, ahead.y)));
			const yaw = new Quaternion().setFromAxisAngle(
				UP,
				Math.atan2(ahead.x, ahead.z),
			);
			// (A shoe that is all but on the ground does not lie on its side; and one that stands is flat, or up on its toes.)
			const upright = new Vector3(0, 1, 0).applyQuaternion(it.foot).y;
			const rolls = yaw
				.clone()
				.multiply(
					new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -pitch),
				);
			if (upright > 0.2) it.foot.slerp(rolls, 1 - eased(it.toe.y, 0.02, 0.14));
			const flat = firm[i]! * (1 - eased(Math.abs(pitch), 0.1, 0.35));
			it.foot.slerp(yaw, flat);
			it.bend *= 1 - flat;
		}
	}
	return within(out);
}
/** From where the toes begin to the ankle of a foot, and from the middle of the hips to one of them, in lengths of a leg. */
const FOOT = { up: 0.09, back: 0.15 };
const HIP = 0.1;
const LONGEST = 0.972;
/**
 * No leg is longer than it is: over one that stands the hips come down, in good time, and what swings comes nearer.
 * (Otherwise whoever does it has their hips pulled down all at once as a foot lands.)
 */
function within(clip: Clip): Clip {
	const ends = (f: Clip[number], side: (typeof SIDES)[number]) => {
		const ankle = new Vector3(0, FOOT.up, -FOOT.back)
			.applyQuaternion(f[side].foot)
			.add(f[side].toe);
		ankle.y -= FOOT.up;
		const hip = new Vector3(side === "left" ? HIP : -HIP, 0, 0)
			.applyQuaternion(f.pelvis)
			.add(f.hips);
		return { ankle, hip };
	};
	const lowers = clip.map((f) => {
		let much = 0;
		for (const side of SIDES) {
			if (f[side].toe.y > 0.03) continue;
			const { ankle, hip } = ends(f, side);
			const aside = Math.hypot(ankle.x - hip.x, ankle.z - hip.z);
			if (aside > LONGEST) continue;
			const high = Math.sqrt(LONGEST ** 2 - aside ** 2);
			much = Math.max(much, hip.y - ankle.y - high);
		}
		return much;
	});
	const wide = Math.round(0.1 / EVERY);
	const most = lowers.map((_, i) =>
		Math.max(...lowers.slice(Math.max(0, i - wide), i + wide + 1)),
	);
	return clip.map((f, i) => {
		const near = most.slice(Math.max(0, i - wide), i + wide + 1);
		f.hips.y -= near.reduce((a, b) => a + b, 0) / near.length;
		for (const side of SIDES) {
			const { ankle, hip } = ends(f, side);
			const far = ankle.distanceTo(hip);
			if (far > LONGEST + 0.01 && f[side].toe.y > 0.03)
				f[side].toe.add(
					hip.sub(ankle).multiplyScalar((far - LONGEST - 0.01) / far),
				);
		}
		return f;
	});
}

/**
 * `met`: seconds into it at which the ball is met. `near`: how far off it may be, in lengths of a leg, or radians. `busy`:
 * both hands are at a thing, so that nothing is told of the arms.
 */
export function told(
	clip: Clip,
	{
		met,
		near = 0.02,
		most = 64,
		busy,
	}: { met: number; near?: number; most?: number; busy?: true },
): Take & { off: number } {
	let was: number[] | undefined;
	const rows = standing(clip).map((f, i) => {
		const out: number[] = [];
		const put = (v: Vector3) => out.push(v.x, v.y, v.z);
		const turn = (q: Quaternion) =>
			put(axisOf(q, was && new Vector3().fromArray(was, out.length)));
		put(f.hips);
		turn(f.pelvis);
		turn(f.chest);
		for (const side of SIDES) {
			const it = f[side];
			put(it.toe);
			turn(it.foot);
			out.push(it.bend);
			for (const way of ["knee", "upper", "fore", "palm", "fingers"] as const)
				put(busy && way !== "knee" ? UP : it[way]);
		}
		was = out;
		return { second: i * EVERY - met, of: out };
	});
	// Markers tremble: each number by those next to it.
	const smooth = rows.map(({ second, of }, i) => ({
		second,
		of: of.map((_, c) => {
			let [sum, all] = [0, 0];
			for (let k = -4; k <= 4; k++) {
				const row = rows[i + k];
				if (!row) continue;
				const w = Math.exp(-(k * k) / 5);
				sum += w * row.of[c]!;
				all += w;
			}
			return sum / all;
		}),
	}));
	/** What an error is worth: of a place all of it, of a way that an arm has less. */
	const worth = CHANNELS.flatMap(([name, size]) =>
		Array.from({ length: size }, () =>
			/hips$|Foot$/.test(name)
				? 1
				: /Turn|Knee/.test(name)
					? 0.3
					: /Palm|Fingers|Toes/.test(name)
						? 0.08
						: 0.25,
		),
	);
	const kept = new Set([0, smooth.length - 1, Math.round(met / EVERY)]);
	let off = 0;
	for (;;) {
		const own = [...kept].sort((a, b) => a - b).map((i) => smooth[i]!);
		let worst = { i: -1, much: 0 };
		for (const [i, { second, of }] of smooth.entries()) {
			if (kept.has(i)) continue;
			const is = through(own, second);
			let much = 0;
			for (let c = 0; c < of.length; c++)
				much = Math.max(much, Math.abs(of[c]! - is[c]!) * worth[c]!);
			if (much > worst.much) worst = { i, much };
		}
		off = worst.much;
		if (off < near || kept.size >= most) break;
		kept.add(worst.i);
	}
	const own = [...kept].sort((a, b) => a - b).map((i) => smooth[i]!);
	const all: number[] = [];
	for (let c = 0; c < WIDTH; c++) {
		let last = 0;
		for (const { of } of own) {
			const now = Math.round(of[c]! * FINE[c]!);
			all.push(now - last);
			last = now;
		}
	}
	return {
		moments: own.map(({ second }) => Math.round(second * 1000) / 10),
		told: letters(all),
		off,
	};
}
