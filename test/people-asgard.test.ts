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
const inDress = (id: string, role: string) =>
	settled(
		understood(
			askFor(
				all.find((it) => it.id === id)!,
				undefined,
				"asgard." + role,
			),
		),
	);

test("the traveller, lord and warrior are the same one-eyed god", () => {
	const travelling = inDress("odin", "wanderer");
	for (const [role, hat, top] of [
		["wanderer", "wayfarerHat", "hallTunic"],
		["highSeat", "none", "hallTunic"],
		["warLord", "nasalHelm", "mailShirt"],
	] as const) {
		const one = inDress("odin", role);
		expect(one.face).toEqual(travelling.face);
		expect(one.look).toMatchObject({ beard: "longFull", hair: "white" });
		expect(one.hair).toMatchObject({ kind: "longWaves", hat });
		expect(one.wear).toMatchObject({
			glasses: "eyePatch",
			top,
			shoes: "turnshoes",
		});
	}
});

test("the actors from Thor's wedding keep their usual costumes", () => {
	for (const id of ["thor", "loki", "freyja", "heimdall", "thrym"]) {
		const entry = all.find((it) => it.id === id)!;
		expect(askFor(entry).costume).toStartWith("medieval.");
		expect(
			entry.roles?.some((r) => r.startsWith("tales/thor-the-bride#")),
		).toBe(true);
		expect(
			Object.values(entry.variants).some((v) =>
				String(v.costume).startsWith("asgard."),
			),
		).toBe(true);
	}
	expect(inDress("freyja", "queen").hair.hat).toBe("asgardDiadem");
	expect(inDress("thor", "warrior").wear.top).toBe("mailShirt");
});

test("the two Lokis are separate and the sisters and smiths are cast by name", () => {
	for (const [name, id] of [
		["ロキ", "loki"],
		["Útgarða-Loki", "utgarda-loki"],
		["ウルズ", "urdr"],
		["Verðandi", "verdandi"],
		["スクルド", "skuld"],
		["ブロック", "brokkr"],
		["エイトリ", "sindri"],
	] as const)
		expect(named(all, name).map((it) => it.id)).toEqual([id]);
	expect(inDress("skuld", "norn").wear.top).toBe("beadedGown");
	expect(inDress("skuld", "valkyrie").hair.hat).toBe("nasalHelm");
	expect(inDress("sindri", "smith").wear.waist).toBe("bibApron");
	expect(inDress("hel", "underworld").wear.top).toBe("helGown");
});

test("all Norse outfits have a sourced profile and fit the actor's mesh", () => {
	for (const entry of all) {
		for (const { costume } of Object.values(entry.variants)) {
			if (typeof costume !== "string" || !costume.startsWith("asgard."))
				continue;
			expect(entry.kind).toBe("legend");
			expect(entry.profile?.length).toBeGreaterThanOrEqual(40);
			expect(entry.sources?.length).toBeGreaterThan(0);
			const one = settled(understood(askFor(entry, undefined, costume)));
			expect(settled(understood(short(one)))).toEqual(one);
			const { pieces } = dress(one);
			for (const name of [
				one.wear.top,
				...(one.hair.hat === "none" ? [] : ["hat"]),
			]) {
				const piece = pieces.find((it) => it.name === name)!;
				expect(piece.index.length).toBeGreaterThan(0);
				expect(piece.at.every(Number.isFinite)).toBe(true);
				expect(piece.normal.every(Number.isFinite)).toBe(true);
			}
		}
	}
});

test("both script formats load the trims and the shared Norse and eye patch parts", () => {
	for (const item of [
		"asgard.wanderer",
		"mailShirt",
		"helGown",
		"hallTunic",
		"beadedGown",
	]) {
		expect(partsOf({ item })).toEqual([
			"asgard",
			"norse",
			"asgard-attire",
			"han-attire",
		]);
		expect(peopleIn(JSON.stringify({ item }))).toEqual(partsOf({ item }));
	}
	for (const item of ["wayfarerHat", "nasalHelm", "asgardDiadem"])
		expect(partsOf({ item })).toEqual(["asgard-attire"]);
});
