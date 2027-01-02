/**
 * Where the stands go and how they rise: which decks each side has, the height of every row, the aisles, the walks across
 * them and the ways out. Nothing is drawn here (see ./decks.ts).
 */
import type { Field } from "./field";
import { ball } from "./field";
import type { P, Ring } from "./ring";
import type { StadiumAsked } from "./values";

/** An eye over the row that one sits or stands on. */
export const EYE = 1.2;
export const STANDING = 1.65;
/** The way up between the seats. */
export const AISLE = 1.2;
/** Seats side by side between two aisles, out of doors; half of them where only one end is open. */
export const MOST = 28;
/** People on a square metre of steps, and of a covered field. */
export const ON_STEPS = 3.5;
/** Under a deck there is as much room for a head. */
export const HEAD = 2.5;
export const THICK = 0.7;
export const FLOOR = 3.1;
/** What a lorry needs to come in. */
export const DOCK = { wide: 6, high: 4.5 };

export type RegionName = "main" | "right" | "left" | "side" | "far" | "near";
/** A step for one row, or the walk across; `d` is its front, out from where the stands begin. */
export type Row = { d: number; deep: number; y: number; walk?: true };
export type Hole = {
	what: "mouth" | "dock";
	u: number;
	half: number;
	/** The rows that it takes away, and the floor in it. */
	from: number;
	to: number;
	y: number;
};
export type Deck = {
	region: RegionName;
	level: number;
	from: number;
	to: number;
	rows: Row[];
	back: number;
	aisles: number[];
	holes: Hole[];
	/** Doors to the walk, where that is behind the last row. */
	doors: number[];
	standing: boolean;
	/** Whether it goes on as it is beyond each of its ends. */
	goesOn: [boolean, boolean];
	/** The least that an eye sees over the one before it, in centimetres. */
	least: number;
};
export type Region = {
	name: RegionName;
	from: number;
	to: number;
	decks: Deck[];
	/** How far out the last of it is, and the building with its ways. */
	back: number;
	outer: number;
	high: number;
};

/** How far before the outfield fence the place is that one sees from behind it: further from a high wall. */
export const overFence = (high: number) => Math.max(14, 3.6 * (high + EYE));

/** What decides how rows rise. */
type Rising = Pick<StadiumAsked, "steep" | "sight" | "tread">;
/** The rows of a deck, each as high as it must be to see over the one before. */
export function risen(
	count: number,
	start: number,
	base: number,
	focus: number,
	asked: Rising,
	standing: boolean,
	walk?: number,
): { rows: Row[]; least: number } {
	const tan = Math.tan((asked.steep * Math.PI) / 180);
	const eye = standing ? STANDING : EYE;
	const c = asked.sight / 100;
	const rows: Row[] = [];
	let [d, y, least] = [start, base, Infinity];
	for (let k = 0; k < count; k++) {
		const deep = k === walk ? 1.5 : asked.tread;
		rows.push({ d, deep, y, ...(k === walk && { walk: true as const }) });
		const own = focus + d + deep * 0.55;
		const next = focus + d + deep + asked.tread * 0.55;
		const sees = y + eye;
		const wanted = ((sees + c) * next) / own - eye - y;
		const rise = Math.min(
			Math.max(0.12, Math.ceil(wanted * 100 - 1e-6) / 100),
			deep * tan,
		);
		if (k < count - 1)
			least = Math.min(least, ((y + rise + eye) * own) / next - sees);
		d += deep;
		y += rise;
	}
	return { rows, least: least * 100 };
}
/** Which row is the walk of a deck with ways out in its midst; none if they are behind the last row. */
function walkOf(rows: readonly Row[]) {
	if (rows.length < 15) return;
	for (let k = Math.floor(rows.length * 0.42); k > 3; k--) {
		const over = rows.findIndex((row) => row.y - rows[k]!.y >= HEAD + 0.1);
		if (over > 0 && over < rows.length - 2) return k;
	}
	return;
}

type Ask = { tiers: number; rows: number; upper: number };
/** A side that has a stand, from where to where along the ring, and how high its first row is. */
export type Site = {
	name: RegionName;
	from: number;
	to: number;
	ask: Ask;
	base: number;
	standing: boolean;
};
/** Which side has what, in the order in which one walks round. */
function sites(asked: StadiumAsked, { ring, sport, fence }: Field): Site[] {
	const all = ring.long;
	const of = (name: "main" | "side" | "far" | "near"): Ask => ({
		tiers: asked[`${name}Tiers`],
		rows: asked[`${name}Rows`],
		upper: asked[`${name}Upper`],
	});
	const stands = (name: "near" | "far") =>
		asked.standing === "ends" || (name === "near" && asked.standing === "near");
	if (sport === "futsal") return [];
	if (sport === "baseball") {
		const d = Math.SQRT1_2;
		const at = (along: number, s: number) =>
			ring.near([s * (along + 30) * d, (-along + 30) * d]);
		const [right, left] = [
			ring.near(fence.at(-1)!.at),
			ring.near(fence[0]!.at),
		];
		const long = asked.mainLong || 999;
		const a = Math.min(right, at(Math.max(long, ball.base), 1));
		const b = Math.max(left, at(Math.max(long, ball.base), -1));
		const gap = asked.corners === "open" ? 5 : 0;
		const middle = ring.near([0, -1e4]);
		const behind = Math.max(asked.lift, asked.fence - 0.5);
		const far = of("far");
		const leftRows = asked.leftRows;
		const whole = asked.mainLong === 0;
		return [
			{
				name: "main",
				from: b - all,
				to: a,
				ask: of("main"),
				base: asked.lift,
				standing: false,
			},
			...(whole
				? []
				: ([
						{
							name: "right",
							from: a,
							to: right - gap,
							ask: of("side"),
							base: asked.lift,
							standing: false,
						},
					] as const)),
			{
				name: "far",
				from: right + gap,
				to: middle - asked.eye / 2,
				ask: far,
				base: Math.max(behind, asked.apart < 1 ? asked.fenceRight - 0.5 : 0),
				standing: false,
			},
			{
				name: "far",
				from: middle + asked.eye / 2,
				to: left - gap,
				ask: { ...far, rows: leftRows, tiers: leftRows ? far.tiers : 0 },
				base: Math.max(behind, asked.apart < 1 ? asked.fenceLeft - 0.5 : 0),
				standing: false,
			},
			...(whole
				? []
				: ([
						{
							name: "left",
							from: left + gap,
							to: b,
							ask: of("side"),
							base: asked.lift,
							standing: false,
						},
					] as const)),
		];
	}
	const base = asked.lift;
	if (asked.corners === "filled") {
		const c = (
			[
				[1, 1],
				[1, -1],
				[-1, -1],
				[-1, 1],
			] as const
		).map(([x, z]) => ring.near([x * 1e4, z * 1e4]));
		return [
			{
				name: "near",
				from: c[3]! - all,
				to: c[0]!,
				ask: of("near"),
				base,
				standing: stands("near"),
			},
			{
				name: "main",
				from: c[0]!,
				to: c[1]!,
				ask: of("main"),
				base,
				standing: false,
			},
			{
				name: "far",
				from: c[1]!,
				to: c[2]!,
				ask: of("far"),
				base,
				standing: stands("far"),
			},
			{
				name: "side",
				from: c[2]!,
				to: c[3]!,
				ask: of("side"),
				base,
				standing: false,
			},
		];
	}
	const along = Math.min(
		asked.mainLong || asked.pitchLong,
		asked.pitchLong + 2 * asked.end,
	);
	const across = Math.min(
		asked.endLong || asked.pitchWide,
		asked.pitchWide + 2 * asked.side,
	);
	const span = (
		name: RegionName,
		p: P,
		long: number,
		ask: Ask,
		standing: boolean,
	): Site => {
		const u = ring.near([p[0] * 1e4, p[1] * 1e4]);
		const middle = u > all - 1e-6 ? u - all : u;
		return {
			name,
			from: middle - long / 2,
			to: middle + long / 2,
			ask,
			base,
			standing,
		};
	};
	return [
		span("near", [0, 1], across, of("near"), stands("near")),
		span("main", [1, 0], along, of("main"), false),
		span("far", [0, -1], across, of("far"), stands("far")),
		span("side", [-1, 0], asked.pitchLong, of("side"), false),
	];
}

/** Where aisles go, so that no row is longer than it may be. */
export function aislesOf(
	ring: Ring,
	from: number,
	to: number,
	off: number,
	seat: number,
) {
	const long = ring.between(from, to, off);
	const many = Math.max(1, Math.ceil(long / (MOST * seat + AISLE)));
	return Array.from({ length: many + 1 }, (_, i) =>
		i === many ? to : ring.after(from, (long * i) / many, off),
	);
}
export function regionsOf(asked: StadiumAsked, field: Field): Region[] {
	const regions = raised(
		asked,
		field.ring,
		sites(asked, field),
		(name, high) =>
			name === "far" && field.sport === "baseball"
				? overFence(high)
				: field.focus,
		asked.kind === "dome" ? 4 : 7,
	);
	docksOf(asked.seat, field.ring, regions, dockPlaces(asked, field), DOCK);
	return regions;
}
/** The stands on some sides of any floor, whether it lies under the sky or under a roof. */
export function raised(
	asked: Rising &
		Pick<StadiumAsked, "midRows" | "boxes" | "over" | "taper" | "seat">,
	ring: Ring,
	wanted: readonly Site[],
	/** How far before the first row the nearest thing is that all are to see. */
	focusOf: (name: RegionName, high: number) => number,
	/** What the ways behind a big stand take. */
	behind: number,
): Region[] {
	const given = wanted.filter(
		({ ask, from, to }) => ask.tiers > 0 && ask.rows > 0 && to - from > 6,
	);
	const regions = given.map(
		({ name, from, to, ask, base, standing }): Region => {
			const decks: Deck[] = [];
			let [start, high] = [0, base];
			for (let level = 0; level < ask.tiers; level++) {
				const count = !level
					? ask.rows
					: level === ask.tiers - 1
						? ask.upper
						: asked.midRows;
				const feet = standing && !level;
				// The lowest has a walk before its first row, for whoever comes along the field.
				const front = level ? 0 : 1.2;
				const sees = focusOf(name, high);
				const plain = risen(count, start + front, high, sees, asked, feet);
				const walk = walkOf(plain.rows);
				const { rows, least } =
					walk === undefined
						? plain
						: risen(count + 1, start + front, high, sees, asked, feet, walk);
				if (front) rows.unshift({ d: start, deep: front, y: high, walk: true });
				const last = rows.at(-1)!;
				if (walk === undefined)
					rows.push({
						d: last.d + last.deep,
						deep: 1.7,
						y: last.y + 0.12,
						walk: true,
					});
				const back = rows.at(-1)!.d + rows.at(-1)!.deep;
				decks.push({
					region: name,
					level,
					from,
					to,
					rows,
					back,
					aisles: [],
					holes: [],
					doors: [],
					standing: feet,
					goesOn: [false, false],
					least,
				});
				high =
					rows.at(-1)!.y +
					HEAD +
					THICK +
					0.3 +
					(level ? 0 : asked.boxes * FLOOR);
				start = Math.max(0, back - asked.over);
			}
			const back = Math.max(...decks.map((deck) => deck.back));
			const big = decks.length > 1 || ask.rows > 15;
			return {
				name,
				from,
				to,
				decks,
				back,
				outer: back + (big ? behind : 0.5),
				high: decks.at(-1)!.rows.at(-1)!.y,
			};
		},
	);
	const alike = (a: Deck | undefined, b: Deck) =>
		!!a &&
		a.standing === b.standing &&
		a.rows.length === b.rows.length &&
		a.rows.every(
			(row, i) =>
				Math.abs(row.y - b.rows[i]!.y) < 1e-6 &&
				Math.abs(row.d - b.rows[i]!.d) < 1e-6,
		);
	const meets = (a: number, b: number) => {
		const off = (((a - b) % ring.long) + ring.long) % ring.long;
		return Math.min(off, ring.long - off) < 0.02;
	};
	for (const region of regions)
		for (const deck of region.decks) {
			const [before, after] = [
				regions.find((it) => it !== region && meets(it.to, region.from)),
				regions.find((it) => it !== region && meets(it.from, region.to)),
			];
			deck.goesOn = [
				alike(before?.decks[deck.level], deck),
				alike(after?.decks[deck.level], deck),
			];
			if (!deck.level) continue;
			const by = Math.min(
				asked.taper * deck.level,
				(region.to - region.from) / 2 - 8,
			);
			if (by <= 0) continue;
			if (!before?.decks[deck.level]) deck.from += by;
			if (!after?.decks[deck.level]) deck.to -= by;
		}
	for (const region of regions)
		for (const deck of region.decks) {
			const inner = deck.rows.findIndex(
				(row, k) => row.walk && k > 0 && k < deck.rows.length - 1,
			);
			deck.aisles = aislesOf(
				ring,
				deck.from,
				deck.to,
				deck.rows.at(-1)!.d + 0.4,
				asked.seat,
			);
			const bays = deck.aisles.length - 1;
			const serves = Array.from({ length: bays }, (_, i) => i).filter(
				(i) => bays === 1 || i % 2 === (bays > 2 ? 1 : 0),
			);
			for (const i of serves) {
				const u = (deck.aisles[i]! + deck.aisles[i + 1]!) / 2;
				if (inner < 0) {
					deck.doors.push(u);
					continue;
				}
				const { y, d } = deck.rows[inner]!;
				const over = deck.rows.findIndex((row) => row.y - y >= HEAD);
				deck.holes.push({
					what: "mouth",
					u,
					half: 1.15 / ring.scale(u, d + 3),
					from: inner + 1,
					to: over,
					y,
				});
			}
		}
	return regions;
}

/** Lorries come in by the far end, where a stage stands: through the stand there, or between the stands if they part. */
export function dockPlaces(asked: StadiumAsked, { sport, ring, fence }: Field) {
	if (sport === "futsal") return [];
	if (sport === "baseball") {
		const [right, left] = [
			ring.near(fence.at(-1)!.at),
			ring.near(fence[0]!.at),
		];
		const off = asked.corners === "open" ? 0 : 16;
		return [right + off, left - off, right - 24, left + 24].slice(
			0,
			asked.docks,
		);
	}
	return (
		[
			[1, -1],
			[-1, -1],
			[1, 1],
			[-1, 1],
		] as const
	)
		.slice(0, asked.docks)
		.map(([x, z]) => ring.near([x * 1e4, z * 1e4]));
}
/** Cuts ways in at the level of the field through the lowest decks, as near to some places as there is room for them. */
export function docksOf(
	seat: number,
	ring: Ring,
	regions: readonly Region[],
	places: readonly number[],
	size: typeof DOCK,
) {
	for (const u of places) {
		const deck = regions
			.flatMap(({ decks }) => decks.slice(0, 1))
			.find(
				({ from, to }) =>
					[0, ring.long, -ring.long].some(
						(lap) => u + lap > from + 0.5 && u + lap < to - 0.5,
					) ||
					// (At a seam it goes through the one that begins there.)
					[0, ring.long, -ring.long].some(
						(lap) => Math.abs(u + lap - from) <= 0.5,
					),
			);
		if (!deck) continue;
		const own = u > deck.to ? u - ring.long : u;
		const over = deck.rows.findIndex((row) => row.y >= size.high + 0.35);
		const to = over < 0 ? deck.rows.length : over;
		const off = deck.rows[Math.max(0, to - 1)]!.d / 2;
		// The nearest bay that it fits into. (At a corner they are narrow in front.)
		const bays = deck.aisles
			.slice(1)
			.map((b, i) => {
				const at = (deck.aisles[i]! + b) / 2;
				const half = size.wide / 2 / ring.scale(at, off);
				return { at, half, fits: half + 0.1 < (b - deck.aisles[i]!) / 2 };
			})
			.sort((a, b) => Math.abs(a.at - own) - Math.abs(b.at - own));
		const { at, half } = bays.find((it) => it.fits) ?? bays[0]!;
		const hole: Hole = {
			what: "dock",
			u: at,
			half,
			from: 0,
			to,
			y: 0,
		};
		// (No way out for people opens into the way in for lorries.)
		const met = deck.holes.find((it) => it.u === at);
		if (met && met.from <= to) deck.holes.splice(deck.holes.indexOf(met), 1);
		if (!deck.holes.some((it) => it.what === "dock" && it.u === at))
			deck.holes.push(hole);
	}
}

/** Seats side by side, or people on a step: from one aisle, or the edge of a way out, to the next. */
export type Run = {
	deck: Deck;
	bay: number;
	row: number;
	from: number;
	to: number;
	seats: number;
	/** Whether an aisle is at each end. */
	open: [boolean, boolean];
};
export function runsOf(
	asked: Pick<StadiumAsked, "seat">,
	ring: Ring,
	deck: Deck,
): Run[] {
	const runs: Run[] = [];
	deck.rows.forEach((row, k) => {
		if (row.walk) return;
		const off = row.d + row.deep * 0.5;
		const holes = deck.holes.filter((it) => k >= it.from && k < it.to);
		for (let i = 0; i + 1 < deck.aisles.length; i++) {
			const [a, b] = [deck.aisles[i]!, deck.aisles[i + 1]!];
			const edge = (at: number, s: number, free: boolean) =>
				at + (s * AISLE * (free ? 1 : 0.5)) / ring.scale(at + s * 0.01, off);
			const from = edge(a, 1, !i && !deck.goesOn[0]);
			const to = edge(b, -1, i + 2 === deck.aisles.length && !deck.goesOn[1]);
			const cut = holes.find((it) => it.u > a && it.u < b);
			const parts: [number, number, boolean, boolean][] = cut
				? [
						[from, cut.u - cut.half - 0.15, true, false],
						[cut.u + cut.half + 0.15, to, false, true],
					]
				: [[from, to, true, true]];
			for (const [p, q, left, right] of parts) {
				if (q <= p) continue;
				const long = ring.between(p, q, off);
				const most = left && right ? MOST : MOST / 2;
				const seats = Math.min(most, Math.floor(long / asked.seat + 1e-6));
				if (seats < 2) continue;
				// (What is over lies at the aisle; where there is none, at the wall.)
				const spare = long - seats * asked.seat;
				const lead = left && right ? spare / 2 : left ? 0 : spare;
				const start = ring.after(p, lead, off);
				runs.push({
					deck,
					bay: i,
					row: k,
					from: start,
					to: ring.after(start, seats * asked.seat, off),
					seats,
					open: [left, right],
				});
			}
		}
	});
	return runs;
}
