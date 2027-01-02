/** Where each letter of a title goes, how large it is, and when it comes. */
import type { Flat } from "../../algorithms/solid";
import { type Carved, carved, type Letters } from "../../algorithms/writing";
import { grounds, MOST, motionOf, ROWS, type Said } from "./plan";

/** How high a letter of the title and of a name may be, in metres, and from one row to the next, of that. */
const [LARGEST, NAMES, ROW] = [0.52, 0.125, 1.2];
/** What is left free between the letters and the rim. */
const FREE = 0.075;
/** The plate: how far its middle is under that of the whole, of how high that is, and what it is larger than its letters. */
const PLATE = { at: { round: -0.6, board: -0.64 }, by: [0.11, 0.055] } as const;
/** Seconds in which the first letter comes and the last, and after which the plate does. */
export const TIMES = { first: 0.35, last: 1.75, plate: 1.85 } as const;

export type Row = {
	signs: Carved[];
	/** How far its letters go to the left and to the right, and how high up their middle is. */
	x: readonly [number, number];
	y: number;
};
export type Laid = {
	title: Row[];
	/** When each sign of each row comes. */
	when: number[][];
	high: number;
	plate?: { names: Row[]; wide: number; high: number; y: number };
};

const rowsOf = (words: string, most: number) =>
	words
		.split(ROWS)
		.map((it) => it.trim())
		.filter(Boolean)
		.slice(0, most);

/** Rows of words, each with the middle of what is seen of it over 0. `most`: how long each of them may be. */
const set = (
	rows: readonly string[],
	middle: number,
	{ high, type }: { high: number; type: Said["type"] },
	most: (row: number) => number,
	letters: Letters,
): Row[] =>
	rows.flatMap((words, i) => {
		const signs = carved({ words, type, high, most: most(i) }, letters);
		if (!signs.length) return [];
		const from = Math.min(...signs.map(({ x }) => x[0]));
		const to = Math.max(...signs.map(({ x }) => x[1]));
		const y = middle + ((rows.length - 1) / 2 - i) * high * ROW;
		const off = -(from + to) / 2;
		const moved = ([a, b]: Flat): Flat => [a + off, b + y];
		return [
			{
				signs: signs.map(({ drawings, x, y: [low, top] }) => ({
					drawings: drawings.map((it) => it.map((ring) => ring.map(moved))),
					x: [x[0] + off, x[1] + off] as const,
					y: [low + y, top + y] as const,
				})),
				x: [from + off, to + off] as const,
				y,
			},
		];
	});

export function laid(
	{ title, names, type, on, with: moves }: Said,
	letters: Letters,
): Laid {
	const ground = grounds[on];
	const { keeps: [side, above] = [0, 0] } = motionOf(moves);
	const people = rowsOf(names, MOST.names);
	const small = people.length > 1 ? NAMES * 0.86 : NAMES;
	const plateHigh = people.length * small * ROW + 2 * PLATE.by[1];
	const plateAt = ground.high * PLATE.at[on];
	const [top, foot] = [
		ground.high - FREE - above,
		people.length ? plateAt + plateHigh / 2 + FREE * 0.6 : -ground.high + FREE,
	];
	/** How far one may go to either side so high up. */
	const half = (y: number) =>
		on === "round"
			? Math.sqrt(Math.max(0, (ground.wide - side) ** 2 - y ** 2)) - FREE
			: ground.wide - side - FREE;
	const rows = rowsOf(title, MOST.title);
	/** With letters so high: the middle of all rows, and the least room that one of them has. */
	const tried = (high: number) => {
		const all = rows.length * high * ROW;
		const free = top - foot - all;
		// (What is round has most room near its own middle.)
		const middle =
			on === "round"
				? Math.min(top - all / 2, Math.max(foot + all / 2, 0.1))
				: (top + foot) / 2;
		const room = rows.map((_, i) => {
			const y = middle + ((rows.length - 1) / 2 - i) * high * ROW;
			return 2 * Math.min(half(y - high / 2), half(y + high / 2));
		});
		return { free, middle, room };
	};
	let high = LARGEST;
	for (; high > 0.08; high *= 0.97) {
		const { free, room } = tried(high);
		if (free < 0) continue;
		const fits = rows.every((words, i) => {
			const row = set([words], 0, { high, type }, () => Infinity, letters)[0];
			return !row || row.x[1] - row.x[0] <= room[i]!;
		});
		if (fits) break;
	}
	const { middle, room } = tried(high);
	// (What is still too long for its row is made smaller by itself.)
	const placed = set(rows, middle, { high, type }, (i) => room[i]!, letters);
	const long = placed.reduce((sum, { x }) => sum + x[1] - x[0], 0);
	let gone = 0;
	const when = placed.map(({ signs, x }) => {
		const own = signs.map((it) => {
			const at = gone + (it.x[0] + it.x[1]) / 2 - x[0];
			return TIMES.first + ((TIMES.last - TIMES.first) * at) / long;
		});
		gone += x[1] - x[0];
		return own;
	});
	const plated = set(
		people,
		plateAt,
		{ high: small, type: "heavy" },
		() => 2 * ground.wide * 0.94,
		letters,
	);
	const wide = Math.max(0, ...plated.map(({ x }) => x[1] - x[0]));
	return {
		title: placed,
		when,
		high,
		...(plated.length && {
			plate: {
				names: plated,
				wide: wide + 2 * PLATE.by[0],
				high: plateHigh,
				y: plateAt,
			},
		}),
	};
}
