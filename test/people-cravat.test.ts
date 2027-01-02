/** A cravat lies on whatever is worn, from the neck down to the breast: nothing of a coat or a waistcoat covers it. */
import { expect, test } from "bun:test";
import { settled } from "../src/people/asked";
import { dresser } from "../src/people/dress";
import { model } from "./people.fixture";

const { rig, dress } = dresser(model);
const bodies = [
	{ seed: 1632, sex: 1, age: 42, body: { weight: 0.5, height: -0.4 } },
	{ seed: 1619, sex: 1, age: 58, body: { weight: 2.4, belly: 2 } },
	{ seed: 1677, sex: 1, age: 57, body: { weight: -1.2, height: 1.2 } },
];
const clothes = [
	{ top: "shirtVest", over: "frockCoat", bottom: "breeches" },
	{ top: "shirtVest", over: "surcoat", bottom: "breeches" },
	{ top: "cassock", over: "none", bottom: "none" },
];

test("a cravat is before all that is worn, and as long as from the neck to the breast", () => {
	const wrong = bodies.flatMap((who) =>
		clothes.flatMap((worn) => {
			const wear = { ...worn, necklace: "cravat" };
			const { made, pieces } = dress(settled({ ...who, wear }));
			const { at } = pieces.find(({ name }) => name === "cravat")!;
			const others = pieces.filter(({ name }) =>
				[worn.top, worn.over].includes(name),
			);
			const neck = made.joints[rig.names.indexOf("neck") * 3 + 1]!;
			let [low, high] = [9, -9];
			for (let v = 1; v < at.length; v += 3) {
				low = Math.min(low, at[v]!);
				high = Math.max(high, at[v]!);
			}
			/** How far forward it is about there, right in the middle. */
			const before = (of: ArrayLike<number>, y: number) => {
				let most = -9;
				for (let v = 0; v < of.length; v += 3)
					if (Math.abs(of[v]!) < 0.025 && Math.abs(of[v + 1]! - y) < 0.012)
						most = Math.max(most, of[v + 2]!);
				return most;
			};
			let under = 0;
			for (let y = low + 0.03; y < neck; y += 0.015)
				for (const { at: other } of others)
					under = Math.max(under, before(other, y) - before(at, y));
			const long = high - low;
			return under > 0.002 || long < 0.2 || long > 0.3
				? [{ seed: who.seed, over: worn.over, under, long }]
				: [];
		}),
	);
	expect(wrong).toEqual([]);
});

test("a shirt is buttoned up under it, also after somebody of the same shape has worn none", () => {
	/** How high over the foot of the neck the shirt goes, right in front. */
	const collar = (necklace: string) => {
		const wear = { ...clothes[0]!, necklace };
		const { made, pieces } = dress(settled({ ...bodies[0]!, wear }));
		const { at } = pieces.find(({ name }) => name === "shirtVest")!;
		const neck = rig.names.indexOf("neck") * 3;
		let high = -9;
		for (let v = 0; v < at.length; v += 3)
			if (Math.abs(at[v]!) < 0.012 && at[v + 2]! > made.joints[neck + 2]!)
				high = Math.max(high, at[v + 1]! - made.joints[neck + 1]!);
		return high;
	};
	const bare = collar("none");
	expect(collar("cravat")).toBeGreaterThan(bare + 0.04);
	expect(collar("tie")).toBeCloseTo(collar("cravat"), 3);
	expect(collar("none")).toBe(bare);
});
