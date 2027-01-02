/** A game of go on a table, in numbers and names alone: ./records.ts has the stones, and ./index.ts draws it. */
import type { Values } from "../../algorithms/values";
import type { PropPlan } from "../../play/registered";

/** The table with all that is on it. */
export const SIZE = [0.92, 0.8, 0.84] as const;
/** How high its own table is, and the board's face. */
export const TOP = 0.7;
export const FACE = 0.76;
/** Without that table: the board, and a bowl on either side of it. */
const BOARD = [0.78, SIZE[1] - TOP, 0.52] as const;
/** How far one line is from the next, across and along. */
export const APART = [0.022, 0.0237] as const;

export const asks = {
	does: {
		means:
			"what is on the board, and what happens once it has come open: nothing on it (bare-board); the thirty-six stones before the thirty-seventh of the second game of Seoul, which comes down in half a second and is marked (move-37); the same game from there to its end in sixteen seconds, stone by stone as it was recorded (goes-on); the seventy-seven stones before the seventy-eighth of the fourth game, which comes down so (move-78); a few stones, and six places out of all that light up from 0.3 to 1.8 seconds (feels); or game after game that lays itself, the first in six seconds and each faster than the one before (learns)",
		usual: "bare-board",
		of: ["bare-board", "move-37", "goes-on", "move-78", "feels", "learns"],
	},
	stands: {
		means:
			"whether it is on a table of its own (own-table), or only the board and the bowls, to lie on a table that is there, between two who sit at it (on-a-table)",
		usual: "own-table",
		of: ["own-table", "on-a-table"],
	},
} as const satisfies Values;
export const isLow = ({ stands }: Readonly<Record<string, unknown>>) =>
	stands === "on-a-table";
export type Does = (typeof asks.does.of)[number];

export const gogame: PropPlan = {
	version: 1,
	means:
		"A board of go on its own table, with a bowl of stones for each of the two who play: the one at its mark has the black ones, and whoever sits across from there, on the side of those who watch, the white ones. For a chair on either side; nobody can carry it",
	can: ["comeOpen"],
	values: asks,
	// (As one sees it who leans over it.)
	straight: 0.86,
	page: (asked) => {
		const low = isLow(asked) ? TOP : 0;
		return { from: 0.75 - low, to: 0.77 - low, wide: 0.5 };
	},
	room: (asked) => ({ size: isLow(asked) ? BOARD : SIZE }),
};
