import { expect, it } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { partsPreview } from "../shared/making/parts-browser";
import { buildPartsPreview } from "./parts-preview";

it("has a searchable list without a preview and never serves a replacement report", async () => {
	const root = await mkdtemp(join(tmpdir(), "studio-parts-"));
	try {
		const dir = join(root, "assets/parts");
		await Bun.write(join(root, "models/things/mug.glb"), "");
		await Bun.write(join(root, "src/things/mug.ts"), "");
		await Bun.write(join(root, "src/algorithms/bridge/index.ts"), "");
		await Bun.write(
			join(root, "catalog/props/mug.md"),
			"# マグカップ\n- 別名: 湯のみ、<cup>",
		);
		await Bun.write(join(root, "catalog/props/unready.draft.md"), "# 下書き");
		await buildPartsPreview(root, root);
		const index = Bun.file(join(dir, "index.html"));
		const html = await index.text();
		expect(html).toContain("<title>部品図鑑 · Generative3D</title>");
		expect(html).toContain("models/things/mug.glb");
		expect(html).toContain("<li>things/mug</li>");
		expect(html).toContain("<li>algorithms/bridge</li>");
		expect(html).toContain("湯のみ、&lt;cup&gt;");
		expect(html).not.toContain("unready");
		await Bun.write(join(root, partsPreview), "<script>other()</script>");
		await buildPartsPreview(root, root);
		expect(await index.text()).toBe(html);
		expect(await Bun.file(join(dir, "page.js")).text()).not.toContain(
			"other()",
		);
	} finally {
		await rm(root, { recursive: true, force: true });
	}
});
