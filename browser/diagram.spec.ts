import { expect, test } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { checkPlacement } from "../test/diagram-layout";
import {
	aspects,
	placements,
	review,
	schedule,
	steps,
} from "../test/diagram-samples";
import type { Diagram } from "../src/algorithms/diagram";
import type {} from "./diagram-page";

test.use({ launchOptions: { args: ["--mute-audio"] } });
const standard: Diagram[] = [
	schedule,
	{ ...steps, title: "目的から作業へ" },
	{ ...aspects, title: "展示台の設計" },
	{ ...review, title: "試作品の見直し" },
];
for (const [name, inputs] of [
	["diagrams", standard],
	["placements", placements],
] as const)
	test(
		name + " fit, preserve the caller's context and draw to Canvas",
		async ({ page }) => {
			const js = execFileSync(
				"bun",
				["build", "browser/diagram-page.ts", "--target=browser"],
				{ encoding: "utf8" },
			);
			await page.addScriptTag({ content: js });
			const result = await page.evaluate(
				async (samples) => {
					await document.fonts.ready;
					const tile = document.createElement("canvas"),
						sheet = document.createElement("canvas");
					const w = (tile.width = 880),
						h = (tile.height = 495);
					sheet.width = 2 * w + 60;
					sheet.height = Math.ceil(samples.length / 2) * (h + 20) + 20;
					const c = tile.getContext("2d")!,
						out = sheet.getContext("2d")!;
					out.fillStyle = "#e4ebec";
					out.fillRect(0, 0, sheet.width, sheet.height);
					c.translate(4, 7);
					c.fillStyle = "#643539";
					const checks = samples.map((sample, i) => {
						const plan = window.drawDiagram(c, sample, 7);
						const again = window.drawDiagram(c, sample, 7);
						const data = c.getImageData(0, 0, w, h).data;
						// Confirm the planned words actually leave ink in their own
						// rectangles, even when a filled shape alone passes the area check.
						const scale = w / plan.wide;
						const missing = plan.marks.flatMap((m) => {
							if (m.kind !== "text" || !m.value.trim()) return [];
							const ink = Number.parseInt(m.ink!.slice(1), 16);
							const align =
								m.align === "left" ? 0 : m.align === "right" ? 1 : 0.5;
							const left = w / 2 + (m.at[0] - align * m.width) * scale;
							const top = h / 2 - (m.at[1] + m.size / 2) * scale;
							for (let y = Math.floor(top); y < top + m.size * scale; y++)
								for (
									let x = Math.floor(left);
									x < left + m.width * scale;
									x++
								) {
									const k = (y * w + x) * 4;
									if (
										Math.abs(data[k]! - (ink >> 16)) < 20 &&
										Math.abs(data[k + 1]! - ((ink >> 8) & 255)) < 20 &&
										Math.abs(data[k + 2]! - (ink & 255)) < 20
									)
										return [];
								}
							return [m.value];
						});
						let dark = 0;
						for (let k = 0; k < data.length; k += 4) if (data[k]! < 180) dark++;
						out.drawImage(
							tile,
							20 + (w + 20) * (i % 2),
							20 + (h + 20) * Math.floor(i / 2),
						);
						return {
							plan,
							missing,
							repeat: JSON.stringify(plan) === JSON.stringify(again),
							dark,
							restored: c.getTransform().e === 4 && c.fillStyle === "#643539",
						};
					});
					return { checks, url: sheet.toDataURL("image/webp", 0.94) };
				},
				[...inputs] as Diagram[],
			);
			const dir = "verification-reports/presentation-diagrams-2026-12-30";
			mkdirSync(dir, { recursive: true });
			expect(result.url).toMatch(/^data:image\/webp;base64,/);
			writeFileSync(
				dir + "/" + name + ".webp",
				Buffer.from(result.url.split(",")[1]!, "base64"),
			);
			for (const [i, check] of result.checks.entries()) {
				expect(check.plan.issues).toEqual([]);
				expect(check.missing).toEqual([]);
				if (name === "placements") checkPlacement(check.plan, placements[i]!);
				expect(check.repeat).toBe(true);
				expect(check.dark).toBeGreaterThan(3000);
				expect(check.restored).toBe(true);
			}
		},
	);
