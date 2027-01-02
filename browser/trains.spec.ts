/** Trains made only of values, drawn in three.js: every kind, from the side and from the front quarter. */
import { expect, test, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { trainKinds, trainNames } from "../src/algorithms/train";
import type { TrainsAsked } from "./trains.fixture";

test.use({ launchOptions: { args: ["--mute-audio"] } });
let directory: string;
test.beforeAll(() => {
	directory = mkdtempSync(join(tmpdir(), "eumenes-trains-"));
	execFileSync(
		"bun",
		[
			"build",
			join(import.meta.dirname, "trains.fixture.ts"),
			`--outfile=${join(directory, "trains.js")}`,
			"--target=browser",
		],
		{ stdio: "pipe" },
	);
});
test.afterAll(() => rmSync(directory, { recursive: true, force: true }));
test.beforeEach(async ({ page }) => {
	await page.route("http://trains.test/**", (route) => {
		const { pathname } = new URL(route.request().url());
		if (pathname === "/")
			return route.fulfill({
				contentType: "text/html",
				body: '<body><script type="module" src="/trains.js"></script></body>',
			});
		if (pathname === "/trains.js")
			return route.fulfill({
				contentType: "text/javascript",
				path: join(directory, "trains.js"),
			});
		return route.fulfill({ status: 204 });
	});
	await page.goto("http://trains.test/");
});

type Shown = {
	url: string;
	error: number;
	long: number;
	children: number;
	colours: number;
};
async function keep(
	page: Page,
	name: string,
	asked: TrainsAsked,
): Promise<Shown> {
	const complaints: string[] = [];
	page.on("console", (message) => {
		if (message.type() === "error") complaints.push(message.text());
	});
	const shown = (await page.evaluate(
		([asked]) =>
			(window as unknown as Record<string, (a: TrainsAsked) => Shown>)
				.showTrains!(asked),
		[asked] as const,
	)) as Shown;
	expect(complaints).toEqual([]);
	const file = join(
		import.meta.dirname,
		"../verification-reports/trains",
		`${name}.webp`,
	);
	mkdirSync(dirname(file), { recursive: true });
	writeFileSync(file, Buffer.from(shown.url.split(",")[1]!, "base64"));
	return shown;
}

test("every kind is drawn as a formation, from the side and the front", async ({
	page,
}) => {
	for (const name of trainNames) {
		const side = await keep(page, `${name}-side`, {
			name,
			cars: 3,
			view: "side",
		});
		expect(side.children).toBe(3);
		const kind = trainKinds[name];
		const ends = kind.power === "steam" || name === "tram" ? 1 : 2;
		expect(side.long).toBeCloseTo(
			kind.long * ends + kind.trailer * (3 - ends) + 0.7,
			5,
		);
		if (name !== "tram") expect(side.long).toBeGreaterThan(50);
		expect(side.colours).toBeGreaterThan(20);
		const front = await keep(page, `${name}-front`, {
			name,
			cars: 3,
			view: "front",
		});
		expect(front.error).toBe(0);
	}
});

test("the streetcar stands on the rails under the wire", async ({ page }) => {
	for (const view of ["street", "profile", "cab"] as const) {
		const single = await keep(page, `tram-${view}`, {
			name: "tram",
			cars: 1,
			view,
		});
		expect(single.error).toBe(0);
		expect(single.children).toBe(1);
		expect(single.long).toBeCloseTo(trainKinds.tram.long, 5);
		expect(single.colours).toBeGreaterThan(100);
	}
});
