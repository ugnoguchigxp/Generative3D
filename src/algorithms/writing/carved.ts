/**
 * Words as solid letters are cut from: each sign as the outlines of all that its strokes cover together, so that what is
 * raised from them (../solid) has an edge round it, and none where one stroke goes over another.
 */
import { type Drawn, type Flat, merged } from "../solid";
import type { Letters } from "./letters";
import { type Inked, type Setting, strokesOf } from "./print";
import type { Dot } from "./ribbons";

/** Round ends and corners go in steps of so many radians; what turns by less than the second is no corner. */
const [ROUND, HARDLY] = [0.45, 0.12];
/** Where a stroke is cut off, it goes on so far beyond its last place, of half of how broad it is. */
const BEYOND = 0.35;
const QUARTER = Math.PI / 2;
/** No two places of an outline are the same: they are moved by up to so much of half of how broad the stroke is. */
const ASIDE = 1e-5;

/** The outline of one stroke, going round to the left. It may go over itself, where the stroke does. */
function outlined({ line, round }: Pick<Inked, "line" | "round">): Flat[] {
	const off = ([x, y, r]: Dot, way: number, on = 0): Flat => [
		x + Math.cos(way) * r + Math.cos(way + QUARTER) * r * on,
		y + Math.sin(way) * r + Math.sin(way + QUARTER) * r * on,
	];
	const arc = (at: Dot, from: number, by: number) => {
		const steps = Math.max(1, Math.ceil(by / ROUND));
		return Array.from({ length: steps + 1 }, (_, k) =>
			off(at, from + (by * k) / steps),
		);
	};
	/** What is to the right of it from its first place to its last, and round that. */
	const along = (places: readonly Dot[]) => {
		const ways = places
			.slice(1)
			.map(([x, y], i) => Math.atan2(y - places[i]![1], x - places[i]![0]));
		const corners = ways.slice(1).flatMap((next, i) => {
			const [at, way] = [places[i + 1]!, ways[i]!];
			const turn = Math.atan2(Math.sin(next - way), Math.cos(next - way));
			if (Math.abs(turn) < HARDLY) return [off(at, way + turn / 2 - QUARTER)];
			return turn > 0
				? arc(at, way - QUARTER, turn)
				: // (Within a corner it goes by the middle of the stroke: it goes over itself there, and leaves no hole.)
					[
						off(at, way - QUARTER),
						[at[0], at[1]] as Flat,
						off(at, next - QUARTER),
					];
		});
		const [last, way] = [places.at(-1)!, ways.at(-1)!];
		return [
			...corners,
			...(round
				? arc(last, way - QUARTER, Math.PI)
				: [
						off(last, way - QUARTER, BEYOND),
						off(last, way + QUARTER, -BEYOND),
					]),
		];
	};
	const ring = [...along(line), ...along(line.toReversed())];
	return (
		ring
			.filter(([x, y], i) => {
				const [u, v] = ring[(i + 1) % ring.length]!;
				return Math.hypot(u - x, v - y) > 1e-7;
			})
			// (Round a corner near its end it may go the same way twice: which of the two is the outer could not be told.)
			.map(([x, y], i) => [
				x + ((i * 0.618) % 1) * ASIDE * line[0]![2],
				y + ((i * 0.414) % 1) * ASIDE * line[0]![2],
			])
	);
}

export type Carved = {
	drawings: Drawn[];
	/** How far it goes to the left and to the right, down and up. */
	x: readonly [number, number];
	y: readonly [number, number];
};
/** The signs of the words, one after the other, about the middle of them all. What is no more than a gap is not among them. */
export function carved(setting: Setting, letters: Letters): Carved[] {
	const all = Map.groupBy(strokesOf(setting, letters), ({ sign }) => sign);
	return [...all.values()].map((strokes) => {
		const drawings = merged(strokes.map((it) => [outlined(it)]));
		const places = drawings.flat(2);
		const ends = (k: 0 | 1) => {
			const own = places.map((it) => it[k]);
			return [Math.min(...own), Math.max(...own)] as const;
		};
		return { drawings, x: ends(0), y: ends(1) };
	});
}
