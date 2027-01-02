/** Solid exterior silhouettes of two Western film props, laid side-on along X. */
import {
	block,
	line,
	meshOf,
	plate,
	post,
	solid,
	swept,
	type Flat,
} from "../../algorithms/solid";
import { thing } from "./thing";

/** How far from straight down the hands come to it, from its near edge. */
const ASLANT = Math.PI * (40 / 180);

export function westernLongGun(double: boolean) {
	return thing({
		means: double
			? "A Western side-by-side shotgun stage prop to lift, carry and show with both hands"
			: "A Western lever-action rifle stage prop to lift, carry and show with both hands",
		values: {
			long: {
				means: "the length of the whole stage prop",
				usual: double ? 0.94 : 1.06,
				least: 0.8,
				most: 1.24,
			},
			wood: {
				means: "the finish of the wooden parts",
				usual: "walnut",
				of: ["walnut", "beech"],
			},
		},
		make({ long, wood }) {
			const stock = solid();
			const metal = solid();
			const trim = solid();
			const x = (share: number) => (share - 0.5) * long;
			const slab = (
				out: typeof stock,
				outline: readonly Flat[],
				width: number,
			) =>
				plate(
					out,
					outline.map(([share, z]): Flat => [x(share), z]),
					"y",
					[-width / 2, width / 2],
				);

			slab(
				stock,
				[
					[0.006, -0.066],
					[0.09, -0.062],
					[0.19, -0.035],
					[0.27, -0.028],
					[0.305, -0.009],
					[0.28, 0.022],
					[0.19, 0.016],
					[0.05, 0.034],
					[0.007, 0.043],
				],
				0.046,
			);
			slab(
				metal,
				[
					[0, -0.063],
					[0.012, -0.066],
					[0.016, 0.041],
					[0.006, 0.044],
				],
				0.047,
			);
			slab(
				trim,
				[
					[0.258, -0.024],
					[0.405, -0.024],
					[0.443, -0.004],
					[0.43, 0.031],
					[0.309, 0.036],
					[0.271, 0.023],
				],
				double ? 0.049 : 0.047,
			);
			const fore = double ? 0.64 : 0.72;
			slab(
				stock,
				[
					[0.419, -0.021],
					[fore - 0.03, -0.018],
					[fore, -0.008],
					[fore, 0.016],
					[0.419, 0.018],
				],
				double ? 0.052 : 0.046,
			);
			for (const lateral of double ? [-0.016, 0.016] : [0])
				post(
					metal,
					[x(0.408), lateral, 0.023],
					[x(1), lateral, 0.023],
					double ? [0.031, 0.027] : [0.028, 0.023],
					{ sides: 10 },
				);
			if (!double) {
				post(metal, [x(0.64), 0, 0.003], [x(0.958), 0, 0.003], [0.019, 0.019], {
					sides: 8,
				});
				block(
					metal,
					[x(0.688), -0.025, -0.021],
					[x(0.719), 0.025, 0.035],
					0.002,
				);
			}
			swept(
				metal,
				line([
					[x(0.278), 0, -0.023],
					[x(0.297), 0, double ? -0.039 : -0.057],
					[x(0.349), 0, double ? -0.041 : -0.063],
					[x(0.384), 0, -0.024],
				]),
				[0.013, 0.011],
				{ rows: 8, sides: 8, up: [0, 1, 0] },
			);
			const parts = [
				{ name: "stock", stuff: wood, shape: meshOf(stock) },
				{ name: "metal", stuff: "black-steel" as const, shape: meshOf(metal) },
				{
					name: "trim",
					stuff: double ? ("black-steel" as const) : ("brass" as const),
					shape: meshOf(trim),
				},
			];
			let bottom = 0;
			for (const { shape } of parts)
				for (let i = 1; i < shape.position.length; i += 3)
					bottom = Math.min(bottom, shape.position[i]!);
			for (const { shape } of parts)
				for (let i = 1; i < shape.position.length; i += 3)
					shape.position[i] = shape.position[i]! - bottom;
			// The prop rests flat, so the hands take its wooden parts from above and at their near edge.
			const palm = (share: number, wide: number, near: number) =>
				({
					palm: [x(share), wide / 2 + 0.003 - bottom, near],
					into: [0, -Math.cos(ASLANT), -Math.sin(ASLANT)],
					about: wide,
				}) as const;
			return {
				parts,
				grips: {
					both: {
						// (So far apart that no wrist has a long way to go as it changes hands.)
						left: double ? palm(0.55, 0.052, 0) : palm(0.64, 0.046, 0),
						// (Nor so far out on a long one that short arms do not get there.)
						right: palm(
							double ? Math.max(0.16, 0.5 - 0.37 / long) : 0.2,
							0.046,
							0.012,
						),
					},
				},
				uses: { show: { at: [0, 0.023 - bottom, 0], showAngle: 14 } },
			};
		},
	});
}
