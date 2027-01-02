import { expect, test } from "bun:test";
import { opened } from "../scripts/things/file";
import { cardbox } from "../src/things/cardbox";
import { chest } from "../src/things/chest";
import { crate } from "../src/things/crate";
import { labelOf } from "../src/things/kit/box";
import type { Thing } from "../src/things/kit/thing";
import { planter } from "../src/things/planter";

function part(box: Thing, name: string) {
	return box.parts.find((p) => p.name === name);
}

test("each kind takes the same finish, lid, lining and lock independently", () => {
	for (const kind of chest.values.kind.of) {
		for (const lid of ["flat", "round", "panel"] as const) {
			const box = chest({
				kind,
				lid,
				wide: 0.32,
				deep: 0.2,
				high: 0.18,
				thick: 0.008,
				stuff: "lacquer-red",
				lock: "iron",
				bands: "brass",
				lining: "nap-blue",
			});
			expect(box.size[0]).toBeCloseTo(0.32, 4);
			expect(box.size[1]).toBeCloseTo(0.18, 4);
			expect(part(box, "case")?.stuff).toBe("lacquer-red");
			expect(part(box, "lid")?.stuff).toBe("lacquer-red");
			expect(part(box, "lock")?.stuff).toBe("iron");
			expect(part(box, "strike")?.stuff).toBe("iron");
			expect(part(box, "lid-bands")?.stuff).toBe("brass");
			expect(part(box, "lid-lining")?.stuff).toBe("nap-blue");
			const open = opened(box);
			for (const name of ["lid", "lid-bands", "strike", "lid-lining"]) {
				expect(part(box, name)?.on).toBe("lid");
				expect(part(open, name)?.shape.position).not.toBe(
					part(box, name)?.shape.position,
				);
			}
			for (const name of ["lock", "keyhole", "case", "lining"])
				expect(part(open, name)).toBe(part(box, name));
			const plain = chest({
				kind,
				lid,
				lock: "none",
				bands: "none",
				lining: "none",
			});
			for (const name of [
				"lock",
				"strike",
				"keyhole",
				"bands",
				"lid-bands",
				"lining",
				"lid-lining",
			])
				expect(part(plain, name)).toBeUndefined();
		}
	}
});

test("the board and lining raise the floor and reduce the space between opposite walls", () => {
	const a = chest({ thick: 0.008 }).spots!.inside!;
	const b = chest({ thick: 0.018 }).spots!.inside!;
	expect(b.at[1] - a.at[1]).toBeCloseTo(0.01, 6);
	expect(a.wide - b.wide).toBeCloseTo(0.02, 6);
	expect(a.deep - b.deep).toBeCloseTo(0.02, 6);
	const small = chest({
		kind: "jewel",
		wide: 0.1,
		deep: 0.08,
		high: 0.08,
		thick: 0.04,
	});
	expect(small.spots!.inside!.at[1]).toBeCloseTo(
		0.08 * 0.09 + (0.002 * 0.1) / 0.32,
		6,
	);
	expect(small.spots!.inside!.high!).toBeGreaterThan(0);
	expect(part(small, "lozenge")?.on).toBe("lid");
	expect(part(chest({ kind: "treasure" }), "bands")?.stuff).toBe("iron");
});

test("filing boxes accept a label in front of the slip, and packing boxes can be stacked", () => {
	const box = cardbox();
	const label = labelOf(0.24, 0.17, 0.16, 0.008);
	const z = (name: string) =>
		Math.max(...part(box, name)!.shape.position.filter((_, i) => i % 3 === 2));
	expect(label.z).toBeGreaterThan(z("slip"));
	expect(label.z).toBeLessThan(z("frame"));
	const empty = cardbox({ front: "plain", lid: "none" });
	expect(empty.joints ?? []).toHaveLength(0);
	expect(
		empty.parts.some((p) => p.on || p.name === "frame" || p.name === "slip"),
	).toBe(false);
	for (const kind of crate.values.kind.of) {
		const packed = crate({ kind });
		expect(packed.spots!.top!.at[1]).toBeCloseTo(packed.size[1], 3);
		expect(packed.parts.every((p) => !p.on)).toBe(true);
	}
	expect(crate({ lid: "round" }).spots?.top).toBeUndefined();
	expect(crate({ bands: "iron" }).spots?.top).toBeUndefined();
});

test("the pot, soil, stems, new leaves and flowers have separate surfaces", () => {
	for (const kind of planter.values.kind.of) {
		const plant = planter({ kind, plant: "flowers" });
		for (const name of [
			"pot",
			"soil",
			"branches",
			"green",
			"shoots",
			"flowers",
			"centres",
		])
			expect(part(plant, name)).toBeDefined();
		expect(part(plant, "shoots")?.stuff).not.toBe(part(plant, "green")?.stuff);
		expect(part(plant, "centres")?.stuff).not.toBe(
			part(plant, "flowers")?.stuff,
		);
	}
	expect(part(planter({ plant: "box" }), "flowers")).toBeUndefined();
});
