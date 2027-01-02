/**
 * Baseball and football: whoever does it goes through the poses of ./ballgame-poses.ts, and the ball is where a hand,
 * a foot, a head or a bat meets it, at the second that ../play/ballgames.ts tells.
 */
import { Matrix4, Quaternion, Vector3 } from "three";
import { BALL_MOVES, type BallMove, FLIES } from "../play/ballgames";
import type { Side } from "../people";
import { arm, handAt, type How, laid } from "./arms";
import { type Keyed, type Pose, poses } from "./ballgame-poses";
import type { Built } from "./built";
import type { Feet } from "./footwork";
import { stood } from "./legs";
import { sideOf, type Way } from "./poses";
import { type Caught, caughtAt, type Take } from "./takes";
import { takes } from "./takes-told";
import { deepIn, farAt } from "./trunk";
import {
	about,
	all,
	Bones,
	clamp,
	eased,
	frame,
	inverse,
	mix,
	X,
	Y,
	Z,
} from "./turns";

/** Who does it so many seconds after they began; `side` is their strong hand and foot. */
export type Playing = {
	how: BallMove;
	much: number;
	since: number;
	long: number;
	side: Side;
	/** Metres across the ball. */
	wide: number;
	/** Where a ball lies in the glove on the other hand, from the wrist along it and out of the palm. */
	pocket?: { along: number; out: number };
	/** Where a ball comes from, or goes, in their own frame. */
	to?: Vector3;
	/** Somebody who is there sends it; and the second of theirs at which another has it. */
	sent?: true;
	until?: number;
	/** Another has hit it before it came to them: there is none. */
	lost?: true;
	/** How far they have gone, of whoever does it on the way. */
	gone?: number;
	pace?: number;
};
/** Metres across either ball. */
export const BALLS = { baseball: 0.0735, football: 0.22 };
const THROWN: ReadonlySet<BallMove> = new Set([
	"pitch",
	"pitch-side",
	"pitch-under",
	"throw-ball",
	"catch-ball",
	"scoop-ball",
	"catch-low",
	"knee-catch",
]);
/** Those with the ball in the hand that throws until it goes, and those with a bat. */
const PITCHED: ReadonlySet<BallMove> = new Set([
	"pitch",
	"pitch-side",
	"pitch-under",
	"throw-ball",
]);
export const BATTED: ReadonlySet<BallMove> = new Set([
	"bat",
	"swing-miss",
	"bunt",
]);
/** Whoever does it, by what is known of them. */
export function playing(
	now: Pick<Playing, "how" | "much" | "since" | "long">,
	{
		plays: { strong, throws, pocket },
		...more
	}: Pick<Built, "plays"> &
		Pick<Playing, "to" | "sent" | "until" | "lost" | "gone" | "pace">,
): Playing {
	const thrown = THROWN.has(now.how);
	const small = thrown || BATTED.has(now.how);
	return {
		...now,
		...more,
		side: thrown ? throws : strong,
		wide: BALLS[small ? "baseball" : "football"],
		...(thrown && pocket && { pocket }),
	};
}
const across = (side: Side): Side => (side === "left" ? "right" : "left");

type Ten = [
	number,
	number,
	number,
	number,
	number,
	number,
	number,
	number,
	number,
	number,
];
/** All numbers of a pose in one row, in the order of these, and how many each has. */
const PARTS = {
	hips: 3,
	turn: 3,
	back: 3,
	strong: 5,
	other: 5,
	bat: 9,
	ball: 10,
	open: 1,
	nod: 1,
} as const;
type Row = { second: number; of: number[] };
const rowsIn = (all: readonly Keyed[]): Row[] =>
	all.map(([second, pose]) => ({
		second,
		of: Object.entries(PARTS).flatMap(([name, size]) => {
			const own = [pose[name as keyof Pose] ?? []].flat(3) as number[];
			return Array.from({ length: size }, (_, k) => own[k] ?? 0);
		}),
	}));
const rows = new Map<string, Row[]>();
const rowsOf = (how: BallMove, all: readonly Keyed[]) => {
	let own = rows.get(how);
	if (!own) rows.set(how, (own = rowsIn(all)));
	return own;
};
/**
 * The pose at a second: through all of them without a stop, but nowhere beyond two that are next to each other, so that
 * a foot which stands in both stays where it is.
 */
function poseAt(all: readonly Row[], t: number): number[] {
	const last = all.length - 1;
	if (t <= all[0]!.second) return all[0]!.of;
	if (t >= all[last]!.second) return all[last]!.of;
	const k = all.findIndex(({ second }) => second > t) - 1;
	const [a, b] = [all[k]!, all[k + 1]!];
	const long = b.second - a.second;
	const s = (t - a.second) / long;
	return a.of.map((from, i) => {
		const slope = (n: number) => {
			const [p, q] = [all[n], all[n + 1]];
			return p && q ? (q.of[i]! - p.of[i]!) / (q.second - p.second) : 0;
		};
		const at = (n: number) => {
			const [before, after] = [slope(n - 1), slope(n)];
			if (before * after <= 0) return 0;
			return (2 * before * after) / (before + after);
		};
		const to = b.of[i]!;
		const [m, n] = [at(k) * long, at(k + 1) * long];
		return (
			from * (1 + 2 * s) * (1 - s) ** 2 +
			m * s * (1 - s) ** 2 +
			to * s * s * (3 - 2 * s) +
			n * s * s * (s - 1)
		);
	});
}
type Full = {
	hips: Way;
	turn: Way;
	back: Way;
	strong: [number, number, number, number, number];
	other: [number, number, number, number, number];
	bat: number[];
	ball: number[];
	open: number;
	nod: number;
	/** What both hands are at. */
	at: "bat" | "ball";
};
/** The pose of those that have both hands at something. */
function posed({ how, since }: Playing): Full | undefined {
	const all = poses[how];
	if (!all) return undefined;
	const of = poseAt(rowsOf(how, all), since - BALL_MOVES[how].strikes);
	let at = 0;
	const own = Object.fromEntries(
		Object.entries(PARTS).map(([name, size]) => {
			const part = of.slice(at, (at += size));
			return [name, size === 1 ? part[0] : part];
		}),
	);
	return { ...own, at: all[0]![1].bat ? "bat" : "ball" } as Full;
}

/**
 * Pitches from the side and from under are the one over the top with the breast that much to the side of the arm, in
 * degrees about where the ball goes: what the arm does against the breast is the same.
 */
const TILTS: Partial<Record<BallMove, number>> = {
	"pitch-side": 38,
};
/** What somebody did who was recorded at it, if it is done as they did. */
function caught({ how, since, side }: Playing): Caught | undefined {
	const tilt = TILTS[how];
	const own = tilt ? "pitch" : how;
	const take = (takes as Partial<Record<BallMove, Take>>)[own];
	if (!take) return undefined;
	const t = since - BALL_MOVES[how].strikes;
	const as = caughtAt(take, t, side);
	if (!tilt) return as;
	const much = eased(t, -0.55, -0.08) * (1 - eased(t, 0.1, 0.75));
	const leans = (of: number) => about(Z, -sideOf(side) * tilt * of * much);
	const chest = as.hipsTurn.clone().multiply(as.chestTurn);
	as.hipsTurn.premultiply(leans(0.3));
	as.chestTurn.copy(inverse(as.hipsTurn).multiply(chest.premultiply(leans(1))));
	as.hips.y -= 0.0016 * tilt * much;
	return as;
}
/** Degrees that the head bows for it: most of them look up from under. */
export const nodsFor = (it: Playing) =>
	it.how === "dribble"
		? 14 * it.much
		: caught(it)
			? 0
			: (posed(it)?.nod ?? 0) * it.much;

/** How a ball is drawn along at their feet: how far before them it is, by how far they have gone. */
const TOUCH = 1.9;
const runsBefore = (gone: number) => {
	const t = (((gone / TOUCH) % 1) + 1) % 1;
	// Off a toe it goes ahead quickly, and they catch up with it.
	return 0.42 + 0.52 * (1 - (1 - t) ** 2) * (1 - t) * 2.4;
};

/** Bends and turns them for it, before their legs are set under them. */
export function readied(bones: Bones, built: Built, it: Playing) {
	const { much, side } = it;
	const g = sideOf(side);
	if (it.how === "dribble") {
		bones.add("hips", about(X, 5 * much));
		return { deep: 0, open: 0, pitch: 5 * much };
	}
	const as = caught(it);
	if (as) {
		const middle = bones
			.at("left_leg")
			.add(bones.at("right_leg"))
			.multiplyScalar(0.5);
		const from = bones.turn("hips");
		// (Hips turn about the middle of both thighs, and not about where their bone begins.)
		const about_ = middle.clone().sub(bones.at("hips"));
		const now = from.clone().slerp(as.hipsTurn, much);
		const to = as.hips.clone().multiplyScalar(built.leg);
		to.y += built.feet.left.high;
		const goes = middle.clone().lerp(to, much);
		const on = about_.applyQuaternion(inverse(from)).applyQuaternion(now);
		bones.hips.add(goes.sub(on).sub(bones.at("hips")));
		bones.face("hips", now);
		const third = new Quaternion().slerp(as.chestTurn, 1 / 3);
		for (const name of ["spine_1", "spine_2", "spine_3"])
			bones.turns.set(name, bones.own(name).clone().slerp(third, much));
		const ahead = new Vector3(0, 1, 0).applyQuaternion(now);
		return {
			deep: 0,
			open: 0,
			pitch: (Math.atan2(ahead.z, ahead.y) * 180) / Math.PI,
		};
	}
	const { hips, turn, back, open } = posed(it)!;
	const goes = (n: number) => n * much;
	bones.hips.x += g * goes(hips[0]) * built.leg;
	bones.hips.y += goes(hips[1]) * built.leg;
	bones.hips.z += goes(hips[2]) * built.leg;
	bones.add(
		"hips",
		all(
			about(Y, g * goes(turn[0])),
			about(Z, -g * goes(turn[2])),
			about(X, goes(turn[1])),
		),
	);
	for (const name of ["spine_1", "spine_2", "spine_3"])
		bones.add(
			name,
			all(
				about(Y, (g * goes(back[0])) / 3),
				about(Z, (-g * goes(back[2])) / 3),
				about(X, goes(back[1]) / 3),
			),
		);
	return { deep: 0, open: goes(open), pitch: goes(turn[1]) };
}

/** How far each foot is from where it stands to where the pose has it: one goes after the other. */
const FIRST = 0.55;
/** Where their feet are for it. */
export function placedFeet(
	feet: Feet,
	built: Built,
	it: Playing,
	ground: (x: number, z: number) => number,
): Feet {
	if (it.how === "dribble") return feet;
	const { side, much, since, long } = it;
	const leaves = since > long / 2;
	const out = { ...feet };
	const as = caught(it);
	if (as) {
		for (const own of [side, across(side)]) {
			const first = (own === side) !== leaves;
			const part = first ? eased(much, 0, FIRST) : eased(much, 1 - FIRST, 1);
			if (!part) continue;
			const { foot: at, footTurn: turned, toes, knee } = as[own];
			const foot = feet[own];
			const flat = built.feet[own];
			const to = at.clone().multiplyScalar(built.leg);
			// (What is told is where the toes bend: that stays where it is as the heel comes up.)
			to.y += ground(to.x, to.z) + flat.high + flat.ball.y;
			to.sub(flat.ball.clone().applyQuaternion(turned));
			// (Nothing of the sole is in the ground: soles are longer and thicker than theirs who was recorded.)
			const bent = about(X, -Math.max(0, (toes * 180) / Math.PI));
			const ball = flat.ball.clone().applyQuaternion(turned);
			const low = Math.min(
				...flat.sole.foot.map((it) => it.clone().applyQuaternion(turned).y),
				...flat.sole.toes.map(
					(it) =>
						it.clone().applyQuaternion(bent).applyQuaternion(turned).y + ball.y,
				),
			);
			to.y = Math.max(to.y, ground(to.x, to.z) - low);
			const ankle = foot.ankle.clone().lerp(to, part);
			ankle.y += 0.06 * Math.sin(Math.PI * part);
			out[own] = {
				...foot,
				ankle,
				turn: foot.turn.clone().slerp(turned, part),
				toes: Math.max(0, (toes * -180) / Math.PI) * part,
				down: false,
				...(part === 1 && { knee }),
			};
		}
		return out;
	}
	const pose = posed(it)!;
	for (const own of [side, across(side)]) {
		const g = sideOf(own);
		const [x, z, up = 0, round = 0, hangs = 0] =
			pose[own === side ? "strong" : "other"];
		const first = (own === side) !== leaves;
		const part = first ? eased(much, 0, FIRST) : eased(much, 1 - FIRST, 1);
		const foot = feet[own];
		const flat = built.feet[own];
		// (Toes that hang have the heel off the ground, and the foot rolls over their joint.)
		const tip = clamp(hangs, 0, 60);
		const turned = about(Y, g * round).multiply(about(X, hangs));
		const ball = flat.ball;
		const lifts = ball.y - ball.clone().applyQuaternion(about(X, tip)).y;
		const back = (ball.z * (1 - Math.cos((tip * Math.PI) / 180))) as number;
		const to = new Vector3(g * x * built.leg, 0, z * built.leg);
		const ahead = new Vector3(0, 0, back).applyQuaternion(about(Y, g * round));
		to.add(ahead);
		to.y = ground(to.x, to.z) + flat.high + up * built.leg + lifts;
		if (!part) continue;
		const ankle = foot.ankle.clone().lerp(to, part);
		ankle.y += 0.06 * Math.sin(Math.PI * part);
		out[own] = {
			...foot,
			ankle,
			turn: foot.turn.clone().slerp(turned, part),
			// (What is off the ground has its toes straight.)
			toes: tip * part * (1 - eased(up, 0.03, 0.12)),
			down: part === 1 && up < 0.02,
		};
	}
	return out;
}

/** Metres round a bat's handle, and how long it is. */
export const BAT = { grip: 0.014, long: 0.85, knob: 0.05 };
/** Where the two hands are on it, from its end. */
const HOLDS = { low: 0.075, high: 0.165 };
/** How far up the upper hand is; for a bunt it slides to where the bat is thick. */
const upperOn = ({ how, since }: Playing) =>
	how === "bunt"
		? mix(
				HOLDS.high,
				0.42,
				eased(since - BALL_MOVES.bunt.strikes, -0.85, -0.45),
			)
		: HOLDS.high;

/** Where one hand goes, and how the arm is for it. */
type Goes = { palm: Vector3; into: Vector3; along: Vector3 } & Pick<
	How,
	"curl"
> & { elbow?: Vector3 };
/** Metres from the middle of a trunk to its back. */
const BACK = 0.15;
/** Metres that the middle of a palm keeps from what they wear. */
const CLEAR = 0.075;
const SOFT = 0.05;
const upright = new WeakMap<Built, Bones>();
/**
 * On the way from one place to another, `part` of it: round before them, and never in their trunk. That is known as they
 * stand, and goes along with the breast. `free`: where it then is it may be as near as it is.
 */
function roundThem(
	bones: Bones,
	built: Built,
	[from, to]: readonly [Vector3, Vector3],
	part: number,
	free: boolean,
) {
	if (free && part >= 1) return to;
	let stands = upright.get(built);
	if (!stands)
		upright.set(built, (stands = new Bones(built, built.idle.at(0))));
	const { trunk } = built;
	const turned = stands
		.turn("spine_2")
		.multiply(inverse(bones.turn("spine_2")));
	const [was, is] = [stands, bones].map((it) => it.at("spine_2")) as [
		Vector3,
		Vector3,
	];
	const seen = (at: Vector3) => {
		const { x, y, z } = at.clone().sub(is).applyQuaternion(turned).add(was);
		const ahead = z - trunk.middle;
		return { y, far: Math.hypot(x, ahead), round: Math.atan2(x, ahead) };
	};
	const [a, b] = [seen(from), seen(to)];
	const round = mix(a.round, b.round, part);
	const at = new Vector3(Math.sin(round), 0, Math.cos(round));
	at.multiplyScalar(mix(a.far, b.far, part));
	at.y = mix(a.y, b.y, part);
	at.z += trunk.middle;
	// Out of a stout one it goes as seen from their back: near the middle of them every way out is as short.
	const out = new Vector3(at.x, 0, at.z - trunk.middle + BACK).normalize();
	for (let k = 0; k < 4; k++) {
		const deep = deepIn(trunk, at) + CLEAR;
		if (deep > SOFT) at.addScaledVector(out, deep);
		// (It begins to go round before it is there: a hand does not turn off all at once.)
		else if (deep > -SOFT && (!k || deep > 0))
			at.addScaledVector(out, k ? deep : (deep + SOFT) ** 2 / (4 * SOFT));
	}
	return at.sub(was).applyQuaternion(inverse(turned)).add(is);
}
/**
 * Where the elbow goes of a hand that is there: as one's own does, seen from the breast, and the same a moment later. (A
 * way that is told outright lies now on this side of the arm and now on the other as they turn, and the elbow leaps.)
 */
function elbowed(
	bones: Bones,
	own: Side,
	palm: Vector3,
	both: boolean,
	told?: { elbow: Vector3; sure: number },
) {
	const chest = bones.turn("spine_3");
	const line = palm
		.clone()
		.sub(bones.at(`${own}_arm`))
		.normalize()
		.applyQuaternion(inverse(chest));
	// (Of a hand that is out to the side it hangs: outward is then where the hand is, and it would stand up.)
	const aside =
		eased(sideOf(own) * line.x, 0.15, 0.75) * (1 - eased(line.y, 0, 0.5));
	const way = new Vector3(
		sideOf(own) * (0.62 - 0.6 * aside),
		-0.78 * (1 - 0.65 * Math.abs(line.y) * (1 - aside)),
		-0.55 + 1.25 * eased(line.y, -0.2, 0.7),
	);
	// (Of hands that are on one bat, high at one shoulder, back and level.)
	if (both) way.set(sideOf(own) * 0.5, -0.1, -0.6);
	way.normalize().applyQuaternion(chest);
	if (told) {
		// (By how it is off the line to the hand: what is told always is, as no arm is quite straight.)
		const to = palm
			.clone()
			.sub(bones.at(`${own}_arm`))
			.normalize();
		const off = told.elbow.clone().normalize();
		off.addScaledVector(to, -off.dot(to));
		way.addScaledVector(to, -way.dot(to)).normalize();
		way.lerp(off.normalize(), told.sure).normalize();
	}
	return new Quaternion().setFromUnitVectors(new Vector3(0, 0, -1), way);
}
/** The turn of a hand that looks there with its palm, and that way with its fingers. */
function basis(into: Vector3, along: Vector3) {
	const fingers = along.clone().addScaledVector(into, -along.dot(into));
	return frame(
		fingers.normalize(),
		into,
		new Vector3().crossVectors(fingers, into),
	);
}
/** Has their arms do it. What they have in them is where the hands then are: see `held`. */
export function armed(bones: Bones, built: Built, it: Playing) {
	const { side, much } = it;
	if (it.how === "dribble") return;
	const as = caught(it);
	const pose = posed(it);
	/** From where the hand is as they stand, round them and not through them. */
	const lay = (own: Side, { palm, into, along, curl, elbow }: Goes) => {
		const from = handAt(bones, built, own);
		// (Turned about one axis: ways that are mixed by themselves turn over all at once where they are against each other.)
		const lies = basis(from.into, from.along!);
		const turn = basis(into, along).multiply(inverse(lies));
		turn.slerp(new Quaternion(), 1 - much);
		const near = (a: Vector3) => a.clone().applyQuaternion(turn);
		const at = roundThem(bones, built, [from.palm, palm], much, !!pose);
		const sure = elbow ? much : 0;
		const { turns } = arm(
			bones,
			built,
			own,
			{
				palm: at,
				into: near(from.into),
				along: near(from.along!),
			},
			{
				aside: 0,
				low: 0,
				frame: elbowed(
					bones,
					own,
					at,
					pose?.at === "bat",
					elbow && { elbow, sure },
				),
				sure,
				curl: mix(0.3, curl, much),
				along: near(from.along!),
				firm: 1,
				// (A hand with nothing in it goes on as the forearm does.)
				bends:
					pose?.at === "bat"
						? 70
						: pose
							? 55
							: THROWN.has(it.how) && own !== side
								? 72
								: 40,
			},
		);
		laid(bones, turns, eased(much, 0, 0.3));
	};
	if (pose?.at === "ball") {
		const { middle, way, along, apart } = ballIn(bones, built, it, pose);
		for (const own of [side, across(side)]) {
			const into = way.clone().multiplyScalar(own === side ? -1 : 1);
			const palm = middle
				.clone()
				.addScaledVector(into, (-apart * it.wide) / 2)
				// (A little behind it: it does not go through between them.)
				.addScaledVector(along, -0.02);
			lay(own, { palm, into, along, curl: 0.5 });
		}
		return;
	}
	if (pose?.at === "bat") {
		const { knob, way, up, along } = batIn(bones, built, it, pose);
		for (const own of [across(side), side]) {
			const top = own === side;
			const into = up.clone().multiplyScalar(top ? 1 : -1);
			const palm = knob
				.clone()
				.addScaledVector(way, top ? upperOn(it) : HOLDS.low)
				.addScaledVector(into, -BAT.grip);
			lay(own, { palm, into, along, curl: 3 });
		}
		return;
	}
	if (as) {
		const chest = bones.turn("spine_3");
		for (const own of [side, across(side)]) {
			const way = (it: Vector3) => it.clone().applyQuaternion(chest);
			const { upper, fore, palm, fingers } = as[own];
			const long = (a: string, b: string) =>
				bones.rest(`${own}_${a}`).distanceTo(bones.rest(`${own}_${b}`));
			const elbow = way(upper).multiplyScalar(long("arm", "elbow"));
			const hand = bones
				.at(`${own}_arm`)
				.add(elbow)
				.addScaledVector(way(fore), long("elbow", "hand"));
			const [into, along] = [way(palm), way(fingers)];
			const own_ = built.hands[own];
			const turn = basis(into, along).multiply(
				inverse(basis(own_.faces, own_.fingers)),
			);
			hand.add(own_.palm.clone().applyQuaternion(turn));
			const holds =
				PITCHED.has(it.how) &&
				own === side &&
				it.since < BALL_MOVES[it.how].strikes;
			const curl = holds ? 1.3 : THROWN.has(it.how) ? 0.8 : 0.5;
			lay(own, { palm: hand, into, along, curl, elbow });
		}
		return;
	}
}
/** Where a ball is to be that both hands are at. */
function ballIn(bones: Bones, built: Built, { side }: Playing, { ball }: Full) {
	const g = sideOf(side);
	const [x, y, z, a, b, c, d, e, f, apart] = ball as Ten;
	const chest = bones.turn("spine_3");
	const own = (x: number, y: number, z: number) =>
		new Vector3(g * x, y, z).applyQuaternion(chest);
	const way = own(a, b, c).normalize();
	const along = own(d, e, f);
	along.addScaledVector(way, -along.dot(way)).normalize();
	const middle = bones
		.at("left_arm")
		.add(bones.at("right_arm"))
		.multiplyScalar(0.5)
		.addScaledVector(own(x, y, z), built.arm);
	return { middle, way, along, apart };
}
/** Where a bat is to be: its end, which way it goes, where the upper palm looks and the fingers of both go. */
function batIn(bones: Bones, built: Built, { side }: Playing, { bat }: Full) {
	const g = sideOf(side);
	const [x, y, z, a, b, c, d, e, f] = bat as unknown as Ten;
	const between = bones
		.at("left_arm")
		.add(bones.at("right_arm"))
		.multiplyScalar(0.5);
	const way = new Vector3(g * a, b, c).normalize();
	const up = new Vector3(g * d, e, f).addScaledVector(
		way,
		-new Vector3(g * d, e, f).dot(way),
	);
	up.normalize();
	const along = new Vector3().crossVectors(up, way).multiplyScalar(-g);
	const knob = between
		.addScaledVector(new Vector3(g * x, y, z), built.arm)
		.addScaledVector(way, -HOLDS.low);
	return { knob, way, up, along };
}

/** What is there to be drawn, in their own frame. */
export type Played = {
	/** Metres across the ball. */
	wide: number;
	ball?: { at: Vector3; turn: Quaternion };
	bat?: Matrix4;
};
type Ground = (x: number, z: number) => number;
/** Those whose ball rolls. */
const ROLLS: ReadonlySet<BallMove> = new Set([
	"scoop-ball",
	"trap-ball",
	"pass-ball",
]);
/** What is on the ground until it is met. */
const LIES: ReadonlySet<BallMove> = new Set([
	"shoot-ball",
	"long-ball",
	"pass-ball",
]);
/** What is kicked with the instep. */
const INSTEP: ReadonlySet<BallMove> = new Set([
	"shoot-ball",
	"long-ball",
	"volley",
]);
/** What is between both hands. */
const BETWEEN: ReadonlySet<BallMove> = new Set([
	"save-ball",
	"catch-high",
	"throw-in",
]);
/** Metres a second of a ball that nobody has sent who is there. */
const COMES = 14;
/** How much higher the middle of a ball's way is than both its ends, of how long that is. */
const ARC = 0.035;
/** Those that are lobbed: as they leave, or as they come down to whoever meets them. */
const LOBS: Partial<
	Record<BallMove, readonly [leaves: number, comes: number]>
> = {
	"long-ball": [0.2, 0],
	"throw-in": [0.09, 0],
	volley: [ARC, 0.14],
	"head-ball": [ARC, 0.14],
	"chest-trap": [0, 0.14],
	"thigh-trap": [0, 0.14],
	"catch-high": [0, 0.14],
};
/** How high above the floor a ball is that leaves for nobody, as it is lost sight of. */
const HIGHS: Partial<Record<BallMove, number>> = {
	pitch: 0.7,
	"pitch-side": 0.7,
	"pitch-under": 0.7,
	bat: 4,
	"shoot-ball": 1.6,
	"long-ball": 1.2,
	volley: 1.5,
	"throw-in": 0.8,
	"dive-head": 0.5,
};

/** Where the ball is at this second if it is with them, or as they meet it; and the bat. */
export function held(
	bones: Bones,
	built: Built,
	feet: Feet,
	it: Playing,
	ground: Ground,
): Played {
	const { how, side, wide, since } = it;
	const r = wide / 2;
	const level = (at: Vector3) => ground(at.x, at.z) + r;
	const ball = (at: Vector3, far = 0) => ({
		wide,
		ball: { at, turn: about(X, ((far / r) * 180) / Math.PI) },
	});
	if (how === "dribble") {
		const gone = it.gone ?? 0;
		const z = runsBefore(gone);
		const at = new Vector3(0.05 * Math.sin(gone * 1.7), 0, z);
		at.y = level(at);
		return ball(at, gone + z);
	}
	const other = across(side);
	const own = handAt(bones, built, side);
	const glove = handAt(bones, built, other);
	const t = since - BALL_MOVES[how].strikes;
	if (BATTED.has(how)) {
		const bat = batOf(bones, built, it, own, glove);
		const at = new Vector3(0, SWEET, 0).applyMatrix4(bat);
		at.z += r + 0.03;
		// (Of a swing that misses, the ball goes under the bat.)
		if (how === "swing-miss") at.y -= 0.16;
		return { bat, ...ball(at) };
	}
	if (PITCHED.has(how))
		// (Before the palm, as fingers have it.)
		return ball(
			own.palm
				.clone()
				.addScaledVector(own.into, r * 0.92)
				.addScaledVector(own.along!, r * 0.6),
		);
	if (BETWEEN.has(how))
		// (Between both hands.)
		return ball(
			own.palm
				.clone()
				.add(glove.palm)
				.multiplyScalar(0.5)
				.addScaledVector(
					own.along!.clone().add(glove.along!).normalize(),
					0.02,
				),
		);
	if (how === "head-ball" || how === "dive-head")
		return ball(
			bones
				.carried(
					"head",
					built.profile[0]!.clone().setY(built.profile[0]!.y + 0.025),
				)
				.add(
					new Vector3(0, 0.55, 0.85)
						.normalize()
						.applyQuaternion(bones.turn("head"))
						.multiplyScalar(r),
				),
		);
	const settled = SETTLES[how];
	if (settled !== undefined && t > settled + 0.001) {
		// (From then on it is not with them: it goes on from where it then was, whatever they do.)
		const at = { ...it, since: it.since - t + settled, much: 1 };
		const then = new Bones(built, built.idle.at(0));
		const bent = readied(then, built, at);
		const stand = placedFeet(feet, built, at, ground);
		stood(then, built, stand, bent);
		const from = held(then, built, stand, at, ground).ball!.at;
		return ball(how === "trap-ball" ? from : dropped(from, t - settled, level));
	}
	if (how === "chest-trap" || how === "thigh-trap") {
		const met =
			how === "chest-trap" ? onBreast(bones, built) : onThigh(bones, side);
		return ball(met.at.addScaledVector(met.out, r));
	}
	if (INSTEP.has(how) || how === "pass-ball" || how === "trap-ball") {
		const { ankle, turn } = feet[side];
		const foot = built.feet[side];
		const way = new Vector3(0, 0, 1).applyQuaternion(turn).setY(0).normalize();
		// (Off the instep; or off the inner side of a foot that is turned out.)
		const at = INSTEP.has(how)
			? ankle.clone().addScaledVector(way, foot.ball.z + 0.02 + r * 0.55)
			: ankle
					.clone()
					.addScaledVector(way, foot.ball.z * 0.4)
					.add(new Vector3(0, 0, r + 0.045));
		// (One in the air is as high as the foot is that meets it.)
		at.y = how === "volley" ? ankle.y + 0.02 : level(at);
		return ball(at);
	}
	return ball(
		it.pocket
			? bones
					.at(`${other}_hand`)
					.addScaledVector(glove.along!, it.pocket.along)
					.addScaledVector(glove.into, it.pocket.out + r * 0.4)
			: glove.palm.clone().addScaledVector(glove.into, r),
	);
}
/** The front of their breast, and which way it looks. */
function onBreast(bones: Bones, built: Built) {
	const { trunk } = built;
	const at = bones.rest("spine_3").setX(0);
	at.y += 0.06;
	at.z = trunk.middle + farAt(trunk, at.y, 0);
	return {
		at: bones.carried("spine_3", at),
		out: new Vector3(0, 0.35, 1)
			.normalize()
			.applyQuaternion(bones.turn("spine_3")),
	};
}
/** The upper side of a thigh that is lifted, nearer to the knee. */
function onThigh(bones: Bones, side: Side) {
	const [hip, knee] = [bones.at(`${side}_leg`), bones.at(`${side}_knee`)];
	const along = knee.clone().sub(hip).normalize();
	const out = Y.clone().addScaledVector(along, -along.y).normalize();
	const at = hip.lerp(knee, 0.68).addScaledVector(out, 0.07);
	return { at, out };
}
/** Seconds after they met it at which a ball that they stop is no longer with them. */
const SETTLES: Partial<Record<BallMove, number>> = {
	"trap-ball": 0.4,
	"chest-trap": 0.1,
	"thigh-trap": 0.1,
};
/** Metres before where it was stopped that a ball comes down, and how much of its speed it has as it comes up again. */
const DROPS = { ahead: 0.52, again: 0.42 };
/** Where a ball is so many seconds after it has come off somebody: it falls, and hops till it lies. */
function dropped(from: Vector3, t: number, level: (at: Vector3) => number) {
	if (t <= 0) return from;
	const end = from.clone().add(new Vector3(0, 0, DROPS.ahead));
	const low = level(end);
	const g = 9.81;
	const falls = Math.sqrt((2 * Math.max(0.01, from.y - low)) / g);
	const at = from
		.clone()
		.lerp(end, clamp(t / falls))
		.setY(low);
	if (t < falls) return at.setY(from.y - (g * t * t) / 2);
	let up = g * falls * DROPS.again;
	for (let s = t - falls; up > 0.25; up *= DROPS.again) {
		const long = (2 * up) / g;
		if (s < long) return at.setY(low + up * s - (g * s * s) / 2);
		s -= long;
	}
	return at;
}
/** Where they look: at the ball as it comes or lies before them, and then where it goes. */
export function watches(it: Playing, { eyes, leg }: Built) {
	const { how, since, side, to } = it;
	const t = since - BALL_MOVES[how].strikes;
	if (how === "dribble") return new Vector3(0, 0.2, 2.4);
	const far = to?.clone() ?? new Vector3(0, 0.95 * eyes, 9);
	if (!LIES.has(how) && !ROLLS.has(how)) return far;
	const near = new Vector3(
		0,
		0.1,
		LIES.has(how) ? 0.9 : mix(0.8, 6, eased(-t, 0.1, 0.9)),
	);
	// (Whoever runs up to it has it where their foot then is.)
	const met = caught({ ...it, since: BALL_MOVES[how].strikes });
	if (met && LIES.has(how))
		near.copy(met[side].foot).multiplyScalar(leg).setY(0.1);
	return LIES.has(how) ? near.lerp(far, eased(t, 0.05, 0.45)) : near;
}

/** Where on a bat a ball is met, from its end. */
const SWEET = 0.69;
/** The bat as both hands have it: it goes through them, whichever way a wrist would not go. */
function batOf(
	bones: Bones,
	built: Built,
	it: Playing,
	top: ReturnType<typeof handAt>,
	low: ReturnType<typeof handAt>,
) {
	const { way } = batIn(bones, built, it, posed(it)!);
	const [a, b] = [low, top].map(({ palm, into }) =>
		palm.clone().addScaledVector(into, BAT.grip),
	) as [Vector3, Vector3];
	const middle = a.add(b).multiplyScalar(0.5);
	middle.addScaledVector(way, -(HOLDS.low + upperOn(it)) / 2);
	return new Matrix4().compose(
		middle,
		new Quaternion().setFromUnitVectors(Y, way),
		new Vector3(1, 1, 1),
	);
}

/** Whether the ball is somewhere else than where they have it at this second, but where they meet it depends on. */
export const away = ({ how, since }: Playing) => {
	const { strikes, comes, speed } = BALL_MOVES[how] as {
		strikes: number;
		comes?: true;
		speed?: number;
	};
	if (how === "dribble" || since === strikes) return false;
	if (how === "swing-miss") return true;
	return since < strikes ? !!comes || LIES.has(how) : speed !== undefined;
};
/** Where a ball is that they meet `met`, on its way to them, on the ground before them, or on its way from them. */
export function flown(
	it: Playing,
	met: Vector3,
	ground: (x: number, z: number) => number,
): Played["ball"] {
	const { how, since, wide, sent, until } = it;
	const t = since - BALL_MOVES[how].strikes;
	const rolls = ROLLS.has(how) || (how === "bunt" && t > 0);
	const turned = (far: number) =>
		about(X, ((far / (wide / 2)) * 180) / Math.PI / (rolls ? 1 : 3));
	if (t < 0 && LIES.has(how)) return { at: met, turn: turned(0) };
	// (Whoever has sent it has it drawn until it is here.)
	if (t < 0 && sent) return undefined;
	if (t >= 0 && until !== undefined && since > until) return undefined;
	const high = t < 0 ? met.y : (HIGHS[how] ?? met.y);
	const end = it.to?.clone() ?? new Vector3(0, high, FLIES);
	// (What nobody has hit goes on as it came.)
	if (t >= 0 && how === "swing-miss")
		end.set(2 * met.x - end.x, met.y - 0.4, 2 * met.z - end.z);
	// (What is batted goes over whoever has pitched it.)
	if (t >= 0 && how === "bat" && it.to) end.setY(met.y + 5);
	const far = end.distanceTo(met);
	const gone =
		t >= 0 && until !== undefined
			? t / (until - BALL_MOVES[how].strikes)
			: (Math.abs(t) * (t < 0 ? COMES : (BALL_MOVES[how].speed ?? COMES))) /
				far;
	if (gone > 1) return undefined;
	const at = met.clone().lerp(end, gone);
	const level = ground(at.x, at.z) + wide / 2;
	if (rolls) at.y = mix(met.y, level, clamp(gone * 6));
	else {
		const arc = LOBS[how]?.[t < 0 ? 1 : 0] ?? ARC;
		at.y += 4 * arc * far * gone * (1 - gone);
	}
	at.y = Math.max(at.y, level);
	return { at, turn: turned((t < 0 ? -1 : 1) * far * gone) };
}
