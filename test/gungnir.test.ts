import { expect, test } from "bun:test";
import { sizeFaults, webFileOf } from "../scripts/things/web";
import { spear } from "../src/things/spear";
import { changed } from "./web-file";

test.each([1.6, 2.05, 2.2, 2.4])(
	"Gungnir at %s m keeps the wings, the grip and the point of impact",
	(long) => {
		const { size, grips, uses } = spear({ blade: "gungnir", long });
		expect(size[0]).toBeCloseTo(long, 5);
		expect(size[2]).toBeCloseTo(0.2, 5);
		const hand = grips!.one!;
		expect(long / 2 - hand.palm[0]).toBeCloseTo(long * 0.4, 5);
		expect(hand.about).toBe(spear().grips!.one!.about);
		expect(hand.hangs).toBe(true);
		expect(uses!.ready!.at[0]).toBeCloseTo(-long / 2, 5);
		expect(uses!.slash!.at).toEqual(uses!.ready!.at);
	},
);

test("Gungnir keeps its colours with old material settings and in the web file", async () => {
	const values = { blade: "gungnir", long: 2.2 } as const;
	const model = spear(values);
	const colours = model.parts.map((part) => part.stuff);
	expect(colours).toContain("ink");
	expect(colours).toContain("gold");
	const other = spear({ ...values, wood: "walnut", metal: "brass" });
	expect(other.parts.map((part) => part.stuff)).toEqual(colours);
	const file = await webFileOf("spear", model);
	expect(sizeFaults(file.length)).toEqual([]);
	expect(await changed(model, file)).toEqual([]);
});
