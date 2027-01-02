import { block, post, solid, type V } from "../algorithms/solid";
import { partsOf } from "./kit/soft";
import { thing, type Joint, type Part } from "./kit/thing";

/** Two leaves on the same pin. The handle and screw stay still while the legs open. */
export const draftcompass = thing({
	means:
		"A hinged drawing compass with one marking tip, two steel dividers or a double-ended proportional divider. The legs open to 84 degrees.",
	values: {
		kind: {
			means: "the working ends and position of the pivot",
			usual: "compass",
			of: ["compass", "dividers", "proportional"],
		},
		spread: {
			means: "angle between the two legs in degrees",
			usual: 42,
			least: 5,
			most: 84,
		},
		ratio: {
			means: "ratio of the longer to the shorter span of proportional dividers",
			usual: 2,
			least: 1.25,
			most: 4,
		},
	},
	make({ kind, spread, ratio }) {
		const wood = solid(),
			steel = solid(),
			brass = solid(),
			dark = solid();
		const joints: Joint[] = [];
		const parts: Part[] = [];
		// Both spans subtend the same angle. The screw runs through both leaves.
		const angle = (spread * Math.PI) / 360;
		const short = kind === "proportional" ? 0.24 / (1 + ratio) : 0;
		const long = short ? 0.24 - short : 0.194;
		const pivot = ((long - short) * Math.cos(angle)) / 2;
		for (const side of [-1, 1]) {
			const shaft = solid(),
				tip = solid(),
				holder = solid(),
				lead = solid();
			const y = 0.011 + side * 0.005;
			const leg = (t: number): V => [
				pivot - t * Math.cos(angle),
				y,
				side * t * Math.sin(angle),
			];
			const start = short ? -short + 0.016 : 0;
			post(shaft, leg(start), leg(long - 0.035), [0.012, 0.009], {
				sides: 8,
				bevel: 0.0006,
			});
			const nib = side === 1 && kind === "compass";
			post(
				nib ? holder : tip,
				leg(long - 0.037),
				leg(long - 0.012),
				[0.0095, 0.0065],
				{ sides: 8, bevel: 0.0005 },
			);
			post(nib ? lead : tip, leg(long - 0.012), leg(long), [0.0065, 0.0006], {
				sides: 8,
				bevel: 0,
			});
			if (short)
				post(tip, leg(start), leg(-short), [0.009, 0.0007], {
					sides: 8,
					bevel: 0,
				});
			const on = side > 0 ? "upper" : "lower";
			joints.push({
				name: on,
				at: [pivot, 0.011, 0],
				turns: { about: [0, side, 0], most: ((84 - spread) * Math.PI) / 360 },
			});
			for (const piece of partsOf([
				["leg", "brass", shaft],
				["needle", "steel", tip],
				["holder", "walnut", holder],
				["lead", "black-steel", lead],
			]))
				parts.push({ ...piece, name: on + "-" + piece.name, on });
		}
		if (!short)
			post(wood, [pivot, 0.011, 0], [pivot + 0.043, 0.011, 0], [0.012, 0.015], {
				sides: 8,
			});
		post(brass, [pivot, 0, 0], [pivot, 0.022, 0], [0.032, 0.032], {
			sides: 14,
		});
		post(steel, [pivot, 0.022, 0], [pivot, 0.026, 0], [0.017, 0.016], {
			sides: 8,
			bevel: 0.0006,
		});
		block(
			dark,
			[pivot - 0.006, 0.026, -0.001],
			[pivot + 0.006, 0.0264, 0.001],
			0,
		);

		return {
			joints,
			parts: [
				...parts,
				...partsOf([
					["handle", "walnut", wood],
					["pivot", "brass", brass],
					["screw", "steel", steel],
					["slot", "black-steel", dark],
				]),
			],
			grips: {
				one: { palm: [pivot, 0.0264, 0], into: [0, -1, 0], about: 0.025 },
			},
			uses: { show: { at: [0, 0.011, 0] } },
		};
	},
});
