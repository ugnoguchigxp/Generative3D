/** Where the city's water falls from a wall into the canals: mouths of stone, and how much comes out of each. */
import { randomOf } from "../random";
import { board, quad, within } from "../house/pieces";
import type { WaterfallForm } from "../waterfall";
import {
	type Built,
	cut,
	dark,
	type Frame,
	frame,
	metal,
	opening,
	rim,
} from "./kit";
import { water } from "./house";
import type { Plan } from "./plan";
import { around } from "./plan";
import type { Tones } from "./works";

/** A mouth in a wall: where its lip is, which way it looks, how high over the water it lies, and how wide it is. */
export type Fall = {
	name: string;
	/** From what it comes, and into what it goes: names of `Waters`. */
	from: string;
	to: string;
	x: number;
	z: number;
	turn: number;
	high: number;
	/** The floor that it falls to, if it does not fall into the water between the rings. */
	foot?: number;
	wide: number;
	/** Cubic metres a second for each metre of the lip. */
	much: number;
	ring: keyof Tones;
};
/** How far a lip stands out of its wall. */
const LIP = 0.75;

export function fallsOf(plan: Plan): Fall[] {
	const { lands, k } = plan;
	const { island, inner, outer } = lands;
	const at = (
		name: string,
		ring: Fall["ring"],
		from: string,
		to: string,
		r: number,
		a: number,
		inward: boolean,
		high: number,
		wide: number,
		much: number,
	): Fall => {
		const [x, z] = around(r + (inward ? -LIP : LIP), a);
		return {
			name,
			ring,
			from,
			to,
			x,
			z,
			turn: inward ? a + Math.PI : a,
			high,
			wide,
			much,
		};
	};
	const both = (make: (s: 1 | -1) => Fall) => [make(-1), make(1)];
	return [
		...both((s) =>
			at(
				`island ${s < 0 ? "west" : "east"}`,
				"island",
				"island channel",
				"inner moat",
				island.r1,
				(s * 14.5 * k) / island.r1,
				false,
				island.y - 1.5,
				6.4,
				0.5,
			),
		),
		...both((s) =>
			at(
				`island far ${s < 0 ? "west" : "east"}`,
				"island",
				"island channel",
				"inner moat",
				island.r1,
				s * 0.98,
				false,
				island.y - 1.5,
				3.4,
				0.4,
			),
		),
		...both((s) =>
			at(
				`inner ${s < 0 ? "west" : "east"}`,
				"inner",
				"inner channel",
				"outer moat",
				inner.r1,
				(s * 17 * k) / inner.r1,
				false,
				inner.y - 1.4,
				3.2,
				0.34,
			),
		),
		...both((s) =>
			at(
				`inner far ${s < 0 ? "west" : "east"}`,
				"inner",
				"inner channel",
				"outer moat",
				inner.r1,
				s * 0.4 * (s < 0 ? 1.75 : 1),
				false,
				inner.y - 1.4,
				2.4,
				0.3,
			),
		),
		...both((s) =>
			at(
				`quay ${s < 0 ? "west" : "east"}`,
				"outer",
				"alley channel",
				"outer moat",
				outer.r0,
				(s * 33 * k) / outer.r0,
				true,
				outer.y - 1.05,
				1.5,
				0.2,
			),
		),
		...both((s) =>
			at(
				`harbour ${s < 0 ? "west" : "east"}`,
				"outer",
				"outer channel",
				"harbour",
				outer.r1,
				(s * 27 * k) / outer.r1,
				false,
				outer.y - 1.05,
				2.6,
				0.3,
			),
		),
	];
}
/** What comes down the hill beside the stairs, from terrace to terrace. */
export const cascadesOf = ({ cascades }: Plan): Fall[] =>
	cascades.flatMap(({ x, wide, steps }) =>
		steps.map(({ y, foot, lip }, n) => ({
			name: `hill ${x < 0 ? "west" : "east"} ${steps.length - n}`,
			ring: "island" as const,
			from: "cascades",
			to: n === steps.length - 1 ? "island channel" : "cascades",
			x,
			z: lip + 0.34,
			turn: 0,
			high: y + 0.1,
			foot: foot + 0.28,
			wide: wide - 0.1,
			much: 0.42,
		})),
	);
/** The numbers of the water that comes from it. */
export const formOf = (
	{ wide, high, much }: Fall,
	flow: number,
	over: number,
): WaterfallForm => ({
	lip: [
		[-wide / 2, 0],
		[wide / 2, 0],
	],
	banks: [
		[
			[-wide / 2 - 1, 0.3],
			[-wide / 2 - 4, 0.6],
		],
		[
			[wide / 2 + 1, 0.3],
			[wide / 2 + 4, 0.6],
		],
	],
	high: high - over,
	rise: 0.1,
	// (The least that the fall can be made of: a few drops.)
	flow: Math.max(0.001, much * wide * flow),
	ragged: [0.01, 0.3],
	notches: [],
	ledges: [],
	uneven: 0,
	lean: 0,
	fan: 0.02,
	rock: { cap: high - over, under: 0, block: [0.6, 0.4], push: 0.02 },
	talus: 0,
	river: [1, 0.01, 0.05],
	holds: 1,
	deep: 1,
	mist: [0.5, 0.5],
	pool: 2,
	fine: wide > 4 ? 0.11 : 0.07,
});
/** The mouth itself: a dark opening, its frame, and the slab that the water runs out on. */
export function mouth(
	out: Built,
	fall: Fall,
	tones: Tones,
	flow: number,
	band: boolean,
) {
	const { x, z, turn, high, wide } = fall;
	const f: Frame = frame([x, high, z], turn);
	const back = within(f, [0, 0, -LIP + 0.12]);
	const hole = opening(0, -0.28, wide + 0.5, 1.02, 0.24);
	const [low, pale, bound] = tones[fall.ring];
	const stone = cut(pale, 3);
	rim(out, back, hole, 0.4, 0.3, stone);
	if (band) rim(out, back, hole, 0.06, 0.33, metal(bound), false, 0.3);
	quad(
		out,
		back,
		[
			[-wide / 2 - 0.25, -0.28, 0.02],
			[wide / 2 + 0.25, -0.28, 0.02],
			[wide / 2 + 0.25, 0.74, 0.02],
			[-wide / 2 - 0.25, 0.74, 0.02],
		],
		dark,
	);
	const [a, b] = [-LIP + 0.1, 0];
	board(
		out,
		f,
		[-wide / 2 - 0.34, -0.42, a],
		[wide / 2 + 0.34, -0.09, b],
		stone,
		{ but: "b" },
	);
	for (const s of [-1, 1]) {
		const at = s * (wide / 2 + 0.2);
		board(out, f, [at - 0.14, -0.1, a], [at + 0.14, 0.3, b + 0.04], stone, {
			but: "db",
		});
	}
	// Two heavy stones carry it.
	for (const s of [-1, 1])
		board(
			out,
			f,
			[s * wide * 0.36 - 0.17, -0.95, a],
			[s * wide * 0.36 + 0.17, -0.42, b - 0.22],
			cut(low, 3),
			{ but: "bt" },
		);
	if (flow > 0)
		quad(
			out,
			f,
			[
				[-wide / 2 - 0.05, -0.02, b],
				[wide / 2 + 0.05, -0.02, b],
				[wide / 2 + 0.05, 0, a],
				[-wide / 2 - 0.05, 0, a],
			],
			water(3),
		);
}
/** All the city's water, from the two springs to the sea: how high each stands, and into what it runs on. */
export function watersOf(
	plan: Plan,
): Record<string, { high: number; into: readonly string[] }> {
	const { channels, hill, summit, ways } = plan;
	const falls = fallsOf(plan);
	const from = (name: string) => [
		...new Set(falls.filter((it) => it.from === name).map((it) => it.to)),
	];
	const bridges = ways
		.filter(({ kind }) => kind === "bridge")
		.map(({ y0 }) => y0 + 0.62);
	return {
		springs: {
			high: summit + 0.65,
			into: ["cascades", "island stairs"],
		},
		cascades: { high: hill[0]!.y, into: ["island channel"] },
		"island channel": { high: channels.island.y, into: from("island channel") },
		// Beside the broad way it comes down from basin to basin, over each bridge in troughs, and feeds the rings' channels.
		"island stairs": { high: summit, into: ["inner aqueduct"] },
		"inner aqueduct": {
			high: bridges[1]!,
			into: ["inner channel", "inner stairs"],
		},
		"inner channel": { high: channels.inner.y, into: from("inner channel") },
		"inner stairs": { high: channels.inner.y, into: ["outer aqueduct"] },
		"outer aqueduct": {
			high: bridges[0]!,
			into: ["alley channel", "outer channel", "outer stairs"],
		},
		"alley channel": { high: channels.alley.y, into: from("alley channel") },
		"outer channel": { high: channels.outer.y, into: from("outer channel") },
		"outer stairs": { high: channels.outer.y, into: ["harbour"] },
		// (These four are one water, and go slowly out to the sea.)
		"inner moat": { high: 0, into: ["outer moat"] },
		"outer moat": { high: 0, into: ["harbour"] },
		harbour: { high: 0, into: ["sea"] },
		sea: { high: 0, into: [] },
	};
}
export const fallSeed = (seed: number, k: number) =>
	Math.floor(randomOf(seed, 7600, k)() * 1e6);
