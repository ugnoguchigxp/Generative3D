/** How the parts of the things of the tale of the two wards go (scripts/stage-props/maternity.py): candles that go out, and marks of a hand that come to be seen. Numbers alone, by the second (./playing.ts). */
import type { Key, Played, Plays } from "./playing";

/** So many of the hundred candles go out together, one lot after the other: 1, 2, 3, 5, 11 and 18 of them are out then. */
const LOTS = [1, 1, 1, 2, 6, 7];
/** Of a month: from when on all burn, and when each lot goes out after that. */
type Month = readonly [from: number, ...out: number[]];
/** (A flame is there or is not: a lot has no middle that it could grow small towards.) */
const months = (...each: Month[]): Plays =>
	Object.fromEntries(
		LOTS.map((_, i): [string, Played] => {
			const keys = each.flatMap(([from, ...out]): Key[] => [
				{ at: from, seen: true, way: "jump" },
				...(out[i] === undefined
					? []
					: [{ at: from + out[i], seen: false, way: "jump" as const }]),
			]);
			return [`out-${i}`, { keys }];
		}),
	);

/** None goes out. */
export const burn = months([0]);
/** One of a hundred, in either ward, once both had learnt it. */
export const oneOut = months([0, 1]);
/** The same, and then a month of that year in which not one goes out. */
export const oneThenNone = months([0, 1], [13]);
/** Of a hundred mothers in the second ward, three; and in the first, eleven. */
export const three = months([0, 0.8, 1.8, 2.8]);
export const eleven = months([0, 0.5, 1, 1.5, 2.1, 2.8]);
/** December, January and February: five, three and two. */
export const winter = months(
	[0, 0.7, 1.1, 1.5, 1.9],
	[4, 0.7, 1.1, 1.5],
	[8, 0.7, 1.1],
);
/** April: eighteen, and it seemed to have stopped before the last seven. */
export const april = months([0, 0.4, 0.8, 1.2, 1.7, 2.3, 3.6]);
/** April, as it was; then June and July, once hands were washed: two, and one. */
export const summer = months([0, 0, 0, 0, 0, 0, 0], [3.6, 0.8, 1.4], [7, 0.8]);

const marks = (many: number, each: (i: number) => Key[]): Plays =>
	Object.fromEntries(
		Array.from({ length: many }, (_, i): [string, Played] => [
			`mark-${i}`,
			{ keys: each(i) },
		]),
	);
export const unmarked = (many: number) =>
	marks(many, () => [{ at: 0, seen: false }]);
/** Seconds till the first mark, when the hand is on the rail, and from one to the next: it goes 25 centimetres meanwhile. */
const LAID = { first: 1.05, every: 0.376 };
/** The same from bed to bed: as fast as it is told. */
const BEDS = { first: 0.6, every: 0.7 };
export const marked = (many: number) =>
	marks(many, (i) => [
		{ at: 0, seen: false },
		{ at: LAID.first + (many - 1 - i) * LAID.every, seen: true, way: "jump" },
	]);
/** The same from the first to the last: from one bed to the next. */
export const spread = (many: number) =>
	marks(many, (i) => [
		{ at: 0, seen: false },
		{ at: BEDS.first + i * BEDS.every, seen: true, way: "jump" },
	]);
