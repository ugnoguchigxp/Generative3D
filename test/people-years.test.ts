import { expect, test } from "bun:test";
import { type Person, settled } from "../src/people/asked";
import { aged, weighed } from "../src/people/years";

const person = (
	age: number,
	hair: "black" | "grey",
	bald: Person["hair"]["bald"] = "none",
) =>
	settled({
		seed: 34,
		age,
		origin: { white: 1 },
		hair: { grey: 0.2, recess: 0.6, bald },
		look: { hair, foreheadLines: 0.4 },
	});

test("nobody changes at their own age, and what they wear never does", () => {
	const own = person(57, "grey", "horseshoe");
	expect(aged(own, 57)).toEqual(own);
	for (const age of [5, 20, 85]) {
		const then = aged(own, age);
		expect(then.age).toBe(age);
		expect(then.wear).toEqual(own.wear);
		expect(then.body).toEqual(own.body);
		expect(then.kinds).toEqual(own.kinds);
	}
});

test("grey hair and lines come with the years, and never go back on the way", () => {
	const own = person(40, "black");
	const ages = [40, 50, 60, 70, 85].map((age) => aged(own, age));
	for (const [i, then] of ages.entries()) {
		if (!i) continue;
		const before = ages[i - 1]!;
		expect(then.hair.grey).toBeGreaterThan(before.hair.grey - 1e-9);
		expect(then.look.foreheadLines).toBeGreaterThan(before.look.foreheadLines);
	}
	expect(ages.at(-1)!.hair.grey).toBe(1);
	expect(ages.at(-1)!.look.hair).toBe("black");
});

test("whoever is known in old age has hair of their own colour when young", () => {
	const own = person(66, "grey", "horseshoe");
	const young = aged(own, 25);
	expect(young.look.hair).toBe("darkBrown");
	expect(young.hair).toMatchObject({ grey: 0, recess: 0, bald: "none" });
	expect(young.look.foreheadLines).toBe(0);
	expect(aged(own, 60)).toMatchObject({
		look: { hair: "grey" },
		hair: { bald: "horseshoe" },
	});
});

test("weight goes to the waist and not to the bones, and can be taken off again", () => {
	const slim = person(40, "black").body;
	const heavy = weighed(slim, 3);
	expect(heavy.weight).toBe(3);
	expect(heavy.shoulderWidth!).toBeLessThan(slim.shoulderWidth ?? 0);
	expect(weighed(slim, -2)).toEqual({ ...slim, weight: -2 });
	const back = weighed(heavy, 0);
	for (const name of ["shoulderWidth", "armThickness", "chestDepth"])
		expect(back[name]!).toBeCloseTo(weighed(slim, 0)[name] ?? 0, 9);
});
