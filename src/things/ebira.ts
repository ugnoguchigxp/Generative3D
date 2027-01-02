import { bothSides, colour, workshop } from "./kit/japan";
import { thing } from "./kit/thing";

/** Open Japanese arrow rack suspended from the right hip. */
export const ebira = thing({
	means:
		"An open Japanese quiver worn on the right hip, with a row of feathered arrows",
	values: {
		arrows: {
			means: "number of arrows remaining",
			usual: 10,
			least: 0,
			most: 16,
			whole: true,
		},
		trim: colour,
	},
	make({ arrows, trim }) {
		const { box, rod, finish } = workshop();
		box("lacquer", [0, 0.047, 0], [0.211, 0.094, 0.106]);
		for (const y of [0.017, 0.078]) box(trim, [0, y, 0], [0.216, 0.018, 0.112]);
		for (const s of bothSides) {
			box("walnut", [s * 0.091, 0.224, -0.04], [0.013, 0.395, 0.019]);
			rod("tan", [s * 0.086, 0.384, -0.042], [s * 0.113, 0.475, -0.06], 0.012);
		}
		for (const y of [0.274, 0.381]) {
			box("brass", [0, y, -0.049], [0.195, 0.024, 0.012]);
			box(trim, [0, y, 0.049], [0.207, 0.029, 0.012]);
			for (const s of bothSides)
				box(trim, [s * 0.1, y, 0], [0.007, 0.029, 0.104]);
		}
		for (let i = 0; i < arrows; i++) {
			const col = ((i % 8) - 3.5) * 0.022,
				z = i < 8 ? -0.017 : 0.017,
				y = 0.824 - (i % 3) * 0.022 - (i < 8 ? 0.072 : 0);
			rod("bamboo", [col, 0.088, z], [col, y, z], 0.008);
			for (const s of bothSides)
				box(
					i % 3 ? "cotton" : "wicker-dark",
					[col + s * 0.005, y - 0.069, z],
					[0.009, 0.106, 0.003],
				);
			rod(trim, [col, y - 0.132, z], [col, y - 0.116, z], 0.01);
		}
		return finish();
	},
});
