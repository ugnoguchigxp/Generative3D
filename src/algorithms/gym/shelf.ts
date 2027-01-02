/**
 * Things that are not made here. A chair, a door, a goal or a lamp is one of ../../things, which everybody shares: here it
 * is only said which one, with what values, and where each of them stands. Whoever draws the hall brings them
 * (../../parts/gyms/things.ts).
 */
import type { V } from "../vector";
import type { Layer } from "./index";

export type Stood = {
	/** What it is called among the things, and what is asked of it. */
	thing: string;
	values: Readonly<Record<string, number | string>>;
	layer: Layer;
	/** Four numbers for each: x, y, z and where its front looks (0 is +z). */
	at: number[];
	/** It is on a wall, and nobody sees it from behind. */
	wall?: true;
};
export class Shelf {
	private readonly kept = new Map<string, Stood>();
	stand(
		thing: string,
		values: Stood["values"],
		layer: Layer,
		[x, y, z]: V,
		turn: number,
		on?: "wall",
	) {
		const key = JSON.stringify([thing, values, layer]);
		const own = this.kept.get(key) ?? {
			thing,
			values,
			layer,
			at: [],
			...(on && { wall: true as const }),
		};
		this.kept.set(key, own);
		own.at.push(x, y, z, turn);
	}
	all = () => [...this.kept.values()];
}
