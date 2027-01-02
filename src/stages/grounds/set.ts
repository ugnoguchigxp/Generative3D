/** What a work puts on the open ground of a square (../../play/set.ts): it is laid out as in a room, among the trees, the lamps and the benches that stand there. */
import { boundsOf, type P } from "../../algorithms/rooms";
import {
	type GroundPlan,
	type Layout,
	layouts,
	planned,
	type Scenery,
} from "../../algorithms/grounds";
import { block, type Box, cornersOf, type Site, type Sites } from "../site";
import type { View } from "../view";

/** Metres of the ground that a set may take up: where its front is, and how far it goes from there to the back and to both sides at the most. */
const OPEN = { front: 3.6, deep: 11.6, wide: 16 } as const;
/** So far before its steps nothing is put, for it would stand in them. */
const STEPS = 0.3;
/** How wide and how deep the bench is that one sits on there; and what is higher than so much is in the way of a lens. */
const [BENCH, TALL] = [[1.1, 0.4] as P, 1.25];
/** The picture of all of it: from how high up, through what lens, how near to it at the least, and how much there is about it to either side. */
const WHOLE = { up: 1.7, fov: 42, most: 62, near: 5, round: 0.5 } as const;
const PICTURE = 16 / 9;
const tanOf = (fov: number) => Math.tan((fov * Math.PI) / 360);
const DEGREES = 180 / Math.PI;

/** What of a square stands within some corners: what is round is as wide as it is. */
function standing(
	{ taken, things, trees }: GroundPlan,
	{ bench }: Layout,
	has: (at: P, round: number) => boolean,
): Site["built"] {
	const seat =
		bench &&
		things.some(({ x, z }) => x === bench.at[0] && z === bench.at[1]) &&
		has(bench.at, BENCH[0]);
	return [
		...taken.flatMap(({ x, z, round, high }) =>
			has([x, z], round)
				? [
						{
							...block("(there)", { at: [x, z], yaw: 0, half: [round, round] }),
							high,
						},
					]
				: [],
		),
		// (A trunk is no wider than that, whatever its crown takes.)
		...trees.flatMap(({ x, z }) =>
			has([x, z], 0.3)
				? [block("(tree)", { at: [x, z], yaw: 0, half: [0.3, 0.3] })]
				: [],
		),
		...(seat
			? [
					{
						...block("(bench)", { at: bench.at, yaw: bench.turn, half: BENCH }),
						high: 0.9,
					},
				]
			: []),
	];
}

/** All of a set from before it, and no further off than one may be. */
function wholeFrom({ at, half }: Box, front: number): View {
	const [near, back] = [at[1] + half[1], at[1] - half[1]];
	const wide = half[0] + WHOLE.round;
	const far = Math.max(WHOLE.near, wide / (tanOf(WHOLE.fov) * PICTURE));
	const z = Math.min(front, near + far);
	const needs = 2 * Math.atan(wide / (z - near) / PICTURE) * DEGREES;
	return {
		eye: [at[0], WHOLE.up, z],
		to: [at[0], WHOLE.up + 0.1, back],
		fov: Math.min(WHOLE.most, Math.max(WHOLE.fov, needs)),
	};
}

/** Those of a square that is called so: `sceneryOf`: what is round it, as it is asked for. */
export function squareSites(
	name: string,
	layout: keyof typeof layouts,
	look: number,
	sceneryOf: (asked: Readonly<Record<string, unknown>>) => Partial<Scenery>,
): Sites {
	const own: Layout = layouts[layout];
	const lens = own.roam!;
	const { front: before } = boundsOf(lens);
	const known = new Map<string, GroundPlan>();
	const planOf = (asked: Readonly<Record<string, unknown>>) => {
		const scenery = sceneryOf(asked);
		const key = JSON.stringify(scenery);
		let plan = known.get(key);
		if (!plan) {
			known.clear();
			known.set(key, (plan = planned(layout, scenery, look)));
		}
		return plan;
	};
	return {
		name,
		means: "The open ground of a square with what the work has put there",
		most: { wide: OPEN.wide, deep: OPEN.deep },
		raises: false,
		at(asked, wide, deep) {
			const plan = planOf(asked);
			const [first] = plan.steps;
			const back = Math.max(
				OPEN.front - deep,
				first ? first.z + STEPS : -Infinity,
			);
			const outline = cornersOf([-wide / 2, wide / 2], [back, OPEN.front]);
			const inside = ([x, z]: P, round: number) =>
				Math.abs(x) < wide / 2 + round &&
				z > back - round &&
				z < OPEN.front + round;
			const all = standing(plan, own, () => true);
			return {
				values: asked as Readonly<Record<string, string | number>>,
				site: {
					outline,
					built: standing(plan, own, inside),
					lens,
					roof: Infinity,
					walled: false,
					stands: all.flatMap(({ at, half, high }) =>
						high > TALL ? [{ from: at, to: at, wide: 2 * half[0] }] : [],
					),
					frames: () => true,
					whole: (it) => wholeFrom(it, before - 0.4),
					off: { from: before - 0.4, to: OPEN.front },
				},
			};
		},
	};
}
