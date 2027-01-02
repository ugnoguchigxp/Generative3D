/** Ownership and snapshot cases adapted from Eumenes 256626d1,
 * api/infrastructure/sqlite/{owner,snapshot}.test.ts (MIT, see LICENSE). */
import { expect, test } from "bun:test";
import {
	existsSync,
	linkSync,
	mkdirSync,
	mkdtempSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { join } from "node:path";
import {
	openReader,
	openWriter,
	readSnapshot,
	waitForWriter,
	WriterOwnedError,
} from "../scripts/sqlite";
import { flockLibraryPath } from "../scripts/sqlite/flock";

function database() {
	const parent = "verification-reports/sqlite-writer-2026-12-31";
	mkdirSync(parent, { recursive: true });
	return join(mkdtempSync(join(parent, "db-")), "one.sqlite");
}

test("one process owns a file through aliases, until it dies", async () => {
	const file = database();
	const worker = Bun.spawn(
		[
			process.execPath,
			"--no-env-file",
			"-e",
			`
		import { openWriter } from "./scripts/sqlite";
		const writer = openWriter(${JSON.stringify(file)});
		writer.db.run("CREATE TABLE items(value TEXT); INSERT INTO items VALUES ('a')");
		console.log("READY");
		setInterval(() => {}, 1000);
	`,
		],
		{ stdout: "pipe", stderr: "pipe", timeout: 15000 },
	);
	try {
		const first = await worker.stdout.getReader().read();
		expect(new TextDecoder().decode(first.value)).toContain("READY");
		expect(() => openWriter(file)).toThrow(WriterOwnedError);
		const alias = file + ".alias";
		symlinkSync("one.sqlite", alias);
		expect(() => openWriter(alias)).toThrow(WriterOwnedError);
		using reader = openReader(alias);
		expect(reader.query("SELECT value FROM items").get()).toEqual({
			value: "a",
		});
		expect(() => reader.run("DELETE FROM items")).toThrow();
		using other = openWriter(file + ".other");
		expect(other.db.inTransaction).toBe(false);
	} finally {
		worker.kill("SIGKILL");
		await worker.exited;
	}
	using reopened = openWriter(file);
	expect(reopened.db.query("SELECT value FROM items").get()).toEqual({
		value: "a",
	});
});

test("acquisition errors release the lock and missing or aliased files stay safe", () => {
	expect(flockLibraryPath("darwin")).toBe("/usr/lib/libSystem.B.dylib");
	expect(flockLibraryPath("linux")).toBe("libc.so.6");
	expect(flockLibraryPath("win32")).toBeNull();
	const file = database();
	expect(() => openReader(file)).toThrow();
	expect(() => openWriter(file, false)).toThrow();
	expect(existsSync(file)).toBe(false);
	expect(existsSync(file + ".owner.lock")).toBe(false);
	symlinkSync("nowhere", file + ".broken");
	expect(() => openWriter(file + ".broken")).toThrow();
	writeFileSync(file, "not a database");
	expect(() => openWriter(file)).toThrow();
	writeFileSync(file, "");
	const writer = openWriter(file);
	writer.close();
	writer.close();
	linkSync(file, file + ".hard");
	expect(() => openWriter(file + ".hard")).toThrow("ハードリンク");
});

test("only waiting writers retry, without holding up the owner", async () => {
	const file = database();
	using owner = openWriter(file);
	await expect(waitForWriter(file, { timeout: 0 })).rejects.toBeInstanceOf(
		WriterOwnedError,
	);
	let waits = 0;
	const next = waitForWriter(file, { timeout: 2000, waiting: () => waits++ });
	owner.close();
	using writer = await next;
	expect(waits).toBe(1);
	expect(() => openWriter(file)).toThrow(WriterOwnedError);
	expect(writer.db.inTransaction).toBe(false);
});

test("a readonly snapshot spans a concurrent commit and rejects asynchronous callbacks", () => {
	const file = database();
	using writer = openWriter(file);
	writer.db.run(
		"CREATE TABLE items(value TEXT); INSERT INTO items VALUES ('a')",
	);
	using reader = openReader(file);
	const values = () =>
		reader.query("SELECT value FROM items ORDER BY rowid").values();
	readSnapshot(reader, (db) => {
		expect(db.inTransaction).toBe(true);
		expect(values()).toEqual([["a"]]);
		writer.db.run("INSERT INTO items VALUES ('b')");
		expect(values()).toEqual([["a"]]);
	});
	expect(values()).toEqual([["a"], ["b"]]);
	expect(() =>
		readSnapshot(reader, (db) => db.run("DELETE FROM items")),
	).toThrow();
	expect(() =>
		// @ts-expect-error snapshots cannot cross an await
		readSnapshot(reader, async () => values()),
	).toThrow("async_snapshot_callback");
	expect(reader.inTransaction).toBe(false);
});
