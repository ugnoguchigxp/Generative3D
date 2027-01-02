import { block, meshOf, solid } from "../algorithms/solid";
import { thing } from "./kit/thing";

export const surround = thing({
	means:
		"A low panel that is set up round a court, one beside the other: a plain cloth over a light frame, with nothing on it",
	values: {
		wide: { means: "how wide it is", usual: 1.98, least: 0.8, most: 3 },
		high: { means: "how high it is", usual: 0.75, least: 0.5, most: 1.1 },
		stuff: {
			means: "what it is covered with",
			usual: "paint-blue",
			of: ["paint-blue", "dark-plastic", "paint-green", "grey-body"],
		},
	},
	make({ wide, high, stuff }) {
		const [panel, feet] = [solid(), solid()];
		const half = wide / 2;
		block(panel, [-half, 0.04, -0.015], [half, high, 0.015], 0.004);
		for (const s of [-1, 1])
			block(
				feet,
				[s * (half - 0.14) - 0.015, 0, -0.17],
				[s * (half - 0.14) + 0.015, 0.04, 0.17],
				0,
			);
		return {
			parts: [
				{ name: "panel", stuff, shape: meshOf(panel) },
				{ name: "feet", stuff: "black-steel", shape: meshOf(feet) },
			],
		};
	},
});
