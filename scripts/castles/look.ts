/**
 * Pictures of castles, side by side: bun scripts/castles/look.ts <name> <across> land/age/region/seed[/key=value]@view[@hour] …
 * A view is air, road, gate, yard, a share of the way (0.4) or that and a turn (0.4:1.5), or fly:<turn from the front>:<lean>:<far>.
 */
import { join } from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import type { CastleValues } from "../../src/algorithms/castle";
import type { Hour } from "../../src/places/castle/scene";
import { castlesPage } from "../castles";
import { turn } from "../workshop";
import type { Handle } from "./page";

type Shot = {
	values: Partial<CastleValues>;
	seed: number;
	view: string;
	hour: Hour;
};
const shotOf = (told: string): Shot => {
	const [what = "", view = "air", hour = "day"] = told.split("@");
	const [land, age, region, seed, ...more] = what.split("/");
	const values = {
		land,
		age,
		region,
		...Object.fromEntries(
			more
				.map((m) => m.split("="))
				.map(([k, v]) => [k, k === "relief" ? Number(v) : v]),
		),
	} as Partial<CastleValues>;
	return { values, seed: Number(seed), view, hour: hour as Hour };
};
/** Draws them all, `across` in a row, and writes one WebP. */
export async function pictures(
	to: string,
	across: number,
	shots: readonly Shot[],
	[wide, high]: readonly [number, number],
) {
	const html = await castlesPage({ values: {}, seed: 7 });
	const pieces: Buffer[] = [];
	const leave = await turn("browser", 2);
	try {
		const browser = await chromium.launch({
			args: ["--use-gl=angle", "--use-angle=metal", "--mute-audio"],
		});
		try {
			const page = await browser.newPage({
				viewport: { width: wide, height: high },
			});
			page.on("pageerror", (e) => console.error(String(e)));
			page.on(
				"console",
				(m) => m.type() === "error" && console.error(m.text()),
			);
			await page.route("http://castles.test/", (r) =>
				r.fulfill({ body: html, contentType: "text/html" }),
			);
			await page.goto("http://castles.test/");
			await page.waitForFunction(() => "castles" in globalThis, undefined, {
				timeout: 20_000,
			});
			for (const shot of shots) {
				const url = await page.evaluate(
					async ([{ values, seed, view, hour }, w, h]) => {
						const it = (globalThis as unknown as { castles: Handle }).castles;
						it.show(values, seed);
						it.hour(hour);
						it.size(w, h);
						const [first = "", ...rest] = view.split(":");
						const own = rest.map(Number);
						if (first === "fly")
							it.fly(it.front() + (own[0] ?? 0), own[1] ?? 0.3, own[2] ?? 2.8);
						else if (Number.isFinite(Number(first)))
							it.stand(Number(first), own[0], own[1]);
						else it.view(first as "air");
						await it.grown();
						it.draw();
						return document.querySelector("canvas")!.toDataURL("image/png");
					},
					[shot, wide, high] as const,
				);
				pieces.push(Buffer.from(url.slice(url.indexOf(",") + 1), "base64"));
			}
		} finally {
			await browser.close();
		}
	} finally {
		leave();
	}
	const rows = Math.ceil(pieces.length / across);
	await sharp({
		create: {
			width: across * wide,
			height: rows * high,
			channels: 3,
			background: "#fff",
		},
	})
		.composite(
			pieces.map((input, i) => ({
				input,
				left: (i % across) * wide,
				top: Math.floor(i / across) * high,
			})),
		)
		.webp({ quality: 80 })
		.toFile(to);
}
if (import.meta.main) {
	const [name = "look", across = "3", ...told] = process.argv.slice(2);
	const size =
		Number(across) > 2
			? ([640, 400] as const)
			: Number(across) > 1
				? ([960, 600] as const)
				: ([1600, 1000] as const);
	const to = join(
		import.meta.dir,
		"../../verification-reports/castles",
		`${name}.webp`,
	);
	await pictures(to, Number(across), told.map(shotOf), size);
	console.log(to);
}
