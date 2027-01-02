import { expect, test } from "bun:test";
import { registered } from "../scripts/play/registered";
import {
	castleStyles,
	castleLayout,
} from "../src/algorithms/edo/castle-layout";
import { bailey } from "../src/algorithms/edo/bailey";
import { check, sceneAt, timetables } from "../src/play";
import { castleFloor } from "../src/stages/japanese-castle/floor";
import { castlePlan, castleSite } from "../src/stages/japanese-castle/plan";
import { castleRehearsal } from "./castle-stage.fixture";
import { body } from "./play.fixture";

const places = ["approach", "gate", "court", "stairs", "summit"];
test("each stage can be named in a script, across all relief settings", () => {
	expect(registered.stages["japanese-castle"]).toBe(castlePlan);
	const own = Object.keys(castlePlan.marks);
	for (const style of castleStyles) {
		for (const place of places) {
			expect(check(castleRehearsal(style, place), registered).faults).toEqual(
				[],
			);
			for (const relief of [0.9, 1, 1.1]) {
				const site = castleSite({ style, place, relief });
				const plan = castlePlan.as!({ style, place, relief });
				expect(Object.keys(plan.marks)).toEqual(own);
				expect(Object.keys(plan.shots)).toEqual(Object.keys(castlePlan.shots));
				expect(plan.reach).toEqual([["castle-host", "castle-guest"]]);
				expect(site.at.every(Number.isFinite)).toBe(true);
				expect(plan.ways.length).toBe(10);
				for (const way of plan.ways)
					expect(way.through).toBe(
						place === "gate" && way.between.includes("castle-inner")
							? "castle-gate"
							: undefined,
					);
				if (site.gate) {
					const c = castleLayout({ style, width: 0, depth: 0, relief });
					if (c.kind === "terrain")
						expect(
							c.buildings.some(
								(b) =>
									(b.kind === "gate" || b.kind === "portal") &&
									b.at.every((x, i) => x === site.gate![i]) &&
									b.turn === 0,
							),
						).toBe(true);
					else expect(site.gate).toEqual([c.entrance, 0, c.front]);
				}
			}
		}
	}
});

test("a closed gate refuses passage, the watch lets a visitor pass and closes it again", () => {
	const story = castleRehearsal("edo", "gate");
	const checked = check(story, registered);
	expect(checked.faults).toEqual([]);
	const [table] = timetables(checked as never, registered, {
		bodies: { guard: body, visitor: body },
	});
	const state = (t: number) =>
		sceneAt(table!, t).things.get("castle-gate")!.much ?? 0;
	const [open, walk, shut] = table!.events.slice(4, 7);
	expect(state(open!.from)).toBe(0);
	expect(state(open!.from + 1.9)).toBeWithin(0.1, 0.9);
	expect(state((walk!.from + walk!.to) / 2)).toBe(1);
	expect(state(shut!.to)).toBe(0);
	const beats = story.scenes[0]!.beats;
	beats.splice(3, 1);
	expect(check(story, registered).faults.map((e) => e.kind)).toContain("isNot");
});

for (const style of castleStyles)
	test(
		style +
			" has level marks, a continuous route and a floor at every stair nosing",
		() => {
			const gate = castleSite({ style, place: "gate" }).gate;
			const c = bailey({ style, width: 30, depth: 32 }, 7, gate);
			for (const place of places) {
				const site = castleSite({ style, place });
				const plan = castlePlan.as!({ style, place });
				const floor = castleFloor(site, [c.shape, c.surroundings]);
				for (const [
					name,
					{
						at: [x, z],
					},
				] of Object.entries(plan.marks)) {
					const y = name === "castle-inner" ? (site.flight?.rise ?? 0) : 0;
					for (const s of [-0.12, 0, 0.12]) {
						const h = floor(x + s, z + s);
						expect(
							Math.abs(h - y),
							style + " " + place + " " + name,
						).toBeLessThan(0.075);
					}
				}
				if (site.bridge) expect(floor(0.4, 0.13)).toBeCloseTo(0.025, 4);
				if (site.flight) {
					const { foot, run, rise } = site.flight;
					const steps = c.kind === "edo" ? 29 : Math.ceil(rise / 0.173);
					const high = c.kind === "edo" ? rise / (steps + 1) : rise / steps;
					for (let i = 0; i < steps; i++) {
						const z = -foot - (run * (i + 0.4)) / steps;
						expect(Math.abs(floor(0.11, z) - high * (i + 1))).toBeLessThan(
							0.012,
						);
					}
				}
				for (const way of plan.ways) {
					const [a, b] = way.between;
					const line = [
						plan.marks[a]!.at,
						...(way.by ?? []),
						plan.marks[b]!.at,
					];
					for (let i = 1; i < line.length; i++) {
						const [x, z] = line[i - 1]!,
							[u, v] = line[i]!;
						const n = Math.ceil(Math.hypot(u - x, v - z) / 0.075);
						let before = floor(x, z);
						for (let j = 1; j <= n; j++) {
							const h = floor(x + ((u - x) * j) / n, z + ((v - z) * j) / n);
							expect(
								Math.abs(h - before),
								style + " " + place + " " + a + " " + b + " " + j,
							).toBeLessThan(0.222);
							before = h;
						}
					}
				}
			}
		},
		60000,
	);
