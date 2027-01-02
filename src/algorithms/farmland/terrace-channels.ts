import { counted, within } from "../limits";
import { ditchPlan, type Lining } from "./ditch";
import type { FieldPlan, Opening } from "./field";
import { fieldZ, rimZ, type TerraceRim } from "./field-contour";

export type TerraceChannelAsked = {
	/** Index of the upper field. The channel leads to the field immediately below it. */
	upper: number;
	/** Position on the terrace's local X axis. Defaults to the middle of the overlap. */
	x?: number;
	wide?: number;
	sill?: number;
	lift?: number;
	/** Fit a board and piers. An open lip is used when a gate is omitted. */
	gate?: boolean;
	lining?: Lining;
};
type Slope = { crown: TerraceRim; toe: TerraceRim };

function cut(
	field: FieldPlan,
	edge: "front" | "back",
	x: number,
	half: number,
) {
	const centre = x - field.at[0];
	return field.banks.flatMap((bank) => {
		if (bank.edge !== edge) return [bank];
		const forward = bank.to[0]![0] > bank.from[0]![0] ? 1 : -1;
		const section = (side: number) =>
			bank.from.map(([, z]) => [centre + side * half, z] as const);
		return [
			{ ...bank, to: section(-forward) },
			{ ...bank, from: section(forward) },
		];
	});
}

function edgeZ(field: FieldPlan, x: number, side: number) {
	return field.at[1] + fieldZ(field, x - field.at[0], (side * field.deep) / 2);
}

function across(x: number, half: number, z: (x: number) => number) {
	return Array.from({ length: 13 }, (_, i) => z(x + half * (i / 6 - 1)));
}

export function terraceChannels(
	fields: FieldPlan[],
	slopes: readonly Slope[],
	choices: readonly TerraceChannelAsked[],
) {
	const used = new Set<number>();
	return choices.map(
		({
			upper,
			x,
			wide = 0.72,
			sill = 0.018,
			lift,
			gate: gated = lift !== undefined,
			lining = "stone",
		}) => {
			counted("upper terrace step", upper, 1, fields.length - 1);
			if (used.has(upper))
				throw new RangeError("one channel may leave each terrace step");
			used.add(upper);
			const lower = upper - 1;
			const high = fields[upper]!;
			const low = fields[lower]!;
			const left = Math.max(
				high.at[0] - high.wide / 2,
				low.at[0] - low.wide / 2,
			);
			const right = Math.min(
				high.at[0] + high.wide / 2,
				low.at[0] + low.wide / 2,
			);
			within(
				"terrace channel width",
				wide,
				0.22,
				Math.min(3, right - left - 0.05),
			);
			const half = wide / 2;
			const centre = x ?? (left + right) / 2;
			within(
				"terrace channel position",
				centre,
				left + half + 0.02,
				right - half - 0.02,
			);
			within("terrace gate sill", sill, 0, high.bank.high - 0.001);
			const travel = gated ? (lift ?? 0.1) : 0;
			if (gated) within("terrace gate travel", travel, 0.015, 0.65);
			if (!high.enclosed.has("front") || !low.enclosed.has("back"))
				throw new RangeError("a terrace channel needs a bank at both ends");

			const y = high.bed + sill;
			const gateZ =
				edgeZ(high, centre, 1) +
				high.bank.slope * high.bank.high +
				high.bank.wide / 2;
			const { crown, toe } = slopes[upper]!;
			const crest = Math.max(
				gateZ + 0.065,
				Math.max(...across(centre, half, (x) => rimZ(crown, x, 1))) + 0.035,
			);
			const foot = Math.max(
				crest + 0.11,
				Math.max(...across(centre, half, (x) => rimZ(toe, x, 1))) + 0.055,
			);
			const inlet =
				Math.min(...across(centre, half, (x) => edgeZ(high, x, 1))) - 0.052;
			const outlet = Math.max(
				foot + 0.075,
				Math.max(...across(centre, half, (x) => edgeZ(low, x, -1))) + 0.06,
			);
			const gate: Opening = {
				at: [centre, gateZ],
				turn: Math.PI,
				wide,
				sillY: y,
				lift: travel,
				deep: 0.2,
			};
			const deep = Math.max(high.bank.high, 0.16) + 0.012;
			const ditch = (
				sections: readonly [z: number, bed: number][],
				slope = 0,
			) =>
				ditchPlan({
					path: sections.map(([z]) => [centre, z]),
					levels: sections.map(([, bed]) => bed + deep),
					wide: wide - 2 * slope * deep,
					deep,
					slope,
					waterDepth: 0,
					lining,
				});
			fields[upper] = { ...high, banks: cut(high, "front", centre, half) };
			fields[lower] = { ...low, banks: cut(low, "back", centre, half) };
			return {
				upper,
				lower,
				gated,
				gate,
				supply: ditch([
					[inlet, y],
					[gateZ, y],
				]),
				reach: ditch(
					[
						[gateZ, y],
						[crest, y],
						[foot, low.bed + 0.008],
						[outlet, low.bed + 0.008],
					],
					Math.min(0.85, wide / (4 * deep)),
				),
				outlet: [centre, low.bed + 0.008, outlet] as const,
			};
		},
	);
}
