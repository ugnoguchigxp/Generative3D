import { frame } from "../algorithms/house/pieces";
import { head } from "../algorithms/olympus/sculpted";
import { smoothStone, yardOf } from "../algorithms/olympus/yard";
import {
	block,
	line,
	plate,
	post,
	rounds,
	solid,
	spun,
	swept,
	type Solid,
	type V,
} from "../algorithms/solid";
import { partsOf, put } from "./kit/soft";
import { thing } from "./kit/thing";

/** A block and the bust taken out of it share the same foot and sight line. */
function portrait(out: Solid, size: number, rough: boolean) {
	const neck = 0.176 * size;
	const yard = yardOf(0, 0, 2, { gilding: 0, green: 0 });
	head(yard, frame([0, neck, 0], -0.15), 0.305 * size, smoothStone());
	const offset = out.position.length / 3;
	const { position, normal, index } = yard.out;
	out.position.push(...position);
	out.normal.push(...normal);
	for (const i of index) out.index.push(offset + i);
	const here = ([x, y, z]: V): V => [x * size, y * size, z * size];
	// A sloping cut through the shoulders, and a turned foot.
	put(
		out,
		() =>
			spun(
				out,
				rounds([
					[0, 0],
					[0.134, 0, 0.004],
					[0.134, 0.018, 0.003],
					[0.114, 0.024, 0.004],
					[0.091, 0.055],
					[0.11, 0.083],
					[0, 0.089],
				]),
				24,
			),
		here,
	);
	put(
		out,
		() =>
			spun(
				out,
				rounds([
					[0, 0.067],
					[0.09, 0.067, 0.005],
					[0.237, 0.123, 0.014],
					[0.224, 0.161, 0.017],
					[0.195, 0.185, 0.02],
					[0.089, 0.226, 0.012],
					[0.065, 0.25],
					[0, 0.25],
				]),
				24,
			),
		([x, y, z]) => here([x, y, z * 0.59]),
	);
	// Folded mantle gathered at the left shoulder.
	for (let i = 0; i < 3; i++) {
		const dy = i * 0.018;
		put(
			out,
			() =>
				swept(
					out,
					line([
						[-0.19, 0.177, 0.046],
						[-0.078, 0.168 - dy, 0.109],
						[0.052, 0.136 - dy, 0.131 - dy * 0.48],
						[0.159, 0.166 - dy * 0.6, 0.088],
						[0.209, 0.162, 0.034],
					]),
					[0.018, 0.019],
					{ rows: 12, sides: 6 },
				),
			here,
		);
	}
	post(
		out,
		here([-0.157, 0.164, 0.072]),
		here([-0.157, 0.164, 0.1]),
		[0.054 * size, 0.047 * size],
		{ sides: 14, bevel: 0.004 * size },
	);
	// Close the crown and break its silhouette with short, curled locks.
	put(
		out,
		() =>
			spun(
				out,
				rounds([
					[0, 0.51],
					[0.087, 0.51],
					[0.084, 0.548, 0.015],
					[0.055, 0.588, 0.012],
					[0, 0.6],
				]),
				22,
			),
		([x, y, z]) => here([x, y, z * 1.17]),
	);
	for (let i = 0; i < 12; i++) {
		const angle = (i * Math.PI) / 6;
		const curl = (a: number, y: number, r: number): V => [
			r * Math.sin(angle + a),
			y,
			r * 1.26 * Math.cos(angle + a),
		];
		put(
			out,
			() =>
				swept(
					out,
					line([
						curl(-0.37, 0.546, 0.063),
						curl(-0.21, 0.562, 0.074),
						curl(0.01, 0.547, 0.086),
						curl(0.075, 0.523, 0.091),
						curl(-0.08, 0.511, 0.094),
						curl(-0.18, 0.524, 0.093),
					]),
					[0.029, 0.029],
					{ rows: 8, sides: 5 },
				),
			here,
		);
	}
	if (rough) {
		// A sequence of cuts leaves the left shoulder and back embedded in stone.
		put(
			out,
			() =>
				plate(
					out,
					[
						[-0.198, 0],
						[0.19, 0],
						[0.19, 0.066],
						[0.158, 0.093],
						[0.15, 0.125],
						[0.108, 0.141],
						[0.083, 0.172],
						[0.061, 0.21],
						[0.034, 0.234],
						[0.023, 0.282],
						[-0.018, 0.319],
						[-0.03, 0.383],
						[-0.064, 0.432],
						[-0.069, 0.467],
						[-0.097, 0.505],
						[-0.116, 0.564],
						[-0.152, 0.582],
						[-0.198, 0.582],
					],
					"x",
					[-0.248, 0.248],
					1,
				),
			([x, y, z]) => {
				const high = Math.max(0, y - 0.16);
				return here([
					x * (1 - high * 0.68),
					y - high * (x + 0.248) * 0.54,
					z + high * (0.23 - x) * 0.39,
				]);
			},
		);
	}
}

export const sculpture = thing({
	means:
		"A sculptor's marble bust on a braced timber bench, from a squared block through rough carving to a polished portrait, or its small red wax study",
	values: {
		stage: {
			means: "how much of the block is left, or a small study",
			usual: "rough",
			of: ["block", "rough", "polished", "wax"],
		},
		stand: {
			means: "a high timber bench or the piece by itself",
			usual: "bench",
			of: ["bench", "none"],
		},
	},
	make({ stage, stand }, chance) {
		const top = solid(),
			legs = solid(),
			fittings = solid(),
			bust = solid(),
			chips = solid();
		const base = stand === "bench" ? 0.849 : 0;
		if (base) {
			for (const x of [-0.295, 0.295])
				for (const z of [-0.218, 0.218]) {
					block(
						legs,
						[x - 0.047, 0, z - 0.047],
						[x + 0.047, 0.775, z + 0.047],
						0.004,
					);
					for (const y of [0.19, 0.698])
						post(fittings, [x, y, z], [x, y, z * 1.24], [0.026, 0.026], {
							sides: 8,
						});
				}
			for (const z of [-0.218, 0.218]) {
				for (const y of [0.19, 0.698])
					block(
						top,
						[-0.295, y - 0.041, z - 0.029],
						[0.295, y + 0.041, z + 0.029],
						0.003,
					);
			}
			for (const x of [-0.295, 0.295])
				block(
					top,
					[x - 0.035, 0.635, -0.218],
					[x + 0.035, 0.753, 0.218],
					0.003,
				);
			for (const z of [-0.2, 0, 0.2])
				block(top, [-0.396, 0.775, z - 0.1], [0.396, base, z + 0.1], 0.003);
		}
		put(
			bust,
			() => {
				if (stage === "block")
					block(bust, [-0.248, 0, -0.198], [0.248, 0.61, 0.19], 0.012);
				else portrait(bust, stage === "wax" ? 0.38 : 1, stage === "rough");
			},
			([x, y, z]) => [x, y + base, z],
		);
		if (stage === "rough")
			for (let i = 0; i < 23; i++) {
				const x = (chance() - 0.5) * 0.72,
					z = (Math.abs(x) < 0.27 ? 0.218 : 0.06) + chance() * 0.056;
				const d = 0.009 + chance() * 0.031;
				post(chips, [x, base, z], [x, base + 0.35 * d, z], [d, 0.55 * d], {
					sides: 3 + (i % 3),
					bevel: 0.0005,
				});
			}
		return {
			parts: partsOf([
				["bench", "oak", top],
				["legs", "oak-up", legs],
				["pegs", "walnut", fittings],
				["bust", stage === "wax" ? "wax" : "marble", bust],
				["chips", "limestone", chips],
			]),
		};
	},
});
