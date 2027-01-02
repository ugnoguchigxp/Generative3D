import { expect, test } from "bun:test";
import { askFor } from "../scripts/cast/form";
import { everybody, named } from "../scripts/cast/store";
import { partsOf, peopleIn } from "../scripts/play/parts";
import { settled, short } from "../src/people/asked";
import { dresser } from "../src/people/dress";
import { understood } from "../src/people/understood";
import { model } from "./people.fixture";

const { dress } = dresser(model);
const all = await everybody();
const profile = (name: string) => {
	const people = named(all, name);
	expect(people).toHaveLength(1);
	return people[0]!;
};

test.each([
	["マリー・アントワネット", "marieAntoinette", "pouf", "pannierGown", "none"],
	["モーツァルト", "mozart", "powderedCurls", "justaucorps", "breeches"],
	["ナポレオン", "napoleon", "sweptBack", "imperialCoat", "breeches"],
	[
		"ジョージ・ワシントン",
		"washington",
		"powderedQueue",
		"cutawayCoat",
		"breeches",
	],
	["ゲーテ", "goethe", "backWaves", "cutawayCoat", "straight"],
	["ルソー", "rousseau", "powderedCurls", "cutawayCoat", "breeches"],
] as const)(
	"%s wears the named outfit in the registry and on another actor",
	(name, role, kind, garment, bottom) => {
		const actor = profile(name);
		const usual = askFor(actor);
		const costume = "baroque." + role;
		expect(usual).toMatchObject({ costume, age: Number(actor.usual) });
		for (const ask of [usual, { seed: 5, costume }, { seed: 217, costume }]) {
			const person = settled(understood(ask));
			expect(person.hair.kind).toBe(kind);
			expect(person.wear.bottom).toBe(bottom);
			expect(person.wear[bottom === "none" ? "top" : "over"]).toBe(garment);
			expect(person.wear.watch).toBe("none");
			expect(person.wear.glasses).toBe("none");
			expect(settled(understood(short(person)))).toEqual(person);
		}
		const { pieces } = dress(settled(usual));
		for (const item of [
			garment,
			"hair",
			bottom === "none" ? "necklace" : "cravat",
		]) {
			const part = pieces.find((p) => p.name === item)!;
			expect(part.index.length).toBeGreaterThan(0);
			expect(part.at.every(Number.isFinite)).toBe(true);
			expect(part.normal.every(Number.isFinite)).toBe(true);
		}
	},
);

test("Napoleon has three earlier looks, with the bicorne still the default", () => {
	const who = profile("小さな伍長");
	const usual = settled(askFor(who));
	expect(who.id).toBe("napoleon-bonaparte");
	expect(usual.hair.hat).toBe("bicorne");
	expect(usual.age).toBe(43);
	for (const [age, name, hair, coat] of [
		[19, "napoleonArtillery", "powderedQueue", "artilleryCoat"],
		[26, "napoleonItaly", "mediumWaves", "campaignCoat"],
		[35, "napoleonCoronation", "sweptBack", "none"],
	] as const) {
		const costume = "baroque." + name;
		const byAge = askFor(who, age);
		expect(askFor(who, undefined, costume)).toEqual(byAge);
		expect(who.card?.outfits).toContainEqual(
			expect.objectContaining({ age, costume }),
		);
		const person = settled(understood(byAge));
		expect(person.face).toEqual(usual.face);
		for (const look of [person, settled({ costume, seed: 29 })]) {
			expect(look.age).toBe(age);
			expect(look.hair.kind).toBe(hair);
			expect(look.hair.hat).toBe(age === 35 ? "laurel" : "none");
			expect(look.wear.over).toBe(coat);
			expect(settled(understood(short(look)))).toEqual(look);
		}
		const { pieces } = dress(person);
		for (const item of age === 35
			? ["coronationRobe", "cape", "hat", "clasp"]
			: [coat]) {
			const part = pieces.find((p) => p.name === item)!;
			expect(part.index.length).toBeGreaterThan(0);
			expect(part.at.every(Number.isFinite)).toBe(true);
			expect(part.normal.every(Number.isFinite)).toBe(true);
		}
	}
	const robe = settled(askFor(who, 35));
	expect(robe.wear).toMatchObject({
		top: "coronationRobe",
		bottom: "none",
		shoulders: "imperialCloak",
		necklace: "none",
	});
	const { pieces } = dress(robe);
	const cloak = pieces.find((p) => p.name === "cape")!;
	expect(span(cloak.at, 1)).toBeGreaterThan(1.15);
	// Compare the two hems below the knees, clear of the sleeves in the fitting pose.
	const hem = (at: Float32Array) =>
		span(
			at.filter((_, i) => at[i - (i % 3) + 1]! < 0.45),
			0,
		);
	expect(hem(cloak.at)).toBeGreaterThan(
		hem(pieces.find((p) => p.name === "coronationRobe")!.at),
	);
});

test("Washington keeps his face when dressed as commander or president", () => {
	const who = profile("ジョージ・ワシントン");
	const president = settled(askFor(who));
	const general = settled(askFor(who, 46, "baroque.washingtonGeneral"));
	expect(general.face).toEqual(president.face);
	expect(general.wear).toMatchObject({
		over: "continentalCoat",
		shoes: "tallBoots",
	});
	expect(president.wear).toMatchObject({
		over: "cutawayCoat",
		tights: "silkHose",
	});
});

const span = (at: Float32Array, axis: number) => {
	const values = at.filter((_, i) => i % 3 === axis);
	return Math.max(...values) - Math.min(...values);
};
test("panniers are broader than deep and the hem responds to the width dial", () => {
	const skirt = (hemWide: number) =>
		dress(
			settled({ seed: 1, costume: "baroque.lady", wear: { hemWide } }),
		).pieces.find((p) => p.name === "pannierGown")!.at;
	const normal = skirt(0);
	expect(span(normal, 0)).toBeGreaterThan(1.35 * span(normal, 2));
	expect(span(skirt(1), 0)).toBeGreaterThan(span(skirt(-1), 0) + 0.1);
});

test("a bicorne goes across the head and can be removed independently", () => {
	const ask = { seed: 14, costume: "baroque.officer" };
	const hat = dress(settled(ask)).pieces.find((p) => p.name === "hat")!;
	expect(span(hat.at, 0)).toBeGreaterThan(1.6 * span(hat.at, 2));
	expect(hat.normal.every(Number.isFinite)).toBe(true);
	const own = settled(
		understood({
			...ask,
			hair: { hat: "none" },
			wear: { overColour: "#334422" },
		}),
	);
	expect(dress(own).pieces.some((p) => p.name === "hat")).toBe(false);
	expect(own.wear).toMatchObject({
		over: "imperialCoat",
		overColour: "#334422",
	});
});

test("a coat brings its wardrobe, a hairstyle or hat alone only its own parts", () => {
	for (const item of [
		"baroque.mozart",
		"courtVest",
		"pannierGown",
		"imperialCoat",
		"artilleryCoat",
		"campaignCoat",
		"coronationRobe",
		"justaucorps",
		"continentalCoat",
		"cutawayCoat",
	]) {
		expect(partsOf({ item })).toEqual(["baroque", "baroque-attire"]);
		expect(peopleIn(JSON.stringify({ item }))).toEqual(partsOf({ item }));
	}
	for (const item of [
		"powderedCurls",
		"powderedQueue",
		"pouf",
		"bicorne",
		"laurel",
	]) {
		expect(partsOf({ item })).toEqual(["baroque-attire"]);
		expect(peopleIn(JSON.stringify({ item }))).toEqual(partsOf({ item }));
	}
	expect(partsOf({ like: "ranks" })).not.toContain("baroque-attire");
});
