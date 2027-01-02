/** What may be asked of what stands round a square: none of it moves where one stands or goes. */
import { boatNames } from "../boat";
import { bridgeNames, type Paint, paints, rails } from "../bridge";
import { type TradeName, tradeNames } from "../frontier";
import { type StyleName, styles } from "../house/styles";
import type { Asked, Values } from "../values";
import { patterns } from "./layouts/kind";

export const floors = [
	"cobbles",
	"slabs",
	"tiles",
	"asphalt",
	"earth",
	"dust",
	"gravel",
	"grass",
	"sand",
] as const;
export type Floor = (typeof floors)[number];
export const beyonds = [
	"none",
	"hills",
	"mountains",
	"sea",
	"lake",
	"forest",
	"fields",
	"polder",
	"city",
	"mesa",
] as const;
export type Beyond = (typeof beyonds)[number];
/** How far the crown of a tree goes round, and how high up it begins, for each metre that it is high. */
export const crowns = {
	keyaki: [0.4, 0.36],
	oak: [0.41, 0.22],
	beech: [0.28, 0.48],
	cherry: [0.55, 0.33],
	maple: [0.48, 0.3],
	ginkgo: [0.25, 0.22],
	birch: [0.23, 0.24],
	pine: [0.31, 0.5],
	cedar: [0.23, 0.26],
} as const satisfies Record<string, readonly [round: number, low: number]>;

const many = (what: string, usual: number) => ({
	means: `how many ${what}`,
	usual,
	least: 0,
	most: 6,
	whole: true as const,
});

/** Whose house may be asked for: nobody goes in and out of one that is only lived in. */
const owners = tradeNames.filter(
	(it): it is Exclude<TradeName, "home"> => it !== "home",
);
/** Where it rains little: the ground is bare, and what grows there is low. */
export const isDry = ({ town, beyond }: Pick<Scenery, "town" | "beyond">) =>
	town === "adobe" || beyond === "mesa";

export const scenery = {
	town: {
		means:
			"what houses stand round it: of cut stone, of timber and plaster, of logs, of earth, town houses of old Japan, of brick, white houses of boards, small shops of today, high offices, wooden ones of the American West, or none",
		usual: "stone",
		of: ["none", ...(Object.keys(styles) as StyleName[])],
	},
	houses: {
		means: "on which sides of it they stand",
		usual: "back-and-sides",
		of: ["back", "back-and-sides", "all-round", "sides", "left", "right"],
	},
	floors: {
		means:
			"how many floors the houses have at the most; never more than such houses have",
		usual: 3,
		least: 1,
		most: 12,
		whole: true,
	},
	gaps: {
		means:
			"how much room there is between the houses, from 0, wall to wall, to 1",
		usual: 0.25,
		least: 0,
		most: 1,
	},
	shops: {
		means:
			"how many of the houses have a shop on the ground floor, from 0 to 1; those of logs and of earth have none",
		usual: 0.35,
		least: 0,
		most: 1,
	},
	fronts: {
		means:
			"the upper edge of the walls that stand before the roofs of a frontier town: level, with a step up in the middle, round, or no such wall (gable); mixed: each as it goes with whose house it is",
		usual: "mixed",
		of: ["mixed", "flat", "stepped", "arched", "gable"],
	},
	porches: {
		means:
			"what is over the boards before those houses: nothing, a roof on posts (shed), or a balcony where there is a floor for it; mixed: as it goes with each",
		usual: "mixed",
		of: ["mixed", "none", "shed", "balcony"],
	},
	boardwalk: {
		means: "how many metres deep the boards before those houses are",
		usual: 2.4,
		least: 1.8,
		most: 3,
	},
	grand: {
		means:
			"how many of those houses take two lots, as a hotel or a saloon does, from 0 to 1",
		usual: 0.3,
		least: 0,
		most: 1,
	},
	worn: {
		means:
			"how far the paint has come off those houses, from 0, painted last year, to 1, bare grey wood",
		usual: 0.45,
		least: 0,
		most: 1,
	},
	leftHouse: {
		means: "whose house is behind whoever stands at `left-porch`",
		usual: "saloon",
		of: owners,
	},
	rightHouse: {
		means: "whose house is behind whoever stands at `right-porch`",
		usual: "sheriff",
		of: owners,
	},
	end: {
		means:
			"what stands at the end of the street: a church, a railway station (depot), or nothing, and one sees the land",
		usual: "church",
		of: ["open", "church", "depot"],
	},
	wares: {
		means:
			"how much stands on the boards before those houses, barrels, boxes, benches and chairs, from 0 to 1",
		usual: 0.7,
		least: 0,
		most: 1,
	},
	hitches: many("rails to tie horses to stand along that street", 4),
	wagons: {
		means: "how many wagons and coaches stand there, with no horses to them",
		usual: 2,
		least: 0,
		most: 4,
		whole: true,
	},
	poles: {
		means:
			"on which side of that street poles stand with the wires of the telegraph, if there are any",
		usual: "left",
		of: ["none", "left", "right"],
	},
	tower: {
		means:
			"what stands high at its end: a water tower, a windmill that pumps water (windpump), both or neither",
		usual: "both",
		of: ["none", "water", "windpump", "both"],
	},
	beyond: {
		means:
			"what one sees behind it all; polder: fields as flat as water, as in Holland; mesa: a dry plain with table mountains of red rock, as in the American West",
		usual: "hills",
		of: beyonds,
	},
	sunset: {
		means:
			"where the sun of an evening goes down: behind those who watch, so that it shines on the faces, or ahead of them, in the sky behind it all",
		usual: "behind",
		of: ["behind", "ahead"],
	},
	water: {
		means:
			"how many metres the river or the pond is across: a river from 4 to 7, a pond from 12 to 30",
		usual: 6,
		least: 4,
		most: 30,
	},
	winding: {
		means:
			"how much the river winds further off, or how far the pond's edge goes in and out, from 0 to 1",
		usual: 0.5,
		least: 0,
		most: 1,
	},
	bank: {
		means:
			"what its edge is: a wall of stone, stones as they lie, grass, reeds, or wooden piles",
		usual: "wall",
		of: ["wall", "stones", "grass", "reeds", "piles"],
	},
	clouded: {
		means:
			"how whitish and green its water is, from 0, clear, to 1, as that of a shallow lake in a hot summer",
		usual: 0,
		least: 0,
		most: 1,
	},
	lilies: {
		means: "how much of it water lilies cover, from 0 to 1",
		usual: 0,
		least: 0,
		most: 1,
	},
	bridge: {
		means:
			"the bridge over it: of cut stone, of brick or of iron as in old Europe, a white one of stone with steps as in China, a red one of wood as in Japan, one of planks, a plain one of today, or one that opens for ships: of steel in two leaves (bascule), or of wood under a gate (dutch); or none",
		usual: "stone",
		of: ["none", ...bridgeNames],
	},
	arch: {
		means:
			"how round the bridge is, from 0, flat, to 1; ships with something high on them need room under it. Those that open are nearly flat",
		usual: 0.6,
		least: 0,
		most: 1,
	},
	rail: {
		means:
			"what keeps one from falling off the bridge: as such bridges have it (own), nothing, a kerb, iron bars, an iron lattice, rails from post to post, stone balusters, stone panels, or a low wall",
		usual: "own",
		of: ["own", ...rails],
	},
	paint: {
		means:
			"the colour of what is of wood or iron on the bridge: as such bridges have it (own), bare, red, green, white or black",
		usual: "own",
		of: ["own", ...(Object.keys(paints) as Paint[])],
	},
	bridgeLamps: {
		means: "how many lamps stand at the ends of the bridge",
		usual: 0,
		least: 0,
		most: 4,
		whole: true,
	},
	boats: {
		means: "how many boats lie by the bank",
		usual: 1,
		least: 0,
		most: 4,
		whole: true,
	},
	boat: {
		means:
			"what boats they are: rowing boats, narrow flat ones of old Japan (wasen), black ones under a mat of the Chinese water towns (sampan), Japanese ones with a roof (yakata), long canal boats, small sailing boats, or motor boats",
		usual: "rowing",
		of: boatNames,
	},
	floor: { means: "what one walks on", usual: "cobbles", of: floors },
	puddles: {
		means:
			"how much of the ground puddles cover when it rains, from 0 to 1; there are none on grass",
		usual: 0.35,
		least: 0,
		most: 1,
	},
	snow: {
		means:
			"how many metres deep the snow lies when it snows, where nobody has trodden it; on what is narrow or steep less stays",
		usual: 0.1,
		least: 0,
		most: 0.35,
	},
	border: {
		means: "what goes along its edge where no houses stand",
		usual: "none",
		of: ["none", "wall", "fence", "hedge", "balustrade"],
	},
	steps: {
		means: "how many metres its back is higher than its front, up low steps",
		usual: 0,
		least: 0,
		most: 0.48,
	},
	centre: {
		means: "what stands in its middle, behind those who act",
		usual: "none",
		of: ["none", "fountain", "well", "clock", "monument", "tree", "stall"],
	},
	trees: {
		means:
			"how its trees stand: in two rows, in one, at the corners, in a ring, close together, here and there, a single one, or none",
		usual: "avenue",
		of: ["none", ...patterns],
	},
	tree: {
		means: "what trees they are",
		usual: "keyaki",
		of: Object.keys(crowns) as (keyof typeof crowns)[],
	},
	season: {
		means:
			"the time of the year: in autumn the leaves of a maple are red and those of a ginkgo yellow, and in winter such trees are bare; auto: spring, but winter in snow",
		usual: "auto",
		of: ["auto", "spring", "summer", "autumn", "winter"],
	},
	tall: {
		means: "how high its trees are, in metres",
		usual: 5.6,
		least: 2.5,
		most: 12,
	},
	lamps: {
		means: "how its lamps stand",
		usual: "avenue",
		of: ["none", "row", "avenue", "corners"],
	},
	lamp: {
		means:
			"what lamps they are: gas lamps, globes, plain modern ones, stone lanterns, or torches",
		usual: "gas",
		of: ["gas", "globe", "modern", "stone", "torch"],
	},
	bench: {
		means:
			"what the benches are: as they go with the houses there (usual), blocks of stone, as they were in any time (stone), or no bench to sit on, so that there is room for something large (none)",
		usual: "usual",
		of: ["usual", "stone", "none"],
	},
	benches: many("benches there are besides the one that one can sit on", 2),
	bins: many("bins for rubbish there are", 1),
	planters: many("pots with plants there are", 2),
	bollards: many("posts there are that keep carts out", 0),
	tables: many("tables with stools there are, as before a café", 0),
} as const satisfies Values;
export type Scenery = Asked<typeof scenery>;
