import { expect, test } from "bun:test";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openWriter } from "../shared/making/sqlite";
import { savedWorks } from "./unused-props";

test("checks every retained version without creating a missing database", () => {
	const folder = mkdtempSync(join(tmpdir(), "studio-props-"));
	const file = join(folder, "test.db");
	try {
		expect(savedWorks(file)).toBeUndefined();
		expect(existsSync(file)).toBe(false);
		using writer = openWriter(file);
		writer.db.run(
			"CREATE TABLE versions (id INTEGER PRIMARY KEY, work TEXT NOT NULL)",
		);
		const work = { props: [{ prop: "oldbook" }] };
		writer.db.run("INSERT INTO versions VALUES (1, ?), (2, '{}')", [
			JSON.stringify(work),
		]);
		expect(savedWorks(file)).toEqual([
			{ source: "Studio #1", work },
			{ source: "Studio #2", work: {} },
		]);
	} finally {
		rmSync(folder, { recursive: true, force: true });
	}
});
