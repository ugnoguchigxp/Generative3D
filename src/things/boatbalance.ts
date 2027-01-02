import type { BoatKind } from "../algorithms/boat";
import { hull, rimAt } from "../algorithms/boat/hull";
import {
	block,
	boxed,
	cornered,
	line,
	meshOf,
	post,
	rounds,
	solid,
	swept,
	type Solid,
} from "../algorithms/solid";
import type { V } from "../algorithms/vector";
import { hoop, laid, set, shaft, spoke } from "./kit/ironwork";
import { thing } from "./kit/thing";

/** A toy boat, as if it were some metres long. */
const TOY: BoatKind = {
	long: 5,
	wide: 1.35,
	draught: 0.3,
	side: 0.5,
	high: 1,
	bow: 0.3,
	stern: 0.12,
	square: [0.62, 0.1],
	flat: 0.7,
};

export const boatbalance = thing({
	means:
		"An experiment for a desk: two toy boats of one weight hang from a string over a pulley, so that a touch moves them",
	values: {
		high: { means: "how high it stands", usual: 0.52, least: 0.36, most: 0.7 },
		hang: {
			means:
				"how much lower the boat on the right hangs than half way, as a part of how far they can go: less than 0 is higher",
			usual: 0,
			least: -1,
			most: 1,
		},
		wood: {
			means: "what its stand is of",
			usual: "oak",
			of: ["oak", "walnut", "beech"],
		},
	},
	make({ high, hang, wood }) {
		const [stand, metal, wheel, thread] = [solid(), solid(), solid(), solid()];
		const own = [
			{ name: "right", side: 1, stuff: "vermilion" as const },
			{ name: "left", side: -1, stuff: "paint-blue" as const },
		];
		boxed(
			stand,
			cornered(0.36, 0.17, 0.02, 4),
			rounds([
				[-0.003, 0],
				[0, 0.003],
				[0, 0.02, 0.005],
				[-0.006, 0.024],
			]),
		);
		const back = -0.055;
		const r = 0.062;
		const axle = high - r - 0.012;
		block(
			stand,
			[-0.012, 0.02, back - 0.01],
			[0.012, high, back + 0.01],
			0.003,
		);
		for (const s of [-1, 1])
			post(
				stand,
				[s * 0.07, 0.022, back],
				[s * 0.008, 0.115, back],
				[0.012, 0.012],
				{ sides: 4, bevel: 0 },
			);
		// The pulley, made round x and turned to look along z.
		const round = solid();
		hoop(round, [r - 0.009, r - 0.003], [-0.004, 0.004], 40);
		for (const s of [-1, 1])
			hoop(round, [r - 0.009, r], [s * 0.004 - 0.0012, s * 0.004 + 0.0012], 40);
		const arm = solid();
		spoke(arm, [0.006, r - 0.007], 0.009, 0.003);
		set(round, arm, 6);
		shaft(round, 0.018, [-0.006, 0.006], 16);
		laid(
			wheel,
			round,
			[0, axle, 0],
			[
				[0, 0, 1],
				[0, 1, 0],
				[-1, 0, 0],
			],
		);
		post(metal, [0, axle, back + 0.008], [0, axle, 0.012], [0.006, 0.006], {
			sides: 10,
			bevel: 0.001,
		});
		const line0 = r - 0.003;
		// The string over its top.
		swept(
			thread,
			line(
				Array.from({ length: 13 }, (_, i): V => {
					const a = Math.PI * (i / 12);
					return [Math.cos(a) * line0, axle + Math.sin(a) * line0, 0];
				}),
			),
			[0.0016, 0.0016],
			{ up: [0, 0, 1], rows: 14, sides: 4 },
		);
		const k = 0.026;
		const sling = 0.055;
		const free = axle - 0.024 - sling - 0.03;
		const parts = own.map(({ name, side, stuff }) => {
			const [outer, inner, cord, cloth] = [solid(), solid(), solid(), solid()];
			hull(TOY, outer, inner);
			// (Its rim covers where its two sides meet.)
			for (const s of [-1, 1])
				swept(
					inner,
					line(
						Array.from({ length: 11 }, (_, i) =>
							rimAt(TOY, 0.004 + (0.992 * i) / 10, s),
						),
					),
					[0.07, 0.09],
					{ rows: 16, sides: 4 },
				);
			for (const [t, a, b] of [
				[0.004, -0.03, 0.08],
				[0.996, -0.26, 0.03],
			] as const) {
				const [x, y, z] = rimAt(TOY, t, 1);
				block(
					inner,
					[-x - 0.03, y - 0.05, z + a],
					[x + 0.03, y + 0.04, z + b],
					0.006,
				);
			}
			// Goods in it, so that anyone sees a boat that carries something.
			const sack = solid();
			boxed(
				sack,
				cornered(0.72, 0.66, 0.1, 2),
				rounds(
					[
						[-0.03, 0.3],
						[0, 0.36],
						[0, 0.86, 0.08],
						[-0.14, 0.95],
					],
					1,
				),
			);
			for (const z of [-0.75, 0, 0.75]) laid(cloth, sack, [0, 0, z]);
			const at: V = [
				side * line0,
				axle - sling - free * (0.5 + 0.42 * hang * side),
				0,
			];
			const small = (it: Solid) => {
				const out = solid();
				laid(out, { ...it, position: it.position.map((v) => v * k) }, [
					at[0],
					at[1] - 0.024,
					0,
				]);
				return out;
			};
			const knot: V = [at[0], at[1] + sling * 0.8, 0];
			post(cord, [at[0], axle, 0], knot, [0.0016, 0.0016], {
				sides: 4,
				bevel: 0,
			});
			const loops = solid();
			for (const t of [0.14, 0.86]) {
				const [x, y, z] = rimAt(TOY, t, 1);
				for (const s of [-1, 1])
					post(
						loops,
						[at[0] + s * x * k, at[1] - 0.024 + y * k, z * k],
						knot,
						[0.0013, 0.0013],
						{ sides: 4, bevel: 0 },
					);
			}
			return {
				at: knot,
				list: [
					{
						name: `${name}-hull`,
						stuff,
						shape: meshOf(small(outer)),
						on: name,
					},
					{
						name: `${name}-inside`,
						stuff: "beech" as const,
						shape: meshOf(small(inner)),
						on: name,
					},
					{
						name: `${name}-load`,
						stuff: "sack" as const,
						shape: meshOf(small(cloth)),
						on: name,
					},
					{
						name: `${name}-sling`,
						stuff: "thread" as const,
						shape: meshOf(loops),
						on: name,
					},
					{
						name: `${name}-string`,
						stuff: "thread" as const,
						shape: meshOf(cord),
						on: `${name}-string`,
					},
				],
			};
		});
		return {
			parts: [
				{ name: "stand", stuff: wood, shape: meshOf(stand) },
				{ name: "axle", stuff: "steel", shape: meshOf(metal) },
				{ name: "pulley", stuff: "brass", shape: meshOf(wheel), on: "pulley" },
				{ name: "string", stuff: "thread", shape: meshOf(thread) },
				...parts.flatMap(({ list }) => list),
			],
			joints: [
				{
					name: "pulley",
					at: [0, axle, 0],
					turns: { about: [0, 0, 1], most: 2 * Math.PI },
				},
				...own.map(({ name }, i) => ({ name, at: parts[i]!.at })),
				// (What hangs gets longer from here.)
				...own.map(({ name, side }) => ({
					name: `${name}-string`,
					at: [side * line0, axle, 0] as V,
				})),
			],
		};
	},
});
