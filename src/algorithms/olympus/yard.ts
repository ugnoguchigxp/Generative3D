/** What the city is built of and coloured with, and what is written down of a house while it is built. */
import type { Fitting } from "../greek-town/plan";
import {
	built,
	type Frame,
	type Of,
	type P,
	type Rgb,
	point,
	toned,
} from "../house/pieces";
import type { Work } from "../landmark/kit";
import { randomOf } from "../random";
import type { V } from "../vector";
import type { Ink } from "./paint";

export const marble: Rgb = [0.79, 0.775, 0.735];
export const pale: Rgb = [0.725, 0.712, 0.672];
export const grey: Rgb = [0.61, 0.6, 0.575];
export const warm: Rgb = [0.7, 0.645, 0.545];
export const gold: Rgb = [0.66, 0.53, 0.3];
export const bronze: Rgb = [0.47, 0.375, 0.245];
export const verdigris: Rgb = [0.4, 0.475, 0.415];
export const wood: Rgb = [0.42, 0.335, 0.25];

/** Stone in courses, stone rubbed smooth, slabs underfoot, and metal. */
export const ashlar = (tint: Rgb = marble, seed = 0): Of => ({
	stuff: "ashlar",
	tint,
	seed,
});
export const smoothStone = (tint: Rgb = marble, seed = 0): Of => ({
	stuff: "plaster",
	tint,
	seed,
});
export const slabs = (tint: Rgb = pale, seed = 128): Of => ({
	stuff: "paving",
	tint,
	seed,
});
export const metal = (tint: Rgb = bronze, seed = 0): Of => ({
	stuff: "iron",
	tint,
	seed,
});
export const timber: Of = { stuff: "timber", tint: wood };
export const roofing: Of = { stuff: "flat-tile", tint: [0.69, 0.665, 0.6] };
export const darker = (of: Of, by: number): Of => ({
	...of,
	tint: toned(of.tint, by),
});

/** Two colours that belong to a house, and what its roof is laid with. */
export type Dyes = { main: Rgb; second: Rgb; ink: Ink; roof: Rgb };
export const dyes = {
	zeus: {
		main: [0.27, 0.35, 0.44],
		second: [0.5, 0.31, 0.26],
		ink: "gold",
		roof: [0.6, 0.49, 0.345],
	},
	hera: {
		main: [0.41, 0.33, 0.44],
		second: [0.33, 0.43, 0.45],
		ink: "gold",
		roof: [0.63, 0.53, 0.47],
	},
	poseidon: {
		main: [0.24, 0.4, 0.44],
		second: [0.3, 0.33, 0.45],
		ink: "cream",
		roof: [0.4, 0.49, 0.46],
	},
	artemis: {
		main: [0.33, 0.42, 0.35],
		second: [0.36, 0.4, 0.45],
		ink: "cream",
		roof: [0.45, 0.475, 0.44],
	},
	apollo: {
		main: [0.63, 0.5, 0.29],
		second: [0.3, 0.4, 0.49],
		ink: "cream",
		roof: [0.64, 0.53, 0.35],
	},
	demeter: {
		main: [0.43, 0.42, 0.27],
		second: [0.6, 0.45, 0.29],
		ink: "cream",
		roof: [0.61, 0.44, 0.33],
	},
	aphrodite: {
		main: [0.62, 0.42, 0.4],
		second: [0.4, 0.49, 0.47],
		ink: "cream",
		roof: [0.64, 0.5, 0.46],
	},
	dionysus: {
		main: [0.42, 0.26, 0.32],
		second: [0.36, 0.41, 0.28],
		ink: "cream",
		roof: [0.52, 0.36, 0.33],
	},
	ares: {
		main: [0.5, 0.25, 0.21],
		second: [0.28, 0.27, 0.27],
		ink: "gold",
		roof: [0.52, 0.34, 0.28],
	},
	athena: {
		main: [0.29, 0.37, 0.48],
		second: [0.42, 0.44, 0.31],
		ink: "gold",
		roof: [0.5, 0.52, 0.53],
	},
	hephaestus: {
		main: [0.42, 0.27, 0.2],
		second: [0.25, 0.24, 0.24],
		ink: "gold",
		roof: [0.4, 0.35, 0.29],
	},
	hermes: {
		main: [0.55, 0.37, 0.26],
		second: [0.34, 0.42, 0.45],
		ink: "cream",
		roof: [0.58, 0.41, 0.33],
	},
	all: {
		main: [0.28, 0.375, 0.45],
		second: [0.55, 0.31, 0.25],
		ink: "gold",
		roof: [0.6, 0.44, 0.355],
	},
} as const satisfies Record<string, Dyes>;

/** An oblong of the land that is turned: its middle, how far it reaches to either side and along, and how high its top lies. */
export type Oblong = {
	x: number;
	z: number;
	turn: number;
	half: number;
	deep: number;
	y: number;
};
export type TreeName = "cypress" | "olive" | "laurel";
/** What comes with a building and is no part of its shape. */
export type Puts = {
	/** What one cannot go through, and floors that lie over the ground. */
	solids: Oblong[];
	raised: Oblong[];
	/** What has walls and a roof about it, where an eye gets used to the dark. */
	rooms: Oblong[];
	/** Where a fire burns and how high its flames go; and a light: how far it reaches, if it burns by day too. */
	fires: { at: V; high: number }[];
	lamps: { at: V; reach: number; always: boolean }[];
	/** Where water goes over an edge: the middle of its lip, which way it goes, how wide it is to either side, and cubic metres a second. */
	falls: { at: V; out: V; half: number; flow: number }[];
	trees: { name: TreeName; x: number; y: number; z: number; tall: number }[];
	plants: { name: PlantName; at: V; size: number }[];
	/** Statues and vessels that are models of their own (../greek-town), and how many times larger they stand here. */
	figures: { name: FigureName; at: V; turn: number; size: number }[];
};
export type FigureName = Fitting["name"];
/** Nothing yet. */
export const noPuts = (): Puts => ({
	solids: [],
	raised: [],
	rooms: [],
	fires: [],
	lamps: [],
	falls: [],
	trees: [],
	plants: [],
	figures: [],
});
export type PlantName =
	"shrub" | "silver" | "white" | "violet" | "yellow" | "needles" | "lily";
/** One thing of the city in the making: finely, 2, as what one walks up to, or 0 as it is seen from afar. */
export type Yard = Work & {
	own: number;
	gilding: number;
	green: number;
	dyes: Dyes;
	puts: Puts;
};
export const yardOf = (
	seed: number,
	own: number,
	detail: 0 | 1 | 2,
	{ gilding, green }: { gilding: number; green: number },
	house: keyof typeof dyes = "all",
): Yard => ({
	out: built(),
	chance: randomOf(seed, 7043, own),
	detail,
	own,
	gilding,
	green,
	dyes: dyes[house],
	puts: noPuts(),
});
/** An oblong of a frame, as it lies on the land. */
export function lying(f: Frame, [x, z]: P, [half, deep]: P, y = 0): Oblong {
	const [px, py, pz] = point(f, [x, y, z]);
	return { x: px, z: pz, turn: Math.atan2(f.z[0], f.z[2]), half, deep, y: py };
}
/** One cannot go through it. */
export const stands = ({ puts }: Yard, f: Frame, at: P, size: P) =>
	void puts.solids.push(lying(f, at, size));
/** One can stand on it, `y` over the frame's floor. */
export const lies = ({ puts }: Yard, f: Frame, at: P, size: P, y: number) =>
	void puts.raised.push(lying(f, at, size, y));
export const plants = (
	yard: Yard,
	name: TreeName,
	f: Frame,
	[x, z]: P,
	tall: number,
) => {
	const at = point(f, [x, 0, z]);
	yard.puts.trees.push({ name, x: at[0], y: at[1], z: at[2], tall });
};
export function burns(
	{ puts }: Yard,
	f: Frame,
	at: V,
	high: number,
	reach = 9,
	always = false,
) {
	const own = point(f, at);
	puts.fires.push({ at: own, high });
	puts.lamps.push({ at: [own[0], own[1] + high * 0.7, own[2]], reach, always });
}
/** What shines, if so much of it is gilded: the most precious first (0), the least last (1). */
export const gilt = (
	{ gilding }: Yard,
	rank: number,
	plain: Of = metal(),
): Of => (gilding > rank ? metal(gold) : plain);
