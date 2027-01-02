import { expect, it } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { partsPreview } from "../shared/making/parts-browser";
import { buildPartsPreview } from "./parts-preview";
import { classifyScenery, sceneryFilters } from "./parts-scenery";

it("requires the reviewed category and icon dictionaries", () => {
	const icon = 'city:"M3 21V5h10v16"';
	const label = 'city:"街・建物"';
	expect(() => sceneryFilters(label)).toThrow("部品図鑑の分類");
	expect(() => sceneryFilters(icon)).toThrow("部品図鑑の分類");
	const script = sceneryFilters(`const paths={${icon}},labels={${label}}`);
	expect(script).not.toContain("街・建物");
	for (const key of ["building", "outdoor", "fittings"])
		expect(script.split(`"${key}":`)).toHaveLength(3);
});

it("classifies props by their maker and name, preserving variants, aliases and pictures", () => {
	const cards = [
		{ id: "algorithms/house#timber", cat: "city" },
		{ id: "things/door", cat: "city" },
		{ id: "parts/steamtown/entrance", cat: "city" },
		{ id: "parts/steamtown/cafechair", cat: "city" },
		{ id: "models/steamtown/cafechair", cat: "city" },
		{ id: "parts/garden/sandals", cat: "city", alias: "履き物" },
		{ id: "parts/ringtown/lettuce", cat: "city" },
		{ id: "parts/ringtown/lantern", cat: "city" },
		{ id: "parts/medina/lantern", cat: "city" },
		{ id: "parts/unknown/entrance", cat: "city" },
		{ id: "parts/unknown/other", cat: "life" },
		{ id: "models/town/vending", cat: "city" },
		{ id: "things/lamppost", cat: "city" },
		{ id: "things/pillar", cat: "city" },
		{ id: "things/stele", cat: "city" },
		{ id: "algorithms/bridge#stone", cat: "city" },
		{ id: "algorithms/fountain#floor", cat: "city" },
		{ id: "algorithms/landmark#himeji", cat: "city" },
		{ id: "things/unclassified", cat: "city" },
	];
	const thumbs = { "chair.glb": "./1.webp" };
	const start = '<script id="payload" type="application/json">';
	const end = "</script>";
	const json = JSON.stringify({
		data: cards,
		thumbs,
		name: "</script>",
	}).replaceAll("<", "\\u003c");
	const html = classifyScenery(start + json + end, new Set(), () => "");
	expect(html.indexOf(end)).toBe(html.length - end.length);
	const result = JSON.parse(html.slice(start.length, -end.length));
	expect(result.thumbs).toEqual(thumbs);
	expect(result.name).toBe("</script>");
	expect(result.data.map((card: { id: string }) => card.id)).toEqual(
		cards.map((card) => card.id),
	);
	expect(result.data.map((card: { cat: string }) => card.cat)).toEqual([
		"building",
		"fittings",
		"fittings",
		"home",
		"home",
		"home",
		"life",
		"outdoor",
		"home",
		"misc",
		"life",
		"machine",
		"outdoor",
		"fittings",
		"outdoor",
		"city",
		"outdoor",
		"building",
		"misc",
	]);
	expect(result.data[5].alias).toContain("履き物、草履");
	expect(result.data[6].alias).toContain("レタス");
	expect(result.data[11].alias).toContain("自販機");
	expect(() => classifyScenery("<body>", new Set(), () => "")).toThrow(
		"部品図鑑のデータ",
	);
});

it("hides retired stage models and their pictures while keeping active variants", () => {
	const start = '<script id="payload" type="application/json">';
	const end = "</script>";
	const keep = "src/props/modelled/assets/chessgame-opening.glb";
	const gone = "src/props/modelled/assets/casket.glb";
	const payload = {
		data: [
			{
				id: "props/chessgame",
				cat: "stage",
				files: [{ src: keep }, { src: gone }],
			},
			{ id: "props/casket", cat: "stage", files: [{ src: gone }] },
			{
				id: "things/chest",
				cat: "home",
				note: "catalog/props/chest.md",
				other: "金の箱は props/casket",
				avoid: "props/casket",
			},
		],
		thumbs: { [keep]: "chess", [gone]: "box", "other.glb": "other" },
	};
	const html = classifyScenery(
		start + JSON.stringify(payload) + end,
		new Set([keep]),
		(path) => {
			expect(path).toBe("catalog/props/chest.md");
			return "- 向かない: 持ち運び\n- 近い物: 荷箱は `props/crate`";
		},
	);
	const result = JSON.parse(html.slice(start.length, -end.length));
	expect(result.data).toEqual([
		{ id: "props/chessgame", cat: "stage", files: [{ src: keep }] },
		{
			id: "things/chest",
			cat: "home",
			note: "catalog/props/chest.md",
			other: "荷箱は props/crate",
			avoid: "持ち運び",
		},
	]);
	expect(result.thumbs).toEqual({ [keep]: "chess", "other.glb": "other" });
});

it("has a searchable list without a preview and never serves a replacement report", async () => {
	const root = await mkdtemp(join(tmpdir(), "studio-parts-"));
	try {
		const dir = join(root, "assets/parts");
		await Bun.write(join(root, "models/things/mug.glb"), "");
		await Bun.write(join(root, "src/parts/garden/assets/sandals.glb"), "");
		await Bun.write(join(root, "models/ringtown/lettuce.glb"), "");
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
		expect(html).toContain("src/parts/garden/assets/sandals.glb　草履");
		expect(html).toContain("models/ringtown/lettuce.glb　レタス");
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
