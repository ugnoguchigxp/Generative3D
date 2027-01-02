import { expect, test } from "bun:test";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { repositoryRoot } from "../scripts/root";
import { save } from "../scripts/film/regression/runner";
import { failures } from "../scripts/film/regression/hands";
import { measured, pairs, type HandSample } from "./acting-two.fixture";
test("木箱を渡して開く。1/24秒ごとに左右の手のずれと手首の跳びを時刻まで記録", () => {
	const rows: HandSample[] = [];
	const events = [
		{ do: "pickUp", who: "one", what: "chest" },
		{ do: "give", who: "one", what: "chest", to: "two" },
		{ do: "putDown", who: "two", what: "chest" },
		{ do: "open", who: "two", what: "chest" },
	];
	const worst = measured(
		pairs[0]!,
		events,
		{ one: "here", two: "beside", chest: "here" },
		false,
		(s) => rows.push(s),
	);

	expect(worst.swap).toBeLessThan(0.01);
	for (const metric of ["wrist", "palm"] as const)
		expect(
			Math.max(...rows.filter((s) => s.metric === metric).map((s) => s.metres)),
		).toBe(worst[metric]);
	const point = rows.find((s) => s.action === "give" && s.metric === "wrist")!;
	const bad = { ...point, metres: point.metres + 0.05 };
	expect(failures(rows.map((s) => (s === point ? bad : s)))).toContainEqual(
		bad,
	);
	expect(rows.some((s) => s.action === "open" && s.metric === "palm")).toBe(
		true,
	);
	const misses = failures(rows);
	const dir = join(repositoryRoot(), "verification-reports/film-regression");
	mkdirSync(dir, { recursive: true });
	save(join(dir, "hands-" + process.pid + ".json"), {
		worst,
		observations: rows.length,
		misses,
		stepSeconds: 1 / 24,
	});
	expect(misses).toEqual([]);
});
