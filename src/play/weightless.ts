/** Whoever weighs nothing: they leave the floor, and hang in the air until they are to stand. */
import type { PersonTrack } from "./timetable";

/** Seconds in which they come off the floor, and in which they are back on it. */
export const LEAVES = 2.6;
export const LANDS = 1.6;
/** Metres that their feet are over the floor then, as if they had only been lifted. */
export const LIFT = 0.36;
/** Seconds before a scene at which whoever floats in it already has left the floor. */
export const LONG_AGO = 20;

/** `much`: how far they are from standing, 0 to 1; `high`: metres that this lifts them; `since`: seconds since they left the floor. */
export type Afloat = { much: number; high: number; since: number };
const gently = (t: number) => {
	const x = Math.min(1, Math.max(0, t));
	return x * x * (3 - 2 * x);
};
/** How somebody floats at a second, if they do. */
export function afloatAt(
	{ floats }: Pick<PersonTrack, "floats">,
	t: number,
): Afloat | undefined {
	const last = floats?.findLast(({ from }) => from <= t);
	if (!last) return undefined;
	const { from, until = Infinity } = last;
	const much = gently((t - from) / LEAVES) * (1 - gently((t - until) / LANDS));
	return much > 0 ? { much, high: LIFT * much, since: t - from } : undefined;
}
