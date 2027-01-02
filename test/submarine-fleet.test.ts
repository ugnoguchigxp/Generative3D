import { beforeAll, expect, test } from "bun:test";
import { Scene, Vector3 } from "three";
import { submarineKinds } from "../src/algorithms/boat/submarine";
import { steelHull } from "../src/algorithms/boat/wreck";
import type { Dive } from "../src/themes/submarine/dive";
import { planOf } from "../src/themes/submarine/fleet";
import { floorAt } from "../src/themes/submarine/ground";
import {
	createJourney,
	poseAt,
	stageAt,
} from "../src/themes/submarine/journey";
import { ROUND } from "../src/themes/submarine/order";
import { sharedUniforms } from "../src/themes/submarine/scene-layers";
import { createFleet } from "../src/themes/submarine/scene-ships";
import { shoalsMet } from "../src/themes/submarine/shoal/plan";
import { buildSight } from "../src/themes/submarine/sights";
import { passingAt } from "../src/themes/submarine/transit";
import { dives, raiseSea } from "./submarine-voyage";

beforeAll(raiseSea, 30_000);

const nameOf = ({ sight }: Dive): string =>
	sight.vessel?.kind ??
	(sight.kind === "warship" ? steelHull(sight.variant).kind : sight.kind);
const military = [
	"battleship",
	"destroyer",
	"transport",
	"cruiser",
	...submarineKinds,
];

test("every full round visits two wrecks and passes two live submarines, once down and once up", () => {
	for (const seed of [1, 2, 3, 7, 9, 11, 29]) {
		const list = dives(seed, ROUND * 3);
		const first = list.findIndex((d) => d.surfaces) + 1;
		for (const i of [first, first + ROUND]) {
			const round = list.slice(i, i + ROUND);
			expect(round.at(-1)!.surfaces).toBe(true);
			const wrecks = round.filter(
				(d) => d.sight.kind === "galleon" || d.sight.kind === "warship",
			);
			expect(wrecks).toHaveLength(2);
			const passes = round.filter((d) => d.transit);
			expect(passes).toHaveLength(wrecks.length);
			expect(passes.map((d) => d.transit!.kind)).toEqual([
				"modern-sub",
				"u-boat",
			]);
			for (const d of passes) {
				const p = d.transit!,
					mid = (p.start + p.end) / 2;
				const leg = stageAt(d, mid);
				expect(leg.start).toBeLessThanOrEqual(p.start);
				expect(leg.end).toBeGreaterThanOrEqual(p.end);
				expect(leg.stage === "ascent").toBe(p.kind === "u-boat");
				expect(p.end < d.round.from || p.start > d.round.to).toBe(true);
				expect(
					d.encounters.every((e) => p.start >= e.end || p.end <= e.start),
				).toBe(true);
				expect(
					shoalsMet(d).every(
						(s) => s.level + 3 <= p.start + 6 || s.level - 9 >= p.end - 6,
					),
				).toBe(true);
				const { long, wide } = planOf(p.kind, d.seed).asked;
				const at = passingAt(p, mid);
				expect(Math.sin(at.yaw) * p.vx + Math.cos(at.yaw) * p.vz).toBeCloseTo(
					Math.hypot(p.vx, p.vz),
				);
				const centre = poseAt(d, mid);
				expect(
					(at.x - centre.x) * Math.cos(centre.heading) +
						(at.z - centre.z) * Math.sin(centre.heading),
				).toBeGreaterThan(28);
				expect(at.y).toBeLessThan(-21);
				let gap = Infinity,
					above = Infinity;
				for (let t = p.start; t <= p.end; t += 0.5) {
					const eye = poseAt(d, t),
						w = passingAt(p, t);
					for (let i = -8; i <= 8; i++) {
						const x = w.x + ((long * i) / 16) * Math.sin(w.yaw),
							z = w.z + ((long * i) / 16) * Math.cos(w.yaw);
						gap = Math.min(gap, Math.hypot(eye.x - x, eye.z - z) - wide / 2);
						above = Math.min(above, w.y - floorAt(d.floor, x, z));
					}
				}
				expect(gap).toBeGreaterThan(4);
				expect(above).toBeGreaterThan(10);
			}
		}
	}
}, 30_000);

test("all thirteen hulls rotate without replacement and a held military selection excludes civilian vessels", () => {
	const list = dives(7, 11 * ROUND);
	const wood = list.filter((d) => d.sight.kind === "galleon").map(nameOf);
	const steel = list.filter((d) => d.sight.kind === "warship").map(nameOf);
	expect(new Set(wood.slice(0, 3))).toEqual(
		new Set(["galleon", "carrack", "ship-of-the-line"]),
	);
	expect(new Set(steel.slice(0, 10))).toEqual(
		new Set([...military, "steamer", "liner", "tanker", "trawler"]),
	);
	expect(wood[3]).toBe(wood[0]);
	expect(steel[10]).toBe(steel[0]);
	const journey = createJourney(7);
	journey.choose("warship", 0, true);
	const names = [];
	let d = journey.diveAt(0);
	for (let i = 0; i < 6; i++) {
		journey.prepare(d.end - 1);
		names.push(nameOf(d));
		d = journey.diveAt(d.end + 0.1);
	}
	expect(new Set(names)).toEqual(new Set(military));
	journey.choose(null, d.start);
	expect(journey.diveAt(d.start)).toBe(d);
	expect(journey.diveAt(d.end + 0.1).sight.kind).not.toBe("warship");
	expect(nameOf(journey.diveAt(0))).toBe(names[0]!);
	const auto = createJourney(7);
	auto.diveAt(list.at(-1)!.start);
	for (const dive of list.slice(0, ROUND)) {
		auto.prepare(dive.end - 1);
		const back = auto.diveAt(dive.start);
		expect(nameOf(back)).toBe(nameOf(dive));
		expect(back.transit).toEqual(dive.transit);
	}
}, 30_000);

test("the nine new wrecks use the original sections, fit the prepared floor and leave a clear approach on either side", () => {
	const covered = new Set<string>();
	for (const seed of [7, 9, 3, 6, 8, 21, 11, 1, 4, 19, 58, 34]) {
		for (const { sight } of dives(seed, 24)) {
			if (!sight.vessel) continue;
			const key = sight.vessel.kind + sight.side;
			if (covered.has(key)) continue;
			covered.add(key);
			const build = buildSight(sight),
				hulls = build.parts.filter((p) => p.shape.startsWith("hull"));
			expect(build.wreck!.hull.kind).toBe(sight.vessel.kind);
			expect(hulls).toHaveLength(sight.pose === 2 ? 2 : 1);
			const [ax, az] = sight.axis;
			for (const part of hulls) {
				expect(part.crust).toBeGreaterThan(0);
				const { section, world } = part.vessel!;
				expect(section.pieces.length).toBeGreaterThan(0);
				const pt = new Vector3();
				let gap = Infinity,
					r = 0,
					high = -Infinity,
					low = Infinity;
				for (const piece of section.pieces) {
					const xyz = piece.surface.position;
					const shift = new Vector3(...piece.at);
					for (let j = 0; j < xyz.length; j += 3) {
						pt.fromArray(xyz, j).add(shift).applyMatrix4(world);
						const dx = pt.x - sight.centre[0],
							dz = pt.z - sight.centre[1];
						gap = Math.min(
							gap,
							sight.distance + sight.side * (dz * ax - dx * az),
						);
						r = Math.max(r, Math.hypot(dx, dz));
						high = Math.max(high, pt.y);
						low = Math.min(low, pt.y);
					}
				}
				expect(gap, key).toBeGreaterThan(4);
				expect(r, key).toBeLessThan(sight.ground.flat);
				expect(high, key).toBeLessThan(-2);
				expect(low + sight.floorDepth, key).toBeLessThan(1);
			}
		}
	}
	// The dive itinerary stays fixed when other stage vessels join the catalogue.
	const scheduled = [
		"steamer",
		"liner",
		"tanker",
		"cruiser",
		"trawler",
		"carrack",
		"ship-of-the-line",
		...submarineKinds,
	];
	expect(covered.size).toBe(2 * scheduled.length);
	for (const kind of scheduled)
		for (const side of [1, -1])
			expect(covered.has(kind + side), kind + side).toBe(true);
}, 60_000);

test("a seek restores the crossing, and leaving it frees its geometry and both scene roots", () => {
	const d = dives(7, 1)[0]!,
		pass = d.transit!,
		build = buildSight(d.sight);
	const scene = new Scene(),
		casters = new Scene();
	const fleet = createFleet(scene, casters, sharedUniforms());
	const time = (pass.start + pass.end) / 2;
	fleet.show(d, build, false, time);
	const live = scene.children[0]!;
	const matrices = () => live.children.map((m) => m.matrixWorld.toArray());
	const first = matrices();
	expect(first.length).toBeGreaterThan(1);
	expect(casters.children).toHaveLength(1);
	let released = false;
	live.traverse((m) => {
		if ("geometry" in m)
			(m.geometry as import("three").BufferGeometry).addEventListener(
				"dispose",
				() => {
					released = true;
				},
			);
	});
	fleet.show(d, build, false, time + 1);
	expect(matrices()).not.toEqual(first);
	fleet.show(d, build, false, time);
	expect(matrices()).toEqual(first);
	fleet.show(d, build, false, pass.end + 1);
	expect(released).toBe(true);
	expect(scene.children).toHaveLength(0);
	expect(casters.children).toHaveLength(0);
	fleet.dispose();
});
