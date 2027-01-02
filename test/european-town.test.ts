import { expect, test } from "bun:test";
import {
	europeanTown,
	onSite,
	gates,
	portico,
	type Site,
} from "../src/algorithms/european-town";
import { visits, datePlace } from "../src/algorithms/european-town/regions";
import {
	lotsOf,
	courtOf,
	shelters,
	type Lot,
} from "../src/algorithms/european-town/lots";
import { architecture } from "../src/algorithms/european-town/architecture";
import { terraceSide } from "../src/algorithms/european-town/terrace";
import { buildings, streetscape } from "../src/algorithms/european-town/build";
import { trades, isShop } from "../src/algorithms/european-town/shops";
import { europeanWay } from "../scripts/european-town/way";
import { europeanStreet } from "../src/places/town/european";
import { entrances } from "../scripts/european-town/entries";
import { canalOf } from "../src/algorithms/european-town/quay";
import { squareUse } from "../src/algorithms/european-town/square";
import { stuffs } from "../src/algorithms/house/stuffs";

test("only sample years can be chosen, before or after a renovation", () => {
	expect(visits).toEqual([
		"london-1735",
		"london-1800",
		"paris-1600",
		"paris-1750",
		"vienna-1750",
		"vienna-1890",
		"budapest-1750",
		"budapest-1800",
		"budapest-1890",
		"madrid-1750",
		"madrid-1860",
		"amsterdam-1630",
		"amsterdam-1720",
	]);
	expect(() => europeanTown({ region: "budapest", seen: 1850 }, 41)).toThrow(
		/1750, 1800, 1890/,
	);
	expect(() => europeanTown({ region: "madrid", seen: 1820 }, 41)).toThrow(
		/1750, 1860/,
	);
	expect(() =>
		europeanTown({ region: "london", seen: 1735 }, Infinity),
	).toThrow(RangeError);
	expect(courtOf(16, 5)).toEqual({ wings: 2, clear: 6, told: [] });
	expect(courtOf(15, 5)).toMatchObject({ wings: 1, clear: 10 });
	expect(courtOf(15, 5).told.length).toBe(1);
	expect(() => courtOf(17, 6.5)).toThrow(RangeError);
	for (const wing of [4, 6]) expect(courtOf(6 + 2 * wing, wing).clear).toBe(6);
	const madrid = (seen: number) => {
		const town = europeanTown({ region: "madrid", seen }, 41);
		const plaza = town.range(0, 768).find((t) => t.reference)!;
		expect(plaza.to - plaza.from - 16).toBeCloseTo(129, 6);
		expect(plaza.left + plaza.right).toBe(94);
		const plan = lotsOf(plaza);
		const ways = plan.lots.filter((l) => l.role === "gate" || l.role === "gap");
		expect(ways).toHaveLength(9);
		expect(ways.filter((l) => l.role === "gate")).toHaveLength(
			seen === 1750 ? 3 : 9,
		);
		expect(new Set(plan.lots.map((l) => l.floors))).toEqual(
			new Set([seen === 1750 ? 6 : 4]),
		);
		return ways.map(({ id, x, z, built }) => ({ id, x, z, built }));
	};
	expect(madrid(1750)).toEqual(madrid(1860));
});
test("the pavement changes with place and the later garden leaves the crossing open", () => {
	const floor = (id: (typeof visits)[number], district: Site["district"]) => {
		const town = europeanTown(datePlace(id), 41);
		const site = town
			.range(0, town.boundary(1) - 1)
			.find((s) => s.district === district)!;
		return streetscape(site).shape;
	};
	const surfaces = (id: (typeof visits)[number]) =>
		new Set(
			floor(id, "row")
				.look.filter((_, i) => i % 3 === 0)
				.map((k) => stuffs[k]),
		);
	expect(surfaces("amsterdam-1630").has("brick")).toBe(true);
	expect(surfaces("paris-1600").has("rubble")).toBe(true);
	expect(surfaces("london-1800").has("paving")).toBe(true);
	const old = floor("madrid-1750", "square"),
		next = floor("madrid-1860", "square");
	expect(
		old.look.filter((_, i) => i % 3 === 0).every((k) => stuffs[k] === "earth"),
	).toBe(true);
	expect(next.position.length).toBeGreaterThan(old.position.length);
	for (let j = old.position.length; j < next.position.length; j += 3) {
		if (Math.abs(next.position[j + 2]!) < 3) throw Error("blocked garden path");
	}
});
test("the stations inside all gates are under their own roofs, including the side courts", () => {
	for (const id of visits) {
		const town = europeanTown(datePlace(id), 41);
		const stops = entrances(town);
		for (const site of town.range(0, town.boundary(1) - 0.01)) {
			const { lots } = lotsOf(site);
			const spans = shelters(site, lots);
			for (const l of lots) {
				if (l.role !== "gate" && l.role !== "gap") continue;
				const stop = stops.get(l.id)!;
				for (const stage of [0, 1, 2, 3]) {
					const { s, aside } = stop.at(stage);
					expect(town.siteAt(s).id).toBe(site.id);
					if (stage === 1)
						expect(
							spans.some(
								(r) =>
									s >= r.from &&
									s < r.to &&
									aside >= r.left &&
									aside <= r.right,
							),
						).toBe(l.role === "gate");
				}
			}
		}
	}
});
function rectangle(l: Lot) {
	const c = Math.cos(l.turn),
		s = Math.sin(l.turn);
	return {
		x: l.x - (s * l.depth) / 2,
		z: l.z - (c * l.depth) / 2,
		a: l.width / 2,
		b: l.depth / 2,
		c,
		s,
	};
}
type Rect = ReturnType<typeof rectangle>;
function crosses(a: Rect, b: Rect) {
	const dx = b.x - a.x,
		dz = b.z - a.z;
	const c = Math.abs(a.c * b.c + a.s * b.s),
		s = Math.abs(a.s * b.c - b.s * a.c);
	return (
		Math.abs(a.c * dx - a.s * dz) < a.a + c * b.a + s * b.b - 1e-6 &&
		Math.abs(a.s * dx + a.c * dz) < a.b + s * b.a + c * b.b - 1e-6
	);
}
function checkLots(site: Site) {
	const lots = lotsOf(site).lots;
	const rects = lots.map(rectangle);
	for (const g of gates(site)) {
		const match = lots.filter(
			(l) =>
				(l.role === "gate" || l.role === "gap") &&
				Math.abs(l.z) < 1e-6 &&
				Math.abs(l.x - l.depth * Math.sin(l.turn) * 0.5 - (g.s - site.from)) <
					1e-6,
		);
		if (match.length !== 1 || (match[0]!.role === "gate") !== g.roof)
			throw Error("missing passage " + site.id);
	}
	for (const [i, l] of lots.entries()) {
		if (
			l.built < l.formed ||
			l.built > site.seen ||
			(l.refit !== undefined && (l.refit < l.built || l.refit > site.seen))
		)
			throw Error("date " + l.id);
		if (!(l.width > 0 && l.depth > 0)) throw Error("invalid " + l.id);
		if (!site.bend && l.role !== "gate" && l.role !== "gap") {
			const r = rects[i]!;
			if (Math.abs(r.z) - Math.abs(r.s) * r.a - Math.abs(r.c) * r.b < 1.8)
				throw Error("closed road " + l.id);
		}
		for (let j = 0; j < i; j++)
			if (crosses(rects[i]!, rects[j]!) && crosses(rects[j]!, rects[i]!))
				throw Error("overlap " + l.id + " " + lots[j]!.id);
	}
}
test("100 plans of every place and year: dimensions, non-overlap, joined tangents, grades and through ways", () => {
	let worst = 0;
	for (const id of visits)
		for (let seed = 1; seed <= 100; seed++) {
			const t = europeanTown(datePlace(id), seed);
			const sites = t.range(0, t.boundary(1) + 1);
			let uninterrupted = 0;
			let longest = 0;
			for (const site of sites) {
				uninterrupted = site.bend ? 0 : uninterrupted + site.to - site.from;
				longest = Math.max(longest, uninterrupted);
			}
			expect(longest).toBeLessThan(200);
			expect(new Set(sites.map((site) => site.district)).size).toBe(9);
			for (const [i, site] of sites.entries()) {
				checkLots(site);
				const next = sites[i + 1];
				if (!next) break;
				const end = onSite(site, site.to),
					start = onSite(next, next.from);
				for (const name of ["x", "y", "z", "heading", "grade", "s"] as const)
					worst = Math.max(worst, Math.abs(end[name] - start[name]));
				if (portico(site) && site.left !== 1.85) throw Error("arcade " + id);
				for (const g of gates(site))
					if (g.s <= site.from || g.s >= site.to) throw Error("gate " + id);
			}
		}
	expect(worst).toBeLessThan(0.001);
});
test("40 seeds of every visit: distinct street sequences and four or more spatial forms per km", () => {
	for (const id of visits) {
		const seen = new Set<string>();
		for (let seed = 1; seed <= 40; seed++) {
			const t = europeanTown(datePlace(id), seed);
			const sites = t.range(0, 10000).filter((s) => !s.bend);
			seen.add(
				sites
					.slice(0, 6)
					.map((s) => s.district)
					.join("/"),
			);
			for (let km = 0; km < 10; km++) {
				const forms = new Set(
					sites
						.filter((s) => s.from < (km + 1) * 1000 && s.to > km * 1000)
						.map((s) => s.district),
				);
				if (forms.size < 4) throw Error(id + " seed " + seed + " km " + km);
			}
		}
		expect(seen.size).toBeGreaterThanOrEqual(20);
	}
});
test("100 km on foot, reverse order, random access, old 32-bit boundaries and eviction", () => {
	for (const id of visits) {
		const road = europeanStreet(41, id),
			direct = europeanStreet(41, id);
		const indices = [
			512,
			1500,
			9216,
			...Array.from({ length: 101 }, (_, k) => k * 1000),
			road.town.boundary(2 ** 32 + 2) + 47,
		];
		const before = indices.map((s) => direct.town.siteAt(s)).reverse();
		let peak = 0;
		for (let s = 0; s <= 100000; s += 24) {
			road.forget(s);
			road.stretches(s - 30, s + 480);
			peak = Math.max(peak, road.town.held);
		}
		expect(peak).toBeLessThanOrEqual(6);
		for (const [i, s] of indices.reverse().entries()) {
			road.forget(s);
			const site = road.town.siteAt(s);
			expect(site).toEqual(before[i]!);
			expect(lotsOf(site)).toEqual(lotsOf(before[i]!));
		}
		const plan = road.town.range(0, 100000).filter((s) => !s.bend);
		let previous = "";
		for (let k = 0; k < 100; k++) {
			const types = plan
				.filter((site) => site.to > k * 1000 && site.from < (k + 1) * 1000)
				.map((site) => site.district);
			const signature = types.join("/");
			expect(signature).not.toBe(previous);
			previous = signature;
		}
		const sequence = plan
			.map((s) => s.district[0] + s.district.slice(-1))
			.join("");
		expect(sequence).not.toMatch(/(.{8})\1\1/);
		expect(road.town.siteAt(road.town.boundary(2 ** 32 + 2) + 47).key).not.toBe(
			road.town.siteAt(road.town.boundary(2) + 47).key,
		);
	}
});
test("every region produces finite walls, surfaces, fittings and a navigable street", () => {
	for (const id of visits) {
		const road = europeanStreet(41, id);
		for (const site of road.town.range(0, road.town.boundary(1) - 1)) {
			const { lots } = lotsOf(site);
			for (const shape of [
				streetscape(site).shape,
				buildings(site, lots.slice(0, 1), true).shape,
			]) {
				expect(
					shape.position.every(Number.isFinite) &&
						shape.normal.every(Number.isFinite),
				).toBe(true);
				expect(
					shape.index.every((i) => i >= 0 && i < shape.position.length / 3),
				).toBe(true);
			}
			const s = (site.from + site.to) / 2;
			const p = road.at(s);
			expect(road.near(p.x, p.z, 2)).toBeLessThan(0.001);
			if (site.bend || portico(site))
				expect(europeanWay(road).slowAt!(s)).toBeLessThan(1);
		}
	}
});

test("the space occupied by a walker is clear of actual treads, columns and vaults", () => {
	for (const id of visits) {
		const t = europeanTown(datePlace(id), 41);
		for (const site of t.range(0, t.boundary(1) - 1)) {
			if (site.bend) continue;
			const lots = lotsOf(site).lots;
			const chosen = lots.filter(
				(l) =>
					l.role === "gate" ||
					l.role === "shop" ||
					l.role === "wing" ||
					l === lots[0] ||
					l === lots.at(-1),
			);
			const { shape, fittings } = buildings(site, chosen, true);
			for (const { at } of fittings)
				if (Math.abs(at[2]) < 0.96)
					throw Error("fitting " + id + " " + site.id);
			for (let i = 0; i < shape.index.length; i += 3) {
				let lo = Infinity,
					hi = -Infinity,
					bottom = Infinity;
				for (let j = 0; j < 3; j++) {
					const index = shape.index[i + j]! * 3;
					const z = shape.position[index + 2]!;
					lo = Math.min(lo, z);
					hi = Math.max(hi, z);
					bottom = Math.min(bottom, shape.position[index + 1]!);
				}
				if (lo < 0.8 && hi > -0.8 && bottom < 2.2 + Math.max(0, site.rise))
					throw Error(
						"intrusion " + id + " " + site.id + " " + [lo, hi, bottom],
					);
			}
		}
	}
});

test("both ends of very distant circular arcs meet within a millimetre", () => {
	const t = europeanTown({ region: "budapest", seen: 1750 }, 41);
	let worst = 0;
	for (const start of [-(2 ** 34), -(2 ** 32), 2 ** 32, 2 ** 34]) {
		for (let i = start; i < start + 100; i++) {
			const strip = t.range(t.boundary(i), t.boundary(i + 1) + 1);
			for (let j = 1; j < strip.length; j++) {
				const a = strip[j - 1]!,
					b = strip[j]!,
					end = onSite(a, a.to);
				const gap = Math.hypot(
					end.x - b.x,
					end.y - b.y,
					end.z - b.z,
					end.heading - b.heading,
					end.grade,
					end.s - b.from,
				);
				worst = Math.max(worst, gap);
			}
		}
	}
	expect(worst).toBeLessThan(0.001);
});

test("the same trees return on a second visit, set back from the walk and clear of the walls", () => {
	const kinds = new Set<string>();
	for (const id of visits) {
		const city = europeanTown(datePlace(id), 41);
		const first = city.range(0, city.boundary(1) - 1);
		for (const site of first) {
			const { trees, shape, roadEnd } = streetscape(site);
			expect(roadEnd).toBeGreaterThan(0);
			expect(roadEnd % 3).toBe(0);
			expect(roadEnd).toBeLessThanOrEqual(shape.index.length);
			if (!trees.length) continue;
			expect(streetscape(site).trees).toEqual(trees);
			for (const {
				at: [x, y, z],
				tall,
				sort,
			} of trees) {
				kinds.add(sort);
				if (!(
					tall > 2 &&
					tall < 14 &&
					x > 0 &&
					x < site.to - site.from &&
					Number.isFinite(y) &&
					Math.abs(z) > 3 &&
					Math.abs(z) + 0.84 < (z < 0 ? site.left : site.right)
				))
					throw Error("tree in a path or a wall " + id + " " + site.id);
			}
		}
	}
	expect([...kinds].sort()).toEqual(["ash", "cypress", "oak", "olive"]);
});

test("a trade keeps its doorway and shelter at a distance, and sells its own goods under its sign", () => {
	const guilds = new Set<number>();
	for (const id of visits) {
		const city = europeanTown(datePlace(id), 41);
		const site = city
			.range(0, city.boundary(1) - 1)
			.find((a) => a.district === "row")!;
		const shops = lotsOf(site).lots.filter((lot) => isShop(site, lot));
		expect(shops.length, id).toBeGreaterThan(0);
		for (const lot of shops) {
			const close = buildings(site, [lot], true),
				far = buildings(site, [lot], false);
			expect(close.lamps.length).toBeGreaterThan(0);
			expect(close.trimStart).toBeGreaterThan(0);
			expect(close.shape.index.length).toBe(
				close.trimStart + close.trim.index.length,
			);
			// The shop shell includes its counter, fascia and canopy. The first 2.6 m
			// of the shop is unaffected by the distance at which its goods are added.
			const structure = (shape: typeof close.shape) => {
				const shells = [];
				for (let i = 0; i < shape.position.length; i += 3) {
					const y = shape.position[i + 1]! - lot.y;
					const z = (shape.position[i + 2]! - lot.z) * Math.cos(lot.turn);
					if (
						(Math.abs(y - 0.883) < 0.001 && Math.abs(z - 0.192) < 0.001) ||
						(Math.abs(y - 2.6) < 0.001 && Math.abs(z + 1.34) < 0.001)
					)
						shells.push(shape.position.slice(i, i + 3));
				}
				return shells;
			};
			const parts = structure(far.shape);
			expect(parts.length).toBeGreaterThan(0);
			expect(structure(close.shape)).toEqual(parts);
			const mask = close.trim.look.filter(
				(_, i) => i % 3 === 1 && stuffs[close.trim.look[i - 1]!] === "lettered",
			);
			expect(
				close.trim.look.some((v, i) => i % 3 === 0 && stuffs[v] === "lamp"),
			).toBe(true);
			const pictures = mask.filter((k) => k >= 4 * trades.length);
			expect(pictures.length).toBe(8);
			expect(new Set(pictures).size).toBe(1);
			const trade = pictures[0]! % 4;
			guilds.add(trade);
			if (site.seen < 1650) expect(mask).toEqual(pictures);
			else {
				expect(mask[0]!).toBeLessThan(4 * trades.length);
				expect(mask.slice(0, 4)).toEqual(Array(4).fill(mask[0]));
			}
			expect(mask[0]! % 4).toBe(trade);
			if (trade === 2 && Math.abs(lot.z) > 2.12)
				expect(close.fittings.some((a) => a.name === "produce")).toBe(true);
		}
	}
	expect(guilds.size).toBe(4);
});

test("housing, shops and civic streets are continuous across turns, with different frontage and uses", () => {
	for (const id of visits) {
		const t = europeanTown(datePlace(id), 41);
		const sites = t.range(0, 10000);
		const uses = new Map<string, { houses: number; shops: number }>();
		for (const [i, site] of sites.entries()) {
			const next = sites[i + 1];
			if (next && !(site.bend && next.bend))
				expect(next.quarter).toBe(site.quarter);
			if (!site.bend) continue;
			const totals = uses.get(site.quarter) ?? { houses: 0, shops: 0 };
			const lots = lotsOf(site).lots;
			totals.houses += lots.length;
			totals.shops += lots.filter((l) => isShop(site, l)).length;
			uses.set(site.quarter, totals);
		}
		expect(uses.size).toBe(3);
		const ratio = (k: string) => uses.get(k)!.shops / uses.get(k)!.houses;
		expect(ratio("shops")).toBeGreaterThan(2 * ratio("homes"));
	}
});
test("the canal is level between quays and never substitutes water for the walking surface", () => {
	const sides = new Set<number>();
	for (const seed of [1, 3, 5, 7, 9, 41]) {
		const town = europeanTown(datePlace("amsterdam-1720"), seed);
		for (const site of town.range(-500, 2200)) {
			if (site.district !== "edge") {
				expect(canalOf(site)).toBeUndefined();
				continue;
			}
			const canal = canalOf(site)!;
			const { shape, trees, roadEnd } = streetscape(site);
			sides.add(site.open);
			expect(site.rise).toBe(0);
			const water = new Set<number>();
			for (let i = 0; i < roadEnd; i++) {
				const j = shape.index[i]! * 3;
				const z = shape.position[j + 2]!;
				if (stuffs[shape.look[j]!] !== "water") continue;
				expect(shape.position[j + 1]).toBeCloseTo(canal.surface, 5);
				expect(Math.abs(z)).toBeGreaterThanOrEqual(4.5);
				water.add(z);
			}
			expect([...water].sort((a, b) => a - b)).toEqual([
				canal.middle - canal.half,
				canal.middle + canal.half,
			]);
			for (const tree of trees)
				expect(Math.abs(tree.at[2] - canal.middle)).toBeGreaterThan(
					canal.half + 0.84,
				);
		}
	}
	expect(sides.size).toBe(2);
});
test("the square, garden, arcade and passage have their own uses, with room to walk through", () => {
	const find = (id: (typeof visits)[number], kind: Site["district"]) =>
		europeanTown(datePlace(id), 41)
			.range(0, 900)
			.find((s) => s.district === kind)!;
	const market = find("paris-1750", "square");
	expect(squareUse(market)?.kind).toBe("market");
	expect(streetscape(market).fittings.some((f) => f.name === "produce")).toBe(
		true,
	);
	expect(squareUse(find("london-1735", "garden"))?.kind).toBe("railings");
	expect(squareUse(find("vienna-1890", "avenue"))?.kind).toBe("pavilion");
	expect(squareUse(find("vienna-1750", "avenue"))).toBeUndefined();
	const arcade = find("madrid-1750", "lane");
	expect(portico(arcade)).toBe(true);
	expect(arcade.right - 1.75).toBeGreaterThan(4);
	const court = find("budapest-1890", "court");
	expect(lotsOf(court).lots.some((l) => l.tower && l.role === "gate")).toBe(
		true,
	);
	for (const id of visits) {
		const t = europeanTown(datePlace(id), 41);
		for (const site of t.range(0, t.boundary(1) - 1)) {
			if (site.bend) continue;
			const { shape, roadEnd, fittings } = streetscape(site);
			for (const part of fittings)
				expect(Math.abs(part.at[2])).toBeGreaterThan(1);
			for (let i = roadEnd; i < shape.index.length; i += 3) {
				const z = shape.index
					.slice(i, i + 3)
					.map((k) => shape.position[k * 3 + 2]!);
				if (Math.min(...z) < 1 && Math.max(...z) > -1)
					throw Error("blocked walk " + id + " " + site.id);
			}
			for (const l of lotsOf(site).lots.filter((l) => l.garden)) {
				const near = buildings(site, [l], true);
				expect(near.trees).toHaveLength(1);
				expect(near.trees).toEqual(buildings(site, [l], false).trees);
				expect(Math.abs(near.trees[0]!.at[2])).toBeGreaterThan(3);
			}
		}
	}
});

function streetOf(id: (typeof visits)[number], district: Site["district"]) {
	return europeanTown(datePlace(id), 41)
		.range(0, 1000)
		.find((s) => s.district === district)!;
}
test("a plot keeps its city roof and recessed glazing when the walker approaches", () => {
	for (const [id, roof] of [
		["london-1800", "parapet"],
		["paris-1600", "steep"],
		["paris-1750", "mansard"],
		["vienna-1890", "hip"],
		["budapest-1800", "tile"],
		["budapest-1890", "pavilion"],
		["madrid-1860", "tile"],
		["amsterdam-1630", "steps"],
		["amsterdam-1720", "bell"],
	] as const) {
		const site = streetOf(id, "row");
		const home: Lot = {
			...lotsOf(site).lots[0]!,
			key: 31,
			role: "hall",
			garden: false,
			width: 6.6,
			depth: 10,
			floors: 4,
			x: 0,
			y: 0,
			z: -6,
			turn: 0,
			refit: site.seen === 1720 ? 1710 : undefined,
		};
		// Keep the same width, orientation and number of storeys across cities.

		const style = architecture(site, home);
		expect(style.roof, id).toBe(roof);
		const check = (near: boolean) => {
			const { shape, trim } = buildings(site, [home], near);
			const panes = [];
			for (let i = 0; i < trim.look.length; i += 3) {
				if (stuffs[trim.look[i]!] !== "glass") continue;
				const [x, y, z] = trim.position.slice(i, i + 3);
				if (
					z! > home.z - 0.09 ||
					z! < home.z - 0.21 ||
					Math.abs(x!) > home.width / 2
				)
					throw Error("unseated pane " + id);
				panes.push(x, y, z);
			}
			expect(panes.length, id).toEqual(12 * (style.bays * home.floors - 1));
			let top = 0;
			for (let i = 1; i < shape.position.length; i += 3)
				top = Math.max(top, shape.position[i]!);
			expect(top).toBeGreaterThan(home.floors * home.level + 1.6);
			return { top, panes };
		};
		const close = check(true),
			far = check(false);
		expect(close.panes).toEqual(far.panes);
		expect(close.top, id).toBeCloseTo(far.top, 1);
		if (id === "amsterdam-1720") {
			expect(architecture(site, { ...home, refit: undefined }).roof).toBe(
				"steps",
			);
			expect(architecture(site, { ...home, key: 32 }).roof).toBe("neck");
		}
	}
});

test("the approach to a court has real windows on the reverse of its gate", () => {
	for (const id of [
		"vienna-1890",
		"budapest-1890",
		"paris-1750",
		"amsterdam-1720",
	] as const) {
		const site = streetOf(id, "court");
		const gate = lotsOf(site).lots.find((l) => l.role === "gate")!;
		const { trim } = buildings(site, [gate], true);
		const faces = new Set<string>();
		for (let i = 0; i < trim.look.length; i += 3) {
			if (stuffs[trim.look[i]!] !== "glass") continue;
			const z =
				(trim.position[i]! - gate.x) * Math.sin(gate.turn) +
				(trim.position[i + 2]! - gate.z) * Math.cos(gate.turn);
			if (z < -0.09 && z > -0.21) faces.add("front");
			if (z + gate.depth > 0.09 && z + gate.depth < 0.21) faces.add("back");
		}
		expect(faces.size, id).toBe(2);
	}
});
test("moored cargo, cafe terraces, sun shades, gutters and inlaid pavement belong to their streets", () => {
	const quay = streetOf("amsterdam-1720", "edge");
	const canal = canalOf(quay)!;
	const casks = streetscape(quay).fittings.filter((f) => f.name === "cask");
	expect(casks.length).toBe(6);
	for (const { at } of casks) {
		expect(at[1]).toBeGreaterThan(canal.surface);
		expect(Math.abs(at[2] - canal.middle)).toBeLessThan(canal.half);
	}
	const ring = streetOf("vienna-1890", "avenue");
	expect(terraceSide(ring)).toBe(-squareUse(ring)!.side);
	expect(terraceSide(streetOf("vienna-1750", "avenue"))).toBeUndefined();
	const hasBorder = (id: (typeof visits)[number]) => {
		const { shape, roadEnd } = streetscape(streetOf(id, "court"));
		return shape.index
			.slice(0, roadEnd)
			.some((j) => stuffs[shape.look[j * 3]!] === "tile");
	};
	expect(hasBorder("budapest-1890")).toBe(true);
	expect(hasBorder("budapest-1800")).toBe(false);
	const site = streetOf("london-1800", "row");
	const { shape, roadEnd } = streetscape(site);
	const drops = shape.index.slice(0, roadEnd).map((j) => {
		const x = shape.position[j * 3]!,
			y = shape.position[j * 3 + 1]!;
		return onSite(site, site.from + x).y - site.y - y;
	});
	expect(Math.max(...drops)).toBeCloseTo(0.074, 4);
	const lane = streetOf("madrid-1860", "lane");
	const shop = lotsOf(lane).lots.find((l) => l.z > 0 && l.key % 3 !== 0)!;
	const canvas = buildings(lane, [shop], false).shape;
	const hems = canvas.position.filter(
		(y, i) => i % 3 === 1 && Math.abs(canvas.position[i + 1]! - 3.5) < 0.45,
	);
	expect(hems.length).toBeGreaterThan(1);
	expect(Math.min(...hems)).toBeGreaterThan(3.1);
});
