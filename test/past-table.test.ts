/** A chair brought to a table stands on the ground off it, where nobody has their place; and nobody gets at it across that. */
import { expect, test } from "bun:test";
import { registered } from "../scripts/play/registered";
import { check } from "../src/play";
import type { Spot, StagePlan } from "../src/play/registered";
import { restOf, type Standing } from "../src/play/standing";

const { room, kitchen } = registered.stages as Record<string, StagePlan>;
const brought = {
	at: new Map([["chair", "elsewhere"]]),
	bears: new Map(),
	backs: new Set(),
	fronts: new Set(),
	rugs: new Map(),
	legged: new Set(["chair"]),
	pits: new Set(),
} as unknown as Standing;
/** Metres from a place to a table, and less than nothing in it. */
const off = ([x, z]: Spot, [from, to]: readonly [Spot, Spot]) =>
	Math.max(from[0] - x, x - to[0], from[1] - z, z - to[1]);

test("a chair stands off the table, and in nobody's place", () => {
	const stages = [
		kitchen!,
		room!,
		...[
			{ table: "four" },
			{ style: "japanese" },
			{ style: "office", table: "four" },
		].map((it) => room!.as!(it)),
	];
	for (const stage of stages) {
		const { table, high: top } = Object.values(stage.places!).find(
			(it) => it.table,
		)!;
		const all = Object.entries(stage.marks);
		const before = all.filter(([, { high }]) => high === top);
		expect(before.length).toBeGreaterThan(1);
		for (const [name] of before) {
			const rest = restOf(name, "chair", stage, brought)!;
			expect(rest.high).toBeUndefined();
			expect(off(rest.at, table!)).toBeGreaterThan(0.3);
			for (const [, { at }] of all)
				expect(
					Math.hypot(at[0] - rest.at[0], at[1] - rest.at[1]),
				).toBeGreaterThan(0.6);
		}
	}
});

test("nobody takes a stool from the other side of a table, or puts it there", () => {
	const faults = (at: Record<string, string>, ...events: object[]) =>
		check(
			{
				format: 2,
				title: "",
				seed: 1,
				cast: [{ id: "ann", name: "ann", person: {} }],
				props: [{ id: "stool", name: "stool", prop: "stool" }],
				scenes: [
					{
						id: "s",
						title: "",
						stage: "kitchen",
						time: "day",
						begins: { at },
						beats: events.map((it, i) => ({
							id: `b${i}`,
							events: [{ id: `e${i}`, who: "ann", ...it }],
						})),
					},
				],
			},
			registered,
		).faults.map(({ kind }) => kind);
	const takes = { do: "pickUp", what: "stool" };
	const sets = { do: "putDown", what: "stool" };
	expect(faults({ ann: "dining", stool: "dining" }, takes)).toEqual([
		"pastTable",
	]);
	const door = { ann: "door", stool: "door" };
	expect(faults(door, takes, sets)).toEqual([]);
	expect(faults(door, takes, { do: "walk", to: "dining" }, sets)).toEqual([
		"pastTable",
	]);
});
