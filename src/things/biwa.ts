import { carried, workshop, bothSides } from "./kit/japan";
import { thing } from "./kit/thing";
export const biwa = thing({
	means:
		"A four-string court lute with a pear-shaped resonator, raised frets and bent pegbox",
	values: {},
	make() {
		const { h, box, rod, turned, finish } = workshop();
		const profile = [
			[0, 0],
			[0.11, 0.015],
			[0.166, 0.068],
			[0.19, 0.169],
			[0.177, 0.262],
			[0.122, 0.382],
			[0.06, 0.49],
			[0.029, 0.555],
			[0.026, 0.772],
			[0, 0.773],
		] as const;
		h.moved(
			() => turned("walnut", [0, 0, 0], profile, 30),
			([x, y, z]) => [x, y, Math.min(z * 0.69, 0.007)],
		);
		h.moved(
			() => turned("beech", [0, 0, 0], profile, 30),
			([x, y, z]) => [x, y, 0.009 + z * 0.055],
		);
		box("lacquer", [0, 0.159, 0.029], [0.153, 0.048, 0.023]);
		box("lacquer", [0, 0.636, 0.019], [0.062, 0.266, 0.021]);
		for (let i = 0; i < 4; i++) {
			const y = 0.491 + i * 0.062;
			box("bamboo", [0, y, 0.04], [0.092 - i * 0.008, 0.009, 0.028]);
			const x = (i - 1.5) * 0.014;
			rod("lace", [x * 1.45, 0.164, 0.049], [x, 0.756, 0.057], 0.002);
			rod("lace", [x, 0.756, 0.057], [x, 0.79, -0.063 - i * 0.037], 0.002);
		}
		for (const s of bothSides) {
			for (let i = 0; i < 6; i++) {
				const pt = (j: number): [number, number, number] => [
					s * (0.082 + 0.009 * j),
					0.273 + 0.027 * Math.sin((j * Math.PI) / 6),
					0.021,
				];
				rod("lacquer", pt(i), pt(i + 1), 0.009);
			}
		}
		rod("walnut", [0, 0.755, 0], [0, 0.823, -0.205], 0.057, 0.05, 8);
		for (let i = 0; i < 4; i++) {
			const z = -0.061 - i * 0.038,
				y = 0.755 - z * 0.33;
			rod("lacquer", [0, y, z], [i % 2 ? 0.092 : -0.092, y, z], 0.011, 0.032);
		}
		return carried(finish(), 0.113, -0.19);
	},
});
