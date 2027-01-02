import { block, meshOf, plate, solid } from "../algorithms/solid";
import { thing } from "./kit/thing";
import { grains, woods } from "./kit/woods";

export const trough = thing({
	means: "A long trough of boards that horses drink from, with water in it",
	values: {
		wide: { means: "how long it is", usual: 1.8, least: 0.8, most: 3 },
		deep: {
			means: "how far it is from its front to its back, at its brim",
			usual: 0.56,
			least: 0.36,
			most: 0.8,
		},
		high: { means: "how high it is", usual: 0.52, least: 0.35, most: 0.75 },
		full: {
			means: "how full of water it is: 0 is empty, 1 up to its brim",
			usual: 0.78,
			least: 0,
			most: 1,
		},
		wood: { means: "what wood it is of", usual: "oak", of: woods },
	},
	make({ wide, deep, high, full, wood }) {
		const [boards, ends, water] = [solid(), solid(), solid()];
		const [half, t] = [wide / 2, 0.035];
		const foot = high * 0.2;
		// (Its ends stand out over its sides.)
		const brim = high - 0.02;
		/** How far its sides are out at a height: they lean. */
		const at = (up: number) =>
			(deep / 2) * (0.7 + (0.3 * (up - foot)) / (brim - foot));
		for (const side of [-1, 1])
			plate(
				boards,
				[
					[side * at(foot), foot],
					[side * at(brim), brim],
					[side * (at(brim) - t), brim],
					[side * (at(foot) - t), foot],
				],
				"x",
				[-half + 0.02, half - 0.02],
			);
		block(
			boards,
			[-half + 0.02, foot, -at(foot) + t * 0.5],
			[half - 0.02, foot + t, at(foot) - t * 0.5],
			0,
		);
		// Its two ends go down to the ground: it stands on those.
		for (const side of [-1, 1]) {
			const x = side * (half - 0.08);
			plate(
				ends,
				[
					[-at(foot) - 0.05, 0],
					[at(foot) + 0.05, 0],
					[at(brim) + 0.035, high],
					[-at(brim) - 0.035, high],
				],
				"x",
				[x - 0.025, x + 0.025],
			);
		}
		const level = foot + t + (brim - foot - t - 0.02) * full;
		if (full > 0.02)
			block(
				water,
				[-half + 0.1, level - 0.01, -at(level) + t],
				[half - 0.1, level, at(level) - t],
				0,
				["-x", "+x", "-y", "-z", "+z"],
			);
		return {
			parts: [
				{ name: "boards", stuff: wood, shape: meshOf(boards) },
				{ name: "ends", stuff: grains[wood].up, shape: meshOf(ends) },
				...(full > 0.02
					? [{ name: "water", stuff: "water" as const, shape: meshOf(water) }]
					: []),
			],
		};
	},
});
