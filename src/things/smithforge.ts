import { block, plate, post, type Flat } from "../algorithms/solid";
import { heap } from "./kit/heap";
import { thing } from "./kit/thing";

/** A stone hearth and a leather bellows, with the nozzle at the height of the coals. */
export const smithforge = thing({
	means:
		"A smith's forge with a low stone hearth, a bed of coals and leather bellows with long wooden handles",
	values: {
		kind: {
			means: "parts to set out",
			usual: "both",
			of: ["both", "hearth", "bellows"],
		},
		fire: {
			means: "whether the coals are glowing",
			usual: "hot",
			of: ["hot", "cold"],
		},
	},
	make({ kind, fire }, chance) {
		const h = heap();
		const sides = 10;
		if (kind !== "bellows") {
			const stone = h.of("granite");
			block(stone, [-0.39, 0, -0.31], [0.39, 0.25, 0.31], 0.024);
			for (const s of [-1, 1]) {
				for (let i = -1; i <= 1; i++)
					block(
						stone,
						[i * 0.26 - 0.129, 0.245, s * 0.26 - 0.05],
						[i * 0.26 + 0.129, 0.36, s * 0.26 + 0.05],
						0.013,
					);
				block(
					stone,
					[s * 0.34 - 0.05, 0.247, -0.21],
					[s * 0.34 + 0.05, s < 0 ? 0.36 : 0.278, 0.21],
					0.012,
				);
			}
			for (let i = -3; i <= 3; i++)
				for (let j = -2; j <= 2; j++) {
					const t = chance();
					const x = i * 0.082 + (chance() - 0.5) * 0.018,
						z = j * 0.082;
					const coals = h.of(
						fire === "cold" || t < 0.48
							? "black-steel"
							: t < 0.78
								? "lit-red"
								: "lit-amber",
					);
					post(
						coals,
						[x, 0.24, z],
						[x + 0.018, 0.29 + chance() * 0.06, z + 0.015],
						[0.112, 0.073],
						{ sides: 5, bevel: 0 },
					);
				}
		}
		if (kind !== "hearth") {
			const wood = h.of("oak"),
				leather = h.of("brown-leather"),
				iron = h.of("iron");
			for (const z of [-0.108, 0.108])
				block(wood, [0.64, 0, z - 0.03], [0.99, 0.207, z + 0.03], 0.005);
			const outline = (scale: number): Flat[] => [
				[0.476, 0],
				...Array.from({ length: sides + 1 }, (_, i): Flat => {
					const a = Math.PI * 1.42 * (i / sides - 0.5);
					return [
						0.873 + 0.224 * scale * Math.cos(a),
						0.212 * scale * Math.sin(a),
					];
				}),
			];
			for (const y of [0.204, 0.384]) {
				plate(wood, outline(1), "y", [y, y + 0.026]);
				block(wood, [0.94, y - 0.004, -0.033], [1.42, y + 0.031, 0.033], 0.009);
			}
			// Concertina folds between the two paddles.
			for (let i = 0; i < 5; i++)
				plate(leather, outline(i % 2 ? 1.02 : 0.96), "y", [
					0.23 + i * 0.031,
					0.261 + i * 0.031,
				]);
			post(iron, [0.286, 0.31, 0], [0.61, 0.31, 0], [0.045, 0.144], {
				sides,
				bevel: 0.004,
			});
		}
		const [left, right] = h.reach(0);
		const middle = (left + right) / 2;
		const parts = h.parts().map(({ shape, ...part }) => ({
			...part,
			shape: {
				...shape,
				position: shape.position.map((v, i) => (i % 3 === 0 ? v - middle : v)),
			},
		}));
		return { parts };
	},
});
