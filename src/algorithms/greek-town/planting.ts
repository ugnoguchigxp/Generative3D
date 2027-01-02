/** Planting along the same walks and sight lines as the buildings. Sizes in metres. */
import type { Polis } from "./districts";
import { randomOf } from "../random";

const dimensions = {
	// Typical height and the ratio of crown radius to height.
	olive: [5.65, 0.5],
	cypress: [10.8, 0.1],
	laurel: [4.05, 0.38],
	poplar: [13.7, 0.2],
	willow: [9.35, 0.4],
} as const;
type Species = keyof typeof dimensions;
type Bed =
	"verge" | "court" | "orchard" | "slope" | "square" | "sacred" | "water";
// Repeating rows in formal planting, staggered trees in the fields and on the hills.
type Pattern = Record<Bed, readonly Species[]>;
const planting: Record<Polis, Pattern> = {
	athens: {
		verge: ["cypress", "laurel", "olive"],
		court: ["olive", "cypress", "olive"],
		orchard: ["olive", "olive", "olive", "olive", "laurel"],
		slope: ["olive", "olive", "laurel", "olive", "cypress"],
		square: ["olive"],
		sacred: ["cypress", "olive", "cypress", "laurel", "olive"],
		water: ["olive", "laurel"],
	},
	sparta: {
		verge: ["laurel", "poplar", "laurel"],
		court: ["olive", "poplar", "olive"],
		orchard: ["olive", "olive", "poplar", "olive"],
		slope: ["olive", "laurel", "olive", "cypress", "laurel"],
		square: ["olive", "laurel", "olive"],
		sacred: ["cypress", "laurel", "olive", "olive", "cypress"],
		water: ["willow", "poplar", "willow"],
	},
	corinth: {
		verge: ["laurel", "laurel", "cypress"],
		court: ["laurel", "olive", "laurel"],
		orchard: ["laurel", "olive", "laurel", "laurel", "olive"],
		slope: ["laurel", "cypress", "laurel", "olive"],
		square: ["laurel", "laurel", "olive"],
		sacred: ["laurel", "cypress", "laurel", "cypress", "laurel"],
		water: ["laurel"],
	},
	syracuse: {
		verge: ["olive", "laurel", "olive"],
		court: ["olive", "olive", "laurel"],
		orchard: ["olive", "olive", "laurel"],
		slope: ["olive", "laurel", "laurel", "olive", "cypress"],
		square: ["olive", "olive", "laurel"],
		sacred: ["olive", "laurel", "cypress", "olive", "cypress"],
		water: ["olive", "olive", "laurel"],
	},
	thebes: {
		verge: ["cypress", "cypress", "laurel"],
		court: ["cypress", "olive", "cypress"],
		orchard: ["cypress", "olive", "cypress", "olive", "laurel"],
		slope: ["cypress", "cypress", "olive", "cypress", "laurel"],
		square: ["cypress", "laurel", "cypress"],
		sacred: ["cypress"],
		water: ["cypress", "laurel"],
	},
};

export type Plant = {
	kind: Species;
	narrow: boolean;
	x: number;
	y: number;
	z: number;
	high: number;
	spread: number;
	turn: number;
};

/** A tree's size and rotation do not consume the random sequence used to lay out houses. */
export function plantingFor(polis: Polis, seed: number, block = 0) {
	const pattern = planting[polis];
	return (
		bed: Bed | "understory",
		index: number,
		x: number,
		y: number,
		z: number,
		room: number,
		size = 1,
	): Plant => {
		const row = bed === "understory" ? (["laurel"] as const) : pattern[bed];
		const kind = row[index % row.length]!;
		const r = randomOf(
			seed,
			block,
			Math.round(x * 100),
			Math.round(z * 100),
			728,
		);
		const [height, radius] = dimensions[kind];
		const narrow = kind === "cypress" || kind === "poplar";
		const exposed = polis === "syracuse" && !narrow;
		const scale = exposed
			? 0.77
			: polis === "corinth"
				? 0.86
				: polis === "thebes" && narrow
					? 1.12
					: 1;
		const high = Math.min(
			height * scale * size * (0.83 + r() * 0.34),
			room / (radius * 0.77),
		);
		const spread = Math.min(
			room / (radius * high),
			(exposed ? 1.19 : 0.92) + r() * 0.16,
		);
		return { kind, narrow, x, y, z, high, spread, turn: r() * Math.PI * 2 };
	};
}
