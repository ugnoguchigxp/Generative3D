import {
	partsOf,
	rocket,
	type Detail,
	type RocketName,
} from "../../src/algorithms/rocket";

// Keep standalone high-detail models in sync with the parts in their stacks.
export const closeups = {
	"hayabusa-close": { stack: "mv-5", unit: "hayabusa", label: "はやぶさ" },
	"orbiter-close": { stack: "shuttle", unit: "orbiter", label: "オービター" },
	"ship-close": { stack: "starship-stack", unit: "ship", label: "Starship" },
} as const satisfies Record<
	string,
	{ stack: RocketName; unit: string; label: string }
>;
export type CloseName = keyof typeof closeups;
export const closeNames = Object.keys(closeups) as CloseName[];

export function closeParts(name: CloseName) {
	const { stack, unit } = closeups[name];
	const part = partsOf(stack).find((x) => x.id === unit)!;
	return [
		{ ...part, at: undefined, parent: null, shift: undefined, motion: {} },
	];
}
export function closeModel(name: CloseName, detail: Detail = 2) {
	const model = rocket({ preset: "custom", parts: closeParts(name), detail });
	model.name = name;
	model.units[0]!.motion = undefined;
	return model;
}
