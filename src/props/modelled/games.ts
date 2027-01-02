/** Chess, a game of discs, pool and papers: what the tale of the boy who played games has. The shapes come from scripts/stage-props/chess.py and pastimes.py. */
import type { V } from "../../algorithms/vector";
import type { Model } from "./plans";
import type { Key, Played, Plays } from "./playing";

const hidden: Played = { keys: [{ at: 0, seen: false }] };
const appears = (at: number): Played => ({
	keys: [
		{ at: 0, seen: false },
		{ at, seen: true, way: "jump" },
	],
});
const hiddenAll = (names: readonly string[]): Plays =>
	Object.fromEntries(names.map((name) => [name, hidden]));

// --- chess: whoever looks sits where Black does ---
const SQUARE = 0.05;
/** From one square to another. */
const way = (from: string, to: string): V => {
	const at = (it: string) =>
		[-it.charCodeAt(0) * SQUARE, +it[1]! * SQUARE] as const;
	const [[a, b], [c, d]] = [at(from), at(to)];
	return [c - a, 0, d - b];
};
const raised = ([x, , z]: V, y: number): V => [x, y, z];
const part = ([x, y, z]: V, much: number): V => [x * much, y * much, z * much];
/** Somebody takes a piece up, over to its place, and sets it down. */
const moved = (at: number, to: V, from: V = [0, 0, 0]): Key[] => {
	const all: V = [to[0] - from[0], 0, to[2] - from[2]];
	const mid = (much: number): V =>
		part(all, much).map((it, k) => it + from[k]!) as unknown as V;
	return [
		{ at, to: from },
		{ at: at + 0.22, to: raised(mid(0.1), 0.035), way: "out" },
		{ at: at + 0.72, to: raised(mid(0.95), 0.035) },
		{ at: at + 0.86, to, way: "in" },
	];
};

/** Those that are lost lie beside the board: which ones of each kind. */
const lost = (
	[
		["white-pawn", 0, 8],
		["white-rook", 1, 1],
		["black-pawn", 0, 8],
		["black-rook", 0, 2],
		["black-knight", 0, 2],
		["black-bishop", 0, 2],
	] as const
).flatMap(([name, first, many]) =>
	Array.from({ length: many }, (_, i) => `${name}-${first + i}`),
);
/** Where the black king may not go, one after the other, and when that is seen. */
const SHUT = [
	["g8", 0.8],
	["h7", 2],
	["g7", 3.2],
] as const;
const noMarks = hiddenAll([
	...SHUT.flatMap(([it], i) => [`shut-${i}`, `way-${it}`]),
	"home",
]);
/**
 * 7k/6R1/8/5N1q/8/8/1B6/2K5, Black to move: only to give the queen away on d1 is a draw, all else is lost (so the
 * tables of all endings with so few pieces say). The knight has just come there.
 */
const KNIGHT = way("e3", "f5");
const GIVEN = way("h5", "d1");
/** Beside the board, with what else White has taken: from where she stood. */
const TAKEN: V = [-0.165, -0.018, -0.228];
const knightIsThere: Played = { keys: [{ at: 0, to: KNIGHT }] };

const presses: Plays = {
	...noMarks,
	"white-knight-0": { keys: moved(0.4, KNIGHT) },
};
const gives: Plays = {
	...noMarks,
	"white-knight-0": knightIsThere,
	// (It slides, all the way, until it is before the king.)
	"black-queen-0": {
		keys: [
			{ at: 0.5 },
			{ at: 1.4, to: part(GIVEN, 0.72), way: "in" },
			{ at: 2.1, to: GIVEN, way: "out" },
		],
	},
};
const takes: Plays = {
	...noMarks,
	"white-knight-0": knightIsThere,
	"black-queen-0": {
		keys: [
			{ at: 0.4, to: GIVEN },
			{ at: 0.65, to: raised(GIVEN, 0.07), way: "out" },
			{ at: 1.25, to: raised(TAKEN, 0.07) },
			{ at: 1.45, to: TAKEN, way: "in" },
		],
	},
	"white-king-0": { keys: moved(1.5, way("c1", "d1")) },
};
const shut: Plays = {
	"white-knight-0": knightIsThere,
	"black-queen-0": { keys: [{ at: 0, to: TAKEN }] },
	"white-king-0": { keys: [{ at: 0, to: way("c1", "d1") }] },
	...Object.fromEntries(
		SHUT.flatMap(([square, at], i) => [
			[`shut-${i}`, appears(at)],
			// (What sees it is there for as long as that is being said.)
			[
				`way-${square}`,
				{
					keys: [
						{ at: 0, seen: false },
						{ at, seen: true, way: "jump" },
						{ at: at + 1.1, seen: false, way: "jump" },
					],
				} satisfies Played,
			],
		]),
	),
	home: { ...appears(4.8) },
};
/** One king, who is set down in the middle of an empty board. */
const alone: Plays = {
	...noMarks,
	...hiddenAll([
		...["king", "rook", "bishop", "knight"].map((it) => `white-${it}-0`),
		"black-queen-0",
		"clock",
		...lost,
	]),
	"black-king-0": {
		keys: [
			{ at: 0, to: raised(way("h8", "d5"), 0.16), seen: false },
			{ at: 0.3, seen: true, way: "jump" },
			{ at: 0.95, to: raised(way("h8", "d5"), 0.012), way: "out" },
			{ at: 1.05, to: way("h8", "d5"), way: "in" },
		],
	},
};

// --- the game of discs ---
/** As it stands when it is first seen, from above, and where Black then puts a disc, four times one after the other: White can nowhere put one. */
export const discs = {
	stands: [
		"BBBBBBBB",
		".BBBBBBB",
		"W.WWBWBB",
		"WWWBWBBB",
		"WWBBWBBB",
		"WWBBBWWB",
		"WWWBWW.B",
		"BWWWWWW.",
	],
	black: [
		[7, 7],
		[0, 1],
		[1, 2],
		[6, 6],
	],
} as const;
type Cells = string[][];
const WAYS = [-1, 0, 1]
	.flatMap((x) => [-1, 0, 1].map((y) => [x, y] as const))
	.filter(([x, y]) => x || y);
/** What turns over when one of a colour puts a disc there: all of the other's that lie between that and one's own. */
export const turnedBy = (
	cells: Cells,
	mine: string,
	[x, y]: readonly [number, number],
) =>
	cells[y]![x] !== "."
		? []
		: WAYS.flatMap(([a, b]) => {
				const run: [number, number][] = [];
				let [u, v] = [x + a, y + b];
				while (cells[v]?.[u] && cells[v]![u] !== "." && cells[v]![u] !== mine) {
					run.push([u, v]);
					[u, v] = [u + a, v + b];
				}
				return cells[v]?.[u] === mine ? run : [];
			});
const EVERY = 1.5;
const turnsBlack: Plays = (() => {
	const cells: Cells = discs.stands.map((it) => [...it]);
	const all = cells.flatMap((row, y) =>
		row.map((one, x) => ({ one, name: `${x}${y}` })),
	);
	const numbered = (one: string) =>
		new Map(all.filter((it) => it.one === one).map(({ name }, i) => [name, i]));
	const [white, later] = [numbered("W"), numbered(".")];
	const plays: Record<string, Played> = {};
	for (const [i, [x, y]] of discs.black.entries()) {
		const at = 0.6 + EVERY * i;
		plays[`later-${later.get(`${x}${y}`)}`] = appears(at);
		for (const [u, v] of turnedBy(cells, "B", [x, y])) {
			const from = at + 0.1 + 0.11 * Math.max(Math.abs(u - x), Math.abs(v - y));
			plays[`white-${white.get(`${u}${v}`)}`] = {
				about: [(u - 3.5) * 0.0232, 0.72 + 0.245 + (3.5 - v) * 0.0232, 0.028],
				keys: [{ at: from }, { at: from + 0.24, size: [0, 1, 1], way: "in" }],
			};
			cells[v]![u] = "B";
		}
		cells[y]![x] = "B";
	}
	return plays;
})();
/** Before all that. */
const waits: Plays = hiddenAll(discs.black.map((_, i) => `later-${i}`));

// --- pool: the white ball meets a red one, which goes into the pocket ---
const [CUE, RED, HOLE] = [
	[-0.3, 0.16],
	[0.42, -0.16],
	[0.942, -0.492],
] as const;
const shot: Plays = (() => {
	const far = Math.hypot(HOLE[0] - RED[0], HOLE[1] - RED[1]);
	const [a, b] = [(HOLE[0] - RED[0]) / far, (HOLE[1] - RED[1]) / far];
	// (They meet where the two are as far apart as a ball is thick, on the line to the pocket.)
	const meets: V = [
		RED[0] - 0.058 * a - CUE[0],
		0,
		RED[1] - 0.058 * b - CUE[1],
	];
	return {
		"white-0": {
			keys: [
				{ at: 0.5 },
				{ at: 1.1, to: meets },
				{ at: 3, to: [meets[0] + 0.17, 0, meets[2] + 0.05], way: "out" },
			],
		},
		"red-0": {
			keys: [
				{ at: 1.1 },
				{ at: 1.9, to: [a * far, 0, b * far], way: "out" },
				{ at: 2.02, to: [a * far, -0.09, b * far], way: "in" },
				{ at: 2.03, seen: false, way: "jump" },
			],
		},
	};
})();

export const games = {
	chessgame: {
		version: 1,
		label: "チェスの対局",
		means:
			"A game of chess on a table of its own, with a clock beside the board: whoever is on its mark plays White, and those who watch see it as Black does, who sits on their side; a chair goes to either side of it; nobody can carry it or move its pieces",
		can: ["comeOpen"],
		of: {
			name: "does",
			usual: "presses",
			of: ["opening", "presses", "gives", "takes", "shut", "one-piece"],
			means:
				"all the pieces before the first move (opening); or an end of ten hours with six pieces left, in which White moves a knight at 0.4 seconds (presses); after that Black's queen slides all across the board to stand right beside the white king, at 2.1 (gives); the king takes her, by 2.4 (takes); the three squares beside the black king go red at 0.8, 2 and 3.2, each with a line from what guards it (on the third stands the rook itself, with a bishop far behind it), and at 4.8 his own is lit (shut); or a bare board on which one black king is set down at 1 (one-piece)",
		},
		files: {
			opening: "chessgame-opening",
			...Object.fromEntries(
				["presses", "gives", "takes", "shut", "one-piece"].map((it) => [
					it,
					"chessgame-ending",
				]),
			),
		},
		plays: { presses, gives, takes, shut, "one-piece": alone },
		size: [0.92, 0.873, 0.84],
		straight: 0.86,
		pages: { any: { from: 0.7, to: 0.88, wide: 0.52 } },
	},
	chessrows: {
		version: 1,
		label: "チェス大会の広間",
		means:
			"Ten long tables of a chess tournament in two rows of five, thirty boards with clocks beside them, and an aisle 1.7 metres wide down the middle, in which people walk and stand: it goes to `floor-middle` of a room that is 11 metres wide and 10 deep; nobody can sit there but those who do",
		can: ["comeOpen"],
		of: {
			name: "seats",
			usual: "seats-taken",
			of: ["seats-taken", "seats-empty"],
			means:
				"whether sixty people sit there, bent over their games (seats-taken), or the chairs are empty (seats-empty)",
		},
		files: { "seats-taken": "chessrows", "seats-empty": "chessrows" },
		size: [7.82, 1.285, 8.49],
	},
	discdesk: {
		version: 1,
		label: "古いコンピューターの机",
		means:
			"A desk with a computer of the eighties on it, all in one with its keys, and a screen behind them on which there is a game of black and white discs; it stands on the floor, its screen to those who watch; nobody can carry it",
		can: ["comeOpen"],
		of: {
			name: "does",
			usual: "waits",
			of: ["waits", "turns-black"],
			means:
				"the game stands still, half of it white (waits), or Black puts a disc four times, every 1.5 seconds from 0.6 on, and what is white turns over until all but three are black (turns-black)",
		},
		files: { waits: "discdesk", "turns-black": "discdesk" },
		plays: { waits, "turns-black": turnsBlack },
		size: [1.24, 1.128, 0.67],
		straight: 0.42,
		pages: { any: { from: 0.86, to: 1.08, wide: 0.36 } },
	},
	discbook: {
		version: 1,
		label: "オセロの盤と本",
		means:
			"A small table with an open book on it, a picture of a game of discs among its words, and beside that the game itself; it stands on the floor, to be looked at from above; nobody can carry it",
		can: [],
		size: [0.92, 0.748, 0.52],
		straight: 0.7,
		pages: { any: { from: 0.7, to: 0.75, wide: 0.84 } },
	},
	pooltable: {
		version: 2,
		label: "玉突きの台",
		means:
			"A pool table of a pub, with nine balls on it; it stands on the floor, along the way of those who watch; nobody can carry it",
		can: ["comeOpen"],
		of: {
			name: "does",
			usual: "waits",
			of: ["waits", "shot"],
			means:
				"the balls lie there (waits), or the white one goes off at half a second, meets a red one at 1.1, and that falls into the far pocket on the right at 2 (shot)",
		},
		files: { waits: "pooltable", shot: "pooltable" },
		plays: { waits: {}, shot },
		size: [2.164, 0.862, 1.24],
		straight: 0.8,
		pages: { any: { from: 0.76, to: 0.86, wide: 2.1 } },
		// (To one side of its mark, as in scripts/stage-props/pastimes.py.)
		bulks: [{ from: [-1.072, 0.43, 0], to: [0.232, 0.43, 0], round: 0.43 }],
	},
	paperpile: {
		version: 1,
		label: "紙の山",
		means:
			"Two piles of papers and folders side by side, for the top of a table: on the sheet that lies uppermost on the right are rings of dots, as rays leave them that go through a crystal; nobody can carry it",
		can: ["comeOpen"],
		of: {
			name: "does",
			usual: "sheet-lies",
			of: ["sheet-lies", "sheet-turned"],
			means:
				"whether that sheet stays there (sheet-lies), or is turned over onto the left pile, from 0.3 to 1.2 seconds (sheet-turned)",
		},
		files: { "sheet-lies": "paperpile", "sheet-turned": "paperpile" },
		plays: {
			"sheet-lies": {},
			"sheet-turned": {
				top: {
					about: [0.002, 0.158, 0],
					keys: [
						{ at: 0.3 },
						{ at: 0.75, turn: -100, way: "in" },
						{ at: 1.2, turn: -180, way: "out" },
					],
				},
			},
		},
		size: [0.5, 0.162, 0.34],
		straight: 0.3,
	},
} as const satisfies Record<string, Model>;
