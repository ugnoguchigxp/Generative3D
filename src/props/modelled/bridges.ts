/** The map, seen from the same place throughout (scripts/stage-props/bridges.py).
 * Centimetres from its centre, east and north. A and D are islands, C and B banks. */
import type { Model } from "./plans";
import type { Key, Played, Plays } from "./playing";

const points = { A: [-32, 0], C: [0, 28], B: [0, -28], D: [34, 0] } as const;
type Place = keyof typeof points;
type Point = readonly [number, number];
/** From the island to the bank, except for the fifth, between the two islands. */
const spans = [
	["A", "C", -46],
	["A", "C", -18],
	["A", "B", -46],
	["A", "B", -18],
	["A", "D", 1],
	["D", "C", 34],
	["D", "B", 34],
] as const;
type Crossing = 0 | 1 | 2 | 3 | 4 | 5 | 6;
const show = (seen: boolean): Played => ({ keys: [{ at: 0, seen }] });
const appear = (at: number): Played => ({
	keys: [
		{ at: 0, seen: false },
		{ at, seen: true },
	],
});
const recede = (at: number): Played => ({
	about: [0, 0.4, 0],
	keys: [
		{ at },
		{ at: at + 1.4, size: [1, 1, 0.01], way: "in" },
		{ at: at + 1.41, seen: false },
	],
});
const town: Plays = {
	roofs: recede(0),
	streets: recede(2.5),
	dots: appear(5),
	lines: appear(8.8),
	decks: recede(10.4),
	land: recede(12.3),
};
const at = (time: number, [x, y]: Point): Key => ({
	at: time,
	to: [x / 100, y / 100, 0],
});
/** One second of rest at the end of each crossing. On the map the paths follow the
 * streets. On the slate they follow the strokes, all the way to the dot. */
function walk(
	start: Place,
	route: Crossing[],
	every: number,
	map: "town" | "slate" | "modern" = "town",
): Plays {
	const slate = map === "slate";
	const modern = map === "modern";
	const lights: Record<string, Played> = Object.fromEntries(
		spans.map((_, i) => ["lit" + i, show(false)]),
	);
	let here = start;
	const keys: Key[] = [at(0, points[start])];
	for (const [step, i] of route.entries()) {
		const [a, b, x] = spans[i];
		if (here !== a && here !== b)
			throw new Error(`Bridge ${i} cannot be reached from ${here}`);
		const sign = b === "C" ? 1 : -1;
		const bends: Point[] =
			i === 4
				? []
				: slate
					? [[x, sign * 16]]
					: [
							[x, a === "D" ? sign * 6 : 0],
							[x, sign * 26],
						];
		if (here === b) bends.reverse();
		here = here === a ? b : a;
		const from = step * every;
		for (const [j, p] of [...bends, points[here]].entries())
			keys.push(at(from + ((every - 1) * (j + 1)) / (bends.length + 1), p));
		keys.push(at(from + every, points[here]));
		lights["lit" + i] = appear(from + (every - 1) * 0.63);
	}
	return {
		...lights,
		bead: route.length ? { keys } : show(false),
		...(slate
			? {
					...numbers(false),
					lines: show(true),
					dots: show(true),
					seventh: show(true),
				}
			: {
					decks: show(true),
					extra: show(!modern),
					viaduct: show(modern),
					roofs: show(!modern),
				}),
	};
}
const numbers = (count: boolean) =>
	Object.fromEntries(
		["five", "north", "south", "east"].map((name, i) => [
			name,
			count ? appear(1 + i * 4) : show(false),
		]),
	);
const diagram = walk("A", [], 1, "slate");
const first: Crossing[] = [0, 1, 3, 2, 4, 5];
// Count the stretches of the viaduct separately, then mark the three other crossings.
const five = {
	...walk("A", [], 1, "modern"),
	lit0: appear(3.8),
	lit2: appear(7),
	lit4: appear(9.2),
	lit5: appear(10.4),
	lit6: appear(11.4),
};
const scenes = {
	"old-town": walk("A", [], 1),
	"from-island": walk("A", first, 3.9),
	"from-east": walk("D", [6, 2, 4, 5, 0, 3], 2.7),
	"in-reverse": walk("C", first.toReversed(), 2.5),
	"to-lines": town,
	"seven-lines": diagram,
	"in-pairs": walk("A", [0, 1, 4, 5], 6.75, "slate"),
	"back-home": walk("A", [0, 1], 4, "slate"),
	"count-ends": { ...diagram, ...numbers(true) },
	"six-lines": { ...walk("A", first, 2.75, "slate"), seventh: show(false) },
	"five-ways": five,
	"all-five": walk("A", [0, 5, 6, 2, 4], 5.15, "modern"),
} satisfies Record<string, Plays>;

// Face the near lens of the room. Each group moves in the plane of the map.
export const bridgePlays: Record<string, Plays> = Object.fromEntries(
	Object.entries(scenes).map(([name, parts]) => {
		const moves = Object.entries(parts).map(([id, part]) => [
			id,
			{ ...part, with: "frame" },
		]);
		return [
			name,
			{ frame: { keys: [{ at: 0, spin: 32 }] }, ...Object.fromEntries(moves) },
		];
	}),
);

export const bridges = {
	version: 1,
	label: "七つの橋の模型",
	means:
		"A relief map of two islands and two banks. Seen square on from above the town, on a low stand.",
	can: ["comeOpen"],
	of: {
		name: "does",
		means:
			"A walk from either island or in reverse, the town reduced to seven lines in about fourteen seconds, a pair of lines, the four counts, six lines without the southeast bridge, or five present crossings from west to east.",
		usual: "old-town",
		of: Object.keys(bridgePlays),
	},
	files: {
		"old-town": "bridges-walk",
		"from-island": "bridges-walk",
		"from-east": "bridges-walk",
		"in-reverse": "bridges-walk",
		"to-lines": "bridges-town",
		"seven-lines": "bridges-lines",
		"in-pairs": "bridges-lines",
		"back-home": "bridges-lines",
		"count-ends": "bridges-lines",
		"six-lines": "bridges-lines",
		"five-ways": "bridges-walk",
		"all-five": "bridges-walk",
	},
	plays: bridgePlays,
	size: [1.36, 0.79, 0.2],
} satisfies Model;
