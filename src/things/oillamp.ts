import { line, meshOf, rounds, solid, spun, swept } from "../algorithms/solid";
import { thing } from "./kit/thing";

export const oillamp = thing({
	means:
		"A small lamp that burns oil: a dish with a lip on which its wick lies, on a low foot or on a stem with a saucer",
	values: {
		high: {
			means: "how high it is without its flame",
			usual: 0.15,
			least: 0.05,
			most: 0.32,
		},
		wide: {
			means: "how wide its dish is",
			usual: 0.11,
			least: 0.07,
			most: 0.17,
		},
		stands: {
			means: "what is under the dish: a low foot, or a stem on a saucer",
			usual: "stem",
			of: ["stem", "foot"],
		},
		stuff: {
			means: "what it is of",
			usual: "celadon",
			of: ["celadon", "terracotta", "stoneware", "brass", "iron"],
		},
	},
	make({ high, wide, stands, stuff }) {
		const [body, oil, wick, fire] = [solid(), solid(), solid(), solid()];
		const r = wide / 2;
		const dish = Math.min(r * 0.62, high * 0.6);
		const low = high - dish;
		const stem = stands === "stem" && low > 0.03;
		const foot = stem ? r * 0.92 : r * 0.55;
		spun(
			body,
			rounds([
				[0, 0],
				[foot, 0, 0.001],
				[foot, 0.004, 0.0015],
				...((stem
					? [
							[foot * 0.3, 0.007, 0.004],
							[0.009, 0.018, 0.006],
							[0.008, low * 0.86, 0.006],
							[r * 0.36, low + 0.001, 0.003],
						]
					: [[r * 0.42, low + 0.001, 0.003]]) as [number, number, number][]),
				[r * 0.8, low + dish * 0.42, 0.006],
				[r, high - 0.001, 0.0008],
				[r - 0.003, high, 0.0008],
				[r * 0.72, low + dish * 0.46, 0.006],
				[0, low + 0.006],
			]),
			26,
		);
		const level = low + dish * 0.66;
		spun(
			oil,
			[
				[r * 0.76, level - 0.002, 1, 0],
				[r * 0.76, level, 0, 1],
				[0, level, 0, 1],
			],
			18,
		);
		// (Its wick leans on the front of the dish.)
		swept(
			wick,
			line([
				[0, level + 0.001, r * 0.2],
				[0, level + 0.004, r * 0.62],
				[0, high + 0.0005 - 0.0023, r * 0.94],
			]),
			[() => 0.0042, () => 0.0042],
			{ rows: 6, sides: 6 },
		);
		const tip = [0, high - 0.001, r * 0.95] as const;
		spun(
			fire,
			rounds([
				[0, 0],
				[0.0055, 0.008, 0.004],
				[0.0048, 0.017, 0.006],
				[0, 0.036],
			]),
			10,
		);
		for (let i = 0; i < fire.position.length; i += 3) {
			fire.position[i + 1]! += tip[1];
			fire.position[i + 2]! += tip[2];
		}
		return {
			parts: [
				{ name: "body", stuff, shape: meshOf(body) },
				{ name: "oil", stuff: "amber", shape: meshOf(oil) },
				{ name: "wick", stuff: "linen", shape: meshOf(wick) },
			],
			seconds: [
				{ name: "flame", stuff: "glow", shape: meshOf(fire), from: tip },
			],
		};
	},
});
