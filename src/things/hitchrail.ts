import { block, meshOf, post, solid } from "../algorithms/solid";
import { thing } from "./kit/thing";
import { grains, woods } from "./kit/woods";

export const hitchrail = thing({
	means:
		"A rail on posts that horses are tied to, as before a house in a frontier town",
	values: {
		wide: { means: "how long the rail is", usual: 2.5, least: 1.2, most: 5 },
		high: {
			means: "how high the rail is",
			usual: 1.05,
			least: 0.7,
			most: 1.3,
		},
		thick: {
			means: "how thick the rail and its posts are",
			usual: 0.11,
			least: 0.07,
			most: 0.16,
		},
		rings: {
			means: "how many iron rings hang from it for the reins",
			usual: 2,
			least: 0,
			most: 6,
			whole: true,
		},
		wood: { means: "what wood it is of", usual: "oak", of: woods },
	},
	make({ wide, high, thick, rings, wood }) {
		const [posts, rail, iron] = [solid(), solid(), solid()];
		const half = wide / 2 - thick * 1.4;
		// (A long one has a post in its middle too.)
		const many = wide > 3.2 ? 3 : 2;
		for (let k = 0; k < many; k++) {
			const x = -half + (2 * half * k) / (many - 1);
			post(posts, [x, 0, 0], [x, high, 0], [thick * 1.15, thick], {
				sides: 8,
				bevel: 0.01,
			});
		}
		const lies = high - thick * 0.8;
		post(
			rail,
			[-wide / 2, lies, thick * 0.6],
			[wide / 2, lies + 0.012, thick * 0.6],
			[thick * 0.95, thick * 0.85],
			{ sides: 8, bevel: 0.008 },
		);
		for (let k = 0; k < rings; k++) {
			const x = half * ((2 * (k + 1)) / (rings + 1) - 1);
			const z = thick * 1.05;
			const [r, t] = [0.045, 0.009];
			block(
				iron,
				[x - 0.012, lies - 0.02, z],
				[x + 0.012, lies + 0.02, z + 0.02],
				0,
			);
			const top = lies - 0.005;
			// (Eight straight pieces: nobody comes near enough to see that it is not round.)
			for (let i = 0; i < 8; i++) {
				const at = (n: number) => {
					const turn = (n / 8) * 2 * Math.PI;
					return [
						x + r * Math.sin(turn),
						top - r + r * Math.cos(turn),
						z + 0.012,
					] as const;
				};
				post(iron, at(i), at(i + 1), [t, t], { sides: 4, bevel: 0 });
			}
		}
		return {
			parts: [
				{ name: "posts", stuff: grains[wood].up, shape: meshOf(posts) },
				{ name: "rail", stuff: wood, shape: meshOf(rail) },
				...(rings
					? [{ name: "rings", stuff: "iron" as const, shape: meshOf(iron) }]
					: []),
			],
		};
	},
});
