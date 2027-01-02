import { colour, workshop, circle, polar, bothSides } from "./kit/japan";
import { thing } from "./kit/thing";

export const courtdesk = thing({
	means:
		"A divination board with turning heaven disc, writing case, oil light or thirteen-string koto",
	values: {
		kind: {
			means: "object beside the writer",
			usual: "shikiban",
			of: ["shikiban", "suzuribako", "todai", "koto"],
		},
		angle: {
			means: "rotation of the heaven disc in degrees",
			usual: 25,
			least: 0,
			most: 360,
		},
		trim: colour,
	},
	make({ kind, angle, trim }) {
		const { box, rod, turned, bead, h, finish } = workshop();
		if (kind === "shikiban") {
			box("lacquer", [0, 0.018, 0], [0.407, 0.036, 0.407]);
			box("brass", [0, 0.037, 0], [0.398, 0.004, 0.398]);
			box("walnut", [0, 0.04, 0], [0.388, 0.004, 0.388]);
			for (let i = 0; i < 4; i++)
				h.moved(
					() => {
						for (let j = -4; j <= 4; j++) {
							box("gold", [j * 0.037, 0.043, 0.184], [0.024, 0.002, 0.002]);
							box("gold", [j * 0.037, 0.043, 0.167], [0.003, 0.002, 0.018]);
							box(
								"paper",
								[j * 0.037, 0.043, 0.165 + (j % 2) * 0.005],
								[0.014, 0.002, 0.003],
							);
						}
					},
					([x, y, z]) => [
						x * Math.cos((i * Math.PI) / 2) - z * Math.sin((i * Math.PI) / 2),
						y,
						z * Math.cos((i * Math.PI) / 2) + x * Math.sin((i * Math.PI) / 2),
					],
				);
			turned(
				"gold",
				[0, 0, 0],
				[
					[0, 0.042],
					[0.15, 0.042],
					[0.15, 0.054],
					[0, 0.054],
				],
				48,
			);
			turned(
				trim,
				[0, 0, 0],
				[
					[0, 0.054],
					[0.145, 0.054],
					[0.145, 0.057],
					[0, 0.057],
				],
				48,
			);
			const at = (a: number, r: number): [number, number, number] => {
				const [x, z] = polar(a + (angle * circle) / 360, r);
				return [x, 0.058, z];
			};
			for (let i = 0; i < 48; i++)
				rod(
					i % 4 ? "brass" : "paper",
					at((i * circle) / 48, i % 4 ? 0.13 : 0.107),
					at((i * circle) / 48, 0.142),
					i % 4 ? 0.002 : 0.004,
				);
			const stars = [
				[0.59, 0.099],
				[0.78, 0.068],
				[1.17, 0.044],
				[1.52, 0.019],
				[3.42, 0.033],
				[4.27, 0.077],
				[5.05, 0.07],
			].map(([a, r]) => at(a!, r!));
			for (const [i, p] of stars.entries()) {
				if (i) rod("gold", stars[i - 1]!, p, 0.003);
				bead("paper", p, 0.005);
			}
			rod("brass", stars[3]!, stars[6]!, 0.003);
		} else if (kind === "suzuribako") {
			box("lacquer", [0, 0.008, 0], [0.297, 0.016, 0.216]);
			for (const s of bothSides) {
				box(trim, [s * 0.145, 0.022, 0], [0.008, 0.044, 0.216]);
				box(trim, [0, 0.022, 0.104 * s], [0.287, 0.044, 0.008]);
				box("gold", [0, 0.044, 0.104 * s], [0.284, 0.002, 0.006]);
			}
			box("lacquer", [-0.058, 0.032, -0.033], [0.135, 0.033, 0.112]);
			box("iron", [-0.058, 0.049, -0.045], [0.115, 0.004, 0.073]);
			box("ink", [-0.062, 0.052, -0.073], [0.105, 0.003, 0.022]);
			rod("bamboo", [-0.109, 0.03, 0.069], [0.082, 0.03, 0.069], 0.012);
			rod("ink", [0.082, 0.03, 0.069], [0.127, 0.03, 0.069], 0.016, 0.001);
			for (const x of [-0.083, 0.063])
				box("gold", [x, 0.02, 0.069], [0.012, 0.01, 0.046]);
			turned(
				"green-glaze",
				[0.089, 0.016, -0.035],
				[
					[0, 0],
					[0.022, 0],
					[0.037, 0.017],
					[0.03, 0.042],
					[0.012, 0.048],
					[0.009, 0.048],
					[0.01, 0.043],
					[0, 0.043],
				],
			);
			rod(
				"green-glaze",
				[0.061, 0.042, -0.035],
				[0.042, 0.071, -0.035],
				0.012,
				0.008,
			);
		} else if (kind === "todai") {
			turned(
				"lacquer",
				[0, 0, 0],
				[
					[0, 0],
					[0.164, 0],
					[0.16, 0.026],
					[0.061, 0.042],
					[0.035, 0.094],
					[0.02, 0.138],
					[0.02, 0.737],
					[0.057, 0.787],
					[0.135, 0.803],
					[0.142, 0.826],
					[0, 0.826],
				],
			);
			for (const y of [0.135, 0.723])
				rod("brass", [0, y, 0], [0, y + 0.022, 0], 0.053);
			turned(
				"stoneware",
				[0, 0.826, 0],
				[
					[0, 0],
					[0.045, 0],
					[0.104, 0.034],
					[0.104, 0.04],
					[0.097, 0.04],
					[0.04, 0.009],
					[0, 0.009],
				],
			);
			rod("ink", [0, 0.846, 0], [0.087, 0.875, 0], 0.006);
			turned(
				"lit-amber",
				[0.087, 0.875, 0],
				[
					[0, 0],
					[0.013, 0.016],
					[0.011, 0.027],
					[0, 0.065],
				],
				12,
			);
		} else {
			box("walnut", [0, 0.118, 0], [1.78, 0.09, 0.285]);
			for (const s of bothSides) {
				box("lacquer", [s * 0.793, 0.044, 0], [0.064, 0.088, 0.222]);
				box(trim, [s * 0.831, 0.12, 0], [0.106, 0.094, 0.289]);
				box("beech", [s * 0.766, 0.191, 0], [0.018, 0.06, 0.28]);
			}
			for (let i = 0; i < 13; i++) {
				const x = (i - 6) * 0.082,
					z = (i - 6) * 0.02;
				for (const s of bothSides) {
					rod(
						"porcelain",
						[x + s * 0.023, 0.164, z],
						[x, 0.231, z],
						0.013,
						0.01,
					);
					rod("lace", [x, 0.231, z], [s * 0.766, 0.221, z], 0.0024, 0.0024, 5);
					rod(
						"lace",
						[s * 0.766, 0.221, z],
						[s * 0.874, 0.138, z],
						0.0024,
						0.0024,
						5,
					);
				}
			}
		}
		return finish();
	},
});
