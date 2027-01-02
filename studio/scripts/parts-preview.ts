import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
	partNames,
	partNote,
	partsSnapshot,
	stageFiles,
} from "../shared/making/parts-browser";
import { repositoryRoot } from "../shared/root";
import {
	classifyScenery,
	sceneryFilters,
	withSceneryNames,
} from "./parts-scenery";

/** Keep the standalone page's styles separate and the studio's script policy intact. */
export async function buildPartsPreview(
	outdir: string,
	root = repositoryRoot(),
) {
	const dir = join(outdir, "assets/parts");
	await mkdir(dir, { recursive: true });
	const page = await partsSnapshot(root);
	const index = join(dir, "index.html");
	const script = join(dir, "page.js");
	if (!page) {
		const list = partNames(root)
			.map(withSceneryNames)
			.map((name) => `<li>${Bun.escapeHTML(name)}</li>`)
			.join("");
		await writeFile(
			script,
			`
			const query = document.querySelector("input");
			const items = Array.from(document.querySelectorAll("li"));
			query.oninput = () => {
				const words = query.value.normalize("NFKC").toLowerCase().trim().split(/\\s+/);
				for (const item of items) {
					const name = item.textContent.normalize("NFKC").toLowerCase();
					item.hidden = !words.every(word => name.includes(word));
				}
				document.querySelector("output").textContent = items.filter(item => !item.hidden).length + " 件";
			};
			query.oninput();
		`,
		);
		await writeFile(
			index,
			`<!doctype html><html lang="ja"><meta charset="utf-8">
			<title>部品図鑑 · Generative3D</title><style>
			body{margin:auto;padding:0 1rem;max-width:60rem;background:#17191c;color:#eee;font:16px/1.6 system-ui;overflow-wrap:anywhere}
			header{position:sticky;top:0;padding:1rem 0;background:#17191c}input{font:inherit;width:72%;padding:.4em}
			ul{list-style:none;padding:0}li{padding:.6em 0;border-top:1px solid #454545}
			</style><header><input type="search" aria-label="部品を検索" placeholder="部品名、別名、ファイル名で検索"> <output></output></header>
			見本のない環境では、部品の登録名、GLB、説明文を一覧で検索できます。
			<ul>${list}</ul><script src="./page.js"></script></html>`,
		);
		return;
	}

	// Split out the pictures so the browser only requests the visible cards.
	const start = page.indexOf("<script>");
	const end = page.lastIndexOf("</script>");
	await writeFile(
		script,
		sceneryFilters(page.slice(start + "<script>".length, end)),
	);
	const pictures: Buffer[] = [];
	const html = classifyScenery(page.slice(0, start), stageFiles(root), (path) =>
		partNote(root, path),
	).replace(
		/data:image\/webp;base64,([A-Za-z0-9+/=]+)/g,
		(_, data: string) => `./${pictures.push(Buffer.from(data, "base64"))}.webp`,
	);
	for (const [i, image] of pictures.entries())
		await writeFile(join(dir, `${i + 1}.webp`), image);
	await writeFile(index, html + '<script src="./page.js">' + page.slice(end));
}
