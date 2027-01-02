/** What the ways to play the props of the tale of the lamps before a door are made of (./which-light.ts, ./which-light-acted.ts). */
import type { V } from "../../algorithms/vector";
import type { Key, Played, Plays } from "./playing";

export const moves = { version: 1, can: ["comeOpen"] } as const;
export function choices<T extends Record<string, Plays>>(
	name: string,
	means: string,
	plays: T,
) {
	const of = Object.keys(plays);
	return {
		of: { name: "does", means, of, usual: of[0]! },
		files: Object.fromEntries(of.map((id) => [id, name])),
		plays,
	};
}
export const hidden: Played = { keys: [{ at: 0, seen: false }] };
export const still: Played = { keys: [{ at: 0 }] };
export const from = (at: number, till?: number): Played => ({
	keys: [
		{ at: 0, seen: false },
		{ at, seen: true },
		...(till === undefined ? [] : [{ at: till, seen: false }]),
	],
});
export const till = (at: number): Played => ({
	keys: [{ at: 0 }, { at, seen: false }],
});
/** It grows out of one place. */
export const grows = (about: V, at: number, long: number): Played => ({
	about,
	keys: [
		{ at, size: 0 },
		{ at: at + long, size: 1, way: "out" },
	],
});
export const sampled = (
	since: number,
	long: number,
	steps: number,
	key: (part: number) => Omit<Key, "at">,
): Key[] =>
	Array.from({ length: steps + 1 }, (_, i) => ({
		at: since + (long * i) / steps,
		...key(i / steps),
	}));
