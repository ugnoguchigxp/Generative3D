import { curve, meshOf, solid, spun, type Flat } from "../../algorithms/solid";
import type { StuffName } from "../../parts/household/kinds";
import profiles from "./table-vessels.json" with { type: "json" };
import { alike, thing } from "./thing";

const styles = {
	tea: { clay: "celadon", rim: "green-glaze", liquid: "green-tea" },
	soup: { clay: "celadon", rim: "stoneware", liquid: "bean-broth" },
	wine: { clay: "terracotta", rim: "clay-red", liquid: "red-wine" },
} as const satisfies Record<string, Record<string, StuffName>>;

/** The same pottery profiles as the plated assets, with a separate liquid surface for the actor. */
export const tableVessel = thing({
	means:
		"A ceramic cup of tea or wine, or a bowl of broth with a liquid surface",
	values: {
		kind: {
			means: "which vessel and liquid it has",
			usual: "tea",
			of: ["tea", "soup", "wine"],
		},
	},
	make({ kind }) {
		const { wall, inner, liquid, scale } = profiles[kind];
		const style = styles[kind];
		const foot = wall[0]![1]!;
		const profile = wall.map(([r, h]): Flat => [
			r! * scale,
			(h! - foot) * scale,
		]);
		const cup = solid();
		spun(cup, curve([[0, 0], ...profile, [0, profile.at(-1)![1]]], 36), 42);
		const [radius, high] = profile.reduce((a, b) => [
			Math.max(a[0], b[0]),
			Math.max(a[1], b[1]),
		]);
		const full = (liquid[1]! - foot) * scale;
		const inside = profile
			.slice(inner)
			.reverse()
			.filter(([, h]) => h < full);
		inside.push([liquid[0]! * scale, full]);
		const palm = [
			radius * (kind === "tea" ? 0.87 : 0.86),
			high * 0.61,
			0,
		] as const;
		const grip = { palm, into: [-1, 0, 0] as const };
		return {
			parts: [
				{
					name: "cup",
					stuff: style.clay,
					shape: meshOf(cup),
					washes: [
						{ stuff: style.rim, from: [0, high * 0.82], to: [0, high * 0.94] },
					],
				},
			],
			grips: { one: { ...grip, about: 2 * palm[0] }, both: alike(grip) },
			uses: { drink: { at: [0, high, 0], round: radius } },
			fills: { inside, stuff: style.liquid },
		};
	},
});
