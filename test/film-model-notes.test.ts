import { expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { requireModelNotes } from "../scripts/film/model-notes";
import { fromNote } from "../scripts/notes/documents";
import { indexPath } from "../scripts/notes/fill";
import { indexText } from "../scripts/notes/search";
import { openWriter } from "../scripts/sqlite";

test("an episode with new models needs a finished catalog note for each", async () => {
	const root = await mkdtemp(join(tmpdir(), "film-model-notes-"));
	const note = "catalog/works/film/models/analyzer";
	try {
		await requireModelNotes(root, "film");
		await Bun.write(join(root, "works/film/models/analyzer.json"), "{}");
		await Bun.write(join(root, "works/film/models/analyzer.glb"), "binary");
		await Bun.write(join(root, `${note}.draft.md`), "draft");
		await expect(requireModelNotes(root, "film")).rejects.toThrow(`${note}.md`);

		const path = join(root, `${note}.md`);
		await Bun.write(path, "# 偏光筒\n\n〔見た目〕\n");
		await expect(requireModelNotes(root, "film")).rejects.toThrow("仕上げて");
		const markdown =
			"# 偏光筒\n\n黒い筒。\n\n- 別名: 検光器\n- 向く: 光を調べる場面。\n\n<!-- 確かめた版 abcdef -->\n";
		await Bun.write(path, markdown);
		await requireModelNotes(root, "film");

		const doc = fromNote("works/film/models/analyzer", markdown);
		using writer = openWriter(join(root, indexPath));
		indexText(writer.db, [doc]);
		await expect(requireModelNotes(root, "film")).rejects.toThrow("埋め込み");
		writer.db.run("INSERT INTO vectors VALUES (?,?,?)", [
			doc.passages[0]!,
			"test space",
			new Uint8Array([0, 0, 128, 63]),
		]);
		await requireModelNotes(root, "film");
		await Bun.write(path, markdown.replace("黒い筒", "青い筒"));
		await expect(requireModelNotes(root, "film")).rejects.toThrow("全文索引");
	} finally {
		await rm(root, { force: true, recursive: true });
	}
});
