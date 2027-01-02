import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, it } from "bun:test";

it("finishes an in-flight HTTP write after SIGTERM before closing SQLite", () => {
	const directory = mkdtempSync(path.join(tmpdir(), "studio-shutdown-"));
	try {
		const result = spawnSync(
			"bun",
			[
				"-e",
				`
import assert from "node:assert/strict";
import { Database } from "bun:sqlite";
import { sql } from "drizzle-orm";
const { shutdownHttpServer, bindHttpServerSignals, toHttpServer } = await import("./api/app/server.ts");
const { getAppRuntime } = await import("./api/app/hono.ts");
const runtime = await getAppRuntime();
await runtime.dbRuntime.client.write.execute(db => db.run(sql.raw("CREATE TABLE shutdown_probe(value TEXT)")));
let entered = false, closed = false, release, finished;
const gate = new Promise(resolve => { release = resolve; });
const exited = new Promise(resolve => { finished = resolve; });
const server = Bun.serve({ hostname: "127.0.0.1", port: 0, fetch: async () => {
 entered = true; await gate;
 await runtime.dbRuntime.client.write.execute(db => db.run(sql.raw("INSERT INTO shutdown_probe VALUES('committed')")));
 return new Response("finished");
}});
const deps = { getRuntime: async () => ({ ...runtime, dbRuntime: { ...runtime.dbRuntime, close: async () => { await runtime.dbRuntime.close(); closed = true; } } }), exit: finished };
const http = toHttpServer(server, 0);
const unbind = bindHttpServerSignals(http, signal => shutdownHttpServer(http, signal, deps));
const request = fetch("http://127.0.0.1:" + server.port);
while (!entered) await Bun.sleep(1);
process.kill(process.pid, "SIGTERM");
process.kill(process.pid, "SIGINT");
await Bun.sleep(15);
assert.equal(closed, false);
release();
assert.equal(await (await request).text(), "finished");
assert.equal(await exited, 0);
assert.equal(closed, true);
unbind();
const restored = new Database(process.env.DATABASE_URL, { readonly: true });
assert.equal(restored.query("SELECT value FROM shutdown_probe").get().value, "committed");
restored.close();
let started = false;
const stuck = Bun.serve({ hostname: "127.0.0.1", port: 0, fetch: () => { started = true; return new Promise(() => {}); } });
void fetch("http://127.0.0.1:" + stuck.port).catch(() => {});
while (!started) await Bun.sleep(1);
await shutdownHttpServer(toHttpServer(stuck, 0), "SIGTERM", { exit: code => { console.log("FORCED_EXIT=" + code); process.exit(code); }, timeoutMs: 20 });
`,
			],
			{
				encoding: "utf8",
				env: {
					...process.env,
					DATABASE_URL: path.join(directory, "app.sqlite"),
					NODE_ENV: "test",
				},
				timeout: 10_000,
			},
		);
		expect(result.status, result.stderr).toBe(1);
		expect(result.stdout).toContain('"event":"server_stopped"');
		expect(result.stdout).toContain("FORCED_EXIT=1");
	} finally {
		rmSync(directory, { recursive: true, force: true });
	}
}, 15_000);

it("tells whoever waits for the writer that the server goes, before it does", async () => {
	const directory = mkdtempSync(path.join(tmpdir(), "studio-shutdown-"));
	const free = Bun.serve({
		hostname: "127.0.0.1",
		port: 0,
		fetch: () => new Response(),
	});
	const { port } = free;
	await free.stop(true);
	const child = Bun.spawn(
		[
			"bun",
			"-e",
			`
const { startHttpServer, bindHttpServerSignals, toHttpServer } = await import("./api/app/server.ts");
const { getAppRuntime, createApp } = await import("./api/app/hono.ts");
const runtime = await getAppRuntime();
runtime.ask = (_, signal) => new Promise((_, reject) => {
 signal.addEventListener("abort", () => reject(signal.reason));
 process.send("asked");
});
const serve = options => toHttpServer(Bun.serve(options), options.port);
bindHttpServerSignals(startHttpServer(runtime.env, createApp(runtime).fetch, serve));
process.send("started");
`,
		],
		{
			env: {
				...process.env,
				DATABASE_URL: path.join(directory, "app.sqlite"),
				NODE_ENV: "test",
				PORT: String(port),
			},
			stdout: "ignore",
			stderr: "pipe",
			timeout: 10_000,
			ipc: (message) => heard.get(message)?.(),
		},
	);
	const heard = new Map<unknown, () => void>();
	const hears = (word: string) =>
		new Promise<void>((resolve) => heard.set(word, resolve));
	try {
		const asked = hears("asked");
		await hears("started");
		const site = `http://localhost:${port}`;
		const post = (path: string, body: object) =>
			fetch(`${site}/api/works${path}`, {
				method: "POST",
				headers: { "Content-Type": "application/json", Origin: site },
				body: JSON.stringify(body),
			});
		const { id } = await (await post("", {})).json();
		const waiting = post(`/${id}/ask`, { revision: 1, request: "驚いて" });
		await asked;
		child.kill("SIGTERM");
		const answer = await waiting;
		expect(await answer.json()).toEqual({
			message:
				"サーバーが入れ替わったため、書くのが途中で止まりました。もう一度頼んでください。",
		});
		expect(answer.status).toBe(503);
		expect(await child.exited).toBe(0);
	} finally {
		child.kill();
		rmSync(directory, { recursive: true, force: true });
	}
}, 15_000);
