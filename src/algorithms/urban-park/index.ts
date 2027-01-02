/** An urban park in metres. The city gate is on +Z. No drawing or clock is involved in the plan. */
import { seeded } from "../limits";
import { randomOf, hash } from "../random";
import { understood, type Values } from "../values";
import { fbm2 } from "../value-noise";
import type { P } from "../house/pieces";
import { terrain, street, type Terrain } from "./land";
import { block, districts, type Placed } from "../nyc";

export const parkValues = {
	fountain: {
		of: ["bethesda", "tiered", "ring", "spring"],
		usual: "bethesda",
		means: "Fountain on the terrace",
	},
	layout: {
		of: ["balanced", "meadow", "woodland"],
		usual: "balanced",
		means: "Distribution of the open and wooded ground",
	},
	width: {
		usual: 320,
		least: 280,
		most: 420,
		means: "Distance between side streets",
	},
	length: {
		usual: 480,
		least: 420,
		most: 640,
		means: "Distance from the gate to the far edge",
	},
	lake: { usual: 1, least: 0.8, most: 1.2, means: "Extent of the two bays" },
	trees: { usual: 1, least: 0.5, most: 1.5, means: "Density of the woods" },
	benches: {
		usual: 1,
		least: 0.5,
		most: 1.5,
		means: "Density of seats beside the paths",
	},
	bridge: {
		of: ["iron", "stone"],
		usual: "iron",
		means: "What carries the crossing",
	},
	skyline: {
		of: ["midtown", "uptown"],
		usual: "midtown",
		means: "Neighbourhood outside the park",
	},
} as const satisfies Values;

type Spot = { x: number; z: number; turn: number };
type Tree = Spot & {
	tall: number;
	seed: number;
	kind: "avenue" | "oak" | "maple" | "ash";
};
type Boulder = Spot & { size: number };
type Pin = Spot & { kind: "bench" | "bin" | "lamp" | "sign" };

function planting(
	land: Terrain,
	seed: number,
	layout: string,
	density: number,
	seats: number,
) {
	const { h, w, dry, clearing, pathAt, bx, bz, system } = land;
	const trees: Tree[] = [],
		rocks: Boulder[] = [],
		fittings: Pin[] = [];
	const pair = Math.PI * 2;
	const chance = randomOf(seed, 12),
		stone = randomOf(seed, 53),
		items = randomOf(seed, 14);
	const vacant = (x: number, z: number, r: number) =>
		trees.every(
			(p) => (p.x - x) ** 2 + (p.z - z) ** 2 > (r + 0.125 * p.tall) ** 2,
		);
	const grow = (x: number, z: number, tall: number, kind: Tree["kind"]) =>
		trees.push({ x, z, tall, kind, turn: chance() * pair, seed: chance() });
	// Leave the transverse path and the central sky window free of trunks.
	for (let z = h - 10; z > 44; z -= 10.4) {
		if (
			Math.abs(z - land.pins.fork[1]) < 7 ||
			[-7.1, 7.1].some((x) => pathAt(x, z) < 2.22)
		)
			continue;
		for (const s of [-1, 1]) grow(7.1 * s, z, 17.4 + chance() * 4.2, "avenue");
	}
	// Smaller trees at the far curb give the field a continuous edge below the skyline.
	const edge = randomOf(seed, 29);
	for (let z = h * 0.117; z < h * 0.779; z += 5 + edge() * 4) {
		const x = -w + 5 + edge() * 6;
		if (pathAt(x, z) < 4.8) continue;
		trees.push({
			x,
			z,
			kind: "ash",
			tall: 7.7 + edge() * 5.74,
			turn: edge() * pair,
			seed: edge(),
		});
	}
	const count = Math.round(
		w *
			h *
			0.038 *
			density *
			(layout === "woodland" ? 1.52 : layout === "meadow" ? 0.75 : 1),
	);
	const room = (x: number, z: number) =>
		Math.abs(x) < w - 4 &&
		Math.abs(z) < h - 5 &&
		pathAt(x, z) > 3.6 &&
		dry(x, z) > 2.8 &&
		!land.sight(x, z) &&
		clearing(x, z) > 1 &&
		!(Math.abs(x) < 23 && z > -12 && z < 57) &&
		!(Math.abs(x) < 11 && z > 38) &&
		!(Math.abs(x - bx) < 15 && Math.abs(z - bz) < 26);
	for (let i = 0; i < count; i++) {
		const x = (chance() * 2 - 1) * w,
			z = (chance() * 2 - 1) * h;
		const tall = 8 + chance() * 13;
		if (!room(x, z) || !vacant(x, z, tall * 0.255)) continue;
		const densityHere = fbm2(x / 39, z / 39, seed + 22);
		if (z > 0 && densityHere < 0.37 && Math.abs(x) < w - 18) continue;
		// Keep a wedge of sky open from the great lawn to the buildings.
		if (
			x < land.lawn[0] &&
			Math.abs(z - land.lawn[1]) < 0.24 * (land.lawn[0] - x) + 9 &&
			tall > 10
		)
			continue;
		const kind = chance();
		grow(x, z, tall, kind < 0.34 ? "maple" : kind < 0.68 ? "oak" : "ash");
	}
	for (let j = 0; j < (layout === "woodland" ? 245 : 151); j++) {
		const x = (stone() * 2 - 1) * (w - 8),
			z = (stone() * 2 - 1) * (h - 8);
		const shore = Math.abs(dry(x, z)) < 4;
		const size = shore ? 0.7 + stone() * 2.4 : 2.7 + stone() * 6.4;
		if (!shore && ((z > -0.19 * h && x < 0.38 * w) || !room(x, z))) continue;
		if (
			land.sight(x, z) ||
			pathAt(x, z) < 0.77 * size + 1.26 ||
			Math.abs(x - bx) < 7 ||
			!vacant(x, z, size * 0.45)
		)
			continue;
		rocks.push({ x, z, turn: stone() * pair, size });
	}
	function put(kind: Pin["kind"], x: number, z: number, turn: number) {
		const d = kind === "bench" ? 1.12 : 0.44;
		if (
			pathAt(x, z) < (kind === "bench" ? 0.48 : 0.26) ||
			dry(x, z) < 2.8 ||
			Math.abs(x) > w - 1 ||
			Math.abs(z) > h - 1
		)
			return;
		if (
			trees.some((t) => Math.hypot(t.x - x, t.z - z) < d + 0.68) ||
			rocks.some((p) => Math.hypot(p.x - x, p.z - z) < p.size * 0.85 + d) ||
			fittings.some((p) => Math.hypot(p.x - x, p.z - z) < d + 1.1)
		)
			return;
		fittings.push({ kind, x, z, turn });
	}
	for (const s of [-1, 1]) {
		put("lamp", s * 5.14, h - 1.8, (-s * Math.PI) / 2);
		put("sign", s * 4.84, h - 5.3, 0);
		for (let z = h - 14; z > 46; z -= 20.8)
			put("lamp", s * 4.69, z, (-s * Math.PI) / 2);
	}
	for (const edge of system.links) {
		if (edge.kind === "bridge") continue;
		if (edge.kind !== "mall")
			for (let s = 7; s < edge.length - 3; s += 24) {
				const p = edge.at(s),
					off = edge.width / 2 + 0.8;
				put(
					"lamp",
					p.x + p.dz * off,
					p.z - p.dx * off,
					Math.atan2(-p.dz, p.dx),
				);
			}
	}
	for (const edge of system.links) {
		if (edge.kind === "bridge" || edge.kind === "trail") continue;
		const gap = (edge.kind === "mall" ? 8.5 : 29) / seats;
		for (let j = 0; j < edge.length / gap; j++) {
			const s = gap * (j + 0.55);
			if (s > edge.length - 3) continue;
			const p = edge.at(s),
				sign = j % 2 ? 1 : -1;
			const off = (edge.width / 2 + 0.94) * sign;
			const x = p.x + p.dz * off,
				z = p.z - p.dx * off;
			const turn =
				land.dry(x, z) < 18
					? Math.atan2(bx - x, bz - z)
					: Math.atan2(-p.dz * sign, p.dx * sign);
			put("bench", x, z, turn);
			if (edge.kind === "mall")
				put("bench", p.x - p.dz * off, p.z + p.dx * off, turn + Math.PI);
			if (items() < 0.49) put("bin", x + 1.85 * p.dx, z + 1.85 * p.dz, turn);
		}
	}
	return { trees, rocks, fittings };
}

/** The south frontage is left to the street-level shops. All other blocks face the park from across a road. */
function districtsAt(
	w: number,
	h: number,
	skyline: "uptown" | "midtown",
	seed: number,
) {
	const rows: (Placed & { near: false })[] = [];
	const along = (half: number, turn: number, offset: number, layer = 0) => {
		const n = Math.round((half * 2) / 133),
			span = (half * 2) / n;
		for (let i = 0; i < n; i++) {
			const mid = (i + 0.5) * span - half;
			const site = block(
				{
					...districts[skyline],
					long: span - 22,
					deep: 58,
					avenue: 22,
					street,
				},
				hash(seed, 37, turn, i, layer),
			);
			const x = turn === 0 ? mid : turn === 1 ? -offset : offset,
				z = turn === 0 ? -offset : mid;
			for (const b of site.buildings) {
				rows.push({
					...b,
					x: x + (turn === 0 ? b.x : turn === 1 ? b.z : -b.z),
					z: z + (turn === 0 ? b.z : turn === 1 ? -b.x : b.x),
					quarter: (b.quarter + turn) % 4,
					near: false,
				});
			}
		}
	};
	along(w, 0, h + street + 29);
	for (const s of [1, 3]) along(h, s, w + street + 29);
	// Further rows of blocks close the streets visible between the towers.
	for (let layer = 1; layer <= 3; layer++) {
		const deep = street + 29 + layer * (street + 58);
		along(w + 3 * (street + 58), 0, h + deep, layer);
		for (const s of [1, 3]) along(h + street + 58, s, w + deep, layer);
	}
	return rows;
}

export function urbanPark(
	changes: Readonly<Record<string, unknown>> = {},
	seed = 41,
) {
	seeded(seed);
	const values = understood(parkValues, changes);
	const site = terrain(values, seed);
	const { w, h, bx, bz, pins } = site;
	const view = {
		crossing: [0, h + street - 2],
		entry: [0, h - 2],
		mall: [-2.8, h - 26],
		grass: pins.green,
		water: pins.lookout,
		bridge: [bx, bz],
		trail: pins.woods,
		terrace: [4, 37],
	} satisfies Record<string, P>;
	const plots = districtsAt(w, h, values.skyline, seed);
	return {
		values,
		seed,
		...site,
		view,
		plots,
		...planting(site, seed, values.layout, values.trees, values.benches),
	};
}
export type Park = ReturnType<typeof urbanPark>;
