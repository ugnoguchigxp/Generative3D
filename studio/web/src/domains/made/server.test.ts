import { expect, it, vi } from "bun:test";
import { plan, seesaw } from "../../../../../test/fixtures/seesaw";
import { fakeServer } from "../../../test/server";
import { madeServerOf } from "./server";

it("sends requests for making and saving a model to the matching endpoints", async () => {
	const code = seesaw();
	const picture = { type: "image/jpeg", data: "YQ==" } as const;
	const request = "Explain a lever";
	const shown = { weak: ["pivot"], doubts: [] };
	const kept = fakeServer().opened();
	const responses = new Map<string, unknown>([
		["plan", plan],
		["write", { code }],
		["mend", { code }],
		["look", shown],
		["redraw", { drawing: "drawn" }],
		["keep", kept],
	]);
	const calls: { path: string; body: string; signal?: AbortSignal | null }[] =
		[];
	vi.stubGlobal(
		"fetch",
		vi.fn(async (url: string, init: RequestInit) => {
			calls.push({ path: url, body: String(init.body), signal: init.signal });
			if (url.endsWith("/view")) return new Response(null, { status: 204 });
			return Response.json(responses.get(url.slice(url.lastIndexOf("/") + 1)));
		}),
	);
	try {
		const server = madeServerOf("w1");
		const signal = new AbortController().signal;
		const write = { revision: 1, request, plan };
		expect(await server.plan({ revision: 1, request }, signal)).toEqual(plan);
		expect(await server.write(write, signal)).toEqual({ code });
		expect(
			await server.mend({ ...write, code, faults: ["pivot"] }, signal),
		).toEqual({ code });
		expect(
			await server.look(
				{ request, plan, picture, numbers: "2", changes: [] },
				signal,
			),
		).toEqual(shown);
		expect(
			await server.redraw(
				{ request, plan, picture, code, weak: shown.weak },
				signal,
			),
		).toEqual({ drawing: "drawn" });
		expect(await server.keep({ revision: 1, says: "Here it is" })).toEqual(
			kept,
		);
		const view = { version: 1, values: { far: 2 }, t: 0 };
		await server.view(view);
		expect(calls.map(({ path }) => path)).toEqual(
			["plan", "write", "mend", "look", "redraw", "keep", "view"].map(
				(name) => `/api/works/w1/made/${name}`,
			),
		);
		expect(calls.slice(0, 5).every((call) => call.signal === signal)).toBe(
			true,
		);
		expect(JSON.parse(calls.at(-1)!.body)).toEqual(view);
	} finally {
		vi.unstubAllGlobals();
	}
});
