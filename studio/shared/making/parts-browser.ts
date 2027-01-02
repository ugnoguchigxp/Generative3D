import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { repositoryRoot } from "../root";

export const partsPreview =
	"verification-reports/parts-browser-2026-12-31/index.html";

export function stageFiles(root: string) {
	return new Set(
		new Bun.Glob("src/props/modelled/assets/*.glb").scanSync(root),
	);
}

export function partNote(root: string, path: string) {
	if (!/^catalog\/(?:[\w-]+\/)+[\w-]+\.md$/.test(path)) return "";
	const file = join(root, path);
	return existsSync(file) ? readFileSync(file, "utf8") : "";
}

// Only the reviewed copy of the standalone preview can supply executable code.
// Other reports and locally edited HTML must never run under the app's origin.
export async function partsSnapshot(root = repositoryRoot()) {
	const file = Bun.file(join(root, partsPreview));
	if (!(await file.exists())) return;
	const html = await file.text();
	if (
		Bun.SHA256.hash(html, "hex") ===
		"582b95e4f543ca6423b3fdb94bdf6c6368a918eee1c64bb4c2472d1188b73b0c"
	)
		return html;
}

/** A fresh checkout has the models and descriptions, but no local preview. */
export const partsFiles = [
	"{models,src}/**/*.glb",
	"catalog/{props,things,algorithms}/**/*.md",
];

export function partNames(root = repositoryRoot()) {
	const entries = ["src/things/*.ts", "src/algorithms/*/index.ts"]
		.flatMap((pattern) => [...new Bun.Glob(pattern).scanSync(root)])
		.map((path) => path.replace(/^src\/|(\/index)?\.ts$/g, ""));
	for (const pattern of partsFiles) {
		for (const path of new Bun.Glob(pattern).scanSync({ cwd: root })) {
			if (path.endsWith(".draft.md")) continue;
			if (path.endsWith(".md")) {
				const note = readFileSync(join(root, path), "utf8");
				const name = /^# (.+)$/m.exec(note)?.[1] ?? "";
				const aliases = /^- 別名: (.+)$/m.exec(note)?.[1] ?? "";
				entries.push(`${path}　${name}　${aliases}`);
			} else entries.push(path);
		}
	}
	return entries.sort();
}
