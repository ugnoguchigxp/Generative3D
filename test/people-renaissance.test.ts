import { expect, test } from "bun:test";
import { askFor, person } from "../scripts/cast/form";
import { settled } from "../src/people/asked";
import { dresser } from "../src/people/dress";
import { understood } from "../src/people/understood";
import { model } from "./people.fixture";

const { dress } = dresser(model);

test.each([
	[
		"leonardo-da-vinci",
		"leonardo",
		"longWaves",
		"silver",
		"flowingBeard",
		"farsetto",
		"lucco",
	],
	[
		"michelangelo",
		"michelangelo",
		"tightCurls",
		"black",
		"longFull",
		"farsetto",
		"lucco",
	],
	["raphael", "raphael", "pageboy", "darkBrown", "none", "painterGown", "none"],
	[
		"sandro-botticelli",
		"botticelli",
		"florentineCurls",
		"darkBlond",
		"none",
		"farsetto",
		"none",
	],
] as const)(
	"%s keeps the portrait's hair and face when changing into the workshop apron",
	async (id, name, kind, hair, beard, top, over) => {
		const costume = "renaissance." + name;
		const hat = name === "raphael" ? "berretta" : "none";
		const shoulders = name === "botticelli" ? "cloak" : "none";
		const entry = person.parse(
			await Bun.file(
				new URL("../catalog/people/" + id + ".json", import.meta.url),
			).json(),
		);
		const usual = settled(askFor(entry));
		const work = settled(askFor(entry, undefined, "renaissance.workshop"));
		expect(usual.costume).toBe(costume);
		for (const actor of [
			usual,
			...[4, 15, 23].map((seed) => settled(understood({ seed, costume }))),
		]) {
			expect(actor.hair).toMatchObject({ kind, hat });
			expect(actor.look).toMatchObject({ hair, beard });
			expect(actor.wear).toMatchObject({ top, over, shoulders });
		}
		expect(work.face).toEqual(usual.face);
		expect(work.body).toEqual(usual.body);
		expect(work.age).toBe(usual.age);
		expect(work.look).toEqual(usual.look);
		expect(work.hair).toMatchObject({ kind, hat: "none" });
		expect(work.wear).toMatchObject({
			waist: "waistApron",
			over: "none",
			shoulders: "none",
		});

		const { pieces } = dress(usual);
		const names = pieces.map((piece) => piece.name);
		expect(names).toContain(top);
		expect(names).toContain("hair");
		if (over !== "none") expect(names).toContain(over);
		if (hat !== "none") expect(names).toContain("hat");
		if (shoulders !== "none") expect(names).toContain("cape");
		if (beard !== "none") expect(names).toContain("beard");
		for (const piece of pieces) {
			expect(piece.index.length).toBeGreaterThan(0);
			expect(piece.at.every(Number.isFinite)).toBe(true);
			expect(piece.normal.every(Number.isFinite)).toBe(true);
		}
	},
);

test("the artist's hair and cap can be changed independently", () => {
	const hair = { kind: "florentineCurls", hat: "none", long: 0.4 };
	const actor = settled(
		understood({ seed: 11, costume: "renaissance.raphael", hair }),
	);
	expect(actor.hair).toMatchObject(hair);
	expect(actor.wear.top).toBe("painterGown");
});

test("workshop aprons distinguish apprentices and the gamurra can be shortened", () => {
	for (const sex of [-1, 1]) {
		const apprentice = settled({
			seed: 5,
			sex,
			costume: "renaissance.apprentice",
		});
		expect(apprentice.wear.waist).toBe("bibApron");
		expect(
			settled({ seed: 5, sex, costume: "renaissance.workshop" }).wear.waist,
		).toBe("waistApron");
	}
	const hem = (hemLong: number) => {
		const actor = settled({
			seed: 4,
			sex: -1,
			costume: "renaissance.patron",
			wear: { hemLong },
		});
		const skirt = dress(actor).pieces.find(
			(piece) => piece.name === "gamurra",
		)!;
		return Math.min(...skirt.at.filter((_, i) => i % 3 === 1));
	};
	expect(hem(1)).toBeLessThan(hem(-1) - 0.1);
});

test("a townsperson drawn by lot is not one of the four artists", () => {
	for (let seed = 1; seed <= 100; seed++) {
		const { hair, wear, look } = settled({ seed, costume: "renaissance" });
		expect(wear.watch).toBe("none");
		expect(wear.glasses).toBe("none");
		expect(wear.shoulders).toBe("none");
		expect(["longFull", "flowingBeard"]).not.toContain(look.beard);
		if (wear.over === "lucco") expect(hair.hat).toBe("berretta");
		if (wear.top === "painterGown") expect(wear.topColour).not.toBe("#252229");
	}
});
