/** Whoever has not grown up yet: their build, face and height come of their age, and nobody grown is changed by it. */
import { expect, test } from "bun:test";
import { type Asked, settled, short } from "../src/people/asked";
import { asChild } from "../src/people/childhood";
import { dresser } from "../src/people/dress";
import {
	childish,
	GROWN,
	heightAt,
	ripe,
	sizeOf,
	YOUNGEST,
	younger,
} from "../src/people/growth";
import type { Made } from "../src/people/person";
import { understood } from "../src/people/understood";
import { make, middling, model, stirred } from "./people.fixture";

const years = [5, 6, 8, 10, 12, 14, 16];
const high = (it: Made, mark: string) => it.at[model.marks[mark]! * 3 + 1]!;
const fore = (it: Made, mark: string) => it.at[model.marks[mark]! * 3 + 2]!;
const headOf = (it: Made) => high(it, "crown") - high(it, "chin");
const legOf = (it: Made) =>
	it.joints[model.bones.names.indexOf("left_leg") * 3 + 1]!;

test("whoever is eighteen has nothing of a child, and is as large as they are made", () => {
	for (const age of [GROWN, 25, 85]) {
		expect(childish(age)).toBe(0);
		expect(ripe(age)).toBe(1);
		expect(heightAt(age, -1)).toBe(1);
		expect(sizeOf({ age, sex: 1, times: 3 })).toBe(3);
		const { at, joints } = middling();
		const [skin, bones] = [at.slice(), joints.slice()];
		younger(model)(skin, bones, age);
		expect(skin.every((it, i) => it === at[i])).toBeTrue();
		expect(bones.every((it, i) => it === joints[i])).toBeTrue();
		const person = settled({ seed: 3, age });
		expect(asChild(person)).toBe(person);
	}
});

test("they grow from year to year, girls sooner than boys, by as much as was measured", () => {
	for (const sex of [-1, 0, 1]) {
		let last = 0;
		for (let age = YOUNGEST; age <= GROWN; age += 0.25) {
			const now = heightAt(age, sex);
			expect(now).toBeGreaterThanOrEqual(last);
			expect(now - last).toBeLessThan(last ? 0.02 : 1);
			last = now;
		}
	}
	expect(heightAt(6, 1)).toBeCloseTo(116.2 / 170.5);
	expect(heightAt(10, -1)).toBeCloseTo(140.4 / 157.5);
	expect(heightAt(12, -1)).toBeGreaterThan(heightAt(12, 1));
});

test("the younger, the larger their head and the shorter their legs for their height", () => {
	const grown = middling({ age: 18 });
	const share = (it: Made, of: (it: Made) => number) =>
		of(it) / it.height / (of(grown) / grown.height);
	let last = 9;
	for (const age of years) {
		const it = middling({ age });
		const head = share(it, headOf);
		expect(head).toBeLessThan(last);
		last = head;
		// (Their chins are smaller as well.)
		expect(it.height / grown.height).toBeCloseTo(1, 1);
	}
	const [six, ten] = [6, 10].map((age) => middling({ age })) as [Made, Made];
	expect(share(six, headOf)).toBeGreaterThan(1.2);
	expect(share(six, headOf)).toBeLessThan(1.45);
	expect(share(six, legOf)).toBeLessThan(0.98);
	expect(share(ten, legOf)).toBeCloseTo(1, 1);
});

test("a child's nose stands out less, and their eyes are lower in their face", () => {
	const seen = (it: Made) => {
		const head = headOf(it);
		return {
			nose: (fore(it, "nosetip") - fore(it, "subnasale")) / head,
			eyes: (it.eyes[1] - high(it, "chin")) / head,
			chin: (fore(it, "lip2") - fore(it, "chin")) / head,
		};
	};
	for (const sex of [-1, 1]) {
		const [child, grown] = [6, 25].map((age) =>
			seen(middling({ age, sex })),
		) as [ReturnType<typeof seen>, ReturnType<typeof seen>];
		expect(child.nose).toBeLessThan(grown.nose * 0.8);
		expect(child.eyes).toBeLessThan(grown.eyes);
	}
});

test("no shape jumps from one age to the next", () => {
	const at = (age: number) => middling({ age, sex: 0.8, seed: 9 });
	for (const age of [5, 9.98, 13, 17.95])
		expect([age, stirred(at(age + 0.05), at(age)) < 8]).toEqual([age, true]);
});

test("nothing of a grown face is on them, and they are dressed, whatever is asked for", () => {
	const asked: Asked[] = [
		{},
		{ costume: "medieval" },
		{ costume: "today.leather" },
		{ wear: { top: "none", bottom: "none", over: "none" } },
		{ wear: { bottom: "shortSkirt" } },
	];
	for (const [i, wish] of asked.entries())
		for (let seed = 1; seed <= 60; seed++) {
			const person = settled({
				...wish,
				seed,
				age: 5 + ((seed + i) % 13),
				hair: { ...wish.hair, grey: 1, bald: "crown" },
				look: { beard: "long", tattoo: "sleeve", nasolabial: 1, liner: 1 },
			});
			const { look, hair, wear } = person;
			expect(look).toMatchObject({
				beard: "none",
				tattoo: "none",
				nasolabial: 0,
				liner: 0,
				shadow: 0,
			});
			expect(hair).toMatchObject({ grey: 0, bald: "none" });
			expect(wear.bottom).not.toBe("shortSkirt");
			expect(wear.top === "none" && wear.bottom === "none").toBeFalse();
			// (To be drawn, they are asked for once more.)
			expect(asChild(person)).toEqual(person);
			expect(settled(understood(short(person)))).toEqual(person);
		}
});

test("today's children wear what children do, and an age below five is five", () => {
	expect(understood({ age: 2 }).age).toBe(YOUNGEST);
	for (let seed = 1; seed <= 60; seed++) {
		const { age } = settled({ seed, costume: "today.child" });
		expect(age).toBeGreaterThanOrEqual(5);
		expect(age).toBeLessThanOrEqual(12);
		const { wear } = settled({ seed, age: 8 });
		for (const it of ["earrings", "necklace", "belt"] as const)
			expect([seed, it, wear[it]]).toEqual([seed, it, "none"]);
	}
});

test("a child's clothes, hair and shoes are sewn to them", () => {
	const { dress } = dresser(model);
	for (const age of [5, 9, 14]) {
		const person = settled({ seed: 20 + age, age });
		const { made, pieces, lift } = dress(person);
		expect(pieces.length).toBeGreaterThan(2);
		expect(lift).toBeGreaterThan(0);
		for (const { at } of [made, ...pieces])
			expect(at.every(Number.isFinite)).toBeTrue();
		expect(make(person).at).toEqual(made.at);
	}
});
