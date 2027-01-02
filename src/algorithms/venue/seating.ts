/** Puts the seats in the rows, leaves the aisles free, and lays the steps that go up in them. */
import type { V } from "../vector";
import {
	AISLE,
	type Band,
	lastStrip,
	type Sector,
	sectorAt,
	STEP,
	stripAt,
} from "./band";
import type { P } from "./outline";
import { facing, type Of, put, type Writer } from "./writer";

export type SeatKind = "fixed" | "chair";
/** A seat: the middle of its foot, where it looks (0 is +z), and which row of what it is in. */
export type Seat = {
	at: V;
	turn: number;
	kind: SeatKind;
	band: string;
	row: number;
};
/** Seats side by side, and what is at each of their ends. */
export type Run = {
	band: string;
	row: number;
	seats: number;
	ends: readonly [End, End];
};
type End = "aisle" | "wall" | "edge" | "thing";
export type Step = {
	at: V;
	turn: number;
	wide: number;
	deep: number;
	high: number;
};

/** No more than so many seats between two aisles, as Tokyo's fire rules have it; half of them where only one end is open. */
export const MOST = 20;

export type Filling = {
	seat: number;
	kind: SeatKind;
	/** Metres that stay free along the walls, for an aisle there; without it the way is behind the rows. */
	beside?: number;
	/** What is in the way. */
	blocked?: (x: number, z: number) => boolean;
	/** The place that seats along a side are turned towards, a little. */
	towards?: P;
};
/** Fewer seats than these side by side are left away. */
export const FEWEST = 3;
/** How much is left behind a row where the way to it is. */
export const BEHIND = 0.95;

function runsOf(band: Band, sector: Sector, k: number, own: Filling) {
	const strip = sector.strips[k]!;
	const off = strip.from + 0.55 * (strip.to - strip.from);
	const line = band.curve.between(sector.from, sector.to, off);
	const us = [
		sector.from,
		...Array.from(
			{ length: Math.max(0, sector.to - sector.from - 1) },
			(_, i) => sector.from + 1 + i,
		),
		sector.to,
	];
	const aisles = sector.aisles
		.filter(({ from }) => k >= from)
		.map(({ u }) => band.curve.at(u, off).at);
	const half = own.seat / 2;
	const why = (u: number, [x, z]: P): End | undefined => {
		if (aisles.some((a) => Math.hypot(a[0] - x, a[1] - z) < AISLE / 2))
			return "aisle";
		const i = Math.min(Math.floor(u), band.curve.last - 1);
		if (own.beside) {
			if (band.walls.depth(x, z) < own.beside) return "wall";
			if (lastStrip(band, i) < k) return "wall";
		} else if (Math.min(band.reach[i]!, band.reach[i + 1]!) < strip.to + BEHIND)
			return "wall";
		return own.blocked?.(x, z) ? "thing" : undefined;
	};
	type Spot = { u: number; at: P; out: P; long: number };
	const found: { spots: Spot[]; ends: [End, End] }[] = [];
	let run: Spot[] = [];
	let last: End = "edge";
	const close = (end: End) => {
		if (run.length > 1) found.push({ spots: run, ends: [last, end] });
		run = [];
		last = end;
	};
	let long = 0;
	for (let i = 1; i < line.length; i++) {
		const [a, b] = [line[i - 1]!.at, line[i]!.at];
		const own2 = Math.hypot(b[0] - a[0], b[1] - a[1]);
		const many = Math.max(1, Math.ceil(own2 / 0.06));
		for (let j = 0; j < many; j++) {
			const t = j / many;
			const u = us[i - 1]! + t * (us[i]! - us[i - 1]!);
			const { at, out } = band.curve.at(u, off);
			const stop = why(u, at);
			if (stop) close(stop);
			else run.push({ u, at, out, long: long + t * own2 });
		}
		long += own2;
	}
	close("edge");
	return found.flatMap(({ spots, ends }) => {
		const room = spots.at(-1)!.long - spots[0]!.long;
		// (Turned towards the stage, a seat takes more of its row.)
		const turnOf = ({ at, out }: Spot) => {
			const straight = facing([-out[0], -out[1]]);
			if (!own.towards) return straight;
			const to = facing([own.towards[0] - at[0], own.towards[1] - at[1]]);
			const by = Math.atan2(Math.sin(to - straight), Math.cos(to - straight));
			return straight + Math.min(0.3, Math.max(-0.3, by));
		};
		const middle = spots[Math.floor(spots.length / 2)]!;
		const lean = Math.abs(
			turnOf(middle) - facing([-middle.out[0], -middle.out[1]]),
		);
		const each = own.seat * Math.cos(lean) + 0.5 * Math.sin(lean);
		const many = Math.floor((room + 0.02) / each);
		// (Two seats by themselves between an aisle and a wall are none.)
		if (many < FEWEST) return [];
		const first =
			spots[0]!.long + (room - many * each) / 2 + (each - own.seat) / 2 + half;
		let at = 0;
		const seats = Array.from({ length: many }, (_, n) => {
			const wanted = first + n * each;
			while (at < spots.length - 1 && spots[at]!.long < wanted) at++;
			const spot = spots[at]!;
			return { ...spot, turn: turnOf(spot) };
		});
		return [{ seats, ends, from: spots[0]!.u, to: spots.at(-1)!.u }];
	});
}

/** Fills all the rows of a band; where a run would be too long an aisle is let in. */
export function fill(band: Band, own: Filling) {
	const seats: Seat[] = [];
	const runs: Run[] = [];
	const ends: { sector: Sector; k: number; from: number; to: number }[] = [];
	for (const sector of band.sectors) {
		const rows = sector.strips.flatMap((s, k) => (s.use === "row" ? [k] : []));
		const all = () =>
			rows.map((k) => ({ k, runs: runsOf(band, sector, k, own) }));
		let filled = all();
		for (let tries = 0; tries < 24; tries++) {
			const long = filled
				.flatMap(({ k, runs: own2 }) => own2.map((run) => ({ ...run, k })))
				.map((run) => ({
					run,
					over: run.seats.length / (closed(run.ends, own) ? MOST / 2 : MOST),
				}))
				.filter(({ over }) => over > 1)
				.toSorted((a, b) => b.over - a.over)[0]?.run;
			if (!long) break;
			// (One end shut: the aisle comes so that both sides of it are short enough.)
			const [a, b] = long.ends.map((end) => open(end, own));
			const n = long.seats.length;
			const share =
				a === b ? 0.5 : a ? Math.max(0.5, 1 - 9 / n) : Math.min(0.5, 9 / n);
			// It begins at the last way across before the row that needs it.
			const from =
				sector.strips.findLastIndex((s, i) => i < long.k && s.use === "walk") +
				1;
			const { u, at } = long.seats[Math.min(n - 1, Math.floor(n * share))]!;
			const strip = sector.strips[long.k]!;
			// (One that begins further back is led down to here, if it is about there: two beside each other help nobody.)
			const near = sector.aisles.find((it) => {
				if (it.from <= long.k) return false;
				const there = band.curve.at(it.u, (strip.from + strip.to) / 2).at;
				return (
					Math.hypot(there[0] - at[0], there[1] - at[1]) <
					AISLE + FEWEST * own.seat
				);
			});
			if (near) near.from = Math.min(near.from, from);
			else sector.aisles.push({ u, from });
			sector.aisles.sort((x, y) => x.u - y.u);
			filled = all();
		}
		for (const { k, runs: found } of filled) {
			const strip = sector.strips[k]!;
			const y = (strip.low + strip.high) / 2;
			for (const run of found) {
				runs.push({
					band: band.name,
					row: k,
					seats: run.seats.length,
					ends: run.ends,
				});
				for (const { at, turn } of run.seats)
					seats.push({
						at: [at[0], y, at[1]],
						turn,
						kind: own.kind,
						band: band.name,
						row: k,
					});
			}
			if (found.length)
				ends.push({ sector, k, from: found[0]!.from, to: found.at(-1)!.to });
		}
	}
	return { seats, runs, ends };
}
const open = (end: End, own: Filling) =>
	end === "aisle" || (end === "wall" && !!own.beside);
const closed = (ends: readonly [End, End], own: Filling) =>
	!open(ends[0], own) || !open(ends[1], own);

/** The steps between the strips in the aisles, so that nobody climbs more than 19 cm at a time. */
export function stepsOf(
	band: Band,
	beside?: ReturnType<typeof fill>["ends"],
): Step[] {
	const steps: Step[] = [];
	const climb = (sector: Sector, k: number, u: number, wide: number) => {
		const strip = sector.strips[k]!;
		const before = sector.strips[k - 1]!;
		const from = before.high;
		const rise = strip.low - from;
		if (rise <= STEP + 0.015) return;
		const many = Math.ceil(rise / STEP - 0.08);
		const room = before.to - before.from - 0.2;
		const going = Math.min(0.3, room / (many - 1));
		for (let j = 1; j < many; j++) {
			const off = strip.from - (many - j) * going;
			const { at, out } = band.curve.at(u, off);
			steps.push({
				at: [at[0], from, at[1]],
				turn: facing(out),
				wide,
				deep: (many - j) * going,
				high: (rise * j) / many,
			});
		}
	};
	for (const sector of band.sectors)
		for (const { u, from } of sector.aisles) {
			const last = lastStrip(
				band,
				Math.min(Math.floor(u), band.curve.last - 1),
			);
			// (Nobody climbs over the front of a gallery, or up from the stage.)
			for (let k = Math.max(1, from); k <= last; k++)
				climb(sector, k, u, AISLE - 0.06);
		}
	// The aisles along the walls: from the last seat to the wall.
	for (const { sector, k, from, to } of beside ?? [])
		for (const [u, way] of [
			[from, -1],
			[to, 1],
		] as const) {
			const strip = sector.strips[k]!;
			const { at, out } = band.curve.at(u, strip.from);
			const along: P = [-out[1] * way, out[0] * way];
			const free = band.walls.reach(at[0], at[1], along) - 0.15;
			if (free < 0.6 || !k) continue;
			const wide = Math.min(free, 1.3);
			const middle = band.curve.under([
				at[0] + along[0] * (free + 0.15 - wide / 2),
				at[1] + along[1] * (free + 0.15 - wide / 2),
			]);
			if (middle && sectorAt(band, middle.u) === sector)
				climb(sector, k, middle.u, wide);
		}
	return steps;
}
export function drawSteps(out: Writer, steps: readonly Step[], of: Of) {
	for (const { at, turn, wide, deep, high } of steps)
		out.block(
			{ at, turn },
			[-wide / 2, 0, 0],
			[wide / 2, high, deep],
			of,
			"db",
		);
}

/** Whether the feet of a seat stand on their row, within the walls: for those who check. */
export function standsOn(band: Band, { at, turn }: Seat) {
	const corners = [
		[-0.2, -0.2],
		[0.2, -0.2],
		[0.2, 0.2],
		[-0.2, 0.2],
	].map(([x, z]) => put({ at, turn }, [x!, 0, z!]));
	return corners.every(([x, , z]) => {
		const on = stripAt(band, [x, z]);
		return on && Math.abs(on.y - at[1]) < 0.09;
	});
}
