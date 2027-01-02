/** How the parts of the things of the tale of the Earth that turns go, second by second (./playing.ts): pendulums, and what turns under them; a tower that goes along with its stone, or without it; and what is in the cabin of a ship. Numbers alone; the parts are made in scripts/stage-props (pendulums.py, stonetower.py, shipboard.py, oldbook.py). */
import type { V } from "../../algorithms/vector";
import type { Key, Played, Plays } from "./playing";

const none: Played = { keys: [{ at: 0, seen: false }] };
const stays: Played = { keys: [{ at: 0 }] };
const smooth = (t: number) => t * t * (3 - 2 * t);
/** A key each so many seconds. */
const each = (
	every: number,
	from: number,
	till: number,
	key: (t: number) => Omit<Key, "at">,
) =>
	Array.from({ length: Math.round((till - from) / every) + 1 }, (_, i) => ({
		at: from + i * every,
		...key(from + i * every),
	}));

/** Seconds in which two metres of wire go to and fro, and degrees to each side. */
const CELLAR = { every: 2.83, by: 9 };
const cellar = (sways: Played["sways"], spin = 0): Plays => ({
	bob: { about: [0, 2.31, 0], keys: [{ at: 0, spin }], sways },
	fire: none,
	thread: none,
});
/** It swings, and nothing is on the floor under it. */
export const noMarks: Plays = {
	...cellar(CELLAR),
	mark: none,
	pin: none,
	lid: none,
};
/** A candle is lit under the thread that holds the great one, which is through as the seconds begin. (Held on the right: against the clock.) */
const burnt = (at: V): Plays => ({
	thread: {
		keys: [
			{ at: -1, seen: true },
			{ at: 0, seen: false, way: "jump" },
		],
	},
	fire: {
		about: at,
		keys: [
			{ at: -1.6, size: 0 },
			{ at: -1.2, size: 1 },
		],
		breathes: { every: 0.31, by: 0.06 },
	},
});
/**
 * Somebody moves the candle that burns there under the thread (./pushed.ts), as the seconds begin; it takes the thread so
 * long to burn through, and then the ball is let go, on the right.
 */
const BURNS = 2.6;
export const starts: Plays = {
	...cellar({ ...CELLAR, by: -CELLAR.by, held: true, from: BURNS }),
	mark: stays,
	pin: stays,
	thread: {
		keys: [{ at: 0 }, { at: BURNS, seen: false, way: "jump" }],
	},
	fire: {
		about: [0.61, 0.265, -0.09],
		keys: [{ at: 0 }],
		breathes: { every: 0.31, by: 0.06 },
	},
};
/**
 * The same as whoever is at the pin sees it: it comes to them from the other end of the line and goes back. By then its
 * point has come a little to the left of the pin, so many degrees in an hour as in Paris. A minute of that goes by in so
 * many seconds, and so does half an hour.
 */
const [LARGE, PARIS] = [2.2, 11.3];
const [MINUTE, HALF] = [14, 9];
const toUs = (keys: Played["keys"]): Plays => ({
	bob: {
		about: [0, 2.31 * LARGE, -0.3396 * LARGE],
		keys,
		sways: { ...CELLAR, by: -CELLAR.by, held: true },
	},
});
const goesBy = (minutes: number) => 90 + (PARIS * minutes) / 60;
export const aMinute = toUs([
	{ at: 0, spin: goesBy(0) },
	{ at: MINUTE, spin: goesBy(1) },
]);
export const halfAnHour = toUs([
	{ at: 0, spin: goesBy(1) },
	{ at: HALF, spin: goesBy(30) },
]);

/** Slowly round for as long as it is talked about, fourteen degrees a second as soon as it goes: more than hands give it a turn of (./plans.ts). */
const slowly = (way: 1 | -1): Played["keys"] => [
	{ at: 0 },
	{ at: 2, spin: way * 14, way: "in" },
	{ at: 92, spin: way * (14 + 90 * 14) },
];
const small = (keys: Played["keys"]): Played => ({
	about: [0, 1.36, 0],
	keys,
	sways: { every: 1.47, by: 20 },
});
/** The table goes against the clock, as the Earth does; what swings over it does not care. */
export const tableTurns: Plays = {
	top: { keys: slowly(-1) },
	bob: small([{ at: 0 }]),
};
/** The same for whoever stands on the table and does not know that it goes round: it is what swings that does. */
export const seenFromTable: Plays = { top: stays, bob: small(slowly(1)) };

/** It hangs from so high, and goes so far to each side of the middle. */
const [ROOF, FAR] = [67, 1.9];
/** Seconds in which it goes to and fro, as such a long one does. */
const SLOW = 16.4;
const DEGREES = Math.PI / 180;
const lean = Math.asin(FAR / (ROOF - 0.5)) / DEGREES;
/** Heaps of sand to each side of it, and degrees from one to the next, the second of them being where it swings first. */
const [HEAPS, STEP] = [16, 3];
/** `reaches`: when it has gone so many degrees round; never (Infinity) for one that it does not get to, and long ago (-Infinity) for one that is down already. */
const heaps = (reaches: (degrees: number, side: number) => number): Plays =>
	Object.fromEntries(
		Array.from({ length: 2 * HEAPS }, (_, i): [string, Played] => {
			const turned = ((i % HEAPS) - 1) * STEP;
			const side = i < HEAPS ? 0 : 1;
			const a = (turned + 180 * side) * DEGREES;
			const at = turned < 0 ? Infinity : reaches(turned, side);
			return [
				`heap-${i}`,
				{
					about: [FAR * Math.cos(a), 0.3, FAR * Math.sin(a)],
					keys: Number.isFinite(at)
						? [
								{ at: at - 0.2, size: 1 },
								{ at: at + 0.1, size: [1.2, 0.18, 1.2] },
							]
						: [{ at: 0, size: at > 0 ? 1 : [1.2, 0.18, 1.2] }],
				},
			];
		}),
	);
const hall = (sways: Played["sways"], keys: Played["keys"]): Plays => ({
	bob: { about: [0, ROOF, 0], keys, sways },
	thread: none,
	fire: none,
	post: none,
});
/** (Where it is held it lies on the first heap already.) */
export const released: Plays = {
	...hall({ every: SLOW, by: -lean, held: true }, [{ at: 0 }]),
	...burnt([2.13, 0.42, 0]),
	post: stays,
	...heaps((turned, side) => (turned ? Infinity : side ? SLOW / 2 : -Infinity)),
};
/** An hour in Paris. */
const HOUR = 11.3;
export const anHour: Plays = {
	...hall({ every: SLOW, by: lean }, [{ at: 0, spin: HOUR }]),
	...heaps((turned) => (turned < HOUR ? -Infinity : Infinity)),
};
/**
 * Three hours and a half in eleven seconds: so far and so fast as the eye goes round something (`round`, in
 * src/player/framing.ts). To an eye that goes with it, it stays as it is, and the hall goes round it.
 */
const [ROUND, SWEEP] = [11, 40];
export const goesRound: Plays = {
	...hall(
		{ every: 3.6, by: lean },
		each(0.25, 0, ROUND, (t) => ({ spin: SWEEP * smooth(t / ROUND) })),
	),
	...heaps((turned) => {
		if (!turned) return -Infinity;
		const at = each(0.1, 0, ROUND, () => ({})).find(
			(it) => SWEEP * smooth(it.at / ROUND) >= turned,
		);
		return at?.at ?? Infinity;
	}),
};

/**
 * A piece of the ring, seen from outside it: the ball comes to it once, slower and slower, and goes back. Of nine heaps it
 * knocks the middle one down; the next time it would come a little to the left of that, as the Earth has gone on.
 */
const COMES = 3;
export const sand: Plays = {
	bob: {
		keys: each(0.1, -1, 90, (t) => ({
			to: [0, 0, FAR * (Math.cos((2 * Math.PI * (t - COMES)) / SLOW) - 1)],
		})),
	},
	...Object.fromEntries(
		Array.from({ length: 9 }, (_, i): [string, Played] => {
			const a = (i - 4) * STEP * DEGREES;
			return [
				`heap-${i}`,
				{
					about: [FAR * Math.sin(a), 0.3, FAR * (Math.cos(a) - 1)],
					keys:
						i === 4
							? [
									{ at: COMES - 0.6, size: 1 },
									{ at: COMES, size: [1.2, 0.18, 1.2] },
								]
							: [{ at: 0 }],
				},
			];
		}),
	),
};

/** Metres that the stone falls, and seconds that it takes: as from a tower of twenty metres. */
const [DEEP, FALL] = [8.15, 2];
const fallen = (t: number) =>
	-DEEP * Math.min(1, Math.max(0, t) / FALL) ** 2 +
	// (It hops once, and lies.)
	0.22 * Math.max(0, 1 - ((t - FALL - 0.2) / 0.2) ** 2);
export const lands: Plays = {
	still: none,
	tower: stays,
	stone: { keys: each(0.05, 0, 2.6, (t) => ({ to: [0, fallen(t), 0] })) },
};
/** The second in which what is only thought of begins to go back to where it was. */
const BACK = 9.1;
/**
 * What they feared who said that the Earth stands: the ground goes off with the tower, and leaves the stone. For that is
 * only thought of, the tower comes back in the end, and the stone lies at its foot.
 */
export const leaves: Plays = {
	still: stays,
	tower: {
		keys: [
			{ at: 0 },
			{ at: 1.9, to: [46, 0, 0], way: "in" },
			{ at: 1.91, seen: false, way: "jump" },
			{ at: BACK, to: [46, 0, 0], seen: true, way: "jump" },
			{ at: BACK + 1.6, to: [0, 0, 0], way: "out" },
		],
	},
	stone: {
		keys: [
			...each(0.05, 0, 2.6, (t) => ({
				to: [0, fallen(t) - 0.08 * Math.min(1, Math.max(0, t) / FALL), 0],
			})),
			{ at: BACK + 1.2, to: [0, -DEEP - 0.08, 0] },
			{ at: BACK + 1.6, to: [0, -DEEP, 0] },
		],
	},
};
/** Tower, ground and stone all go to the right, one as fast as the other; the stone falls when they have gone for so long. */
const goes = (t: number) => Math.max(0, t);
const GOING = 1.5;
export const together: Plays = {
	still: none,
	tower: { keys: each(1, 0, 6, (t) => ({ to: [goes(t), 0, 0] })) },
	stone: {
		keys: each(0.05, 0, 6, (t) => ({ to: [goes(t), fallen(t - GOING), 0] })),
	},
};

/** Things that go by from the right to the left one after the other and come again, behind what hides them at both ends. */
const goBy = (
	name: string,
	many: number,
	apart: number,
	fast: number,
): Plays => {
	const long = many * apart;
	return Object.fromEntries(
		Array.from({ length: many }, (_, i): [string, Played] => {
			const from = (i + 0.5) * apart - long / 2;
			if (!fast)
				return [`${name}-${i}`, { keys: [{ at: 0, to: [from, 0, 0] }] }];
			// (When it first comes to the end on the left.)
			const first = (from + long / 2) / fast - 6 * (long / fast);
			return [
				`${name}-${i}`,
				{
					keys: Array.from({ length: 24 }, (_, k): Key[] => {
						const at = first + (k * long) / fast;
						return [
							{ at, to: [-long / 2, 0, 0] },
							{ at: at + 0.001, to: [long / 2, 0, 0], way: "jump" },
						];
					}).flat(),
				},
			];
		}),
	);
};
const shutter = (side: number): Played => ({
	about: [side * 0.62, 1.28, 0.045],
	keys: [
		{ at: 0, spin: 0 },
		{ at: 1.2, spin: -side * 108, way: "out" },
	],
});
const window = (fast: number): Plays => ({
	still: stays,
	beyond: stays,
	"shutter-l": shutter(-1),
	"shutter-r": shutter(1),
	...goBy("shore", 8, 0.26, 0.26 * fast),
	...goBy("hill", 3, 0.64, 0.06 * fast),
	...goBy("ripple", 5, 0.4, 0.46 * fast),
});
export const moored = window(0);
export const sails = window(1);

/** One drop after the other: it grows, comes off, and falls into the neck under it. */
const DROP = 1.6;
export const drips: Plays = {
	drop: {
		about: [0, 0.313, 0],
		keys: Array.from({ length: 70 }, (_, i): Key[] => {
			const at = (i - 15) * DROP;
			return [
				{ at, to: [0, 0, 0], size: 0.15, seen: true, way: "jump" },
				{ at: at + 1, size: 1 },
				{ at: at + 1.17, to: [0, -0.155, 0], way: "in" },
				{ at: at + 1.171, seen: false, way: "jump" },
			];
		}).flat(),
	},
};

/** Against the clock from above, once in so many seconds. */
const rounds = (seconds: number, about?: V): Played => ({
	...(about && { about }),
	keys: [
		{ at: -40, spin: (360 * 40) / seconds },
		{ at: 120, spin: (-360 * 120) / seconds },
	],
});
export const swim: Plays = {
	"fish-0": rounds(15),
	"fish-1": rounds(10),
	"fish-2": rounds(21),
};

const SUN: V = [0.128, 0.04, 0.008];
export const drawn: Plays = { earth: stays, others: stays };
export const orbits: Plays = {
	earth: rounds(9, SUN),
	others: rounds(24, SUN),
};
