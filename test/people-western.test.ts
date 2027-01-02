import { expect, test } from "bun:test";
import { settled, short } from "../src/people/asked";
import { dresser } from "../src/people/dress";
import { understood } from "../src/people/understood";
import { model } from "./people.fixture";

const { rig, dress } = dresser(model);

test("Western presets resolve and the waist equipment can be changed independently", () => {
	const cowboy = settled({ seed: 500, costume: "western.cowboy" });
	expect(cowboy.hair.hat).toBe("cowboyHat");
	expect(cowboy.wear).toMatchObject({
		bottom: "westernTrousers",
		shoes: "westernBoots",
		necklace: "neckerchief",
		waist: "holster",
	});
	const sheriff = settled({ seed: 507, costume: "western.sheriff" });
	expect(sheriff.wear).toMatchObject({
		mark: "sheriffStar",
		waist: "holsteredSingleActionArmy",
	});
	expect(settled({ seed: 514, costume: "western.townsfolk" }).wear.waist).toBe(
		"none",
	);
	const changed = settled({
		seed: 500,
		costume: "western.cowboy",
		wear: { waist: "holsteredSingleActionArmy", waistColour: "#694630" },
	});
	expect(
		settled(understood(JSON.parse(JSON.stringify(short(changed))))),
	).toEqual(changed);
	expect(dress(cowboy).pieces.map(({ name }) => name)).toContain("holster");
	expect(
		dress(cowboy).pieces.some(({ name }) =>
			name.startsWith("holstered-pistol"),
		),
	).toBeFalse();
	expect(
		dress(
			settled({
				seed: 507,
				costume: "western.sheriff",
				wear: { waist: "none" },
			}),
		).pieces.some(({ name }) => name.startsWith("holster")),
	).toBeFalse();
});

test("the holster and its prop move with the hips and trousers reach into the boots", () => {
	for (const [sex, seed, height, weight] of [
		[-0.8, 507, -1.5, -1.5],
		[0.8, 510, 1.8, 2],
	] as const) {
		const { pieces } = dress(
			settled({
				seed,
				sex,
				costume: "western.sheriff",
				body: { height, weight },
			}),
		);
		const hips = rig.names.indexOf("hips");
		for (const name of [
			"holster",
			"holstered-pistol-metal",
			"holstered-pistol-handle",
		]) {
			const piece = pieces.find((piece) => piece.name === name)!;
			expect(piece.index.length).toBeGreaterThan(0);
			expect(piece.at.every(Number.isFinite)).toBeTrue();
			expect(
				piece.of.every((bone, i) => i % 4 !== 0 || bone === hips),
			).toBeTrue();
			expect(
				piece.hold.every((weight, i) => weight === (i % 4 ? 0 : 255)),
			).toBeTrue();
		}
		for (const side of [-1, 1]) {
			const heights = (name: string) => {
				const { at } = pieces.find((piece) => piece.name === name)!;
				return at.filter((_, i) => i % 3 === 1 && at[i - 1]! * side > 0);
			};
			expect(
				Math.max(...heights("shoes")) - Math.min(...heights("westernTrousers")),
			).toBeGreaterThan(0.015);
		}
	}
});
