import {
	block,
	line,
	meshOf,
	post,
	solid,
	swept,
	type V,
} from "../algorithms/solid";
import { thing } from "./kit/thing";

/** The origin is under the centre of the base. The speaker is on the +z side. */
export const deskmic = thing({
	means:
		"A tabletop conference microphone on a gooseneck with a red live indicator and a push button, for courtrooms and meeting rooms",
	values: {
		rise: {
			means: "how high the neck rises from the desk",
			usual: 0.29,
			least: 0.18,
			most: 0.43,
		},
		reach: {
			means: "how far the neck bends towards the speaker",
			usual: 0.16,
			least: 0.09,
			most: 0.25,
		},
		live: {
			means: "whether the red ring and switch light up",
			usual: "no",
			of: ["no", "yes"],
		},
	},
	make({ rise, reach, live }) {
		const body = solid(),
			metal = solid(),
			foam = solid(),
			led = solid();
		block(foam, [-0.06, 0, -0.077], [0.06, 0.008, 0.077], 0.002);
		block(body, [-0.064, 0.006, -0.081], [0.064, 0.033, 0.081], 0.009);
		block(metal, [-0.033, 0.032, 0.015], [0.033, 0.036, 0.057], 0.001, ["-y"]);
		block(foam, [-0.03, 0.035, 0.018], [0.03, 0.039, 0.054], 0.001, ["-y"]);
		block(led, [-0.014, 0.039, 0.031], [0.014, 0.04, 0.035], 0, ["-y"]);
		const root = -0.04;
		post(body, [0, 0.032, root], [0, 0.064, root], [0.036, 0.022], {
			sides: 12,
		});
		post(metal, [0, 0.06, root], [0, 0.065, root], [0.024, 0.024], {
			sides: 12,
		});
		const z = root + reach;
		const tip = (d: number): V => [0, rise + 0.6 * d, z + 0.8 * d];
		const neck = line([
			[0, 0.064, root],
			[0, rise * 0.65, root],
			[0, rise * 0.8, root + reach * 0.2],
			tip(-0.04),
			tip(0),
		]);
		swept(body, neck, [0.012, 0.012], { up: [1, 0, 0], rows: 16, sides: 8 });
		post(body, tip(-0.002), tip(0.042), [0.016, 0.022], { sides: 12 });
		post(led, tip(0.032), tip(0.039), [0.023, 0.023], { sides: 12 });
		post(foam, tip(0.041), tip(0.099), [0.033, 0.039], {
			sides: 16,
			bevel: 0.01,
		});
		return {
			parts: [
				{ name: "base-and-neck", stuff: "graphite", shape: meshOf(body) },
				{
					name: "windscreen-and-rubber",
					stuff: "rubber-dark",
					shape: meshOf(foam),
				},
				{ name: "rim", stuff: "steel", shape: meshOf(metal) },
				{
					name: "indicator",
					stuff: live === "yes" ? "lit-red" : "black-glass",
					shape: meshOf(led),
				},
			],
		};
	},
});
