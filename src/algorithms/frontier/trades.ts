/** Who has a house on the street of a frontier town, and what goes with that: how large it is, its front, its door, its board and what stands before it. */
import type { Rgb } from "../house/pieces";
import type { WareKind } from "./wares";

/** The upper edge of the wall that stands before the roof; `gable`: there is none, and one sees the roof. */
export const frontShapes = ["flat", "stepped", "arched", "gable"] as const;
export type FrontShape = (typeof frontShapes)[number];
/** What is over the boards that one walks on: nothing, a roof on posts, a balcony, or a balcony with a roof of its own. */
export const porchKinds = ["none", "shed", "balcony", "gallery"] as const;
export type PorchKind = (typeof porchKinds)[number];
/** Two leaves of glass, set back; two short ones that swing; one of boards; or as wide as a wagon. */
export type FrontDoor = "glazed" | "swing" | "single" | "barn";
/** What may stand on the boards before it (./wares.ts, and seats out of ../../things): what is there twice stands there more often. */
type Good = WareKind | "bench" | "chairs" | "none";

export type Trade = {
	/** What its board says, one of these; none, if nobody sells anything there. */
	words: readonly string[];
	/** On a small board under its porch too. */
	hangs?: true;
	floors: readonly [least: number, most: number];
	/** One in so many takes two lots. */
	twice: number;
	shapes: readonly FrontShape[];
	porches: readonly PorchKind[];
	door: FrontDoor;
	/** Its front is of brick, as where a fire has been; or of plain boards that nobody has painted. */
	wall?: "brick" | "rough";
	/** Bars before its windows. */
	bars?: true;
	goods: readonly Good[];
	/** Horses are tied up there, and drink. */
	hitch: number;
	/** How often there is one, against the others; and there is but one of them, if it is the only one of its kind. */
	often: number;
	once?: true;
};
export const trades = {
	saloon: {
		words: ["SALOON"],
		hangs: true,
		floors: [2, 2],
		twice: 0.8,
		shapes: ["stepped", "arched", "flat"],
		porches: ["balcony", "gallery"],
		door: "swing",
		goods: ["kegs", "barrel", "chairs", "crates", "bench", "keg"],
		hitch: 1,
		often: 1.4,
	},
	hotel: {
		words: ["HOTEL"],
		hangs: true,
		floors: [2, 2],
		twice: 0.9,
		shapes: ["flat", "stepped"],
		porches: ["gallery", "balcony"],
		door: "glazed",
		goods: ["luggage", "bench", "flowers", "chairs", "trunk", "notices"],
		hitch: 0.8,
		often: 1,
		once: true,
	},
	store: {
		words: ["GENERAL STORE", "DRY GOODS", "MERCANTILE"],
		floors: [1, 2],
		twice: 0.35,
		shapes: ["stepped", "flat", "flat"],
		porches: ["shed", "shed", "balcony"],
		door: "glazed",
		goods: [
			"tiers",
			"blankets",
			"produce",
			"handles",
			"tiers",
			"sacks",
			"crates",
			"churn",
			"barrel",
			"tub",
			"broom",
		],
		hitch: 0.8,
		often: 2,
	},
	bank: {
		words: ["BANK"],
		floors: [1, 2],
		twice: 0,
		shapes: ["arched", "flat"],
		porches: ["none"],
		door: "glazed",
		wall: "brick",
		goods: ["flowers", "bench", "none"],
		hitch: 0.3,
		often: 1,
		once: true,
	},
	sheriff: {
		words: ["SHERIFF"],
		hangs: true,
		floors: [1, 1],
		twice: 0,
		shapes: ["flat"],
		porches: ["shed"],
		door: "single",
		bars: true,
		goods: ["bench", "notices", "chairs", "barrel", "bucket"],
		hitch: 1,
		often: 1.2,
		once: true,
	},
	barber: {
		words: ["BARBER", "BARBER & BATHS"],
		hangs: true,
		floors: [1, 1],
		twice: 0,
		shapes: ["arched", "stepped"],
		porches: ["shed", "none"],
		door: "glazed",
		goods: ["washstand", "chairs", "flowers", "bench", "tub"],
		hitch: 0.2,
		often: 0.9,
		once: true,
	},
	office: {
		words: ["LAND OFFICE", "ASSAY OFFICE", "TELEGRAPH", "GAZETTE"],
		floors: [1, 2],
		twice: 0,
		shapes: ["flat", "arched", "gable"],
		porches: ["shed", "none", "balcony"],
		door: "glazed",
		goods: ["notices", "bench", "crates", "flowers", "trunk", "barrel"],
		hitch: 0.4,
		often: 2,
	},
	smithy: {
		words: ["BLACKSMITH"],
		floors: [1, 1],
		twice: 0.2,
		shapes: ["gable", "flat"],
		porches: ["none"],
		door: "barn",
		wall: "rough",
		goods: ["anvil", "spades", "wheel", "barrel", "logs", "tub", "wheel"],
		hitch: 0.6,
		often: 0.8,
		once: true,
	},
	livery: {
		words: ["LIVERY STABLE"],
		floors: [2, 2],
		twice: 1,
		shapes: ["gable"],
		porches: ["none"],
		door: "barn",
		wall: "rough",
		goods: ["saddles", "hay", "bucket", "hay", "wheel", "sacks"],
		hitch: 1,
		often: 0.8,
		once: true,
	},
	home: {
		words: [],
		floors: [1, 2],
		twice: 0,
		shapes: ["gable"],
		porches: ["shed", "shed", "none"],
		door: "single",
		goods: ["flowers", "bench", "logs", "washstand", "bucket", "chairs"],
		hitch: 0.2,
		often: 0,
	},
} as const satisfies Record<string, Trade>;
export type TradeName = keyof typeof trades;
/** Those that one can ask for by name. */
export const tradeNames = Object.keys(trades) as TradeName[];

/** What its boards are painted with, and what stands out of them. All of it has seen some summers. */
export const paints: readonly Rgb[] = [
	[0.64, 0.6, 0.51],
	[0.5, 0.41, 0.33],
	[0.43, 0.47, 0.42],
	[0.6, 0.5, 0.36],
	[0.44, 0.46, 0.47],
	[0.55, 0.48, 0.39],
	[0.45, 0.32, 0.27],
];
export const trims: readonly Rgb[] = [
	[0.66, 0.62, 0.53],
	[0.31, 0.235, 0.18],
	[0.27, 0.32, 0.28],
	[0.36, 0.23, 0.19],
	[0.42, 0.34, 0.26],
];
/** The same of a house that has never been painted: wood of its own colour, dark or pale. */
export const woods: readonly Rgb[] = [
	[0.36, 0.28, 0.21],
	[0.45, 0.37, 0.28],
	[0.4, 0.35, 0.29],
];
/** Wood that nobody has painted, new and as it is after years. */
export const [RAW, GREY]: readonly [Rgb, Rgb] = [
	[0.47, 0.36, 0.26],
	[0.49, 0.45, 0.39],
];
/** A board that is written on, and what with. */
export type Lettering = { board: Rgb; ink: Rgb };
export const boards: readonly Lettering[] = [
	{ board: [0.2, 0.165, 0.14], ink: [0.84, 0.78, 0.63] },
	{ board: [0.21, 0.25, 0.23], ink: [0.84, 0.79, 0.67] },
	{ board: [0.33, 0.16, 0.14], ink: [0.86, 0.79, 0.62] },
	{ board: [0.76, 0.71, 0.59], ink: [0.27, 0.17, 0.14] },
];
