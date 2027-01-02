/** The API as the development server runs it, one file in `dist/`: it finds what it needs of the whole repository. */
import { expect, it } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { readAppEnv } from "../api/app/env";
import { runSqliteMigrations } from "../api/db/migrate-sqlite";
import { buildApi } from "./build-api";

const studio = resolve(import.meta.dir, "..");

it("exports a work and opens an episode for playback and editing without a port", async () => {
	mkdirSync(join(studio, "dist"), { recursive: true });
	const folder = mkdtempSync(join(studio, "dist/test-"));
	try {
		const env = {
			...process.env,
			NODE_ENV: "development",
			DATABASE_URL: join(folder, "studio.sqlite"),
			// (Nobody is looked for who speaks.)
			LARM_API_TOKEN: "",
		};
		const built = await buildApi(folder, join(studio, "api/app/hono.ts"));
		expect(built.success).toBe(true);
		expect(built.outputs.some(({ kind }) => kind === "sourcemap")).toBe(true);
		await runSqliteMigrations(readAppEnv(env));
		const work = await Bun.file(
			join(studio, "../test/fixtures/peach-river.json"),
		).json();
		const run = Bun.spawn(
			[
				process.execPath,
				"--eval",
				`import { createApp, getAppRuntime } from ${JSON.stringify(built.outputs.find(({ kind }) => kind === "entry-point")!.path)};
				const runtime = await getAppRuntime();
				const app = createApp(runtime);
				const origin = "http://localhost:" + runtime.env.port;
				const at = (path) => origin + "/api/works" + path;
				const episode = "the-fluff-robot";
				const menu = await app.request(origin + "/api/episodes");
				const { episodes } = await menu.json();
				const made = await app.request(at(""), {
					method: "POST",
					headers: { "Content-Type": "application/json", Origin: origin },
					body: ${JSON.stringify(JSON.stringify({ work }))},
				});
				const { id } = await made.json();
				const page = await app.request(at("/" + id + "/page"));
				const text = await page.text();
				const watched = await app.request(origin + "/episodes/" + episode);
				const player = await watched.text();
				const draft = await app.request(origin + "/api/episodes/" + episode + "/work", {
					method: "POST",
					headers: { Origin: origin },
				});
				console.log("answer:" + JSON.stringify({
					listed: episodes.some(({ id }) => id === episode),
					made: made.status,
					page: page.status,
					letters: text.length,
					named: text.includes("桃を拾う"),
					watched: watched.status,
					editor: player.includes("/episodes/" + episode + "/edit"),
					draft: draft.status,
					episode: (await draft.json()).episode,
				}));
				await runtime.dbRuntime.close();`,
			],
			{ cwd: studio, env, stdout: "pipe", stderr: "pipe" },
		);
		const [out, wrong] = await Promise.all([
			new Response(run.stdout).text(),
			new Response(run.stderr).text(),
			run.exited,
		]);
		const answer = /^answer:(.+)$/m.exec(out)?.[1];
		expect(answer, wrong).toBeDefined();
		const { letters, ...result } = JSON.parse(answer!);
		expect(result).toEqual({
			listed: true,
			made: 201,
			page: 200,
			named: true,
			watched: 200,
			editor: true,
			draft: 200,
			episode: "the-fluff-robot",
		});
		expect(letters).toBeGreaterThan(1_000_000);
	} finally {
		rmSync(folder, { recursive: true, force: true });
	}
}, 30_000);
