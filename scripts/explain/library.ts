import type { Database } from "bun:sqlite";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";
import type { Page } from "@playwright/test";
import { openReader, readSnapshot, waitForWriter } from "../sqlite";
import { recipe, restore } from "../../src/explain/core/templates/desk";
import { check } from "../../src/explain/core/protocol";
import { parse } from "../../src/explain/core/scenario";
import { build } from "./space/desk";
import { free } from "./space/shapes";

function directory() {
	return join(
		process.env.XDG_DATA_HOME ||
			(process.platform === "darwin"
				? join(homedir(), "Library", "Application Support")
				: process.env.LOCALAPPDATA || join(homedir(), ".local", "share")),
		"eumenes",
		"explain",
	);
}
async function verified(raw: string) {
	const s = restore(raw);
	const model = await build(s.nodes, s, new AbortController().signal);
	free(model.body);
	return JSON.stringify(recipe(s));
}
// The file can already exist while the first save is still uncommitted.
function hasScenes(db: Database) {
	return db
		.query("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='scenes'")
		.get();
}
function stored(file: string, id?: number) {
	if (!existsSync(file)) return [];
	using reader = openReader(file);
	return readSnapshot(reader, (db) => {
		if (!hasScenes(db)) return [];
		return db
			.query<{ id: number; body: string }, number[]>(
				"SELECT id,body FROM scenes " +
					(id === undefined ? "ORDER BY id DESC" : "WHERE id=?"),
			)
			.all(...(id === undefined ? [] : [id]));
	});
}

export function library(folder = directory()) {
	const file = join(folder, "scenes.sqlite");
	const missing = "保存した組み合わせがありません。";
	let closed = false;
	return {
		close() {
			closed = true;
		},
		async request(raw: string, active = () => true) {
			const data = parse(raw, 7);
			const { op, id } = data;
			check(!closed && active());
			if (op === "list" && Object.keys(data).length === 1) {
				return stored(file).map(({ id, body }) => {
					try {
						restore(body);
						return { id, body };
					} catch {
						return { id };
					}
				});
			}
			check(Object.keys(data).length === 2);
			if (op === "save" && data.recipe) {
				const body = await verified(JSON.stringify(data.recipe));
				check(!closed && active());
				using writer = await waitForWriter(file, { timeout: 3000 });
				check(!closed && active());
				const { db } = writer;
				return db.transaction(() => {
					db.run(
						"CREATE TABLE IF NOT EXISTS scenes(id INTEGER PRIMARY KEY AUTOINCREMENT, body TEXT NOT NULL UNIQUE)",
					);
					db.run("INSERT OR IGNORE INTO scenes(body) VALUES(?)", [body]);
					return db
						.query<{ id: number }, [string]>(
							"SELECT id FROM scenes WHERE body=?",
						)
						.get(body)!.id;
				})();
			}
			check(typeof id === "number" && Number.isSafeInteger(id) && id > 0);
			if (op === "open") {
				const [row] = stored(file, id);
				check(row, missing);
				return verified(row.body);
			}
			check(op === "delete");
			check(existsSync(file), missing);
			using writer = await waitForWriter(file, {
				create: false,
				timeout: 3000,
			});
			check(!closed && active());
			check(hasScenes(writer.db), missing);
			check(
				writer.db.run("DELETE FROM scenes WHERE id=?", [id]).changes,
				missing,
			);
			return id;
		},
	};
}
export async function bindLibrary(page: Page, url: string, folder?: string) {
	let store: ReturnType<typeof library> | undefined;
	let epoch = 0;
	page.on("close", () => {
		epoch++;
		store?.close();
	});
	page.on("framenavigated", (f) => {
		if (f === page.mainFrame()) epoch++;
	});
	await page.exposeBinding("sceneLibrary", ({ frame }, raw: unknown) => {
		const start = epoch;
		const active = () =>
			start === epoch &&
			frame === page.mainFrame() &&
			frame.url() === url &&
			!page.isClosed();
		check(active() && typeof raw === "string");
		store ??= library(folder);
		return store.request(raw, active);
	});
}
