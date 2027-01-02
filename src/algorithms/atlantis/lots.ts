/** Which house stands where: rows that go round with the rings, cut by the lanes, the broad way and the canals. */
import { randomOf } from "../random";
import { trades, type Trade } from "./goods";
import { type Arc, around, LANES, PAVED, type Plan } from "./plan";

export type RowName =
	"quay" | "alley" | "street" | "garden" | "harbour" | "canal" | "bank" | "sea";
export type Lot = {
	row: RowName;
	/** What it is drawn with, as one piece; and which one it is in its row there. */
	set: string;
	at: number;
	/** Whether one comes near it: only there it has all that a house has. */
	near: boolean;
	/** Its front's middle, and where that looks. */
	x: number;
	z: number;
	turn: number;
	y: number;
	w: number;
	d: number;
	form: 0 | 1 | 2;
	hand: 1 | -1;
	trades: Trade[];
	/** Whether a lane or the broad way runs along its left and its right side. */
	free: readonly [boolean, boolean];
};
/** Half of a lane, and how far the houses stay from the broad way's middle: before them runs a path. */
const LANE = 1.35;
const FREE = PAVED + 2.1;
/** So far do they stay from an end of the town by the sea; and from one by the way in, where a great tower stands. */
export const END = 8.6;
export const GATE = 14;

/** A stretch between two lanes: its angles, and how far its houses keep from each. */
type Part = {
	k: number;
	a0: number;
	a1: number;
	off: readonly [number, number];
	set: string;
	near: boolean;
};
/** The parts of the town by the sea. `square`: on which side of its canal one lies open, with trees on it. */
export const partsOf = ({ a0, a1, parts, gate, back }: Arc, scale: number) =>
	Array.from({ length: parts }, (_, n) => ({
		n,
		a0: a0 + ((a1 - a0) * n) / parts,
		a1: a0 + ((a1 - a0) * (n + 1)) / parts,
		off: [
			n ? LANE : (gate[0] ? GATE : END) * scale,
			n < parts - 1 ? LANE : (gate[1] ? GATE : END) * scale,
		] as const,
		square:
			n % 3 !== 1
				? undefined
				: back
					? n % 2
						? ("in" as const)
						: ("out" as const)
					: gate[0] || gate[1]
						? ("in" as const)
						: ("out" as const),
	}));

export function lotsOf(plan: Plan, seed: number): Lot[] {
	const {
		outerRows: O,
		innerRows: I,
		portRows: P,
		lands,
		arcs,
		k: scale,
	} = plan;
	const ring = (row: RowName): Part[] =>
		Array.from({ length: LANES }, (_, k) => ({
			k,
			a0: (k * 2 * Math.PI) / LANES,
			a1: ((k + 1) * 2 * Math.PI) / LANES,
			off: [k ? LANE : FREE, k < LANES - 1 ? LANE : FREE],
			set: `${row}-${k}`,
			near: k === 0 || k === LANES - 1,
		}));
	const town = (side: "in" | "out"): Part[] =>
		arcs.flatMap((arc, i) =>
			partsOf(arc, scale)
				.filter(({ square }) => square !== side)
				.map(({ n, a0, a1, off }) => ({
					k: 20 + i * 20 + n,
					a0,
					a1,
					off,
					set: `port-${i}-${n}-${side}`,
					near: arc.gate[0] || arc.gate[1],
				})),
		);
	const rows = [
		{ row: "quay", span: O.first, out: false, y: lands.outer.y },
		{ row: "alley", span: O.second, out: true, y: lands.outer.y },
		{ row: "street", span: O.third, out: false, y: lands.outer.y },
		{ row: "garden", span: I.houses, out: false, y: lands.inner.y },
		{ row: "harbour", span: P.first, out: false, y: lands.port.y, side: "in" },
		{ row: "canal", span: P.second, out: true, y: lands.port.y, side: "in" },
		{ row: "bank", span: P.third, out: false, y: lands.port.y, side: "out" },
		{ row: "sea", span: P.fourth, out: true, y: lands.port.y, side: "out" },
	] as const;
	const all: Lot[] = [];
	for (const [n, it] of rows.entries()) {
		const { row, span, out: outward, y } = it;
		const [inner, outer] = span;
		const front = outward ? outer : inner;
		const d = outer - inner - 0.35;
		for (const part of "side" in it ? town(it.side) : ring(row)) {
			const { near, set } = part;
			const [a0, a1] = [
				part.a0 + Math.asin(part.off[0] / inner),
				part.a1 - Math.asin(part.off[1] / inner),
			];
			const many = Math.max(1, Math.round(((a1 - a0) * inner) / 12.4));
			const each = (a1 - a0) / many;
			for (let k = 0; k < many; k++) {
				const a = a0 + each * (k + 0.5);
				const chance = randomOf(seed, 7100 + n, part.k, k);
				// (A straight front touches the row's line in its middle.)
				const [x, z] = around(outward ? front * Math.cos(each / 2) : front, a);
				// Along the water and the street there are shops; further from the broad way more doors that are shut.
				const open = row === "garden" ? 0.25 : near ? 0.86 : 0.55;
				const own: Trade[] = [];
				if (chance() < open)
					own.push(
						trades[
							(k * 2 + part.k * 5 + n * 3 + Math.floor(chance() * 2)) %
								trades.length
						]!,
					);
				if (own.length && chance() < 0.45)
					own.push(trades[(k * 2 + part.k + n + 3) % trades.length]!);
				all.push({
					row,
					set,
					at: k,
					near,
					x,
					z,
					turn: outward ? a : a + Math.PI,
					y,
					w: 2 * inner * Math.tan(each / 2) - 0.12,
					d,
					form: ([1, 0, 2, 0, 1][
						(k + part.k * 2 + n + Math.floor(chance() * 2)) % 5
					] ?? 0) as 0 | 1 | 2,
					hand: chance() < 0.5 ? 1 : -1,
					trades: own,
					free: outward ? [k === 0, k === many - 1] : [k === many - 1, k === 0],
				});
			}
		}
	}
	return all;
}
