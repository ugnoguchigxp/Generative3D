import { noise2 } from "../value-noise";
import { smooth } from "../vector";
import type { WaterfallForm } from "./kinds";
import type { Along } from "./line";

/** Metres a second for each second that something falls. */
export const G = 9.81;
/** On the lip the water is so much shallower than where it goes as fast as waves do, a little way before it (Rouse, 1936). */
const BRINK = 0.715;
/** The water holds together for so many metres, by how much of it there is (Horeni: `L = 6 q^0.32`). No rule for this is sure; `holds` is there to set it by what is seen. */
const HOLDS = [6, 0.32] as const;
/** The water at one place on the lip. */
export type Brink = {
	/** How high the rock stands there over `high`. */
	rock: number;
	/** Square metres a second: how much goes over each metre. */
	q: number;
	/** How deep it is, and how fast it leaves. */
	deep: number;
	fast: number;
	/** Metres that it falls before it has broken up. */
	holds: number;
};

/** The deepest that water going over rock as high as `rock` is where it goes as fast as waves do, if it stands at `level`. */
const critical = (level: number, rock: number) =>
	Math.max(0, ((level - rock) * 2) / 3);

/** How far the rock stands over `high` at `off` metres from the end of a lip so long: there it comes out of the water and meets the bank. */
export function endsAt(off: number, long: number, high: number) {
	if (long <= 0) return 0;
	const end = 1 - smooth(0, Math.min(long * 0.12, high * 0.35), off);
	return high * 0.22 * end ** 2;
}

/** How far the rock is cut down under `high` at `u` metres along a lip so long: 0 or less. */
export function notchAt(
	notches: WaterfallForm["notches"],
	u: number,
	long: number,
) {
	let deepest = 0;
	for (const [at, wide, deep] of notches) {
		const off = Math.abs(u - at * long) / (wide / 2);
		deepest = Math.min(deepest, -deep * (1 - smooth(0.7, 1.15, off)));
	}
	return deepest;
}

/** What goes over each place of the lip so that it is `flow` in all: the water above stands at one level, and rock that lies lower gets more of it. */
export function brinks(
	line: readonly Along[],
	{
		high: drop,
		flow,
		ragged: [high, wave],
		notches,
		holds,
		deep,
	}: Pick<
		WaterfallForm,
		"high" | "flow" | "ragged" | "notches" | "holds" | "deep"
	>,
	seed: number,
): { level: number; brinks: Brink[] } {
	const long = line.at(-1)!.u;
	const each = long / (line.length - 1);
	const even = (((flow / long) ** 2 / G) ** (1 / 3) * 3) / 2;
	const rocks = line.map(({ u }) => {
		const waves =
			0.78 * noise2(u / wave, 3.5, seed) +
			0.22 * noise2(u / (wave * 0.23), 8.5, seed + 1) -
			0.5;
		return (
			high * waves +
			endsAt(Math.min(u, long - u), long, drop) +
			notchAt(notches, u, long)
		);
	});
	const over = (level: number) =>
		rocks.reduce(
			(sum, rock) => sum + Math.sqrt(G * critical(level, rock) ** 3) * each,
			0,
		);
	let [low, top] = [Math.min(...rocks), Math.max(...rocks) + 4 * even + 1];
	while (over(top) < flow) top += top - low;
	for (let i = 0; i < 60; i++) {
		const middle = (low + top) / 2;
		if (over(middle) < flow) low = middle;
		else top = middle;
	}
	const level = (low + top) / 2;
	return {
		level,
		brinks: rocks.map((rock) => {
			const y = critical(level, rock);
			if (!y) return { rock, q: 0, deep: 0, fast: 0.2, holds: 0.05 };
			const q = Math.sqrt(G * y ** 3);
			const own = BRINK * y * deep;
			return {
				rock,
				q,
				deep: own,
				fast: Math.max(0.2, q / own),
				holds: 0.05 + holds * HOLDS[0] * q ** HOLDS[1],
			};
		}),
	};
}
