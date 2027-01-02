import { workshop, bothSides } from "./kit/japan";
import { thing } from "./kit/thing";

/** Layer the eyes, eyebrows and lip line onto an asymmetric section of the carved shell. */
export const nohmask = thing({
	means:
		"A pale carved young woman's Noh mask, with painted hair and brows, tied to the head",
	values: {},
	make() {
		const { h, rod, face, turned, finish } = workshop();
		h.moved(
			() =>
				turned(
					"stoneware",
					[0, 0, 0],
					[
						[0, -0.112],
						[0.032, -0.105],
						[0.06, -0.079],
						[0.079, -0.037],
						[0.086, 0.009],
						[0.084, 0.056],
						[0.066, 0.091],
						[0.036, 0.11],
						[0, 0.114],
					],
					36,
				),
			([x, y, z]) => [x, y, z * 0.71 + 0.005],
		);
		for (const s of bothSides) {
			h.moved(
				() =>
					face(
						"lacquer",
						[
							[s * 0.015, 0.011],
							[s * 0.029, 0.018],
							[s * 0.051, 0.014],
							[s * 0.038, 0.008],
							[s * 0.023, 0.008],
						],
						0,
						0.0025,
					),
				([x, y, z]) => [
					x,
					y,
					z + 0.005 + 0.71 * Math.sqrt(0.0875 ** 2 - x ** 2),
				],
			);
			rod(
				"ink",
				[s * 0.023, 0.053, 0.063],
				[s * 0.041, 0.055, 0.057],
				0.008,
				0.01,
			);
			for (let i = 0; i < 3; i++)
				rod(
					"lacquer",
					[s * (0.056 + i * 0.005), 0.084, 0.033],
					[s * (0.076 + i * 0.004), 0.021, 0.029],
					0.004,
					0.002,
				);
			rod("lace", [s * 0.081, 0.013, 0], [s * 0.09, 0.016, -0.104], 0.005);
			rod("lace", [s * 0.09, 0.016, -0.104], [0, 0.016, -0.15], 0.005);
		}
		h.moved(
			() =>
				turned(
					"porcelain",
					[0, 0, 0],
					[
						[0, -0.026],
						[0.013, -0.02],
						[0.009, -0.003],
						[0.006, 0.028],
						[0, 0.034],
					],
					16,
				),
			([x, y, z]) => [x, y - 0.002, 0.061 + z * 1.34],
		);
		for (const s of bothSides)
			rod(
				"lacquer",
				[s * 0.004, -0.021, 0.074],
				[s * 0.009, -0.02, 0.071],
				0.0028,
			);
		face(
			"lacquer-red",
			[
				[-0.02, -0.048],
				[-0.007, -0.044],
				[0, -0.046],
				[0.007, -0.044],
				[0.02, -0.048],
				[0.01, -0.056],
				[0, -0.058],
				[-0.01, -0.056],
			],
			0.056,
			0.002,
		);
		rod("ink", [-0.014, -0.049, 0.059], [0.014, -0.049, 0.059], 0.0018);
		h.moved(
			() =>
				turned(
					"lacquer",
					[0, 0, 0],
					[
						[0, 0.079],
						[0.078, 0.082],
						[0.07, 0.094],
						[0.042, 0.112],
						[0, 0.119],
					],
					28,
				),
			([x, y, z]) => [x, y, z * 0.74 + 0.005],
		);
		return finish();
	},
});
