import type { Model } from "./plans";
import type { Played } from "./playing";

const moves = { version: 1, can: ["comeOpen"], straight: 0 } as const;
const from = (at: number): Played =>
	at === 0
		? { keys: [{ at: 0 }] }
		: {
				keys: [
					{ at: 0, seen: false },
					{ at, seen: true },
				],
			};

export const mendeleev = {
	porepair: {
		...moves,
		label: "すきまがある場合の断面図",
		means: "A possible source of error, cavities in one of two equal volumes",
		size: [3.6, 2, 0.027],
		plays: { "": { pores: from(0.65) } },
	},
} as const satisfies Record<string, Model>;
