import { workshop, carried } from "./kit/japan";
import { thing } from "./kit/thing";
export const tategine = thing({
	means:
		"A two-ended wooden rice pestle, narrower at the middle for both hands",
	values: {
		long: {
			means: "length of the wooden pestle",
			usual: 1.18,
			least: 0.84,
			most: 1.48,
		},
	},
	make({ long }) {
		const { rod, finish } = workshop();
		for (const s of [-1, 1]) {
			rod("beech", [0, 0, 0], [s * 0.18, 0, 0], 0.039, 0.042, 14);
			rod("beech", [s * 0.18, 0, 0], [s * long * 0.31, 0, 0], 0.042, 0.081, 14);
			rod(
				"beech",
				[s * long * 0.31, 0, 0],
				[s * long * 0.5, 0, 0],
				0.081,
				0.097,
				14,
			);
		}
		return carried(finish(), 0.18);
	},
});
