/** Where trees stand round a castle: none before walls that somebody still watches from, nor on the road. */
import { randomOf } from "../random";
import { fbm2 } from "../value-noise";
import { smooth, type V } from "../vector";
import { gap, isInside, offLine, offRim, type P } from "./ground";
import type { Castle } from "./index";
import type { Region } from "./values";

/** How high each of them grows, on the mean: lower than in a forest, for the wind blows round a castle. */
const heights = {
	oak: 9.5,
	ash: 10,
	birch: 9,
	poplar: 14,
	willow: 7.5,
	spruce: 12,
	larch: 11,
	pine: 9.5,
	cypress: 8.5,
	olive: 4.5,
	laurel: 5,
} as const;
export type Sort = keyof typeof heights;
export type Tree = { at: V; high: number; sort: Sort };
/** What grows in a region, by its share, and what does where the ground is wet. */
const grows: Record<
	Region,
	{ dry: readonly (readonly [Sort, number])[]; wet: readonly Sort[] }
> = {
	wales: {
		dry: [
			["oak", 0.5],
			["ash", 0.3],
			["birch", 0.12],
			["pine", 0.08],
		],
		wet: ["willow", "ash"],
	},
	loire: {
		dry: [
			["oak", 0.52],
			["ash", 0.24],
			["poplar", 0.14],
			["birch", 0.1],
		],
		wet: ["willow", "poplar"],
	},
	castile: {
		dry: [
			["pine", 0.46],
			["oak", 0.28],
			["olive", 0.18],
			["cypress", 0.08],
		],
		wet: ["poplar", "ash"],
	},
	bavaria: {
		dry: [
			["spruce", 0.62],
			["larch", 0.12],
			["ash", 0.18],
			["birch", 0.08],
		],
		wet: ["willow", "birch"],
	},
	baltic: {
		dry: [
			["pine", 0.45],
			["birch", 0.34],
			["oak", 0.13],
			["spruce", 0.08],
		],
		wet: ["willow", "birch"],
	},
	levant: {
		dry: [
			["olive", 0.42],
			["cypress", 0.28],
			["pine", 0.17],
			["laurel", 0.13],
		],
		wet: ["laurel", "poplar"],
	},
};
/** All that may grow in a region. */
export const sortsOf = (region: Region): Sort[] => [
	...new Set([
		...grows[region].dry.map(([sort]) => sort),
		...grows[region].wet,
	]),
];
/** How far out trees stand one by one. */
export const FAR = 620;

const dry = ({ values: { region } }: Castle) =>
	region === "castile" || region === "levant";
/** How wooded the land is there, 0 to 1. */
export const wooded = (c: Castle, x: number, z: number) =>
	smooth(
		dry(c) ? 0.55 : 0.47,
		dry(c) ? 0.7 : 0.6,
		0.68 * fbm2(x / 118 + 60, z / 118 + 60, c.seed + 9) +
			0.32 * fbm2(x / 31 + 20, z / 31 + 20, c.seed + 5) +
			0.05 * Math.min(1, Math.hypot(x, z) / 500),
	);

export function woodsOf(c: Castle, tries = 13000): Tree[] {
	const r = randomOf(c.seed, 97);
	const { region, state, age } = c.values;
	const watched = state === "used" && age !== "romantic" && age !== "palace";
	const clear = watched ? 46 : state === "ruin" ? 7 : 22;
	const { dry: inland, wet } = grows[region];
	const road = c.road.filter((_, i) => i % 3 === 0).map(({ at }) => at);
	const middle = c.wards[0]!.rim[0]!;
	const out: Tree[] = [];
	for (let n = 0; n < tries; n++) {
		const a = r() * 2 * Math.PI;
		// (Closer to one another where one walks: what is far off hides what is behind it.)
		const d = 16 + (FAR - 16) * r() ** 0.8;
		const at: P = [Math.cos(a) * d, Math.sin(a) * d];
		const [grove, size, kind] = [r(), r(), r()];
		if (grove > wooded(c, ...at) + 0.012) continue;
		if (d < 330) {
			if (
				gap(at, middle) < 200 &&
				c.wards.some(({ rim }) => isInside(rim, at) || offRim(rim, at) < clear)
			)
				continue;
			if (road.some((p) => gap(p, at) < 7.5)) continue;
			if (c.spans.some(({ a, b }) => offLine(at, a, b) < 9)) continue;
			if (c.barbican && offRim(c.barbican.rim, at) < 14) continue;
		}
		const y = c.ground(...at);
		if (y < c.water + 0.7) continue;
		const slope =
			Math.hypot(
				c.ground(at[0] + 2, at[1]) - y,
				c.ground(at[0], at[1] + 2) - y,
			) / 2;
		if (slope > 0.95) continue;
		// (Trees of a kind stand together: what comes up is of those that stand there.)
		const share = Math.min(
			0.999,
			Math.max(
				0,
				0.55 * kind +
					0.45 *
						smooth(0.3, 0.7, fbm2(at[0] / 46 + 7, at[1] / 46 + 7, c.seed + 3)),
			),
		);
		let [left, sort]: [number, Sort] = [share, inland[0]![0]];
		for (const [own, much] of inland) {
			sort = own;
			if ((left -= much) < 0) break;
		}
		if (y < c.water + 2.4) sort = wet[Math.floor(kind * wet.length)]!;
		out.push({
			at: [at[0], y, at[1]],
			high: heights[sort] * (0.65 + 0.75 * size),
			sort,
		});
	}
	return out;
}
