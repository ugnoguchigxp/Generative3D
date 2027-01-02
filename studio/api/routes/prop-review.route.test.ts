import { expect, it } from "bun:test";
import { mkdtemp, realpath, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Hono } from "hono";
import { reviewFile } from "../../shared/making/prop-review";
import { HttpError } from "../app/http-error";
import { createPropReviewRoute } from "./prop-review.route";

it("saves just the checked files in the shared folder, keeps other choices, and detects changed GLBs", async () => {
	const root = await realpath(await mkdtemp(join(tmpdir(), "studio-review-")));
	const data = join(root, "data");
	const file = join(data, "prop-review.json");
	const glb = (name: string) => join(root, "src/props/modelled/assets", name);
	const api = () => {
		const app = new Hono().route("/", createPropReviewRoute(root, data));
		app.onError((error) => {
			if (!(error instanceof HttpError)) throw error;
			return new Response(error.message, { status: error.status });
		});
		return app;
	};
	const app = api();
	const item = (file: string) => ({
		file,
		prop: "casket",
		label: "飾り箱",
		hash: Bun.SHA256.hash(file, "hex"),
		partial: false,
		triangles: 6,
		description: "説明",
	});
	const a = item("casket-silver.glb");
	const b = item("casket-lead.glb");
	const select = async (row: typeof a, checked = true) =>
		(
			await app.request("/", {
				method: "PUT",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ ...row, checked }),
			})
		).status;
	try {
		expect((await app.request("/")).status).toBe(404);
		for (const row of [a, b]) await Bun.write(glb(row.file), row.file);
		await Bun.write(reviewFile(root), JSON.stringify([a, b]));
		expect(await (await app.request("/")).json()).toEqual({
			items: [a, b],
			checked: [],
		});
		expect(await Bun.file(file).exists()).toBe(false);
		expect(await (await app.request(`/${a.file}/${a.hash}`)).text()).toBe(
			a.file,
		);
		expect(await select(item("../outside.glb"))).toBe(422);
		expect(await select(item("unknown.glb"))).toBe(409);
		expect(await select(a)).toBe(204);
		expect(await select(b)).toBe(204);
		expect(await select(b)).toBe(204);
		expect(await (await api().request("/")).json()).toEqual({
			items: [a, b],
			checked: [a.file, b.file],
		});
		expect(await select(a, false)).toBe(204);
		expect(await Bun.file(file).json()).toEqual([
			{
				file: b.file,
				prop: b.prop,
				hash: b.hash,
				label: b.label,
				partial: false,
			},
		]);
		expect(await Bun.file(glb(a.file)).text()).toBe(a.file);
		const protectedItem = { ...b, partial: true };
		await Bun.write(reviewFile(root), JSON.stringify([a, protectedItem]));
		expect(await select(b)).toBe(409);
		expect(await (await app.request("/")).json()).toEqual({
			items: [a, protectedItem],
			checked: [],
		});
		expect(await (await app.request(`/${b.file}/${b.hash}`)).text()).toBe(
			b.file,
		);
		expect(await Bun.file(file).json()).toHaveLength(1);
		await Bun.write(glb(a.file), "new model");
		expect(await select(a)).toBe(409);
		await Bun.write(reviewFile(root), JSON.stringify([a]));
		expect(await (await app.request("/")).json()).toEqual({
			items: [a],
			checked: [],
		});
		expect(await select(b)).toBe(409);
	} finally {
		await rm(root, { recursive: true, force: true });
	}
});
