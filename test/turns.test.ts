/** How test runs share this machine (scripts/tests.ts, scripts/workshop.ts), and what a check of it counts (scripts/verify.ts). */
import { expect, test } from "bun:test";
import { rmSync } from "node:fs";
import { join } from "node:path";
import { planOf } from "../scripts/tests";
import { differing, sorted } from "../scripts/verify";
import { turn } from "../scripts/workshop";

const files = [
	...Array.from({ length: 28 }, (_, i) => `test/acting-${i}.test.ts`),
	"test/rooms.test.ts",
	"test/room-stage.test.ts",
];

test("all tests and many of them wait for their turn, a few do not", () => {
	const all = { workers: 2, waits: true };
	expect(planOf([], files)).toEqual(all);
	expect(planOf(["--shard=1/4"], files)).toEqual(all);
	expect(planOf(["-t", "rooms"], files)).toEqual(all);
	expect(planOf(["test/acting"], files)).toEqual(all);
	expect(planOf(["./test/rooms.test.ts", "-t", "a wall"], files)).toEqual({
		workers: 1,
		waits: false,
	});
	expect(planOf(["test/room"], files)).toEqual({ workers: 2, waits: false });
});

// (It is the Mac's own library that the turns are taken with.)
test.if(process.platform === "darwin")(
	"no more than so many have a place at a time, and the next gets it when one leaves",
	async () => {
		const kind = `trial-${process.pid}`;
		const leaves = [await turn(kind, 2), await turn(kind, 2)];
		const told: string[] = [];
		const third = turn(kind, 2, undefined, () => told.push("waits")).then(
			(leave) => {
				told.push("has it");
				return leave;
			},
		);
		await Bun.sleep(1000);
		expect(told).toEqual(["waits"]);
		leaves[0]!();
		(await third)();
		expect(told).toEqual(["waits", "has it"]);
		leaves[1]!();
		const places = join(
			import.meta.dirname,
			"../verification-reports/models/.turn",
		);
		for (const i of [0, 1]) rmSync(join(places, `${kind}-${i}.lock`));
	},
);

test("what is wrong in a file that is as it was pushed does not count, but where all count it does", () => {
	const lint = "src/a.ts:3:1: `debugger` statement is not allowed [Error]";
	const said = `src/b.ts\n${lint}\n\n2 problems\n`;
	const isFile = (file: string) => file.startsWith("src/");
	expect(sorted(said, new Set(["src/a.ts"]), isFile)).toEqual({
		counts: [lint],
		others: ["src/b.ts"],
	});
	expect(sorted(said, undefined, isFile)).toEqual({
		counts: ["src/b.ts", lint],
		others: [],
	});
});

test("a repository whose common rules differ is found, one without any is not", () => {
	const rules = (rule: string) =>
		`# x\n\n## 共通の決まり\n\n- ${rule}\n\n## y\n`;
	expect(
		differing(rules("one"), {
			"same/AGENTS.md": rules("one").replace("## y", "## z"),
			"last/AGENTS.md": rules("one").replace("\n## y\n", ""),
			"other/AGENTS.md": rules("two"),
			"none/CLAUDE.md": "# x\n",
		}),
	).toEqual(["other/AGENTS.md"]);
});
