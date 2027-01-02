import { gear, gearing, type Wheel } from "../algorithms/gear";
import type { Mesh } from "../algorithms/mesh";
import { moved } from "../algorithms/moved";
import {
	boxed,
	cornered,
	meshOf,
	post,
	rounds,
	solid,
	type Solid,
} from "../algorithms/solid";
import type { V } from "../algorithms/vector";
import { alike, thing, type Joint, type Part } from "./kit/thing";

/** What each of them has for its axes, for whoever looks at its front: a screw lies across there, and a bevelled wheel's shaft. */
const AXES = {
	plain: [
		[1, 0, 0],
		[0, 1, 0],
		[0, 0, 1],
	],
	across: [
		[0, 0, -1],
		[0, 1, 0],
		[1, 0, 0],
	],
} as const;
const turnedBy = ([a, b, c]: V, [x, y, z]: readonly [V, V, V]): V => [
	a * x[0] + b * y[0] + c * z[0],
	a * x[1] + b * y[1] + c * z[1],
	a * x[2] + b * y[2] + c * z[2],
];
type Span = readonly [low: number, high: number];
/** How far a shape goes, one way. */
function spanOf(shapes: readonly Mesh[], k: 0 | 1 | 2): Span {
	let [low, high] = [Infinity, -Infinity];
	for (const { position } of shapes)
		for (let i = k; i < position.length; i += 3) {
			low = Math.min(low, position[i]!);
			high = Math.max(high, position[i]!);
		}
	return [low, high];
}
/** An upright board on the ground, from one place to another. */
function board(out: Solid, x: Span, high: number, z: Span, bevel: number) {
	const own = solid();
	boxed(
		own,
		cornered(x[1] - x[0], z[1] - z[0], bevel, 2),
		rounds(
			[
				[-bevel, 0],
				[0, bevel],
				[0, high - bevel],
				[-bevel, high],
			],
			1,
		),
	);
	const { position, normal, index } = moved(meshOf(own), [
		(x[0] + x[1]) / 2,
		0,
		(z[0] + z[1]) / 2,
	]);
	const from = out.position.length / 3;
	out.position.push(...position);
	out.normal.push(...normal);
	for (const i of index) out.index.push(from + i);
}

export const gears = thing({
	means:
		"Toothed wheels that turn one another, on a stand: the teeth are true, and each turns as fast as its teeth have it",
	values: {
		kind: {
			means:
				"how they go together: one alone, a pair, a train of three, planets round a sun in a ring, two bevelled ones whose shafts are square to each other, or a worm under a wheel",
			usual: "pair",
			of: ["one", "pair", "train", "planets", "bevel", "worm"],
		},
		teeth: {
			means: "how many teeth the wheel has that drives",
			usual: 12,
			least: 10,
			most: 30,
			whole: true,
		},
		others: {
			means: "how many teeth the one has that it drives",
			usual: 24,
			least: 10,
			most: 48,
			whole: true,
		},
		module: {
			means:
				"how large the teeth are: so much of its width a wheel has for each of them",
			usual: 0.01,
			least: 0.003,
			most: 0.03,
		},
		metal: {
			means: "what the wheels are of",
			usual: "brass",
			of: ["brass", "steel", "iron", "alu"],
		},
		stand: {
			means: "what the stand is of",
			usual: "oak-up",
			of: ["oak-up", "walnut-up", "black-steel", "alu"],
		},
	},
	make({ kind, teeth, others, module, metal, stand }) {
		const wide = module * 4;
		const own =
			kind === "one"
				? undefined
				: gearing(kind, {
						teeth,
						others,
						module,
						wide: kind === "worm" ? 7.5 : 4,
					});
		const axes = kind === "worm" || kind === "bevel" ? AXES.across : AXES.plain;
		const wheels: Wheel[] = own
			? own.wheels.map((it) => ({
					...it,
					shape: moved(it.shape, [0, 0, 0], axes),
					at: turnedBy(it.at, axes),
					about: turnedBy(it.about, axes),
				}))
			: [
					{
						name: "driver",
						shape: gear({
							teeth,
							module,
							wide,
							body: teeth < 18 ? "solid" : teeth < 28 ? "web" : "spokes",
							bore: Math.min(module * 4, teeth * module * 0.35),
						}),
						at: [0, 0, 0],
						about: [0, 0, 1],
						ratio: 1,
						teeth,
					},
				];
		if (own?.carrier !== undefined) {
			// What the planets go round with stands still here, and the ring goes round instead.
			const ring = wheels.at(-1)!;
			ring.ratio = -teeth / ring.teeth;
			for (const it of wheels) if (it.on) it.ratio = -teeth / it.teeth;
		}
		const shapes = wheels.map(({ shape }) => shape);
		const foot = module * 1.6;
		const low = spanOf(shapes, 1)[0] - module * 1.2 - foot;
		const x = spanOf(shapes, 0);
		const z = spanOf(shapes, 2);
		const thick = module * 1.6;
		const gap = module * 0.6;
		const bevel = module * 0.25;
		const [frame, shafts] = [solid(), solid()];
		/** Where the axis is, over the ground. */
		const up = (y: number) => y - low;
		const shaftOf = ({ teeth: many }: Wheel) =>
			Math.min(module * 4, many * module * 0.35) * 0.98;
		const boards: { x: Span; z: Span }[] = [];
		const stood = (across: Span, high: number, along: Span) => {
			board(frame, across, high, along, bevel);
			boards.push({ x: across, z: along });
		};
		const back = z[0] - gap;
		if (kind !== "bevel" && kind !== "worm") {
			const turning = wheels.filter(({ name }) => name !== "ring");
			const [from, to] = [
				Math.min(...turning.map(({ at }) => at[0])) - module * 4,
				Math.max(...turning.map(({ at }) => at[0])) + module * 4,
			];
			const top = Math.max(...turning.map(({ at }) => at[1])) + module * 4;
			stood([from, to], up(top), [back - thick, back]);
			for (const it of turning)
				post(
					shafts,
					[it.at[0], up(it.at[1]), back - thick * 0.6],
					[it.at[0], up(it.at[1]), z[1] + module * 0.8],
					[shaftOf(it), shaftOf(it)],
					{ sides: 14, bevel: module * 0.2 },
				);
		} else if (kind === "bevel") {
			const [driver, driven] = wheels as [Wheel, Wheel];
			const half = module * 4;
			const [from, to] = spanOf([driver.shape], 0);
			stood([from - gap - thick, from - gap], up(half), [-half, half]);
			post(
				shafts,
				[from - gap - thick * 0.6, up(0), 0],
				[to + module * 0.3, up(0), 0],
				[shaftOf(driver), shaftOf(driver)],
				{ sides: 14, bevel: module * 0.2 },
			);
			const [behind, before] = spanOf([driven.shape], 2);
			const x = driven.at[0];
			stood([x - half, x + half], up(half), [
				behind - gap - thick,
				behind - gap,
			]);
			post(
				shafts,
				[x, up(0), behind - gap - thick * 0.6],
				[x, up(0), before + module * 0.3],
				[shaftOf(driven), shaftOf(driven)],
				{ sides: 14, bevel: module * 0.2 },
			);
		} else {
			const [screw, wheel] = wheels as [Wheel, Wheel];
			const half = module * 4;
			stood([-half, half], up(wheel.at[1] + half), [back - thick, back]);
			post(
				shafts,
				[0, up(wheel.at[1]), back - thick * 0.6],
				[0, up(wheel.at[1]), z[1] + module * 0.8],
				[shaftOf(wheel), shaftOf(wheel)],
				{ sides: 14, bevel: module * 0.2 },
			);
			// The screw's own shaft lies in a block at each end.
			const [from, to] = spanOf([screw.shape], 0);
			for (const s of [-1, 1] as const) {
				// (It looks out of the block a little.)
				const end = (s < 0 ? from : to) - s * module * 0.5;
				const block: Span = [
					end - (s < 0 ? 0 : thick),
					end + (s < 0 ? thick : 0),
				];
				stood(block, up(module * 4), [-half, half]);
			}
		}
		// All of it stands on one board.
		const most = (k: "x" | "z", s: -1 | 1) =>
			s *
			Math.max(
				...boards.map((it) => s * it[k][s < 0 ? 0 : 1]),
				s * (k === "x" ? x : z)[s < 0 ? 0 : 1] * (k === "z" ? 1 : 0.8),
			);
		const floor: [Span, Span] = [
			[most("x", -1) - module * 2, most("x", 1) + module * 2],
			[most("z", -1) - module * 2, most("z", 1) + module * 2],
		];
		board(frame, floor[0], foot, floor[1], bevel);
		const middle: V = [
			-(floor[0][0] + floor[0][1]) / 2,
			0,
			-(floor[1][0] + floor[1][1]) / 2,
		];
		const lifted: V = [middle[0], -low, middle[2]];
		const parts: Part[] = [
			{ name: "stand", stuff: stand, shape: moved(meshOf(frame), middle) },
			{
				name: "shafts",
				stuff: metal === "steel" ? "iron" : "steel",
				shape: moved(meshOf(shafts), middle),
			},
			...wheels.map(({ name, shape }) => ({
				name,
				stuff: metal,
				shape: moved(shape, lifted),
				on: `${name}-turns`,
			})),
		];
		const joints = wheels.map(({ name, at, about, ratio }): Joint => ({
			name: `${name}-turns`,
			at: [at[0] + lifted[0], at[1] + lifted[1], at[2] + lifted[2]],
			turns: { about, most: Math.PI * 2 * ratio },
		}));
		return {
			parts,
			joints,
			grips: {
				both: alike({
					palm: [(floor[0][1] - floor[0][0]) / 2, foot / 2, 0],
					into: [-1, 0, 0],
				}),
			},
		};
	},
});
