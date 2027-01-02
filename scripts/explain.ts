/** Standalone pages or an isolated, tool-free AI session over Playwright's pipe. */
import { chromium } from "@playwright/test";
import { bindGuide } from "./explain/ai";
import { bindLibrary } from "./explain/library";
import { bindFiles, standalone } from "./explain/build";
import { discover } from "./explain/discovery";
if (import.meta.main) {
	if (Bun.argv[2] === "--ask") {
		const { answer } = await import("./explain/answer");
		const question = Bun.argv[3]?.trim();
		if (!question || Bun.argv.length !== 4 || question.length > 400)
			throw new Error('bun scripts/explain.ts --ask "400字以内の質問"');
		console.log(JSON.stringify(await answer(question), null, 2));
	} else if (Bun.argv[2]?.startsWith("--scene=")) {
		console.log(await standalone(undefined, Bun.argv[2].slice(8)));
	} else if (Bun.argv.includes("--catalog")) {
		const rows = (await import("./explain/inventory")).inventory();
		const query = Bun.argv[Bun.argv.indexOf("--catalog") + 1] ?? "";
		const hits = new Set(discover(query));
		console.log(
			JSON.stringify(
				{
					count: rows.length,
					candidates: [...hits],
					inventory: rows.filter(
						(r) =>
							!query ||
							r.title?.includes(query) ||
							r.ref.includes(query) ||
							(r.adapter && hits.has(r.adapter)),
					),
				},
				null,
				2,
			),
		);
	} else if (Bun.argv.includes("--ai") || Bun.argv.includes("--local")) {
		const browser = await chromium.launch({
			headless: false,
			args: ["--mute-audio"],
		});
		try {
			const page = await browser.newPage({
				viewport: null,
				serviceWorkers: "block",
			});
			const url = await bindFiles(page, Bun.argv.includes("--canvas"));
			await bindLibrary(page, url);
			if (Bun.argv.includes("--ai")) await bindGuide(page, url);
			await page.goto(url);
			await new Promise<void>((resolve) => page.once("close", () => resolve()));
		} finally {
			await browser.close();
		}
	} else {
		const include = Bun.argv.find((a) => a.startsWith("--include="));
		await standalone(include?.slice(10).split(",").filter(Boolean));
		console.log(
			"verification-reports/explain-discovery-2026-12-29/{artifact,canvas}.html",
		);
	}
}
