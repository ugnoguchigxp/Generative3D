/** What grows on the mountain itself: cypresses along the great stairs, olives and thyme where a ledge holds some soil. */
import { randomOf } from "../random";
import type { Puts } from "./yard";
import type { Land } from "./land";
import { houses, type Plan } from "./plan";
import { outsideOf, type Stair } from "./tracts";
import type { OlympusValues } from "./values";

export function grown(
	puts: Puts,
	plan: Plan,
	land: Land,
	{ green, cloud }: OlympusValues,
	seed: number,
) {
	const chance = randomOf(seed, 9091);
	/** How level the rock is there: 1 is flat. */
	const level = (x: number, z: number) => {
		const [a, b] = [
			land.at(x + 0.7, z) - land.at(x - 0.7, z),
			land.at(x, z + 0.7) - land.at(x, z - 0.7),
		];
		return 1 / Math.hypot(1, a / 1.4, b / 1.4);
	};
	const clear = (x: number, z: number, by: number) =>
		puts.trees.every((it) => Math.hypot(it.x - x, it.z - z) > by);
	// By the great stairs, in pairs, wherever the rock beside them carries one.
	for (const name of ["upper stair", "lower stair"]) {
		const it = plan.tracts.find(
			(tract): tract is Stair => tract.kind === "stair" && tract.name === name,
		)!;
		for (let along = 3.4; along < it.to - 1; along += 4.8 / green)
			for (const side of [1, -1]) {
				const [x, z] = outsideOf(
					it,
					side * (it.half + 1.7 + 0.5 * chance()),
					along + 0.8 * chance(),
				);
				const tall = 7.4 + 3 * chance();
				const y = land.at(x, z);
				if (
					plan.floorAt(x, z) !== undefined ||
					plan.nearest(x, z).off < 0.9 ||
					y < cloud - 1 ||
					level(x, z) < 0.6 ||
					!clear(x, z, 2.4)
				)
					continue;
				puts.trees.push({ name: "cypress", x, y, z, tall });
			}
	}
	// On the ledges round the houses.
	const wanted = Math.round(150 * green);
	for (let k = 0, set = 0; k < 9000 && set < wanted; k++) {
		const house = houses[Math.floor(chance() * houses.length)]!;
		const [a, r, pick, size] = [
			chance() * Math.PI * 2,
			12 + 34 * chance(),
			chance(),
			chance(),
		];
		const [x, z] = [
			house.at[0] + Math.sin(a) * r,
			house.at[1] + Math.cos(a) * r,
		];
		const { off, tract } = plan.nearest(x, z);
		if (off < 1.3 || tract.kind === "span" || !clear(x, z, 3.2)) continue;
		const y = land.at(x, z);
		if (y < cloud + 2 || level(x, z) < 0.74) continue;
		const cypress = pick < 0.55;
		puts.trees.push({
			name: cypress ? "cypress" : "olive",
			x,
			y,
			z,
			tall: cypress ? 5.5 + 5 * size : 3.4 + 2 * size,
		});
		set++;
	}
	for (let k = 0, set = 0; k < 30000 && set < 2600 * green; k++) {
		const house = houses[Math.floor(chance() * houses.length)]!;
		const [a, r, pick, size] = [
			chance() * Math.PI * 2,
			9 + 36 * chance(),
			chance(),
			chance(),
		];
		const [x, z] = [
			house.at[0] + Math.sin(a) * r,
			house.at[1] + Math.cos(a) * r,
		];
		const { off } = plan.nearest(x, z);
		if (off < 0.35 || off > 11 || level(x, z) < 0.68) continue;
		puts.plants.push({
			name:
				pick < 0.4
					? "shrub"
					: pick < 0.8
						? "silver"
						: pick < 0.9
							? "yellow"
							: "violet",
			at: [x, land.at(x, z) - 0.04, z],
			size: 0.35 + 0.45 * size,
		});
		set++;
	}
}
