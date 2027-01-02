import { afterEach, beforeEach, expect, it } from "bun:test";
import {
	existsSync,
	mkdtempSync,
	readdirSync,
	realpathSync,
	rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { launchDevBuild } from "./dev-cache";

let root: string;
let studio: string;
let builds: number;
const put = (name: string, value = "one") => Bun.write(join(root, name), value);
const dependencies = [
	"src/parts/tree-worker.ts",
	"src/props/assets/one.glb",
	"scripts/workshop.ts",
	"src/people/assets/people.bin",
	"scripts/play/tale.json",
	"studio/node_modules/library/index.js",
];
const make = async (build: string, inputs: Set<string>) => {
	builds++;
	for (const file of dependencies)
		if (existsSync(join(root, file))) inputs.add(join(root, file));
	await Bun.write(join(build, "server.js"), "api");
	await Bun.write(join(build, "server.js.map"), "map");
	await Bun.write(join(build, "web/index.html"), "page");
	await Bun.write(join(build, "web/assets/editor.js"), "editor");
};
const start = async (build: string) => {
	expect(await Bun.file(join(build, "server.js")).text()).toBe("api");
};
const launch = () => launchDevBuild(studio, true, make, start);

beforeEach(async () => {
	root = mkdtempSync(join(realpathSync(tmpdir()), "studio-cache-"));
	studio = join(root, "studio");
	builds = 0;
	await put("package.json", JSON.stringify({ name: "@eumenes/backdrops" }));
	await put("studio/package.json", "{}");
	await put("studio/web/index.html");
	await put("studio/api/app/server.ts");
	for (const file of dependencies) await put(file);
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

it("uses a successful build again across launches, but rebuilds on apply", async () => {
	const first = await launch();
	await put("studio/data/sqlite.db");
	await put("studio/.env", "PORT=6413");
	await put("verification-reports/check/result.txt");
	await put("scripts/another-tool/main.ts");
	await put("src/unused/theme.ts");
	expect(await launch()).toBe(first);
	expect(builds).toBe(1);
	const applied = await launchDevBuild(studio, false, make, start);
	expect(applied).not.toBe(first);
	expect(existsSync(first)).toBe(false);
	expect(await launch()).toBe(applied);
	expect(builds).toBe(2);
});

it("checks edits to a tale against the latest stage definitions on apply", async () => {
	await put("studio/drizzle/migration.sql");
	await put(
		"studio/scripts/build-dev.ts",
		await Bun.file(join(import.meta.dir, "build-dev.ts")).text(),
	);
	await put(
		"studio/scripts/build-api.ts",
		`
		export async function buildApi(out) {
			await Bun.write(out + "/server.js", "api");
			return { metafile: { inputs: { [Bun.resolveSync("../api/app/server.ts", import.meta.dir)]: {} } } };
		}
	`,
	);
	await put(
		"studio/scripts/build-web.ts",
		`
		import { mark } from "../../src/stage";
		export async function buildWeb(out, development, inputs) {
			inputs.add(Bun.resolveSync("../../src/stage.ts", import.meta.dir));
			const at = await Bun.file("../scripts/play/tale.json").json();
			if (at !== mark) throw new Error("no such mark: " + at);
			await Bun.write(out + "/index.html", at);
		}
	`,
	);
	const { buildDev } = await import(join(studio, "scripts/build-dev.ts"));
	const apply = () => launchDevBuild(studio, false, buildDev, start);
	await put("src/stage.ts", 'export const mark = "behind-table";');
	await put("scripts/play/tale.json", '"behind-table"');
	const first = await apply();
	await put("scripts/play/tale.json", '"table-left"');
	await expect(apply()).rejects.toThrow("no such mark: table-left");
	expect(existsSync(first)).toBe(true);
	await put("src/stage.ts", 'export const mark = "table-left";');
	const next = await apply();
	expect(await Bun.file(join(next, "web/index.html")).text()).toBe(
		"table-left",
	);
	const { files } = await Bun.file(join(next, ".ready")).json();
	expect(files).toContain("src/stage.ts");
	expect(files).toContain("studio/api/app/server.ts");
});

it("notices additions, same-length edits and removals on both sides of the studio", async () => {
	let previous = await launch();
	for (const file of [
		"studio/web/index.html",
		"studio/api/app/server.ts",
		"studio/shared/play.ts",
		"studio/scripts/build-web.ts",
		...dependencies,
		"browser/files.js",
		"catalog/people/archimedes.json",
		"scripts/cast/words.ts",
		"scripts/explain/page.html",
		"models/solar/earth.glb",
		"studio/bun.lock",
		"bun.lock",
		"studio/tsconfig.json",
	]) {
		await put(file, "two");
		const next = await launch();
		expect(next).not.toBe(previous);
		previous = next;
	}
	rmSync(join(root, "src/parts/tree-worker.ts"));
	expect(await launch()).not.toBe(previous);
});

it("rebuilds when an asset or source map is lost, the server is overwritten or the marker is broken", async () => {
	const first = await launch();
	rmSync(join(first, "web/assets/editor.js"));
	const second = await launch();
	await Bun.write(join(second, "server.js"), "bad");
	const third = await launch();
	rmSync(join(third, "server.js.map"));
	const fourth = await launch();
	await Bun.write(join(fourth, ".ready"), "partial");
	await launch();
	expect(builds).toBe(5);
});

it("keeps the last working build on failed builds and failed starts", async () => {
	const good = await launch();
	const fail = async () => {
		throw new Error("failed");
	};
	await expect(launchDevBuild(studio, true, make, fail)).rejects.toThrow(
		"failed",
	);
	expect(builds).toBe(1);
	await expect(launchDevBuild(studio, false, fail, start)).rejects.toThrow(
		"failed",
	);
	await expect(launchDevBuild(studio, false, make, fail)).rejects.toThrow(
		"failed",
	);
	expect(readdirSync(join(studio, "dist/dev-cache"))).toHaveLength(1);
	expect(await launch()).toBe(good);
});

it("does not reuse a build that overlapped a save", async () => {
	const mixed = await launchDevBuild(
		studio,
		true,
		async (build, inputs) => {
			await make(build, inputs);
			await put("src/people/assets/people.bin", "updated");
			await put("studio/web/new.ts");
		},
		start,
	);
	expect(await launch()).not.toBe(mixed);
});
