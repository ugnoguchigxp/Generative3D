import {
	afterAll,
	afterEach,
	beforeAll,
	describe,
	expect,
	it,
	vi,
} from "bun:test";
import { drawing, plan, seesaw } from "../../../test/fixtures/seesaw";
import { cagePath, type Ask } from "../../shared/making";
import { openReader } from "../../shared/making/sqlite";
import { sample } from "../../shared/play";
import { chatList } from "../../shared/schemas/chats";
import { openWork, problem, versionList } from "../../shared/schemas/works";
import { openApp, site } from "../test/app";

const ask = vi.fn<Ask>();
let app: Awaited<ReturnType<typeof openApp>>;
beforeAll(async () => {
	for (const way of ["log", "error"] as const)
		vi.spyOn(console, way).mockImplementation(() => {});
	app = await openApp({}, ask);
});
afterEach(() => ask.mockReset());
afterAll(async () => {
	await app.close();
	vi.restoreAllMocks();
});

const send = (path: string, body: unknown, method = "POST") =>
	app.request(`/api/works${path}`, {
		method,
		headers: { "Content-Type": "application/json", Origin: site },
		body: JSON.stringify(body),
	});
const made = async (work?: unknown) =>
	openWork.parse(await (await send("", { work })).json());
const opened = async (id: string) =>
	openWork.parse(await (await app.request(`/api/works/${id}`)).json());
const answers = (it: unknown) =>
	ask.mockResolvedValueOnce({ text: JSON.stringify(it) });
const model = { player: 1, code: seesaw(), plan, per: { force: 0.01 } };
const request = "シーソーはなぜつり合うの？";
const keeps = async (id: string, more: object = {}) =>
	openWork.parse(
		await (
			await send(`/${id}/made/keep`, {
				revision: 1,
				request,
				says: "はい。",
				model,
				...more,
			})
		).json(),
	);

describe("a model for a question", () => {
	it("deletes the model and view and keeps only actual scripts, even with a model at the head", async () => {
		using db = openReader(app.databaseUrl);
		const other = await made(sample);
		for (const initial of [await made(), await made(sample)]) {
			const { id } = initial;
			const { version } = await keeps(id);
			const view = { version, values: { far: 2 }, t: 1.5, wrong: true };
			expect((await send(`/${id}/made/view`, view, "PUT")).status).toBe(204);
			expect(
				(await app.request(`/api/works/${id}`, { method: "DELETE" })).status,
			).toBe(204);
			for (const table of ["requests", "views"])
				expect(
					db.query(`SELECT work_id FROM ${table} WHERE work_id = ?`).all(id),
				).toEqual([]);
			const hasScript = initial.work.scenes.length > 0;
			expect(
				db.query("SELECT id, model FROM versions WHERE work_id = ?").values(id),
			).toEqual(hasScript ? [[initial.version, null]] : []);
			expect(
				db.query("SELECT head FROM works WHERE id = ?").values(id),
			).toEqual(hasScript ? [[initial.version]] : []);
		}
		expect(await opened(other.id)).toEqual(other);
	});

	it("rejects a model payload larger than the body limit before asking", async () => {
		const { id } = await made();
		const response = await send(`/${id}/made/plan`, {
			revision: 1,
			request: "a".repeat(4 * 1024 * 1024),
		});
		expect(response.status).toBe(413);
		expect(await response.json()).toEqual({
			message: "送られた物が大き過ぎます（4 MB まで）。",
		});
		expect(ask).not.toHaveBeenCalled();
	});

	it("is planned with what is there and what was said", async () => {
		const { id } = await made();
		answers(plan);
		const first = await send(`/${id}/made/plan`, { revision: 1, request });
		expect(await first.json()).toEqual(plan);
		expect(ask.mock.calls[0]![0].user).toContain("今見えている物：無し");

		await keeps(id);
		answers({ ...plan, kind: "values", set: [{ name: "far", value: 2 }] });
		const next = await send(`/${id}/made/plan`, {
			revision: 2,
			request: "遠くなら？",
			model: {
				params: {
					far: {
						label: "重りの位置",
						unit: "m",
						min: 0,
						max: 2,
						step: 0.1,
						initial: 1,
					},
				},
				quantities: { turning: { label: "回す強さ", unit: "N·m" } },
				assumes: [],
				values: { far: 1 },
			},
		});
		expect(next.status).toBe(200);
		const { user } = ask.mock.calls[1]![0];
		for (const part of [request, "はい。", "シーソーのつり合い", '{"far":1}'])
			expect(user).toContain(part);
	});

	it("is written, mended, looked at and drawn anew by whoever is asked, and never kept by that", async () => {
		const { id } = await made();
		const about = { revision: 1, request, plan };
		const picture = { type: "image/jpeg" as const, data: "AAAA" };
		for (const [way, body, answer] of [
			["write", about, { code: "one" }],
			["mend", { ...about, code: "one", faults: ["dark"] }, { code: "two" }],
			[
				"look",
				{ request, plan, numbers: "1", picture, changes: ["遠く"] },
				{ weak: ["小さい"], doubts: [] },
			],
			[
				"redraw",
				{ request, plan, code: "two", weak: ["小さい"], picture },
				{ drawing },
			],
		] as const) {
			answers(answer);
			const response = await send(`/${id}/made/${way}`, body);
			expect([way, response.status, await response.json()]).toEqual([
				way,
				200,
				answer,
			]);
		}
		expect(ask.mock.calls[2]![0].picture).toEqual(picture);
		expect((await opened(id)).revision).toBe(1);
		// Written anew, it is told of the one that is there.
		await keeps(id);
		answers({ code: "three" });
		await send(`/${id}/made/write`, {
			...about,
			revision: 2,
			values: { far: 2 },
		});
		expect(ask.mock.calls[4]![0].user).toContain(seesaw());
	});

	it("is a version, over scenes that stay, with how it was looked at last", async () => {
		const { id, work } = await made(sample);
		const { revision, version, ...open } = await keeps(id);
		expect([revision, open.model, open.work]).toEqual([
			2,
			model,
			work,
		] as never);
		expect(open.view).toBeUndefined();
		const view = { version, values: { far: 2 }, t: 1.5, wrong: true };
		expect((await send(`/${id}/made/view`, view, "PUT")).status).toBe(204);
		expect((await opened(id)).view).toEqual(view);
		// (Of another version it says nothing.)
		await send(
			`/${id}/made/view`,
			{ ...view, version: version - 1, t: 9 },
			"PUT",
		);
		expect((await opened(id)).view).toEqual(view);
		const chats = chatList.parse(
			await (await app.request("/api/works")).json(),
		);
		expect(chats.find((it) => it.id === id)!.title).toBe("シーソーのつり合い");

		await send(`/${id}/head`, { revision: 2, to: "before" });
		const back = await opened(id);
		expect([back.model, back.view]).toEqual([undefined, undefined]);
		await send(`/${id}/head`, { revision: 3, to: "after" });
		expect((await opened(id)).view).toEqual(view);
		// Asked for a scene, the scenes are there again.
		answers({
			edits: [{ op: "change", id: "e6", set: { text: "まあ！" } }],
			says: "驚かせました。",
			without: [],
		});
		const scene = await send(`/${id}/ask`, {
			revision: 4,
			chat: true,
			request: "驚かせて",
		});
		expect(openWork.parse(await scene.json()).model).toBeUndefined();
	});

	it("makes way for scenes that are asked for, even if nothing of them is changed", async () => {
		const { id } = await made(sample);
		await keeps(id);
		answers({ edits: [], says: "場面に戻しました。", without: [] });
		const answer = await send(`/${id}/ask`, {
			revision: 2,
			request: "さっきの場面を見せて",
			chat: true,
		});
		expect(answer.status).toBe(200);
		const now = await opened(id);
		expect([now.revision, now.model]).toEqual([3, undefined]);
		expect(now.work).toEqual(sample);
	});

	it("leaves what was answered in words, however long, and is kept once", async () => {
		const { id, version } = await made();
		const says = "長い答え。".repeat(100);
		expect((await keeps(id, { says, model: undefined })).version).toBe(version);
		const [once, twice] = [
			await keeps(id, { key: "k" }),
			await keeps(id, { key: "k" }),
		];
		expect(twice.version).toBe(once.version);
		const { versions } = versionList.parse(
			await (await app.request(`/api/works/${id}/versions`)).json(),
		);
		expect(versions.at(-1)!.asked).toEqual([{ request, says, without: [] }]);
	});

	it("is not made for an older version, for what is not there, or by an AI that does not answer", async () => {
		const { id } = await made();
		await keeps(id);
		const late = await send(`/${id}/made/plan`, { revision: 1, request });
		expect(late.status).toBe(409);
		expect(problem.parse(await late.json()).now!.revision).toBe(2);
		expect(
			(await send(`/${id}/made/keep`, { revision: 1, says: "", model })).status,
		).toBe(409);
		expect(
			(await send("/none/made/keep", { revision: 1, says: "", model })).status,
		).toBe(404);
		expect(
			(
				await send(`/${id}/made/keep`, {
					revision: 2,
					says: "",
					model: { ...model, player: 2 },
				})
			).status,
		).toBe(422);
		ask.mockRejectedValueOnce(new Error("claude ended with 1"));
		const none = await send(`/${id}/made/plan`, { revision: 2, request });
		expect(none.status).toBe(502);
		expect(problem.parse(await none.json()).detail).toContain(
			"claude ended with 1",
		);
	});

	it("is written one at a time, while another may be looked at", async () => {
		const { id } = await made();
		const long = Promise.withResolvers<Awaited<ReturnType<Ask>>>();
		ask.mockReturnValueOnce(long.promise);
		const first = send(`/${id}/made/plan`, { revision: 1, request });
		await vi.waitFor(() => expect(ask).toHaveBeenCalledTimes(1));
		expect(
			(await send(`/${id}/ask`, { revision: 1, chat: true, request })).status,
		).toBe(429);
		answers({ weak: [], doubts: [] });
		const looked = await send(`/${id}/made/look`, {
			request,
			plan,
			numbers: "1",
			picture: { type: "image/jpeg", data: "AAAA" },
		});
		expect(looked.status).toBe(200);
		long.resolve({ text: JSON.stringify(plan) });
		expect((await first).status).toBe(200);
	});
});

it("gives the cage a policy of its own", async () => {
	const cage = await app.request(cagePath);
	expect(cage.headers.get("Content-Security-Policy")).toStartWith(
		"sandbox allow-scripts; default-src 'none'",
	);
	expect(cage.headers.get("Access-Control-Allow-Origin")).toBeNull();
	expect(
		(await app.request("/api/health")).headers.get("Content-Security-Policy"),
	).not.toContain("sandbox");
});
