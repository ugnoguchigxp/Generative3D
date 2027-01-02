import { fanLeaves } from "../algorithms/japan-tools";
import { plate, type Flat } from "../algorithms/solid";
import { colour, opening, workshop, grasp, bothSides } from "./kit/japan";
import { thing } from "./kit/thing";

export const hiogi = thing({
	means:
		"A court fan of overlapping cypress slats or a pleated paper fan, carried by its pivot",
	values: {
		kind: {
			means: "construction of the leaves",
			usual: "cypress",
			of: ["cypress", "paper"],
		},
		open: opening,
		trim: colour,
		leaves: {
			means: "number of leaves or ribs",
			least: 11,
			most: 27,
			whole: true,
			usual: 21,
		},
		long: {
			means: "length above the pivot",
			least: 0.24,
			most: 0.41,
			usual: 0.323,
		},
	},
	make({ kind, open, trim, leaves, long }) {
		const { h, dot, face, rod, finish } = workshop();
		const paper = kind === "paper";
		const list = fanLeaves(leaves, open, paper);
		const breadth = paper ? 0.002 : (long * 1.05) / leaves;
		for (const [i, { at }] of list.entries()) {
			const edge = i === 0 || i === leaves - 1;
			const stock = edge ? trim : i % 2 ? "bamboo" : "beech";
			const xy = (r: number, w = 0): Flat => {
				const [x, y] = at(r, w);
				return [x, y];
			};
			const z = at(0.15)[2];
			const foot = edge ? 0.008 : 0.005;
			face(
				stock,
				[
					xy(-0.028, -foot),
					xy(0.01, -foot),
					xy(long, -breadth),
					xy(long, breadth),
					xy(0.01, foot),
					xy(-0.028, foot),
				],
				z,
				0.0013,
			);
			if (paper && i > 0) {
				const previous = list[i - 1]!.at;
				const left = previous(long),
					right = at(long);
				const sides = [previous(0.41 * long), left, right, at(0.41 * long)];
				// The fold changes depth with radius, keeping each pleat planar.
				const corners = sides.map(([x, y]) => [x, y] as Flat);
				const theta = (list[i - 1]!.a + list[i]!.a) * 0.5;
				const slope =
					right[2] / (long * Math.sin((list[i]!.a - list[i - 1]!.a) * 0.5));
				h.moved(
					() =>
						plate(
							h.of(i % 2 ? "paper" : "cotton"),
							corners,
							"z",
							[-0.0006, 0.0006],
						),
					([x, y, t]) => [
						x,
						y,
						t + slope * (x * Math.cos(theta) - y * Math.sin(theta)),
					],
				);
				rod("gold", previous(long * 0.965), at(long * 0.965), 0.003);
			} else if (!paper) {
				const [x, y] = xy(long * 0.934);
				dot("gold", x, y, z + 0.0014, 0.004, 8);
				if (i > 0)
					rod(trim, list[i - 1]!.at(long * 0.88), at(long * 0.88), 0.0025);
				if (i % 3 === 1) {
					const [a, b] = xy(long * (0.68 + 0.078 * Math.cos(i * 1.43)));
					dot(trim, a, b, z + 0.0015, 0.007, 7);
				}
			}
		}
		rod("brass", [0, 0, -0.022], [0, 0, 0.022], 0.017, 0.017, 14);
		for (const s of bothSides)
			rod("gold", [0, -0.02, s * 0.016], [0, 0.064, s * 0.016], 0.003);
		return finish(grasp(0, 0.017));
	},
});
