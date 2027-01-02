/** An islet: worn land out of the sea, granite strewn over it, a pine, and a landing stage from its shore. */
import { heightAt } from "../../src/algorithms/field";
import { jetty } from "../../src/algorithms/jetty";
import { mountain, mountainKinds } from "../../src/algorithms/mountain";
import { Kind } from "../../src/parts/trees/species";
import { recipe } from "../models/recipe";

export default recipe({
	values: { metres: [44, 30, 70], high: [4.4, 2.5, 8], stage: [6, 2, 14] },
	seed: 8,
	// (For the broadest and highest: the usual one comes to 506 KB and 13,684 triangles.)
	limits: { kilobytes: 700, triangles: 20_000 },
	detail: {
		sand: { colour: 0.3125, normal: 0.1875, made: 0.125, quality: 70 },
		turf: { colour: 0.375, normal: 0.25, made: 0.1875, quality: 70 },
		"rock-granite": { colour: 0.375, normal: 0.25, made: 0.125, quality: 70 },
		wood: { colour: 1, normal: 0.5, made: 0.25 },
		leaves: { colour: 0.5, normal: 0.25, made: 0.125 },
		water: { colour: 0.25, normal: 0.5, made: 0.125 },
		built: { colour: 0.2, made: 0.0625, quality: 65 },
	},
	make({ metres, high, stage }, seed, { land, tree, built }) {
		const sea = high * 0.1;
		const worn = { ...mountainKinds.old, peak: high, bed: high / 9, metres };
		const field = mountain(worn, seed);
		const isle = land(field, { sea, seed });
		isle.strewn("granite", "outcrop", 5, -0.11, 0.11);
		isle.strewn("granite", "heap", 3.5, 0.16, -0.14);
		isle.strewn("granite", "outcrop", 4, -0.2, -0.09);
		isle.strewn("granite", "pebbles", 5, 0.09, 0.18);
		tree(Kind.trainedPine, isle.at(-2.4, 1.2, 0.05), 0, 0.6);

		const shore = isle.shore(1);
		// (As far out as is asked, but no further than the water goes.)
		const long = Math.min(stage, metres / 2 - shore - 0.6);
		built(
			jetty(
				{
					style: "norse",
					path: [
						[shore - 1, 1],
						[shore + long, 1],
					],
					wide: 1.8,
					ground: (x, z) => heightAt(field, x, z),
					water: sea,
					deck: 0.6,
					into: 0.15,
				},
				seed,
			).built,
		);
	},
});
