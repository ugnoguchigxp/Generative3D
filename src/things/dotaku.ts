import { bothSides, carried, workshop } from "./kit/japan";
import type { Flat } from "../algorithms/solid";
import { thing } from "./kit/thing";

/** A flanged bronze bell. Raised bands follow the elliptical body on both sides. */
export const dotaku = thing({
	means:
		"A patinated Yayoi bronze bell with a crown loop, fins and a crossed lattice relief",
	values: {},
	make() {
		const { h, face, rod, turned, finish } = workshop();
		h.moved(
			() => {
				turned(
					"slate-green",
					[0, 0, 0],
					[
						[0.149, 0],
						[0.161, 0],
						[0.119, 0.308],
						[0.109, 0.332],
						[0, 0.332],
						[0, 0.321],
						[0.1, 0.321],
						[0.109, 0.308],
						[0.149, 0],
					],
					32,
				);
				for (const y of [0.017, 0.058, 0.174, 0.295, 0.31]) {
					const r = 0.161 - y * 0.136;
					turned(
						"brass",
						[0, y, 0],
						[
							[r - 0.003, 0],
							[r + 0.003, 0],
							[r + 0.002, 0.008],
							[r - 0.003, 0.008],
						],
						32,
					);
				}
				for (const s of bothSides) {
					face(
						"slate-green",
						[
							[s * 0.153, 0],
							[s * 0.18, 0],
							[s * 0.141, 0.322],
							[s * 0.099, 0.342],
							[s * 0.098, 0.308],
						],
						-0.007,
						0.014,
					);
					for (const t of [-0.031, 0.031])
						rod("brass", [t, 0.027, 0.157 * s], [t, 0.305, 0.117 * s], 0.007);
					for (const y of [0.079, 0.195]) {
						for (const u of bothSides) {
							const p = (i: number): [number, number, number] => {
								const x = u * (0.046 + 0.015 * i),
									v = y + (i % 2 ? 0.077 : 0);
								return [x, v, s * Math.sqrt((0.161 - v * 0.136) ** 2 - x * x)];
							};
							for (let i = 0; i < 3; i++) rod("brass", p(i), p(i + 1), 0.005);
						}
					}
				}
			},
			([x, y, z]) => [x, y, 0.615 * z],
		);
		const arc = (r: number): Flat[] =>
			Array.from({ length: 23 }, (_, i) => [
				r * Math.cos((i * Math.PI) / 22),
				0.32 + r * Math.sin((i * Math.PI) / 22),
			]);
		face("slate-green", [...arc(0.135), ...arc(0.062).reverse()], -0.015, 0.03);
		for (const s of bothSides)
			for (let i = 0; i < 16; i++) {
				const p = (k: number): [number, number, number] => {
					const a = (k * Math.PI) / 16,
						r = k % 2 ? 0.079 : 0.124;
					return [r * Math.cos(a), 0.323 + r * Math.sin(a), s * 0.015];
				};
				rod("brass", p(i), p(i + 1), 0.005);
			}
		return carried(finish(), 0.12);
	},
});
