/**
 * Finds where people, things and the room go through one another in a work, by the shapes that are drawn.
 *   bun scripts/play/clashes.ts <work> [--every=2] [--scene=<id>]... [--all] [--pictures=24]
 * <work> is a tale by its name, or the file of a script. Every so many seconds, and as each shot begins, it compares all
 * who are there. A line says who goes through what, how many centimetres and which way `one` would have to go for it to be
 * over, and at which seconds one sees it; those that nobody sees are left out without --all. The seconds are those that the
 * script is reckoned to take, not those of its voices. The report and pictures of the worst go to
 * verification-reports/clashes/<work> (not kept by git). What is held, worn or sat on is meant to touch, and is not told;
 * no more is what goes less than 1.5 cm into another.
 */
import { mkdirSync } from "node:fs";
import { basename, join } from "node:path";
import { parseArgs } from "node:util";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { check, type Work } from "../../src/play";
import { turn } from "../workshop";
import { openPreview } from "./theater";
import type { Clash, Looked } from "./clashes/look";
import type {} from "./clashes/measure";
import type {} from "./page";
import { registered } from "./registered";

const root = join(import.meta.dir, "../..");
const { values: flags, positionals } = parseArgs({
	allowPositionals: true,
	options: {
		every: { type: "string", default: "2" },
		scene: { type: "string", multiple: true },
		all: { type: "boolean" },
		pictures: { type: "string", default: "24" },
	},
});
const [asked = ""] = positionals;
const file = asked.endsWith(".json")
	? asked
	: join(root, `scripts/play/tales/${asked}.json`);
const name = basename(file, ".json");
const whole: Work = await Bun.file(file).json();
const only = flags.scene;
/** (A scene that goes on from the one before needs that: then all of it is made.) */
const apart =
	only && whole.scenes.every(({ begins }) => typeof begins === "object");
const work: Work = apart
	? { ...whole, scenes: whole.scenes.filter(({ id }) => only.includes(id)) }
	: whole;
const { faults } = check(work, registered);
if (faults.length)
	throw new Error(
		`it cannot be played: ${faults.map(({ of, why }) => `${of}: ${why}`).join("\n")}`,
	);
const out = join(root, "verification-reports/clashes", name);
mkdirSync(out, { recursive: true });

const built = await Bun.build({
	entrypoints: [join(import.meta.dir, "clashes/measure.ts")],
	target: "browser",
	format: "iife",
});
const leave = await turn("browser", 2);
const browser = await chromium.launch({
	args: ["--mute-audio", "--use-angle=metal"],
});
try {
	const tab = await browser.newPage();
	tab.on("pageerror", ({ message }) => console.error(message));
	await openPreview(tab, root, work, 300_000);
	await tab.addScriptTag({ content: await built.outputs[0]!.text() });
	const scenes = await tab.evaluate(() => window.clashes!.scenes());
	const looked: Looked[] = [];
	for (const scene of scenes.filter((it) => !only || only.includes(it))) {
		const own = await tab.evaluate(
			([scene, every]) => window.clashes!.look(scene, every),
			[scene, Number(flags.every)] as const,
		);
		looked.push(own);
		console.error(
			`${scene}: ${own.seconds.length} moments, ${Object.entries(own.took)
				.map(([what, ms]) => `${what} ${(ms / 1000).toFixed(1)} s`)
				.join(", ")}`,
		);
	}
	const found = looked
		.flatMap(({ clashes }) => clashes)
		.filter(({ shown }) => flags.all || shown.length)
		.toSorted(
			(a, b) =>
				Number(!!b.shown.length) - Number(!!a.shown.length) || b.deep - a.deep,
		);
	await Bun.write(
		join(out, "report.json"),
		JSON.stringify({ work: name, looked: found }, null, "\t"),
	);
	for (const it of found) console.log(told(it));
	console.log(
		`${found.length} in ${looked.reduce((sum, { seconds }) => sum + seconds.length, 0)} moments`,
	);
	const some = found.slice(0, Number(flags.pictures));
	const drawn: string[] = [];
	for (const it of some)
		drawn.push(
			await tab.evaluate(
				([second, at, label]) => window.clashes!.pictured(second, at, label),
				[
					it.worst,
					it.place,
					`${it.scene} ${it.worst.toFixed(1)} s ${it.one} × ${it.other} ${(it.deep * 100).toFixed(0)} cm`,
				] as const,
			),
		);
	await sheets(drawn);
} finally {
	await browser.close();
	leave();
}

function told({ scene, one, other, at, shown, worst, deep, way }: Clash) {
	const angle =
		way &&
		(way[1]
			? way[1] > 0
				? "up"
				: "down"
			: `x${way[0] >= 0 ? "+" : ""}${way[0].toFixed(1)} z${way[2] >= 0 ? "+" : ""}${way[2].toFixed(1)}`);
	return [
		scene.padEnd(18),
		`${one} × ${other}`.padEnd(34),
		`${way ? "" : ">"}${(deep * 100).toFixed(0)} cm ${angle ?? ""}`.padEnd(18),
		`seen ${shown.length} of ${at.length}, worst ${worst.toFixed(1)} s`,
	].join(" ");
}
async function sheets(drawn: readonly string[]) {
	const [wide, high, across, down, gap] = [640, 360, 3, 4, 8];
	for (let from = 0; from < drawn.length; from += across * down) {
		const some = drawn.slice(from, from + across * down);
		const to = join(out, `worst-${from / (across * down) + 1}.webp`);
		await sharp({
			create: {
				width: Math.min(some.length, across) * (wide + gap) - gap,
				height: Math.ceil(some.length / across) * (high + gap) - gap,
				channels: 3,
				background: "#fff",
			},
		})
			.composite(
				some.map((it, i) => ({
					input: Buffer.from(it.split(",")[1]!, "base64"),
					left: (i % across) * (wide + gap),
					top: Math.floor(i / across) * (high + gap),
				})),
			)
			.webp({ quality: 85 })
			.toFile(to);
		console.log(to);
	}
}
