import {
	block,
	line,
	meshOf,
	post,
	rounds,
	solid,
	spun,
	swept,
} from "../algorithms/solid";
import type { V } from "../algorithms/vector";
import { laid } from "./kit/ironwork";
import { thing } from "./kit/thing";

export const minelamp = thing({
	means:
		"An oil lamp of tin as men carried into a tunnel of the 1880s: four panes under a hood with a chimney, and a ring to hold it by",
	values: {
		high: {
			means: "how high it is, with its ring up",
			usual: 0.34,
			least: 0.22,
			most: 0.5,
		},
		stuff: {
			means: "what it is of",
			usual: "lead",
			of: ["lead", "brass", "black-steel"],
		},
		lit: {
			means: "whether it burns",
			usual: "burning",
			of: ["burning", "out"],
		},
	},
	make({ high, stuff, lit }) {
		const k = high / 0.34;
		const [frame, panes, flame, wick] = [solid(), solid(), solid(), solid()];
		const r = 0.055 * k;
		const [low, top] = [0.052 * k, 0.178 * k];
		// Its oil is in the box below.
		block(
			frame,
			[-r * 1.12, 0, -r * 1.12],
			[r * 1.12, 0.012 * k, r * 1.12],
			0.002 * k,
		);
		block(frame, [-r, 0.01 * k, -r], [r, low, r], 0.004 * k);
		block(
			frame,
			[-r * 1.14, top, -r * 1.14],
			[r * 1.14, top + 0.009 * k, r * 1.14],
			0.002 * k,
		);
		for (const x of [-1, 1])
			for (const z of [-1, 1])
				block(
					frame,
					[x * r, low - 0.002, z * r],
					[x * (r - 0.008 * k), top + 0.002, z * (r - 0.008 * k)],
					0.0008,
				);
		// (Wires before the glass.)
		for (const s of [-1, 1])
			for (const t of [0.36, 0.68]) {
				const y = low + (top - low) * t;
				for (const [a, b] of [
					[
						[-r, y, s * r],
						[r, y, s * r],
					],
					[
						[s * r, y, -r],
						[s * r, y, r],
					],
				] as [V, V][])
					post(frame, a, b, [0.0028 * k, 0.0028 * k], { sides: 5, bevel: 0 });
			}
		const inner = r - 0.004 * k;
		for (const s of [-1, 1]) {
			block(
				panes,
				[-inner, low, s * inner - 0.0007],
				[inner, top, s * inner + 0.0007],
				0,
			);
			block(
				panes,
				[s * inner - 0.0007, low, -inner],
				[s * inner + 0.0007, top, inner],
				0,
			);
		}
		// The hood goes up to a chimney with a cap on it.
		spun(
			frame,
			rounds(
				[
					[r * 1.3, top + 0.008 * k],
					[r * 1.3, top + 0.011 * k],
					[r * 0.5, top + 0.047 * k, 0.012 * k],
					[r * 0.46, top + 0.074 * k],
					[r * 0.74, top + 0.078 * k, 0.002 * k],
					[r * 0.74, top + 0.082 * k, 0.002 * k],
					[0.001, top + 0.099 * k],
				],
				2,
			),
			20,
		);
		const ring = 0.034 * k;
		const thick = 0.0052 * k;
		const middle = high - ring - thick / 2;
		const loop = solid();
		swept(
			loop,
			line(
				Array.from({ length: 17 }, (_, i): V => {
					const a = (i / 16) * 2 * Math.PI - Math.PI / 2;
					return [Math.cos(a) * ring, middle + Math.sin(a) * ring, 0];
				}),
			),
			[thick, thick],
			{ up: [0, 0, 1], rows: 18, sides: 6 },
		);
		// (Its highest corner is as high as was asked.)
		const reach = loop.position.reduce(
			(most, v, i) => (i % 3 === 1 ? Math.max(most, v) : most),
			0,
		);
		laid(frame, loop, [0, high - reach, 0]);
		post(
			frame,
			[0, top + 0.095 * k, 0],
			[0, middle - ring + thick, 0],
			[0.012 * k, 0.012 * k],
			{ sides: 8, bevel: 0 },
		);
		post(wick, [0, low, 0], [0, low + 0.02 * k, 0], [0.018 * k, 0.011 * k], {
			sides: 12,
			bevel: 0.001,
		});
		if (lit === "burning")
			spun(
				flame,
				rounds(
					[
						[0.001, low + 0.018 * k],
						[0.0095 * k, low + 0.032 * k, 0.006 * k],
						[0.0068 * k, low + 0.05 * k, 0.01 * k],
						[0.0006, low + 0.076 * k],
					],
					3,
				),
				12,
			);
		return {
			parts: [
				{ name: "frame", stuff, shape: meshOf(frame) },
				{ name: "panes", stuff: "clear", shape: meshOf(panes) },
				{ name: "burner", stuff: "brass", shape: meshOf(wick) },
				...(lit === "burning"
					? [{ name: "flame", stuff: "glow" as const, shape: meshOf(flame) }]
					: []),
			],
			grips: {
				one: {
					palm: [0, high - thick / 2, 0],
					into: [0, -1, 0],
					along: [0, 0, 1],
					about: thick,
					hangs: true,
				},
			},
		};
	},
});
