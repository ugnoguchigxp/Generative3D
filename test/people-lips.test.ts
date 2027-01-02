import { expect, test } from "bun:test";
import { merged } from "../scripts/cast/form";
import { everybody } from "../scripts/cast/store";
import { castOf } from "../src/acting";
import { facing, shapes, weights } from "../src/acting/faces";
import { actor, dresser, pictures } from "../src/people";
import { partLips } from "../src/people/lips";
import { paints } from "../src/people/paint";
import cast from "../works/carry-the-one/cast.json";
import { make, model } from "./people.fixture";

test("trimming both lips preserves the corners and speech opening on a reused actor", () => {
	const paint = paints(model);
	const { lip1, lip2, lip3, lip4, mouth_l, mouth_r } = model.marks;
	const person = castOf(cast.jennings);
	expect(person.look.lipTrim).toBeGreaterThan(0);
	expect(castOf({}).look.lipTrim).toBe(0);
	for (const mood of [{}, { ah: 0.8 }, { oh: 0.7 }, { smile: 0.75 }]) {
		const who = { ...person, mood };
		const { at, drawing } = make(who);
		const measure = (lipTrim: number) => {
			paint.wear({ ...who, look: { ...who.look, lipTrim } }, at, drawing);
			const skin = at.slice();
			partLips(model, at, skin, paint.opening());
			const y = (v: number) => 1000 * skin[3 * v + 1]!;
			return {
				upper: y(lip1!) - y(lip2!),
				lower: y(lip3!) - y(lip4!),
				gap: y(lip2!) - y(lip3!),
				corners: [mouth_l!, mouth_r!].map((v) => skin.slice(3 * v, 3 * v + 3)),
			};
		};
		const full = measure(0);
		const trimmed = measure(person.look.lipTrim);
		expect(trimmed.upper).toBeLessThan(full.upper);
		expect(trimmed.lower).toBeLessThan(full.lower);
		expect(trimmed.gap).toBeCloseTo(full.gap, 2);
		expect(trimmed.corners).toEqual(full.corners);
		expect(measure(0)).toEqual(full);
	}
});

test("registered lips clear the nose and keep both edges in a laugh", async () => {
	const paint = paints(model);
	const { lip1, lip2, lip3, lip4, subnasale } = model.marks;
	let checked = 0;
	for (const { id, base, variants } of await everybody()) {
		for (const [variant, over] of Object.entries(variants)) {
			const person = castOf(merged(base, over));
			// The women in the ENIAC scene use the midpoint of the dial.
			if (person.sex > 0) continue;
			checked++;
			for (const laugh of [0, 0.66]) {
				const who = { ...person, mood: laugh ? { laugh, squint: 0.3 } : {} };
				const { at, drawing } = make(who);
				paint.wear(who, at, drawing);
				const lip = paint.opening();
				const skin = at.slice();
				const { width } = partLips(model, at, skin, lip);
				const y = (v: number) => 1000 * skin[3 * v + 1]!;
				const why = `${id} ${variant} laugh=${laugh}`;
				const upper = y(lip1!) - y(lip2!);
				const lower = y(lip3!) - y(lip4!);
				expect(upper, why).toBeGreaterThan(1);
				expect(lower, why).toBeGreaterThan(2);
				expect(y(subnasale!) - y(lip1!), why).toBeGreaterThan(laugh ? 3 : 5);
				expect(y(lip2!) - y(lip3!), why).toBeCloseTo(lip.gape, 1);
				if (!laugh) {
					const span = 1000 * width;
					const height = upper + lower;
					expect(height / span, why).toBeWithin(0.08, 0.335);
					expect(height, why).toBeLessThan(21);
					expect(height * span, why).toBeLessThan(1500);
					for (const corner of [model.marks.mouth_l, model.marks.mouth_r])
						expect(skin[3 * corner!], why).toBe(at[3 * corner!]);
				}
			}
		}
	}
	expect(checked).toBeGreaterThan(500);
}, 90_000);

test("Jennings' teeth fall into shade as her speaking smile closes at 12:00", () => {
	const p = castOf(cast.jennings);
	const { rig, dress } = dresser(model);
	const one = actor(model, rig, pictures());
	const body = dress(p);
	one.show({ ...body, pieces: [] });
	const face = facing(one, p, body.made.at, shapes(make, p, model));
	const feels = { mood: "glad", before: "troubled", how: 1 } as const;
	const at = (second: number) => {
		const says = { since: second - 712.475, long: 12.93 };
		face(0, weights({ feels, says }, p.seed));
		expect(one.mouth.visible).toBe(true);
		return {
			gap: one.paints.opening().gape,
			light: one.mouth.material.color.r,
		};
	};
	const nearlyShut = at(720);
	expect(nearlyShut.gap).toBeWithin(1, 2);
	expect(nearlyShut.light).toBeLessThan(0.1);
	const open = at(724);
	expect(open.gap).toBeGreaterThan(6);
	expect(open.light).toBeGreaterThan(0.6);
	expect(at(720)).toEqual(nearlyShut);
});
