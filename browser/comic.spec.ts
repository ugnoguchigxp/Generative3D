import { expect, test } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type {} from "./comic-page";

test.use({ launchOptions: { args: ["--mute-audio"] } });
test("comic overlays leave protected pixels intact, restore Canvas and seek exactly", async ({
	page,
}, info) => {
	test.setTimeout(120000);
	const outdir = info.outputPath("page");
	// (The sample is in JSON, which only this builder turns into a program.)
	execFileSync("bun", [
		"-e",
		`import { buildWithNeighbours } from "./scripts/film/neighbours";
		await buildWithNeighbours({
			entrypoints: ["browser/comic-page.ts"],
			target: "browser",
			outdir: ${JSON.stringify(outdir)},
		});`,
	]);
	const js = readFileSync(join(outdir, "comic-page.js"), "utf8");
	await page.addScriptTag({ content: js });
	const protectedArea = await page.evaluate(() =>
		window.comicChecks.protection(),
	);
	expect(protectedArea).toMatchObject({
		blocked: 0,
		issues: [],
		x: 30,
		y: 15,
		style: "#a34578",
		alpha: 0.75,
	});
	expect(protectedArea.marked).toBeGreaterThan(1000);
	for (const width of [480, 960, 1920]) {
		const result = await page.evaluate(
			(w) => window.comicChecks.replay(w),
			width,
		);
		expect(result).toEqual({
			issues: 0,
			caption: 0,
			active: 26,
			changed: 9,
			mismatch: 0,
		});
	}
	const results = await page.evaluate(() =>
		([0, 72, 512, 778] as const).map(window.comicChecks.measure),
	);
	const dir = "verification-reports/film/manga-effects-2026-12-30";
	mkdirSync(dir, { recursive: true });
	writeFileSync(dir + "/metrics.json", JSON.stringify(results, null, 2));
	for (const row of results) {
		expect(row.again).toEqual(row.first);
		expect(row.first.issues).toEqual([]);
		expect(row.first.paths).toBe(row.count);
	}
});

test("motion and mark examples preserve subtitles and placement through seek", async ({
	page,
}, info) => {
	test.setTimeout(120000);
	const outdir = info.outputPath("page");
	execFileSync("bun", [
		"-e",
		`import { buildWithNeighbours } from "./scripts/film/neighbours";
		await buildWithNeighbours({ entrypoints: ["browser/comic-page.ts"], target: "browser", outdir: ${JSON.stringify(outdir)} });`,
	]);
	await page.addScriptTag({
		content: readFileSync(join(outdir, "comic-page.js"), "utf8"),
	});
	for (const width of [480, 960, 1920]) {
		for (const view of ["soft", "follow", "orbit", "linger"]) {
			const result = await page.evaluate(
				([v, w]) => window.comicChecks.motionReplay(v, w),
				[view, width] as const,
			);
			expect(result).toMatchObject({ caption: 0, mismatch: 0, defects: 0 });
			const frames = new Map(result.state.map((row) => [row.frame, row]));
			for (const f of [7, 8, 39, 49, 50, 68, 74, 75, 76, 94, 95])
				expect(frames.get(f)).toMatchObject({ trail: 0 });
			for (const f of [35, 55, 88, 119])
				expect(frames.get(f)).toMatchObject({ trail: 1 });
			expect(frames.get(93)).toMatchObject({
				visibleBall: view === "follow" || view === "orbit",
			});
			expect(frames.get(36)).toMatchObject({
				trail: view === "linger" ? 1 : 0,
			});
			expect(frames.get(37)?.opacity).toBeCloseTo(
				view === "linger" ? 2 / 3 : 0,
			);
		}
		const marks = await page.evaluate(
			(w) => window.comicChecks.marksReplay(w),
			width,
		);
		for (const [i, { result, after }] of marks.entries()) {
			expect(result).toEqual({ visible: i === 3 ? 22 : 18, issues: [] });
			expect(after).toEqual(result);
		}
	}
});
