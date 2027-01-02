/**
 * The castles that are least alike, on one picture, and what they were made from: bun scripts/castles/list.ts [how many]
 * They are picked out of a hundred and more whose values chance has chosen.
 */
import { join } from "node:path";
import {
	castle,
	type CastleValues,
	castleValues,
} from "../../src/algorithms/castle";
import { randomOf } from "../../src/algorithms/random";
import { pictures } from "./look";

const OUT = join(import.meta.dir, "../../verification-reports/castles");
const wanted = Number(process.argv[2] ?? 24);
const own = Array.from({ length: wanted * 5 }, (_, seed) => {
	const r = randomOf(seed, 2026);
	const one = <T>(of: readonly T[]) => of[Math.floor(r() * of.length)]!;
	const asked = {
		land: one(castleValues.land.of),
		age: one(castleValues.age.of),
		region: one(castleValues.region.of),
		rank: one(castleValues.rank.of),
		added: r() < 0.3 ? one(castleValues.added.of) : "none",
		state: r() < 0.2 ? one(castleValues.state.of) : "used",
	} satisfies Partial<CastleValues>;
	const { values, features, faults } = castle(asked, seed);
	if (faults.length)
		throw new Error(`${JSON.stringify(values)} ${seed}: ${faults.join("; ")}`);
	return { values, seed, features };
});
const keys = Object.keys(
	own[0]!.features,
) as (keyof (typeof own)[number]["features"])[];
const spread = Object.fromEntries(
	keys.map((k) => {
		const mean = own.reduce((s, c) => s + c.features[k], 0) / own.length;
		return [
			k,
			Math.sqrt(
				own.reduce((s, c) => s + (c.features[k] - mean) ** 2, 0) / own.length,
			) || 1,
		];
	}),
);
type One = (typeof own)[number];
/** What is measured on the plan, and as much again for what one sees at once: the land, the age, the region. */
const apart = (a: One, b: One) =>
	Math.sqrt(
		keys.reduce(
			(s, k) => s + ((a.features[k] - b.features[k]) / spread[k]!) ** 2,
			0,
		) /
			keys.length +
			(["land", "age", "region"] as const).reduce(
				(s, k) => s + Number(a.values[k] !== b.values[k]),
				0,
			) /
				3,
	);
const picked = [own[0]!];
while (picked.length < wanted) {
	const least = (c: One) => Math.min(...picked.map((p) => apart(p, c)));
	picked.push(own.reduce((best, c) => (least(c) > least(best) ? c : best)));
}
const to = join(OUT, "list.webp");
await pictures(
	to,
	6,
	picked.map(({ values, seed }) => ({
		values,
		seed,
		view: "air",
		hour: "day" as const,
	})),
	[480, 320],
);
await Bun.write(join(OUT, "list.json"), JSON.stringify(picked, null, "\t"));
const pairs = picked.flatMap((a, i) =>
	picked.slice(i + 1).map((b) => apart(a, b)),
);
console.log(to, "nearest two:", Math.min(...pairs).toFixed(2));
