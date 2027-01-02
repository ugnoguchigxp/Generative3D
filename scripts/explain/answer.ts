import { chromium } from "@playwright/test";
import sharp from "sharp";
import { explore } from "./ai";
import { bindFiles } from "./build";
import { resolvePacket } from "./discovery";

/** Run the same proposal and first frame as the interactive view, without a window or server. */
export async function answer(question: string) {
	const input = { question, base: 0 };
	const packet = await explore(
		JSON.stringify(input),
		AbortSignal.timeout(60000),
	);
	const result = resolvePacket(packet, input);
	const searches = packet.searches;
	if ("message" in result) return { searches, answer: result.message };
	const browser = await chromium.launch({
		headless: true,
		args: ["--mute-audio", "--enable-unsafe-swiftshader"],
	});
	try {
		const page = await browser.newPage({
			viewport: { width: 1360, height: 850 },
			serviceWorkers: "block",
		});
		const url = await bindFiles(page);
		await page.exposeBinding("exploreExplain", ({ frame }, data: string) => {
			if (
				frame !== page.mainFrame() ||
				frame.url() !== url ||
				data !== JSON.stringify(input)
			)
				throw new Error("request");
			return packet;
		});
		await page.goto(url);
		await page.locator("#explore[aria-pressed=true]").waitFor();
		const field = page.locator("textarea");
		await field.fill(question);
		await field.press("Enter");
		await page.locator('#send[aria-label="送信"]').waitFor();
		const reply = await page.locator(".answer").last().innerText();
		const lesson = "legacy" in result;
		const panel = page.locator(lesson ? "#model" : "#scene");
		if (!(await panel.isVisible())) throw new Error(reply);
		await page.evaluate(() => document.fonts.ready.then(() => true));
		const image =
			"verification-reports/explain-search-cli-2026-12-30/answer.webp";
		await Bun.write(
			image,
			await sharp(await page.screenshot())
				.webp({ quality: 88 })
				.toBuffer(),
		);
		return {
			searches,
			selected: lesson
				? [result.legacy.topic]
				: result.doc.scene.nodes.map((n) => n.key),
			answer: reply,
			image,
		};
	} finally {
		await browser.close();
	}
}
