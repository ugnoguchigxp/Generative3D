import { existsSync } from "node:fs";
import { basename, extname, join } from "node:path";
import type { Document } from "../notes/documents";

/** Independent episode models go here. A JSON loader and its GLB share one note. */
export async function requireModelNotes(root: string, work: string) {
	const folder = join(root, "works", work, "models");
	if (!existsSync(folder)) return;
	const names = new Set(
		[...new Bun.Glob("*.{json,glb}").scanSync({ cwd: folder, onlyFiles: true })]
			.sort()
			.map((file) => basename(file, extname(file))),
	);
	if (!names.size) return;

	const { fromNote } = await import("../notes/documents");
	const docs: Document[] = [];
	for (const model of names) {
		const name = `works/${work}/models/${model}`;
		const path = `catalog/${name}.md`;
		const file = Bun.file(join(root, path));
		if (!(await file.exists()))
			throw new Error(`模型の説明文がありません。${path}`);
		const markdown = await file.text();
		if (markdown.includes("〔") || !/<!-- 確かめた版 \S+ -->/.test(markdown))
			throw new Error(`模型の説明文を仕上げてください。${path}`);
		docs.push(fromNote(name, markdown));
	}

	const { indexPath } = await import("../notes/fill");
	const index = join(root, indexPath);
	// A checkout used only to rebuild episodes can have the notes without a local search index.
	if (!existsSync(index)) return;
	const { indexedNote } = await import("../notes/search");
	const { openReader, readSnapshot } = await import("../sqlite");
	using reader = openReader(index);
	const missing = readSnapshot(reader, (db) =>
		docs.find((doc) => !indexedNote(db, doc)),
	);
	if (missing)
		throw new Error(
			`模型の全文索引と埋め込みを更新してください。bun scripts/notes/register.ts ${missing.source}`,
		);
}
