import { expect, test } from "bun:test";
import { askFor } from "../scripts/cast/form";
import { everybody, named } from "../scripts/cast/store";
import { inWords } from "../scripts/cast/words";
import { partsOf, peopleIn } from "../scripts/play/parts";
import { settled, short } from "../src/people/asked";
import { dresser } from "../src/people/dress";
import { headReader } from "../src/people/hair-head";
import { understood } from "../src/people/understood";
import { greekMyth } from "../src/people/worlds/greek-myth";
import { model } from "./people.fixture";

const all = await everybody();
const { dress, rig } = dresser(model);
const gods = [
	["ゼウス", "zeus", "oakDiadem", "thunderDrape"],
	["ヘラ", "hera", "polosVeil", "peacockPeplos"],
	["ポセイドン", "poseidon", "tridentCrown", "tideCuirass"],
	["アルテミス", "artemis", "moonBand", "huntChiton"],
	["アポロン", "apollo", "laurel", "lyreCuirass"],
	["デメテル", "demeter", "harvestWreath", "harvestPeplos"],
	["アフロディテ", "aphrodite", "pearlShell", "shellPeplos"],
	["ディオニュソス", "dionysus", "vineWreath", "vineDrape"],
	["アレス", "ares", "chalcidianHelmet", "warCuirass"],
	["アテナ", "athena", "atticHelmet", "aegis"],
	["ヘパイストス", "hephaestus", "smithPilos", "forgeApron"],
	["ヘルメス", "hermes", "wingedPetasos", "heraldChiton"],
	["ハデス", "hades", "shadesCrown", "shadowsDrape"],
	["ペルセポネ", "persephone", "flowerWreath", "springPeplos"],
	["ヘスティア", "hestia", "sacredVeil", "hearthPeplos"],
	["アスクレピオス", "asclepius", "healerBand", "healerDrape"],
] as const;

test.each(gods)(
	"%s has a single sourced profile and a reusable costume",
	(name, id, hat, garment) => {
		const found = named(all, name);
		expect(found).toHaveLength(1);
		const who = found[0]!;
		expect(who).toMatchObject({ id, kind: "legend", face: "imagined" });
		expect(who.sources?.length).toBeGreaterThan(0);
		expect(who.profile?.length).toBeGreaterThanOrEqual(60);
		expect(inWords(who).terms).toContain("ギリシャ神話");
		const costume = "greekMyth." + id;
		const actor = settled(understood(askFor(who)));
		expect(actor.costume).toBe(costume);
		const other = settled({ seed: 124, costume });
		for (const p of [actor, other]) {
			expect(p.hair.hat).toBe(hat);
			expect(p.hair.kind).toBe(actor.hair.kind);
			expect(p.wear.over === "none" ? p.wear.top : p.wear.over).toBe(garment);
			expect(p.wear.shoulders).toBe(actor.wear.shoulders);
			expect(p.wear.shoes).toBe(actor.wear.shoes);
		}
		const { pieces } = dress(actor);
		const names = pieces.map((p) => p.name);
		expect(names).toContain(garment);
		expect(names).toContain("hat");
		if (id === "hera" || id === "hestia")
			expect(names.filter((n) => n === "hat")).toHaveLength(2);
		expect(names.includes("pauldrons")).toBe(
			["aegis", "warCuirass", "tideCuirass"].includes(garment),
		);
		for (const p of pieces) {
			expect(p.index.length).toBeGreaterThan(0);
			expect(p.at.every(Number.isFinite)).toBe(true);
			expect(p.normal.every(Number.isFinite)).toBe(true);
		}
	},
);

test("Athena's cheeks are exposed, while Ares has a nose guard and protection down to the jaw", () => {
	const read = headReader(model, rig);
	for (const name of ["athena", "ares"]) {
		for (const seed of [1, 124]) {
			const { made, pieces } = dress(
				settled({ seed, costume: "greekMyth." + name }),
			);
			const { c, eye, nose, mouth, crown, big } = read(made, []);
			const hat = pieces.find((p) => p.name === "hat")!;
			const points = Array.from({ length: hat.at.length / 3 }, (_, i) => ({
				x: Math.abs(hat.at[i * 3]! - c[0]),
				y: hat.at[i * 3 + 1]!,
				z: hat.at[i * 3 + 2]! - c[2],
			}));
			expect(Math.max(...points.map((p) => p.y)) - crown).toBeGreaterThan(
				0.075 * big,
			);
			expect(points.some((p) => p.z < -0.15 * big)).toBe(true);
			const front = points.filter((p) => p.z > 0.045 * big);
			expect(
				front.some((p) => p.y < eye && p.y > nose && p.x < 0.012 * big),
			).toBe(name === "ares");
			expect(front.some((p) => p.y < mouth && p.x > 0.025 * big)).toBe(
				name === "ares",
			);
		}
	}
});

test("Apollo keeps his face and laurel when changing from gold armour to his lyrist's robe", () => {
	const who = named(all, "アポロン")[0]!;
	const armed = settled(understood(askFor(who)));
	const musician = settled(
		understood(askFor(who, armed.age, "greekMyth.apolloLyrist")),
	);
	expect(musician.face).toEqual(armed.face);
	expect(musician.look).toEqual(armed.look);
	expect(musician.body).toEqual(armed.body);
	expect(musician.hair).toEqual(armed.hair);
	expect(musician.wear).toMatchObject({
		top: "peplos",
		over: "none",
		necklace: "chain",
		shoulders: "none",
	});
	expect(armed.wear).toMatchObject({
		top: "travelChiton",
		over: "lyreCuirass",
		necklace: "none",
		shoulders: "cape",
	});
	expect(inWords(who).clothes).toContain("金の鎧");
	expect(settled(understood(short(musician)))).toEqual(musician);
});

test("Persephone changes her flower wreath for a garnet crown without changing her face", () => {
	const who = named(all, "ペルセフォネ")[0]!;
	const day = settled(understood(askFor(who)));
	const queen = settled(
		understood(askFor(who, day.age, "greekMyth.persephoneQueen")),
	);
	expect(queen.face).toEqual(day.face);
	expect(queen.body).toEqual(day.body);
	expect(queen.look).toEqual(day.look);
	expect(queen.hair.kind).toBe(day.hair.kind);
	expect(queen.hair.hatColour).not.toBe(day.hair.hatColour);
	expect(queen.wear.trimColour).not.toBe(day.wear.trimColour);
	expect(day.hair.hat).toBe("flowerWreath");
	expect(day.wear.top).toBe("springPeplos");
	expect(queen.hair.hat).toBe("garnetCrown");
	expect(queen.wear.top).toBe("garnetPeplos");
	expect(queen.wear.shoulders).toBe("cloak");
	expect(settled(understood(short(queen)))).toEqual(queen);
});

test("the wings add geometry to Hermes' sandals and can be worn on their own", () => {
	const who = named(all, "Hermes")[0]!;
	expect(inWords(who).clothes).toContain("翼のサンダル");
	const actor = settled(understood(askFor(who)));
	expect(actor.wear.shoes).toBe("wingedSandals");
	const feet = (shoes: string) =>
		dress(
			settled({ ...short(actor), wear: { ...actor.wear, shoes } }),
		).pieces.find((p) => p.name === "shoes")!;
	expect(feet("wingedSandals").at.length).toBeGreaterThan(
		feet("sandals").at.length,
	);
});

test("the theater loads the Greek garments with their ancient underlayers, crowns and scales", () => {
	for (const item of [
		...greekMyth.roles.map((r) => "greekMyth." + r.name),
		"peplos",
		"aegis",
		"lyreCuirass",
		"seaDrape",
		"thunderDrape",
		"peacockPeplos",
		"tideCuirass",
		"tideChiton",
		"huntChiton",
		"travelChiton",
		"harvestPeplos",
		"shellPeplos",
		"vineDrape",
		"warCuirass",
		"forgeApron",
		"smithChiton",
		"heraldChiton",
		"shadowsDrape",
		"springPeplos",
		"garnetPeplos",
		"hearthPeplos",
		"healerDrape",
	]) {
		const parts = partsOf({ item });
		expect(parts).toContain("greek-myth");
		for (const part of [
			"greek-attire",
			"ancient",
			"baroque-attire",
			"han-attire",
		] as const)
			expect(parts).toContain(part);
		expect(peopleIn(JSON.stringify({ item }))).toEqual(parts);
	}
	for (const hat of [
		"polosVeil",
		"moonBand",
		"vineWreath",
		"flowerWreath",
		"wingedPetasos",
		"atticHelmet",
		"chalcidianHelmet",
		"oakDiadem",
		"tridentCrown",
		"harvestWreath",
		"pearlShell",
		"smithPilos",
		"shadesCrown",
		"garnetCrown",
		"sacredVeil",
		"healerBand",
	])
		expect(partsOf({ hat })).toEqual(["greek-attire"]);
	expect(partsOf({ costume: "ancient.citizen" })).not.toContain("greek-myth");
});
