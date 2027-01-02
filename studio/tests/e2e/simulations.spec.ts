import { join } from "node:path";
import sharp from "sharp";
import { repositoryRoot } from "../../shared/root";
import { expect, pictured, test } from "./studio";

test("ホームから車両を選んで走行・荷上げ・車載視点を試す", async ({ page }) => {
	const fetched: string[] = [];
	page.on("request", (r) => {
		if (/\.(glb|wasm)$/.test(r.url())) fetched.push(r.url());
	});
	await page.goto("/");
	await page.getByRole("link", { name: "3Dシミュレーション" }).click();
	await expect(page).toHaveURL(/\/simulations$/);
	await expect(page).toHaveTitle("3Dシミュレーション");
	await expect(page.getByRole("link", { name: "4輪ラジコン" })).toHaveAttribute(
		"href",
		"/simulations/rc-car",
	);
	await pictured(page, "simulation-menu");
	expect(fetched).toEqual([]);
	const canvas = page.locator("canvas");
	const button = (name: string) =>
		page.getByRole("button", { name, exact: true });
	const seek = page.getByRole("slider", { name: "再生位置" });
	const shot = async (file: string) => {
		await pictured(page, file);
		const frame = await canvas.screenshot();
		const { channels } = await sharp(frame).stats();
		expect(channels[0]!.stdev).toBeGreaterThan(10);
		await sharp(frame)
			.webp({ quality: 90 })
			.toFile(
				join(
					repositoryRoot(),
					"verification-reports/studio",
					file + "-canvas.webp",
				),
			);
	};
	await page.getByRole("link", { name: "フォークリフト" }).click();
	await expect(page).toHaveURL(/\/simulations\/forklift$/);
	await expect(button("再生")).toBeEnabled();
	await shot("simulation-forklift");
	await page.getByRole("slider", { name: /パレット/ }).fill("1.25");
	await seek.fill("3");
	await expect(page.getByText("46°")).toBeVisible();
	await shot("simulation-lift");
	await button("真上").click();
	await shot("simulation-overhead");
	await button("なし").click();
	await expect(page.getByRole("slider", { name: /フォーク/ })).toBeVisible();
	await seek.fill("6");
	await expect(page.getByText("90°")).toBeVisible();
	await button("初期設定に戻す").click();
	await button("再生").click();
	await expect(seek).not.toHaveValue("0");
	await button("一時停止").click();
	await page.getByRole("link", { name: "車両を選ぶ" }).click();
	await page.getByRole("link", { name: "4輪ラジコン" }).click();
	await expect(button("再生")).toBeEnabled();
	await shot("simulation-car");
	await seek.fill("3");
	await expect(page.getByText("左 836 mm")).toBeVisible();
	await button("0.35").click();
	await expect(page.getByText("左 859 mm")).toBeVisible();
	await button("右折").click();
	await expect(page.getByText("右 859 mm")).toBeVisible();
	await button("車載").click();
	await seek.fill("1.5");
	await shot("simulation-onboard");
	await page.setViewportSize({ width: 390, height: 844 });
	await page.reload();
	await expect(button("再生")).toBeEnabled();
	await expect(canvas).toHaveCount(1);
	await pictured(page, "simulation-phone");
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
		390,
	);
	await page.getByRole("link", { name: "ホーム" }).click();
	await expect(
		page.getByRole("navigation", { name: "機能一覧" }),
	).toBeVisible();
	await expect(canvas).toHaveCount(0);
	expect(fetched.some((f) => f.endsWith(".wasm"))).toBe(false);
});
