import {
	block,
	line,
	meshOf,
	post,
	rounds,
	solid,
	type Solid,
	spun,
	swept,
} from "../algorithms/solid";
import { about, add, type V } from "../algorithms/vector";
import { thing } from "./kit/thing";

/** How much of the tube is behind what it turns on, and how near its end comes to the floor. */
const BEHIND = 0.44;
const CLEAR = 0.3;
const TAU = Math.PI * 2;

export const telescope = thing({
	means:
		"A telescope with lenses, as astronomers and sailors had it for two hundred years: a long tube with rings of brass on a stand, which is tilted to the sky",
	values: {
		long: {
			means: "how long its tube is",
			usual: 1.8,
			least: 0.7,
			most: 4.2,
		},
		thick: {
			means: "how thick its tube is",
			usual: 0.1,
			least: 0.05,
			most: 0.2,
		},
		up: {
			means: "how high over the floor it turns",
			usual: 1.35,
			least: 0.6,
			most: 2.2,
		},
		tilt: {
			means:
				"how far its front is up, in degrees; no further than its other end is free",
			usual: 32,
			least: 0,
			most: 75,
		},
		stands: {
			means: "what it stands on: three legs, or a post on a cross",
			usual: "tripod",
			of: ["tripod", "post"],
		},
		stuff: {
			means: "what its tube is of",
			usual: "walnut",
			of: ["walnut", "brass", "leather", "white-metal"],
		},
		wood: {
			means: "what wood its stand is of",
			usual: "oak",
			of: ["oak", "walnut", "beech"],
		},
	},
	make({ long, thick, up, tilt, stands, stuff, wood }) {
		const [tube, rings, glass, stand, fork] = [
			solid(),
			solid(),
			solid(),
			solid(),
			solid(),
		];
		const r = thick / 2;
		const [back, front] = [-long * BEHIND, long * (1 - BEHIND)];
		const most = Math.asin(Math.min(1, (up - CLEAR) / (-back + 0.12)));
		const lean = Math.min((tilt * Math.PI) / 180, most);
		/** Made along +y from its eyepiece on, and then laid along +z. */
		const round = (
			out: Solid,
			rows: readonly (readonly [number, number, number?])[],
			sides = 20,
		) => {
			const first = out.position.length / 3;
			spun(out, rounds(rows, 2), sides);
			for (let i = first; i < out.position.length / 3; i++)
				for (const list of [out.position, out.normal]) {
					const own: V = [list[i * 3]!, list[i * 3 + 1]!, list[i * 3 + 2]!];
					const laid = about([1, 0, 0], Math.PI / 2 - lean, own);
					const at = list === out.position ? add(laid, [0, up, 0]) : laid;
					for (let k = 0; k < 3; k++) list[i * 3 + k] = at[k]!;
				}
		};
		round(tube, [
			[0, back],
			[r * 0.9, back, 0.002],
			[r, back + 0.03],
			[r, front, 0.001],
			[r * 0.86, front, 0.001],
			[r * 0.86, front - 0.05],
			[0, front - 0.05],
		]);
		for (const y of [back + 0.02, -0.07, 0.07, front * 0.56, front - 0.07])
			round(rings, [
				[r - 0.001, y - 0.013],
				[r + 0.004, y - 0.012, 0.002],
				[r + 0.004, y + 0.012, 0.002],
				[r - 0.001, y + 0.013],
			]);
		// What one looks into, drawn out of its end.
		round(
			rings,
			[
				[0, back - 0.115],
				[r * 0.36, back - 0.115, 0.002],
				[r * 0.36, back - 0.095, 0.002],
				[r * 0.24, back - 0.085, 0.002],
				[r * 0.24, back - 0.03, 0.002],
				[r * 0.5, back - 0.026, 0.002],
				[r * 0.5, back + 0.002],
			],
			16,
		);
		round(glass, [
			[0, front - 0.03],
			[r * 0.88, front - 0.03],
			[r * 0.88, front - 0.026],
			[0, front - 0.02],
		]);
		const head = up - r - 0.055;
		const arm = r + 0.018;
		for (const s of [-1, 1])
			block(
				fork,
				[s * arm - 0.007, head - 0.002, -0.022],
				[s * arm + 0.007, up + 0.03, 0.022],
				0.003,
			);
		block(
			fork,
			[-arm - 0.007, head - 0.014, -0.026],
			[arm + 0.007, head, 0.026],
			0.003,
		);
		post(fork, [-arm - 0.02, up, 0], [arm + 0.02, up, 0], [0.014, 0.014], {
			sides: 10,
			bevel: 0.002,
		});
		if (stands === "tripod") {
			const far = Math.min(0.55, up * 0.42);
			for (const k of [0, 1, 2]) {
				const turn = (k / 3) * TAU + Math.PI / 6;
				const way = [Math.cos(turn), Math.sin(turn)] as const;
				const [a, b]: [V, V] = [
					[way[0] * 0.035, head - 0.012, way[1] * 0.035],
					[way[0] * far, 0.012, way[1] * far],
				];
				swept(stand, line([a, b]), [() => 0.03, () => 0.036], {
					rows: 2,
					sides: 6,
				});
				post(stand, [b[0], 0, b[2]], [b[0], 0.03, b[2]], [0.018, 0.03], {
					sides: 6,
					bevel: 0.001,
				});
			}
			post(stand, [0, head - 0.07, 0], [0, head - 0.012, 0], [0.09, 0.11], {
				sides: 12,
				bevel: 0.003,
			});
		} else {
			post(stand, [0, 0.03, 0], [0, head - 0.012, 0], [0.1, 0.075], {
				sides: 12,
				bevel: 0.004,
			});
			const far = Math.min(0.5, up * 0.36);
			for (const [x, z] of [
				[1, 0],
				[0, 1],
			] as const) {
				block(
					stand,
					[-x * far - z * 0.04, 0, -z * far - x * 0.04],
					[x * far + z * 0.04, 0.06 + 0.001 * x, z * far + x * 0.04],
					0.004,
				);
				for (const s of [-1, 1])
					swept(
						stand,
						line([
							[s * x * far * 0.82, 0.05, s * z * far * 0.82],
							[s * x * 0.03, Math.min(head * 0.5, 0.5), s * z * 0.03],
						]),
						[() => 0.034, () => 0.034],
						{ rows: 2, sides: 6 },
					);
			}
		}
		return {
			parts: [
				{ name: "tube", stuff, shape: meshOf(tube), on: "tube" },
				{ name: "rings", stuff: "brass", shape: meshOf(rings), on: "tube" },
				{ name: "glass", stuff: "lens", shape: meshOf(glass), on: "tube" },
				{ name: "stand", stuff: wood, shape: meshOf(stand) },
				{ name: "fork", stuff: "brass", shape: meshOf(fork) },
			],
			joints: [
				{
					name: "tube",
					at: [0, up, 0],
					turns: { about: [-1, 0, 0], most: Math.max(0.02, most - lean) },
				},
			],
		};
	},
});
