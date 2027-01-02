import { test, expect } from "bun:test";
import {
	adjacent,
	directions,
	district,
	edge,
	keyOf,
	local,
	offset,
	opposite,
	origin,
	profiles,
	seedAt,
	size,
	world,
	type Direction,
	type Profile,
} from "../src/algorithms/medina/district";
import { far, type At } from "../src/algorithms/medina/ground";
import {
	advance,
	clearWay,
	leg,
	pathIn,
	routeCache,
	step,
	walkable,
	type Walk,
} from "../src/algorithms/medina/walk";
import { findSets, resumeSearch } from "../src/stages/medina/search";
import { sites } from "../src/stages/medina/ground";
import {
	medinaSetting,
	studyValues,
	createMedinaStage,
} from "../src/stages/medina";
import { study } from "../src/stages/medina/study";
import { roomFor } from "../src/stages/rooms/plan";
import { bookmark, restore, type Visit } from "../src/stages/medina/bookmark";
import { BufferGeometry } from "three";
import { fittingNames } from "../src/algorithms/medina";
import { distances } from "../src/parts/models/read";
import type { MedinaModels } from "../src/parts/medina/three";
import { createMedinaPlace } from "../src/places/medina/scene";

const dirs = Object.keys(directions) as Direction[];
const styles = Object.keys(profiles) as Profile[];
const huge = { ix: -1000000000000n, iz: 1000000000000n };
test("隣接する1,200辺で幅、壁の端、方向と進める床が両側から一致", () => {
	const w = world();
	expect(local(origin, [-0.1, -128.1])).toEqual({
		at: { ix: -1n, iz: -2n },
		point: [127.9, 127.9],
	});
	expect(seedAt(w, huge)).not.toBe(seedAt(w, offset(huge, 2 ** 32, 0)));
	expect(seedAt(w, huge)).not.toBe(seedAt(w, { ix: -huge.ix, iz: huge.iz }));
	for (let i = 0; i < 300; i++) {
		const w = world(styles[i % styles.length]!, BigInt(i), {
			street: i % 2 ? 4 : 9,
			lane: i % 2 ? 4 : 2.2,
		});
		const a = offset(i % 2 ? huge : origin, i - 150, (i % 31) - 15),
			b = district(w, a);
		for (const [p, q] of b.streets) expect(clearWay(b, p, q)).toBe(true);
		for (const d of dirs) {
			const next = adjacent(a, d),
				other = opposite[d];
			const h = edge(w, a, d),
				c = district(w, next);
			expect(edge(w, next, other)).toEqual(h);
			const [x, z] = b.ports[d],
				[u, v] = c.ports[other],
				[dx, dz] = directions[d];
			expect(far([x - size * dx, z - size * dz], [u, v])).toBeLessThan(0.001);
			for (const delta of [0, h.width / 2 - 0.381, h.width / 2 - 0.379]) {
				const ok = delta < h.width / 2 - 0.38;
				expect(walkable(b, [x + dz * delta, z + dx * delta])).toBe(ok);
				expect(walkable(c, [u + dz * delta, v + dx * delta])).toBe(ok);
			}
		}
	}
}, 60000);

test("1万街区を東西南北に歩く。出口まで全線通れ、前進を続けて重複しない", () => {
	const w = world("yazd", 1234n);
	for (const d of dirs) {
		let at = huge;
		for (let i = 0; i < 2500; i++) {
			const b = district(w, at);
			let prev = b.ports[opposite[d]];
			for (const p of leg(b, {
				at,
				point: prev,
				seed: 51,
				toward: d,
				via: [],
			})) {
				expect(clearWay(b, prev, p)).toBe(true);
				prev = p;
			}
			expect(prev).toEqual(b.ports[d]);
			at = adjacent(at, d);
		}
		expect(at).toEqual(
			offset(huge, directions[d][0] * 2500, directions[d][1] * 2500),
		);
	}
}, 120000);

test("どの地域でも門から書斎へ入り、広場に戻る。壁や池は横切れない", () => {
	for (const k of styles) {
		const w = world(k);
		const layouts = new Set<string>();
		for (let i = 0; i < 30; i++) {
			const at = offset(origin, i, 0),
				b = district(w, at);
			layouts.add(JSON.stringify([b.streets, b.plots]));
			const c = b.courts[0]!,
				[l, , r, h] = c.box;
			const gate: At = [c.gate, h + 1],
				desk: At = [r - 4.2, c.z];
			expect(clearWay(b, gate, [c.gate, c.z])).toBe(true);
			expect(clearWay(b, [l + 1, h + 1], [l + 1, h - 3])).toBe(false);
			if (c.basin) expect(walkable(b, [c.x - 6, c.z])).toBe(false);
			for (const p of [pathIn(b, gate, desk), pathIn(b, desk, b.centre)]) {
				expect(p).toBeDefined();
				for (let j = 1; j < p!.length; j++)
					expect(clearWay(b, p![j - 1]!, p![j]!)).toBe(true);
			}
		}
		expect(layouts.size).toBe(30);
	}
	const w = world(),
		get = routeCache(w),
		b = get(huge);
	const walk: Walk = {
		at: huge,
		point: [0.5, b.ports.west[1]],
		via: [],
		toward: "west",
		seed: 36,
	};
	const back = step(get, step(get, walk, -3, 0), 3, 0);
	expect(back.at).toEqual(huge);
	expect(far(back.point, walk.point)).toBeLessThan(0.001);
	const c = b.courts[0]!,
		p: At = [c.gate + 3, c.box[3] + 1];
	const stopped = step(get, { ...walk, point: p }, 0, -20);
	expect(stopped.point[1]).toBeGreaterThanOrEqual(c.box[3] + 0.38);
});
test("各設定30の町で店先の通行範囲、固有建築の番地、歴史舞台の根拠を保つ", () => {
	for (const profile of styles) {
		const designs = new Set<string>();
		for (let seed = 0n; seed < 30n; seed++) {
			const w = world(profile, seed);
			const b = district(w);
			designs.add(
				JSON.stringify([
					b.streets,
					b.plots,
					b.courts,
					b.town.plots.map((p) => p.high),
				]),
			);
			let fronts = 0;
			for (const p of b.town.plots)
				for (const side of p.sides)
					if (side.market) {
						fronts++;
						const u = (side.a[0] + side.b[0]) / 2;
						const z = side.a[1],
							d = Math.sign(b.centre[1] - z);
						expect(walkable(b, [u, z + 0.65 * d])).toBe(false);
						expect(walkable(b, [u, z + 1.15 * d])).toBe(true);
					}
			expect(fronts).toBeGreaterThan(0);
			const seen = [
				b,
				...dirs.map((d) => district(w, adjacent(origin, d))),
			].flatMap((block) =>
				block.courts.flatMap((c) => (c.landmark ? [c.landmark] : [])),
			);
			expect(new Set(seen).size).toBe(seen.length);
			expect(seen.length).toBe(
				profile === w.values.style ? 0 : profile === "samarkand" ? 2 : 1,
			);
			if (profile !== w.values.style) {
				expect(w.values.crowns).toBe(0);
				const site = sites(b).find(
					(it) => it.site.part === b.courts[0]!.landmark,
				)!.site;
				expect(medinaSetting(w, site).reference?.source).toMatch(/^https:/);
			}
		}
		expect(designs.size).toBe(30);
	}
}, 60000);
test("途中の経路も含めて再開。未知の版、壁の中や別の出口を指定したデータは止める", () => {
	const w = world("sanaa", 2n ** 65n),
		get = routeCache(w);
	const walk = advance(
		get,
		{ at: huge, point: get(huge).centre, toward: "north", seed: 4, via: [] },
		542.7,
	);
	const visit: Visit = {
		w,
		walk,
		yaw: -0.2,
		pitch: 0.01,
		time: "night",
		auto: true,
	};
	const data = JSON.parse(JSON.stringify(bookmark(visit)));
	const read = restore(data);
	expect(read).toEqual(visit);
	expect(advance(routeCache(read.w), read.walk, 310.54)).toEqual(
		advance(get, walk, 310.54),
	);
	expect(() => restore({ ...data, version: 5 })).toThrow();
	expect(() =>
		restore({ ...data, world: { ...data.world, profile: undefined } }),
	).toThrow();
	expect(() =>
		restore({ ...data, world: { ...data.world, profileVersion: 7 } }),
	).toThrow();
	expect(() =>
		restore({ ...data, site: { ...data.site, ix: "1.5" } }),
	).toThrow();
	expect(() =>
		restore({ ...data, view: { ...data.view, x: 2, z: 2 } }),
	).toThrow();
	expect(() =>
		restore({ ...data, walk: { ...data.walk, via: [[1, 1]] } }),
	).toThrow();
});
test("100条件の検索を続けても同じ候補は出ない。保存した住所から全カットへ直接戻る", () => {
	for (let i = 0; i < 100; i++) {
		const w = world(styles[i % 3]!, BigInt(i));
		const kind = i % 4 ? "court" : "market";
		const needs = {
			kind: kind as "court" | "market",
			people: i % 2 ? 4 : 2,
			handoff: true,
			shots: ["wide", "above", "shoulder"],
			water: kind === "court" && i % 3 === 0,
		};
		const search = findSets(w, huge, needs);
		const first = search.next();
		const savedSearch = search.checkpoint();
		const second = search.next();
		expect(resumeSearch(savedSearch).next()).toEqual(second);
		const results = [...first.candidates, ...second.candidates];
		expect(results.length).toBe(6);
		expect(
			new Set(results.map(({ site }) => keyOf(site.at) + "/" + site.plot)).size,
		).toBe(6);
		const site = results[0]!.site,
			cut = medinaSetting(w, site);
		const data = bookmark({
			w,
			walk: {
				at: site.at,
				point: cut.centre,
				seed: 3,
				via: [],
				toward: "east",
			},
			time: "day",
			yaw: 0,
			pitch: 0,
			auto: false,
			stage: { site, shot: "wide" },
		});
		const saved = restore(JSON.parse(JSON.stringify(data)));
		expect(medinaSetting(saved.w, saved.stage!.site).plan).toEqual(cut.plan);
		expect(cut.plan.reach).toContainEqual(["left", "right"]);
		if (needs.water) expect(cut.plan.marks.pool!.water).toBeDefined();
	}
}, 60000);
test("近所、既知の史跡、別の町、不成立を区別。時代の違う観測施設を重複させない", () => {
	const w = world("samarkand"),
		point = district(w).centre;
	const near = findSets(
		w,
		origin,
		{ kind: "court" },
		{ mode: "near", point, metres: 100 },
	).next();
	expect(near.candidates.length).toBeGreaterThan(0);
	for (const c of near.candidates) expect(c.metres).toBeLessThanOrEqual(100);
	const found = findSets(
		w,
		origin,
		{ kind: "market" },
		{ mode: "near", point, metres: 300 },
	);
	const batch = found.next();
	const continuing = resumeSearch(found.checkpoint());
	const after = found.next();
	expect(continuing.next()).toEqual(after);
	const distances = [...batch.candidates, ...after.candidates].map(
		(it) => it.metres!,
	);
	expect(distances.length).toBeGreaterThan(3);
	expect(distances).toEqual(distances.toSorted((a, b) => a - b));
	expect(findSets(w, origin, { kind: "lane", people: 4 }).next().reason).toBe(
		"条件が両立しません",
	);
	const instrument = findSets(w, huge, { kind: "observatory" }).next();
	expect(instrument.done).toBe(true);
	expect(
		medinaSetting(w, instrument.candidates[0]!.site).reference?.subject,
	).toContain("40 m");
	expect(instrument.candidates.map((v) => v.site.at)).toEqual([
		{ ix: 1n, iz: 0n },
	]);
	expect(
		findSets(w, origin, { kind: "hospital" }).next().candidates,
	).toHaveLength(0);
	expect(findSets(w, origin, { kind: "study", distance: 24 }).next().done).toBe(
		true,
	);
	const alt = findSets(
		w,
		origin,
		{ kind: "academy" },
		{ mode: "worlds" },
	).next();
	expect(new Set(alt.candidates.map((c) => c.world.seed)).size).toBe(3);
	for (const k of styles)
		for (const at of [origin, offset(origin, 1, 0)]) {
			const w = world(k);
			for (const { site } of sites(district(w, at))) {
				const cut = medinaSetting(w, site);
				for (const key of ["wide", "above", "medium"])
					expect(cut.plan.shots[key]).toBeDefined();
				for (const mark of Object.values(cut.plan.marks))
					expect(cut.groundAt(...mark.at)).toBe(0);
				if (cut.plan.marks.start)
					expect(far(cut.plan.marks.start.at, cut.plan.marks.end!.at)).toBe(24);
			}
		}
});
test("room の開いた戸口に内外の立ち位置が合う。舞台の原点は町の床", () => {
	const w = world(),
		site = findSets(w, origin, { kind: "study", seats: true }).next()
			.candidates[0]!.site;
	const cut = medinaSetting(w, site);
	const room = roomFor(studyValues(w.profile)).stage;
	for (const name of ["outside-door", "inside-door"])
		expect(far(room.marks[name]!.at, cut.plan.marks[name]!.at)).toBeLessThan(
			0.001,
		);
	expect(room.fixtures!.door!.prop).toBe("room-door");
	expect(cut.groundAt(-3.8, 0)).toBe(0);
	expect(cut.groundAt(-3.8, 1)).toBeUndefined();
});
test("往復、古い結果の棄却、上限、撮影後の解放。借りたGLBは残す", async () => {
	const stock = Object.fromEntries(
		fittingNames.map((name) => [
			name,
			Object.fromEntries(distances.map((d) => [d, new BufferGeometry()])),
		]),
	) as MedinaModels;
	let released = 0;
	for (const model of Object.values(stock))
		for (const d of distances)
			model[d].addEventListener("dispose", () => released++);
	const w = world(),
		place = await createMedinaPlace(w, study(w.profile), stock);
	const c = district(w).centre;
	place.view(origin, c);
	const old = place.task()!;
	place.view(huge, c);
	expect(old.apply(old.build())).toBe(false);
	while (place.more()) {}
	expect(place.stats.blocks).toBe(25);
	place.view(origin, c);
	while (place.more()) {}
	expect(place.stats.blocks).toBe(25);
	place.dispose();
	expect(place.group.children).toHaveLength(0);
	const stage = await createMedinaStage(
		medinaSetting(w, sites(district(w))[0]!.site),
		stock,
	);
	expect(stage.groundAt(0, 0)).toBe(0);
	expect(stage.lamps.length).toBeGreaterThan(0);
	stage.dispose();
	const room = createMedinaStage(
		medinaSetting(
			w,
			sites(district(w)).find((s) => s.site.part === "study")!.site,
		),
		stock,
	);
	const indoor = await room;
	expect(indoor.groundAt(-3.8, 0)).toBe(0);
	indoor.setDoor(0);
	expect(indoor.room?.doorOpen).toBe(0);
	expect(indoor.groundAt(-3.8, 0)).toBeUndefined();
	indoor.setDoor(1);
	expect(indoor.groundAt(-3.8, 0)).toBe(0);
	indoor.dispose();
	expect(released).toBe(0);
}, 60000);
