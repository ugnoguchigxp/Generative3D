import { expect, it, vi } from "bun:test";
import { mkdtemp, realpath, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Hono } from "hono";
import { HttpError } from "../app/http-error";
import { createScenesRoute } from "./scenes.route";

const repository = vi.hoisted(() => vi.fn<() => string>());
vi.mock("../../shared/root", () => ({ repositoryRoot: repository }));

it("serves a catalog note and handles a checkout without a search index", async () => {
	const folder = await mkdtemp(join(tmpdir(), "studio-scenes-"));
	try {
		const root = await realpath(folder);
		repository.mockReturnValue(root);
		const note = "# Room\nA place to talk.\n";
		await Bun.write(join(root, "catalog/scenes/test-room.md"), note);
		const app = new Hono().route("/", createScenesRoute(true));
		app.onError((error) => {
			if (!(error instanceof HttpError)) throw error;
			return new Response(error.message, { status: error.status });
		});
		const search = await app.request("/search?q=%20room%20");
		expect(search.status).toBe(200);
		expect(search.headers.get("Cache-Control")).toBe("no-store");
		expect(await search.json()).toEqual({ mode: "text", hits: [] });
		for (const query of ["%20", "a".repeat(301)])
			expect((await app.request(`/search?q=${query}`)).status).toBe(400);

		const explanation = await app.request("/notes/test-room");
		expect(explanation.headers.get("Cache-Control")).toBe("no-store");
		expect(await explanation.text()).toBe(note);
		for (const name of ["missing-room", "test-room.md"])
			expect((await app.request(`/notes/${name}`)).status).toBe(404);
	} finally {
		await rm(folder, { recursive: true, force: true });
	}
});
