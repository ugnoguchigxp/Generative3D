/** A path is a polyline in metres with a distance at every joint. The walk and the paving read the same line. */
import { HALF } from "../bridge";
import { randomOf } from "../random";
import type { P } from "../house/pieces";
import { clamp, mix } from "../vector";

export type Pin =
	| "green"
	| "lookout"
	| "bend"
	| "gate"
	| "fork"
	| "court"
	| "west"
	| "east"
	| "southBank"
	| "northBank"
	| "ridge"
	| "north"
	| "woods"
	| "westGate"
	| "lawn"
	| "eastGate"
	| "grove";
export type Pins = Record<Pin, P>;
export function route(points: P[]) {
	const distance = [0];
	for (let i = 1; i < points.length; i++) {
		const [x, z] = points[i]!,
			[u, v] = points[i - 1]!;
		distance.push(distance[i - 1]! + Math.hypot(x - u, z - v));
	}
	const length = distance.at(-1)!;
	function at(s: number) {
		s = clamp(s, 0, length);
		let a = 0,
			b = distance.length - 1;
		while (a + 1 < b) {
			const j = (a + b) >> 1;
			if (distance[j]! <= s) a = j;
			else b = j;
		}
		const [x, z] = points[a]!,
			[u, v] = points[b]!,
			d = distance[b]! - distance[a]!;
		const t = d ? (s - distance[a]!) / d : 0;
		return {
			x: mix(x, u, t),
			z: mix(z, v, t),
			dx: (u - x) / d,
			dz: (v - z) / d,
		};
	}
	return { points, distance, length, at };
}
type Path = ReturnType<typeof route> & {
	from: Pin;
	to: Pin;
	width: number;
	kind: "mall" | "loop" | "trail" | "bridge";
};
type Site = {
	pins: Pins;
	w: number;
	h: number;
	dry: (x: number, z: number) => number;
	rough: (x: number, z: number) => number;
	clearing: (x: number, z: number) => number;
	bends: number;
};
function smooth(line: P[]) {
	const next = [line[0]!];
	for (let j = 1; j < line.length; j++) {
		const [a, b] = line[j - 1]!,
			[x, z] = line[j]!;
		next.push(
			[mix(a, x, 0.25), mix(b, z, 0.25)],
			[mix(a, x, 0.75), mix(b, z, 0.75)],
		);
	}
	next.push(line.at(-1)!);
	return next;
}

/** Dynamic programming on a narrow grid along each leg. Avoid water, climbs and cutting across the lawn. */
function across(start: P, end: P, site: Site, seed: number, room: number) {
	const dx = end[0] - start[0],
		dz = end[1] - start[1],
		len = Math.hypot(dx, dz);
	const n = Math.max(1, Math.round(len / 10)),
		random = randomOf(seed);
	const cells: { p: P; cost: number; prev: number }[][] = [
		[{ p: start, cost: 0, prev: 0 }],
	];
	for (let j = 1; j <= n; j++) {
		const row = [];
		const span = j === n ? 0 : Math.min(6, Math.ceil(n / 3));
		for (let k = -span; k <= span; k++) {
			const off = k * site.bends;
			// Keep the graph node itself at a junction, even on a fractional grid.
			const p: P =
				j === n
					? end
					: [
							start[0] + (dx * j) / n + (dz * off) / len,
							start[1] + (dz * j) / n - (dx * off) / len,
						];
			const [x, z] = p;
			const bad =
				Math.abs(x) > site.w || Math.abs(z) > site.h || site.dry(x, z) < room;
			const penalty =
				(bad ? 1e4 : 0) +
				Math.max(0, 1 - site.clearing(x, z)) * 25 +
				random() * 2.7 +
				0.031 * k * k;
			const cell = { p, cost: Infinity, prev: 0 };
			const y = site.rough(x, z);
			cells[j - 1]!.forEach(({ p: [u, v], cost }, i) => {
				const trial =
					cost +
					Math.hypot(u - x, v - z) +
					Math.abs(y - site.rough(u, v)) * 2.6 +
					penalty;
				if (trial < cell.cost) {
					cell.cost = trial;
					cell.prev = i;
				}
			});
			row.push(cell);
		}
		cells.push(row);
	}
	const points: P[] = [];
	let k = 0;
	for (let j = n; j > 0; j--) {
		const cell = cells[j]![k]!;
		points.push(cell.p);
		k = cell.prev;
	}
	return points.reverse();
}
function clear(line: ReturnType<typeof route>, radius: number, site: Site) {
	for (let s = 0; s <= line.length; s += 0.55) {
		const { x, z, dx, dz } = line.at(s);
		for (const r of [-radius, 0, radius]) {
			const u = x + dz * r,
				v = z - dx * r;
			if (
				site.dry(u, v) < 1.1 ||
				Math.abs(x) > site.w + 0.01 ||
				Math.abs(z) > site.h + 0.01
			)
				return false;
		}
	}
	return true;
}
export function paths(site: Site, seed: number) {
	const { pins, w, h } = site;
	const links: Path[] = [],
		told: string[] = [];
	function add(
		from: Pin,
		to: Pin,
		kind: Path["kind"],
		via: P[] = [],
		fixed = false,
	) {
		const width = { mall: 8, loop: 4, trail: 2.4, bridge: HALF * 2 }[kind];
		const anchors = [pins[from], ...via, pins[to]];
		let line = route(fixed && via.length ? smooth(smooth(anchors)) : anchors);
		if (!fixed) {
			for (let i = 0; i < 3; i++) {
				let pts = [pins[from]];
				for (let j = 1; j < anchors.length; j++) {
					const part = across(
						anchors[j - 1]!,
						anchors[j]!,
						site,
						seed + 100 * links.length + 10 * i + j,
						width / 2 + 3 + i * 2,
					);
					pts = pts.concat(part);
				}
				const candidate = route(smooth(smooth(pts)));
				if (clear(candidate, width / 2, site)) {
					line = candidate;
					break;
				}
				if (i === 2) told.push(from + "–" + to + " used the reserved corridor");
			}
		}
		if (kind !== "bridge" && !clear(line, width / 2, site))
			throw new RangeError("park path out of bounds: " + from + "–" + to);
		const path = { from, to, width, kind, ...line };
		links.push(path);
		return path;
	}
	const entry = add("gate", "fork", "mall", [], true);
	const mall = add("fork", "court", "mall", [], true);
	const east = add("court", "east", "loop", [[15, 43]], true);
	const west = add("court", "west", "loop", [[-15, 43]], true);
	const [x, z] = pins.southBank;
	// Follow the narrow spit for the last metres. From its tip both ends of the bridge are level.
	const toBridge = add(
		"east",
		"southBank",
		"loop",
		[
			[x, 19],
			[x, z + 8],
		],
		true,
	);
	const over = add("southBank", "northBank", "bridge", [], true);
	const toWoods = add(
		"northBank",
		"ridge",
		"loop",
		[
			[x, pins.northBank[1] - 10],
			[x, -h * 0.59],
		],
		true,
	);
	const forest = add("ridge", "woods", "loop", [
		[-0.08 * w, -0.76 * h],
		[-0.38 * w, -0.64 * h],
	]);
	add("ridge", "north", "trail", [[0.18 * w, -0.88 * h]]);
	const westSide = add("woods", "westGate", "loop", [
		[-0.84 * w, -0.45 * h],
		[-0.9 * w, -0.2 * h],
		[-0.85 * w, 0.04 * h],
	]);
	const meadow = add("westGate", "lawn", "loop", [[-0.87 * w, 0.46 * h]]);
	const home = add("lawn", "fork", "loop", [
		[-0.51 * w, 0.79 * h],
		[-0.22 * w, 0.75 * h],
	]);
	add("west", "bend", "trail");
	add("bend", "westGate", "trail", [[-0.67 * w, 0.099 * h]]);
	const lakeside = add("bend", "lookout", "loop", [], true);
	add("east", "eastGate", "loop", [
		[0.44 * w, 0.156 * h],
		[0.72 * w, 0.105 * h],
	]);
	add("eastGate", "grove", "trail", [[0.84 * w, 0.5 * h]]);
	add("grove", "fork", "loop", [[0.45 * w, 0.74 * h]]);
	add("eastGate", "ridge", "trail", [
		[0.86 * w, -0.22 * h],
		[0.84 * w, -0.51 * h],
		[0.52 * w, -0.655 * h],
	]);
	add(
		"west",
		"east",
		"loop",
		[
			[-15, 9],
			[15, 9],
		],
		true,
	);
	const green = add("fork", "green", "trail", [[-0.039 * w, 0.545 * h]], true);
	const chain = (...list: Path[]) =>
		route(list.flatMap((p, i) => p.points.slice(i ? 1 : 0)));
	return {
		links,
		told,
		entry,
		mall,
		east,
		west,
		toBridge,
		over,
		forest,
		meadow,
		home,
		lakeside,
		green,
		loop: chain(
			mall,
			east,
			toBridge,
			over,
			toWoods,
			forest,
			westSide,
			meadow,
			home,
		),
	};
}
