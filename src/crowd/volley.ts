/** Archers who shoot as they go by, and a troop far off on whom that comes down: when each shot goes, which way, and how
 * an arrow flies. Numbers alone, in metres relative to the one mark that both troops are put on. */
import { randomOf } from "../algorithms/random";
import { clamp, type V } from "../algorithms/vector";

/** The middle of those who are shot at: ahead of the riders as they set out, and well to their left as they go by. */
export const TARGET = { x: 46, z: -36 } as const;
/** To either side of that, and before and behind it, arrows come down. */
const ROUND = { x: 6.5, z: 5.5 };
/** Seconds of one shot, from the hand on the arrow to the next; when it goes; and until when they shoot at all. */
export const SHOT = { every: 3.4, looses: 2.45 } as const;
const LAST = 24;
/** Not all shoot at once: there are so many lots of them, each so many seconds after the one before. */
export const LOTS = 3;
const lead = (lot: number) => 0.55 * lot;

const eased = (x: number, a: number, b: number) => {
	const t = clamp((x - a) / (b - a), 0, 1);
	return t * t * t * (t * (6 * t - 15) + 10);
};
export type Shot = {
	/** How far the bow is up, 0 to 1; how far the other hand has gone from the hip to the string; how far that is drawn. */
	raised: number;
	holds: number;
	drawn: number;
	/** How far that hand has gone back from the string that it let go. */
	back: number;
	/** The arrow is on the string. */
	laid: boolean;
	/** The string goes along with the hand. */
	held: boolean;
};
/** How far one of a lot is with their shot after so many seconds. */
export function shotAt(lot: number, time: number): Shot {
	const since = time - lead(lot);
	const begins = SHOT.every * Math.floor(since / SHOT.every);
	if (since < 0 || lead(lot) + begins + SHOT.looses > LAST)
		return { raised: 0, holds: 0, drawn: 0, back: 0, laid: false, held: false };
	const now = since - begins;
	const lets = 1 - eased(now, 2.75, 3.35);
	return {
		raised: eased(now, 0.6, 1.6) * lets,
		holds: eased(now, 0.1, 0.75) * lets,
		drawn: eased(now, 1.2, 2.1),
		back: eased(now, SHOT.looses, SHOT.looses + 0.2),
		laid: now > 0.55 && now < SHOT.looses,
		held: now > 1.2 && now < SHOT.looses,
	};
}
/** The last shot that has gone by then: which one it is, and for how many seconds it has been gone. */
export function gone(lot: number, time: number) {
	const since = Math.min(time, LAST) - lead(lot) - SHOT.looses;
	const which = Math.floor(since / SHOT.every);
	if (which < 0) return undefined;
	return {
		which,
		since: time - lead(lot) - SHOT.looses - which * SHOT.every,
	};
}

/** Degrees to the left of whoever goes that way, from straight ahead round to their back, at which the target is. */
export function aside(x: number, z: number, yaw: number) {
	const to = Math.atan2(TARGET.x - x, TARGET.z - z);
	const round = ((((to - yaw) * 180) / Math.PI) % 360) + 360;
	return round % 360;
}

/** Metres a second that an arrow goes across the land. */
const FAST = 38;
const G = 9.81;
export const flies = (from: V, to: V) =>
	Math.hypot(to[0] - from[0], to[2] - from[2]) / FAST;
/** Where an arrow is that goes from there to there, and which way it points, after so many seconds. */
export function flight(from: V, to: V, since: number): { at: V; way: V } {
	const whole = flies(from, to);
	const u = since / whole;
	const along = (i: 0 | 1 | 2) => from[i] + (to[i] - from[i]) * u;
	const speed = (i: 0 | 1 | 2) => (to[i] - from[i]) / whole;
	return {
		at: [along(0), along(1) + (G / 2) * since * (whole - since), along(2)],
		way: [speed(0), speed(1) + (G / 2) * (whole - 2 * since), speed(2)],
	};
}

/** Where a shot of one of them comes down. */
export function landing(i: number, which: number): readonly [number, number] {
	const own = randomOf(700 + 31 * i + which);
	return [
		TARGET.x + (2 * own() - 1) * ROUND.x,
		TARGET.z + (2 * own() - 1) * ROUND.z,
	];
}
/** All that comes down among those who are shot at: when, and where. It stays there. */
export const rain = Array.from({ length: 78 }, (_, k) => {
	const [x, z] = landing(40 + (k % 14), Math.floor(k / 14));
	return { at: 3.8 + 0.27 * k, x, z };
});
/** Who of those is hit, and when; and whether they go down on their face. */
export const hits: readonly { i: number; at: number; prone?: true }[] = [
	{ i: 2, at: 4.2 },
	{ i: 5, at: 5.4, prone: true },
	{ i: 10, at: 6.9 },
	{ i: 0, at: 8.4 },
	{ i: 15, at: 10.1 },
	{ i: 4, at: 11.7 },
	{ i: 8, at: 13.6, prone: true },
	{ i: 20, at: 15.2 },
	{ i: 6, at: 17.3 },
	{ i: 12, at: 19.8 },
];
