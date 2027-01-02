import { scoopPoint, whiskTip } from "../algorithms/japan-tools";
import { bothSides, colour, grasp, workshop, circle } from "./kit/japan";
import { thing } from "./kit/thing";

export const saho = thing({
	means:
		"A hand implement for court, shrine or tea ceremony: shaku, gohei, handled censer, tea whisk, scoop, dipper, rosary or plectrum",
	values: {
		kind: {
			means: "implement held in one hand",
			usual: "shaku",
			of: [
				"shaku",
				"gohei",
				"egoro",
				"chasen",
				"chashaku",
				"hishaku",
				"juzu",
				"bachi",
			],
		},
		trim: colour,
		length: {
			means: "length of baton, wand or handle in metres",
			least: 0.28,
			most: 0.67,
			usual: 0.42,
		},
	},
	make({ kind, trim, length: L }) {
		const { box, rod, bead, face, turned, finish } = workshop();
		if (kind === "shaku") {
			face(
				"beech",
				[
					[-0.017, 0],
					[0.017, 0],
					[0.029, L - 0.014],
					[0.025, L],
					[-0.025, L],
					[-0.029, L - 0.014],
				],
				-0.006,
				0.012,
			);
			for (const s of bothSides)
				rod(
					"bamboo",
					[s * 0.015, 0.007, 0.006],
					[s * 0.026, L - 0.008, 0.006],
					0.002,
				);
			return finish(grasp(0.071, 0.038));
		}
		if (kind === "gohei") {
			rod("beech", [0, 0, 0], [0, L, 0], 0.022);
			rod(trim, [0, L - 0.086, 0], [0, L - 0.061, 0], 0.026);
			for (const s of bothSides) {
				for (let i = 0; i < 4; i++) {
					const x = s * (0.012 + 0.035 * i),
						y = L - 0.027 - 0.05 * i;
					face(
						i % 2 ? "cotton" : "paper",
						[
							[x, y],
							[x + s * 0.059, y - 0.02],
							[x + s * 0.044, y - 0.074],
							[x - s * 0.014, y - 0.048],
						],
						i * 0.003,
					);
				}
				rod(
					"lace",
					[0, L - 0.03, 0.008],
					[s * 0.045, L - 0.204, 0.018],
					0.008,
					0.019,
				);
			}
			return finish(grasp(0.061, 0.022));
		}
		if (kind === "chasen") {
			turned(
				"bamboo",
				[0, 0, 0],
				[
					[0, 0],
					[0.012, 0],
					[0.013, 0.037],
					[0.016, 0.048],
					[0.015, 0.056],
					[0, 0.054],
				],
				16,
			);
			for (let i = 0; i < 3; i++)
				rod(
					"ink",
					[0, 0.0455 + i * 0.002, 0],
					[0, 0.047 + i * 0.002, 0],
					0.0326,
					0.0326,
					16,
				);
			for (let j = 0; j < 40; j++) {
				const a = (j * circle) / 40;
				const tip = (i: number): [number, number, number] => {
					const [r, y] = whiskTip(j, i / 5);
					return [r * Math.sin(a), y, r * Math.cos(a)];
				};
				for (let i = 0; i < 5; i++)
					rod("bamboo", tip(i), tip(i + 1), 0.0013, 0.0011, 4);
			}
			return finish(grasp(0.021, 0.024));
		}
		if (kind === "juzu") {
			for (let i = 0; i < 32; i++) {
				const a = (i * circle) / 32;
				bead(
					i % 8 ? trim : "beech",
					[0.061 * Math.sin(a), 0.104 * Math.cos(a), 0],
					i % 8 ? 0.0088 : 0.011,
				);
				rod(
					"lace",
					[0.061 * Math.sin(a), 0.104 * Math.cos(a), 0],
					[
						0.061 * Math.sin(a + circle / 32),
						0.104 * Math.cos(a + circle / 32),
						0,
					],
					0.002,
				);
			}
			for (const s of bothSides) {
				rod("gold", [0, -0.104, 0], [s * 0.014, -0.128, 0], 0.005);
				rod(
					"cotton",
					[s * 0.014, -0.128, 0],
					[s * 0.02, -0.184, 0],
					0.009,
					0.023,
				);
			}
			return finish(grasp(0.104, 0.022));
		}
		if (kind === "bachi") {
			face(
				"beech",
				[
					[-0.021, 0],
					[0.021, 0],
					[0.018, 0.09],
					[0.072, 0.207],
					[-0.072, 0.207],
					[-0.018, 0.09],
				],
				-0.005,
				0.01,
			);
			box("porcelain", [0, 0.202, 0], [0.145, 0.013, 0.011]);
			return finish(grasp(0.035, 0.039));
		}
		if (kind === "chashaku") {
			for (let i = 0; i < 20; i++)
				rod(
					"bamboo",
					scoopPoint(i),
					scoopPoint(i + 1),
					0.005 + i * 0.00029,
					0.0054 + i * 0.00029,
					6,
				);
			return finish({
				palm: [0.036, 0.003, 0],
				into: [0, -1, 0],
				about: 0.008,
			});
		}
		const censer = kind === "egoro",
			wood = censer ? "brass" : "bamboo";
		const r = censer ? 0.073 : 0.045;
		rod(wood, [0, 0.034, 0], [L, 0.034, 0], 0.017, 0.02);
		turned(
			wood,
			[0, 0, 0],
			[
				[0, 0],
				[r * 0.54, 0],
				[r * 0.55, 0.012],
				[r, 0.051],
				[r, 0.072],
				[r - 0.005, 0.072],
				[r - 0.005, 0.055],
				[r * 0.47, 0.021],
				[0, 0.021],
			],
		);
		if (censer) {
			rod("soil", [0, 0.042, 0], [0, 0.058, 0], r * 1.85, r * 1.89, 20);
			for (const s of bothSides)
				rod(
					"brass",
					[L - 0.045, 0.034, 0],
					[L + 0.032, 0.034, s * 0.037],
					0.012,
					0.018,
				);
		}
		return finish({
			palm: [L - 0.085, 0.043, 0],
			into: [0, -1, 0],
			about: 0.018,
		});
	},
});
