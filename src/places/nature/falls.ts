import type { WaterfallForm } from "../../algorithms/waterfall";
import type { StreamPoint } from "../../parts/streams/shape";
import type { DressName } from "./kinds";
import type { Plan } from "./lies";
import type { Visit } from "./route";

/** How a cliff with water coming down it stands by the way. Metres; `down` as in ./lies.ts. */
type Cliff = {
	/** How far up from the way its foot is, how far round the rock stands about the pool, and how high that is. */
	back: number;
	round: number;
	high: number;
	/** Half the water's width where it comes over, and cubic metres of it a second. */
	wide: number;
	flow: number;
	/** From its foot up: how far behind that each step stands, and how high it is. */
	steps: readonly (readonly [off: number, high: number])[];
};
const great: Cliff = {
	back: 21,
	round: 7.5,
	high: 21,
	wide: 2.6,
	flow: 1.9,
	steps: [
		[0, 12.5],
		[4.5, 7.8],
	],
};
const cliffs = {
	wide: { high: 8.5, wide: 3.1, flow: 1.9, steps: [[0, 8.1]] },
	slender: { high: 13.5, wide: 0.85, flow: 0.42, steps: [[0, 13.1]] },
	steps: {
		high: 10,
		wide: 1.8,
		flow: 0.95,
		steps: [
			[0, 3.6],
			[2.6, 3.1],
			[5.4, 2.8],
		],
	},
} as const satisfies Partial<Record<DressName, Omit<Cliff, "back" | "round">>>;
export const cliffOf = ({ dress, unique }: Visit): Cliff =>
	unique === "greatFall"
		? great
		: { back: 15, round: 5.2, ...cliffs[dress as "wide"] };

/** The rock over the way hangs so high, the water comes down so far before one's face, and so far along it goes on. */
export const BEHIND = { roof: 5.2, lip: 3.1, long: 11 } as const;

/** Water that is to come down there: what it is like, where the middle of its lip is, which way it falls, and how high its pool stands. */
export type Fall = {
	form: WaterfallForm;
	x: number;
	z: number;
	turn: number;
	level: number;
};
/** The lowest rock begins so far behind where its water strikes, and lies back by so much for each metre up (./sets/water.ts). */
const [BEGINS, LIES] = [0.65, 0.05] as const;
/** The water leaves the rock so far before its edge. */
const BEFORE = 0.3;

/** Water `wide` metres to either side of its middle, coming down among rocks. */
export const formOf = (
	wide: number,
	more: Pick<WaterfallForm, "high" | "flow" | "pool"> & Partial<WaterfallForm>,
): WaterfallForm => ({
	lip: [
		[-wide, 0.12],
		[-wide * 0.4, 0],
		[wide * 0.45, 0.06],
		[wide, 0.16],
	],
	banks: [
		[
			[-wide - 6, 2],
			[-wide - 14, 6],
		],
		[
			[wide + 6, 2],
			[wide + 14, 6],
		],
	],
	rise: 1,
	ragged: [0.24, 1.6],
	notches: [],
	ledges: [],
	uneven: 0.35,
	lean: 0.02,
	fan: 0.02,
	rock: { cap: more.high, under: 0, block: [2.4, 1.6], push: 0.2 },
	talus: 0,
	river: [2.6, 0.03, 0.35],
	holds: 1,
	deep: 1.1,
	mist: [0.8, 0.8],
	fine: Math.max(0.09, wide / 22),
	...more,
});

/** The water's level where it is so far `down`. */
function levelAt({ stream, within }: Plan, down: number) {
	let [best, off] = [0, Infinity];
	for (const { x, z, level } of stream!) {
		const own = Math.abs(within(x, z).down - down);
		if (own < off) [best, off] = [level, own];
	}
	return best;
}

export function fallOf(plan: Plan): Fall {
	const { visit, place } = plan;
	const [a, b] = [place(0, 0), place(0, 1)];
	const turn = Math.atan2(b.x - a.x, b.z - a.z);
	if (visit.unique === "fallToWalkBehind") {
		const lip = BEHIND.lip + 0.1;
		const level = levelAt(plan, lip + 3);
		return {
			form: formOf(2.5, {
				high: levelAt(plan, lip - 1.5) - level,
				flow: 1.1,
				// (No wider than the brook: beyond it the ground goes down, and the water would hang in the air.)
				pool: 4,
				river: [0.9, 0.02, 0.2],
			}),
			...place(0, lip),
			turn,
			level,
		};
	}
	const { back, wide, flow, steps } = cliffOf(visit);
	/** How far down each step's edge is, the lowest first. */
	const edges = steps.map(([off, high], k) =>
		k ? -back - off + 0.1 : -back - BEGINS - LIES * (high + 1.8) + BEFORE,
	);
	const top = edges.at(-1)!;
	const level = levelAt(plan, -back + 1);
	return {
		form: formOf(wide, {
			high: levelAt(plan, top - 0.6) - level,
			flow,
			pool: back === great.back ? 11 : 8,
			ledges: edges
				.slice(1)
				.map((edge, k) => [steps[k + 1]![1], edges[k]! - edge] as const)
				.toReversed(),
		}),
		...place(0, top),
		turn,
		level,
	};
}

/** What of a stream runs, and does not come down over the cliff: from `under` it on, and above its edge. */
export function runsOf(plan: Plan): StreamPoint[][] {
	const { visit, stream, within } = plan;
	const behind = visit.unique === "fallToWalkBehind";
	const { back, steps } = cliffOf(visit);
	const [over, under] = behind
		? [BEHIND.lip - 0.6, BEHIND.lip + 1]
		: [-back - steps.at(-1)![0] - 1.9, -back + 0.5];
	const downs = stream!.map(({ x, z }) => within(x, z).down);
	/** Metres from the foot within which rocks and the fall have it white. */
	const churned = (down: number) => Math.max(0, 1 - (down - under) / 7);
	return [
		stream!.filter((_, i) => downs[i]! < over),
		stream!.flatMap((p, i) =>
			downs[i]! > under ? [{ ...p, churned: 0.8 * churned(downs[i]!) }] : [],
		),
	];
}
