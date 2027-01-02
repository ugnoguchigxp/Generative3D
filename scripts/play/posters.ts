/**
 * Pictures of the posters that works begin with, on their own stages: a row for each work, six on a sheet.
 *   bun scripts/play/posters.ts [--at=<seconds>] [--upright] [<work>]...
 * Without a work, those of all works in ./tales that have one. --upright: as a short film has them. All goes to
 * verification-reports/titles (not kept by git); each picture is there by itself too, <work>-<second>.webp.
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { check, type Work } from "../../src/play";
import { turn } from "../workshop";
import { openPreview } from "./theater";
import type {} from "./page";
import { registered } from "./registered";

const [ROWS, GAP] = [6, 6];
const root = join(import.meta.dir, "../..");
const out = join(root, "verification-reports/titles");
const { values: flags, positionals } = parseArgs({
	allowPositionals: true,
	options: {
		at: { type: "string" },
		upright: { type: "boolean" },
	},
});
const seconds = (flags.at ?? "0,2.6,4.9").split(",").map(Number);
const [width, height] = flags.upright ? [540, 960] : [960, 540];
const how = flags.upright ? "-upright" : "";
const small = { width: width / 1.5, height: height / 1.5 };

const names = positionals.length
	? positionals
	: [...new Bun.Glob("*.json").scanSync(join(root, "scripts/play/tales"))]
			.map((file) => file.slice(0, -5))
			.sort();
const works: { name: string; work: Work }[] = [];
for (const name of names) {
	const work: Work = await Bun.file(
		join(root, "scripts/play/tales", `${name}.json`),
	).json();
	const [title] = work.scenes;
	if (!title?.poster) {
		if (positionals.length) throw new Error(`${name} begins with no poster`);
		continue;
	}
	const alone = { ...work, scenes: [title], ends: undefined };
	const { faults } = check(alone, registered);
	for (const { of, why } of faults) console.error(`${name} ${of}: ${why}`);
	if (!faults.length) works.push({ name, work: alone });
}

mkdirSync(out, { recursive: true });
const leave = await turn("browser", 2);
const browser = await chromium.launch({
	args: ["--mute-audio", "--use-angle=metal"],
});
try {
	const rows: Buffer[][] = [];
	for (const { name, work } of works) {
		const tab = await browser.newPage();
		tab.on("pageerror", ({ message }) => console.error(name, message));
		await openPreview(tab, root, work, 60_000);
		const drawn = await tab.evaluate(
			({ seconds, width, height }) => {
				const { show, renderer } = window.play!;
				show.clock.stop(performance.now() / 1000);
				const canvas = document.createElement("canvas");
				[canvas.width, canvas.height] = [width, height];
				const flat = canvas.getContext("2d")!;
				return seconds.map((second) => {
					const size = { width: 2 * width, height: 2 * height };
					if (!show.draw(second, size)) throw new Error("nothing is drawn");
					flat.drawImage(renderer.domElement, 0, 0, width, height);
					return canvas.toDataURL("image/webp", 0.88);
				});
			},
			{ seconds, width, height },
		);
		await tab.close();
		const pictures = drawn.map((it) =>
			Buffer.from(it.split(",")[1]!, "base64"),
		);
		for (const [i, it] of pictures.entries())
			await Bun.write(join(out, `${name}-${seconds[i]}${how}.webp`), it);
		rows.push(pictures);
		console.log(name);
	}
	for (let first = 0; first < rows.length; first += ROWS) {
		const some = rows.slice(first, first + ROWS);
		const to = join(out, `posters-${first / ROWS + 1}${how}.webp`);
		await sharp({
			create: {
				width: seconds.length * (small.width + GAP) - GAP,
				height: some.length * (small.height + GAP) - GAP,
				channels: 3,
				background: "#fff",
			},
		})
			.composite(
				await Promise.all(
					some.flatMap((row, y) =>
						row.map(async (it, x) => ({
							input: await sharp(it).resize(small).toBuffer(),
							left: x * (small.width + GAP),
							top: y * (small.height + GAP),
						})),
					),
				),
			)
			.webp({ quality: 85 })
			.toFile(to);
		console.log(to);
	}
} finally {
	await browser.close();
	leave();
}
