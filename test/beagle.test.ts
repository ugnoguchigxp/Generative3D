import { expect, test } from "bun:test";
import { Box3 } from "three";
import { readPart } from "../scripts/film/json/source";
import type { Beagle, Main, Shots } from "../scripts/film/darwin/parts";

const { clock } = await readPart<Main>("works/darwin/main.json");
const { shotsOf } = await readPart<Shots>("works/darwin/shots.json");
const { SHIP, ship } = await readPart<Beagle>("works/darwin/beagle.json");

test("Darwin's five ship shots use the survey barque at full scale, shortening sail for bad weather and arrival", () => {
	const shots = shotsOf(clock);
	const expected = new Map([
		["海へ", "set"],
		["大波の船", "reefed"],
		["夕方の船", "set"],
		["島に着く", "furled"],
		["同じ船の人たち", "set"],
	]);
	for (const { name, at, things } of shots) {
		if (!expected.has(name)) continue;
		const puts = typeof things === "function" ? things(at) : things;
		expect(puts?.find((it) => it.what === "ship")).toMatchObject({
			afloat: true,
			size: 27.5,
			values: { canvas: expected.get(name) },
		});
		expected.delete(name);
	}
	expect(expected.size).toBe(0);
	for (const canvas of ["set", "reefed", "furled"] as const) {
		const model = ship({ canvas });
		try {
			const bounds = new Box3().setFromObject(model.object);
			expect(bounds.max.x * SHIP).toBeCloseTo(27.5 * 0.88, 1);
			expect(bounds.max.y * SHIP).toBeCloseTo(26.65, 1);
			expect(bounds.min.y * SHIP).toBeCloseTo(-3.4, 2);
		} finally {
			model.dispose();
		}
	}
});
