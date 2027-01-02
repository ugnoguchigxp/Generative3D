import { expect, test } from "bun:test";
import { askFor } from "../scripts/cast/form";
import { card, told } from "../scripts/cast/make";
import { everybody, named } from "../scripts/cast/store";
import { partsOf, peopleIn } from "../scripts/play/parts";
import { settled, short } from "../src/people/asked";
import { dresser } from "../src/people/dress";
import { understood } from "../src/people/understood";
import { japanPeriods } from "../src/people/worlds/japan-periods";
import { model } from "./people.fixture";

const { dress } = dresser(model);
const all = await everybody();
test.each([
	["聖徳太子", "shotoku", "asukaCap", "asukaHo", null],
	["紫式部", "murasaki", "none", "karaginu", "murasakiUchiki"],
	["清少納言", "shonagon", "none", "karaginu", "shonagonUchiki"],
	["光源氏", "genji", "tateEboshi", "noshi", "genjiSokutai"],
	["安倍晴明", "seimei", "tateEboshi", "onmyojiRobe", "seimeiNight"],
	["源頼朝", "yoritomo", "kanmuri", "sokutai", "yoritomoBattle"],
	["源義経", "yoshitsuneBattle", "kabuto", "oyoroi", "yoshitsune"],
	["北條政子", "masako", "hood", "katsugi", "masakoUchiki"],
	["足利尊氏", "takauji", "samuraiEboshi", "hitatare", "takaujiBattle"],
	["諏訪頼重", "yorishige", "tateEboshi", "kariginu", "yorishigeBattle"],
	["足利直義", "tadayoshi", "samuraiEboshi", "hitatare", "tadayoshiBattle"],
	["高師直", "moronaoBattle", "kabuto", "domaru", "moronao"],
] as const)(
	"%s keeps the same face and build in each outfit",
	(name, role, hat, garment, other) => {
		const found = named(all, name);
		expect(found).toHaveLength(1);
		const who = found[0]!;
		const usual = askFor(who);
		const costume = "japanPeriods." + role;
		expect(usual).toMatchObject({ costume, age: Number(who.usual) });
		const original = settled(understood(usual));
		for (const person of [
			original,
			settled(understood({ seed: 54, costume })),
		]) {
			expect(person.hair.hat).toBe(hat);
			expect(
				person.wear.over === "none" ? person.wear.top : person.wear.over,
			).toBe(garment);
		}
		if (!other) return;
		const alternate = "japanPeriods." + other;
		const change = askFor(who, usual.age, alternate);
		expect(change.costume).toBe(alternate);
		const next = settled(understood(change));
		expect(next.face).toEqual(original.face);
		expect(next.body).toEqual(original.body);
		expect(next.look).toEqual(original.look);
		expect(next.wear).not.toEqual(original.wear);
		if (role === "seimei") {
			for (const p of [original, next]) {
				expect(p.hair.hat).toBe("tateEboshi");
				expect(p.wear).toMatchObject({
					top: "onmyojiRobe",
					bottom: "sashinuki",
					shoes: "asagutsu",
				});
			}
			expect(next.wear.topColour).not.toBe(original.wear.topColour);
		}
	},
);

test("Genji is a literary character with three outfits at the same age", () => {
	const genji = named(all, "光る君")[0]!;
	expect(genji.id).toBe("hikaru-genji");
	expect(genji.kind).toBe("fiction");
	const { id, kind, region, line, profile, face, names, sources } = genji;
	const written = card.parse({
		id,
		kind,
		region,
		line,
		profile,
		face,
		names,
		sources,
		...genji.card,
	});
	expect(told(written).sources?.[0]).toContain("源氏物語");
	expect(genji.card?.outfits).toHaveLength(2);
	const usual = settled(askFor(genji));
	for (const [role, hat, top, bottom] of [
		["genji", "tateEboshi", "noshi", "sashinuki"],
		["genjiSokutai", "kanmuri", "sokutai", "uenoHakama"],
		["genjiKariginu", "tateEboshi", "kariginu", "sashinuki"],
	] as const) {
		const costume = "japanPeriods." + role;
		const person = settled(understood(askFor(genji, 24, costume)));
		expect(person.costume).toBe(costume);
		expect(person.hair.hat).toBe(hat);
		expect(person.wear).toMatchObject({ top, bottom, shoes: "asagutsu" });
		expect(person.face).toEqual(usual.face);
		expect(person.body).toEqual(usual.body);
	}
});

test("another performer can wear Heian court dress without changing sex or age", () => {
	for (const sex of [-1, 1])
		for (const [role, top, hat] of [
			["heianNoshi", "noshi", "tateEboshi"],
			["heianNoble", "sokutai", "kanmuri"],
			["heianKariginu", "kariginu", "tateEboshi"],
		] as const) {
			const actor = settled({
				seed: 58,
				age: 24,
				sex,
				costume: "japanPeriods." + role,
			});
			expect(actor).toMatchObject({
				sex,
				age: 24,
				wear: { top },
				hair: { hat, kind: "slick" },
			});
		}
});

test.each(japanPeriods.roles.map((r) => r.name))(
	"japanPeriods.%s can be worn on stage and saved",
	(role) => {
		const costume = "japanPeriods." + role;
		const person = settled(understood({ seed: 29, costume }));
		expect(settled(understood(short(person)))).toEqual(person);
		const { top, over, watch, glasses } = person.wear;
		expect([watch, glasses]).toEqual(["none", "none"]);
		const { pieces } = dress(person);
		const names = pieces.map((p) => p.name);
		expect(names).toContain(top);
		if (over !== "none") expect(names).toContain(over);
		if (person.hair.hat !== "none") expect(names).toContain("hat");
		if (role.endsWith("Battle")) {
			expect(person.hair.hat).toBe("kabuto");
			expect(["oyoroi", "domaru"]).toContain(over);
			expect(names).toContain("wraps");
		}
		for (const p of pieces) {
			expect(p.index.length).toBeGreaterThan(0);
			expect(p.at.every(Number.isFinite)).toBe(true);
			expect(p.normal.every(Number.isFinite)).toBe(true);
		}
	},
);

test("the theater loads the right decorations for a Japanese outfit or a single hat", () => {
	for (const item of [
		"japanPeriods.seimei",
		"noshi",
		"uenoHakama",
		"kantoi",
		"uchiki",
		"sashinuki",
		"domaru",
		"oyoroi",
	]) {
		expect(partsOf({ item })).toEqual([
			"japan-periods",
			"japan-attire",
			"han-attire",
		]);
		expect(peopleIn(JSON.stringify({ item }))).toEqual(partsOf({ item }));
	}
	for (const item of [
		"kanmuri",
		"tateEboshi",
		"samuraiEboshi",
		"asukaCap",
		"kabuto",
	]) {
		expect(partsOf({ item })).toEqual(["japan-attire"]);
		expect(peopleIn(JSON.stringify({ item }))).toEqual(partsOf({ item }));
	}
	expect(partsOf({ costume: "oldJapan.samurai" })).not.toContain(
		"japan-periods",
	);
});
