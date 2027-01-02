/** North-west corner at (0,0), X east, Z south. Lots are numbered from the west in either row. */
import { civicFloor, gatheringPlaces } from "./precincts";
import { approach, sanctuaryFloor, monuments, obstructed } from "./procession";
import { shopStreet, southFloor, south } from "./south";
import { counted, listed, seeded, within } from "../limits";
import { randomOf } from "../random";
import { understood, type Asked } from "../values";
import type { P } from "../house/pieces";
import { poleis, profiles } from "./districts";

const townValues = {
	polis: { means: "Polis", of: poleis, usual: "athens" },
	layout: { means: "Street plan", of: ["north-hill"], usual: "north-hill" },
	avenue: {
		means: "Side of the commercial avenue",
		of: ["east"],
		usual: "east",
	},
	width: {
		means: "Width of the commercial avenue",
		usual: 7,
		least: 5,
		most: 9,
	},
	roof: {
		means: "Cover over the main rooms",
		of: ["tile", "earth", "mixed"],
		usual: "mixed",
	},
	upper: {
		means: "Upper floors over the northern rooms",
		of: ["some", "all", "none"],
		usual: "some",
	},
	athena: {
		means: "Statue by the temple altar",
		of: ["armed", "unarmed"],
		usual: "armed",
	},
} as const;
const publicValues = {
	side: { means: "Side of the residential block", of: ["east"], usual: "east" },
	bays: {
		means: "Intervals between columns",
		usual: 10,
		least: 6,
		most: 16,
		whole: true,
	},
	jars: {
		means: "Water jars on the ledge",
		usual: 3,
		least: 1,
		most: 5,
		whole: true,
	},
} as const;
const doorValues = {
	row: { means: "Row of houses", of: ["north", "south"], usual: "north" },
	lot: { means: "Lot from the west", usual: 3, least: 1, most: 5, whole: true },
} as const;
export type GreekOptions = Partial<Asked<typeof townValues>> & {
	agora?: Partial<Asked<typeof publicValues>> & { fit?: number };
	upperLots?: Partial<Record<"north" | "south", readonly number[]>>;
	openHouse?: Partial<Asked<typeof doorValues>>;
};
export type Rect = { x: number; z: number; wide: number; deep: number };
const area = (x: number, z: number, wide: number, deep: number): Rect => ({
	x,
	z,
	wide,
	deep,
});
export const pitch = 2.24,
	columnHeight = 2.95,
	floor = 0.45,
	frontage = 17.2,
	depth = 17.25;
export type Fitting = {
	name:
		| "doric"
		| "spout"
		| "hydria"
		| "basket"
		| "athena"
		| "athenaUnarmed"
		| "zeus"
		| "ares"
		| "poseidon"
		| "apollo"
		| "nike"
		| "heracles"
		| "orator";
	x: number;
	y: number;
	z: number;
	turn: number;
	scale?: number;
};
export function fitting(
	name: Fitting["name"],
	x: number,
	y: number,
	z: number,
	turn = 0,
): Fitting {
	return { name, x, y, z, turn };
}
export type Home = {
	lot: number;
	north: boolean;
	open: boolean;
	plot: Rect;
	court: Rect;
	entry: P;
	path: P[];
	pots: Fitting[];
	shop?: Rect;
	upper: boolean;
	tiled: boolean;
	wash: number;
	tile: number;
};
export function stoopsOf(houses: readonly Home[]) {
	const stoops: {
		piece: "herbs" | "stores" | "shelf";
		x: number;
		y: number;
		z: number;
		turn: number;
		colour: "wood";
	}[] = houses.map(({ north, entry, lot, open }) => ({
		piece: open || lot % 2 === 0 ? "herbs" : "stores",
		x: entry[0] + (north ? 1.936 : -1.936),
		y: 0.024,
		z: entry[1] + (north ? -0.297 : 0.297),
		turn: north ? Math.PI : 0,
		colour: "wood" as const,
	}));
	for (const h of houses)
		if (h.north)
			stoops.push({
				piece: h.lot % 2 ? "stores" : "shelf",
				x: h.plot.x + (h.lot % 2 ? 12.654 : 11.414),
				y: 0.024,
				z: h.lot % 2 ? -0.35 : 0,
				turn: Math.PI,
				colour: "wood",
			});
	for (const h of houses) {
		if (!h.shop) continue;
		stoops.push({
			piece: h.north ? "stores" : "herbs",
			x: 86.363,
			y: 0.024,
			z: h.north ? 4.24 : 22.84,
			turn: Math.PI / 2,
			colour: "wood",
		});
	}
	return stoops;
}

function settings<T extends object>(value: T | undefined, key: string) {
	if (value === undefined) return {};
	if (!value || typeof value !== "object" || Array.isArray(value))
		throw new RangeError(key + " needs an object");
	return value;
}
export function greekTown(options: GreekOptions = {}, seed = 41) {
	seeded(seed);
	const { agora, openHouse, upperLots, ...rest } = settings(
		options,
		"town",
	) as GreekOptions;
	const defaults = understood(townValues, rest);
	const profile = profiles[defaults.polis];
	const values = { ...defaults, width: rest.width ?? profile.width };
	const { fit, ...publicSpace } = settings(agora, "agora") as NonNullable<
		GreekOptions["agora"]
	>;
	let spare = 0;
	if (fit !== undefined) {
		if (publicSpace.bays !== undefined)
			throw new RangeError("choose either fit or bays");
		within("fit", fit, 15.84, 41);
		const n = Math.min(16, Math.floor((fit - 2.4) / pitch + 1e-10));
		publicSpace.bays = n;
		spare = Math.max(0, fit - 2.4 - pitch * n);
	}
	const { bays, jars, side } = understood(publicValues, {
		...publicSpace,
		bays: publicSpace.bays === undefined ? profile.bays : publicSpace.bays,
	});
	for (const [row, lots] of Object.entries(settings(upperLots, "upperLots"))) {
		if (row !== "north" && row !== "south")
			throw new RangeError("upperLots takes north and south");
		if (!Array.isArray(lots))
			throw new RangeError(row + " needs a list of lots");
		listed(row, lots, 0, 5);
		for (const lot of lots) counted("lot", lot, 1, 5);
		if (new Set(lots).size !== lots.length)
			throw new RangeError("a lot may occur once");
	}
	const door = understood(doorValues, settings(openHouse, "openHouse"));

	const east = 86 + values.width;
	const streets = [
		area(-5, -5, east + 52, 5),
		area(-5, 36, east + 52, 5),
		area(-5, 0, 5, 36),
		area(86, 0, values.width, 36),
	];
	const alley = area(0, depth, 86, 1.5);
	const square = area(east, 0, 47, 36);
	const stall = area(east + 1.45, 20.6, 5.62, 2.6);
	const houses: Home[] = [];
	const partyWalls: Rect[] = [];
	for (const row of [0, 1]) {
		const north = !row;
		const z = north ? 0 : 18.75;
		for (let lot = 1; lot <= 5; lot++) {
			const x = frontage * (lot - 1);
			const open = door.lot === lot && north === (door.row === "north");
			const layout = randomOf(seed, 0, 0, row, lot, 1);
			const paint = randomOf(seed, 0, 0, row, lot, 2);
			const width = 7 + layout() * 1.35;
			const court = area(
				x + 3.64 + layout() * 0.58,
				z + 8.1,
				width,
				5.7 + layout() * 1.05,
			);
			const centre = court.x + width / 2;
			const entry: P = [north ? x + 1.92 : centre, north ? 0 : 36];
			const path: P[] = [
				[entry[0], north ? -2.5 : 38.5],
				entry,
				[entry[0], z + 11.25],
			];
			if (north) path.push([centre, z + 11.25]);
			if (lot < 5) partyWalls.push(area(x + frontage - 0.14, z, 0.28, depth));
			const chance = randomOf(seed, 0, 0, row, lot, 3);
			houses.push({
				north,
				lot,
				open,
				plot: area(x, z, frontage, depth),
				court,
				entry,
				path,
				pots: open
					? Array.from({ length: 3 }, (_, i) =>
							fitting(
								i === 1 ? "basket" : "hydria",
								court.x + width - 0.63 - i * 0.57,
								0.007,
								z + 8.84,
								0.25 * i,
							),
						)
					: [],
				shop: lot === 5 ? area(82, z + 8.85, 4, 6.1) : undefined,
				upper:
					upperLots?.[north ? "north" : "south"]?.includes(lot) ??
					(values.upper === "all" ||
						(values.upper === "some" && chance() < profile.upper)),
				tiled:
					values.roof === "tile" ||
					(values.roof === "mixed" &&
						randomOf(seed, 0, 0, row, lot, 4)() < profile.tile),
				wash: paint(),
				tile: paint(),
			});
		}
	}
	const home = houses.find((h) => h.open)!;
	const stoops = stoopsOf(houses);
	const span = pitch * bays;
	const origin = east + 4.2 + spare / 2;
	const stoa = area(origin - 1.2, 1, span + 2.4, 8.9);
	const columns = Array.from({ length: bays + 1 }, (_, k) =>
		fitting("doric", origin + pitch * k, floor, 8.4),
	);
	const gardens = [
		{ x: east + 3.5, z: 29 },
		{ x: east + 26, z: 30 },
		{ x: east + 43, z: 13 },
	];
	const water = area(east + 33, 29, 11, 5.4);
	const outlets = [2, 5.5, 9].map((dx) =>
		fitting("spout", water.x + dx, 1.45, water.z + 1.36),
	);
	const vessels = Array.from({ length: jars }, (_, i) =>
		fitting(
			"hydria",
			water.x + 1.1 + 2.2 * i,
			0.66,
			water.z + 2.83,
			randomOf(seed, 1, i)() * 0.8 - 0.4,
		),
	);
	const corner: P = [86 + values.width / 2, home.north ? -2.5 : 38.5];
	const route: P[] = [
		...home.path.toReversed(),
		corner,
		[corner[0], 18],
		[east + 12, 18],
		[origin + pitch * 2.5, 12],
		[origin + pitch * 2.5, 6],
	];
	return {
		seed,
		options: {
			...values,
			openHouse: door,
			agora: { side, bays: fit === undefined ? bays : undefined, fit, jars },
			upperLots,
		},
		values,
		side,
		streets,
		alley,
		square,
		stall,
		stoops,
		houses,
		home,
		partyWalls,
		gardens,
		stoa,
		columns,
		water,
		outlets,
		vessels,
		route,
		approach: approach(values.width),
		...gatheringPlaces(),
		monuments: monuments(stoa.x + stoa.wide + 1.7, east, values.athena),
		commercial: shopStreet(seed),
	};
}
export type GreekTown = ReturnType<typeof greekTown>;
function inside({ x, z, wide, deep }: Rect, a: number, b: number, margin = 0) {
	return (
		a >= x - margin &&
		a <= x + wide + margin &&
		b >= z - margin &&
		b <= z + deep + margin
	);
}
/** Height of the walking surface, leaving room for a person's shoulders. */
export function greekFloor(
	t: GreekTown,
	x: number,
	z: number,
): number | undefined {
	const { home, stoa, water, square } = t;
	if (!Number.isFinite(x) || !Number.isFinite(z)) return;
	if (obstructed(t.monuments, x, z)) return;
	if (z < -5) return sanctuaryFloor(x, z) ?? civicFloor(x, z);
	if (z >= south.start) return southFloor(t.commercial, x, z);
	for (const p of t.stoops) {
		if (
			p.piece === "shelf" &&
			Math.abs(x - p.x) < 1.255 &&
			Math.abs(z - p.z) < 0.872
		)
			return;
		if (
			Math.abs(x - p.x) < (p.turn === Math.PI / 2 ? 0.673 : 0.93) &&
			Math.abs(z - p.z) < (p.turn === Math.PI / 2 ? 0.93 : 0.673)
		)
			return;
	}
	const [gate] = home.entry;
	const { court, plot } = home;
	if (x >= -0.46 && x <= 86.46 && z >= -0.35 && z <= 36.35) {
		if (Math.abs(z - 18) < 0.39) return 0;
		for (const h of t.houses) {
			if (!h.shop) continue;
			const dz = z - h.shop.z;
			if (
				x >= 83.97 &&
				dz > 0.64 &&
				dz < (h.north || x < 85.31 ? 5.36 : 5.083) &&
				(x < 84.72 || dz > 4.49)
			)
				return 0;
		}
		if (
			inside(court, x, z, -0.34) &&
			!home.pots.some((p) => Math.hypot(x - p.x, z - p.z) < 0.51)
		)
			return 0;
		if (home.north) {
			if (Math.abs(x - gate) < 0.53 && z <= 11.45) return 0;
			if (x >= gate && x <= court.x + 0.5 && Math.abs(z - 11.25) < 0.5)
				return 0;
		} else if (Math.abs(x - gate) < 0.53 && z >= plot.z + 11.25) return 0;
		return;
	}
	if (!inside(square, x, z) && !t.streets.some((s) => inside(s, x, z))) return;
	if (inside(t.stall, x, z, 0.36)) return;
	for (const h of t.houses) {
		if (!h.shop) continue;
		const dz = z - h.shop.z;
		if (x < 87.52 && Math.abs(dz - 6.56) < 0.373) return;
		if (
			h.north &&
			x < 87.28 &&
			(Math.abs(dz) < 1.21 || Math.abs(dz - 6.69) < 0.977)
		)
			return;
	}
	if (t.gardens.some((a) => Math.hypot(x - a.x, z - a.z) < 1.65)) return;
	if (inside(water, x, z, 0.35)) {
		if (
			z < water.z + 3.46 ||
			(z < water.z + 4.11 &&
				(x < water.x + 1.37 || Math.abs(x - water.x - 5) < 0.876))
		)
			return;
		return inside(water, x, z) ? 0.15 : 0;
	}
	if (inside(stoa, x, z, 0.32)) {
		if (x < stoa.x + 0.87 || x > stoa.x + stoa.wide - 0.87 || z < 2.39) return;
		if (t.columns.some((c) => Math.hypot(x - c.x, z - c.z) < 0.58)) return;
		return z > 9.9 ? 0 : z > 9.54 ? 0.15 : z > 9.18 ? 0.3 : floor;
	}
	return 0;
}
