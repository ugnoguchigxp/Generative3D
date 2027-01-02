/**
 * What somebody does, frame by frame, freed of who was recorded at it: places in lengths of a leg, turns, and the ways of
 * the limbs. Such clips are cut out of the recordings, put one after the other, and changed where a move has none.
 */
import { Quaternion, Vector3 } from "three";
import type { Side } from "../../../src/people";
import type { Recorded } from "./bvh";

export const UP = new Vector3(0, 1, 0);
export const SIDES = ["left", "right"] as const;
/** Seconds of a frame. */
export const EVERY = 1 / 120;
const RAD = Math.PI / 180;

export type Limb = {
	/** Where its toes begin, how the foot is turned, and how far the toes are bent against it. */
	toe: Vector3;
	foot: Quaternion;
	bend: number;
	/** Which way the knee looks. */
	knee: Vector3;
	/** Which ways the arm goes, its palm looks and its fingers go, all as the breast has it. */
	upper: Vector3;
	fore: Vector3;
	palm: Vector3;
	fingers: Vector3;
};
export type Frame = {
	/** The middle between both thighs. */
	hips: Vector3;
	pelvis: Quaternion;
	/** Against the pelvis. */
	chest: Quaternion;
} & Record<Side, Limb>;
export type Clip = Frame[];

const WAYS = ["knee", "upper", "fore", "palm", "fingers"] as const;
export const copy = (f: Frame): Frame => {
	const limb = (it: Limb): Limb => ({
		toe: it.toe.clone(),
		foot: it.foot.clone(),
		bend: it.bend,
		knee: it.knee.clone(),
		upper: it.upper.clone(),
		fore: it.fore.clone(),
		palm: it.palm.clone(),
		fingers: it.fingers.clone(),
	});
	return {
		hips: f.hips.clone(),
		pelvis: f.pelvis.clone(),
		chest: f.chest.clone(),
		left: limb(f.left),
		right: limb(f.right),
	};
};
export function mixed(a: Frame, b: Frame, much: number): Frame {
	const out = copy(a);
	out.hips.lerp(b.hips, much);
	out.pelvis.slerp(b.pelvis, much);
	out.chest.slerp(b.chest, much);
	for (const side of SIDES) {
		const [to, own] = [b[side], out[side]];
		own.toe.lerp(to.toe, much);
		own.foot.slerp(to.foot, much);
		own.bend += (to.bend - own.bend) * much;
		for (const way of WAYS) own[way] = swung(own[way], to[way], much);
	}
	return out;
}
/** From one way to another about one axis. */
function swung(a: Vector3, b: Vector3, much: number) {
	const turn = new Quaternion().setFromUnitVectors(a, b);
	return a.clone().applyQuaternion(new Quaternion().slerp(turn, much));
}
export const eased = (x: number, from = 0, to = 1) => {
	const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
	return t * t * (3 - 2 * t);
};
/** 0, then 1 from `a` to `b`, then 0 again, with so many seconds for each. */
export const during = (
	t: number,
	a: number,
	b: number,
	comes = 0.25,
	goes = comes,
) => eased(t, a - comes, a) * (1 - eased(t, b, b + goes));

const AXES = {
	x: new Vector3(1, 0, 0),
	y: UP,
	z: new Vector3(0, 0, 1),
};
/** So many degrees about one axis. */
export const about = (axis: keyof typeof AXES, degrees: number) =>
	new Quaternion().setFromAxisAngle(AXES[axis], degrees * RAD);
/** Which way a turn looks, in radians round from ahead. Whoever lies on their front looks where their head is. */
export const yawOf = (q: Quaternion) => {
	const ahead = new Vector3(0, 0, 1).applyQuaternion(q);
	ahead.addScaledVector(UP.clone().applyQuaternion(q), -ahead.y);
	return Math.atan2(ahead.x, ahead.z);
};

type Floor = { toe: number; ankle: number; pitch: Record<Side, number> };
const floors = new WeakMap<Recorded, Floor>();
const LEGS = { left: "Left", right: "Right" } as const;
/** How high toes and ankles are that stand, and how the recording has a foot turned that lies flat. */
function floorOf(motion: Recorded): Floor {
	let own = floors.get(motion);
	if (own) return own;
	const every = Array.from(
		{ length: Math.floor((motion.frames - 6) / 4) },
		(_, i) => 4 + 4 * i,
	);
	// (While they are on their feet.)
	const tall = Math.max(...every.map((f) => motion.at("Hips", f).y));
	const all = every.filter((f) => motion.at("Hips", f).y > 0.7 * tall);
	const low = (joint: string) =>
		all
			.map((f) =>
				Math.min(...SIDES.map((s) => motion.at(LEGS[s] + joint, f).y)),
			)
			.sort((a, b) => a - b)[Math.floor(all.length * 0.08)]!;
	const [toe, ankle] = [low("ToeBase"), low("Foot")];
	const pitch = Object.fromEntries(
		SIDES.map((s) => {
			const still = all
				.filter(
					(f) =>
						motion.at(`${LEGS[s]}Foot`, f).y < ankle + 0.025 &&
						motion
							.at(`${LEGS[s]}ToeBase`, f)
							.distanceTo(motion.at(`${LEGS[s]}ToeBase`, f + 1)) /
							motion.every <
							0.35,
				)
				.map((f) => {
					const turn = motion.turn(`${LEGS[s]}Foot`, f);
					return Math.asin(new Vector3(0, 0, 1).applyQuaternion(turn).y);
				})
				.sort((a, b) => a - b);
			return [s, still[still.length >> 1] ?? 0];
		}),
	) as Record<Side, number>;
	own = { toe, ankle, pitch };
	floors.set(motion, own);
	return own;
}

/**
 * Which ways the halves of an arm go. One that is all but straight says nothing of where its elbow points: then by how the
 * upper arm is rolled, and it is told a little bent.
 */
const LEAST = 0.2;
function bent(
	[shoulder, elbow, hand]: Vector3[],
	points: Vector3,
): [Vector3, Vector3] {
	const line = hand!.clone().sub(shoulder!).normalize();
	const [a, b] = [elbow!.clone().sub(shoulder!), hand!.clone().sub(elbow!)];
	const long = b.length() / a.length();
	const upper = a.normalize();
	const off = upper.clone().addScaledVector(line, -upper.dot(line));
	const much = off.length();
	if (much > 0.3) return [upper, b.normalize()];
	const rolled = points
		.clone()
		.addScaledVector(line, -points.dot(line))
		.normalize();
	const way = rolled.lerp(off.normalize(), eased(much, 0.05, 0.3)).normalize();
	const least = Math.max(much, LEAST + 0.33 * much);
	const half = (m: number) =>
		line
			.clone()
			.multiplyScalar(Math.sqrt(1 - m * m))
			.addScaledVector(way, m);
	return [half(least), half(-Math.min(0.9, least / long))];
}

/** Frames of a recording. They begin it at the origin, and face ahead at frame `faces`, or where a joint then goes. */
export function cut(
	motion: Recorded,
	first: number,
	last: number,
	faces:
		| number
		| { joint: string; from: number; to: number }
		| { yaw: number } = first,
): Clip {
	const leg = motion.long("LeftLeg") + motion.long("LeftFoot");
	const floor = floorOf(motion);
	let yaw: number;
	if (typeof faces === "number") yaw = yawOf(motion.turn("Hips", faces));
	else if ("yaw" in faces) yaw = faces.yaw;
	else {
		const [a, b] = [faces.from, faces.to].map((f) =>
			motion.at(faces.joint, f),
		) as [Vector3, Vector3];
		yaw = Math.atan2(b.x - a.x, b.z - a.z);
	}
	const round = new Quaternion().setFromAxisAngle(UP, -yaw);
	const back = (v: Vector3) => v.applyQuaternion(round);
	const turned = (name: string, f: number) =>
		motion.turn(name, f).premultiply(round);
	const middle = (f: number) =>
		motion
			.at("LeftUpLeg", f)
			.add(motion.at("RightUpLeg", f))
			.multiplyScalar(0.5);
	const origin = middle(first).setY(0);
	const place = (v: Vector3) => back(v.sub(origin)).divideScalar(leg);
	return Array.from({ length: last - first + 1 }, (_, i) => {
		const f = first + i;
		const pelvis = turned("Hips", f);
		const chest = turned("Spine1", f);
		const inChest = (v: Vector3) => v.applyQuaternion(chest.clone().invert());
		const limb = (side: Side): Limb => {
			const name = LEGS[side];
			const g = side === "left" ? 1 : -1;
			const [hip, knee, ankle] = ["UpLeg", "Leg", "Foot"].map((it) =>
				motion.at(name + it, f),
			) as [Vector3, Vector3, Vector3];
			const toe = motion.at(`${name}ToeBase`, f);
			toe.y -= floor.toe;
			const level = new Quaternion().setFromAxisAngle(
				AXES.x,
				floor.pitch[side],
			);
			const foot = turned(`${name}Foot`, f).multiply(level);
			const toes = turned(`${name}ToeBase`, f).multiply(level);
			const curls = foot.clone().invert().multiply(toes);
			const line = ankle.clone().sub(hip).normalize();
			const bends = knee.clone().sub(hip);
			bends.addScaledVector(line, -bends.dot(line));
			// (A straight leg says nothing of where its knee looks: then by where the thigh does.)
			const looks = back(
				new Vector3(0, 0, 1).applyQuaternion(motion.turn(`${name}UpLeg`, f)),
			);
			const sure = Math.min(1, bends.length() / 0.06);
			const [shoulder, elbow, hand] = ["Arm", "ForeArm", "Hand"].map((it) =>
				motion.at(name + it, f),
			) as [Vector3, Vector3, Vector3];
			const held = turned(`${name}Hand`, f);
			const points = back(
				new Vector3(0, 0, -1).applyQuaternion(motion.turn(`${name}Arm`, f)),
			);
			const [upper, fore] = bent([shoulder, elbow, hand].map(back), points);
			return {
				toe: place(toe),
				foot,
				bend: 2 * Math.atan2(curls.x, curls.w),
				knee: back(bends.normalize())
					.multiplyScalar(sure)
					.addScaledVector(looks, 1 - sure)
					.normalize(),
				upper: inChest(upper),
				fore: inChest(fore),
				palm: inChest(new Vector3(0, -1, 0).applyQuaternion(held)),
				fingers: inChest(new Vector3(g, 0, 0).applyQuaternion(held)),
			};
		};
		const hips = middle(f);
		// (Their hips by the ankles: with those on the ground, a leg is as long as it is.)
		hips.y -= floor.ankle;
		return {
			hips: place(hips),
			pelvis,
			chest: pelvis.clone().invert().multiply(chest),
			left: limb("left"),
			right: limb("right"),
		};
	});
}

/** The same the other way round: what the right did the left does. */
export function mirrored(clip: Clip): Clip {
	const way = (v: Vector3) => new Vector3(-v.x, v.y, v.z);
	const turn = (q: Quaternion) => new Quaternion(q.x, -q.y, -q.z, q.w);
	const limb = (it: Limb): Limb => ({
		toe: way(it.toe),
		foot: turn(it.foot),
		bend: it.bend,
		knee: way(it.knee),
		upper: way(it.upper),
		fore: way(it.fore),
		palm: way(it.palm),
		fingers: way(it.fingers),
	});
	return clip.map((f) => ({
		hips: way(f.hips),
		pelvis: turn(f.pelvis),
		chest: turn(f.chest),
		left: limb(f.right),
		right: limb(f.left),
	}));
}
/** The frame at a second of it. */
export function frameAt(clip: Clip, second: number): Frame {
	const n = Math.min(clip.length - 1, Math.max(0, second / EVERY));
	const k = Math.min(clip.length - 2, Math.floor(n));
	return mixed(clip[k]!, clip[k + 1]!, n - k);
}
/** As fast as is told: pairs of a second, and the second of the clip that is then shown. It never jerks between them. */
export function timed(
	clip: Clip,
	keys: readonly (readonly [second: number, shows: number])[],
): Clip {
	const last = keys.length - 1;
	const slope = (k: number) =>
		k < 0 || k >= last
			? undefined
			: (keys[k + 1]![1] - keys[k]![1]) / (keys[k + 1]![0] - keys[k]![0]);
	const at = (k: number) => {
		const [a, b] = [slope(k - 1), slope(k)];
		if (a === undefined) return b!;
		if (b === undefined) return a;
		return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
	};
	const [from, to] = [keys[0]![0], keys[last]![0]];
	return Array.from({ length: Math.round((to - from) / EVERY) + 1 }, (_, i) => {
		const t = Math.min(to, from + i * EVERY);
		let k = keys.findIndex(([second]) => second > t) - 1;
		if (k < 0) k = last - 1;
		const [[t0, a], [t1, b]] = [keys[k]!, keys[k + 1]!];
		const long = t1 - t0;
		const s = (t - t0) / long;
		return frameAt(
			clip,
			a * (1 + 2 * s) * (1 - s) ** 2 +
				at(k) * long * s * (1 - s) ** 2 +
				b * s * s * (3 - 2 * s) +
				at(k + 1) * long * s * s * (s - 1),
		);
	});
}
/** Turned about the origin, so many radians, and then moved. */
export function moved(clip: Clip, yaw: number, by: Vector3): Clip {
	const turn = new Quaternion().setFromAxisAngle(UP, yaw);
	return clip.map((f) => {
		const out = copy(f);
		out.hips.applyQuaternion(turn).add(by);
		out.pelvis.premultiply(turn);
		for (const side of SIDES) {
			const it = out[side];
			it.toe.applyQuaternion(turn).add(by);
			it.foot.premultiply(turn);
			it.knee.applyQuaternion(turn);
		}
		return out;
	});
}
/**
 * One clip and then another, over which the first goes into the second in `over` seconds. The second goes on where the
 * first is; `yaw`: which way it then faces, if not as the first does.
 */
export function joined(a: Clip, b: Clip, over: number, yaw?: number): Clip {
	const n = Math.min(Math.round(over / EVERY), a.length - 1, b.length - 1);
	const [end, start] = [a[a.length - 1 - (n >> 1)]!, b[n >> 1]!];
	const turn = (yaw ?? yawOf(end.pelvis)) - yawOf(start.pelvis);
	const from = start.hips.clone().applyAxisAngle(UP, turn);
	const on = moved(b, turn, end.hips.clone().sub(from).setY(0));
	return [
		...a.slice(0, a.length - n),
		...a
			.slice(a.length - n)
			.map((f, i) => mixed(f, on[i]!, eased((i + 1) / (n + 1)))),
		...on.slice(n),
	];
}
/** Changes each frame by its second. */
export const changed = (
	clip: Clip,
	how: (frame: Frame, second: number) => void,
): Clip =>
	clip.map((f, i) => {
		const out = copy(f);
		how(out, i * EVERY);
		return out;
	});
/** How far it goes, as much as is told: what stands still stands. */
export const scaled = (clip: Clip, much: number): Clip => {
	const o = clip[0]!.hips;
	return changed(clip, (f) => {
		for (const v of [f.hips, f.left.toe, f.right.toe]) {
			v.x = o.x + (v.x - o.x) * much;
			v.z = o.z + (v.z - o.z) * much;
		}
	});
};
/** Bends the breast, in degrees: ahead, round to the left, and to the left side; both arms go along. */
export const leans = (f: Frame, ahead: number, round = 0, side = 0) =>
	f.chest.multiply(
		about("y", round).multiply(about("z", -side)).multiply(about("x", ahead)),
	);
/** Brings an arm to where it is told, so much: which way its halves go, its palm looks and its fingers go. */
export function reaches(
	limb: Limb,
	much: number,
	to: Partial<
		Record<"upper" | "fore" | "palm" | "fingers", [number, number, number]>
	>,
) {
	if (!much) return;
	for (const [name, at] of Object.entries(to))
		limb[name as "upper"] = swung(
			limb[name as "upper"],
			new Vector3(...at).normalize(),
			much,
		);
}
/** The same, told as the ground has it. */
export function reachesTo(
	f: Frame,
	side: Side,
	much: number,
	to: Parameters<typeof reaches>[2],
) {
	const back = f.pelvis.clone().multiply(f.chest).invert();
	const own = Object.entries(to).map(([name, at]) => [
		name,
		new Vector3(...at).applyQuaternion(back).toArray(),
	]);
	reaches(f[side], much, Object.fromEntries(own));
}
/** Walks them to where they began, by a clip of somebody who walks, backwards or to a side or ahead. */
export function home(clip: Clip, backwards: Clip, over = 0.4): Clip {
	const end = clip.at(-1 - Math.round(over / EVERY / 2))!.hips;
	const far = Math.hypot(end.x, end.z);
	// (By then the walk has begun.)
	const begun = Math.round(over / EVERY) >> 1;
	const [a, b] = [backwards[begun]!.hips, backwards.at(-1)!.hips];
	const own = Math.hypot(b.x - a.x, b.z - a.z);
	// Where they go is away from where the walk faces: that is straight away from the origin.
	const goes = Math.atan2(a.x - b.x, a.z - b.z);
	const walk = scaled(backwards, far / own);
	const faces = Math.atan2(end.x, end.z) + yawOf(walk[0]!.pelvis) - goes;
	return joined(clip, walk, over, faces);
}
