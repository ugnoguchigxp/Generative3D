import { expect, test } from "bun:test";
import { askFor } from "../scripts/cast/form";
import { everybody, named } from "../scripts/cast/store";
import { inWords } from "../scripts/cast/words";
import { partsOf, peopleIn } from "../scripts/play/parts";
import { settled, short } from "../src/people/asked";
import { dresser } from "../src/people/dress";
import { understood } from "../src/people/understood";
import { jidaigeki } from "../src/people/worlds/jidaigeki";
import { model } from "./people.fixture";

const { dress } = dresser(model);

test("Yajirobei's search terms distinguish a shaved crown from hair loss", async () => {
	const actor = named(await everybody(), "弥次郎兵衛")[0]!;
	const { who, hair, clothes, terms } = inWords(actor);
	expect(terms).toContain("時代劇");
	expect(hair).toContain("丁髷、月代");
	expect(who + hair).not.toContain("はげ頭");
	expect(clothes).toContain("草鞋");
});

test.each(jidaigeki.roles.map((r) => r.name))(
	"jidaigeki.%s keeps its clothes after saving",
	(role) => {
		const original = settled(
			understood({ seed: 42, costume: "jidaigeki." + role }),
		);
		const actor = settled(understood(short(original)));
		expect(actor).toEqual(original);
		const { pieces } = dress(actor);
		const names = pieces.map((p) => p.name);
		const { top, over, bottom, wraps } = actor.wear;
		for (const garment of [top, over, bottom])
			if (garment !== "none") expect(names).toContain(garment);
		if (actor.hair.hat !== "none") expect(names).toContain("hat");
		if (wraps !== "none") expect(names).toContain("wraps");
		for (const piece of pieces) {
			expect(piece.index.length).toBeGreaterThan(0);
			expect(piece.at.every(Number.isFinite)).toBe(true);
			expect(piece.normal.every(Number.isFinite)).toBe(true);
		}
	},
);

test("the three ranks differ in their headgear, armour and surcoat", () => {
	const dressed = (role: string) =>
		settled({ seed: 15, costume: "jidaigeki." + role });
	for (const [role, hat, top, over, wraps] of [
		["ashigaru", "jingasa", "koteKosode", "okashiDo", "suneate"],
		["warrior", "kabuto", "yokohagiDo", "none", "wound"],
		["commander", "kabuto", "yokohagiDo", "jinbaori", "wound"],
	] as const) {
		expect(dressed(role)).toMatchObject({
			hair: { hat },
			wear: { top, over, wraps },
		});
	}
	expect(dressed("ashigaru").wear.topColour).not.toBe(
		dressed("warrior").wear.topColour,
	);
	const suit = dressed("retainer");
	expect(suit.wear.over).toBe("kataginu");
	expect(suit.wear.overColour).toBe(suit.wear.bottomColour);
});

test("the foot soldier has six separate skirts of four plates below a sleeveless breastplate", () => {
	const coat = jidaigeki.garments!.over!.find(
		({ name }) => name === "okashiDo",
	)!;
	expect(coat.top!.sleeve).toBe(0);
	for (const seed of [5, 15, 42]) {
		const { pieces } = dress(settled({ seed, costume: "jidaigeki.ashigaru" }));
		const cuirass = pieces.find((p) => p.name === "okashiDo")!;
		expect(cuirass.short).toBe(true);
		// Count disjoint surfaces by the corners their triangles share. Ignore the narrow suspension cords.
		const groups = new Map<number, Set<number>>();
		for (let i = 0; i < cuirass.index.length; i += 3) {
			const triangle = cuirass.index.subarray(i, i + 3);
			const group = groups.get(triangle[0]!) ?? new Set<number>();
			for (const v of triangle) {
				const other = groups.get(v);
				if (other && other !== group)
					for (const k of other) {
						group.add(k);
						groups.set(k, group);
					}
				group.add(v);
				groups.set(v, group);
			}
		}
		const plates = [...new Set(groups.values())].filter((group) => {
			const y = Array.from(group, (v) => cuirass.at[3 * v + 1]!);
			return group.size > 4 && Math.max(...y) - Math.min(...y) < 0.1;
		});
		expect(plates).toHaveLength(6 * 4);
		expect(pieces.find((p) => p.name === "wraps")?.art.key).toStartWith(
			"suneate:",
		);
	}
});

test("Yajirobei changes at the inn and keeps his face, hair and build", async () => {
	const all = await everybody();
	const match = named(all, "弥次さん");
	expect(match).toHaveLength(1);
	const actor = match[0]!;
	expect(named(all, "栃面屋弥次郎兵衛")).toEqual(match);
	expect(actor).toMatchObject({
		kind: "fiction",
		face: "imagined",
		id: "tochimenya-yajirobei",
	});
	const road = settled(askFor(actor));
	const inn = settled(askFor(actor, road.age, "jidaigeki.innGuest"));
	expect(road).toMatchObject({
		hair: { hat: "sandogasa", kind: "chonmage" },
		wear: {
			top: "roadKosode",
			bottom: "momohiki",
			wraps: "wound",
			shoes: "waraji",
		},
	});
	expect(inn).toMatchObject({
		hair: { hat: "none", kind: "chonmage" },
		wear: {
			top: "innYukata",
			bottom: "none",
			over: "none",
			wraps: "none",
			shoes: "none",
		},
	});
	expect(inn.body).toEqual(road.body);
	expect(inn.face).toEqual(road.face);
	expect(inn.look).toEqual(road.look);
});

test("a single hairstyle or hat requests the light part, a role also loads the borrowed garments", () => {
	for (const item of ["shimada", "chonmage", "sandogasa", "jingasa"]) {
		expect(partsOf({ item })).toEqual(["jidaigeki-attire"]);
		expect(peopleIn(JSON.stringify({ item }))).toEqual(partsOf({ item }));
	}
	for (const item of [
		"jidaigeki.swordsman",
		"jinbaori",
		"roadKosode",
		"koteKosode",
		"okashiDo",
		"yokohagiDo",
	]) {
		const parts = partsOf({ item });
		for (const part of [
			"jidaigeki",
			"jidaigeki-attire",
			"old-japan",
			"japan-periods",
			"japan-attire",
			"han-attire",
		] as const)
			expect(parts).toContain(part);
		expect(peopleIn(JSON.stringify({ item }))).toEqual(parts);
	}
	expect(partsOf({ costume: "oldJapan.samurai" })).not.toContain("jidaigeki");
});

test("Kinoshita Tokichiro is the young foot soldier on Hideyoshi's profile", async () => {
	const all = await everybody();
	const found = named(all, "木下藤吉郎");
	expect(found).toHaveLength(1);
	expect(named(all, "豊臣秀吉")).toEqual(found);
	const actor = found[0]!;
	const usual = settled(askFor(actor));
	const young = settled(askFor(actor, 23));
	expect(young).toEqual(settled(askFor(actor, 23, "jidaigeki.ashigaru")));
	expect(usual).toMatchObject({ age: 58, look: { beard: "goatee" } });
	expect(young).toMatchObject({
		age: 23,
		seed: usual.seed,
		face: usual.face,
		body: usual.body,
		look: { beard: "none", nasolabial: 0, foreheadLines: 0 },
		hair: { hat: "jingasa" },
		wear: { top: "koteKosode", over: "okashiDo", wraps: "suneate" },
	});
});

test("Musashi can borrow the swordsman's outfit without changing his portrait", async () => {
	const who = named(await everybody(), "宮本武蔵")[0]!;
	const usual = askFor(who);
	const first = settled(usual);
	const other = settled({ ...usual, costume: "jidaigeki.swordsman", wear: {} });
	expect(other.face).toEqual(first.face);
	expect(other.body).toEqual(first.body);
	expect(other.wear).toMatchObject({
		top: "tasukiKosode",
		bottom: "warriorHakama",
	});
});

test("waraji add ankle ties across different builds and leave zori alone", () => {
	for (const seed of [1, 12, 31, 75]) {
		const sandal = (shoes: string) =>
			dress(
				settled({ seed, costume: "jidaigeki.traveller", wear: { shoes } }),
			).pieces.find((p) => p.name === "shoes")!;
		const tied = sandal("waraji");
		expect(tied.at.length).toBeGreaterThan(sandal("zori").at.length);
		expect(tied.at.every(Number.isFinite)).toBe(true);
	}
});
