import { counted, within as inRange } from "../limits";
import { houseOf } from "./index";
import { styles, type Style } from "./styles";

const farmWalls = {
	lime: {
		stuff: "plaster",
		tints: [
			[0.76, 0.69, 0.54],
			[0.81, 0.74, 0.62],
		],
	},
	earth: {
		stuff: "earth",
		tints: [
			[0.66, 0.51, 0.35],
			[0.71, 0.59, 0.43],
		],
	},
	brick: {
		stuff: "brick",
		tints: [
			[0.56, 0.36, 0.27],
			[0.64, 0.45, 0.35],
		],
	},
} satisfies Record<string, Style["wall"]>;
export type FarmhouseAsked = {
	wide: number;
	deep: number;
	eaves?: number;
	wall?: keyof typeof farmWalls;
	bays?: number;
	entry?: number;
	windows?: readonly number[];
};

/** A tiled, single-storey rural house. The door and windows are numbered from the left. */
export function farmhouse(
	{
		wide,
		deep,
		eaves = 0.59,
		wall = "lime",
		bays = 3,
		entry = Math.floor(bays / 2),
		windows,
	}: FarmhouseAsked,
	seed: number,
) {
	counted("farmhouse bays", bays, 1, 12);
	counted("farmhouse doorway bay", entry, 0, bays - 1);
	inRange("farmhouse bay width", wide / bays, 1.25, 4);
	inRange("farmhouse depth", deep, 2.5, 16);
	inRange("farmhouse eaves", eaves, 0.2, 1.2);
	if (!Object.hasOwn(farmWalls, wall))
		throw new RangeError(`unknown farmhouse wall ${wall}`);
	for (const bay of windows ?? []) {
		counted("farmhouse window bay", bay, 0, bays - 1);
		if (bay === entry)
			throw new RangeError("the house has a doorway in that bay");
	}
	const base = styles.machiya;
	const style: Style = {
		...base,
		storeys: [2.53, 2.53],
		wall: farmWalls[wall],
		ground: undefined,
		foot: { stuff: "rubble", tint: [0.45, 0.42, 0.37], high: 0.24 },
		window: {
			...base.window,
			wide: 0.85,
			high: 0.82,
			sill: 0.91,
			deep: 0.25,
			panes: [2, 2],
			paper: undefined,
			bars: { stuff: "timber", tint: [0.3, 0.24, 0.17], apart: 0.16 },
			ledge: { stuff: "ashlar", tint: [0.61, 0.55, 0.47] },
		},
		door: { ...base.door, kind: "planks", wide: 1.18, high: 1.89, step: 0.17 },
		roof: {
			...base.roof,
			over: eaves,
			pitch: 0.44,
			stuff: "clay",
			lips: true,
			tints: [
				[0.51, 0.37, 0.3],
				[0.43, 0.36, 0.32],
				[0.57, 0.42, 0.35],
			],
		},
		has: {},
	};
	const shape = houseOf(
		{ style: "machiya", wide, deep, floors: 1, roof: "eaves" },
		seed,
		{ style, bays, entry, windows },
	);
	return { ...shape, doorX: ((entry + 0.5) / bays - 0.5) * wide };
}
