/**
 * Shapes that there are already, put together as one prop: of the household's files, of what stands in the hangar, the castle
 * and the old towns (../parts), and what a function makes (../things). Numbers and names alone: ./pieces-drawn.ts has the
 * files fetched. So a shelf full of goods is made of those goods, and nothing is modelled for it anew.
 */
import { block, meshOf, solid } from "../algorithms/solid";
import { about, type V } from "../algorithms/vector";
import { castleStock } from "../parts/castle/stock";
import { edoStock } from "../parts/edo/stock";
import { hangarStock } from "../parts/hangar/stock";
import { heldFiles } from "../parts/household/held-files";
import type { StuffName } from "../parts/household/kinds";
import { kitchenFiles } from "../parts/household/kitchen-files";
import { otherFiles } from "../parts/household/other-files";
import { roomFiles } from "../parts/household/room-files";
import { setFiles } from "../parts/household/set-files";
import { kitchenVessels, otherVessels } from "../parts/household/vessels";
import { medinaStock } from "../parts/medina/stock";
import type { Part, Thing } from "../things/kit/thing";
import sizes from "./piece-sizes.json" with { type: "json" };

export const householdPieces = {
	...roomFiles,
	...kitchenFiles,
	...otherFiles,
	...heldFiles,
	...setFiles,
};
/** What is turned out of a section, and lies in no file. */
export const vesselPieces = { ...kitchenVessels, ...otherVessels };
/** What was modelled with its colours on its corners, and not with stuffs. */
export const stockPieces = {
	...hangarStock,
	...castleStock,
	...edoStock,
	...medinaStock,
};
/** What has a name of its own, in the order in which ./piece-sizes.json has it: its least and its greatest corner. */
export type PieceName = keyof typeof sizes &
	(
		| keyof typeof householdPieces
		| keyof typeof stockPieces
		| keyof typeof vesselPieces
	);

/**
 * One shape in its place. `at`: where the middle of its foot is; `turn`: degrees about the way up, its front to its left;
 * `up`: what lies flat stands on its nearer edge instead, its top to the front; `by`: so many times as large; `as`: other
 * stuffs for some of its own.
 */
export type Piece = {
	of: PieceName | Thing;
	at: V;
	turn?: number;
	up?: true;
	by?: number;
	as?: Partial<Record<StuffName, StuffName>>;
};
type Box = readonly [low: V, high: V];

const known = sizes as unknown as Readonly<Record<string, Box>>;
function boxOfThing({ parts }: Thing): Box {
	const [low, high] = [
		[Infinity, Infinity, Infinity],
		[-Infinity, -Infinity, -Infinity],
	];
	for (const { shape } of parts)
		for (const [i, v] of shape.position.entries()) {
			low[i % 3] = Math.min(low[i % 3]!, v);
			high[i % 3] = Math.max(high[i % 3]!, v);
		}
	return [low as never as V, high as never as V];
}
const ownBox = ({ of }: Piece): Box =>
	typeof of === "string" ? known[of]! : boxOfThing(of);

/** From a place on the shape itself to where that is in the whole, and the same of a way on it. */
export function placing(piece: Piece): { at(from: V): V; way(from: V): V } {
	const { at, turn = 0, up, by = 1 } = piece;
	const way = (from: V) =>
		about(
			[0, 1, 0],
			(turn * Math.PI) / 180,
			up ? about([1, 0, 0], Math.PI / 2, from) : from,
		);
	const [low, high] = ownBox(piece);
	const middle: V = [
		(low[0] + high[0]) / 2,
		(low[1] + high[1]) / 2,
		(low[2] + high[2]) / 2,
	];
	const lifted = up ? (high[2] - low[2]) / 2 : (high[1] - low[1]) / 2;
	return {
		way,
		at([x, y, z]) {
			const [a, b, c] = way([x - middle[0], y - middle[1], z - middle[2]]);
			return [at[0] + a * by, at[1] + (b + lifted) * by, at[2] + c * by];
		},
	};
}
/** What it takes up where it stands. */
export function boxOf(piece: Piece): Box {
	const [low, high] = ownBox(piece);
	const to = placing(piece);
	const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((i) =>
		to.at([
			(i & 1 ? high : low)[0],
			(i & 2 ? high : low)[1],
			(i & 4 ? high : low)[2],
		]),
	);
	const ends = (pick: (...all: number[]) => number): V => [
		pick(...corners.map((it) => it[0])),
		pick(...corners.map((it) => it[1])),
		pick(...corners.map((it) => it[2])),
	];
	return [ends(Math.min), ends(Math.max)];
}
/** Wide, high and deep, as it stands. */
export function sizeOf(piece: Omit<Piece, "at">): V {
	const [low, high] = boxOf({ ...piece, at: [0, 0, 0] });
	return [high[0] - low[0], high[1] - low[1], high[2] - low[2]];
}
/** The room that all of them take, as boxes: what they look like is drawn from their files. */
export function roomIn(pieces: readonly Piece[]): Part[] {
	const room = solid();
	for (const piece of pieces) block(room, ...boxOf(piece), 0);
	return [{ name: "room", stuff: "white-paint", shape: meshOf(room) }];
}
/** The files that they are in, each once, as a page calls them. */
export const filesOf = (pieces: readonly Piece[]): string[] => [
	...new Set(
		pieces.flatMap(({ of }) =>
			typeof of === "string" && (of in householdPieces || of in stockPieces)
				? [of]
				: [],
		),
	),
];
