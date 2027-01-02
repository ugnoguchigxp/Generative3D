import { expect, test } from "./studio";
import { episodeMenu } from "../../api/modules/works/episodes";

test("it opens in Japanese, and its API answers", async ({ page, wrong }) => {
	const early: string[] = [];
	page.on("request", (request) => {
		const path = new URL(request.url()).pathname;
		if (/^\/assets\/(editor-view|host|people)-|\.(bin|map)$/.test(path))
			early.push(path);
	});
	await page.goto("/theater");
	await expect(page).toHaveTitle("シアター");
	await expect(page.locator("html")).toHaveAttribute("lang", "ja");
	await expect(page.locator(".episode-cards a").first()).toBeVisible();
	await expect(page.getByRole("heading")).toHaveText([
		"シアター",
		"エピソード",
		"選外一覧",
	]);
	expect(early).toEqual([]);
	const answers = await page.evaluate(() =>
		Promise.all(
			[
				fetch("/api/health"),
				// The app sees where it comes from: it is not taken for another site's.
				fetch("/api/none", { method: "POST", body: "text" }),
			].map(async (asked) => (await asked).status),
		),
	);
	expect(answers).toEqual([200, 404]);
	expect(wrong.splice(0)).toEqual([expect.stringContaining("404")]);
});

test("the phone menu numbers episodes in viewing order and skips the empty revision section", async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 750 });
	await page.goto("/theater");
	const nav = page.getByRole("navigation", { name: "掲載区分" });
	const main = page.getByRole("list", { name: "エピソード一覧" });
	// A film is listed only where its page with sound has been made.
	const menu = await episodeMenu();
	const numbered = menu.episodes.filter(
		({ id }) => !menu.excluded.includes(id),
	);
	await expect(main.locator(".episode-number")).toHaveText(
		numbered.map((_, index) => `${index + 1}.`),
	);
	expect(
		await main
			.locator("a")
			.evaluateAll((links) => links.map((link) => link.getAttribute("href"))),
	).toEqual(numbered.map(({ id }) => `/episodes/${id}`));
	await expect(main.locator("a").first()).toHaveAttribute(
		"href",
		"/episodes/clever-hans",
	);
	await expect(nav.getByRole("link", { name: /改稿/ })).toHaveCount(0);
	await expect(page.getByRole("region", { name: "改稿" })).toHaveCount(0);
	const listed = menu.excluded.filter((id) =>
		menu.episodes.some((episode) => episode.id === id),
	);
	const count = listed.length;
	await nav.getByRole("link", { name: `選外一覧 ${count}` }).click();
	const excluded = page.getByRole("region", { name: "選外一覧" });
	await expect(excluded.getByRole("heading")).toBeInViewport();
	await expect(excluded.getByRole("link")).toHaveCount(count);
	await expect(excluded.locator(".episode-number")).toHaveCount(0);
	for (const id of menu.excluded) {
		const selector = `a[href="/episodes/${id}"]`;
		await expect(main.locator(selector)).toHaveCount(0);
		await expect(excluded.locator(selector)).toHaveCount(
			listed.includes(id) ? 1 : 0,
		);
	}
	await expect(
		excluded.getByRole("link", { name: /花嫁トール/ }),
	).toHaveAttribute("href", "/episodes/thor-the-bride");
	await nav.getByRole("link", { name: /エピソード一覧/ }).click();
	await expect(main.locator("a").first()).toBeInViewport();
});

test("the menu opens players first, and an episode is played as it was changed", async ({
	page,
}) => {
	test.setTimeout(100_000);
	await page.goto("/theater");
	const title = "夕日と、回る磁石（ニコラ・テスラ）";
	const list = page.getByRole("region", { name: "エピソード" });
	expect(
		(await list.locator(".episode-hero").boundingBox())?.height,
	).toBeLessThanOrEqual(96);
	const episode = list.getByRole("link", { name: title });
	await episode.scrollIntoViewIfNeeded();
	await expect(episode.locator("img")).toHaveJSProperty("naturalWidth", 640);
	await episode.click();
	await expect(page).toHaveURL(/\/episodes\/tesla-at-sunset$/);
	await expect(page.getByRole("heading", { name: title })).toBeVisible();
	const editor = page.getByRole("link", { name: "編集画面に戻る" });
	await editor.click();
	const heading = page.getByRole("textbox", { name: "作品の題" });
	// The first visit creates the draft and loads the editor and its stage.
	await expect(heading).toHaveValue(title, { timeout: 15_000 });
	await expect(page).toHaveURL(/\/works\/w[a-z2-9]{8}$/);
	const address = new URL(page.url()).pathname;
	const player = `${address}/play`;
	const savedTitle = `${title}（試写）`;
	await heading.fill(savedTitle);
	await page.getByRole("link", { name: "見る", exact: true }).click();
	await expect(page).toHaveURL(new RegExp(`${player}$`));
	await expect(page.getByRole("heading", { name: savedTitle })).toBeVisible();
	const play = page.getByRole("button", { name: "再生", exact: true });
	await expect(play).toBeEnabled({ timeout: 40_000 });
	await play.click();
	await expect(page.getByRole("button", { name: "止める" })).toBeVisible();
	await editor.click();
	await expect(heading).toHaveValue(savedTitle);
	await page.getByRole("link", { name: "エピソード一覧", exact: true }).click();
	await expect(list).toBeVisible();
	await episode.click();
	await expect(page).toHaveURL(/\/episodes\/tesla-at-sunset$/);
	await expect(page.getByRole("heading", { name: savedTitle })).toBeVisible();
	await editor.click();
	await expect(page).toHaveURL(new RegExp(`${address}$`));
	await page.goBack();
	await expect(page.getByRole("heading", { name: savedTitle })).toBeVisible();

	const back = page.getByRole("link", { name: "メニューに戻る" });
	await page.setViewportSize({ width: 390, height: 750 });
	await expect(back).toBeInViewport();
	await back.click();
	await expect(list).toBeVisible();
	await episode.scrollIntoViewIfNeeded();
	await expect(episode.locator("img")).toHaveJSProperty("naturalWidth", 640);
});
