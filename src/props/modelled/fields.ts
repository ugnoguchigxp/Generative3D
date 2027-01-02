/** Several sights in one file: for the props of One Drop (./one-drop.ts, ./one-drop-life.ts, ./one-drop-views.ts). */
import type { Played, Plays } from "./playing";

/** A part that is not there, and one that stays as it is. */
const hidden: Played = { keys: [{ at: 0, seen: false }] };
export const still: Played = { keys: [{ at: 0 }] };
/** One file for several sights: the parts that belong to another one are hidden. */
export function views<T extends Record<string, Plays>>(
	file: string,
	means: string,
	modes: T,
) {
	const of = Object.keys(modes);
	const parts = new Set(Object.values(modes).flatMap((m) => Object.keys(m)));
	const off = Object.fromEntries([...parts].map((part) => [part, hidden]));
	const plays = Object.fromEntries(
		of.map((id) => [id, { ...off, ...modes[id] }]),
	) as Record<keyof T, Plays>;
	return {
		of: { name: "does", means, of, usual: of[0]! },
		files: Object.fromEntries(of.map((id) => [id, file])),
		plays,
	};
}
