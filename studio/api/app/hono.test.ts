import * as nodeFs from "node:fs";
import fs from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { HTTPException } from "hono/http-exception";
import { beforeEach, describe, expect, it, vi } from "bun:test";
import { APP_CONFIG_DEFAULTS } from "../config/appDefaults";
import { keepPreviousWebAssets } from "./frontend-assets";
import { HttpError } from "./http-error";

const { port } = APP_CONFIG_DEFAULTS;
const site = `http://localhost:${port}`;

vi.mock("../db", () => ({
	createSqliteDbRuntime: vi.fn().mockReturnValue({
		client: { read: {}, write: { execute: vi.fn(), close: vi.fn() } },
		close: vi.fn(),
	}),
}));

vi.mock("../db/migrate-sqlite", () => ({ runSqliteMigrations: vi.fn() }));

vi.mock("./env", () => ({
	readAppEnv: vi.fn().mockReturnValue({
		nodeEnv: "test",
		host: "127.0.0.1",
		port,
		databaseUrl: "mock.db",
		larm: {},
	}),
}));

const { createApp, getAppRuntime } = await import("./hono");
const app = createApp(await getAppRuntime());
app.post("/api/test-app-error", () => {
	throw new HttpError(400, "Bad request");
});
app.post("/api/test-app-error-500", () => {
	throw new HttpError(500, "Persisted write failed");
});
app.post("/api/test-http-error", () => {
	throw new HTTPException(409, { message: "Conflict" });
});
app.post("/api/test-http-error-500", () => {
	throw new HTTPException(500, { message: "Upstream failed" });
});
app.post("/api/test-http-error-status-text", () => {
	throw new HTTPException(500, {
		res: new Response(null, {
			status: 500,
			statusText: "Upstream unavailable",
		}),
	});
});
app.post("/api/test-error", () => {
	throw new Error("Broken");
});

describe("hono app", () => {
	beforeEach(() => vi.restoreAllMocks());

	it("serves health with security headers", async () => {
		const response = await app.request(`${site}/api/health`);
		expect(response.status).toBe(200);
		expect(response.headers.get("Content-Security-Policy")).toContain(
			"default-src 'self'",
		);
		// (Else the pictures of a model would not be read, and nobody would be told.)
		expect(response.headers.get("Content-Security-Policy")).toContain(
			"connect-src 'self' blob:;",
		);
	});

	it("answers only who calls this machine by a name of its own", async () => {
		const status = async (url: string, host?: string) =>
			(await app.request(url, host === undefined ? {} : { headers: { host } }))
				.status;
		const health = `${site}/api/health`;
		for (const host of [
			`localhost:${port}`,
			`127.0.0.1:${port}`,
			`[::1]:${port}`,
		]) {
			expect(await status(`http://${host}/api/health`)).toBe(200);
			expect(await status("http://evil.example/api/health", host)).toBe(200);
		}
		for (const host of [
			"evil.example",
			`evil.example:${port}`,
			"localhost",
			"localhost:5174",
			`localhost.evil.example:${port}`,
			"",
		])
			expect(await status(health, host)).toBe(403);
		for (const path of ["/", "/assets/main.js", "/favicon.ico"])
			expect(await status(`http://evil.example:${port}${path}`)).toBe(403);
	});

	it("answers nobody on another machine, whatever they call this one", async () => {
		const from = async (address: string) => {
			const requestIP = () => ({ address });
			const url = `${site}/api/health`;
			return (await app.request(url, {}, { requestIP })).status;
		};
		for (const here of ["127.0.0.1", "::1", "::ffff:127.0.0.1"])
			expect(await from(here)).toBe(200);
		for (const other of ["203.0.113.9", "::ffff:203.0.113.9", "2001:db8::1"])
			expect(await from(other)).toBe(403);
	});

	it("reuses runtime dependencies", async () => {
		expect(await getAppRuntime()).toBe(await getAppRuntime());
	});

	it("retries runtime initialization after the first attempt fails", async () => {
		const { createSqliteDbRuntime } = await import("../db");
		const previous = globalThis.__studioRuntime__;
		globalThis.__studioRuntime__ = undefined;
		vi.mocked(createSqliteDbRuntime).mockImplementationOnce(() => {
			throw new Error("Database unavailable");
		});
		try {
			await expect(getAppRuntime()).rejects.toThrow("Database unavailable");
			const runtime = await getAppRuntime();
			expect(await getAppRuntime()).toBe(runtime);
		} finally {
			globalThis.__studioRuntime__ = previous;
		}
	});

	it("answers only the pages of its own port", async () => {
		const app = createApp({
			...(await getAppRuntime()),
			env: { ...(await getAppRuntime()).env, port: 5180 },
		});
		const status = async (method: string, Origin?: string) =>
			(
				await app.request("http://localhost:5180/api/health", {
					method,
					headers: {
						"Content-Type": "application/json",
						...(Origin !== undefined && { Origin }),
					},
				})
			).status;
		for (const own of [
			undefined,
			"http://localhost:5180",
			"http://127.0.0.1:5180",
		]) {
			expect(await status("GET", own)).toBe(200);
			expect(await status("POST", own)).toBe(404);
		}
		// (What runs at the usual port may be anything, once the studio is at another.)
		for (const other of [
			site,
			"https://localhost:5180",
			"http://evil.example",
			"null",
			"",
		])
			for (const method of ["GET", "POST", "OPTIONS"])
				expect(await status(method, other)).toBe(403);
	});

	it("serves the frontend and reports a missing build", async () => {
		vi.spyOn(fs, "readFile").mockResolvedValueOnce("<html>studio</html>");
		const page = await app.request(`${site}/`);
		expect(await page.text()).toBe("<html>studio</html>");
		expect(page.headers.get("Cache-Control")).toBe("no-cache");
		vi.spyOn(fs, "readFile").mockRejectedValueOnce(new Error("missing"));
		expect((await app.request(`${site}/missing-build`)).status).toBe(404);
	});

	it("serves the previous build's hashed assets after that build is removed", async () => {
		const root = await fs.mkdtemp(join(tmpdir(), "studio-previous-web-"));
		const prior = process.env.STUDIO_WEB_ROOT;
		const build = (name: string) => join(root, "dev-cache", `build-${name}`);
		const put = async (name: string, asset: string, code: string) => {
			await Bun.write(join(build(name), "server.js"), "server");
			await Bun.write(
				join(build(name), "web", "index.html"),
				"<html>studio</html>",
			);
			await Bun.write(join(build(name), "web", "assets", asset), code);
		};
		try {
			await put("first", "server-aaaaaaaa.js", "export const version = 1;");
			await Bun.write(join(build("first"), "web/assets/profiles.json"), "[]");
			await Bun.write(join(build("incomplete"), "server.js"), "server");
			expect(
				keepPreviousWebAssets(join(build("first"), "web")),
			).toBeUndefined();
			await put("older", "server-cccccccc.js", "export const version = 0;");
			await fs.utimes(join(build("older"), "web/index.html"), 1, 1);
			await put("second", "server-bbbbbbbb.js", "export const version = 2;");
			process.env.STUDIO_WEB_ROOT = join(build("second"), "web");
			expect(keepPreviousWebAssets(join(root, "web"))).toBeUndefined();
			const link = vi.spyOn(nodeFs, "linkSync").mockImplementationOnce(() => {
				throw new Error("hard link failed");
			});
			try {
				expect(() =>
					keepPreviousWebAssets(process.env.STUDIO_WEB_ROOT),
				).toThrow("hard link failed");
				expect((await fs.readdir(build("second"))).sort()).toEqual([
					"server.js",
					"web",
				]);
			} finally {
				link.mockRestore();
			}
			const previous = keepPreviousWebAssets(process.env.STUDIO_WEB_ROOT);
			const replaced = createApp(await getAppRuntime(), previous);
			await fs.rm(build("first"), { recursive: true });
			const old = await replaced.request(`${site}/assets/server-aaaaaaaa.js`);
			expect(old.headers.get("Content-Type")).toContain("javascript");
			expect(await old.text()).toBe("export const version = 1;");
			expect(
				await (
					await replaced.request(`${site}/assets/server-bbbbbbbb.js`)
				).text(),
			).toBe("export const version = 2;");
			expect(
				(await replaced.request(`${site}/assets/profiles.json`)).status,
			).toBe(404);
			expect(
				(await replaced.request(`${site}/assets/server-cccccccc.js`)).status,
			).toBe(404);
			expect(keepPreviousWebAssets(process.env.STUDIO_WEB_ROOT)).toBe(previous);

			await put("third", "server-cccccccc.js", "export const version = 3;");
			process.env.STUDIO_WEB_ROOT = join(build("third"), "web");
			const latest = createApp(
				await getAppRuntime(),
				keepPreviousWebAssets(process.env.STUDIO_WEB_ROOT),
			);
			await fs.rm(build("second"), { recursive: true });
			expect(
				(await latest.request(`${site}/assets/server-aaaaaaaa.js`)).status,
			).toBe(404);
			expect(
				(await latest.request(`${site}/assets/server-bbbbbbbb.js`)).status,
			).toBe(200);
		} finally {
			if (prior === undefined) delete process.env.STUDIO_WEB_ROOT;
			else process.env.STUDIO_WEB_ROOT = prior;
			await fs.rm(root, { recursive: true, force: true });
		}
	});

	it("rejects unknown API paths", async () => {
		expect((await app.request(`${site}/api/missing`)).status).toBe(404);
	});

	it("handles application, Hono, and generic errors", async () => {
		const request = (path: string) =>
			app.request(`${site}${path}`, {
				method: "POST",
				headers: { Origin: site },
			});
		const applicationError = await request("/api/test-app-error");
		expect(applicationError.status).toBe(400);
		expect(await applicationError.json()).toEqual({ message: "Bad request" });
		expect((await request("/api/test-http-error")).status).toBe(409);
		const generic = await request("/api/test-error");
		expect(generic.status).toBe(500);
		expect(JSON.stringify(await generic.json())).not.toContain("Broken");
	});

	it("uses the exception message when reading its body fails", async () => {
		const composedApp = createApp(await getAppRuntime());
		composedApp.post("/api/unreadable", () => {
			const body = new ReadableStream({
				start: (controller) => controller.error(new Error("Stream failed")),
			});
			throw new HTTPException(409, {
				message: "Conflict",
				res: new Response(body, { status: 409 }),
			});
		});
		const response = await composedApp.request(`${site}/api/unreadable`, {
			method: "POST",
			headers: { Origin: site },
		});
		expect(response.status).toBe(409);
		expect(await response.json()).toEqual({ message: "Conflict" });
	});

	it("logs server errors while preserving their public messages", async () => {
		const consoleError = vi
			.spyOn(console, "error")
			.mockImplementation(() => {});
		const request = (path: string) =>
			app.request(`${site}${path}`, {
				method: "POST",
				headers: { Origin: site },
			});

		try {
			const appError = await request("/api/test-app-error-500");
			expect(appError.status).toBe(500);
			expect(await appError.json()).toEqual({
				message: "Persisted write failed",
			});

			const httpError = await request("/api/test-http-error-500");
			expect(httpError.status).toBe(500);
			expect(await httpError.json()).toEqual({ message: "Upstream failed" });

			const statusTextError = await request("/api/test-http-error-status-text");
			expect(statusTextError.status).toBe(500);
			expect(await statusTextError.json()).toEqual({
				message: "Request failed",
			});
			expect(consoleError).toHaveBeenCalled();
		} finally {
			consoleError.mockRestore();
		}
	});
});
