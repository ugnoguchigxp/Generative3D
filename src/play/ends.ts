/** How a work begins with its title, and how it comes to its end: for how long, and what is seen of it then. */
import type { SceneScript, Work } from "./script";
import type { Timetable } from "./timetable";

/** Seconds that the title of a work is seen for, if what is done in it does not take longer. */
export const TITLE = 5;

/** This scene is the title. */
export function titled(table: Timetable, poster?: SceneScript["poster"]) {
	table.title = true;
	if (poster) table.poster = poster;
	table.to = Math.max(table.to, table.from + TITLE);
}
/** This scene is the last: all of it stands still once it is over, and then goes dark. */
export function ended(table: Timetable, ends: NonNullable<Work["ends"]>) {
	const still = table.to;
	const dark = still + ends.still;
	table.ends = { still, dark, ...(ends.note && { note: ends.note }) };
	table.to = dark + ends.fades;
}

/** The second that a scene is seen as at a second: once it stands still, that at which it came to. */
export const seenAt = ({ ends }: Pick<Timetable, "ends">, second: number) =>
	ends ? Math.min(second, ends.still) : second;
/** How dark the picture has gone by then, 0 to 1. */
export const darkAt = (
	{ ends, to }: Pick<Timetable, "ends" | "to">,
	second: number,
) =>
	ends && second > ends.dark
		? Math.min(1, (second - ends.dark) / (to - ends.dark))
		: 0;
