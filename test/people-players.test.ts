/** Who plays baseball or football: teams as rows of values, and what of them is seen on somebody. */
import { describe, expect, test } from "bun:test";
import { askFor } from "../scripts/cast/form";
import { everybody } from "../scripts/cast/store";
import { recast } from "../scripts/cast/swap";
import { type Asked, settled, short } from "../src/people/asked";
import { costumes } from "../src/people/costumes";
import { kits, kitted } from "../src/people/kits";
import { closet, understood } from "../src/people/understood";
import { isNumber } from "../src/people/wear-number";
import { model } from "./people.fixture";
import { dresser } from "../src/people/dress";

const wearer = dresser(model);
const pieces = (asked: Asked) =>
	wearer.dress(settled(asked)).pieces.map((piece) => piece.name);

describe("a team", () => {
	test("has a name of its own, and says only what can be worn", () => {
		expect(new Set(kits.map(({ name }) => name)).size).toBe(kits.length);
		for (const { name, costume, wear, hair } of kits) {
			expect(costumes.map((it) => it.name)).toContain(costume);
			for (const [key, value] of Object.entries(wear)) {
				if (key.endsWith("Colour"))
					expect([name, key, value]).toEqual([
						name,
						key,
						expect.stringMatching(/^#[0-9a-f]{6}$/),
					]);
				else if (key in closet)
					expect(
						closet[key as keyof typeof closet].map((it) => it.name),
					).toContain(value as string);
			}
			expect(understood({ kit: name }).kit).toBe(name);
			expect(understood({ hair }).hair).toEqual(hair ?? {});
		}
	});
	test("of a club has a grey one for away, with no stripes", () => {
		const clubs = kits.filter(({ name }) => name.endsWith("-away"));
		expect(clubs.length).toBe(37);
		for (const { name, wear } of clubs) {
			const home = kits.find((it) => `${it.name}-away` === name)!;
			expect(wear.pattern).toBe("plain");
			expect(wear.topColour).not.toBe(home.wear.topColour);
			expect(wear.topColour).toBe(wear.bottomColour);
			expect(wear.numberColour).toBeDefined();
		}
		expect(kits.filter(({ name }) => name.endsWith("-2026-away")).length).toBe(
			30,
		);
	});
	test("is under whatever else is asked for", () => {
		const own = settled({
			seed: 5,
			kit: "japan-2026",
			wear: { number: "10", topColour: "#112233" },
		});
		const team = settled({ seed: 5, kit: "japan-2026" });
		expect(own.wear).toMatchObject({ number: "10", topColour: "#112233" });
		expect(own.wear.bottomColour).toBe(team.wear.bottomColour);
		expect(team.wear.number).toBe("");
	});
	test("that nobody knows is no team, and its values alone are one", () => {
		expect(understood({ kit: "atlantis-1900" }).kit).toBeUndefined();
		const { costume, wear, hair } = kits.find(
			({ name }) => name === "tokyo-1963",
		)!;
		expect(settled({ seed: 8, costume, wear, hair })).toEqual(
			settled({ seed: 8, kit: "tokyo-1963" }),
		);
	});
	test("lends its colours to who stands behind the plate and in the goal", () => {
		const row = kits.find(({ name }) => name === "new-york-2000")!;
		const catcher = settled({
			seed: 5,
			kit: row.name,
			costume: "sport.catcher",
		});
		expect(catcher.hair.hat).toBe("catcherMask");
		expect(catcher.wear).toMatchObject({
			over: "chestProtector",
			overColour: row.wear.blocksColour,
			mitt: "catcher",
		});
		const keeper = settled({
			seed: 5,
			kit: "brazil-2026",
			costume: "sport.keeper",
		});
		const field = settled({ seed: 5, kit: "brazil-2026" });
		expect(keeper.wear.topColour).not.toBe(field.wear.topColour);
		expect(keeper.wear.gloves).toBe("keeperGloves");
	});
	test("comes back out of the least that is told", () => {
		for (const { name } of kits) {
			const person = settled({
				seed: 31,
				kit: name,
				strong: "left",
				wear: { number: "7" },
			});
			const told = understood(JSON.parse(JSON.stringify(short(person))));
			expect(settled(told)).toEqual(person);
		}
	});
});

describe("a number", () => {
	test("is one to three figures, or none", () => {
		const number = (it: unknown) =>
			understood({ wear: { number: it } }).wear?.number;
		for (const good of ["", "0", "17", "099"]) expect(number(good)).toBe(good);
		for (const bad of [17, "1234", "1a", "-1", null])
			expect(number(bad)).toBeUndefined();
		expect(isNumber("")).toBeFalse();
	});
	test("is seen from behind, and the shirt is no other shape for it", () => {
		const shirt = (number: string) =>
			wearer
				.dress(settled({ seed: 5, kit: "japan-2026", wear: { number } }))
				.pieces.find(({ name }) => name === "gameShirt")!;
		const [none, ten] = [shirt(""), shirt("10")];
		expect(ten.art?.key).not.toBe(none.art?.key);
		expect(ten.at).toEqual(none.at);
	});
});

test("stockings are long ones, and a glove for a ball is there when asked for", () => {
	const socks = (asked: Asked) => {
		const long = wearer
			.dress(settled(asked))
			.pieces.find(({ name }) => name === "socks");
		let top = 0;
		for (let i = 1; i < (long?.at.length ?? 0); i += 3)
			top = Math.max(top, long!.at[i]!);
		return top;
	};
	expect(socks({ seed: 5, kit: "japan-2026" })).toBeGreaterThan(
		socks({ seed: 5, costume: "today.office" }) + 0.1,
	);
	expect(pieces({ seed: 5, wear: { mitt: "fielder" } })).toContain("mitt");
	expect(pieces({ seed: 5, kit: "japan-2026" })).not.toContain("mitt");
});

describe("players on file", async () => {
	const all = (await everybody()).filter((it) =>
		Object.values(it.variants).some((own) => "kit" in own),
	);
	test("are there, and stand in the clothes of their team", () => {
		expect(all.map(({ id }) => id)).toEqual(
			expect.arrayContaining([
				"aaron-judge",
				"babe-ruth",
				"cristiano-ronaldo",
				"ohtani-shohei",
			]),
		);
		for (const it of all) {
			const asked = askFor(it);
			expect([it.id, understood(asked).kit]).toEqual([
				it.id,
				kits.find(({ name }) => name === asked.kit)?.name,
			]);
			expect(it.roles ?? []).toEqual([]);
		}
	});
	test("have their everyday clothes too", () => {
		for (const it of all)
			expect([
				it.id,
				Object.values(it.variants).filter((own) => !("kit" in own)).length,
			]).toEqual([it.id, 1]);
	});
	test("leave the team's clothes off for those of a part", () => {
		const by = askFor(all.find(({ id }) => id === "ohtani-shohei")!);
		const part: Asked = { seed: 1, costume: "ancient.king" };
		const now = recast(part, by, "part");
		expect(now).not.toHaveProperty("kit");
		expect(settled(now).wear.top).toBe(settled(part).wear.top);
		// And the other way about: a part in a team's clothes keeps them.
		const guest = recast({ seed: 1, kit: "japan-2026" }, by, "part");
		expect(guest.costume).toBe(kitted({ kit: "japan-2026" }).costume);
		expect(settled(guest).wear.topColour).toBe(
			settled({ seed: 1, kit: "japan-2026" }).wear.topColour,
		);
	});
});
