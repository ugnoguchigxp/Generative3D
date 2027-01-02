/** What is exported is what was tried: the page of a work beside the studio's own picture, second by second. */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium, type Locator, type Page } from "@playwright/test";
import sharp from "sharp";
import { readPart } from "../../../scripts/film/json/source";
import { filmPlayPath } from "../../api/modules/works/episodes";
import { samples, type Work } from "../../shared/play";
import { repositoryRoot } from "../../shared/root";
import { expect, made, measured, test } from "./studio";

const SIZE = { width: 640, height: 360 };
/** Five times in each scene of the sample. */
const TIMES = [1.5, 5, 9.5, 14, 18.5, 23, 27, 31, 35, 39];

async function drawn(page: Page, canvas: Locator, second: Locator, t: number) {
	await second.fill(String(t));
	await expect(second).toHaveValue(String(t));
	// (Two frames later it is on the screen.)
	await page.evaluate(
		() =>
			new Promise((done) =>
				requestAnimationFrame(() => requestAnimationFrame(done)),
			),
	);
	return sharp(await canvas.screenshot())
		.removeAlpha()
		.raw()
		.toBuffer();
}
function apart(a: Buffer, b: Buffer) {
	expect(a.length).toBe(b.length);
	let sum = 0;
	let far = 0;
	for (let i = 0; i < a.length; i++) {
		const by = Math.abs(a[i]! - b[i]!);
		sum += by;
		if (by > 12) far++;
	}
	return { mean: sum / a.length, far: far / a.length };
}

const caption = (canvas: Locator) =>
	canvas.evaluate((element: HTMLCanvasElement) => {
		const { width, height } = element;
		const data = element
			.getContext("2d")!
			.getImageData(0, 0, width, height).data;
		return {
			picture: element.toDataURL(),
			visible: data.some((value, i) => i % 4 === 3 && value !== 0),
		};
	});

test("the page of a work shows the same as the studio, needs no server, and runs under its own rules", async ({
	page,
	answers,
	launchOptions,
}) => {
	test.setTimeout(120_000);
	const id = await made(page, samples[0]);
	await page.goto(`/works/${id}`);
	await expect(page.locator(".picture-place")).toHaveAttribute(
		"data-state",
		"ready",
		{ timeout: 40_000 },
	);
	await page.addStyleTag({
		content: `.picture-place { position: fixed !important; inset: 0 auto auto 0; z-index: 9; width: ${SIZE.width}px !important; border-radius: 0 !important } .picture .words { visibility: hidden }`,
	});
	const studioPicture = page.locator(".picture canvas:not(.words)");
	await expect(studioPicture).toHaveJSProperty("width", SIZE.width);
	const { scenes } = (await page.evaluate(
		async (id) => (await fetch(`/api/works/${id}/file`)).json(),
		id,
	)) as Work;
	expect(scenes).toHaveLength(2);
	const tried: {
		picture: Buffer;
		caption: Awaited<ReturnType<typeof caption>>;
	}[] = [];
	for (const t of TIMES) {
		const picture = await drawn(
			page,
			studioPicture,
			page.getByLabel("時刻（秒）"),
			t,
		);
		tried.push({
			picture,
			caption: await caption(page.locator(".picture .words")),
		});
	}
	expect(tried.some(({ caption }) => caption.visible)).toBe(true);

	// The file, opened from the disk by a browser that nobody answers.
	const file = test.info().outputPath("work.html");
	const exported = await answers(
		new URL(`/api/works/${id}/page`, page.url()),
		{},
	);
	writeFileSync(file, await exported.text());
	const alone = await chromium.launch(launchOptions);
	const other = await alone.newPage({ viewport: { width: 1280, height: 720 } });
	const asked: string[] = [];
	other.on("request", (request) => {
		if (!/^(file|data|blob):/.test(request.url())) asked.push(request.url());
	});
	await other.goto(pathToFileURL(file).href);
	await other.addStyleTag({
		content: `main { width: ${SIZE.width}px } #picture { position: fixed !important; inset: 0 auto auto 0; z-index: 9 } #picture .words { visibility: hidden }`,
	});
	await other
		.getByRole("button", { name: "止める" })
		.click({ timeout: 40_000 });
	const differences = [];
	for (const [i, t] of TIMES.entries()) {
		differences.push(
			apart(
				tried[i]!.picture,
				await drawn(
					other,
					other.locator("#picture canvas:not(.words)"),
					other.getByLabel("時刻"),
					t,
				),
			),
		);
		expect(await caption(other.locator("#picture .words"))).toEqual(
			tried[i]!.caption,
		);
	}
	await alone.close();
	expect(asked).toEqual([]);
	measured("page-beside-studio", differences);
	for (const { mean, far } of differences) {
		expect(mean).toBeLessThan(0.5);
		expect(far).toBeLessThan(0.002);
	}

	// The studio shows the same page, and it breaks none of the rules it comes with.
	await page.goto(`/works/${id}/play`);
	await expect(page.getByRole("button", { name: "止める" })).toBeVisible({
		timeout: 40_000,
	});
	await expect(page.locator("#picture p")).toHaveText(/桃が流れてきました/);
});

test("a film opens in the player of all episodes, under the rules of the studio", async ({
	page,
}) => {
	// (Their pages are made by "bun run film page", and are not in git. A tale of the same name goes before a film.)
	const works = new Map(
		[
			...new Bun.Glob("works/*/episode.{json,ts}").scanSync(repositoryRoot()),
		].map((file) => [file.split("/")[1]!, file]),
	);
	const films = await Array.fromAsync([...works.keys()].sort(), async (id) =>
		(await filmPlayPath(id)) ? [id] : [],
	);
	const [id] = films.flat();
	test.skip(!id, "no page of a film is here");
	const { episode } = await readPart<{ episode: { title: string } }>(
		join(repositoryRoot(), works.get(id!)!),
	);
	await page.goto(`/episodes/${id}`);
	const start = page.locator("#start");
	await expect(start).toBeEnabled({ timeout: 40_000 });
	await expect(page.locator("#watch-header h1")).toContainText(episode.title);
	await expect(page.getByRole("button", { name: "動画出力" })).toBeInViewport();
	await start.click();
	await expect(start).toHaveText("止める");
	await expect
		.poll(async () => Number(await page.locator("#second").inputValue()))
		.toBeGreaterThan(0.5);
	await start.click();
	await page.getByRole("link", { name: "メニューに戻る" }).click();
	await expect(page).toHaveURL(/\/theater$/);
});
