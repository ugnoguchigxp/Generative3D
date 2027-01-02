/** What castles are built of, and how it shows, by the region they stand in, their age and what has become of them. */
import type { Of, Rgb } from "../house/pieces";
import type { HouseStuff } from "../house/stuffs";
import type { Opening } from "../landmark/kit";
import type { Age, CastleValues, Region } from "./values";

type Stone = {
	stuff: HouseStuff;
	wall: Rgb;
	plain: Rgb;
	/** Pointed roofs of towers, and roofs of houses. */
	roof: readonly [HouseStuff, Rgb];
	cover: readonly [HouseStuff, Rgb];
	pitch: number;
	/** Points on battlements; gables in steps; no pitched roofs at all; and how far the feet of towers lean out. */
	caps?: boolean;
	stepped?: boolean;
	flat?: boolean;
	lean: number;
};
const slate = [0.34, 0.36, 0.39] as const;
const stones: Record<Region, Stone> = {
	wales: {
		stuff: "rubble",
		wall: [0.565, 0.55, 0.515],
		plain: [0.63, 0.61, 0.57],
		roof: ["slate", slate],
		cover: ["slate", [0.38, 0.385, 0.39]],
		pitch: 1.1,
		lean: 0.16,
	},
	loire: {
		stuff: "ashlar",
		wall: [0.65, 0.62, 0.55],
		plain: [0.7, 0.67, 0.605],
		roof: ["slate", [0.32, 0.345, 0.38]],
		cover: ["slate", [0.34, 0.36, 0.388]],
		pitch: 1.5,
		lean: 0.12,
	},
	castile: {
		stuff: "rubble",
		wall: [0.675, 0.595, 0.475],
		plain: [0.7, 0.615, 0.49],
		roof: ["slate", [0.36, 0.37, 0.395]],
		cover: ["clay", [0.57, 0.425, 0.335]],
		pitch: 0.62,
		caps: true,
		lean: 0.1,
	},
	bavaria: {
		stuff: "rubble",
		wall: [0.64, 0.62, 0.57],
		plain: [0.7, 0.68, 0.625],
		roof: ["slate", [0.37, 0.397, 0.422]],
		cover: ["flat-tile", [0.485, 0.38, 0.33]],
		pitch: 1.4,
		lean: 0.1,
	},
	baltic: {
		stuff: "brick",
		wall: [0.535, 0.42, 0.365],
		plain: [0.585, 0.475, 0.415],
		roof: ["flat-tile", [0.46, 0.355, 0.31]],
		cover: ["flat-tile", [0.475, 0.365, 0.315]],
		pitch: 1.35,
		stepped: true,
		lean: 0.07,
	},
	levant: {
		stuff: "ashlar",
		wall: [0.67, 0.595, 0.475],
		plain: [0.715, 0.645, 0.53],
		roof: ["clay", [0.57, 0.45, 0.36]],
		cover: ["clay", [0.57, 0.45, 0.36]],
		pitch: 0.5,
		flat: true,
		lean: 0.34,
	},
};

export type Look = {
	wall: Of;
	/** Dressed stone: edges, what stands out of the wall, and what goes round openings. */
	plain: Of;
	roof: Of;
	cover: Of;
	/** Beams, and boards. */
	beam: Of;
	planks: Of;
	pitch: number;
	caps: boolean;
	stepped: boolean;
	flat: boolean;
	lean: number;
	ruin: boolean;
	/** What a window of its time is like. */
	window: Pick<Opening, "head" | "lights" | "rails"> & {
		wide: number;
		high: number;
	};
};
const windows: Record<Age, Look["window"]> = {
	timber: { head: "flat", wide: 0.5, high: 0.6 },
	keep: { head: "round", lights: 2, wide: 1.15, high: 1.75 },
	concentric: { head: "pointed", lights: 2, wide: 1.25, high: 2 },
	palace: { head: "flat", lights: 2, rails: 1, wide: 1.45, high: 2.4 },
	romantic: { head: "round", lights: 2, wide: 1.4, high: 2.3 },
};

/** `first`: the age the castle was begun in. What was added has stone of its own. */
export function lookOf(
	region: Region,
	age: Age,
	first: Age,
	state: CastleValues["state"],
	seed: (n: number) => number,
): Look {
	const own = stones[region];
	const grey = state === "used" ? 0 : state === "old" ? 0.3 : 0.45;
	const dim = state === "used" ? 1 : state === "old" ? 0.92 : 0.88;
	const later = age !== first;
	/** Rain and lichen take the colour out of it; what is newer is paler. */
	const worn = (tint: Rgb, n = 0): Of["tint"] => {
		const mean = (tint[0] + tint[1] + tint[2]) / 3;
		const lichen: Rgb = [mean * 0.99, mean * 1.02, mean * 0.92];
		const new_ = later ? 1.07 : 1;
		return tint.map((c, i) =>
			Math.min(0.79, (c + (lichen[i]! - c) * grey) * dim * new_ + n),
		) as unknown as Rgb;
	};
	const smooth = age === "romantic" || age === "palace";
	const wall: Of = {
		stuff: smooth && own.stuff === "rubble" ? "ashlar" : own.stuff,
		tint: worn(
			smooth && own.stuff !== "brick"
				? (own.plain.map((c) => c * 1.03) as unknown as Rgb)
				: own.wall,
		),
		seed: seed(1),
	};
	return {
		wall,
		plain: {
			stuff: own.stuff === "brick" ? "brick" : "ashlar",
			tint: worn(own.plain, 0.01),
			seed: seed(2),
		},
		roof: { stuff: own.roof[0], tint: worn(own.roof[1]), seed: seed(3) },
		cover: { stuff: own.cover[0], tint: worn(own.cover[1]), seed: seed(4) },
		beam: { stuff: "timber", tint: worn([0.4, 0.36, 0.31]), seed: seed(5) },
		planks: {
			stuff: "planks",
			tint: worn([0.43, 0.39, 0.335]),
			seed: seed(6),
		},
		pitch: own.pitch,
		caps: own.caps ?? false,
		stepped: own.stepped ?? false,
		flat: (own.flat ?? false) && age !== "timber",
		lean: age === "concentric" ? own.lean * 1.35 : own.lean,
		ruin: state === "ruin" && age !== "timber",
		window:
			region === "baltic" && age !== "palace"
				? { ...windows[age], head: "pointed" }
				: windows[age],
	};
}
