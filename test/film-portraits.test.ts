import { expect, test } from "bun:test";
import { join } from "node:path";
import { root } from "../scripts/film/build";
import {
	comparisons,
	otherCasts,
	portraitRows,
	roles,
} from "../scripts/film/portraits";
import { readModel } from "../src/people/model";

const actor = {
	seed: 9182,
	age: 48,
	sex: -1,
	blend: "eastAsian",
	portrait: true,
	looks: 0.86,
	drawn: 0.5,
	likeness: 0.68,
	face: { eyeUpper: 0.25, chinWide: 0.34, noseRoot: -0.25 },
	hair: { kind: "sidePart", part: 0.6, full: -0.14, long: 0.16 },
	look: { relief: 0.58, hair: "darkBrown" },
};
test("a draft is checked before blocking, with offstage voices excluded once staged", () => {
	const cast = [
		{ id: "host", person: actor },
		{ id: "letter", person: { seed: 4 } },
	];
	const draft = roles("draft.json", { cast });
	expect(draft[1]!.missing).toEqual(
		expect.arrayContaining([
			"portrait",
			"face",
			"look.relief",
			"likeness",
			"drawn",
			"looks",
		]),
	);
	const staged = roles("draft.json", {
		cast,
		scenes: [{ begins: { at: { host: "door" } } }, { begins: "as-left" }],
	});
	expect(staged.map((r) => r.key)).toEqual(["draft.json#host"]);
	expect(staged[0]!.missing).toEqual([]);
	expect(
		roles("cast.json", { host: { ...actor, face: { chinWide: 0 } } })[0]!
			.missing,
	).toContain("face");
});
test("changing a haircut leaves a matching face, and changing the face does not hide a repeated haircut", async () => {
	const model = readModel(
		await Bun.file(join(root, "src/people/assets/people.bin")).bytes(),
	);
	const current = roles("cast.json", {
		host: actor,
		companion: { ...actor, seed: 9183, hair: { kind: "bun" } },
	});
	const past = roles("old.json", {
		sameCut: { ...actor, seed: 9188, sex: 1 },
		parted: { ...actor, seed: 9184, hair: { ...actor.hair, part: -0.6 } },
		older: {
			...actor,
			seed: 9185,
			age: 69,
			look: { ...actor.look, hair: "grey" },
		},
		dressed: { ...actor, hair: { kind: "pixie" }, mood: { smile: 0.52 } },
	});
	const [host] = comparisons(current, past, model);
	expect(host!.sameFace.map((r) => r.key)).toEqual(["old.json#dressed"]);
	expect(host!.sameSeed.map((r) => r.key)).toEqual(["old.json#dressed"]);
	expect(host!.neighbours.map((r) => r.key)).toEqual([
		"cast.json#companion",
		"old.json#older",
	]);
	expect(host!.sameHair.map((r) => r.key)).toEqual([
		"old.json#older",
		"old.json#parted",
		"old.json#sameCut",
	]);
	expect(host!.row.map((r) => r.key)).toEqual([
		"cast.json#host",
		"cast.json#companion",
		"old.json#dressed",
		"old.json#older",
	]);
});

test("pairs from tales and films remain distinct with hair and mood removed", async () => {
	const model = readModel(
		await Bun.file(join(root, "src/people/assets/people.bin")).bytes(),
	);
	const role = async (name: string, id: string) => {
		const file = name.includes("/")
			? name
			: "scripts/play/tales/" + name + ".json";
		return roles(file, await Bun.file(join(root, file)).json()).find(
			(r) => r.key === file + "#" + id,
		)!;
	};
	for (const [a, b] of [
		[await role("socrates", "fighter"), await role("socrates", "spartan-c")],
		[await role("bee-map", "haru"), await role("fourth-launch", "junior")],
		[
			await role("hairy-patients", "junior"),
			await role("works/ibn-al-nafis/cast.json", "reader"),
		],
	] as const) {
		const [match] = comparisons([a], [b], model)[0]!.neighbours;
		expect(match!.key).toBe(b.key);
		expect(match!.distance).toBeGreaterThan(0.7);
		expect(
			match!.features.filter((f) => f.distance > 0.5).length,
		).toBeGreaterThanOrEqual(2);
	}
});
test("the second portrait row keeps each face and leaves the cast untouched", () => {
	const row = roles("cast.json", {
		first: { ...actor, mood: { smile: 0.3 } },
		second: {
			...actor,
			seed: 128,
			hair: { kind: "bun" },
			face: { jawCorner: 0.35 },
		},
	});
	const original = structuredClone(row.map((r) => r.p));
	const pictures = portraitRows(row);
	expect(pictures.slice(0, 2)).toEqual(original);
	expect(pictures[2]!.hair).toEqual(pictures[3]!.hair);
	expect(pictures[2]!.wear).toEqual(pictures[3]!.wear);
	for (const [i, { seed, age, face, kinds }] of original.entries())
		expect(pictures[i + 2]).toMatchObject({ seed, age, face, kinds, mood: {} });
	expect(pictures[2]!.mood).toEqual({});
});

test("the current script never competes with its own copy on disk", () => {
	const file = join(root, "scripts/play/tales/water-for-one.json");
	const others = otherCasts(file);
	expect(others).toContain(join(root, "scripts/play/tales/bee-map.json"));
	expect(others).not.toContain(file);
});
