import { bothSides, workshop } from "./kit/japan";
import { ringOf, sheet } from "./kit/heap";
import type { Flat } from "../algorithms/solid";
import { thing } from "./kit/thing";

export const ishibocho = thing({
	means:
		"A drilled, polished stone reaping knife with a loop of cord for the fingers",
	values: {},
	make() {
		const { h, rod, face, finish } = workshop();
		const rim: Flat[] = [
			[-0.09, -0.012],
			[-0.076, -0.028],
			[-0.03, -0.031],
			[0.04, -0.028],
			[0.087, -0.019],
			[0.091, 0.002],
			[0.068, 0.022],
			[0.025, 0.032],
			[-0.017, 0.035],
			[-0.058, 0.028],
			[-0.084, 0.014],
		];
		const holes = bothSides.map((s) => ringOf([s * 0.029, 0.009], 0.005, 10));
		for (const s of bothSides)
			sheet(h.of("river-stone"), [rim, ...holes], s * 0.006, s);
		for (const outline of [rim, ...holes])
			for (const [i, [x, y]] of outline.entries()) {
				const [u, v] = outline[(i + 1) % outline.length]!;
				const normal = [v - y, x - u] as const,
					len = Math.hypot(...normal);
				const box = h.of("river-stone"),
					k = box.position.length / 3;
				for (const z of [-0.006, 0.006])
					for (const p of [
						[x, y],
						[u, v],
					]) {
						box.position.push(...p, z);
						box.normal.push(normal[0] / len, normal[1] / len, 0);
					}
				box.index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
			}
		face(
			"steel",
			[
				[0.087, -0.019],
				[0.041, -0.028],
				[-0.03, -0.031],
				[-0.076, -0.028],
				[-0.062, -0.037],
				[0, -0.042],
				[0.068, -0.031],
			],
			-0.002,
			0.005,
		);
		for (const s of bothSides)
			rod("tan", [s * 0.029, 0.009, -0.01], [s * 0.029, 0.009, 0.022], 0.006);
		rod("tan", [-0.029, 0.009, -0.009], [0.029, 0.009, -0.009], 0.005);
		for (let i = 0; i < 12; i++) {
			const p = (k: number): [number, number, number] => [
				0.029 * Math.cos((k * Math.PI) / 12),
				0.009,
				0.022 + 0.019 * Math.sin((k * Math.PI) / 12),
			];
			rod("tan", p(i), p(i + 1), 0.006);
		}
		return finish({ palm: [0, 0.009, 0.044], into: [0, 0, -1], about: 0.02 });
	},
});
