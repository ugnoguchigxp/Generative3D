/** A jetty of the North about 900, from the shore's edge out: the bed lies at 0 where it begins, and falls away to `deep` under the water. */
import { jetty } from "../../src/algorithms/jetty";
import { recipe } from "../models/recipe";

export default recipe({
	values: {
		long: [12, 4, 40],
		wide: [3.2, 1.2, 8],
		deep: [1.8, 0.4, 6],
		deck: [0.8, 0.3, 2],
	},
	seed: 4,
	// (For the longest and broadest: the usual one comes to 83 KB and 2,565 triangles.)
	limits: { kilobytes: 420, triangles: 15_000 },
	// (The colours are what one sees of it: how rough it is, and its grain's relief, are the same nearly all over.)
	detail: { built: { colour: 0.2, made: 0.0625, quality: 65 } },
	make({ long, wide, deep, deck }, seed, { built }) {
		built(
			jetty(
				{
					style: "norse",
					path: [
						[0, 0],
						[0, long],
					],
					wide,
					ground: (_, z) => -(deep + 0.3) * Math.min(1, z / long) ** 0.7,
					water: -0.3,
					deck,
					into: 0.4,
				},
				seed,
			).built,
		);
	},
});
