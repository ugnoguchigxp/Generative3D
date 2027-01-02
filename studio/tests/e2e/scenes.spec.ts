import { expect, pictured, test } from "./studio";

test("シーン図鑑で出典の出演者を切り替え、無人の配置を開く", async ({
	page,
}) => {
	test.setTimeout(90_000);
	const assets: string[] = [];
	page.on("request", (request) => {
		const path = new URL(request.url()).pathname;
		if (/\.(glb|mp3|wav)$/.test(path)) assets.push(path);
	});
	await page.goto("/");
	await page.getByRole("link", { name: "シーン図鑑" }).click();
	await expect(page.getByRole("status")).toHaveText(/^[1-9]\d{2,}件$/);
	await page.getByRole("combobox", { name: "種類" }).selectOption("approved");
	await expect(page.getByRole("status")).toHaveText("6件");
	await expect(page.locator("iframe")).toHaveCount(0);
	expect(assets).toEqual([]);
	const field = page.getByRole("searchbox", { name: "シーンを探す" });
	await field.fill("人間のふり");
	await expect(page.getByRole("status")).toHaveText("1件");
	await page.getByRole("link", { name: /ロンドンの講堂/ }).click();
	const scene = page.frameLocator('iframe[title="出典場面の3D試写"]');
	const visible = async (id: string, who: string, role: string) => {
		await expect(page.locator(".scene-context dd").last()).toContainText(who);
		await expect(scene.locator("#start")).toBeEnabled({ timeout: 30_000 });
		await expect(scene.locator("#start")).toHaveText("再生");
		const canvas = scene.locator("#picture canvas").first();
		await expect(canvas).toBeVisible();
		expect(
			await canvas.evaluate(() => {
				const player = window.play!;
				const drawn = player.shown()!;
				return {
					scene: drawn.table.scene,
					atOpening: drawn.second === drawn.table.from,
					cast: [...drawn.scene.people.keys()],
					seats: drawn.scene.things.has("listeners"),
					hasAudio: !!player.heard,
				};
			}),
		).toEqual({
			scene: id,
			atOpening: true,
			cast: [role],
			seats: true,
			hasAudio: false,
		});
	};
	await visible("fair-play", "アラン・チューリング", "turing-34");
	const overview = scene.getByRole("button", { name: "全景", exact: true });
	await expect(overview).toHaveAttribute("aria-pressed", "true");
	await pictured(page, "scene-catalog-original");
	await overview.click();
	await expect(overview).toHaveAttribute("aria-pressed", "false");
	await page
		.getByLabel("出典", { exact: true })
		.selectOption("pretending-to-be-human#jefferson-says");
	await visible("jefferson-says", "ジェファーソン", "jefferson");
	await page.getByRole("link", { name: "テンプレート", exact: true }).click();
	const room = page.frameLocator('iframe[title="テンプレートの3D表示"]');
	await expect(room.locator("#sceneTitle")).toHaveText("ロンドンの講堂");
	await expect(room.locator("#status3d")).toBeHidden();
	await expect(room.locator("#space")).toBeVisible();
	await pictured(page, "scene-catalog-template");
	await room.getByRole("button", { name: "階段席に寄る", exact: true }).click();
	await expect(
		room.getByRole("button", { name: "階段席に寄る", exact: true }),
	).toHaveAttribute("aria-pressed", "true");
	const side = room.getByRole("button", { name: "横から", exact: true });
	await side.click();
	await expect(side).toHaveAttribute("aria-pressed", "true");
	await expect(room.locator("#status3d")).toBeHidden();
	expect(assets).toEqual(["/assets/explain/models/tierseats-nobody.glb"]);
	await page.reload();
	await expect(room.locator("#sceneTitle")).toHaveText("ロンドンの講堂");
	await expect(page.locator("iframe")).toHaveCount(1);
	await page.getByRole("link", { name: "エピソードの場面" }).click();
	await page.getByRole("combobox", { name: "作品" }).selectOption("socrates");
	await expect(page.getByRole("link", { name: /はずかしい話/ })).toBeVisible();
	await page.getByRole("link", { name: /はずかしい話/ }).click();
	await expect(scene.locator("#watch-header h1")).toHaveText("はずかしい話", {
		timeout: 20_000,
	});
});
