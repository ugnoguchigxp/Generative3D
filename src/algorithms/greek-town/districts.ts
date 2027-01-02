/** A district has its own local x, from west to east. The middle of the road is z=0 at the old town. */
import { counted } from "../limits";
import { randomOf } from "../random";
import { plantingFor, type Plant } from "./planting";
import type { GreekTown } from "./plan";
import { trades, type Trade } from "./south";

export const poleis = [
	"athens",
	"sparta",
	"corinth",
	"syracuse",
	"thebes",
] as const;
export type Polis = (typeof poleis)[number];
export const scenes = [
	"auto",
	"landmark",
	"market",
	"homes",
	"garden",
	"square",
	"court",
	"workshop",
	"terrace",
	"local",
] as const;
export type Setting = (typeof scenes)[number];
export const profiles = {
	athens: {
		local: "弁論の石段",
		width: 7,
		bays: 10,
		name: "アテナイ",
		landmark: "柱廊の広場",
		upper: 0.38,
		tile: 0.82,
		density: 4,
		rise: 1.4,
		bend: 2.4,
		half: 3.5,
		rock: 18,
	},
	sparta: {
		local: "水路と葡萄棚",
		width: 9,
		bays: 6,
		name: "スパルタ",
		landmark: "集落の訓練場",
		upper: 0.09,
		tile: 0.54,
		density: 2,
		rise: 0.65,
		bend: 3.6,
		half: 4.1,
		rock: 45,
	},
	corinth: {
		local: "陶器の荷造り場",
		width: 5,
		bays: 12,
		name: "コリントス",
		landmark: "陶工の窯場",
		upper: 0.67,
		tile: 0.95,
		density: 5,
		rise: 1.15,
		bend: 1.9,
		half: 2.95,
		rock: 28,
	},
	syracuse: {
		local: "沖へ延びる漁師の桟橋",
		width: 7,
		bays: 9,
		name: "シラクサ",
		landmark: "島を望む船着き場",
		upper: 0.49,
		tile: 0.91,
		density: 4,
		rise: 0,
		bend: 1.55,
		half: 3.4,
		rock: 14,
	},
	thebes: {
		local: "城壁の見張り台",
		width: 7,
		bays: 9,
		name: "テーバイ",
		landmark: "高台の城門",
		upper: 0.32,
		tile: 0.69,
		density: 3,
		rise: 2.22,
		bend: 2.6,
		half: 3.1,
		rock: 25,
	},
} as const;
export const centre = { west: -32, east: 176, z: 38.5 };
export const span = 64;
export const districtAt = (x: number) =>
	x < centre.west
		? Math.floor((x - centre.west) / span)
		: x >= centre.east
			? 1 + Math.floor((x - centre.east) / span)
			: 0;
export const startOf = (n: number) =>
	n > 0 ? centre.east + (n - 1) * span : centre.west + n * span;
export type StreetChoice = { number: number; scene: Setting };
export function checkChoice({ number, scene }: StreetChoice) {
	counted("district", number, -2147483647, 2147483647);
	if (!number || !scenes.includes(scene))
		throw new RangeError("Choose a non-zero district and a known scene");
}
type Level = { z: number; y: number; half: number };
type Lot = {
	x: number;
	z: number;
	y: number;
	width: number;
	height: number;
	side: number;
	trade?: Trade;
	porch: boolean;
	tile: boolean;
};
export type Branch = {
	kind: "court" | "workshop" | "terrace" | "local";
	x: number;
	side: number;
	steps: number;
};
export const stairStart = 1.2,
	tread = 0.36,
	riser = 0.16;
export const landing = (b: Branch) => stairStart + b.steps * tread;
export type District = {
	branch?: Branch;
	grove: boolean;
	polis: Polis;
	number: number;
	seed: number;
	scene: Exclude<Setting, "auto">;
	name: string;
	west: Level;
	middle: Level;
	east: Level;
	lots: Lot[];
	trees: Plant[];
	quay: boolean;
};
const labels = {
	market: "商店街",
	homes: "住宅街",
	garden: "果樹園",
	square: "小広場",
	court: "路地奥の中庭",
	workshop: "染織の仕事場",
	terrace: "丘の見晴らし台",
};
type Everyday = Exclude<District["scene"], "landmark">;
// Near the centre introduce the local trades first. Farther out, districts of
// 6–10 blocks alternate between busy and open areas, in either direction.
const neighbourhoods: Record<Polis, Everyday[]> = {
	athens: [
		"square",
		"court",
		"local",
		"terrace",
		"market",
		"homes",
		"garden",
		"workshop",
	],
	sparta: [
		"garden",
		"homes",
		"terrace",
		"local",
		"court",
		"square",
		"workshop",
		"market",
	],
	corinth: [
		"workshop",
		"local",
		"market",
		"court",
		"homes",
		"square",
		"terrace",
		"garden",
	],
	syracuse: [
		"local",
		"market",
		"workshop",
		"square",
		"terrace",
		"court",
		"homes",
		"garden",
	],
	thebes: [
		"terrace",
		"local",
		"homes",
		"garden",
		"square",
		"workshop",
		"court",
		"market",
	],
};
function use(polis: Polis, seed: number, n: number): District["scene"] {
	if (n === 1) return "landmark";
	const i = n > 0 ? n - 2 : -n - 1;
	const city = poleis.indexOf(polis);
	const preferred = neighbourhoods[polis];
	const direction = Math.sign(n);
	const offset = (k: number) =>
		k === 0
			? 0
			: 8 * k + Math.floor(randomOf(seed, city, direction, k, 561)() * 3) - 1;
	let group = Math.floor(i / 8);
	if (i < offset(group)) group--;
	else if (i >= offset(group + 1)) group++;
	const r = randomOf(seed, direction, city, group, 933);
	const busy =
		r() < 0.5
			? ["workshop", "court", "market", "homes"]
			: ["terrace", "garden", "square", "local"];
	// Weighted draws without replacement within the last few stops. The last
	// stop and the first in the next district use disjoint pools.
	const length = offset(group + 1) - offset(group);
	const recent: Everyday[] = [];
	for (let j = 0; j <= i - offset(group); j++) {
		const options = preferred.flatMap((scene, k) => {
			if (
				(j === 0 && k > 4) ||
				(j === length - 1 && k < 5) ||
				recent.includes(scene)
			)
				return [];
			const weight =
				(k < 4 ? 4 : k < 6 ? 2 : 1) * (busy.includes(scene) ? 3 : 1);
			return Array<Everyday>(weight).fill(scene);
		});
		recent.push(options[Math.floor(r() * options.length)]!);
		if (recent.length > (group === 0 && j < 4 ? 4 : 2))
			recent.splice(0, recent.length - 2);
	}
	return recent.at(-1)!;
}
function blend(a: Level, b: Level, t: number): Level {
	return {
		z: a.z + (b.z - a.z) * t,
		y: a.y + (b.y - a.y) * t,
		half: a.half + (b.half - a.half) * t,
	};
}
// Horizontal terraces for entrances and places to stand, with a level landing at both joins.
export const breaks = [0, 2, 16, 48, 62, 64] as const;
export function roadAt(d: District, x: number): Level {
	return x <= 2
		? d.west
		: x < 16
			? blend(d.west, d.middle, (x - 2) / 14)
			: x <= 48
				? d.middle
				: x < 62
					? blend(d.middle, d.east, (x - 48) / 14)
					: d.east;
}
export function district(
	t: GreekTown,
	n: number,
	scene: Setting = "auto",
): District {
	checkChoice({ number: n, scene });
	const { polis, upper, roof } = t.values,
		p = profiles[polis],
		seed = t.seed;
	const kind = scene === "auto" ? use(polis, seed, n) : scene;
	const sight = kind === "landmark";
	const quay = polis === "syracuse";
	const city = poleis.indexOf(polis);
	const phase = randomOf(seed, city, 510)() * Math.PI * 2;
	const ridge = (i: number) => p.rise * (1 - Math.cos(i * 0.64)) * 1.41;
	const meander = (i: number) =>
		p.bend *
		(Math.sin(i * 0.87 + phase) - Math.sin(phase)) *
		(quay ? 0.43 : 0.8);

	const inland: Level = { z: 0, y: 0, half: 2.5 };
	// The neighbouring district calls this with the very same boundary number.
	function boundary(i: number): Level {
		if (!i) return inland;
		const r = randomOf(seed, city, 731, i);
		return {
			z: meander(i) + (r() - 0.5) * p.bend * 0.74,
			y: ridge(i) + r() * p.rise * 0.28,
			half: p.half - 0.6 + r() * 0.8,
		};
	}
	const west = boundary(n < 0 ? n : n - 1),
		east = boundary(n < 0 ? n + 1 : n);
	const r = randomOf(seed, 411, n, poleis.indexOf(polis));
	const i = n - Math.sign(n) * 0.5;
	const grade = ridge(i) + p.rise * (sight ? 0.72 : r() * 0.55);
	const middle: Level = {
		z: meander(i) + (r() - 0.5) * p.bend * (quay ? 1.1 : 1.84),
		y: Math.max(
			Math.max(west.y, east.y) - 2.44,
			Math.min(grade, Math.min(west.y, east.y) + 2.44),
		),
		half: Math.max(
			2.46,
			p.half +
				(r() - 0.5) * 0.82 +
				(kind === "market" ? -0.36 : kind === "square" ? 0.83 : 0),
		),
	};
	const branch: Branch | undefined =
		kind === "local" ||
		kind === "terrace" ||
		kind === "court" ||
		kind === "workshop"
			? {
					kind,
					x: 29 + Math.floor(r() * 7),
					side: kind === "local" ? (quay ? 1 : -1) : quay || r() < 0.5 ? -1 : 1,
					steps:
						kind === "terrace" || (kind === "local" && polis === "thebes")
							? 8 + Math.floor(r() * 8)
							: 0,
				}
			: undefined;
	const grove =
		kind === "garden" &&
		randomOf(seed, n, 331)() < (polis === "sparta" ? 0.75 : 0.5);
	const d: District = {
		branch,
		grove,
		polis,
		number: n,
		seed,
		scene: kind,
		west,
		east,
		middle,
		name: sight ? p.landmark : kind === "local" ? p.local : labels[kind],
		lots: [],
		trees: [],
		quay,
	};
	const { z, y, half } = middle;
	const plant = plantingFor(polis, seed, n);
	const start = Math.floor(randomOf(seed, n, 981)() * 16);
	const chance = upper === "some" ? p.upper : upper === "all" ? 1 : 0;
	function lot(
		x: number,
		side: number,
		width: number,
		front: number,
		shop: boolean,
	) {
		const q = roadAt(d, x);
		const last = d.lots.at(-1)?.trade;
		const options = trades.filter((trade) => trade !== last);
		const trade = shop
			? polis === "corinth" && last !== "potter" && r() < 0.46
				? "potter"
				: options[Math.floor(r() * options.length)]
			: undefined;
		const porch =
			polis === "athens" &&
			!shop &&
			x >= 16 &&
			x <= 48 &&
			kind !== "garden" &&
			kind !== "square" &&
			kind !== "court" &&
			randomOf(seed, n, side, Math.round(x * 100))() < 0.69;
		if (porch) front = Math.max(front, q.half + 3.32);
		d.lots.push({
			x,
			side,
			width,
			z: q.z + side * front,
			y: q.y,
			trade,
			porch,
			tile:
				roof === "tile" ||
				(roof === "mixed" && randomOf(seed, n, side, x * 10, 328)() < p.tile),
			height: 3.59 + r() * 0.55 + (r() < chance ? 2.28 : 0),
		});
	}
	for (const side of [-1, 1]) {
		if (d.quay && side > 0) continue;
		const sparse =
			polis === "sparta" || kind === "garden" || kind === "terrace";
		for (const x of [8, 56]) {
			if (r() < (sparse ? 0.34 : polis === "corinth" ? 1 : 0.81)) {
				const q = roadAt(d, x);
				const width = 6.6 + r() * 5;
				const setback = Math.max(
					...[-1, 1].map((dir) => {
						const a = roadAt(d, x + (dir * width) / 2);
						return a.half + (a.z - q.z) * side;
					}),
				);
				lot(x, side, width, Math.max(8, setback + 3.8) + r() * 2, false);
			}
			if (r() < (polis === "sparta" ? 0.15 : 0.43)) continue;
			const a = roadAt(d, x - 4);
			const size = 0.8 + r() * 0.32;
			const rank = start + (side > 0 ? 1 : 0) + (x === 56 ? 2 : 0);
			const inset = polis === "syracuse" ? 2.35 : 1.52;
			d.trees.push(
				plant(
					"verge",
					rank,
					x - 4,
					a.y,
					a.z + side * (a.half + inset),
					inset - 0.12,
					size,
				),
			);
		}
		if (grove && side < 0) {
			const groveR = randomOf(seed, n, 703);
			// Leave the walk and stone seats down the middle. The coast has lower,
			// less regular rows, while the citadel has pairs of cypresses at the entrance.
			const rows = quay ? 4 : 5;
			for (let k = 0; k < rows; k++)
				for (const dir of [-1, 1]) {
					const distance = half + 2.74 + k * (quay ? 5.55 : 4.39);
					for (let j = 0; j < 2; j++) {
						const x =
							32 + dir * (6.87 + 5.4 * j + groveR() * (quay ? 1.75 : 0.86));
						const rank = k * 2 + j + (polis === "thebes" ? 0 : start);
						const at = z - distance - groveR() * (quay ? 1.56 : 0.8);
						d.trees.push(
							plant("orchard", rank, x, y, at, j === 0 ? 2.18 : 2.6),
						);
					}
				}
			continue;
		}
		if (branch?.side === side) {
			if (branch.kind === "court") {
				for (const dir of [-1, 1]) {
					const length = dir < 0 ? branch.x - 18.7 : 45.3 - branch.x;
					lot(
						branch.x + dir * (2.7 + length / 2),
						side,
						length - 0.25,
						half + 1.45,
						false,
					);
				}
			}
			continue;
		}
		const special = sight && side < 0;
		if ((special && polis !== "syracuse") || (sight && polis === "thebes"))
			continue;
		const market =
			kind === "market" ||
			(sight && polis === "corinth") ||
			(kind === "square" && side === 1) ||
			(kind === "workshop" && polis === "corinth");
		const count = market
			? 4
			: sparse
				? 2
				: Math.max(2, p.density - (r() < 0.28 ? 1 : 0));
		const terrace =
			kind === "square" || kind === "garden" || (sight && polis === "sparta");
		for (let i = 0; i < count; i++) {
			const pitch = 32 / count;
			const slack = market
				? 0
				: sparse
					? 4
					: 0.38 + r() * Math.min(1.9, pitch - 6.04);
			const x = 16 + (i + 0.5) * pitch + (r() - 0.5) * slack * 0.69;
			const front =
				half +
				(terrace
					? 7.95 + r() * 0.92
					: market
						? 1.52 + r() * 0.51
						: 1.3 + r() * (sparse ? 4 : 2.2));
			lot(
				x,
				side,
				pitch - slack - 0.18,
				front,
				market || (sight && polis === "syracuse" && i % 2 === 0 && pitch >= 8),
			);
		}
		if (terrace)
			for (let k = 0; k < 5; k++) {
				if (
					(kind === "square" && side < 0 && k > 0 && k < 4) ||
					(kind === "garden" && k === 2)
				)
					continue;
				const x = 19 + 6.4 * k;
				const bed = kind === "garden" ? "orchard" : "court";
				d.trees.push(
					plant(bed, k, x, y, z + side * (half + 4.5), 2.34, 0.75 + r() * 0.24),
				);
			}
	}
	// Groves beyond the houses break up long views across successive terraces.
	if (branch && !(branch.kind === "local" && quay)) {
		const b = branch;
		for (const dir of [-1, 1])
			for (let k = 0; k < 3; k++) {
				const distance = b.kind === "court" ? 11.3 + k * 1.9 : 2.6 + k * 3.78;
				const x = b.x + dir * (10.4 + r() * 1.11);
				const size = 0.78 + r() * 0.34;
				d.trees.push(
					plant(
						"court",
						k,
						x,
						y,
						z + b.side * (half + distance),
						b.kind === "court" ? 1.17 : 1.87,
						size,
					),
				);
			}
	}
	if (kind === "local" && branch && polis === "sparta") {
		// The far bank of the irrigation channel, behind the two vine trellises.
		for (const dir of [-1, 1])
			for (const [k, dx] of [4.8, 9.4, 13].entries())
				d.trees.push(
					plant(
						"water",
						k,
						branch.x + dir * dx,
						y,
						z - half - 16.5 - (k % 2) * 2.7,
						k === 1 ? 2.35 : 3.25,
					),
				);
	}
	if (sight && polis === "thebes") {
		for (const side of [-1, 1])
			for (const x of [21, 25, 31, 45])
				d.trees.push(
					plant("sacred", 0, x, y, z + side * (half + 3.72), 1.42, 0.91),
				);
	}
	const wild = randomOf(seed, n, 718);
	const count = { athens: 9, sparta: 15, corinth: 6, syracuse: 8, thebes: 11 }[
		polis
	];
	for (const side of [-1, 1]) {
		if (d.quay && side > 0) continue;
		for (let j = 0; j < count; j++) {
			const x = 2 + (60 * (j + 0.17 + wild() * 0.66)) / count;
			if (sight && polis === "thebes" && Math.abs(x - 39) < 6) continue;
			const a = roadAt(d, x);
			const distance = Math.min(
				44.5,
				Math.max(40, 39.8 + a.z * side) + wild() * 3.36,
			);
			d.trees.push(
				plant(
					"slope",
					start + j,
					x,
					a.y,
					side * distance,
					3.36,
					1.1 + wild() * 0.26,
				),
			);
		}
	}
	return d;
}
export function districtFloor(
	d: District,
	x: number,
	z: number,
): number | undefined {
	if (!Number.isFinite(x + z) || x < 0 || x > span) return;
	const road = roadAt(d, x),
		a = z - road.z,
		h = road.half;
	if (Math.abs(a) <= h - 0.32) return road.y;
	if (x < 16.4 || x > 47.6) return;
	const u = x - 32;
	const b = d.branch;
	if (b && a * b.side > 0) {
		const v = a * b.side - h,
			dx = Math.abs(x - b.x);
		if (d.quay && b.side > 0) {
			if (dx < 1.27 && z < 19.8) return 0;
			return z < 9.12 ? 0 : undefined;
		}
		if (b.steps) {
			if (v < stairStart) return road.y;
			if (v < landing(b)) {
				if (dx > 2.05) return;
				return (
					road.y +
					riser * Math.min(b.steps, 1 + Math.floor((v - stairStart) / tread))
				);
			}
			if (dx < 7.19 && v < landing(b) + 7.43) return road.y + riser * b.steps;
			return;
		}
		if (b.kind === "court") {
			if (v < 0.43 || (v < 10.5 ? dx < 2.17 : dx < 6.41 && v < 15.8))
				return road.y;
			return;
		}
		const end =
			b.kind === "workshop" ? 9.45 : d.polis === "athens" ? 6.32 : 10.8;
		if (v < 0.68 || (dx < 4.34 && v < end)) return road.y;
		return;
	}

	if (d.quay && a > 0) {
		if (
			d.scene === "landmark" &&
			z > 7.05 &&
			z < 9.09 &&
			(Math.abs(x - 22.6) < 2.07 || Math.abs(x - 40.2) < 2.07)
		)
			return;
		if (d.scene === "landmark" && Math.abs(u) < 1.3 && z < 20.6) return 0;
		return z < 9.12 ? 0 : undefined;
	}
	if (d.grove && a < 0) {
		if (a >= -h - 1.02 || (Math.abs(u) < 4.17 && a >= -h - 13.46))
			return road.y;
		return;
	}
	if (Math.abs(a) > h + 6.85) return;
	for (const l of d.lots)
		if (
			Math.abs(x - l.x) < l.width / 2 + 0.32 &&
			(z - l.z) * l.side > -(l.trade ? 1.31 : l.porch ? 2.92 : 0.92)
		)
			return;
	for (const tree of d.trees)
		if ((tree.x - x) ** 2 + (tree.z - z) ** 2 < 0.65) return;
	if (d.scene === "square" && a < -h - 3.7 && Math.abs(u) < 4.6) return;
	if (
		d.scene === "garden" &&
		Math.abs(Math.abs(a) - h - 4.5) < 2.02 &&
		Math.abs(u) > 2.1
	)
		return;
	if (d.scene === "landmark") {
		if (d.polis === "athens" && a < -h - 3.75) {
			for (let k = -5; k <= 5; k++)
				if ((u - k * 2.6) ** 2 + (a + h + 4.4) ** 2 < 0.62) return;
		}
		if (
			d.polis === "thebes" &&
			(Math.abs(x - 39) < 3.7 || (x > 41.95 && x < 43.4)) &&
			Math.abs(a) > h - 0.3
		)
			return;
		if (d.polis === "corinth" && a < -h - 2.25) return;
		if (d.polis === "sparta" && a < -h - 5.75) return;
	}
	return road.y;
}
