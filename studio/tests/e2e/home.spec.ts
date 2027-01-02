import sharp from "sharp";
import { expect, pictured, test } from "./studio";

test("the home page leads to seven tools and leaves loading to the chosen one", async ({
	page,
}) => {
	const early: string[] = [];
	page.on("request", (request) => {
		const path = new URL(request.url()).pathname;
		if (
			path.startsWith("/api/") ||
			/(profiles|scenes)\.json|\/(explain|parts)\/|\.(glb|bin)$/.test(path)
		)
			early.push(path);
	});
	await page.goto("/");
	await expect(page).toHaveTitle("Generative3D");
	const links = page
		.getByRole("navigation", { name: "機能一覧" })
		.getByRole("link");
	const cardSizes = () =>
		links.evaluateAll((cards) =>
			cards.map((card) => {
				const { width, height } = card.getBoundingClientRect();
				return `${Math.round(width)}×${Math.round(height)}`;
			}),
		);
	await expect(links).toHaveCount(7);
	await page
		.locator('a[href="/generative3d"] img')
		.evaluate((img: HTMLImageElement) => img.decode());
	await expect(page.locator('a[href="/people"] img').last()).toHaveJSProperty(
		"naturalWidth",
		640,
	);
	await expect(page.locator('a[href="/parts"] img')).toHaveJSProperty(
		"naturalWidth",
		512,
	);
	expect(early).toEqual([]);
	expect(new Set(await cardSizes()).size).toBe(1);
	await pictured(page, "studio-home");
	await page.setViewportSize({ width: 390, height: 844 });
	expect(new Set(await cardSizes()).size).toBe(1);
	await pictured(page, "studio-home-phone");
	await links
		.last()
		.evaluate((link) => link.scrollIntoView({ block: "center" }));
	await expect(links.last()).toBeInViewport({ ratio: 1 });
	expect(await page.evaluate(() => document.body.scrollWidth)).toBe(390);
	await page.keyboard.press("Tab");
	await expect(links.first()).toBeFocused();
	await page.keyboard.press("Enter");
	await expect(page).toHaveURL(/\/theater$/);
	await expect(
		page.getByRole("list", { name: "エピソード一覧" }),
	).toBeVisible();
	await page.getByRole("link", { name: "ホーム" }).click();
	await expect(links).toHaveCount(7);
	await page.goto("/#excluded");
	await expect(page).toHaveURL(/\/theater#excluded$/);
	await expect(page.locator("#excluded h3")).toBeInViewport();
});

test("parts open from home, support search and survive a reload", async ({
	page,
}) => {
	await page.goto("/");
	await page.getByRole("link", { name: "部品図鑑" }).click();
	await expect(page).toHaveURL(/\/parts$/);
	await expect(page).toHaveTitle("部品図鑑");
	const parts = page.frameLocator('iframe[title="部品の一覧と検索"]');
	await expect(parts.locator("head > title")).toHaveJSProperty(
		"textContent",
		"部品図鑑 · Generative3D",
	);
	const query = parts.getByRole("searchbox", { name: "部品を検索" });
	await query.fill("湯のみ");
	await expect(
		parts
			.getByText(/マグカップ/)
			.filter({ visible: true })
			.first(),
	).toBeVisible();
	await pictured(page, "studio-parts");
	await page.reload();
	await expect(query).toBeVisible();
	await page.getByRole("link", { name: "ホーム" }).click();
	await expect(
		page.getByRole("navigation", { name: "機能一覧" }),
	).toBeVisible();
});

test("parts in a town are searchable by what they are", async ({ page }) => {
	await page.goto("/parts");
	const parts = page.frameLocator('iframe[title="部品の一覧と検索"]');
	const query = parts.getByRole("searchbox", { name: "部品を検索" });
	await query.fill("草履");
	const filters = parts.getByRole("complementary", { name: "絞り込み" });
	if (!(await filters.count())) {
		await expect(parts.locator("li:visible")).toContainText([
			"garden/assets/sandals.glb",
		]);
		return;
	}
	const cards = parts.locator("#cards");
	await expect(cards).toContainText("parts/garden/sandals");
	const buildings = filters.getByRole("button", { name: /^建物/ });
	await buildings.click();
	await expect(cards).not.toContainText("parts/garden/sandals");
	await query.clear();
	const ids = cards.locator(".lineid");
	await expect(ids).toHaveCount(42);
	for (const id of await ids.allTextContents())
		expect(id).toMatch(
			/^algorithms\/(?:(?:house|norse-house|castle|landmark)#.+|japanese-house|station)$/,
		);
	await pictured(page, "studio-parts-buildings");
	await query.fill("カフェの椅子");
	await expect(cards).toContainText("一致する部品がありません");
	await query.fill("木組みの家");
	await expect(cards).toContainText("algorithms/house#timber");
	await query.fill("姫路城");
	await expect(cards).toContainText("algorithms/landmark#himeji");
	await buildings.click();
	for (const [term, category, id] of [
		["街灯", /^屋外設備・石碑/, "things/lamppost"],
		["柱", /^建築部材・内装/, "things/pillar"],
		["字を彫る石", /^屋外設備・石碑/, "things/stele"],
		["跳ね橋", /^街並み・橋/, "algorithms/bridge#dutch"],
	] as const) {
		await query.fill(term);
		await filters.getByRole("button", { name: category }).click();
		await expect(cards).toContainText(id);
		await expect(cards).not.toContainText("algorithms/house#");
	}
	await filters.getByRole("button", { name: /^街並み・橋/ }).click();
	await query.fill("建物 レタス");
	await expect(cards).toContainText("一致する部品がありません");
	await query.fill("レタス");
	await filters.getByRole("button", { name: /^動物・植物/ }).click();
	await expect(cards).toContainText("parts/ringtown/lettuce");
	await expect(cards).toContainText("models/ringtown/lettuce");
});

test("the explanation handles a question, its model and the two layouts", async ({
	page,
}) => {
	await page.goto("/");
	await page.getByRole("link", { name: "chat" }).click();
	await expect(page).toHaveURL(/\/generative3d$/);
	await page.getByRole("link", { name: "仕組みの実験" }).click();
	await expect(page).toHaveURL(/\/generative3d\/lessons$/);
	await expect(page).toHaveTitle("chat");
	await expect(
		page.getByRole("heading", { name: "仕組みの実験" }),
	).toBeVisible();
	const lesson = page.frameLocator('iframe[title="chat 単体版"]');
	await expect(lesson.locator("#explore")).toHaveText("chat");
	await lesson.locator("textarea").fill("12枚と24枚の歯車の回転比は？");
	await lesson.locator("#send").click();
	await expect(lesson.locator("#readings")).toContainText("-0.5");
	await lesson.locator("#actions button").filter({ hasText: "歯車対" }).click();
	await expect(lesson.locator("#space")).toBeVisible();
	await lesson.getByRole("button", { name: "Canvas" }).click();
	await expect(lesson.locator("body")).toHaveClass(/canvas/);
	await pictured(page, "studio-explain");
	await lesson.locator("#tools").click();
	await lesson.locator('[data-template="syracuse-hall@1"]').click();
	await expect(lesson.locator("#sceneTitle")).toHaveText("シラクサの王の間");
	await expect(lesson.locator("#status3d")).toBeHidden();
	await expect(lesson.locator("#space")).toBeVisible();
	await page.getByRole("link", { name: "ホーム" }).click();
	await expect(page.locator("iframe")).toHaveCount(0);
	await expect(page).toHaveTitle("Generative3D");
});

test("a profile includes the pictured person, dates and sources", async ({
	page,
}) => {
	await page.goto("/people");
	const search = page.getByRole("searchbox");
	await expect(search).toBeVisible({ timeout: 15000 });
	await search.fill("Archimedes of Syracuse");
	const entry = page.getByRole("article");
	await expect(entry).toHaveAccessibleName("アルキメデス");
	await expect(entry).toContainText("紀元前287年生");
	await expect(entry).toContainText("想像による姿");
	await expect(entry.getByRole("link").first()).toHaveAttribute(
		"href",
		/^https:\/\/www.wikidata.org/,
	);
	const picture = entry.locator("canvas");
	await expect(picture).toBeVisible({ timeout: 15000 });
	expect(
		(await sharp(await picture.screenshot()).stats()).channels[0]!.stdev,
	).toBeGreaterThan(10);
	await pictured(page, "studio-people");
	await page.setViewportSize({ width: 390, height: 844 });
	await pictured(page, "studio-people-phone");
	expect(await page.evaluate(() => document.body.scrollWidth)).toBe(390);
	await search.fill("見つからない名前です");
	await expect(entry).toHaveCount(0);
	await expect(page.getByText(/該当する人物/)).toBeVisible();
	await search.fill("浮力");
	await page.getByRole("button", { name: /アルキメデス/ }).click();
	await expect(entry).toHaveAccessibleName("アルキメデス");
	await page.getByRole("link", { name: "ホーム" }).click();
	await expect(
		page.getByRole("heading", { name: "Generative3D" }),
	).toBeVisible();
});

test("finds nine painters by name, studio clothes and portrait details", async ({
	page,
}) => {
	await page.goto("/people");
	const search = page.getByRole("searchbox");
	await expect(search).toBeVisible({ timeout: 15000 });
	await search.fill("印象派の画家");
	const entries = page.locator(".people-list button");
	const painters = [
		"ゴッホ",
		"モネ",
		"マネ",
		"モリゾ",
		"カサット",
		"ルノワール",
		"ドガ",
		"ピサロ",
		"セザンヌ",
	];
	await expect(entries).toHaveCount(painters.length);
	for (const name of painters)
		await expect(
			entries.locator("strong").filter({ hasText: name }),
		).toHaveCount(1);
	const heading = page.getByRole("article").getByRole("heading", { level: 2 });
	const outfits = page.getByRole("combobox", { name: "衣装" });
	for (const name of painters) {
		await search.fill(name);
		await expect(heading).toContainText(name);
		await expect(outfits.locator("option")).toHaveCount(4);
	}
	for (const [term, name] of [
		["ひまわり 麦わら帽子", "ゴッホ"],
		["印象派 ベレー帽", "モネ"],
		["シルクハット 草上の昼食", "マネ"],
		["印象派 スミレ", "モリゾ"],
		["印象派 白ひげ", "ピサロ"],
		["後期印象派 黒ひげ", "セザンヌ"],
	] as const) {
		await search.fill(term);
		await expect(entries).toHaveCount(1);
		await expect(heading).toContainText(name);
	}
	await search.fill("印象派のアトリエの仕事着");
	await expect(entries).toHaveCount(painters.length);
	await entries.filter({ hasText: "クロード・モネ" }).click();
	await outfits.selectOption({ index: 2 });
	await expect(outfits).toHaveValue(/アトリエ/);
	await expect(heading).toHaveText("クロード・モネ");
	await expect(page.getByRole("article").locator("canvas")).toBeVisible();
});

test("compares faces on the same model and pauses a motion clip", async ({
	page,
}) => {
	await page.route("**/assets/profiles.json", (route) =>
		route.fulfill({
			json: [
				{
					id: "sample",
					names: ["見本"],
					line: "表情と動き",
					face: "imagined",
					portrait: { seed: 34 },
				},
			],
		}),
	);
	await page.goto("/people");
	const picture = page.getByRole("article").locator("canvas");
	const choose = (name: string, value: string) =>
		page.getByRole("combobox", { name }).selectOption(value);
	await expect(picture).toBeVisible({ timeout: 15000 });
	await choose("表示範囲", "face");
	await choose("表情", "ふつう");
	const before = await picture.screenshot();
	await choose("表情", "笑う");
	await expect
		.poll(async () => before.equals(await picture.screenshot()))
		.toBe(false);
	await choose("動き", "nod");
	await page.getByRole("button", { name: "再生" }).click();
	const first = await picture.screenshot();
	await expect
		.poll(async () => first.equals(await picture.screenshot()))
		.toBe(false);
	await page.getByRole("button", { name: "一時停止" }).click();
	const paused = await picture.screenshot();
	expect(paused.equals(await picture.screenshot())).toBe(true);
	await pictured(page, "studio-expression");
	await page.getByRole("button", { name: "元に戻す" }).click();
	await expect(page.getByRole("combobox", { name: "表情" })).toHaveValue(
		"original",
	);
	await expect(picture).toHaveCount(1);
});

test("switches through all five live views and releases the canvas on leaving", async ({
	page,
}) => {
	test.setTimeout(110000);
	await page.goto("/backdrops");
	const preview = page.getByRole("region", { name: "背景プレビュー" });
	for (const theme of ["宇宙旅行", "車窓", "海中探索", "散歩", "飛行"]) {
		await page.getByRole("button", { name: theme }).click();
		await expect(preview.getByRole("heading")).toHaveText(theme);
		const canvas = preview.locator("canvas");
		await expect(canvas).toHaveCount(1);
		await expect
			.poll(() => canvas.evaluate((c: HTMLCanvasElement) => c.width), {
				timeout: 15000,
			})
			.toBeGreaterThan(320);
		await expect(canvas).toHaveCSS("opacity", "1", { timeout: 20000 });
		// Look at the drawing itself. The sample below it must not make this pass.
		await preview
			.locator("img")
			.evaluate((image) => image.setAttribute("hidden", ""));
		await expect
			.poll(
				async () =>
					(await sharp(await canvas.screenshot()).stats()).channels[0]!.stdev,
				{ timeout: 15000 },
			)
			.toBeGreaterThan(2);
		await preview.getByRole("button", { name: "一時停止" }).click();
		await expect(preview.getByRole("button", { name: "再生" })).toBeVisible();
		await expect(preview).toBeInViewport({ ratio: 1 });
		await pictured(page, "studio-" + theme);
		const choose = (name: string, value: string) =>
			page.getByRole("combobox", { name }).selectOption(value);
		const before = await canvas.screenshot();
		if (theme === "宇宙旅行") await choose("シェーダー", "manga");
		if (theme === "車窓") await choose("時刻", "midnight");
		if (theme === "海中探索") await choose("水の透明度", "murky");
		if (theme === "散歩") await choose("天候", "rain");
		if (theme === "飛行") await choose("時刻", "sunset");
		await expect
			.poll(async () => before.equals(await canvas.screenshot()), {
				timeout: 10000,
			})
			.toBe(false);
		if (theme === "散歩") {
			await choose("ロケーション", "steampunk");
			await choose("地形", "quai");
			await expect(canvas).toHaveCSS("opacity", "1", { timeout: 20000 });
			await expect(preview.getByRole("button", { name: "再生" })).toBeVisible();
			await page.setViewportSize({ width: 390, height: 844 });
			expect(await page.evaluate(() => document.body.scrollWidth)).toBe(390);
			await pictured(page, "studio-walk-phone");
			await page.setViewportSize({ width: 1280, height: 720 });
		}
		await preview.getByRole("button", { name: "再生" }).click();
	}
	await page.getByRole("link", { name: "ホーム" }).click();
	await expect(page.locator("canvas")).toHaveCount(0);
});

test("walks through towns draw distinct streets while paused and move on resuming", async ({
	page,
}) => {
	test.setTimeout(100000);
	await page.emulateMedia({ reducedMotion: "reduce" });
	await page.goto("/backdrops");
	await page.getByRole("button", { name: "散歩", exact: true }).click();
	const preview = page.getByRole("region", { name: "背景プレビュー" });
	const canvas = preview.locator("canvas");
	const choice = (name: string) => page.getByRole("combobox", { name });
	await expect(canvas).toHaveCSS("opacity", "1", { timeout: 20000 });
	await preview
		.locator("img")
		.evaluate((image) => image.setAttribute("hidden", ""));
	let last = await canvas.screenshot();
	for (const [land, label, area] of [
		["江戸", "道順", "井戸への寄り道"],
		["サイバーパンク", "地形", "夜市"],
		["スチームパンク", "地形", "運河岸"],
	] as const) {
		await choice("ロケーション").selectOption({ label: land });
		await choice(label).selectOption({ label: area });
		await expect(canvas).toHaveCSS("opacity", "1", { timeout: 20000 });
		await expect
			.poll(async () => last.equals(await canvas.screenshot()), {
				timeout: 15000,
			})
			.toBe(false);
		await expect(canvas).toHaveCSS("opacity", "1", { timeout: 20000 });
		last = await canvas.screenshot();
		expect((await sharp(last).stats()).channels[0]!.stdev).toBeGreaterThan(10);
		await pictured(page, "studio-walk-" + (await choice(label).inputValue()));
	}
	await preview.getByRole("button", { name: "再生" }).click();
	await expect
		.poll(async () => last.equals(await canvas.screenshot()))
		.toBe(false);
});
