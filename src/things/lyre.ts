import { lyreStrings } from "../algorithms/greek-regalia";
import { goldsmith } from "./kit/greek";
import { bothSides, carried } from "./kit/japan";
import { thing } from "./kit/thing";

/** A shell back, soundboard, tailpiece, bridge, two swept arms and a crossbar with individual pegs. */
export const lyre = thing({
	means:
		"A lyre with a hollow-backed wooden bowl, two gilded horns and strings fanned from the bridge to the tuning pegs",
	values: {
		strings: {
			means: "how many strings are fitted",
			whole: true,
			usual: 7,
			least: 5,
			most: 10,
		},
	},
	make({ strings }) {
		const { h, rod, turned, leaf, bow, bezel, finish } = goldsmith();
		h.moved(
			() =>
				turned(
					"walnut",
					[0, 0, 0],
					[
						[0, -0.082],
						[0.09, -0.073],
						[0.165, -0.049],
						[0.208, -0.015],
						[0.214, 0.012],
						[0.208, 0.034],
						[0, 0.034],
					],
					30,
				),
			([x, y, z]) => [x, 0.123 - 0.57 * z, y],
		);
		h.moved(
			() =>
				turned(
					"beech",
					[0, 0, 0],
					[
						[0, 0.031],
						[0.201, 0.031],
						[0.194, 0.042],
						[0, 0.042],
					],
					28,
				),
			([x, y, z]) => [x, 0.123 - 0.57 * z, y],
		);
		for (const s of bothSides) {
			const side = (x: number) => s * x;
			bow(
				"walnut",
				[
					[side(0.148), 0.145, 0],
					[side(0.214), 0.31, 0],
					[side(0.191), 0.461, 0],
					[side(0.158), 0.563, 0],
					[side(0.19), 0.638, 0],
				],
				(t) => 0.073 - 0.059 * t,
				(t) => 0.056 - 0.043 * t,
				20,
				10,
			);
			bow(
				"gold",
				[
					[side(0.146), 0.146, 0.028],
					[side(0.219), 0.31, 0.021],
					[side(0.196), 0.46, 0.014],
					[side(0.16), 0.565, 0.009],
					[side(0.19), 0.638, 0.005],
				],
				0.013,
				0.011,
				20,
			);
			bezel(side(0.159), 0.54, 0.018, 0.029, "ink-blue");
			bezel(side(0.148), 0.143, 0.045, 0.036, "ink");
			for (let i = 0; i < 5; i++) {
				const x = side(0.04 + i * 0.026),
					y = 0.045 + i * i * 0.0026;
				leaf("gold", [x, y, 0.045], [x + 0.017 * s, y + 0.034, 0.045], 0.021);
			}
			rod(
				"gold",
				[side(0.184), 0.54, 0],
				[side(0.212), 0.54, 0],
				0.045,
				0.029,
				12,
			);
		}
		rod("walnut", [-0.196, 0.54, 0], [0.196, 0.54, 0], 0.033, 0.033, 12);
		rod("gold", [-0.079, 0.055, 0.05], [0.079, 0.055, 0.05], 0.021, 0.021, 10);
		rod("walnut", [-0.115, 0.15, 0.064], [0.115, 0.15, 0.064], 0.016);
		for (const x of [-0.107, 0.107])
			rod("walnut", [x, 0.15, 0.041], [x, 0.15, 0.063], 0.015);
		for (const { peg, bridge, tail } of lyreStrings(strings)) {
			rod("brass", [peg, 0.524, -0.01], [peg, 0.566, 0.023], 0.015, 0.012, 8);
			rod(
				"gold",
				[peg - 0.011, 0.565, 0.024],
				[peg + 0.011, 0.565, 0.024],
				0.012,
			);
			rod("lace", [tail, 0.055, 0.058], [bridge, 0.15, 0.072], 0.003, 0.003, 5);
			rod("lace", [bridge, 0.15, 0.072], [peg, 0.545, 0.017], 0.003, 0.003, 5);
		}
		return carried(finish(), 0.139, -0.13);
	},
});
