import { listed, within } from "../limits";
import { gateWater } from "./ditch";
import { fieldArea } from "./field-contour";
import type { TerracePlan } from "./terraces";

/** Water storage and discharge for the step-to-step connections. Lengths are metres. */
export function terraceWater(plan: TerracePlan, depths: readonly number[]) {
	listed(
		"initial terrace depths",
		depths,
		plan.fields.length,
		plan.fields.length,
	);
	const areas = plan.fields.map(fieldArea);
	const limits = plan.fields.map(({ bank }, i) => areas[i]! * bank.high);
	const initial = depths.map((depth, i) => {
		within("initial terrace water depth", depth, 0, plan.fields[i]!.bank.high);
		return depth * areas[i]!;
	});
	function read(volumes: readonly number[], openings: readonly number[]) {
		const depths = volumes.map((v, i) =>
			Math.max(0, Math.min(plan.fields[i]!.bank.high, v / areas[i]!)),
		);
		const flows = plan.channels.map(({ upper, lower, gate, gated }, i) => {
			const state = {
				open: gated ? openings[i]! : 1,
				upstream: plan.fields[upper]!.bed + depths[upper]!,
				downstream: plan.fields[lower]!.bed + depths[lower]!,
			};
			const { gap, head } = gateWater(gate, state);
			let rate = 0;
			if (volumes[lower]! < limits[lower]!)
				rate = gated
					? 0.62 * gate.wide * gap * Math.sqrt(2 * 9.81 * head)
					: 1.65 * gate.wide * head ** 1.5;
			return { ...state, gated, rate };
		});
		return { depths, flows };
	}
	function step(volumes: number[], dt: number, openings: readonly number[]) {
		const { flows } = read(volumes, openings);
		const transfers = plan.channels.map(({ upper, lower, gate }, i) => {
			const available =
				volumes[upper]! -
				(gate.sillY - plan.fields[upper]!.bed) * areas[upper]!;
			return Math.max(
				0,
				Math.min(
					flows[i]!.rate * dt,
					available,
					limits[lower]! - volumes[lower]!,
				),
			);
		});
		for (const [i, { upper, lower }] of plan.channels.entries()) {
			const amount = transfers[i]!;
			volumes[upper] = volumes[upper]! - amount;
			volumes[lower] = volumes[lower]! + amount;
		}
	}
	return { initial, read, step };
}
