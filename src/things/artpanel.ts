import { block, post, solid, type Solid } from "../algorithms/solid";
import { easel, easelTilt } from "./kit/easel";
import { landscape, phases } from "./kit/panel";
import { partsOf, put, type To } from "./kit/soft";
import { thing } from "./kit/thing";

/** Braced wooden scaffold in front of a plastered wall. */
function scaffold(posts: Solid, boards: Solid) {
	for (const x of [-1.18, 1.18]) {
		for (const z of [0.12, 0.75]) {
			block(
				posts,
				[x - 0.038, 0, z - 0.038],
				[x + 0.038, 2.36, z + 0.038],
				0.004,
			);
		}
		for (const y of [0.71, 1.64])
			block(boards, [x - 0.046, y - 0.08, 0.06], [x + 0.046, y, 0.81], 0.004);
		post(posts, [x, 0.09, 0.12], [x, 0.69, 0.75], [0.058, 0.058], { sides: 8 });
	}
	for (const z of [0.19, 0.435, 0.68])
		block(boards, [-1.32, 0.71, z - 0.121], [1.32, 0.763, z + 0.121], 0.004);
	for (const side of [-1, 1])
		post(posts, [side * 1.18, 0.06, 0.74], [0, 0.687, 0.74], [0.065, 0.065], {
			sides: 8,
		});
}

export const artpanel = thing({
	means:
		"A painting on a wooden easel or a fresco with a scaffold, from priming and pricked cartoon through transfer, drawing and underpainting to a finished Tuscan landscape",
	values: {
		phase: {
			means: "stage of painting the same landscape",
			usual: "painted",
			of: phases,
		},
		support: {
			means: "where the work is being painted",
			usual: "easel",
			of: ["easel", "fresco"],
		},
	},
	make({ phase, support }) {
		const wall = support === "fresco";
		const width = wall ? 1.76 : 0.74;
		const height = width * 1.12,
			base = wall ? 0.92 : 0.68,
			half = width / 2;
		const panel = solid(),
			ground = solid(),
			legs = solid(),
			rails = solid(),
			rim = solid(),
			pins = solid();
		const to: To = wall ? (p) => p : easelTilt(base);
		if (wall) {
			block(panel, [-1.39, 0, -0.13], [1.39, 3.08, 0], 0.007);
			scaffold(legs, rails);
		} else {
			easel(legs, rails, rails, half, height, base, 0.022, 0.014, 0.018);
			put(
				panel,
				() =>
					block(
						panel,
						[-half - 0.022, base - 0.022, -0.014],
						[half + 0.022, base + height + 0.022, 0],
						0.004,
					),
				to,
			);
			put(
				rim,
				() =>
					block(
						rim,
						[-half - 0.012, base - 0.012, 0],
						[half + 0.012, base + height + 0.012, 0.003],
						0.001,
					),
				to,
			);
		}
		put(
			ground,
			() =>
				block(
					ground,
					[-half, base, 0.003],
					[half, base + height, 0.007],
					0.001,
				),
			to,
		);
		if (phase === "cartoon")
			for (const x of [-half + 0.015, half - 0.015])
				for (const y of [base + 0.018, base + height - 0.018])
					put(
						pins,
						() =>
							post(pins, [x, y, 0.007], [x, y, 0.016], [0.019, 0.019], {
								sides: 10,
							}),
						to,
					);
		const design =
			phase === "ground"
				? []
				: landscape(phase, ([x, y, z]) =>
						to([
							(x * width) / 100,
							base + (y * width) / 100,
							0.0071 + z * 0.004,
						]),
					);
		return {
			parts: [
				...partsOf([
					["support", wall ? "stoneware" : "walnut", panel],
					["frame", "brass", rim],
					["ground", phase === "cartoon" ? "wool-cream" : "paper", ground],
					["legs", "oak-up", legs],
					["braces", "oak", rails],
					["pins", "brass", pins],
				]),
				...design,
			],
		};
	},
});
