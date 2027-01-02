/** East = +x, south = +z. A frontage spans one to three intervals, numbered from the tower. */
import { city, onApproach, wallFloor, drainEnd, bridgeAt } from "./city";
import { seeded } from "../../limits";
import { randomOf } from "../../random";
import { understood, type Asked } from "../../values";
import type { P } from "../../house/pieces";

const fields = {
	street: {
		means: "Clear width between the plots",
		least: 9,
		most: 12,
		usual: 10,
	},
	bays: {
		means: "Intervals in the front row",
		least: 6,
		most: 10,
		whole: true,
		usual: 8,
	},
	focus: {
		means: "Shop on the west approach",
		of: ["wine", "grain", "silk"],
		usual: "wine",
	},
} as const;
export type MarketOptions = Partial<Asked<typeof fields>>;
export type Trade = Asked<typeof fields>["focus"] | "shut" | "pottery";
export type Shop = {
	x: number;
	start: number;
	count: number;
	trade: Trade;
	variant: number;
};
export type Row = {
	x: number;
	z: number;
	turn: number;
	bays: number;
	style: number;
	shops: Shop[];
};
type Rect = readonly [
	x: number,
	z: number,
	halfWidth: number,
	halfDepth: number,
];
const trades: Trade[] = ["wine", "grain", "silk", "pottery", "shut"];
export const sides = [-1, 1] as const;

function stalls(
	seed: number,
	quarter: number,
	band: number,
	bays: number,
	focus: Trade,
	west: boolean,
) {
	const shops: Shop[] = [];
	const feature = quarter === 0 && !band;
	// Preserve the marked shop and both adjacent stalls even when the row is extended.
	for (let start = 0; start < bays;) {
		const rand = randomOf(seed, quarter, band, start);
		const count =
			start + 1 < bays && !(feature && start <= 4) && rand() < 0.37
				? band &&
					start + 2 < bays &&
					randomOf(seed, quarter, band, start, 43)() < 0.32
					? 3
					: 2
				: 1;
		const trade =
			feature && start === 3
				? focus
				: feature && start === 2
					? "grain"
					: feature && start === 4
						? "silk"
						: trades[Math.floor(rand() * trades.length)]!;
		const variant = feature && start === 3 ? 0 : Math.floor(rand() * 3);
		shops.push({
			x: (west ? -1 : 1) * (start + count / 2 - bays / 2) * 3,
			start,
			count,
			trade,
			variant,
		});
		start += count;
	}
	return shops;
}
export function hanMarket(options: MarketOptions = {}, seed = 41) {
	seeded(seed);
	if (!options || typeof options !== "object" || Array.isArray(options))
		throw new RangeError("Expected market options");
	const values = understood(fields, options);
	const { street, bays, focus } = values;
	const h = street / 2,
		X = h + 8 + 3 * bays,
		Z = h + 24;
	const blocks: Rect[] = [
		[0, 0, 3.55, 4.05],
		[-4.07, 0, 0.53, 1.56],
	];
	const rows: Row[] = [];
	for (const i of sides)
		for (const j of sides)
			for (let k = 0; k < 3; k++) {
				const n = k ? bays + 1 : bays;
				const x = i * (h + (k ? 0 : 4) + 1.5 * n),
					z = j * (h + 2 + k * 8);
				const shops = stalls(seed, i + 1 + (j + 1) / 2, k, n, focus, i === j);
				const style = (Math.floor(randomOf(seed, i, j, 831)() * 3) + k) % 3;
				rows.push({ x, z, turn: j === 1 ? Math.PI : 0, bays: n, style, shops });
				// The arcade's floor, front jars and rear timber uprights.
				if (j < 0 || !k)
					for (const sign of sides)
						blocks.push([
							x + sign * (1.5 * n + 0.24),
							z - j * 2.413,
							0.765,
							0.78,
						]);
				const extra = style * 0.09;
				blocks.push([x, z - j * (0.18 - extra), 1.5 * n + 0.59, 2.8 + extra]);
			}
	for (const i of sides)
		for (const j of sides) blocks.push([i * (X - 1.36), 2.69 * j, 0.765, 0.78]);
	const house = -X - 8;
	// Courtyard coordinates are relative to the centre of its eastern enclosure wall.
	blocks.push(
		[house - 9, -5, 5.52, 2.81],
		[house - 14.9, 0.4, 1.11, 3.14],
		[house - 9, 4.2, 3.57, 0.64],
		[house - 4, 7.3, 1.05, 0.97],
		[house - 12, 8.28, 1.74, 0.89],
		[house - 2.3, -5, 1, 1],
		...[2.44, 5.29, -4.07].map((z): Rect => [house - 0.87, z, 0.78, 0.78]),
	);
	const target = -(h + 4 + 3.5 * 3);
	const route: P[] = [
		[house - 8, 1],
		[house - 6, -1.5],
		[house - 3, -1.5],
		[house + 2, -1.5],
		[-X - 3, 0],
		[-X + 2, 0],
		[target, -h + 1.95],
		[-11, 0],
		[-7, -2],
		[-7, -6],
		[-7, -h - 6],
		[-X + 2.56, -h - 6],
		[-X + 2.56, 0],
		[-X - 3, 0],
	];
	const crossing: P[] = [
		[-X - 3, 0],
		[-11, 0],
		[-7, 2],
		[-6, 6],
		[6, 6],
		[7, 2],
		[11, 0],
		[X + 4, 0],
		[city.x + 32, 0],
	];
	return {
		version: 1,
		city,
		seed,
		values,
		h,
		X,
		Z,
		blocks,
		rows,
		house,
		target,
		route,
		crossing,
	};
}
export type Market = ReturnType<typeof hanMarket>;
/** Narrow covered drains run at the edge of the crowned road. */
export function crown(h: number, z: number) {
	return 0.055 * Math.max(0, 1 - Math.abs(z) / (h - 1));
}
/** Floor for a walker with a 30 cm shoulder radius. The well and the tower steps are solid. */
export function marketFloor(p: Market, x: number, z: number) {
	const { X, Z, house, h } = p,
		u = x - house,
		a = Math.abs(x),
		b = Math.abs(z);
	if (!Number.isFinite(x + z)) return;
	if (x > X + 1.58) {
		const y = wallFloor(x, z);
		if (y !== undefined) return y;
		if (!onApproach(x, z)) return;
		if (Math.abs(-z - city.z - city.gate.sill) < 0.268) return 0.099;
		if (x > X + 3.7 && x < drainEnd + 0.3 && Math.abs(b - (h - 0.812)) < 0.47) {
			if (!bridgeAt(x, 0.3)) return;
			if (Math.abs(b - (h - 0.812)) < 0.232) return 0.056;
		}
	} else if (u < 0.59) {
		if (u < -15.4 || z < -8.4 || z > 9.4) return;
		if (u > -1.64 && Math.abs(z + 1.5) > 1.09) return;
	} else if (a >= X - 1.58) {
		if (a <= X + 1.58) {
			if (b > 1.55) return;
		} else if (b > 12) return;
	} else if (b > Z - 0.61) return;
	for (const [cx, cz, w, d] of p.blocks)
		if (Math.abs(x - cx) < w + 0.3 && Math.abs(z - cz) < d + 0.3) return;
	if (Math.abs(x - city.x - city.gate.sill) < 0.268) return 0.099;
	if (Math.abs(x) <= X - 3 && Math.abs(b - (h - 0.812)) < 0.179) return 0.0445;
	if (u >= -2.326 && u <= 2.364 && Math.abs(z + 1.5) < 0.851) return 0.1005;
	return crown(h, z) * Math.max(0, Math.min(1, (x + X + 6) / 3));
}
export function advance(p: Market, from: P, dx: number, dz: number): P {
	let [x, z] = from;
	if (!Number.isFinite(dx + dz)) throw new RangeError("Invalid walk");
	const steps = Math.ceil(Math.hypot(dx, dz) / 0.08);
	for (let k = 0; k < steps; k++) {
		if (marketFloor(p, x + dx / steps, z) !== undefined) x += dx / steps;
		if (marketFloor(p, x, z + dz / steps) !== undefined) z += dz / steps;
	}
	return [x, z];
}
export function restoreMarket(data: unknown) {
	if (
		!data ||
		typeof data !== "object" ||
		!("version" in data) ||
		data.version !== 1 ||
		!("seed" in data) ||
		typeof data.seed !== "number" ||
		!("values" in data) ||
		!data.values ||
		typeof data.values !== "object" ||
		!("street" in data.values) ||
		!("bays" in data.values) ||
		!("focus" in data.values)
	)
		throw new RangeError("配置の版または形式が違います");
	return hanMarket(data.values as MarketOptions, data.seed);
}
