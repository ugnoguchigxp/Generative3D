/**
 * Pictures of the prop `titlepiece`, by itself and at several seconds: a row for each, six on a sheet.
 *   bun scripts/play/titles.ts --from=<values.json> [--at=<seconds>] [<name>]...
 * The file has the values of each by names of one's own. What works begin with is drawn by ./posters.ts. All goes to
 * verification-reports/titles (not kept by git).
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { turn } from "../workshop";
import { carried } from "./worker";
import { asks } from "../../src/props/titlepiece/plan";

const ROWS = 6;
const root = join(import.meta.dir, "../..");
const out = join(root, "verification-reports/titles");
const { values: flags, positionals } = parseArgs({
	allowPositionals: true,
	options: { from: { type: "string" }, at: { type: "string" } },
});
const seconds = (flags.at ?? "0.1,0.8,1.5,2.6,4.9").split(",").map(Number);

type Asked = Readonly<Record<string, unknown>>;
if (!flags.from) throw new Error("--from=<values.json>");
const asked: Record<string, Asked> = await Bun.file(flags.from).json();
const titles = Object.entries(asked).filter(
	([name]) => !positionals.length || positionals.includes(name),
);
if (!titles.length) throw new Error("no title of that name");

const built = await Bun.build({
	entrypoints: [join(import.meta.dir, "titles-page.ts")],
	target: "browser",
	minify: true,
});
const code = await built.outputs[0]!.text();
const words = [
	asks.title.usual,
	...titles.flatMap(([, it]) => [it.title, it.names]),
].join("");
const before = await carried(root, code, [], words);
const leave = await turn("browser", 2);
const browser = await chromium.launch({
	args: ["--mute-audio", "--use-angle=metal"],
});
try {
	const tab = await browser.newPage();
	tab.on("pageerror", ({ message }) => console.error(message));
	mkdirSync(out, { recursive: true });
	const page = join(out, "titles.html");
	await Bun.write(
		page,
		`<!doctype html><meta charset="utf-8"><script>${before}</script><script type="module">${code.replaceAll("</script", "<\\/script")}</script>`,
	);
	await tab.goto(pathToFileURL(page).href);
	await tab.waitForFunction(() => window.drawn, undefined, { timeout: 15_000 });
	for (let i = 0; i < titles.length; i += ROWS) {
		const rows = [];
		for (const [name, values] of titles.slice(i, i + ROWS)) {
			const url = await tab.evaluate(
				({ values, seconds }) => window.drawn!(values, seconds),
				{ values, seconds },
			);
			rows.push(Buffer.from(url.slice(url.indexOf(",") + 1), "base64"));
			console.log(`${1 + i / ROWS}: ${name}`);
		}
		const { width = 0, height = 0 } = await sharp(rows[0]).metadata();
		const file = join(out, `titles-${1 + i / ROWS}.webp`);
		await sharp({
			create: {
				width,
				height: height * rows.length,
				channels: 3,
				background: "#222",
			},
		})
			.composite(rows.map((input, k) => ({ input, left: 0, top: k * height })))
			.webp({ quality: 80 })
			.toFile(file);
		console.log(file);
	}
} finally {
	await browser.close();
	await leave();
}
