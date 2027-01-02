import { fits } from "./precincts";
import { quad, type P, type Of, toned } from "../house/pieces";
import type { V } from "../vector";
import { HOME, type Work } from "../landmark/kit";
import { builder, roof, stone, soot, wood, tiles, type Builder } from "./build";
import {
	bank,
	block,
	estate,
	fence,
	grass,
	soil,
	terrace,
	tree,
	type Cross,
} from "./castle-grounds";
import { gate, parapet, paving, turret } from "./castle-defence";
import type { Terrain, Ward } from "./castle-terrain";
import {
	gallery,
	garden,
	hall,
	lantern,
	plaster,
	storehouse,
	maple,
	shrub,
} from "./palace";
import { landform, relief, trails, type Trails } from "./relief";
import { pine } from "./garden";

const gravel: Of = { stuff: "earth", tint: [0.7, 0.621, 0.478] };
const quarter = Math.PI / 2;
function lookout(b: Builder) {
	for (const x of [-2.6, 0, 2.6])
		for (const z of [-2.6, 0, 2.6]) {
			b.box(x - 0.3, x + 0.3, 0, 0.52, z - 0.3, z + 0.3, stone);
			b.box(x - 0.18, x + 0.18, 0.5, 10.1, z - 0.18, z + 0.18, soot);
		}
	for (let side = 0; side < 4; side++) {
		const wall = b.here([0, 0, 0], quarter * side);
		for (const y of [1, 3.7, 6.7, 9.9])
			wall.box(-3, 3, y, y + 0.31, 2.41, 2.86, wood);
		for (const y of [1, 3.85])
			for (const s of [-1, 1]) {
				wall.bar([0, y, 2.62], [s * 2.6, y + 2.91, 2.62], 0.22, 0.26, wood);
				wall.bar([s * 2.6, y, 2.57], [0, y + 2.91, 2.57], 0.17, 0.22, wood);
			}
		for (const x of [-3, -1.5, 0, 1.5])
			wall.box(x - 0.07, x + 0.07, 6.94, 8.33, 2.91, 3.08, soot);
		for (const y of [7.4, 8.1])
			wall.box(-3.1, 3.1, y, y + 0.14, 2.87, 3.11, wood);
		wall.box(-2.7, 2.7, 9.55, 9.99, 2.48, 2.61, plaster);
	}
	b.box(-3.18, 3.18, 6.8, 7.04, -3.18, 3.18, wood);
	roof(b.here([0, 0, 2.86]), 6.5, 5.72, 10.12, 0.59, 1, tiles, wood);
	for (const x of [-0.55, 0.55])
		b.bar([x, 0, 1.9], [x, 7, -0.8], 0.14, 0.14, wood);
	for (let i = 1; i < 22; i++)
		b.bar(
			[-0.6, i * 0.31, 1.9 - i * 0.12],
			[0.6, i * 0.31, 1.9 - i * 0.12],
			0.09,
			0.12,
			wood,
		);
}
function stockade(b: Builder, w: number) {
	const count = Math.ceil(w / 0.36);
	for (let i = 0; i < count; i++) {
		const x = w * ((i + 0.5) / count - 0.5);
		b.box(
			x - 0.138,
			x + 0.138,
			0,
			1.73 + 0.13 * Math.cos(i * 7),
			-0.17,
			0,
			wood,
		);
	}
	for (const y of [0.51, 1.21])
		b.box(-w / 2, w / 2, y, y + 0.16, -0.29, -0.16, soot);
}
function curtain(
	work: Work,
	base: Builder,
	w: Ward,
	paths: Trails,
	c: Terrain,
) {
	if (w.finish === "garden") return;
	const { rim } = w;
	// Break a wall at crossings, bridge landings and covered joins with a
	// higher terrace. Coalesce consecutive sections before adding the roof.
	for (let i = 0; i < rim.length; i++) {
		const [x, z] = rim[i]!,
			[u, v] = rim[(i + 1) % rim.length]!;
		const width = Math.hypot(u - x, v - z);
		const frame = base.here([x, 0, z], Math.atan2(v - z, x - u));
		const parts = Math.ceil(width / 0.75);
		let start = 0;
		for (let j = 0; j <= parts; j++) {
			const t = (j + 0.5) / parts,
				px = x + (u - x) * t,
				pz = z + (v - z) * t;
			if (
				j < parts &&
				paths.road(px, pz).dist > 0.88 &&
				!c.buildings.some(
					({ at, kind }) =>
						kind === "gate" &&
						at[1] === w.level &&
						Math.hypot(px - at[0], pz - at[2]) < 2.91,
				) &&
				!c.wards.some(
					(other) =>
						other.level > w.level && !fits(other.rim, px, pz, 1.6, false),
				)
			)
				continue;
			const end = (width * j) / parts,
				len = end - start;
			if (len > 1.5) {
				const at = frame.here([-(start + end) / 2, 0, -0.28]);
				if (w.finish === "earth") stockade(at, len);
				else if (len < 64 || c.style === "kumamoto") parapet(work, at, len);
				else fence(at, len);
			}
			start = (width * (j + 1)) / parts;
		}
	}
}

function furnish(work: Work, b: Builder, c: Terrain, moving?: V) {
	const dark = c.style === "kumamoto";
	for (const { kind, at, width: w, depth: d, turn } of c.buildings) {
		const a = b.here(at, turn);
		switch (kind) {
			case "gate":
			case "portal":
				gate(
					work,
					a,
					kind === "portal",
					dark,
					moving?.every((v, i) => v === at[i]),
				);
				for (const s of [-1, 1]) lantern(a.here([s * 3.7, 0, 1.2]));
				break;
			case "watch":
				lookout(a);
				break;
			case "tower":
				turret(work, at[0], at[2], at[1], dark ? 3 : 2, dark, true);
				break;
			case "house":
			case "study":
			case "hall":
				hall(
					work,
					a,
					w,
					d,
					kind === "hall"
						? "audience"
						: kind === "study"
							? "study"
							: "quarters",
					c.style === "azuchi" || c.style === "gifu",
				);
				break;
			case "pond":
				garden(a, w, d, work.chance);
				break;
			case "stores":
				storehouse(a, w, d);
				break;
			case "gallery":
				gallery(a, w, d, d === 3 ? "open" : dark ? "dark" : "white");
				break;
			case "pine":
				pine(a, Math.floor(work.chance() * 3000), w);
				break;
		}
	}
}
function pathsThrough(b: Builder, paths: Trails, c: Terrain) {
	for (const { a, b: end, run, half, name } of paths.legs) {
		if (name === "木橋" || name === "表通り") continue;
		const angle = Math.atan2(a[0] - end[0], a[2] - end[2]);
		const line = b.here(a, angle);
		const dy = end[1] - a[1];
		if (!dy) {
			line.box(-half, half, -2.65, 0.012, -run, 0, gravel);
			if (run < 92 && name !== "城外" && c.style !== "odawara")
				paving(line, half * 2, run);
			else
				for (const x of [-half, half])
					line.box(x - 0.09, x + 0.09, -0.36, 0.057, -run, 0, stone);
			continue;
		}
		const count = Math.ceil(dy / 0.173),
			tread = run / count;
		const trail = c.style === "gifu";
		for (let k = 0; k < count; k++) {
			const z = -tread * k,
				y = (dy * (k + 1)) / count;
			const colour = trail ? gravel : stone;
			line.box(-half, half, y - 3.6, y, z - tread, z, {
				...colour,
				tint: toned(colour.tint, 0.95 + 0.06 * Math.sin(k * 7)),
			});
			line.box(
				-half,
				half,
				y - 0.12,
				y + 0.009,
				z - Math.min(tread, 0.22),
				z + 0.005,
				trail ? wood : stone,
			);
			for (const s of [-1, 1]) {
				const x = s * (half + 0.19);
				line.box(x - 0.22, x + 0.22, y - 3.6, y + 0.176, z - tread, z, stone);
			}
		}
		// Leave switchbacks and gate jambs clear of the handrails.
		if (run > 9)
			for (const s of [-1, 1]) {
				const x = s * (half + 0.13),
					n = Math.ceil((run - 6) / 2.2);
				for (let k = 0; k <= n; k++) {
					const t = 3 + ((run - 6) * k) / n,
						y = (t * dy) / run;
					line.box(x - 0.09, x + 0.09, y, y + 1.13, -t - 0.09, -t + 0.09, soot);
				}
				for (const h of [0.57, 1.03])
					line.bar(
						[x, (3 * dy) / run + h, -3],
						[x, dy * (1 - 3 / run) + h, 3 - run],
						0.13,
						0.12,
						wood,
					);
			}
	}
}

// The crest follows the carved bank, including the long descent from
// the hills into the merchant quarter. Leave the causeway clear.
function perimeterDefences(
	b: Builder,
	c: Terrain,
	paths: Trails,
	cut: (x: number, z: number) => number,
) {
	const ring = c.perimeter;
	for (let i = 0; i < ring.length; i++) {
		const [x, z] = ring[i]!,
			[u, v] = ring[(i + 1) % ring.length]!;
		const width = Math.hypot(u - x, v - z),
			n = Math.ceil(width / 2.65);
		let last: Builder | undefined;
		for (let k = 0; k <= n; k++) {
			const px = x + ((u - x) * k) / n - (5 * (v - z)) / width,
				pz = z + ((v - z) * k) / n + (5 * (u - x)) / width;
			if (paths.road(px, pz).dist < 1) {
				last = undefined;
				continue;
			}
			const at = b.here([px, cut(px, pz), pz]);
			at.box(-0.16, 0.16, -1.6, 1.78, -0.16, 0.16, soot);
			if (last)
				for (const y of [0.65, 1.41]) {
					const [x0, y0, z0] = last.f.at;
					b.bar([x0, y0 + y, z0], [px, at.f.at[1] + y, pz], 0.17, 0.18, wood);
				}
			last = at;
		}
	}
	const [gx, , gz] = c.buildings.find((a) => a.kind === "gate")!.at;
	for (const s of [-1, 1]) {
		const wing = b.here([gx + s * 14, 0, gz - 24]);
		wing.box(-5.3, 5.3, -1.1, 0, -5, 5, stone);
		lookout(wing);
		stockade(wing.here([-s * 6, 0, 0], quarter), 16);
	}
	b.box(gx - 4.6, gx + 4.6, -0.9, 0, gz - 5, gz + 2, soil);
}

/** Shallow draught cargo boats for the inlets. Taper the strakes into
 * raised ends and bow the sail between the yard and the foot. */
function lakeBoat(b: Builder) {
	const stations = [-8, -5, -2, 3, 6, 9];
	const edge = (i: number, side: number, top: boolean): V => {
		const z = stations[i]!;
		const end = (Math.abs(z) / 9) ** 3;
		return [
			side * (top ? 1.96 : 1.22) * (1 - 0.95 * end),
			top ? 1 + 1.48 * end : -0.61 + 2.25 * end,
			z,
		];
	};
	const face = (a: V, d: V, e: V, f: V, of: Of) => {
		quad(b.out, b.f, [a, d, e, f], of);
		quad(b.out, b.f, [f, e, d, a], of);
	};
	for (let i = 1; i < stations.length; i++) {
		for (const s of [-1, 1]) {
			const a = edge(i - 1, s, true),
				d = edge(i, s, true);
			face(a, d, edge(i, s, false), edge(i - 1, s, false), wood);
			b.bar(a, d, 0.19, 0.18, soot);
		}
		face(
			edge(i - 1, -1, true),
			edge(i, -1, true),
			edge(i, 1, true),
			edge(i - 1, 1, true),
			wood,
		);
	}
	for (const i of [0, stations.length - 1])
		face(
			edge(i, 1, true),
			edge(i, -1, true),
			edge(i, -1, false),
			edge(i, 1, false),
			wood,
		);
	b.box(-1.32, 1.32, 1, 2.23, -4.7, -1.2, wood);
	b.box(-1.5, 1.5, 2.21, 2.38, -4.9, -1, soot);
	b.box(-0.15, 0.15, 0.9, 14, -0.15, 0.15, soot);
	const sheet = (u: number, t: number): V => [
		u * (4.6 - 0.65 * t),
		2.2 + 11 * t,
		0.23 + 1.93 * Math.sin(t * Math.PI) + 0.32 * u,
	];
	for (const t of [0, 1]) b.bar(sheet(-1, t), sheet(1, t), 0.14, 0.14, wood);
	for (const s of [-1, 1])
		b.bar([0, 13.9, 0], edge(s < 0 ? 0 : 5, s, true), 0.068, 0.068, soot);
	for (let i = 0; i < 8; i++)
		for (let j = 0; j < 7; j++) {
			const u = i / 4 - 1,
				t = j / 7;
			face(
				sheet(u, t),
				sheet(u + 0.25, t),
				sheet(u + 0.25, t + 1 / 7),
				sheet(u, t + 1 / 7),
				{
					stuff: "plaster",
					tint: toned([0.86, 0.795, 0.65], i % 2 ? 1 : 0.945),
				},
			);
		}
}

function landscape(work: Work, b: Builder, c: Terrain, paths: Trails) {
	const { style, moat, perimeter, wards, district } = c;
	const ground = landform(c, paths);
	const { cut, rimDistance, ditch } = ground;
	const pick = work.chance;
	const square = (s: number): P[] => [
		[-s, -s],
		[s, -s],
		[s, s],
		[-s, s],
	];
	if (moat.length) {
		terrace(b, square(1540), grass, -0.09, moat);
		bank(b, moat, true, true, 2 - c.water);
		if (style === "osaka") bank(b, perimeter, true, false, 15);
	} else {
		const edge = relief(b, c, ground);
		terrace(b, square(2400), grass, -0.18, edge);
	}
	if (style === "azuchi") {
		for (const [x, z, turn] of [
			[-285, 181, 0.8],
			[-382, 44, -0.73],
			[231, 12, -1.2],
			[87, -301, 0.25],
			[-230, -250, 0.68],
		] as const)
			lakeBoat(b.here([x, c.water, z], turn));
	}
	const clear = (x: number, z: number, r: number) =>
		Math.abs(x - district.outerGate) > 55 + r ||
		z < district.marketEnd - r ||
		z > district.fromTown.at(-2)![2] + 14 + r;
	const outside = (x: number, z: number, r: number) =>
		clear(x, z, r) &&
		paths.road(x, z).dist > r &&
		(moat.length
			? fits(moat, x, z, r, false)
			: wards.every((w) => fits(w.rim, x, z, r, false)));
	const occupied: P[] = [];
	const big = style === "odawara";
	if (big) perimeterDefences(b, c, paths, cut);
	for (let j = -11; j <= 13; j++) {
		const z = j * 44 + 9;
		for (let i = -13; i <= 13; i++) {
			const x = 44 * i + 14 * Math.sin(j * 0.44);
			if (!outside(x, z, 28)) continue;
			if (!moat.length) {
				if (big && !fits(perimeter, x, z, 40, true)) continue;
				if (!big && (z < district.marketEnd - 90 || Math.abs(x) > 390))
					continue;
				if (
					[
						[-25, -25],
						[25, -25],
						[-25, 25],
						[25, 25],
						[0, 0],
					].some(([u, v]) => Math.abs(cut(x + u!, z + v!) + 0.18) > 0.08)
				)
					continue;
			}
			const at = b.here(
				[x, moat.length ? -0.081 : -0.16, z],
				Math.cos(j * 0.44) * 0.125 + quarter * Math.floor(pick() * 4),
			);
			if (big && z < 175 && pick() < 0.6) estate(work, at);
			else block(at, pick);
			occupied.push([x, z]);
		}
	}
	// Houses and groves hug the inside of long banks, leaving the road open.
	for (const w of wards) {
		const xs = w.rim.map((p) => p[0]),
			zs = w.rim.map((p) => p[1]);
		const minX = Math.min(...xs),
			minZ = Math.min(...zs),
			dx = Math.max(...xs) - minX,
			dz = Math.max(...zs) - minZ;
		const room = (x: number, z: number, r: number) =>
			fits(w.rim, x, z, r + 3, true) &&
			paths.road(x, z).dist > r + 2 &&
			!wards.some(
				(o) =>
					o.level > w.level && !fits(o.rim, x, z, r + o.depth * 0.5, false),
			) &&
			!c.buildings.some(
				(o) =>
					Math.hypot(o.at[0] - x, o.at[2] - z) <
					Math.max(8, Math.hypot(o.width, o.depth) / 2 + 2) + r,
			) &&
			!(
				w.level === c.rise &&
				Math.abs(x) < 36 + r &&
				Math.abs(z - c.keepZ) < 31 + r
			) &&
			!(
				style === "osaka" &&
				w === wards[0] &&
				!fits(perimeter, x, z, r + 2, false)
			);
		const yards: P[] = [];
		if (dx > 160)
			for (let z = minZ + 24; z < minZ + dz; z += 39)
				for (let x = minX + 24; x < minX + dx; x += 43) {
					if (!room(x, z, 23)) continue;
					estate(work, b.here([x, w.level, z], pick() < 0.5 ? Math.PI : 0));
					yards.push([x, z]);
				}
		for (let k = 0; k < (dx * dz) / 110; k++) {
			const x = minX + pick() * dx,
				z = minZ + pick() * dz;
			if (
				!room(x, z, 3.8) ||
				yards.some(([u, v]) => Math.abs(x - u) < 21 && Math.abs(z - v) < 18)
			)
				continue;
			const at = b.here([x, w.level, z]);
			if (k % 19 === 0) maple(at, 5 + pick() * 3, pick);
			else if (k % 9 === 1) pine(at, k, 7 + pick() * 4);
			else tree(at, 4 + pick() * 6, pick);
			if (k % 4 === 0) shrub(at, 1.47, pick);
		}
	}
	if (moat.length) return;
	const span = big ? 680 : 417;
	for (let i = 0; i < (big ? 9300 : 6900); i++) {
		const x = (pick() * 2 - 1) * span,
			z = (pick() * 2 - 1) * span;
		if (
			!outside(x, z, 5) ||
			occupied.some(([u, v]) => Math.abs(x - u) < 24 && Math.abs(z - v) < 24)
		)
			continue;
		if (big && (Math.abs(rimDistance(perimeter, x, z)) < 29 || ditch(x, z)))
			continue;
		const y = cut(x, z);
		if (y < -1.5 || (y < 1 && pick() < 0.81)) continue;
		const near = paths.road(x, z).dist < 13;
		if (big && x > 70 && x < 114 && z > c.primary.points[2]![2] - 35) continue;
		const at = b.here([x, y - 0.64, z]);
		if (near && i % 5 === 1) {
			maple(at, 5 + pick() * 3, pick);
			shrub(at, 1.65, pick);
		} else if (near && i % 6 === 0) pine(at, i, 7 + pick() * 4);
		else tree(at, (near ? 4 : 7) + pick() * (near ? 5 : 10), pick);
	}
}
export function forts(
	work: Work,
	far: Work,
	c: Terrain,
	cross: Cross,
	moving?: V,
) {
	const b = builder(work.out, HOME),
		outer = builder(far.out, HOME);
	const paths = trails(c);
	landscape(far, outer, c, paths);
	for (const w of c.wards) {
		const base = b.here([0, w.level, 0]);
		// Each landing serves a pair of terraces on the grand stair.
		if (w.name === "屋敷曲輪") {
			const s = Math.sign(w.rim[0]![0]);
			const z = Math.max(...w.rim.map((p) => p[1])) - 24;
			const side = base.here([s * 7, 0, z], -s * quarter);
			side.box(-2.17, 2.17, -5, 0.025, -4, 2.56, stone);
		}
		terrace(
			base,
			w.rim,
			w.finish === "garden" ? grass : soil,
			0,
			c.style === "osaka" && w === c.wards[0] ? c.perimeter : undefined,
		);
		bank(
			base,
			w.rim,
			false,
			w.finish === "earth",
			w.depth,
			c.style === "kumamoto" ? 0.31 : w.finish === "earth" ? 0.48 : 0.21,
		);
		curtain(work, base, w, paths, c);
	}
	furnish(work, b, c, moving);
	pathsThrough(b, paths, c);
	for (const [x, z, span] of c.bridges)
		cross(b.here([x, 0, z]), work.chance, span, 2 - c.water);
}
