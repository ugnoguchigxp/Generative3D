import { bent, block, meshOf, post, solid, spun } from "../algorithms/solid";
import { thing } from "./kit/thing";

export const barbell = thing({
	means:
		"A bar with its discs for lifting, lying across: on the platform that it is lifted from, 4 by 4 m, or on the floor",
	values: {
		rests: {
			means: "what it lies on",
			usual: "floor",
			of: ["floor", "platform"],
		},
		discs: {
			means: "how many discs there are at each end",
			usual: 2,
			least: 1,
			most: 4,
			whole: true,
		},
		lead: {
			means: "what colour the discs are, which tells how heavy they are",
			usual: "sign-red",
			of: ["sign-red", "sign-blue", "sign-yellow", "sign-green"],
		},
	},
	make({ rests, discs, lead }) {
		const [bar, plates, boards, edge] = [solid(), solid(), solid(), solid()];
		const stage = rests === "platform";
		const from = stage ? 0.1 : 0;
		const y = from + 0.225;
		post(bar, [-0.655, y, 0], [0.655, y, 0], [0.028, 0.028], {
			sides: 8,
			bevel: 0,
		});
		for (const s of [-1, 1]) {
			post(bar, [s * 0.655, y, 0], [s * 1.1, y, 0], [0.05, 0.05], {
				sides: 8,
				bevel: 0,
			});
			for (let k = 0; k < discs; k++) {
				const first = plates.position.length / 3;
				const t = 0.058;
				spun(
					plates,
					[
						[0.03, 0, 0, -1],
						[0.2, 0, 0, -1],
						[0.225, 0.014, 1, 0],
						[0.225, t - 0.014, 1, 0],
						[0.2, t, 0, 1],
						[0.03, t, 0, 1],
					],
					20,
				);
				const x = 0.665 + k * (t + 0.002);
				// (Turned from upright to along the bar.)
				bent(
					plates,
					([a, b, c]) => (s > 0 ? [x + b, y - a, c] : [-x - b, y + a, c]),
					first,
				);
			}
			const end = 0.665 + discs * 0.06;
			post(bar, [s * end, y, 0], [s * (end + 0.05), y, 0], [0.09, 0.09], {
				sides: 8,
				bevel: 0,
			});
		}
		if (stage) {
			block(boards, [-1.2, 0, -2], [1.2, 0.1, 2], 0);
			for (const s of [-1, 1])
				block(edge, [s * 1.2, 0, -2], [s * 2, 0.1, 2], 0.004);
		}
		return {
			parts: [
				{ name: "bar", stuff: "steel", shape: meshOf(bar) },
				{ name: "discs", stuff: lead, shape: meshOf(plates) },
				...(stage
					? [
							{
								name: "boards",
								stuff: "beech" as const,
								shape: meshOf(boards),
							},
							{
								name: "sides",
								stuff: "dark-plastic" as const,
								shape: meshOf(edge),
							},
						]
					: []),
			],
		};
	},
});
