/** A pair outside the door, with a clear lane past them and round the corner. */
import {
	americanCity,
	cityValues,
	type City,
} from "../../algorithms/american-city";
import type { StagePlan, Way } from "../../play";
type Spot = StagePlan["marks"][string]["at"];
export function cornerPlan({
	seed,
	entrance: {
		at: [door],
	},
	roads: { street, avenue },
}: City): StagePlan {
	const mark = (x: number, z: number, means: string) => ({
		means,
		at: [x, z] as const,
		spot: [x, z + 0.47] as const,
	});
	const marks = {
		approach: mark(
			-22.65,
			1.3,
			"On the sidewalk, twenty-four metres from the turn",
		),
		"shop-door": mark(door - 0.49, 1.3, "At the shop door"),
		"shop-window": mark(door + 0.49, 1.3, "Beside the door, within reach"),
		corner: mark(1.35, 1.3, "Where the sidewalk turns"),
		avenue: mark(1.35, -6.7, "On the avenue by the side windows"),
	};
	const entries = Object.entries(marks);
	const ways: Way[] = entries.flatMap(([a, first], i) =>
		entries.slice(i + 1).map(([b, last]) => {
			const [x, z] = first.at;
			const by: Spot[] = [];
			if (b === "avenue") {
				if (a !== "corner")
					by.push([x + 0.65, 2.46], [1.96, 2.46], [2.48, 1.91]);
				by.push([2.48, 0.32], [2.48, -5.98]);
			} else if (last.at[0] - x > 1.25)
				by.push([x + 0.6, z + 1.16], [last.at[0] - 0.6, z + 1.16]);
			return { between: [a, b] as const, by };
		}),
	);
	return {
		version: 1,
		values: cityValues,
		as: (values) => cornerPlan(americanCity(values, seed)),
		means: "A corner market on two city sidewalks",
		marks,
		ways,
		streams: {},
		reach: [["shop-door", "shop-window"]],
		opening: "wide",
		around: true,
		shots: {
			wide: {
				means: "From across the street",
				eye: [4.5, 3.6, street - 2.3],
				to: [-7, 3.2, 0],
				fov: 54,
			},
			medium: {
				means: "A pair at the shop door",
				eye: [door + 0.18, 1.56, 3.44],
				to: [door, 1.3, 1.2],
				fov: 45,
			},
			above: {
				means: "Over the intersection",
				eye: [12, 29, 16],
				to: [-7, 0, -1],
				fov: 54,
			},
			along: {
				means: "Approaching the shop",
				eye: [-17, 1.6, 2.4],
				to: [-3, 2.4, 0.25],
				fov: 57,
			},
			turn: {
				means: "Up the avenue",
				eye: [2.2, 1.6, 2.4],
				to: [5, 4.3, -9],
				fov: 62,
			},
			reverse: {
				means: "Both faces of the shop",
				eye: [avenue * 0.41, 2.36, street * 0.6],
				to: [-2, 4.4, -2],
				fov: 55,
			},
		},
	};
}
