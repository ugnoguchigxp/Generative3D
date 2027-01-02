/** Where each soldier of the ranks (./ranks.ts) is, second by second, on foot: numbers alone, for whoever draws them and
 * for whoever films them. The paths are in metres from the stage mark. */
import { randomOf } from "../algorithms/random";
import { TARGET } from "./volley";

/** How many soldiers there are of each side, and as what they are there. */
const MANY = { red: 14, tan: 20, pale: 16 } as const;
export type Side = keyof typeof MANY;
/** Where one of them is after so many seconds, metres to the right of the mark and before it; which way they look, degrees from the audience with the clock as seen from above; whether they run. */
export type Stop = {
	at: number;
	x: number;
	z: number;
	spin: number;
	runs?: boolean;
};
const [RIGHT, LEFT] = [-90, 90];
type March = (i: number, own: () => number) => readonly Stop[] | undefined;

function marching(
	seed: number,
	of: Partial<Record<Side, March>>,
	many: Readonly<Record<Side, number>> = MANY,
) {
	const own = randomOf(seed);
	return (Object.keys(MANY) as Side[]).flatMap((side) =>
		Array.from({ length: many[side] }, (_, i) => {
			const stops = of[side]?.(i, own);
			// Keep the random sequence used for the blocking, including two offsets per soldier.
			return stops
				? [{ side, i, stops, delay: own() * 0.23, phase: own() }]
				: [];
		}).flat(),
	);
}
const about = (own: () => number, most: number) => (own() - 0.5) * 2 * most;
/** In rows one behind another, each so far from the next: where the `i`th of them stands. */
const inRows = (i: number, deep: number, wide: number, far: number) => ({
	row: Math.floor(i / deep) * wide,
	file: (i % deep) * far,
});

/** Metres behind the mark where the first file of them is: whoever plays is before them. */
const BEHIND = -1.75;
/** The one line has come up to the other: shields to shields. */
const meet = marching(3, {
	red: (i, own) => {
		const { row, file } = inRows(i, 7, 1.25, 0.88);
		return [
			{ at: 0, x: 0.4 + row + about(own, 0.06), z: BEHIND - file, spin: LEFT },
		];
	},
	tan: (i, own) => {
		const { row, file } = inRows(i, 7, 1.2, 0.86);
		return [
			{
				at: 0,
				x: -5.6 - row + about(own, 0.06),
				z: BEHIND - file,
				spin: RIGHT,
			},
		];
	},
});
/** These run, and those after them, each as fast as they can: there is a line of them no more. */
const chase = marching(5, {
	red: (i, own) => {
		const { row, file } = inRows(i, 7, 1.4, 0.88);
		const from = 0.4 + row + about(own, 0.25);
		const z = BEHIND - file;
		return [
			{ at: 0, x: from, z, spin: LEFT },
			{ at: 0.35 + own() * 0.25, x: from, z, spin: RIGHT, runs: true },
			{ at: 9, x: from + 30, z, spin: RIGHT, runs: true },
		];
	},
	tan: (i, own) => {
		const { row, file } = inRows(i, 7, 1.2, 0.86);
		const from = -5.6 - row + about(own, 0.06);
		const z = BEHIND - file;
		const fast = 2.2 + 2.4 * own();
		const starts = 1.1 + own() * 1.1;
		return [
			{ at: 0, x: from, z, spin: RIGHT },
			{ at: starts, x: from, z, spin: RIGHT, runs: true },
			{
				at: 12,
				x: from + fast * (12 - starts),
				z: z + about(own, 2.2) - 0.8,
				spin: RIGHT + about(own, 14),
				runs: true,
			},
		];
	},
});
/** The ones have turned round, in their line again; the others come on by ones and twos, see it, stand, and run. */
const turned = marching(7, {
	red: (i, own) => {
		const { row, file } = inRows(i, 7, 1.25, 0.88);
		const from = 1.1 + row;
		const z = BEHIND - file;
		return [
			{ at: 0, x: from, z, spin: RIGHT, runs: true },
			{ at: 0.25 + 0.05 * (i % 4), x: from + 0.6, z, spin: LEFT },
			{ at: 3.1 + own() * 0.15, x: from + 0.6, z, spin: LEFT, runs: true },
			{ at: 14, x: from - 26, z, spin: LEFT, runs: true },
		];
	},
	tan: (i, own) => {
		const x = -3.4 - 0.62 * i + about(own, 0.7);
		const z = -1.9 - 6.2 * own();
		const goes = 0.9 + 1.3 * own();
		const stops = 1.1 + 0.05 * i + own() * 0.5;
		const back = 2.9 + own() * 0.9;
		return [
			{ at: 0, x, z, spin: RIGHT + about(own, 20), runs: true },
			{ at: stops, x: x + goes, z, spin: RIGHT + about(own, 16) },
			{ at: back, x: x + goes, z, spin: LEFT + about(own, 24), runs: true },
			{
				at: 14,
				x: x + goes - 4.4 * (14 - back),
				z: z + about(own, 3),
				spin: LEFT,
				runs: true,
			},
		];
	},
});
/** A town's army that has lost: all of them run to the right, those before each other's feet, and who has won comes after them far behind. */
const flee = (seed: number, first: number, long: number) =>
	marching(seed, {
		pale: (i, own) => {
			const from = first + i * 1.55 + about(own, 1.2);
			const fast = 2.6 + 1.5 * own();
			// (All of them behind who walks there: whoever watches goes along before that one, and nobody is to run through the picture.)
			const z = -1.6 - 4.6 * own();
			return [
				{ at: 0, x: from, z, spin: RIGHT + about(own, 12), runs: true },
				{
					at: long,
					x: from + fast * long,
					z: z + about(own, 0.6),
					spin: RIGHT,
					runs: true,
				},
			];
		},
		red: (i, own) => {
			const { row, file } = inRows(i, 7, 1.5, 1.05);
			const from = -19 - row + about(own, 0.4);
			const z = -1.6 - file;
			return [
				{ at: 0, x: from, z, spin: RIGHT, runs: true },
				{ at: long, x: from + 0.62 * long, z, spin: RIGHT, runs: true },
			];
		},
	});
/** He who has thought it over: his own stand all about him. */
const helped = marching(13, {
	red: (i, own) => {
		const { row, file } = inRows(i, 5, 1.15, 0.95);
		return [
			{ at: 0, x: 0.9 + row + about(own, 0.08), z: BEHIND - file, spin: LEFT },
		];
	},
});
/** He who has nobody: a whole line comes on toward him. */
const alone = marching(17, {
	red: (i, own) => {
		const { row, file } = inRows(i, 7, 1.3, 0.95);
		const [x, z] = [9.6 + row + about(own, 0.08), 1.7 - file];
		return [
			{ at: 0, x, z, spin: LEFT },
			{ at: 0.02, x, z, spin: LEFT, runs: true },
			{ at: 8, x: x - 5.4, z, spin: LEFT },
		];
	},
});
/** Seconds for which a troop by itself runs on, and metres a second on foot. */
const ON = { long: 45, fast: 3.4 };
/** No enemy, and nobody whom they come to: a troop runs across the land, on and on. */
const gallop = marching(23, {
	red: (i, own) => {
		const { row, file } = inRows(i, 4, 1.7, 0.7);
		const x = 2.5 - row + about(own, 0.35);
		const z = -2.4 - file + about(own, 0.08);
		const starts = 0.05 + own() * 0.3;
		return [
			{ at: 0, x, z, spin: RIGHT },
			{ at: starts, x, z, spin: RIGHT, runs: true },
			{ at: starts + ON.long, x: x + ON.fast * ON.long, z, spin: RIGHT },
		];
	},
});

/** Two rows of archers who stand and shoot over their left arms at whoever is out there. */
const shoot = marching(31, {
	red: (i, own) => {
		const { row, file } = inRows(i, 7, 1.7, 1.35);
		return [
			{
				at: 0,
				x: 4.4 - file + 0.5 * row + about(own, 0.12),
				z: -2 - row - 0.35 * file + about(own, 0.12),
				spin: -41 + about(own, 3),
			},
		];
	},
});
/** Those who are shot at: they stand in their ranks out there, turned to where the others come by. */
const FILES = 7;
const underFire = marching(
	37,
	{
		red: (i, own) => {
			const { row, file } = inRows(i, FILES, 2.1, 1.15);
			return [
				{
					at: 0,
					x: TARGET.x + file - 0.5 * (FILES - 1) * 1.15 + about(own, 0.12),
					z: TARGET.z + 3.15 - row + about(own, 0.12),
					spin: 22 + about(own, 9),
				},
			];
		},
	},
	{ ...MANY, red: 4 * FILES },
);

export const marches = {
	meet,
	chase,
	"turns-round": turned,
	rout: flee(11, -14, 10),
	past: flee(19, -30, 34),
	helped,
	alone,
	gallop,
	shoot,
	"under-fire": underFire,
};

/** Which stretch of their way they are on after so many seconds, how far on it they are, 0 to 1, and where that is. */
export function onWay(stops: readonly Stop[], time: number) {
	const index = stops.findLastIndex((stop) => stop.at <= time);
	const from = stops[index]!;
	const to = from.runs ? stops[index + 1] : undefined;
	if (!to) return { x: from.x, z: from.z, from };
	const u = (time - from.at) / (to.at - from.at);
	return {
		x: from.x + (to.x - from.x) * u,
		z: from.z + (to.z - from.z) * u,
		from,
		goes: { to, u },
	};
}
