/**
 * Fifty thousand seats: where each of them is, as plain numbers, and all of them once more as bands along their rows.
 * Whoever draws them takes real seats for the blocks close by and the bands for the rest.
 */
import type { Mesh } from "../mesh";
import type { V } from "../vector";
import { facing, type Of, toned, Writer } from "../venue/writer";
import { coal, iron } from "./looks";
import type { Ring } from "./ring";
import {
	type Deck,
	ON_STEPS,
	type Region,
	type RegionName,
	type Run,
	runsOf,
} from "./stands";
import { strip } from "./strips";
import { fineSeat } from "./near";
import type { StadiumAsked } from "./values";

/** The seats between two aisles of a deck. */
export type Block = {
	region: RegionName;
	level: number;
	/** The first of its seats, and how many they are; no seats where people stand. */
	from: number;
	count: number;
	standing: number;
	middle: V;
	/** From there to its furthest seat. */
	reach: number;
	/** Not sold as the ground is laid out today. */
	closed: boolean;
	tint: Of;
	/** Its part of the bands' index. */
	band: [from: number, count: number];
};
export type Seats = {
	/** Four numbers for each: x, y, z and where it looks (0 is +z). */
	at: Float32Array;
	blocks: Block[];
	/** One seat as it is from close by, without a colour of its own. */
	shape: Mesh;
	/** The same from some rows off, with a third of its faces. */
	plain: Mesh;
	/** The same from an arm's length. */
	fine: Mesh;
	/** All of them from afar. */
	bands: Mesh;
	runs: Run[];
};
/** How far before the back of its row a seat's middle is. */
const BACK = 0.36;

export function seatShape(wide: number, near = true): Mesh {
	const out = new Writer();
	const of: Of = ["plaster", [1, 1, 1]];
	const w = wide / 2 - 0.03;
	const b = (y: number): number => -0.1 - (y - 0.4) * 0.16;
	// (Its upper corners are cut off where one can see that.)
	const cut = near ? 0.06 : 0;
	const back: V[] = [
		[-w, 0.44, b(0.44)],
		[w, 0.44, b(0.44)],
		[w, 0.84 - cut, b(0.84 - cut)],
		[w - cut, 0.84, b(0.84)],
		[cut - w, 0.84, b(0.84)],
		[-w, 0.84 - cut, b(0.84 - cut)],
	];
	out.face(back, [0, 0, 1], of);
	out.face(
		back.map(([x, y, z]): V => [x, y, z - 0.05]),
		[0, 0, -1],
		toned(of, 0.8),
	);
	out.face(
		[
			back[4]!,
			back[3]!,
			[w - cut, 0.84, b(0.84) - 0.05],
			[cut - w, 0.84, b(0.84) - 0.05],
		],
		[0, 1, 0],
		of,
	);
	if (!near) {
		// (Its feet, its sides and the edges of the sheet are no more than a dot there.)
		out.box([-w, 0.4, -0.1], [w, 0.43, 0.3], of, "bdlr");
		return out.mesh();
	}
	out.box([-w, 0.38, -0.1], [w, 0.43, 0.3], of, "b");
	out.box([-0.04, 0, -0.12], [0.04, 0.38, -0.04], toned(of, 0.5), "tdb");
	return out.mesh();
}

/** What is asked of seats alone; a hall gives their colour itself, and may have benches. */
type Asks = Pick<StadiumAsked, "seat">;
type Form = { cover: Of | ((deck: Deck) => Of); form?: "chair" | "bench" };
export function seatsOf(
	asked: Asks,
	ring: Ring,
	regions: readonly Region[],
	/** Whether a block is shut today, by its middle. */
	shut: (middle: V, region: RegionName) => boolean,
	{ cover, form = "chair" }: Form,
): Seats {
	const bench = form === "bench";
	const places: number[] = [];
	const blocks: Block[] = [];
	const all: Run[] = [];
	const out = new Writer();
	for (const deck of regions.flatMap(({ decks }) => decks)) {
		const runs = runsOf(asked, ring, deck);
		for (let bay = 0; bay + 1 < deck.aisles.length; bay++) {
			const own = runs.filter((run) => run.bay === bay);
			if (!own.length) continue;
			all.push(...own);
			blocks.push(
				blockOf(
					ring,
					deck,
					own,
					places,
					out,
					shut,
					typeof cover === "function" ? cover(deck) : cover,
					bench,
				),
			);
		}
	}
	return {
		at: new Float32Array(places),
		blocks,
		shape: bench ? benchShape(asked.seat) : seatShape(asked.seat),
		plain: bench ? benchShape(asked.seat) : seatShape(asked.seat, false),
		fine: bench ? benchShape(asked.seat) : fineSeat(asked.seat),
		bands: out.mesh(),
		runs: all,
	};
}
/** A place on a bench: no more than its part of a board. */
function benchShape(wide: number): Mesh {
	const out = new Writer();
	out.box(
		[-wide / 2, 0.39, -0.1],
		[wide / 2, 0.43, 0.16],
		["wood", [1, 1, 1]],
		"lr",
	);
	return out.mesh();
}
function blockOf(
	ring: Ring,
	deck: Deck,
	runs: readonly Run[],
	places: number[],
	out: Writer,
	shut: (middle: V, region: RegionName) => boolean,
	cover: Of,
	bench: boolean,
): Block {
	const from = places.length / 4;
	const spots: V[] = [];
	let standing = 0;
	for (const run of runs) {
		const row = deck.rows[run.row]!;
		const off = row.d + row.deep - BACK;
		if (deck.standing) {
			standing += ring.between(run.from, run.to, off) * row.deep * ON_STEPS;
			const { at } = ring.at((run.from + run.to) / 2, off);
			spots.push([at[0], row.y, at[1]]);
			continue;
		}
		// (Along a bend each seat has as much of the row as the others.)
		for (const [i, u] of ring
			.spread(run.from, run.to, run.seats, off)
			.entries()) {
			const { at, out: way } = ring.at(u, off);
			places.push(at[0], row.y, at[1], facing([-way[0], -way[1]]));
			if (i % 6 === 0 || i === run.seats - 1) spots.push([at[0], row.y, at[1]]);
		}
	}
	const middle = [0, 1, 2].map(
		(k) =>
			(Math.min(...spots.map((p) => p[k]!)) +
				Math.max(...spots.map((p) => p[k]!))) /
			2,
	) as unknown as V;
	const closed = shut(middle, deck.region);
	const tint: Of = closed ? ["cloth", [0.27, 0.29, 0.31]] : cover;
	const first = out.index.length;
	for (const run of runs) {
		const { d, deep, y } = deck.rows[run.row]!;
		const back = d + deep - BACK + 0.15;
		const span = [run.from, run.to] as const;
		if (deck.standing) {
			// A rail to lean on before every third step.
			if (run.row % 3) continue;
			strip(
				out,
				ring,
				span,
				[d + 0.1, y + 1.02],
				[d + 0.1, y + 1.1],
				"in",
				closed ? coal : iron,
				0.17,
			);
			strip(
				out,
				ring,
				span,
				[d + 0.1, y + 1.02],
				[d + 0.1, y + 1.1],
				"out",
				closed ? coal : iron,
				0.17,
			);
			for (const u of [run.from, (run.from + run.to) / 2, run.to]) {
				const { at } = ring.at(u, d + 0.1);
				out.rod(
					[at[0], y, at[1]],
					[at[0], y + 1.06, at[1]],
					0.04,
					iron,
					4,
					false,
				);
			}
			continue;
		}
		if (bench) {
			const edge = back - 0.41;
			strip(
				out,
				ring,
				span,
				[edge, y + 0.43],
				[edge + 0.26, y + 0.43],
				"up",
				tint,
				0.17,
			);
			strip(
				out,
				ring,
				span,
				[edge, y + 0.33],
				[edge, y + 0.43],
				"in",
				toned(tint, 0.84),
				0.17,
			);
			continue;
		}
		strip(
			out,
			ring,
			span,
			[back, y + 0.42],
			[back, y + 0.84],
			"in",
			tint,
			0.17,
		);
		strip(
			out,
			ring,
			span,
			[back + 0.05, y + 0.42],
			[back + 0.05, y + 0.84],
			"out",
			toned(tint, 0.8),
			0.17,
		);
		strip(
			out,
			ring,
			span,
			[back - 0.4, y + 0.43],
			[back, y + 0.43],
			"up",
			toned(tint, 0.94),
			0.17,
		);
	}
	return {
		region: deck.region,
		level: deck.level,
		from,
		count: places.length / 4 - from,
		standing: Math.floor(standing),
		middle,
		reach: Math.max(
			...spots.map((p) =>
				Math.hypot(p[0] - middle[0], p[1] - middle[1], p[2] - middle[2]),
			),
		),
		closed,
		tint,
		band: [first, out.index.length - first],
	};
}
