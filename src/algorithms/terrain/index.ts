/**
 * The ground things stand on. `terrain(values, seed)` tells of any place how high it is and what covers it; it reads
 * nothing but the algorithms' own files, and needs no page and no three.js. The wide kinds are land that a castle stands
 * on, hundreds of metres across; those by the water are for people to walk on, down to the mounds in the turf.
 */
import { both, counted, listed, seeded, within } from "../limits";
import { hash2, noise2 } from "../value-noise";
import { gently, mix, smooth, type V } from "../vector";
import { type Keep, offKeep, offWay, type P, type Way } from "./bits";
import { shoreKinds, shores, type ShoreKind } from "./shores";
import { landOf, wideKinds, type WideKind } from "./wide";

export type { Keep, P, Way } from "./bits";

export const terrainKinds = [...wideKinds, ...shoreKinds] as const;
export type TerrainKind = WideKind | ShoreKind;
export type TerrainValues = {
	kind: TerrainKind;
	/** How high it rises, as a part of what is usual for it. */
	relief?: number;
	/** How far frost has heaved the turf up into mounds, 0 to 1. Not for the wide kinds. */
	hummocks?: number;
	/** Metres across; only for a skerry. */
	across?: number;
	/** Metres from the middle to the water's edge; only for a farm on a fjord or a strand. */
	away?: number;
	/** Places that are to be level, and ways that feet have worn. */
	keep?: readonly Keep[];
	ways?: readonly Way[];
};

/** What one sees of the ground at a place: shares, that come to 1. */
export const covers = [
	"turf",
	"heath",
	"rock",
	"shingle",
	"sand",
	"weed",
	"trodden",
	"moss",
] as const;
export type Cover = Record<(typeof covers)[number], number>;
/** A stone, or a heap of them, that lies there. */
export type Boulder = {
	at: P;
	across: number;
	form: "granite" | "sandstone" | "fieldstone";
	pattern: "single" | "outcrop" | "pebbles";
};
/** What grows there: a tuft of grass, or a low bush. */
export type Plant = {
	at: V;
	sort: "grass" | "sedge" | "bush";
	/** Metres high, and radians turned. */
	tall: number;
	turn: number;
	/** 0 fresh to 1 withered; and how many times as broad as usual, to stand for those left out beside it. */
	dry: number;
	broad: number;
	/** Nobody comes near enough to see how its blades bend. */
	far?: boolean;
};
export type Area = { at?: P; wide: number; deep: number };
/** Where one looks from: they stand close `full` metres round it, and further off ever more thinly. */
export type Seen = { from: P; full: number };
export type Terrain = {
	/** How high the ground is, in metres. */
	height(x: number, z: number): number;
	/** How high the water stands (far below everything if there is none), and how high the hills go that shut the view. */
	water: number;
	far: number;
	/** `up`: how far the ground there looks up, 1 where it is level; worked out if not given. */
	cover(x: number, z: number, up?: number): Cover;
	boulders(area: Area): Boulder[];
	/** `each`: about so many metres from plant to plant. */
	plants(area: Area, each: number, seen?: Seen): Plant[];
};

function check(
	{
		kind,
		relief = 1,
		hummocks = 0.5,
		across,
		away,
		keep = [],
		ways = [],
	}: TerrainValues,
	seed: number,
) {
	seeded(seed);
	if (!(terrainKinds as readonly string[]).includes(kind))
		throw new RangeError(
			`kind is one of ${terrainKinds.join(", ")}, not ${String(kind)}`,
		);
	within("relief", relief, 0.3, 2);
	within("hummocks", hummocks, 0, 1);
	if (across !== undefined) {
		if (kind !== "skerry")
			throw new RangeError("only a skerry is so many metres across");
		within("across", across, 8, 80);
	}
	if (away !== undefined) {
		if (kind !== "fjord-farm" && kind !== "strand")
			throw new RangeError(
				"only a farm or a strand lies so far from the water",
			);
		within("away", away, 6, 60);
	}
	listed("level places", keep, 0, 40);
	for (const k of keep) {
		both("the middle of a level place", k.at, -1e5, 1e5);
		within("a level place's length", k.long, 0.1, 500);
		within("a level place's width", k.wide, 0.1, 500);
		within("soft", k.soft ?? 2, 0.05, 50);
		within("trodden", k.trodden ?? 0, 0, 1);
	}
	listed("ways", ways, 0, 40);
	for (const w of ways) {
		listed("places along a way", w.points, 2, 1000);
		for (const p of w.points) both("a place along a way", p, -1e5, 1e5);
		within("a way's width", w.wide, 0.1, 20);
	}
}

/** The ground these values and this seed make: the same to the last bit each time on the same engine. */
export function terrain(values: TerrainValues, seed: number): Terrain {
	check(values, seed);
	const { kind, relief = 1, hummocks = 0.5, across = 24, away } = values;
	const { keep = [], ways = [] } = values;
	const wide = (wideKinds as readonly string[]).includes(kind)
		? landOf(kind as WideKind, relief, seed)
		: undefined;
	const shore = wide
		? undefined
		: shores[kind as ShoreKind]({ relief, hummocks, across, away }, seed);
	const { water, far } = (wide ?? shore)!;
	const lie = (x: number, z: number) =>
		shore?.lie(x, z) ?? {
			high: wide!.height(x, z),
			mound: 0,
			bare: 0,
			field: 0.5,
			inland: 99,
		};
	// (Each level place is as high as the land in its middle, unless it is told how high.)
	const levels = keep.map((k) => ({
		...k,
		soft: k.soft ?? 2,
		high: k.high ?? lie(...k.at).high,
	}));
	/** The land there, and how far it is levelled and trodden. */
	const at = (x: number, z: number) => {
		const own = lie(x, z);
		let { high } = own;
		let [level, trodden] = [0, 0];
		for (const k of levels) {
			const off = offKeep(k, x, z);
			if (off > k.soft) continue;
			const w = 1 - gently(off / k.soft);
			high = mix(high, k.high, w);
			level = Math.max(level, w);
			trodden = Math.max(trodden, (k.trodden ?? 0) * w);
		}
		for (const w of ways) {
			const off = offWay(w, x, z);
			if (off > w.wide * 1.6) continue;
			const rag = 0.3 * w.wide * (noise2(x * 1.3, z * 1.3, seed + 60) - 0.5);
			const worn = 1 - smooth(0.3 * w.wide, 0.95 * w.wide, off + rag);
			high -= 0.045 * worn * (1 - level);
			trodden = Math.max(trodden, 0.85 * worn);
		}
		return {
			...own,
			high: high + own.mound * (1 - 0.88 * level) * (1 - 0.8 * trodden),
			trodden,
			bare: own.bare * (1 - level),
		};
	};
	const height = (x: number, z: number) => at(x, z).high;

	function cover(x: number, z: number, up?: number): Cover {
		const own = at(x, z);
		const e = 0.12;
		const level =
			up ??
			1 /
				Math.hypot(
					1,
					(height(x + e, z) - own.high) / e,
					(height(x, z + e) - own.high) / e,
				);
		const n = noise2(x / 1.3, z / 1.3, seed + 70);
		const m = noise2(x * 2.9, z * 2.9, seed + 71);
		const over = own.high - water;
		let left = 1;
		const take = (share: number) => {
			const got = left * Math.min(1, Math.max(0, share));
			left -= got;
			return got;
		};
		// From what lies on top to what is under it.
		const wet =
			water > -90 ? 1 - smooth(0.02, 0.3, over + 0.24 * (n - 0.5)) : 0;
		const weed = take(
			wet * smooth(-1.6, -0.2, over) * smooth(0.36, 0.62, 0.6 * n + 0.4 * m),
		);
		const rock = take(
			Math.max(
				own.bare * smooth(0.16, 0.5, own.bare + 0.5 * (m - 0.5)),
				smooth(0.8, 0.62, level + 0.1 * (n - 0.5)) * (shore ? 0.9 : 1),
			),
		);
		const washed = shore
			? 1 -
				smooth(
					shore.beach === "sand" ? 4.2 : 2.6,
					shore.beach === "sand" ? 5.4 : 3.8,
					own.inland + 1.2 * (n - 0.5),
				)
			: 1 - smooth(-0.1, 0.5, over);
		const strewn = take(washed);
		const sand = shore?.beach === "sand" ? strewn : 0;
		const trodden = take(
			own.trodden * smooth(0.18, 0.55, own.trodden * 0.7 + 0.5 * n),
		);
		const moss = take(
			0.55 *
				smooth(0.58, 0.8, noise2(x / 3.7, z / 3.7, seed + 72)) *
				(1 - own.field * 0.6),
		);
		const turf = take(smooth(0.3, 0.7, own.field + 0.35 * (n - 0.5)));
		return {
			turf,
			heath: left,
			rock,
			shingle: strewn - sand,
			sand,
			weed,
			trodden,
			moss,
		};
	}

	/** A place in each square of an area, somewhere within it, with numbers of its own. */
	function* spots(
		{ at: [cx, cz] = [0, 0], wide: w, deep }: Area,
		each: number,
		own: number,
	) {
		within("an area's width", w, 0.1, 2000);
		within("an area's depth", deep, 0.1, 2000);
		within("the distance from one to the next", each, 0.02, 500);
		counted("places", Math.ceil(w / each) * Math.ceil(deep / each), 1, 400_000);
		const [i0, i1] = [
			Math.floor((cx - w / 2) / each),
			Math.ceil((cx + w / 2) / each),
		];
		const [j0, j1] = [
			Math.floor((cz - deep / 2) / each),
			Math.ceil((cz + deep / 2) / each),
		];
		for (let j = j0; j < j1; j++)
			for (let i = i0; i < i1; i++) {
				const k = (n: number) => hash2(i, j, seed + own + n);
				const [x, z] = [(i + k(0)) * each, (j + k(1)) * each];
				if (Math.abs(x - cx) > w / 2 || Math.abs(z - cz) > deep / 2) continue;
				yield { x, z, k };
			}
	}
	return {
		height,
		water,
		far,
		cover,
		boulders(area) {
			const out: Boulder[] = [];
			if (!shore) return out;
			// Such as the ice let fall, here and there.
			for (const { x, z, k } of spots(area, 5.2, 100)) {
				const own = at(x, z);
				if (own.trodden > 0.05 || own.inland < 1 || k(2) > 0.4) continue;
				if (levels.some((l) => offKeep(l, x, z) < 1.2)) continue;
				out.push({
					at: [x, z],
					across: 0.35 + 1.5 * k(3) ** 3,
					form: k(4) < 0.8 ? "granite" : "sandstone",
					pattern: k(5) < 0.3 ? "outcrop" : "single",
				});
			}
			if (shore.beach === "sand") return out;
			// And such as the sea has rolled together along its edge.
			for (const { x, z, k } of spots(area, 1.15, 200)) {
				const { inland } = at(x, z);
				if (inland < -1.6 || inland > 3.6 || k(2) > 0.62) continue;
				out.push({
					at: [x, z],
					across: 0.16 + 0.75 * k(3) ** 2.4,
					form: "fieldstone",
					pattern: k(5) < 0.35 ? "pebbles" : "single",
				});
			}
			return out;
		},
		plants(area, each, seen) {
			const out: Plant[] = [];
			if (!shore) return out;
			for (const { x, z, k } of spots(area, each, 300)) {
				const off = seen
					? Math.hypot(x - seen.from[0], z - seen.from[1]) / seen.full
					: 0;
				const left = Math.min(1, Math.max(0.04, off ** -1.5));
				if (k(7) > left) continue;
				if (levels.some((l) => l.clear && offKeep(l, x, z) < 0)) continue;
				const c = cover(x, z);
				const grows = c.turf + 0.75 * c.heath + 0.3 * c.moss + 0.12 * c.trodden;
				if (k(2) > grows) continue;
				const clump = noise2(x / 1.9, z / 1.9, seed + 73);
				const heath = c.heath / (c.turf + c.heath + 1e-6);
				out.push({
					at: [x, height(x, z), z],
					sort: k(3) < 0.12 + 0.4 * heath ? "sedge" : "grass",
					tall:
						(0.05 + 0.09 * k(4) ** 1.5 + 0.12 * smooth(0.52, 0.85, clump)) *
						(1 - 0.5 * c.trodden),
					turn: k(5) * Math.PI * 2,
					dry: Math.min(
						1,
						0.05 + 0.35 * k(6) + 0.35 * smooth(0.45, 0.8, clump) + 0.3 * heath,
					),
					broad: Math.min(2.2, left ** -0.5),
					far: off > 1.3,
				});
			}
			// Birch and willow, no higher than one's knee, where nobody mows.
			for (const { x, z, k } of spots(area, 1.7, 400)) {
				const own = at(x, z);
				const c = cover(x, z);
				if (own.field > 0.45 || c.heath < 0.4 || k(2) > 0.62) continue;
				if (levels.some((l) => offKeep(l, x, z) < 2)) continue;
				out.push({
					at: [x, own.high, z],
					sort: "bush",
					tall: 0.28 + 0.55 * k(3) ** 1.6,
					turn: k(4) * Math.PI * 2,
					dry: k(5),
					broad: 1,
				});
			}
			return out;
		},
	};
}
