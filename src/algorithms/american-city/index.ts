/** A corner of two streets, in metres from the outside corner of the shop. X along the street, -Z up the avenue. */
import { seeded } from "../limits";
import { block, building, districts, highOf, type Placed } from "../nyc";
import { hash, randomOf } from "../random";
import { understood, type WordedValues } from "../values";
import { shopRow } from "./row";
import { fittings, type Furniture } from "./street";
import { shedsFor } from "./sheds";

export const cityValues = {
	sheds: {
		means: "Maximum number of sidewalk sheds at active work sites",
		usual: 2,
		least: 0,
		most: 2,
		whole: true,
	},
	district: {
		means: "The neighbourhood around the corner",
		usual: "market",
		of: ["market", "office", "loft"],
	},
	avenue: {
		means: "Metres across the avenue, including both sidewalks",
		usual: 28,
		least: 26,
		most: 40,
	},
	street: {
		means: "Metres across the side street, including both sidewalks",
		usual: 20,
		least: 20,
		most: 30,
	},
	cornerFloors: {
		means: "Storeys of the corner building",
		usual: 5,
		least: 3,
		most: 6,
		whole: true,
	},
	door: {
		means: "Metres back along the street to the entrance",
		usual: 6,
		least: 3,
		most: 9,
	},
	streetName: {
		means: "Street name on the corner signs",
		usual: "LINDEN ST",
		longest: 18,
	},
	avenueName: {
		means: "Avenue name on the corner signs",
		usual: "7 AVE",
		longest: 18,
	},
	shopName: {
		means: "Words on both faces of the shop",
		usual: "LINDEN MARKET",
		longest: 28,
	},
} as const satisfies WordedValues;
export type Corner = { x: number; z: number; sx: number; sz: number };
type Base = { x: number; z: number; halfX: number; halfZ: number };
export type Streets = {
	outer: Base[];
	long: number;
	deep: number;
	avenue: number;
	street: number;
	walkX: number;
	walkZ: number;
	corners: Corner[];
};
export const LONG = 120,
	DEEP = 64,
	WIDTH = 12,
	DEPTH = 18;
type Lot = Placed & {
	near: boolean;
	lobby?: boolean;
	castIron?: boolean;
	tower?: "spire" | "setbacks";
};
/** Reserve the last shop on the block. Share out the rest of the frontage without a sliver left over. */
export function americanCity(
	values: Readonly<Record<string, unknown>>,
	seed: number,
) {
	seeded(seed);
	const asked = understood(cityValues, values);
	const { avenue, street, district } = asked;
	const corners: Corner[] = [];
	for (const sx of [1, -1])
		for (const sz of [1, -1])
			corners.push({
				sx,
				sz,
				x: sx === 1 ? 0 : avenue,
				z: sz === 1 ? 0 : street,
			});
	const outer: Base[] = [];
	const roads = {
		outer,
		long: LONG,
		deep: DEEP,
		avenue,
		street,
		walkX: avenue * 0.18,
		walkZ: street * 0.22,
		corners,
	};
	const lots: Lot[] = [];
	const anchor = building(
		{
			width: WIDTH,
			depth: DEPTH,
			streets: { front: street, right: avenue },
			year: 1985,
			floors: asked.cornerFloors,
			use: "home",
			skin: "brick",
		},
		seed,
	);
	// Keep the open door and the edge of the awning clear even on the lowest three-storey house.
	anchor.ground = Math.max(3.55, anchor.ground);
	const random = randomOf(seed, 17);
	const shops: Placed[] = [];
	const n = district === "loft" ? 5 : district === "office" ? 4 : 9;
	const weights = Array.from({ length: n }, () => 0.85 + 0.3 * random());
	const rest = weights.reduce((sum, v) => sum + v, 0);
	let end = -WIDTH;
	weights.forEach((w, i) => {
		const width = (w * (LONG - WIDTH)) / rest;
		const office = district === "office";
		const floors = office
			? 14 + Math.floor(14 * random())
			: 4 + Math.floor(3 * random());
		shops.push({
			x: end - width / 2,
			z: -DEPTH / 2,
			quarter: 0,
			building: building(
				{
					width,
					depth: DEPTH,
					streets: { front: street, ...(i === n - 1 && { left: avenue }) },
					year: office ? 2004 : 1980,
					use: office ? "office" : "home",
					floors,
					skin: office ? "granite" : "brick",
				},
				hash(seed, 18, i),
			),
		});
		end -= width;
	});
	// The far end of the avenue stays in view from the turn. The roof rises behind the shop.
	for (let i = 0; i < 4; i++) {
		const depth = DEEP - DEPTH;
		const tower = i === 0;
		lots.push({
			near: true,
			x: -(i + 0.5) * 30,
			z: -DEPTH - depth / 2,
			quarter: 2,
			building: building(
				{
					width: 30,
					depth,
					streets: {
						front: street,
						...(tower ? { left: avenue } : i === 3 ? { right: avenue } : {}),
					},
					year: 2008,
					floors: tower ? 27 : 6 + Math.floor(6 * random()),
					use: tower ? "office" : "home",
					skin: tower ? "curtain" : "brick",
				},
				hash(seed, 19, i),
			),
		});
	}
	// Four close blocks and an outer ring, with no change of detail when the camera turns.
	for (let col = -1; col <= 2; col++)
		for (let row = -1; row <= 2; row++) {
			if (!col && !row) continue;
			const near = col >= 0 && col <= 1 && row >= 0 && row <= 1;
			const made = block(
				{
					...districts[district === "office" ? "midtown" : "downtown"],
					long: LONG,
					deep: DEEP,
					avenue,
					street,
				},
				hash(seed, 20, col, row),
			);
			const cx = col * (LONG + avenue) - LONG / 2,
				cz = row * (DEEP + street) - DEEP / 2;
			if (!near)
				outer.push({
					x: cx,
					z: cz,
					halfX: LONG / 2 + roads.walkX,
					halfZ: DEEP / 2 + roads.walkZ,
				});
			for (const it of made.buildings) {
				const b = it.building;
				const onAvenue = it.quarter % 2 === 1;
				const lobby =
					col === 1 &&
					row === 0 &&
					it.quarter === 3 &&
					Math.abs(it.z + b.width / 2 - DEEP / 2) < 0.001;
				const low =
					!lobby &&
					near &&
					district !== "office" &&
					(!onAvenue || district === "loft" || row === 1);
				const floors = low ? 4 + (b.seed % 4) : Math.min(b.floors, 40);
				const own = building(
					{
						width: b.width,
						depth: b.depth,
						streets: b.streets,
						year: low ? 1982 : b.year,
						use: low ? "home" : b.use,
						floors,
						...(low && { skin: "brick" as const }),
						...(lobby && {
							year: 2007,
							use: "office" as const,
							skin: "curtain" as const,
							floors: Math.max(floors, 23),
						}),
					},
					b.seed,
				);
				lots.push({
					near,
					lobby,
					castIron:
						low &&
						row === 1 &&
						col === 0 &&
						it.quarter === 1 &&
						Math.abs(it.z - b.width / 2 + DEEP / 2) < 0.001,
					x: it.x + cx,
					z: it.z + cz,
					quarter: it.quarter,
					building: own,
				});
			}
		}
	// Each road runs into a cross street beyond the outer blocks, instead of ending against the horizon.
	for (const sign of [-1, 1])
		for (const across of [true, false]) {
			const end = across ? 2 * (avenue + LONG) : 2 * (street + DEEP);
			const width = across ? street : avenue;
			outer.push({
				x: avenue / 2 + (across ? sign * (end + 20) : 0),
				z: street / 2 + (across ? 0 : sign * (end + 20)),
				halfX: across ? 17 : 2.5 * width,
				halfZ: across ? 2.5 * width : 17,
			});
			for (let k = -2; k <= 2; k++) {
				const x = avenue / 2 + (across ? sign * (end + 20) : k * width),
					z = street / 2 + (across ? k * width : sign * (end + 20));
				const quarter = across ? (sign > 0 ? 3 : 1) : sign > 0 ? 2 : 0;
				const tower =
					k === 0 && sign < 0 ? (across ? "setbacks" : "spire") : undefined;
				const floors = 10 + Math.floor(random() * 18);
				lots.push({
					near: false,
					tower,
					x,
					z,
					quarter,
					building: building(
						{
							width,
							depth: 28,
							streets: { front: width },
							year: 1990,
							use: "office",
							floors:
								tower === "spire"
									? 19
									: tower
										? 28
										: Math.abs(k) === 1 && sign < 0
											? Math.min(floors, 13)
											: floors,
						},
						hash(seed, 26, sign, k, +across),
					),
				});
			}
		}
	const door = -asked.door;
	const stores = shopRow(lots, roads);
	const sheds = shedsFor(
		asked.sheds,
		roads,
		shops,
		stores,
		lots.find((it) => it.lobby),
	);
	const lights = fittings(
		roads,
		door,
		seed,
		highOf(anchor),
		stores,
		shops,
		sheds,
	);
	const entrance = { at: [door, 0, 0], out: [0, 0, 1], width: 1.48 } as const;
	// Keep both lanes clear of displays, street furniture and the slopes to the crossings.
	const walk = [
		{ x0: -24, x1: 3.2, z0: 0.8, z1: 3.2 },
		{ x0: 0.8, x1: 3.2, z0: -8, z1: 3.2 },
	];
	return {
		asked,
		seed,
		roads,
		stores,
		sheds,
		anchor,
		door,
		entrance,
		walk,
		shops,
		lots,
		...lights,
	};
}
export type City = ReturnType<typeof americanCity>;
export type { Furniture };
