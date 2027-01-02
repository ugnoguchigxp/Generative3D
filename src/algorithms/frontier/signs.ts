/** Where a house of a frontier town has its board, and how large that may be: neither over the edge of its front nor behind its porch. */
import type { P } from "../house/pieces";
import type { V } from "../vector";
import type { Lettering } from "./trades";

/** Words on a board: the middle of it, which way it looks (a turn to the left about the upright, 0: along +z), and how large it is. */
export type SignPut = {
	words: string;
	at: V;
	turn: number;
	wide: number;
	high: number;
	/** How high its capital letters are. */
	letters: number;
	look: Lettering;
	/** Written on both of its sides. */
	both?: true;
	/** The words by themselves, on what is there already. */
	bare?: true;
};

/** About how wide a word is in heavy type, for each metre that its capitals are high. */
const longOf = (words: string) => 0.98 * words.length + 0.1;
/** The board goes out over the letters by so much of their height, to either side and up and down. */
const [ASIDE, OVER] = [0.7, 0.42] as const;
const [LEAST, MOST] = [0.2, 0.62] as const;

/** How far to either side of the middle there is wall under the upper edge `rim`, all the way from there up to `high`. */
function halfAt(rim: readonly P[], high: number) {
	let free = Infinity;
	for (let i = 1; i < rim.length; i++) {
		const [a, b] = [rim[i - 1]!, rim[i]!];
		if (Math.min(a[1], b[1]) >= high) continue;
		// (Where this piece of the edge comes down to that height; it is as wide on the other side.)
		const at =
			Math.max(a[1], b[1]) <= high || a[1] === b[1]
				? Math.min(Math.abs(a[0]), Math.abs(b[0]))
				: Math.abs(a[0] + ((b[0] - a[0]) * (high - a[1])) / (b[1] - a[1]));
		free = Math.min(free, at);
	}
	return free;
}

/** The board on the front: as large as the wall has room for it between `low` and the edge `rim`; none, if there is too little. */
export function boardOn(
	words: string,
	look: Lettering,
	rim: readonly P[],
	half: number,
	low: number,
	edge: number,
): SignPut | undefined {
	const top = Math.max(...rim.map(([, y]) => y)) - edge;
	for (let letters = MOST; letters >= LEAST; letters -= 0.03) {
		const high = letters * (1 + 2 * OVER);
		const wide = letters * (longOf(words) + 2 * ASIDE);
		const free = (up: number) =>
			Math.min(half, halfAt(rim, up + high + edge)) - 0.22;
		const fits: number[] = [];
		for (let up = low; up + high <= top; up += 0.06)
			if (wide <= 2 * free(up)) fits.push(up);
		if (!fits.length) continue;
		// (In the middle of the room that there is.)
		const up = fits[Math.floor(fits.length / 2)]!;
		return {
			words,
			at: [0, up + high / 2, 0],
			turn: 0,
			// (A short word has a board that goes on beside it.)
			wide: Math.max(wide, Math.min(2 * free(up), 1.3 * half)),
			high,
			letters,
			look,
		};
	}
	return undefined;
}
/** One that stands on the edge of the roof over the way, where a balcony next door would hide it on the wall: `low` is that edge, `out` how far it is from the wall. */
export function standing(
	words: string,
	look: Lettering,
	half: number,
	low: number,
	out: number,
): SignPut {
	const letters = Math.min(
		0.42,
		(2 * half - 0.5) / (longOf(words) + 2 * ASIDE),
	);
	const high = letters * (1 + 2 * OVER);
	return {
		words,
		at: [0, low + high / 2, out],
		turn: 0,
		wide: Math.max(letters * (longOf(words) + 2 * ASIDE), 0.9 * half),
		high,
		letters,
		look,
	};
}
/** A small one that hangs over the way, for whoever goes along the street. */
export const hanging = (
	words: string,
	look: Lettering,
	x: number,
	top: number,
	walk: number,
): SignPut => {
	const letters = Math.min(0.17, (walk - 0.9) / longOf(words));
	const high = letters * 2.1;
	return {
		words,
		at: [x, top - 0.12 - high / 2, walk / 2],
		turn: Math.PI / 2,
		wide: letters * (longOf(words) + 1.2),
		high,
		letters,
		look,
		both: true,
	};
};
