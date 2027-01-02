import { expect, test } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileAt, workers } from "./files";
import type {} from "./archipelago.fixture";

test.use({
	launchOptions: {
		args: [
			"--mute-audio",
			"--use-gl=angle",
			process.platform === "darwin"
				? "--use-angle=metal"
				: "--use-angle=swiftshader",
			"--enable-unsafe-swiftshader",
		],
	},
});
test("from open ocean through the twin islands, over the atoll and into the lagoon", async ({
	page,
}) => {
	test.setTimeout(90000);
	const out = join(
		import.meta.dirname,
		"../verification-reports/flight-archipelago-2026-12-26",
	);
	mkdirSync(out, { recursive: true });
	const directory = mkdtempSync(join(tmpdir(), "eumenes-archipelago-"));
	try {
		execFileSync("bun", [
			"build",
			join(import.meta.dirname, "archipelago.fixture.ts"),
			...workers,
			"--target=browser",
			"--entry-naming=[name].[ext]",
			`--outdir=${directory}`,
		]);
		const errors: string[] = [];
		page.on("pageerror", (e) => errors.push(e.message));
		page.on("console", (e) => {
			if (e.type() === "error" || /GL_INVALID|WebGL:/.test(e.text()))
				errors.push(e.text());
		});
		await page.route("http://127.0.0.1/**", (route) => {
			const path = new URL(route.request().url()).pathname;
			if (path === "/archipelago.fixture.js")
				return route.fulfill({ path: join(directory, path) });
			return route.fulfill(
				fileAt(directory, path) ?? {
					contentType: "text/html",
					body: '<body></body><script type="module" src="/archipelago.fixture.js"></script>',
				},
			);
		});
		await page.goto("http://127.0.0.1/");
		expect(errors).toEqual([]);
		const frames = await page
			.evaluate(() => window.crossing())
			.catch((e) => {
				throw new Error([e, ...errors].join("\n"));
			});
		expect(frames).toHaveLength(7);
		for (const { name, url, error } of frames) {
			const bytes = Buffer.from(url.split(",")[1]!, "base64");
			writeFileSync(join(out, `flight-${name}.webp`), bytes);
			expect.soft(error, name).toBe(0);
			expect.soft(bytes.length, name).toBeGreaterThan(12000);
		}
		expect(errors).toEqual([]);
	} finally {
		rmSync(directory, { recursive: true, force: true });
	}
});
