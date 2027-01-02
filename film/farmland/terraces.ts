import * as T from "three";
import { terraceWater, type TerracePlan } from "../../src/algorithms/farmland";
import { counted, within } from "../../src/algorithms/limits";
import { simulation } from "../animation";
import { cultivate, type FieldChange, type FieldView } from "./field";
import { irrigate, sluice } from "./irrigation";
import { linedBank, releaseLand, skin, soil } from "./surface";

type Irrigation = {
	/** Gate opening 0–1 as a function of film time and index in terracePlan.channels. */
	open?: (second: number, channel: number) => number;
	/** Simulated seconds per film second. */
	timeScale?: number;
};

function terraceIrrigation(
	plan: TerracePlan,
	initial: readonly number[],
	{ open = () => 0, timeScale = 1 }: Irrigation,
) {
	within("terrace irrigation time scale", timeScale, 0.001, 100);
	const hz = 48;
	const model = terraceWater(plan, initial);
	const openings = (second: number) =>
		plan.channels.map(({ gated }, i) => (gated ? open(second, i) : 1));
	const stateAt = simulation(model.initial, hz, (state, dt, tick) => {
		model.step(state, dt * timeScale, openings((tick + 0.5) / hz));
	});
	const current = [
		Math.sin(plan.turn) * 1.5,
		Math.cos(plan.turn) * 1.5,
	] as const;
	const crossings = plan.channels.map(({ supply, reach, gate, gated }) => ({
		intake: irrigate(supply, { current: 0, tint: "#527e72" }),
		chute: irrigate(reach, { current, tint: "#6b9e92", aerated: true }),
		board: gated ? sluice(gate, { sheet: false }) : undefined,
	}));
	return {
		objects: crossings.flatMap(({ intake, chute, board }) =>
			board
				? [intake.object, chute.object, board.object]
				: [intake.object, chute.object],
		),
		at(second: number) {
			const water = model.read(stateAt(second), openings(second));
			for (const [i, { supply, reach, gate }] of plan.channels.entries()) {
				const { intake, chute, board } = crossings[i]!;
				const flow = water.flows[i]!;
				board?.at(second, flow);
				intake.at(
					second,
					Math.min(supply.deep, Math.max(0, flow.upstream - gate.sillY)),
				);
				const area = flow.rate / 1.35;
				const depth =
					(2 * area) /
					(reach.wide + Math.sqrt(reach.wide ** 2 + 4 * reach.slope * area));
				chute.at(second, Math.min(reach.deep, depth));
			}
			return water;
		},
		dispose() {
			for (const { intake, chute, board } of crossings) {
				intake.dispose();
				chute.dispose();
				board?.dispose();
			}
		},
	};
}

/** Grow one field on each level, with a continuous earth or masonry hillside beneath. */
export function terraceFields(
	plan: TerracePlan,
	views: readonly FieldView[],
	seed: number,
	{
		close = true,
		reflectionTier,
		irrigation = {},
	}: { close?: boolean; reflectionTier?: number; irrigation?: Irrigation } = {},
) {
	if (views.length !== plan.fields.length)
		throw new RangeError("the terrace needs a crop for each step");
	if (reflectionTier !== undefined)
		counted("reflecting terrace step", reflectionTier, 0, views.length - 1);
	const object = new T.Group();
	object.position.set(plan.at[0], 0, plan.at[1]);
	object.rotation.y = plan.turn;
	object.add(
		skin(plan.top, soil("#787652")),
		skin(plan.earth, soil("#6f6246")),
	);
	if (plan.stone.length) object.add(skin(plan.stone, linedBank("stone")));
	const connected = new Set(
		plan.channels.flatMap(({ upper, lower }) => [upper, lower]),
	);
	const fields = plan.fields.map((field, i) =>
		cultivate(field, [views[i]!], seed + i, {
			close,
			reflection: i === reflectionTier,
			shallowWater: connected.has(i),
		}),
	);
	object.add(...fields.map((field) => field.object));
	const water = plan.channels.length
		? terraceIrrigation(
				plan,
				views.map(({ waterDepth = 0 }) => waterDepth),
				irrigation,
			)
		: undefined;
	if (water) {
		object.add(...water.objects);
		water.at(0);
	}
	return {
		object,
		at(second: number, changes: readonly FieldChange[] = []) {
			if (
				changes.some(
					(change, i) => change?.waterDepth !== undefined && connected.has(i),
				)
			)
				throw new RangeError(
					"set connected terrace water depth at the start of the scene",
				);
			const state = water?.at(second);
			for (const [i, field] of fields.entries()) {
				const change = changes[i];
				if (state && connected.has(i)) {
					field.at(second, 0, { ...change, waterDepth: state.depths[i] });
				} else field.at(second, 0, change);
			}
			return state;
		},
		dispose() {
			water?.dispose();
			for (const field of fields) field.dispose();
			releaseLand(object);
		},
	};
}
