import { expect, test } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { visits } from "../src/algorithms/european-town/regions";
const folder = join(
	import.meta.dirname,
	"../verification-reports/european-town-2026-12-29",
);
test.use({
	viewport: { width: 1920, height: 1080 },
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
declare global {
	interface Window {
		tour: {
			show(
				id: string,
				seed?: number,
				site?: string,
				yaw?: number,
				tilt?: number,
			): void;
			seek(s: number): void;
			gate(stage: number): void;
			boundary(): number;
			walked(): number;
			draw(dt: number, still: boolean): void;
			stats(): {
				blocks: number;
				parts: number;
				sites: number;
				bytes: number;
				pending: number;
			};
			dispose(): void;
		};
	}
}
test("European walks, restart, weather, streaming and disposal", async ({
	page,
}) => {
	test.setTimeout(460000);
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(String(e)));
	page.on("console", (m) => {
		if (
			m.type() === "error" ||
			(m.type() === "warning" &&
				/GL_INVALID|INVALID_OPERATION|GLSL|Shader Error/i.test(m.text()))
		)
			errors.push(m.text());
	});
	execFileSync("bun", ["scripts/european-town.ts"]);
	const views = [
		{ id: "london-1800", site: "row", yaw: 0.544, step: 5 },
		{ id: "paris-1750", site: "row", yaw: -0.54, step: 5 },
		{ id: "vienna-1890", site: "avenue", yaw: 0.29, step: 4 },
		{ id: "budapest-1890", site: "court", yaw: 0.19, step: 9 },
		{ id: "madrid-1860", site: "lane", yaw: 0.15, step: 3 },
		{ id: "amsterdam-1720", site: "row", yaw: 0.21, step: 4 },
	];
	const album = (
		scenes: ((typeof views)[number] & { tilt?: number })[],
		columns: number,
		w: number,
		other = "",
	) =>
		page.evaluate(
			async ({ scenes, columns, w, other }) => {
				const h = (w * 9) / 16;
				const sheet = document.createElement("canvas");
				sheet.width = w * (columns + (other ? 1 : 0));
				sheet.height = h * Math.ceil(scenes.length / columns);
				const c = sheet.getContext("2d")!;
				if (other) {
					const img = new Image();
					img.src = other;
					await img.decode();
					c.drawImage(img, 0, 0);
				}
				for (const [j, { id, site, step, yaw, tilt }] of scenes.entries()) {
					window.tour.show(id, 41, site, yaw, tilt);
					if (step) window.tour.seek(window.tour.walked() + step);
					c.drawImage(
						document.querySelector("canvas")!,
						w * ((j % columns) + (other ? 1 : 0)),
						h * Math.floor(j / columns),
						w,
						h,
					);
				}
				return sheet.toDataURL("image/webp", 0.95);
			},
			{ scenes, columns, w, other },
		);
	function save(name: string, url: string) {
		writeFileSync(
			join(folder, name + ".webp"),
			Buffer.from(url.split(",")[1]!, "base64"),
		);
	}
	const old = join(folder, "before.html");
	let previous = "";
	if (existsSync(old)) {
		await page.goto(pathToFileURL(old).href);
		await page.waitForFunction(() => !!window.tour);
		previous = await album(views, 1, 704);
		await page.evaluate(() => window.tour.dispose());
	}
	await page.goto(pathToFileURL(join(folder, "index.html")).href);
	await page
		.waitForFunction(() => !!window.tour, null, { timeout: 15000 })
		.catch(() => expect(errors).toEqual([]));
	expect(errors).toEqual([]);
	const pixels = await page.evaluate(() => {
		const canvas = document.querySelector("canvas")!;
		const sample = document.createElement("canvas");
		sample.width = 96;
		sample.height = 54;
		const c = sample.getContext("2d")!;
		c.drawImage(canvas, 0, 0, 96, 54);
		const { data } = c.getImageData(0, 32, 96, 22);
		let edges = 0;
		for (let i = 4; i < data.length; i += 4) {
			if (
				i % (96 * 4) &&
				Math.abs(data[i]! - data[i - 4]!) +
					Math.abs(data[i + 1]! - data[i - 3]!) +
					Math.abs(data[i + 2]! - data[i - 2]!) >
					9
			)
				edges++;
		}
		return { edges, error: canvas.getContext("webgl2")!.getError() };
	});
	const compare = async (
		name: string,
		ids: string[],
		columns: number,
		site: string,
		seed = 41,
	) => {
		const image = await page.evaluate(
			({ ids, columns, site, seed }) => {
				const w = 576,
					h = 324;
				const sheet = document.createElement("canvas");
				sheet.width = w * columns;
				sheet.height = h * Math.ceil(ids.length / columns);
				const c = sheet.getContext("2d")!;
				for (const [j, id] of ids.entries()) {
					const s =
						site === "court" && id.startsWith("madrid-") ? "square" : site;
					window.tour.show(
						id,
						seed + (new Set(ids).size === 1 ? j : 0),
						s,
						s === "square" ? 0.22 : 0,
					);
					c.drawImage(
						document.querySelector("canvas")!,
						(j % columns) * w,
						Math.floor(j / columns) * h,
						w,
						h,
					);
				}
				return sheet.toDataURL("image/webp", 0.9);
			},
			{ ids, columns, site, seed },
		);
		writeFileSync(
			join(folder, name + ".webp"),
			Buffer.from(image.split(",")[1]!, "base64"),
		);
	};
	if (previous) save("comparison", await album(views, 1, 704, previous));
	save("promenade", await album(views, 2, 768));
	const facades = [
		"london-1800",
		"paris-1750",
		"vienna-1890",
		"budapest-1890",
		"madrid-1860",
		"amsterdam-1720",
	];
	save(
		"rooflines",
		await album(
			facades.map((id, j) => ({
				id,
				site: ["garden", "row", "avenue", "court", "square", "edge"][j]!,
				yaw: [-1.06, -0.74, -1.21, 0.068, -1.33, 1.34][j]!,
				step: [10, 7, 12, 14, 49, 21][j]!,
				tilt: [0.78, 0.86, 0.36, 0.48, 0.23, 0.47][j]!,
			})),
			2,
			736,
		),
	);
	save(
		"frontages",
		await album(
			facades.map((id, j) => ({
				id,
				site: "row",
				yaw: j % 2 ? -0.63 : 0.58,
				step: 4,
				tilt: 0.31,
			})),
			2,
			704,
		),
	);
	const places = [
		{
			id: "london-1800",
			site: "garden",
			yaw: -0.075,
			step: 1,
			tilt: 0.146,
		},
		{ id: "paris-1750", site: "square", yaw: 0.549, step: 2, tilt: 0.068 },
		{ id: "vienna-1890", site: "avenue", yaw: 0.035, step: 3, tilt: 0.104 },
		{
			id: "budapest-1890",
			site: "court",
			yaw: 0.218,
			step: 10,
			tilt: 0.156,
		},
		{ id: "madrid-1860", site: "lane", yaw: 0.515, step: 1, tilt: 0.179 },
		{
			id: "amsterdam-1720",
			site: "edge",
			yaw: 0.825,
			step: 2,
			tilt: 0.056,
		},
	];
	save("cities", await album(places, 2, 752));
	save(
		"street-level",
		await album(
			facades.map((id) => ({
				id,
				site: "row",
				yaw: 0.09,
				tilt: 0.152,
				step: 5,
			})),
			2,
			704,
		),
	);
	save(
		"districts",
		await album(
			[
				{ id: "paris-1750", site: "row", yaw: -0.12, step: 3 },
				{ id: "paris-1750", site: "fork", yaw: 0.45, step: 6 },
				{ id: "paris-1750", site: "court", yaw: -0.45, step: 11 },
				{ id: "paris-1750", site: "square", yaw: 0.23, step: 7 },
				{ id: "paris-1750", site: "garden", yaw: -0.37, step: 7 },
				{ id: "paris-1750", site: "lane", yaw: 0, step: 13 },
			],
			2,
			672,
		),
	);
	save(
		"display",
		await album(
			[
				{ id: "vienna-1750", site: "row", yaw: 1.03, step: 0 },
				{ id: "amsterdam-1720", site: "row", yaw: -1.16, step: 9 },
				{ id: "madrid-1860", site: "lane", yaw: -0.85, step: 6 },
				{ id: "paris-1750", site: "row", yaw: 1.12, step: 6 },
			],
			2,
			704,
		),
	);
	await page.selectOption("#time", "sunset");
	save("evening", await album(views, 2, 704));
	await page.selectOption("#time", "morning");
	save("morning", await album(views, 2, 704));
	await page.selectOption("#time", "day");
	await page.selectOption("#season", "autumn");
	save("autumn", await album([views[1]!], 1, 1120));
	await page.selectOption("#season", "winter");
	save("winter", await album([views[1]!], 1, 960));
	await page.selectOption("#season", "summer");
	await compare(
		"streets",
		[
			"vienna-1750",
			"budapest-1890",
			"madrid-1750",
			"madrid-1860",
			"amsterdam-1630",
			"london-1800",
		],
		2,
		"court",
	);
	await compare(
		"seeds",
		["paris-1600", "paris-1600", "paris-1600", "paris-1600"],
		2,
		"row",
	);
	await compare("regions", visits, 4, "row");
	expect(pixels.error).toBe(0);
	expect(pixels.edges).toBeGreaterThan(96 * 22 * 0.05);
	await page.click("#plan");
	await page.selectOption("#region", "amsterdam");
	await expect(page.locator("#site option:checked")).toHaveText("運河沿い");
	save(
		"quay-map",
		await page.evaluate(() =>
			document
				.querySelector<HTMLCanvasElement>("#map")!
				.toDataURL("image/webp", 0.95),
		),
	);
	// Compare the same two Vienna seeds and distances after changing the street plan.
	const similar = await page.evaluate(() => {
		const sheet = document.createElement("canvas");
		sheet.width = 480 * 4;
		sheet.height = 270 * 2;
		const c = sheet.getContext("2d")!;
		const map = document.querySelector<HTMLCanvasElement>("#map")!;
		for (const [j, seed] of [5, 39].entries()) {
			window.tour.show("vienna-1750", seed, "garden");
			for (const [k, s] of [50, 142, 222].entries()) {
				window.tour.seek(s);
				if (!k) c.drawImage(map, 0, j * 270 + 19, 480, 232);
				c.drawImage(
					document.querySelector("canvas")!,
					(k + 1) * 480,
					j * 270,
					480,
					270,
				);
			}
		}
		return sheet.toDataURL("image/webp", 0.92);
	});
	writeFileSync(
		join(folder, "similar.webp"),
		Buffer.from(similar.split(",")[1]!, "base64"),
	);
	const portals = await page.evaluate(() => {
		const sheet = document.createElement("canvas");
		const c = sheet.getContext("2d")!;
		sheet.width = 4 * 480;
		sheet.height = 4 * 270;
		for (const [j, id] of [
			"vienna-1750",
			"paris-1750",
			"madrid-1750",
			"madrid-1860",
		].entries()) {
			window.tour.show(id, 41, id.startsWith("madrid") ? "square" : "court");
			for (let k = 0; k < 4; k++) {
				window.tour.gate(k);
				c.drawImage(
					document.querySelector("canvas")!,
					480 * k,
					270 * j,
					480,
					270,
				);
			}
		}
		return sheet.toDataURL("image/webp", 0.91);
	});
	writeFileSync(
		join(folder, "portals.webp"),
		Buffer.from(portals.split(",")[1]!, "base64"),
	);
	await page.click("#plan");
	await expect(page.locator("#region option")).toHaveText([
		"ロンドン",
		"パリ",
		"ウィーン",
		"ブダペスト",
		"マドリッド",
		"アムステルダム",
	]);
	await page.selectOption("#region", "budapest");
	await expect(page.locator("#year option")).toHaveText([
		"1750年・ブダ",
		"1800年・ペスト",
		"1890年・ペスト",
	]);
	await page.selectOption("#year", "1890");
	await page.click("#mark");
	await page.selectOption("#region", "london");
	await page.click("#recall");
	expect(await page.inputValue("#region")).toBe("budapest");
	expect(await page.inputValue("#year")).toBe("1890");
	await page.selectOption("#region", "madrid");
	await expect(page.locator("#entry option")).toHaveCount(10);
	await page.selectOption("#entry", { index: 5 });
	await page.selectOption("#stage", "2");
	const side = await page.inputValue("#entry");
	await page.click("#mark");
	await page.selectOption("#year", "1860");
	expect(await page.inputValue("#entry")).toBe(side);
	await page.click("#again");
	await page.click("#recall");
	expect(await page.inputValue("#entry")).toBe(side);
	expect(await page.inputValue("#stage")).toBe("2");
	expect(await page.inputValue("#year")).toBe("1750");
	await page.selectOption("#entry", "");
	await page.fill("#distance", "9500");
	await page.locator("#distance").blur();
	const before = await page.evaluate(() => window.tour.walked());
	await page.selectOption("#year", "1860");
	expect(before).toBe(9500);
	expect(await page.evaluate(() => window.tour.walked())).toBe(before);
	await page.selectOption("#weather", "rain");
	await page.selectOption("#time", "night");
	await compare("rain", ["madrid-1750", "madrid-1860"], 2, "lane");
	save(
		"lamps",
		await album(
			[
				{ id: "vienna-1750", site: "row", yaw: -0.47, step: 5 },
				{ id: "vienna-1890", site: "avenue", yaw: -0.4, step: 6 },
			],
			2,
			736,
		),
	);
	save("night-rain", await album(places, 2, 752));
	await page.selectOption("#weather", "fine");
	await page.selectOption("#time", "sunset");
	save("sunset", await album(places, 2, 752));
	await page.selectOption("#time", "day");
	await page.selectOption("#pace", "bike");
	const report = await page.evaluate(async () => {
		const tour = window.tour;
		tour.show("vienna-1890");
		tour.seek(tour.boundary() - 12);
		const times: number[] = [];
		for (let i = 0; i < 180; i++) {
			const start = performance.now();
			tour.draw(1 / 24, false);
			await new Promise(requestAnimationFrame);
			times.push(performance.now() - start);
		}
		const beyond = tour.walked() - tour.boundary();
		const detailFps: number[] = [];
		for (const [id, district] of [
			["vienna-1890", "avenue"],
			["amsterdam-1720", "row"],
			["amsterdam-1720", "edge"],
			["paris-1750", "square"],
			["budapest-1890", "court"],
		] as const) {
			tour.show(id, 41, district);
			const start = performance.now();
			for (let i = 0; i < 90; i++) {
				tour.draw(1 / 24, false);
				await new Promise(requestAnimationFrame);
			}
			detailFps.push(90000 / (performance.now() - start));
		}
		tour.show("vienna-1890");
		const samples = [];
		for (let i = 0; i < 10024; i += 24) {
			const start = performance.now();
			tour.seek(i);
			const ms = performance.now() - start;
			if (i % 1000 < 24) samples.push({ i, ms, ...tour.stats() });
			if (i % 240 === 0) await new Promise(requestAnimationFrame);
		}
		const error = document
			.querySelector("canvas")!
			.getContext("webgl2")!
			.getError();
		tour.dispose();
		return {
			error,
			samples,
			detailFps,
			beyond,
			empty: tour.stats(),
			fps: (1000 * times.length) / times.reduce((a, b) => a + b),
			worst: Math.max(...times),
		};
	});
	writeFileSync(join(folder, "run.json"), JSON.stringify(report, null, 2));
	expect(errors).toEqual([]);
	expect(report.error).toBe(0);
	expect(report.beyond).toBeGreaterThan(0);
	expect(report.empty).toEqual({
		blocks: 0,
		parts: 0,
		sites: 0,
		bytes: 0,
		pending: 0,
	});
	for (const sample of report.samples) {
		expect(sample.pending).toBe(0);
		expect(sample.blocks).toBe(21);
		expect(sample.bytes).toBeLessThan(64000000);
	}
	expect(report.fps).toBeGreaterThanOrEqual(24);
	for (const fps of report.detailFps) expect(fps).toBeGreaterThanOrEqual(24);
});
