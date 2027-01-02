import { expect, test } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { join } from "node:path";

test.use({
	launchOptions: { args: ["--mute-audio", "--enable-unsafe-swiftshader"] },
});
test("a chest portrait leaves the outside transparent and the render target intact", async ({
	page,
}) => {
	test.setTimeout(120000);
	const script = execFileSync(
		"bun",
		[
			"build",
			join(import.meta.dirname, "film-portrait.fixture.ts"),
			"--target=browser",
		],
		{ maxBuffer: 16 << 20 },
	);
	await page.route("https://portrait.invalid/**", (route) => {
		const path = new URL(route.request().url()).pathname;
		if (path === "/")
			return route.fulfill({
				contentType: "text/html",
				body: "<!doctype html>",
			});
		if (path === "/fixture.js")
			return route.fulfill({ contentType: "text/javascript", body: script });
		if (path === "/src/people/assets/people.bin")
			return route.fulfill({
				path: join(import.meta.dirname, "..", "src/people/assets/people.bin"),
			});
		return route.abort();
	});
	await page.goto("https://portrait.invalid/");
	const result = await page.evaluate(async () => {
		const path = "/fixture.js";
		const fixture: typeof import("./film-portrait.fixture") = await import(
			path
		);
		return fixture.examine();
	});
	expect(result).toEqual([
		{ hasDetail: true, restored: true, outside: 0, opacity: [0, 255, 255] },
		{ hasDetail: true, restored: true, outside: 0, opacity: [255, 255, 255] },
		{ hasDetail: true, restored: true, outside: 0, opacity: [0, 255, 0] },
	]);
});
