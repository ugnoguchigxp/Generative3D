/** Legs that come down over a tall boot, or end in it: there is no bare place between the two, however they are worn. */
import { expect, test } from "bun:test";
import { settled } from "../src/people/asked";
import { garments } from "../src/people/wear-kinds";
import { overBoots } from "../src/people/wear-kind";
import { orders } from "../src/people/wear-order";

test("trousers over a tall boot come down to it, rolled up or not", () => {
	const { wear } = settled({ seed: 3 });
	const over = garments.bottom.filter((it) =>
		overBoots(it.bottom, "tallBoots"),
	);
	expect(over.length).toBeGreaterThan(5);
	for (const { name } of over)
		for (const rolled of [0, 1]) {
			const all = orders(
				{ ...wear, bottom: name, shoes: "tallBoots", rolled },
				0,
				false,
			);
			const legs = all.find(({ kind }) => kind.name === name)!.kind.bottom!;
			// (The boot is made up to 16.5 cm where they come down over it.)
			expect(legs.booted ?? legs.hem, `${name} ${rolled}`).toBeLessThan(0.16);
		}
});
