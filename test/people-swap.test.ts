/** Somebody on file in a part of a work (../scripts/cast/swap.ts): the looks change, and nothing else of the work does. */
import { describe, expect, test } from "bun:test";
import type { Asked } from "../src/people/asked";
import { person } from "../scripts/cast/form";
import { everybody } from "../scripts/cast/store";
import { aged, placeOf, recast, swapped } from "../scripts/cast/swap";
import { castOf } from "../src/acting";

const by = person.parse({
	id: "some-body",
	names: ["ある人"],
	kind: "fiction",
	line: "試験のための人",
	face: "imagined",
	base: {
		seed: 9,
		costume: "today.office",
		wear: { top: "shirt", glasses: "round" },
		hair: { kind: "bob", hat: "none" },
		pose: "open",
	},
	variants: { "20": { age: 20 }, "60": { age: 60 } },
	usual: "60",
});
const part: Asked = {
	seed: 1,
	age: 25,
	costume: "ancient.king",
	pose: "left",
	wear: { top: "chiton", glasses: "none" },
	hair: { kind: "curly", hat: "crown", hatColour: "#c3aa74" },
};
const own = { ...by.base, age: 60 } as Asked;

describe("who takes a part", () => {
	test("stands as the part does, in clothes of their own", () => {
		expect(recast(part, own, "own")).toEqual({ ...own, pose: "left" });
		const { pose: _, ...still } = part;
		expect(recast(still, own, "own")).not.toHaveProperty("pose");
	});
	test("wears what the part does if the clothes are to stay, but their own glasses", () => {
		const now = recast(part, own, "part");
		expect(now).toMatchObject({
			seed: 9,
			age: 60,
			pose: "left",
			costume: "ancient.king",
		});
		expect(now.hair).toMatchObject({
			kind: "bob",
			hat: "crown",
			hatColour: "#c3aa74",
		});
		// Also what the part never named, such as the shoes.
		const { glasses, frameColour, ...worn } = castOf(now).wear;
		expect(castOf(part).wear).toMatchObject(worn);
		expect({ glasses, frameColour }).toMatchObject({
			glasses: "round",
			frameColour: castOf(own).wear.frameColour,
		});
	});
	test("is as old as asked, but is made no child", () => {
		expect(aged(by)).toEqual(own);
		expect(aged(by, 34)?.age).toBe(34);
		expect(aged(by, 9)).toBeUndefined();
		const child = { ...by, variants: { ...by.variants, "8": { age: 8 } } };
		expect(aged(child, 9)?.age).toBe(9);
	});
});

type Work = { cast: { id: string; person: Asked }[] };
describe("a work", () => {
	test("is found by the part's name", () => {
		expect(placeOf("tales/archimedes#letter")).toEqual({
			file: "scripts/play/tales/archimedes.json",
			work: "archimedes",
			key: "letter",
		});
		expect(placeOf("works/xray/main#guest").file).toBe("works/xray/main.json");
		expect(placeOf("works/xray#guest").file).toBe("works/xray/cast.json");
	});
	test("keeps everything but how that one part looks", async () => {
		const file = "scripts/play/tales/archimedes.json";
		const was = (await Bun.file(file).json()) as Work;
		const { files, before } = await swapped(["tales/archimedes#letter"], by, {
			clothes: "own",
		});
		const now = files.get(file) as Work;
		const at = was.cast.findIndex(({ id }) => id === "letter");
		expect(before).toEqual([was.cast[at]!.person]);
		expect(now.cast[at]!.person).toEqual(recast(before[0]!, own, "own"));
		now.cast[at]!.person = was.cast[at]!.person;
		expect(now).toEqual(was);
		expect(await Bun.file(file).json()).toEqual(was);
	});
	test("that has no such part is told of", async () => {
		const nobody = swapped(["tales/archimedes#nobody"], by, { clothes: "own" });
		expect(nobody).rejects.toThrow("nobody");
	});
	test("keeps its child, whom no grown-up takes", async () => {
		const roles = ["works/ulugh-beg#child", "works/ulugh-beg#ulugh"];
		const { before, kept } = await swapped(roles, by, { clothes: "own" });
		expect(kept).toEqual(["works/ulugh-beg#child"]);
		expect(before).toHaveLength(1);
	});
	test("with somebody at two ages gets them at the age of each", async () => {
		const roles = (await everybody())
			.map((it) => (it.roles ?? []).filter((role) => role.startsWith("tales/")))
			.find(
				(all) =>
					all.length > 1 &&
					!all.includes("works/ulugh-beg#child") &&
					new Set(all.map((r) => placeOf(r).file)).size === 1,
			)!;
		const { files, before } = await swapped(roles, by, { clothes: "own" });
		const [now] = files.values() as Iterable<Work>;
		for (const [i, role] of roles.entries())
			expect(
				now!.cast.find(({ id }) => id === placeOf(role).key)!.person,
			).toEqual(recast(before[i]!, aged(by, before[i]!.age)!, "own"));
	});
});
