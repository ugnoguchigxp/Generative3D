/** What a body does while speaking or listening. */
import { Quaternion, Vector3 } from "three";
import { randomOf } from "../algorithms/random";
import type { PersonNow } from "../play";
import { arm } from "./arms";
import type { Built } from "./built";
import { manner } from "./feeling";
import type { Side } from "../people";
import { about, all, type Bones, eased, X, Y, Z } from "./turns";

type Says = NonNullable<PersonNow["says"]>;
const wave = (t: number, often: number, from: number) =>
	Math.sin(2 * Math.PI * often * t + from);
/** 0 before and after they speak, 1 between. */
const speaking = ({ since, long }: Says) => {
	const end = Math.min(0.5, long / 2);
	return eased(since, 0, end) * (1 - eased(since, long - end, long));
};

export type Talk = {
	/** What the head does, and degrees that the breast leans to the left, turns to the left and bends forward. */
	nod: Quaternion;
	chest: readonly [number, number, number];
	/** Which hand moves, how much, and its beats. */
	hand: Side;
	much: number;
	beat: readonly [number, number];
};
/**
 * `full`, 0 to 1: how far their hands are taken; with both full only head and breast are left to speak with. `free`: the
 * one hand that has nothing, if the other has.
 */
export function talking(
	says: Says | undefined,
	seed: number,
	full: number,
	second: number,
	free?: Side,
): Talk | undefined {
	if (!says) return undefined;
	const much = speaking(says);
	const { since: t, long } = says;
	const { hands, pace, reserve } = manner(seed);
	// Draw once per line, even when seeking backwards. Keep the preferred hand.
	const next = randomOf(seed, Math.round((second - t) * 1000));
	const own = (seed % 17) * 0.7 + (next() - 0.5) * 2.8;
	const beat = 0.3 + 0.21 * (1 - pace) + 0.25 * next();
	const first = (0.35 + 0.65 * next()) * Math.exp(-(((t - beat) / 0.2) ** 2));
	const down =
		5 * first + 2.1 * wave(t, 0.83, own) + 1.5 * wave(t, 1.37, own * 2);
	const more = 1 + 0.4 * full;
	// Let a reserved speaker lead some lines with the chin. Leave the arm
	// low through the first beat and bring it in with the next phrase.
	const reach = next();
	const held = reserve * (1 - eased(reach, 0.12, 0.62));
	const release = 1 - held * (1 - eased(t, beat, beat + 0.72));
	return {
		nod: all(
			about(Y, much * more * 2.4 * wave(t, 0.41, own + 1)),
			about(Z, much * more * 1.7 * wave(t, 0.53, own)),
			about(X, much * more * down),
		),
		chest: [
			much * more * 0.9 * wave(t, 0.31, own),
			much * more * 1.3 * wave(t, 0.36, own + 2),
			much * more * (1.1 * wave(t, 0.62, own) + 1.2 * first),
		],
		hand: free ?? (seed % 3 ? "right" : "left"),
		much:
			much *
			(1 - full) *
			eased(long, 0.6, 1.6) *
			(0.56 + 0.44 * reach) *
			release,
		beat: [
			wave(t, 0.65 + 0.4 * pace, own + 0.6) + 1.2 * (hands - 0.5),
			wave(t, 0.36 + 0.25 * pace, own + 3) + (hands - 0.5),
		],
	};
}

/** A brief break in eye contact while thinking. The eyes return to
 * the same target before the hand leaves the chin. */
export function thinking(
	{ since, long }: Pick<Says, "since" | "long">,
	seed: number,
) {
	const { tilt, pace, reserve } = manner(seed);
	const start = Math.min(0.32, long * 0.18) * (1 - pace);
	const end = Math.min(0.9 * long, 0.95 + 0.85 * reserve);
	const glance =
		eased(since, start, start + 0.23) * (1 - eased(since, 0.55 * end, end));
	return { left: 9 * tilt * glance, down: (4 + 5 * reserve) * glance };
}

/** The eyes lead the chin. The larger movement ends before the reply. */
function attentive(now: PersonNow, seed: number) {
	if (
		!now.listens ||
		now.says ||
		now.nods !== undefined ||
		now.gapes ||
		now.asks ||
		now.gesture ||
		now.startle ||
		now.use ||
		now.walk ||
		now.sits?.wheel
	)
		return undefined;
	const { tilt, reaction } = now.listens;
	const delay = seed ? 0.09 * manner(seed).reserve : 0;
	const how = Math.max(0, (now.listens.how - delay) / (1 - delay));
	const lids = eased(how, 0, 0.28) * (1 - eased(how, 0.32, 0.78));
	// Doubt holds the head to one side. Understanding follows the eyes
	// with one delayed dip, leaving the larger scripted nod its own range.
	if (reaction === "doubt") {
		const hold = eased(how, 0.09, 0.41) * (1 - eased(how, 0.65, 1));
		return {
			lids: 0.12 * lids,
			nod: all(
				about(X, -2.2 * hold),
				about(Z, (tilt < 0 ? -1 : 1) * (3.5 + Math.abs(tilt)) * hold),
			),
		};
	}
	if (reaction === "wary") {
		// Tuck the chin and turn slightly to one side, eyes still on the speaker.
		const back = eased(how, 0.04, 0.31) * (1 - eased(how, 0.7, 1));
		return {
			lids: 0.1 * back,
			nod: all(about(X, 3.6 * back), about(Y, (tilt < 0 ? -4 : 4) * back)),
		};
	}
	if (reaction === "understand") {
		const dip = eased(how, 0.19, 0.51) * (1 - eased(how, 0.52, 0.96));
		return {
			lids: 0.02 * lids,
			nod: all(about(X, 6.3 * dip), about(Z, 0.7 * tilt * dip)),
		};
	}
	const chin = eased(how, 0.12, 0.48) * (1 - eased(how, 0.5, 1));
	return {
		lids: (0.12 + 0.08 * Math.abs(tilt)) * lids,
		nod: all(
			about(X, (1.9 - 1.2 * Math.abs(tilt)) * chin),
			about(Z, 2.6 * tilt * chin),
		),
	};
}

/** Keep a small inclination, never a second nod. Hands and speech can
 * start independently. An explicit action of the head takes priority. */
export function listening(now: PersonNow, seed = 0) {
	const active = attentive(now, seed);
	if (
		!now.lingers ||
		now.gapes ||
		now.startle ||
		now.use ||
		now.asks ||
		now.walk?.way.at(-1)?.gone ||
		now.sits?.wheel
	)
		return active;
	const { amount, tilt, reaction } = now.lingers;
	const scale = amount * (seed ? 1.15 - 0.5 * manner(seed).reserve : 1);
	const lean = scale * (1 - eased(now.gesture?.since ?? 0, 0, 0.22));
	const doubt = reaction === "doubt";
	const wary = reaction === "wary";
	const nod = active?.nod ?? new Quaternion();
	if (now.nods === undefined && lean)
		nod.multiply(
			all(
				about(X, (doubt ? -0.85 : wary ? 1.4 : 0.7) * lean),
				about(Z, (doubt ? Math.sign(tilt) * 1.7 : tilt * 0.6) * lean),
			),
		);
	return {
		nod,
		lids: Math.max(active?.lids ?? 0, (wary ? 0.07 : 0.04) * scale),
	};
}

/** The head of whoever nods to somebody that they listen to: down, and up again more slowly. */
export const nodding = (how: number) =>
	about(X, 8.5 * eased(how, 0, 0.4) * (1 - eased(how, 0.36, 1)));

/** One hand comes up before the body, half open, and goes with the words. */
export function gesture(
	bones: Bones,
	built: Built,
	{ hand, beat: [up, out] }: Talk,
) {
	const g = hand === "left" ? 1 : -1;
	const shoulder = bones.at(`${hand}_arm`);
	const long = built.arm;
	const palm = shoulder.add(
		new Vector3(
			g * (0.02 + 0.03 * out) * long,
			(-0.5 + 0.045 * up) * long,
			(0.72 + 0.03 * out) * long,
		),
	);
	return arm(
		bones,
		built,
		hand,
		{
			palm,
			into: new Vector3(-g * 0.72, 0.62 + 0.08 * up, 0.12).normalize(),
		},
		{
			aside: 16,
			low: 0.8,
			curl: 0.9,
			along: new Vector3(-g * 0.3, 0.25, 1).normalize(),
		},
	).turns;
}
