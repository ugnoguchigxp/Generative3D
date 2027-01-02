/** Draws the stands: steps, the ways up and out, walls before and behind, what is under them, and the boxes between. */
import type { V } from "../vector";
import {
	facing,
	type Of,
	put,
	toned,
	type Where,
	type Writer,
} from "../venue/writer";
import { chalk, concrete, deep, iron, pale, pane, shade } from "./looks";
import type { Ring } from "./ring";
import { type Deck, HEAD, type Hole, type Region, THICK } from "./stands";
import {
	across,
	bar,
	cutting,
	type Edge,
	type Span,
	strip,
	without,
} from "./strips";

/** A wall that one leans on. */
export const RAIL = 0.9;
/** The height under a deck, so far out: it goes along under the rows. */
export function under(deck: Deck): Edge[] {
	const { rows, level } = deck;
	if (!level) return [];
	const picks = [0, 0.25, 0.5, 0.75].map(
		(t) => rows[Math.floor(t * (rows.length - 1))]!,
	);
	const last = rows.at(-1)!;
	return [
		...picks.map(({ d, y }, i): Edge => [i ? d : d, y - THICK]),
		[deck.back, last.y - THICK],
	];
}
export function underAt(deck: Deck, off: number) {
	const line = under(deck);
	for (let i = 1; i < line.length; i++) {
		const [[a, y], [b, z]] = [line[i - 1]!, line[i]!];
		if (off <= b + 1e-6) return y + ((z - y) * (off - a)) / (b - a || 1);
	}
	return line.at(-1)?.[1] ?? 0;
}
export const spanOf = (hole: Hole): Span => [
	hole.u - hole.half,
	hole.u + hole.half,
];
/** The side of a low wall along the ends of a row where one sits: as thick as the seats leave room for, seen from above too. */
function rail(
	out: Writer,
	ring: Ring,
	u: number,
	/** Which way the seats are from it. */
	s: 1 | -1,
	{ d, deep: own, y }: Deck["rows"][number],
	before?: Deck["rows"][number],
) {
	const top = y + RAIL;
	const other = u + s * 0.1;
	const thick: Span = s > 0 ? [u, other] : [other, u];
	across(
		out,
		ring,
		other,
		s,
		[
			[d, y],
			[d + own, y],
			[d + own, top],
			[d, top],
		],
		concrete,
	);
	strip(out, ring, thick, [d, top], [d + own, top], "up", concrete);
	const low = before ? before.y + RAIL : y;
	strip(out, ring, thick, [d, low], [d, top], "in", concrete);
}
/** What a way out through the rows looks like: its floor, its sides, the lintel, the dark behind. */
function way(out: Writer, ring: Ring, deck: Deck, hole: Hole, outer: number) {
	const { rows } = deck;
	const span = spanOf(hole);
	const first = rows[hole.from]!.d;
	const shut = hole.to >= rows.length;
	const over = rows[Math.min(hole.to, rows.length - 1)]!;
	const dock = hole.what === "dock";
	const end = dock ? outer : Math.min(over.d + 5, deck.back + 1.5);
	const floor: Of = dock ? shade : pale;
	strip(
		out,
		ring,
		span,
		[first, hole.y + 0.01],
		[end, hole.y + 0.01],
		"up",
		floor,
	);
	for (let k = hole.from; k < Math.min(hole.to, rows.length); k++) {
		const { d, deep: own, y } = rows[k]!;
		for (const [u, s] of [
			[span[0], 1],
			[span[1], -1],
		] as const) {
			const top = y + RAIL;
			across(
				out,
				ring,
				u,
				s,
				[
					[d, hole.y],
					[d + own, hole.y],
					[d + own, top],
					[d, top],
				],
				concrete,
			);
			rail(
				out,
				ring,
				u,
				s > 0 ? -1 : 1,
				rows[k]!,
				hole.from < k ? rows[k - 1] : undefined,
			);
		}
	}
	if (shut) return;
	const high = over.y - 0.35;
	strip(
		out,
		ring,
		span,
		[over.d, high],
		[over.d, over.y + RAIL],
		"in",
		concrete,
	);
	strip(
		out,
		ring,
		span,
		[over.d + 0.12, over.y],
		[over.d + 0.12, over.y + RAIL],
		"out",
		concrete,
	);
	strip(
		out,
		ring,
		span,
		[over.d, over.y + RAIL],
		[over.d + 0.12, over.y + RAIL],
		"up",
		concrete,
	);
	strip(out, ring, span, [over.d, high], [end, high], "down", shade);
	for (const [u, s] of [
		[span[0], 1],
		[span[1], -1],
	] as const)
		across(
			out,
			ring,
			u,
			s,
			[
				[over.d, hole.y],
				[end, hole.y],
				[end, high],
				[over.d, high],
			],
			shade,
		);
	if (!dock) strip(out, ring, span, [end, hole.y], [end, high], "in", deep);
}

export function drawDeck(
	out: Writer,
	ring: Ring,
	deck: Deck,
	outer: number,
	ground: number,
	/** Where the wall before the first row is open, for the ways down to the field. */
	openings: readonly Span[] = [],
) {
	const { rows, holes, level } = deck;
	const all: Span = [deck.from, deck.to];
	const step = cutting(ring, deck);
	const tread: Of = concrete;
	const riser: Of = toned(concrete, 0.82);
	rows.forEach((row, k) => {
		const gone = holes.filter((it) => k >= it.from && k < it.to).map(spanOf);
		// (Over a way out the first row has a lintel of its own.)
		const lintel = holes.filter((it) => k === it.to).map(spanOf);
		const floor = row.walk ? toned(concrete, 0.94) : tread;
		for (const part of without(all, gone)) {
			strip(
				out,
				ring,
				part,
				[row.d, row.y],
				[row.d + row.deep, row.y],
				"up",
				floor,
				step,
			);
			if (k && row.y - rows[k - 1]!.y > 1e-3)
				for (const own of without(part, lintel))
					strip(
						out,
						ring,
						own,
						[row.d, rows[k - 1]!.y],
						[row.d, row.y],
						"in",
						riser,
						step,
					);
		}
	});
	for (const hole of holes) way(out, ring, deck, hole, outer);
	slopes(out, ring, deck);
	// Before the first row, a wall: down to the field, or the edge of the deck.
	const first = rows[0]!;
	const docks = holes.filter((it) => it.what === "dock").map(spanOf);
	const edge: Of = level ? pale : toned(concrete, 0.95);
	const low = level ? first.y - THICK : Math.min(0, ground);
	for (const part of without(all, docks)) {
		strip(
			out,
			ring,
			part,
			[first.d, low],
			[first.d, first.y],
			"in",
			edge,
			step,
		);
		for (const own of without(part, openings)) {
			strip(
				out,
				ring,
				own,
				[first.d, first.y],
				[first.d, first.y + RAIL],
				"in",
				edge,
				step,
			);
			strip(
				out,
				ring,
				own,
				[first.d + 0.14, first.y],
				[first.d + 0.14, first.y + RAIL],
				"out",
				edge,
				step,
			);
			strip(
				out,
				ring,
				own,
				[first.d, first.y + RAIL],
				[first.d + 0.14, first.y + RAIL],
				"up",
				iron,
				step,
			);
		}
	}
	const last = rows.at(-1)!;
	const line = under(deck);
	for (let i = 1; i < line.length; i++)
		strip(out, ring, all, line[i - 1]!, line[i]!, "down", shade, 0.17);
	// Behind the last row, a wall with the doors in it.
	const back = without(
		all,
		docks.filter(
			() => rows.length <= (holes.find((h) => h.what === "dock")?.to ?? 1e9),
		),
	);
	const high = last.y + (deck.doors.length ? 2.6 : 1.15);
	for (const part of back) {
		strip(
			out,
			ring,
			part,
			[deck.back, last.y],
			[deck.back, high],
			"in",
			concrete,
			step,
		);
		strip(
			out,
			ring,
			part,
			[deck.back + 0.15, level ? last.y - THICK : ground],
			[deck.back + 0.15, high],
			"out",
			concrete,
			step,
		);
		strip(
			out,
			ring,
			part,
			[deck.back, high],
			[deck.back + 0.15, high],
			"up",
			iron,
			step,
		);
	}
	for (const u of deck.doors) {
		const half = 1.1 / ring.scale(u, deck.back);
		strip(
			out,
			ring,
			[u - half, u + half],
			[deck.back - 0.02, last.y],
			[deck.back - 0.02, last.y + 2.2],
			"in",
			deep,
		);
	}
	// Where it ends by itself one sees its steps from the side.
	for (const [i, u] of [deck.from, deck.to].entries()) {
		if (deck.goesOn[i]) continue;
		const s = i ? 1 : -1;
		for (const [k, { d, deep: own, y }] of rows.entries()) {
			const [a, b] = level
				? [underAt(deck, d), underAt(deck, d + own)]
				: [Math.min(0, ground), Math.min(0, ground)];
			across(
				out,
				ring,
				u,
				s,
				[
					[d, a],
					[d + own, b],
					[d + own, y + RAIL],
					[d, y + RAIL],
				],
				concrete,
			);
			rail(out, ring, u, s > 0 ? -1 : 1, rows[k]!, rows[k - 1]);
		}
	}
}
/** The steps in the aisles: a row that rises more than one may step has one or two between. */
export type Flight = {
	where: Where;
	/** Its two sides, across the aisle. */
	sides: readonly [number, number];
	/** From one row to the next, in so many steps, each so deep. */
	rise: number;
	many: number;
	going: number;
};
export function flightsOf(ring: Ring, deck: Deck): Flight[] {
	const { rows, aisles, holes } = deck;
	const out: Flight[] = [];
	for (const [i, u] of aisles.entries()) {
		const ends = [
			!i && !deck.goesOn[0],
			i === aisles.length - 1 && !deck.goesOn[1],
		];
		// (Half of an aisle on a seam belongs to each side.)
		const sides = [
			!i ? 0 : ends[1] ? -1.1 : -0.55,
			i === aisles.length - 1 ? 0 : ends[0] ? 1.1 : 0.55,
		] as const;
		for (let k = 1; k < rows.length; k++) {
			const [before, row] = [rows[k - 1]!, rows[k]!];
			const rise = row.y - before.y;
			const many = Math.ceil(rise / 0.21 - 1e-6);
			if (
				many < 2 ||
				holes.some(
					(it) =>
						it.what === "dock" &&
						k >= it.from &&
						k < it.to &&
						Math.abs(it.u - u) < it.half,
				)
			)
				continue;
			const { at, out: way2 } = ring.at(u, row.d);
			out.push({
				where: { at: [at[0], before.y, at[1]], turn: facing(way2) },
				sides,
				rise,
				many,
				going: Math.min(0.3, (before.deep - 0.25) / (many - 1)),
			});
		}
	}
	return out;
}
/** What they are of, in the light of the sun. */
export const STEP: Of = toned(concrete, 1.12);
const SLOPE: Of = toned(concrete, 0.79);
/** From afar each flight is a slope: the steps themselves (./near.ts) stand on it, and hide it. */
function slopes(out: Writer, ring: Ring, deck: Deck) {
	for (const { where, sides, rise, many, going } of flightsOf(ring, deck)) {
		const [a, b] = sides;
		const high = (rise * (many - 1)) / many;
		const long = (many - 1) * going;
		out.face(
			[
				[a, 0, -long],
				[b, 0, -long],
				[b, high, 0],
				[a, high, 0],
			].map((p) => put(where, p as unknown as V)),
			[0, 1, 0],
			// (Half of what one sees of steps are their fronts, which lie in the shade.)
			SLOPE,
		);
	}
}

/** Between the lowest deck and the next: floors of boxes behind glass, looking over the last rows. */
export function drawBoxes(
	out: Writer,
	ring: Ring,
	{ decks }: Region,
	floors: number,
) {
	const [low, next] = decks;
	if (!floors || !low || !next) return;
	const front = next.rows[0]!.d + 1.2;
	const top = next.rows[0]!.y - THICK;
	const foot = low.rows.at(-1)!.y + HEAD;
	const each = (top - foot) / floors;
	const all: Span = [next.from, next.to];
	for (let i = 0; i < floors; i++) {
		const y = foot + i * each;
		bar(out, ring, all, [front - 0.9, y - 0.3], [front + 4, y], pale, "o");
		strip(
			out,
			ring,
			all,
			[front - 0.9, y],
			[front - 0.9, y + 0.8],
			"in",
			chalk,
		);
		strip(out, ring, all, [front, y], [front, y + each - 0.3], "in", pane);
		for (const u of partings(ring, all, front, 6.5)) {
			const { at, out: way2 } = ring.at(u, front);
			out.block(
				{ at: [at[0], y, at[1]], turn: facing(way2) },
				[-0.08, 0, -0.9],
				[0.08, each - 0.3, 0.02],
				pale,
				"db",
			);
		}
	}
}
export const partings = (
	ring: Ring,
	[from, to]: Span,
	off: number,
	each: number,
) => {
	const long = ring.between(from, to, off);
	const many = Math.max(1, Math.round(long / each));
	return Array.from({ length: many + 1 }, (_, i) =>
		i === many ? to : ring.after(from, (long * i) / many, off),
	);
};
