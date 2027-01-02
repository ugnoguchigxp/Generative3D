/**
 * Hands at work on somebody who sits or lies before them: both held out and down to them (`tend`, `tend-leg` in
 * ../../../src/play/gestures.ts), or round the wrist that they have up against them (`hold-down`, and `writhe` of whoever has
 * that wrist), or the one with a tool in it at their mouth and the other by it (`pull`, `treat` in ../../../src/play/uses.ts).
 */
import { type Quaternion, Vector3 } from "three";
import type { Around, Grip } from "../player";
import type { Spot } from "../play";
import { THIGH } from "../play/uses";
import { arm, laid, onTheWay } from "./arms";
import type { Goes } from "./at-head";
import type { Built } from "./built";
import { underBy } from "./feeling";
import { type Feet, setApart } from "./footwork";
import { type Side, sides } from "../people";
import { palmAt, sideOf } from "./poses";
import { turnedBy } from "./single";
import { type Bones, both, clamp, eased, mix, Y } from "./turns";

/** Metres from the eyes of whoever it is done to down to where it is done, back from there, and to either side; and how the hands go meanwhile: how far, and how often a second. */
const WORKS = {
	"hold-down": { down: 0, back: 0, aside: 0.045, goes: 0, often: 0.7 },
	tend: { down: 0.24, back: 0.13, aside: 0.055, goes: 0.022, often: 0.55 },
	"tend-leg": { down: 0.6, back: 0.02, aside: 0.055, goes: 0.018, often: 0.5 },
} as const;
export const worksOn = (how: string): how is keyof typeof WORKS => how in WORKS;
/** Over what of somebody they bend: so many metres under this is what they are at. */
export function workedOn(
	around: Around,
	who: string,
	how: string,
	/** None for where it is on the whole, without what goes to and fro: a foot is not set down by that. */
	second: number | undefined,
	/** Where whoever does it stands. */
	[x, z]: Spot,
) {
	const at = around.seen(who).clone();
	// (It may also be done to a thing, which faces nobody; and whoever stands has neither a leg nor a wrist up there.)
	if ((how !== "hold-down" && how !== "tend-leg") || !around.sits(who))
		return at;
	const yaw = around.facing(who);
	const size = around.size?.(who) ?? 1;
	if (how === "hold-down")
		return wristOf(at, yaw, second, [x, z], underBy(around.feels(who)), size);
	// (It is the leg on their side of the bed.)
	return at
		.addScaledVector(
			new Vector3(Math.sin(yaw), 0, Math.cos(yaw)),
			(THIGH - 0.09) * size,
		)
		.addScaledVector(leftOf(yaw), 0.13 * size * onLeft(at, yaw, [x, z], size));
}
const leftOf = (yaw: number) => new Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
/** How far to the left of somebody a spot is: 1 on that side, -1 on their right, and less before or behind them. */
function onLeft(from: Vector3, yaw: number, [x, z]: Spot, size: number) {
	const left = leftOf(yaw);
	const far = (x - from.x) * left.x + (z - from.z) * left.z;
	return clamp(far / (0.3 * size), -1, 1);
}
/**
 * Metres from the eyes of whoever is held down to the wrist by which they are: ahead, down, and over to the side of whoever
 * holds it; and how much less far ahead it is of whoever is `under`, who lies back: an arm is no longer for that.
 */
const WRIST = { ahead: 0.28, down: 0.29, over: 0.09, lies: 0.14 };
/** Where that is, `eyes` theirs on the stage: it is wrenched this way and that, and whoever has hold of it goes along. */
export function wristOf(
	eyes: Vector3,
	yaw: number,
	second: number | undefined,
	/** Where whoever has hold of it stands. */
	held: Spot,
	/** How far they are `under`. */
	under: number,
	/** How many times as large they are as whoever reckons it. */
	size = 1,
) {
	const wave = (often: number, from: number) =>
		second === undefined ? 0 : Math.sin(2 * Math.PI * often * second + from);
	const ahead = WRIST.ahead - WRIST.lies * under + 0.022 * wave(0.83, 0);
	const right =
		-WRIST.over * onLeft(eyes, yaw, held, size) +
		0.04 * wave(0.61, 1) +
		0.016 * wave(1.27, 2);
	const up = -WRIST.down + 0.034 * wave(0.94, 3) + 0.014 * wave(1.51, 0);
	return new Vector3(
		eyes.x + size * (ahead * Math.sin(yaw) - right * Math.cos(yaw)),
		eyes.y + size * up,
		eyes.z + size * (ahead * Math.cos(yaw) + right * Math.sin(yaw)),
	);
}
/** Metres from the middle of a palm back to its wrist. */
const PALM = 0.075;
/** Whoever is held by it has that hand up, its fingers apart; the other stays where it lies. */
export function strained(
	bones: Bones,
	built: Built,
	side: Side,
	{ much, lap }: Goes,
	wrist: Vector3,
) {
	const g = sideOf(side);
	const along = new Vector3(-0.42 * g, 0.72, 0.55).normalize();
	const palm = within(
		bones,
		built,
		side,
		wrist.clone().addScaledVector(along, PALM),
	);
	const touch = {
		palm,
		into: new Vector3(-0.5 * g, -0.42, 0.75).normalize(),
		along,
	};
	const how = { aside: 48, curl: 0.34, firm: 1, along, low: 0.7 };
	const way = lap ? onTheWay(lap[side], touch, how, much) : [touch, how];
	laid(
		bones,
		arm(bones, built, side, ...(way as [typeof touch, typeof how])).turns,
		lap ? Math.min(1, 4 * much) : much,
	);
}
/** How straight an arm is at the most. */
const STRAIGHT = 0.93;

/** No further from a shoulder than the arm is long. */
function within(bones: Bones, built: Built, side: Side, palm: Vector3) {
	const from = bones.at(`${side}_arm`);
	const way = palm.clone().sub(from);
	return from.add(way.clampLength(0, STRAIGHT * built.arm));
}
/** The way to them over the floor, and what is to the left of it. */
function towards({ x, z }: Vector3) {
	const ahead = new Vector3(x, 0, z).normalize();
	return { ahead, left: Y.clone().cross(ahead) };
}
export function atWork(
	bones: Bones,
	built: Built,
	how: keyof typeof WORKS,
	free: readonly Side[],
	much: number,
	since: number,
	to: Vector3,
	/** How many times as large as they are whoever it is done to is. */
	size: number,
) {
	const { goes, often, ...off } = WORKS[how];
	const [down, back] = [off.down * size, off.back * size];
	const { aside } = off;
	const { ahead, left } = towards(to);
	for (const { side, g } of sides) {
		if (!free.includes(side)) continue;
		// (What holds somebody goes with them; hands that do something fine go one after the other.)
		const t = Math.sin(
			2 * Math.PI * often * since + (how !== "hold-down" && g < 0 ? 2.1 : 0),
		);
		const palm = to
			.clone()
			.addScaledVector(ahead, -back + goes * t)
			.addScaledVector(left, g * aside);
		palm.y -= down - 0.5 * goes * t;
		// (Round a wrist the one comes from above, and the other from below it on the far side.)
		const holds = how === "hold-down";
		if (holds) palm.y += g > 0 ? 0.03 : -0.028;
		laid(
			bones,
			palmAt(bones, built, side, within(bones, built, side, palm), {
				into: holds ? [-0.62, g > 0 ? -0.72 : 0.5, 0.3] : [-0.75, -0.6, 0.1],
				along: holds ? [-0.5, 0.05, 0.86] : [-0.16, -0.42, 0.9],
				aside: 52,
				curl: holds ? 2.1 : 1.1,
				low: 0.5,
			}).turns,
			much,
		);
	}
}

/**
 * Where the mouth is of somebody who sits, from where they are reckoned to be looked at: so many metres before that and
 * down; but whoever is `under` has their head back, and it is behind that.
 */
const MOUTH = { ahead: 0.17, down: 0.028 };
const FALLEN = { ahead: -0.05, down: 0.008 };
export function mouthOf(around: Around, who: string) {
	const [mouth, yaw] = [around.seen(who).clone(), around.facing(who)];
	const under = underBy(around.feels(who));
	const size = around.size?.(who) ?? 1;
	const ahead = size * mix(MOUTH.ahead, FALLEN.ahead, under);
	mouth.x += ahead * Math.sin(yaw);
	mouth.z += ahead * Math.cos(yaw);
	mouth.y -= size * mix(MOUTH.down, FALLEN.down, under);
	return mouth;
}
/** Metres before their teeth that the end of it is; and seconds from one pull to the next, and how far one goes. */
const BEFORE = 0.012;
const PULLS = 1.15;
const FAR = 0.034;
/** So far something small goes to and fro in a mouth (`treat`), and how often a second. */
const TREATS = { far: 0.009, often: 0.8 };
export const treating = (since: number) =>
	(TREATS.far / FAR) *
	(0.5 + 0.5 * Math.sin(2 * Math.PI * TREATS.often * since));
/** How far they pull just then: ever harder, and let go at once. */
export const pulling = (since: number) => {
	const t = (((since - 1.1) % PULLS) + PULLS) % PULLS;
	return since < 1.1
		? 0
		: eased(t, 0, 0.55 * PULLS) * (1 - eased(t, 0.72 * PULLS, PULLS));
};
/**
 * Metres over the floor from which they get at somebody as they bend; and how far they go up to them for it at the most:
 * to a mouth, or with both hands, which reach over the edge of a bed, or down to a leg. (Both hands go round one wrist
 * only from so many lengths of an arm.)
 */
const GETS = {
	pincers: { from: 0.52, most: 0.62 },
	hands: { from: 0.58, most: 0.52 },
	wrist: { from: 0, arms: 0.72, most: 0.72 },
	legs: { from: 0.47, most: 0.6 },
};
/** Metres that they go nearer to whoever it is done to. */
export const nearer = (
	{ x, z }: Vector3,
	by: keyof typeof GETS,
	{ arm }: Pick<Built, "arm">,
) => {
	const {
		from,
		arms = 0,
		most,
	}: { from: number; arms?: number; most: number } = GETS[by];
	return clamp(Math.hypot(x, z) - from - arms * arm, 0, most);
};
/** One foot goes up to them, and the one under the hand with the pincers comes after it. */
export const steppedUp = (
	feet: Feet,
	built: Built,
	side: Side,
	far: number,
	much: number,
	ground: Parameters<typeof setApart>[4],
) =>
	setApart(
		feet,
		built,
		both((it) =>
			it === side
				? { out: 0.05, ahead: (0.5 * far) / built.leg, round: 22 }
				: { out: 0.02, ahead: (1.1 * far) / built.leg },
		),
		both((it) => (it === side ? eased(much, 0.4, 1) : eased(much, 0, 0.7))),
		ground,
	);
/** How what they pull with is turned, and where the end of it is, for the mouth of whoever it is done to. */
export function pulledOut(
	bones: Bones,
	side: Side,
	grip: Grip,
	goes: number,
	to: Vector3,
): { turn: Quaternion; at: Vector3 } {
	const g = sideOf(side);
	const from = bones.at("left_arm").lerp(bones.at("right_arm"), 0.5);
	from.y -= 0.1;
	const way = to.clone().sub(from).normalize();
	const looks = new Vector3(-g, 0, 0);
	looks.addScaledVector(way, -looks.dot(way)).normalize();
	return {
		turn: turnedBy(grip, looks, way),
		at: to.clone().addScaledVector(way, -BEFORE - FAR * goes),
	};
}
/** The other hand comes round the one with the pincers; or `beside` a mouth that something small is in, to the cheek. */
export function helped(
	bones: Bones,
	built: Built,
	side: Side,
	much: number,
	hand: Vector3,
	beside = false,
) {
	const g = sideOf(side);
	const palm = hand
		.clone()
		.add(
			beside
				? new Vector3(g * 0.085, -0.035, -0.015)
				: new Vector3(g * 0.036, -0.02, 0.012),
		);
	laid(
		bones,
		palmAt(bones, built, side, within(bones, built, side, palm), {
			into: [-1, 0.1, -0.2],
			along: [-0.3, 0.1, 0.94],
			aside: 46,
			curl: beside ? 0.5 : 1.9,
			low: 0.8,
		}).turns,
		much,
	);
}
