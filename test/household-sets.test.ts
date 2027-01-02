/** Things of a household that are asked for by a kind: what cannot be had is told of, and only what a work has goes with it. */
import { expect, test } from "bun:test";
import { join } from "node:path";
import { workersFor } from "../scripts/play/build";
import { made } from "../scripts/play/made";
import { registered } from "../scripts/play/registered";
import { check } from "../src/play";
import * as sets from "../src/props/household-sets";
import { fileIn, heldOf } from "../src/props/made";

const work = (prop: string, values: Record<string, unknown>) => ({
	format: 2,
	title: "物",
	seed: 1,
	cast: [],
	props: [{ id: "it", name: "物", prop, values }],
	scenes: [
		{
			id: "s",
			title: "場面",
			stage: "room",
			time: "day",
			begins: { at: { it: "floor-middle" } },
			beats: [{ id: "b", events: [{ id: "e", do: "wait", long: "long" }] }],
		},
	],
});
const kinds = Object.entries(made).filter(([, { make }]) =>
	Object.values(sets).includes(make as never),
);

test("a kind that there is not is told of, with those that there are, and something is drawn all the same", () => {
	expect(kinds).toHaveLength(Object.keys(sets).length);
	for (const [name, { make }] of kinds) {
		expect(check(work(name, {}), registered).faults).toEqual([]);
		for (const values of [{ kind: "banana" }, { kind: 3 }, { colour: "red" }]) {
			const { faults } = check(work(name, values), registered);
			expect(faults.map(({ kind }) => kind)).toEqual([
				"kind" in values && make.values.kind ? "word" : "missing",
			]);
			expect(heldOf(make, values).size).toEqual(heldOf(make).size);
			expect(fileIn(make, values)).toBe(fileIn(make)!);
		}
	}
});
test("a page has only those models with it that are in the work", async () => {
	const root = join(import.meta.dir, "..");
	const all = kinds.flatMap(([, { make }]) => {
		const { kind } = make.values;
		return (kind && "of" in kind ? kind.of : [undefined]).map((it) =>
			fileIn(make, { kind: it })!,
		);
	});
	expect(new Set(all).size).toBe(all.length);
	const { props } = work("toy", { kind: "car" });
	const [none, one] = await Promise.all(
		[[], props].map((props) =>
			workersFor(root, { props, scenes: [] } as never),
		),
	);
	expect(all.filter((file) => none!.includes(`${file}.glb`))).toEqual([]);
	expect(all.filter((file) => one!.includes(`${file}.glb`))).toEqual([
		"C07_toy_car",
	]);
});
