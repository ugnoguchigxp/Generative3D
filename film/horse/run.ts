/** A transverse gallop. Angles below are in the sagittal plane, positive forward from vertical down. */
import type { Horse, Bone } from "../../src/algorithms/horse";
import {
	placeIn,
	poseOf,
	square,
	type Pose,
} from "../../src/algorithms/horse/motion/stance";
import { pitched } from "../../src/algorithms/horse/motion/turn";
import { beats, stride, wrap, reach } from "../gallop";

const rad = Math.PI / 180;
const clip = (x: number) => Math.max(-1, Math.min(1, x));
const smooth = (x: number) => x * x * (3 - 2 * x);
type Leg = [number, number, number, number, number, number];
type Key = [number, Leg];
/** Free swing: all the bones keep their length, the front carpus folds ahead, hock behind. */
function between(keys: Key[], time: number) {
	const i = keys.findLastIndex(([t]) => t <= time);
	const [ta, a] = keys[i]!,
		[tb, b] = keys[i + 1]!;
	const dt = tb - ta,
		u = (time - ta) / dt;
	return a.map((angle, k) => {
		function slope(j: number) {
			const prev = keys[j - 1]!,
				cur = keys[j]!,
				next = keys[j + 1]!;
			const back = (cur[1][k]! - prev[1][k]!) / (cur[0] - prev[0]);
			const ahead = (next[1][k]! - cur[1][k]!) / (next[0] - cur[0]);
			return back * ahead <= 0 ? 0 : (2 * back * ahead) / (back + ahead);
		}
		return (
			angle +
			(b[k]! - angle) * smooth(u) +
			u * (1 - u) * dt * ((1 - u) * slope(i) - u * slope(i + 1))
		);
	}) as Leg;
}
function trunk(h: Horse, f: number) {
	const s = square(),
		theta = (f * Math.PI * 2) / 11;
	s.root = [0, -0.089 + 0.06 * Math.cos(theta - 1.15), 0];
	s.pitch = 0.077 * Math.cos(theta - 0.78);
	s.low = 0.232 + 0.057 * Math.sin(theta + 1.5);
	s.nose = -0.104 - 0.049 * Math.cos(theta);
	s.curl = 0.03;
	const p = poseOf(h, s);
	p.turns.tail1 = pitched(0.383 + 0.07 * Math.sin(theta));
	p.turns.tail2 = pitched(0.364 + 0.066 * Math.sin(theta - 1));
	p.turns.tail3 = pitched(0.224 + 0.055 * Math.sin(theta - 2.2));
	p.turns.tail4 = pitched(0.14 + 0.062 * Math.sin(theta - 3.2));
	p.turns.tail5 = pitched(-0.065 + 0.103 * Math.sin(theta - 4));
	p.turns.tail6 = pitched(-0.089 + 0.121 * Math.sin(theta - 4.7));
	return { p, pitch: s.pitch };
}

function limb(h: Horse, { foot, down, up }: (typeof beats)[number]) {
	const fore = foot[1] === "F",
		side = foot[0]!;
	const bones = (
		fore
			? ["scapula", "humerus", "forearm", "cannon", "pastern", "hoof"]
			: ["femur", "tibia", "shank", "ankle", "heel"]
	).map((n) => (n + side) as Bone);
	const at = bones.map((n) => h.bones.find((b) => b.name === n)!.at);
	const segments = at.slice(1).map((p, i) => {
		const y = p[1] - at[i]![1],
			z = p[2] - at[i]![2];
		return { length: Math.hypot(y, z), angle: Math.atan2(z, -y) };
	});
	const len = (i: number) => segments[i]!.length;
	const dt = up - down;
	const tip = at.at(-1)![1];
	// During support the hoof is fixed. Find rotations backwards from the planted foot;
	// the upper leg turns to give the long lower bones room to reach the fetlock.
	function contact(t: number): Leg {
		const { p } = trunk(h, t + down);
		const base = placeIn(h.skeleton, p, bones[0]!, at[0]!);
		const ankle = segments.at(-1)!;
		const u = t / dt;
		const theta =
			ankle.angle +
			(fore ? 0.43 : 0.12) * (1 - u) ** 2 +
			(fore ? 0.69 : 0.6) * Math.sin(Math.PI * u);
		const targetY = tip + Math.cos(theta) * ankle.length;
		const targetZ =
			reach(foot) - (stride * t) / 11 - Math.sin(theta) * ankle.length;
		let y = base[1] - targetY,
			z = targetZ - base[2];
		const sc = fore
			? (54 -
					61 * u +
					19 * Math.sin(u * Math.PI) -
					(foot === "LF" ? 10 : 4) * u ** 3) *
				rad
			: 0;
		if (fore) {
			y -= len(0) * Math.cos(sc);
			z -= len(0) * Math.sin(sc);
		}
		const a = len(+fore),
			b = len(+fore + 1),
			c = len(+fore + 2);
		const r = Math.hypot(y, z),
			center = Math.atan2(z, y);
		const allowed = Math.acos(
			clip((r * r + a * a - (b + c) ** 2) / (2 * a * r)),
		);
		const upper = fore
			? center - allowed
			: Math.min(
					(61 - 68 * u - 11 * Math.sin(Math.PI * u)) * rad,
					center + allowed,
				);
		y -= Math.cos(upper) * a;
		z -= Math.sin(upper) * a;
		const d = Math.hypot(y, z),
			dir = Math.atan2(z, y);
		const bend = Math.acos(clip((b * b + d * d - c * c) / (2 * b * d)));
		const mid = dir + (fore ? 1 : -1) * bend;
		const lower = Math.atan2(z - b * Math.sin(mid), y - b * Math.cos(mid));
		return [sc, upper, mid, lower, theta, 0];
	}
	const air = 11 - dt;
	const curve: Key[] = [
		[-0.08, contact(dt - 0.08)],
		[0, contact(dt)],
		...(fore
			? [
					[0.09, [9, -68, -6, -84, -64, -48]],
					[0.27, [26, -64, 30, -81, -81, -80]],
					[0.45, [45, -53, 66, -60, -81, -72]],
					[0.62, [54, -36, 78, -39, -51, -53]],
					[0.77, [59, -20, 65, 28, 5, -9]],
					[0.89, [59, -20, 52, 50, 38, 11]],
				]
			: [
					[0.095, [0, -24, -68, -53, -65, -46]],
					[0.29, [0, -6, -83, -46, -68, -67]],
					[0.48, [0, 41, -75, 13, -51, -64]],
					[0.68, [0, 65, -48, 43, -23, -38]],
					[0.83, [0, 71, -20, 38, 3, -13]],
					[0.93, [0, 68, -15, 32, 32, 1]],
				]
		).map(
			(k) =>
				[(k[0] as number) * air, (k[1] as number[]).map((a) => a * rad)] as Key,
		),
		[air, contact(0)],
		[air + 0.08, contact(0.08)],
	];
	return (p: Pose, f: number, pitch: number) => {
		const t = wrap(f - down);
		const angles = t <= dt ? contact(t) : between(curve, t - dt);
		// At the transition between planted and swinging, do not let the toe dip below the track.
		if (t > dt) {
			const base = placeIn(h.skeleton, p, bones[0]!, at[0]!);
			const offset = fore ? 0 : 1;
			const minHeight = () =>
				base[1] -
				segments.reduce(
					(sum, v, i) => sum + v.length * Math.cos(angles[i + offset]!),
					0,
				) -
				tip * Math.cos(angles[5]!) +
				0.129 * Math.min(0, Math.sin(angles[5]!));
			const u = (t - dt) / (11 - dt);
			const floor = 0.087 * Math.min(1, u * 14, (1 - u) * 14);
			for (let k = 0; k < 5 && minHeight() < floor; k++) {
				const flex = fore ? 3 : u > 0.78 ? 3 : 2;
				const dir = angles[flex]! > 0 ? 1 : -1;
				angles[flex]! +=
					(dir * (floor - minHeight())) /
					Math.max(
						0.18,
						len(flex - offset) * Math.abs(Math.sin(angles[flex]!)),
					);
			}
		}
		let previous = pitch;
		for (let i = 0; i < bones.length; i++) {
			const abs = (segments[i]?.angle ?? 0) - angles[i + (fore ? 0 : 1)]!;
			p.turns[bones[i]!] = pitched(abs - previous);
			previous = abs;
		}
	};
}

export function galloping(h: Horse) {
	const legs = beats.map((b) => limb(h, b));
	return (f: number) => {
		const { p, pitch } = trunk(h, f);
		for (const set of legs) set(p, f, pitch);
		return p;
	};
}
