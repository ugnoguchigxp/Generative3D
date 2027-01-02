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

test.each([
	["ゴッホ", "vanGogh", "sweptBack", "copper", "full", "strawHat", "sackCoat"],
	["モネ", "monet", "sweptBack", "grey", "longFull", "beret", "frockCoat"],
	["マネ", "manet", "templeCurls", "brown", "full", "topHat", "sackCoat"],
	[
		"モリゾ",
		"morisot",
		"templeCurls",
		"darkBrown",
		"none",
		"plumedHat",
		"promenadeDress",
	],
	[
		"カサット",
		"cassatt",
		"looseBun",
		"silver",
		"none",
		"plumedHat",
		"promenadeDress",
	],
	["ルノワール", "renoir", "sidePart", "brown", "full", "none", "frockCoat"],
	["ドガ", "degas", "backWaves", "darkBrown", "moustache", "none", "frockCoat"],
	[
		"ピサロ",
		"pissarro",
		"templeCurls",
		"white",
		"flowingBeard",
		"none",
		"frockCoat",
	],
	["セザンヌ", "cezanne", "templeCurls", "black", "full", "none", "sackCoat"],
] as const)(
	"%s keeps a distinct likeness through three changes of clothes",
	(name, role, kind, hair, beard, hat, garment) => {
		const matches = named(all, name);
		expect(matches).toHaveLength(1);
		const entry = matches[0]!;
		const costume = "impressionism." + role;
		const usual = settled(understood(askFor(entry)));
		expect(usual).toMatchObject({ costume, age: Number(entry.usual) });
		for (const person of [
			usual,
			settled({ seed: 5, costume }),
			settled({ seed: 217, costume }),
		]) {
			expect(person.hair).toMatchObject({ kind, hat });
			expect(person.look).toMatchObject({ hair, beard });
			expect(person.wear[garment === "promenadeDress" ? "top" : "over"]).toBe(
				garment,
			);
			expect(settled(understood(short(person)))).toEqual(person);
		}
		const { pieces } = dress(usual);
		for (const item of [
			garment,
			"hair",
			...(hat === "none" ? [] : ["hat"]),
			// Degas's fine moustache is painted directly on the face.
			...(beard === "none" || beard === "moustache" ? [] : ["beard"]),
		]) {
			const piece = pieces.find((p) => p.name === item)!;
			expect(piece).toBeDefined();
			expect(piece.index.length).toBeGreaterThan(0);
			expect(piece.at.every(Number.isFinite)).toBe(true);
			expect(piece.normal.every(Number.isFinite)).toBe(true);
		}
		for (const work of ["pleinAir", "atelier", "salon"]) {
			const dressAs = "impressionism." + work;
			const changed = settled(understood(askFor(entry, undefined, dressAs)));
			expect(changed.costume).toBe(dressAs);
			expect(changed.age).toBe(usual.age);
			expect(changed.kinds).toEqual(usual.kinds);
			expect(changed.face).toEqual(usual.face);
			expect(changed.body).toEqual(usual.body);
			expect(changed.look).toEqual(usual.look);
			expect(changed.hair).toEqual({
				...usual.hair,
				hat: changed.hair.hat,
				hatColour: changed.hair.hatColour,
			});
			if (work === "pleinAir") expect(changed.hair.hat).toBe("strawHat");
			if (work === "atelier") {
				expect(changed.hair.hat).toBe("none");
				expect(changed.wear.top).toBe("artistSmock");
			}
			if (work === "salon")
				expect(changed.wear.top).toBe(
					usual.sex < 0 ? "promenadeDress" : "shirtVest",
				);
		}
	},
);

test("portrait accents can be selected and recoloured separately", () => {
	const actor = (role: string) =>
		settled({ seed: 15, costume: "impressionism." + role });
	expect(actor("vanGogh").wear.overColour).toBe("#527d99");
	expect(actor("morisot").wear.mark).toBe("violets");
	expect(actor("cassatt").wear).toMatchObject({
		shoulders: "shawl",
		necklace: "pearls",
	});
	expect(actor("cezanne").hair.bald).toBe("horseshoe");
	expect(actor("manet").wear).toMatchObject({
		necklace: "bowTie",
		neckwearColour: "#302b30",
	});
	const own = settled(
		understood({
			seed: 15,
			costume: "impressionism.manet",
			hair: { hat: "none" },
			wear: { neckwearColour: "#683241" },
		}),
	);
	const { pieces } = dress(own);
	expect(pieces.some((p) => p.name === "hat")).toBe(false);
	expect(pieces.find((p) => p.name === "bowTie")!.art?.key).toContain(
		"#683241",
	);
	expect(settled(understood(short(own)))).toEqual(own);
});

test("both cuts follow the hem length dial", () => {
	for (const [role, top] of [
		["atelier", "artistSmock"],
		["morisot", "promenadeDress"],
	]) {
		const hem = (hemLong: number) => {
			const person = settled({
				seed: 5,
				costume: "impressionism." + role,
				wear: { hemLong },
			});
			const part = dress(person).pieces.find((p) => p.name === top)!;
			expect(part.at.every(Number.isFinite)).toBe(true);
			return Math.min(...part.at.filter((_, i) => i % 3 === 1));
		};
		expect(hem(1)).toBeLessThan(hem(-1));
	}
});

test("only named portraits get the painters' distinctive dress by default", () => {
	for (let seed = 1; seed <= 60; seed++) {
		const { wear } = settled({ seed, costume: "impressionism" });
		expect([
			"shirtRolled",
			"bandShirt",
			"blouse",
			"artistSmock",
			"promenadeDress",
			"shirtVest",
		]).toContain(wear.top);
		expect(wear.mark).not.toBe("violets");
		expect(wear.neckwearColour).toBeUndefined();
	}
});

test("scripts can load a hat, hair or flowers without loading the clothes", () => {
	for (const item of [
		"impressionism.monet",
		"artistSmock",
		"sackCoat",
		"promenadeDress",
	]) {
		expect(partsOf({ item })).toEqual([
			"impressionism",
			"impressionism-attire",
			"han-attire",
		]);
		expect(peopleIn(JSON.stringify({ item }))).toEqual(partsOf({ item }));
	}
	for (const item of ["templeCurls", "beret", "plumedHat", "violets"]) {
		expect(partsOf({ item })).toEqual(["impressionism-attire"]);
		expect(peopleIn(JSON.stringify({ item }))).toEqual(partsOf({ item }));
	}
	expect(partsOf({ like: "ranks" })).not.toContain("impressionism-attire");
});
