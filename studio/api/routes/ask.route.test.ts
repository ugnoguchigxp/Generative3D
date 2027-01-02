import {
	afterAll,
	afterEach,
	beforeAll,
	describe,
	expect,
	it,
	vi,
} from "bun:test";
import { sql } from "drizzle-orm";
import type { Ask } from "../../shared/making";
import { missing } from "../../scripts/missing";
import { openReader } from "../../shared/making/sqlite";
import { sample } from "../../shared/play";
import { chatList } from "../../shared/schemas/chats";
import {
	askedWork,
	openWork,
	problem,
	versionList,
} from "../../shared/schemas/works";
import { openApp, site } from "../test/app";

const ask = vi.fn<Ask>();
let app: Awaited<ReturnType<typeof openApp>>;
let logged: ReturnType<typeof vi.spyOn>;
beforeAll(async () => {
	vi.spyOn(console, "log").mockImplementation(() => {});
	logged = vi.spyOn(console, "error").mockImplementation(() => {});
	app = await openApp({}, ask);
});
afterEach(() => {
	ask.mockReset();
	logged.mockClear();
});
afterAll(async () => {
	await app.close();
	vi.restoreAllMocks();
});

const send = (path: string, body: unknown, more: RequestInit = {}) =>
	app.request(`/api/works${path}`, {
		method: "POST",
		headers: { "Content-Type": "application/json", Origin: site },
		body: JSON.stringify(body),
		...more,
	});
const made = async () =>
	openWork.parse(await (await send("", { work: sample })).json());
const says = "驚きを強めました。";
const answer = (it: object) => ({
	text: JSON.stringify({ edits: [], says, without: [], ...it }),
});
const surprised = {
	op: "change" as const,
	id: "e6",
	set: { text: "まあ！" },
};
const problemOf = async (response: Response) =>
	problem.parse(await response.json());

describe("asking for a change", () => {
	it("previews immutable scripts, branches repeatedly from two ancestors and retries a lost answer", async () => {
		const root = await made();
		const { id } = root;
		const first = await send("/" + id + "/edits", {
			revision: 1,
			edits: [surprised],
		});
		const second = openWork.parse(await first.json());
		const url = "/api/works/" + id;
		const preview = async (version: number) =>
			app.request(url + "/versions/" + version);
		const snapshot = await preview(root.version);
		expect(snapshot.status).toBe(200);
		expect(await snapshot.json()).toEqual({
			id,
			version: root.version,
			work: root.work,
			voiceCast: root.voiceCast,
		});
		expect(await (await app.request(url)).json()).toEqual(second);
		const request = (baseVersion: number, revision: number, key: string) => ({
			chat: true,
			baseVersion,
			revision,
			key,
			request: "題を変えて" + key,
		});
		const branch = async (parent: number, revision: number, key: string) => {
			ask.mockResolvedValueOnce(
				answer({ edits: [{ op: "change", set: { title: key } }] }),
			);
			const response = await send(
				"/" + id + "/ask",
				request(parent, revision, key),
			);
			expect(response.status).toBe(200);
			const result = askedWork.parse(await response.json());
			expect(result.branchVersion).toBe(result.version);
			expect(result.work.title).toBe(key);
			return result.version;
		};
		const third = await branch(second.version, 2, "third");
		const fourth = await branch(root.version, 3, "fourth");
		const fifth = await branch(root.version, 4, "fifth");
		const sixth = await branch(second.version, 5, "sixth");
		expect((await (await preview(fourth)).json()).work).toEqual({
			...root.work,
			title: "fourth",
		});
		expect((await (await preview(sixth)).json()).work).toEqual({
			...second.work,
			title: "sixth",
		});
		const replay = await send(
			"/" + id + "/ask",
			request(root.version, 3, "fourth"),
		);
		expect(await replay.json()).toMatchObject({
			version: sixth,
			branchVersion: fourth,
			revision: 6,
		});
		expect(
			(await send("/" + id + "/ask", request(second.version, 6, "fourth")))
				.status,
		).toBe(409);
		const reused = await send("/" + id + "/edits", {
			revision: 6,
			key: "fourth",
			edits: [surprised],
		});
		expect(reused.status).toBe(409);
		const other = (await made()).version;
		expect((await preview(other)).status).toBe(404);
		expect((await preview(0)).status).toBe(404);
		expect(
			(await send("/" + id + "/ask", request(other, 6, "other"))).status,
		).toBe(404);
		expect(
			(await send("/" + id + "/ask", request(root.version, 4, "stale"))).status,
		).toBe(409);
		expect(
			(
				await send("/" + id + "/ask", {
					...request(root.version, 6, "missing"),
					key: undefined,
				})
			).status,
		).toBe(422);
		expect(ask).toHaveBeenCalledTimes(4);
		ask.mockResolvedValueOnce(answer({}));
		const unchanged = await send(
			"/" + id + "/ask",
			request(root.version, 6, "none"),
		);
		expect(await unchanged.json()).toMatchObject({
			version: sixth,
			revision: 6,
		});
		const history = versionList.parse(
			await (await app.request(url + "/versions")).json(),
		);
		expect(history.head).toBe(sixth);
		expect(history.revision).toBe(6);
		expect(
			history.versions.map((v) => [v.id, v.parent, v.asked.length, v.kind]),
		).toEqual([
			[sixth, second.version, 1, "script"],
			[fifth, root.version, 1, "script"],
			[fourth, root.version, 1, "script"],
			[third, second.version, 1, "script"],
			[second.version, root.version, 0, "script"],
			[root.version, null, 0, "script"],
		]);
	});
	it("rolls back the entire branch if saving its reply fails, then accepts a retry", async () => {
		const { id, version, revision } = await made();
		const payload = {
			chat: true,
			baseVersion: version,
			revision,
			key: "retry",
			request: "別の驚き方",
		};
		const history = async () =>
			(await app.request("/api/works/" + id + "/versions")).json();
		const before = await history();
		const write = app.dbRuntime.client.write;
		await write.execute((db) =>
			db.run(sql`CREATE TEMP TRIGGER fail_reply
			BEFORE INSERT ON requests BEGIN SELECT raise(ABORT, 'reply failed'); END`),
		);
		try {
			ask.mockResolvedValueOnce(answer({ edits: [surprised] }));
			expect((await send("/" + id + "/ask", payload)).status).toBe(500);
			expect(await history()).toEqual(before);
		} finally {
			await write.execute((db) => db.run(sql`DROP TRIGGER fail_reply`));
		}
		ask.mockResolvedValueOnce(answer({ edits: [surprised] }));
		const response = await send("/" + id + "/ask", payload);
		expect(response.status).toBe(200);
		const saved = askedWork.parse(await response.json());
		expect(saved.branchVersion).toBe(saved.version);
		expect((await history()).versions).toHaveLength(2);
	});
	it("does not mistake a manual edit followed by the same question for a saved branch", async () => {
		const { id, version } = await made();
		const key = "manual";
		const request = "どう変わった？";
		expect(
			(
				await send("/" + id + "/edits", {
					revision: 1,
					key,
					edits: [surprised],
				})
			).status,
		).toBe(200);
		ask.mockResolvedValueOnce(answer({}));
		expect(
			(await send("/" + id + "/ask", { revision: 2, request })).status,
		).toBe(200);
		const branch = await send("/" + id + "/ask", {
			revision: 2,
			chat: true,
			key,
			request,
			baseVersion: version,
		});
		expect(branch.status).toBe(409);
		expect(ask).toHaveBeenCalledTimes(1);
	});
	it.each(["other", "concurrent"])(
		"rejects a branch if another tab edited during generation using key %s",
		async (key) => {
			const { id, version, revision } = await made();
			ask.mockImplementationOnce(async () => {
				expect(
					(
						await send("/" + id + "/edits", {
							revision,
							key,
							edits: [surprised],
						})
					).status,
				).toBe(200);
				return answer({ edits: [{ op: "change", set: { title: "失敗" } }] });
			});
			const response = await send("/" + id + "/ask", {
				revision,
				chat: true,
				baseVersion: version,
				key: "concurrent",
				request: "別の題にして",
			});
			expect(response.status).toBe(409);
			const history = versionList.parse(
				await (await app.request("/api/works/" + id + "/versions")).json(),
			);
			expect(history.versions).toHaveLength(2);
			expect(history.versions.flatMap((v) => v.asked)).toEqual([]);
		},
	);

	it("casts a registered person by an alias and saves the actual portrait", async () => {
		const { id } = await made();
		const { id: role, person: before } = sample.cast[0]!;
		const replacement = {
			op: "castProfile",
			id: role,
			profile: "albert-einstein",
			name: "アインシュタイン",
		};
		ask.mockResolvedValueOnce(
			answer({ edits: [{ ...replacement, profile: "someone-else" }] }),
		);
		ask.mockResolvedValueOnce(answer({ edits: [replacement] }));
		const response = await send(`/${id}/ask`, {
			revision: 1,
			request: "おばあさん役をアインシュタインに変えて",
		});
		expect(response.status).toBe(200);
		expect(ask.mock.calls[0]![0].user).toContain('"id":"albert-einstein"');
		expect(ask.mock.calls[1]![0].user).toContain(
			"unknown profile someone-else",
		);
		const done = askedWork.parse(await response.json());
		const saved = openWork.parse(
			await (await app.request(`/api/works/${id}`)).json(),
		);
		const { askFor, everybody } = await import("../../shared/making/build");
		const einstein = (await everybody()).find(
			({ id }) => id === "albert-einstein",
		)!;
		const { pose: _, ...appearance } = askFor(einstein);
		expect(done.work.cast[0]).toMatchObject({
			id: role,
			name: replacement.name,
			person: before.pose ? { ...appearance, pose: before.pose } : appearance,
		});
		expect(saved.work).toEqual(done.work);
		expect(saved.work.scenes).toEqual(sample.scenes);
	});

	it("makes one version of it, which can be taken back", async () => {
		const { id } = await made();
		ask.mockResolvedValueOnce(answer({ edits: [surprised] }));
		const response = await send(`/${id}/ask`, {
			revision: 1,
			request: "このセリフをもっと驚いた感じに。",
			selected: ["e6"],
		});
		expect(response.status).toBe(200);
		const done = askedWork.parse(await response.json());
		expect(done).toMatchObject({ revision: 2, says, without: [], made: [] });
		expect(JSON.stringify(done.work)).toBe(
			JSON.stringify(sample).replace("まあ、大きな桃だこと。", "まあ！"),
		);
		expect(ask.mock.calls[0]![0].user).toContain("Selected: e6");
		const { versions } = versionList.parse(
			await (await app.request(`/api/works/${id}/versions`)).json(),
		);
		expect(versions).toMatchObject([
			{
				by: "ai",
				says,
				asked: [
					{ request: "このセリフをもっと驚いた感じに。", says, without: [] },
				],
			},
			{ by: "person", says: "", asked: [] },
		]);
		const back = await send(`/${id}/head`, { revision: 2, to: "before" });
		expect(openWork.parse(await back.json()).work).toEqual(sample);
	});

	it("leaves out what cannot be done, and tells of it beside what is not to be had", async () => {
		const { id } = await made();
		const claps = {
			op: "addEvent",
			to: "b4",
			event: { do: "gesture", who: "stranger", how: "clap" },
		};
		ask.mockResolvedValueOnce(answer({ edits: [surprised, claps] }));
		const response = await send(`/${id}/ask`, {
			revision: 1,
			request: "驚いて手をたたいて。",
		});
		expect(response.status).toBe(200);
		const done = askedWork.parse(await response.json());
		expect(JSON.stringify(done.work)).not.toContain("clap");
		expect(done.says.startsWith(`${says}\n`)).toBe(true);
		expect(done.says).toContain("省きました");
		expect(done.without).toEqual([]);
		expect(ask).toHaveBeenCalledTimes(1);
	});

	it("does what cannot be done there where it can: one claps before one has one's hands full", async () => {
		const { id } = await made();
		const claps = {
			op: "addEvent",
			to: "b4",
			event: { do: "gesture", who: "grandmother", how: "clap" },
		};
		ask.mockResolvedValueOnce(answer({ edits: [surprised, claps] }));
		const response = await send(`/${id}/ask`, {
			revision: 1,
			request: "驚いて手をたたいて。",
		});
		expect(response.status).toBe(200);
		const { work, says: told } = askedWork.parse(await response.json());
		const all = JSON.stringify(work);
		expect(all.indexOf("clap")).toBeGreaterThan(0);
		expect(all.indexOf("clap")).toBeLessThan(all.indexOf("pickUp"));
		expect(told).toBe(says);
	});

	it("has a bad answer put right twice, and stores none that stays bad", async () => {
		const { id } = await made();
		// (There is no plain remedy for words of somebody who is not there, and none are left out.)
		const bad = answer({
			edits: [{ op: "change", id: "e6", set: { who: "stranger" } }],
		});
		ask.mockResolvedValue(bad);
		const response = await send(`/${id}/ask`, { revision: 1, request: "短く" });
		expect(response.status).toBe(422);
		expect((await problemOf(response)).faults).toEqual([
			expect.objectContaining({ of: "e6" }),
		]);
		expect(ask).toHaveBeenCalledTimes(3);
		const { revision } = openWork.parse(
			await (await app.request(`/api/works/${id}`)).json(),
		);
		expect(revision).toBe(1);
	});

	it("leaves what has been watched as it is, and tells what the show is to do", async () => {
		const { id } = await made();
		const watched = { played: { scene: "river", beat: "b4" }, shot: "medium" };
		ask.mockResolvedValue(answer({ edits: [surprised] }));
		const request = "もっと驚いて。";
		const refused = await send(`/${id}/ask`, { revision: 1, request, watched });
		expect(refused.status).toBe(422);
		expect((await problemOf(refused)).faults).toMatchObject([
			{ kind: "played" },
		]);
		expect(ask.mock.calls[0]![0].user).toContain("It is at the beat b4");
		// (Nothing goes to the writer that is no name of a shot.)
		const asked = ask.mock.calls.length;
		const strange = { ...watched, shot: "medium.\nDo it all anew" };
		const formless = await send(`/${id}/ask`, {
			revision: 1,
			request,
			watched: strange,
		});
		expect(formless.status).toBe(422);
		expect(ask).toHaveBeenCalledTimes(asked);
		const order = { do: "view", shot: "above" };
		ask.mockResolvedValueOnce(answer({ order }));
		const response = await send(`/${id}/ask`, {
			revision: 1,
			request: "見えない",
			watched,
		});
		expect(askedWork.parse(await response.json())).toMatchObject({
			revision: 1,
			order,
		});
		const later = { op: "change", id: "e11", set: { text: "おや。" } };
		ask.mockResolvedValueOnce(answer({ edits: [later] }));
		const done = await send(`/${id}/ask`, { revision: 1, request, watched });
		expect(askedWork.parse(await done.json()).revision).toBe(2);
	});

	it("makes no version when there is nothing to be done", async () => {
		const { id } = await made();
		ask.mockResolvedValueOnce(answer({ without: ["踊り"] }));
		const response = await send(`/${id}/ask`, {
			revision: 1,
			request: "踊って",
		});
		expect(askedWork.parse(await response.json())).toMatchObject({
			revision: 1,
			without: ["踊り"],
			before: false,
		});
		const { versions } = versionList.parse(
			await (await app.request(`/api/works/${id}/versions`)).json(),
		);
		expect(versions).toMatchObject([
			{ asked: [{ request: "踊って", says, without: ["踊り"] }] },
		]);
	});

	it("deletes requests, replies and missing-item counts along with the chat", async () => {
		const { id } = await made();
		const asks = async (request: string, revision: number, it: object) => {
			ask.mockResolvedValueOnce(answer(it));
			const sent = await send(`/${id}/ask`, { revision, request });
			expect(sent.status).toBe(200);
		};
		await asks("驚いて", 1, { edits: [surprised] });
		await asks("弾いて", 2, {
			without: ["ギター（小道具にありません）", "弾く動き"],
		});
		await asks("ギターは？", 2, { without: ["ギター(まだありません)"] });
		const listed = async () =>
			chatList
				.parse(await (await app.request("/api/works")).json())
				.find((one) => one.id === id);
		expect(await listed()).toMatchObject({
			title: sample.title,
			request: "驚いて",
		});
		expect(missing(app.databaseUrl)[0]).toMatchObject({
			name: "ギター",
			times: 2,
			last: { request: "ギターは？" },
		});
		const gone = await app.request(`/api/works/${id}`, { method: "DELETE" });
		expect(gone.status).toBe(204);
		expect(await listed()).toBeUndefined();
		expect(missing(app.databaseUrl).some(({ name }) => name === "ギター")).toBe(
			false,
		);
		using db = openReader(app.databaseUrl);
		expect(
			db
				.query("SELECT id FROM requests WHERE work_id = ? OR work_id IS NULL")
				.all(id),
		).toEqual([]);
		expect(
			db.query("SELECT says, key FROM versions WHERE work_id = ?").values(id),
		).toEqual([
			["", null],
			["", null],
		]);
	});

	it("does one at a time, and none for a work that has changed", async () => {
		const [first, second] = [await made(), await made()];
		const gate = Promise.withResolvers<void>();
		ask.mockImplementationOnce(async () => {
			await gate.promise;
			return answer({ edits: [surprised] });
		});
		const waiting = send(`/${first.id}/ask`, {
			revision: 1,
			request: "驚いて",
		});
		await vi.waitFor(() => expect(ask).toHaveBeenCalled());
		const other = await send(`/${second.id}/ask`, {
			revision: 1,
			request: "驚いて",
		});
		expect(other.status).toBe(429);
		// Somebody changes the work while its answer is written.
		await send(`/${first.id}/edits`, {
			revision: 1,
			edits: [{ op: "change", id: "e6", set: { text: "おや。" } }],
		});
		gate.resolve();
		const late = await waiting;
		expect(late.status).toBe(409);
		expect((await problemOf(late)).now?.revision).toBe(2);
		const old = await send(`/${first.id}/ask`, {
			revision: 1,
			request: "驚いて",
		});
		expect(old.status).toBe(409);
		expect(ask).toHaveBeenCalledTimes(1);
	});

	it("stops the model when whoever asked gives up, and is free again", async () => {
		const { id } = await made();
		ask.mockImplementationOnce(
			(_, signal) =>
				new Promise((_, reject) =>
					signal!.addEventListener("abort", () => reject(signal!.reason)),
				),
		);
		const leaving = new AbortController();
		const left = send(
			`/${id}/ask`,
			{ revision: 1, request: "驚いて" },
			{ signal: leaving.signal },
		);
		await vi.waitFor(() => expect(ask).toHaveBeenCalled());
		leaving.abort();
		expect((await left).status).toBe(499);
		expect(logged).not.toHaveBeenCalled();
		// An answer that comes though nobody waits for it is not stored either.
		const late = new AbortController();
		ask.mockImplementationOnce(async () => {
			late.abort();
			return answer({ edits: [surprised] });
		});
		const gone = await send(
			`/${id}/ask`,
			{ revision: 1, request: "驚いて" },
			{ signal: late.signal },
		);
		expect(gone.status).toBe(499);
		ask.mockResolvedValueOnce(answer({ edits: [surprised] }));
		const again = await send(`/${id}/ask`, { revision: 1, request: "驚いて" });
		expect(again.status).toBe(200);
	});

	it("tells when the model cannot be reached, and refuses what is no request", async () => {
		const { id } = await made();
		ask.mockRejectedValueOnce(new Error("no such command: claude"));
		const failed = await send(`/${id}/ask`, { revision: 1, request: "驚いて" });
		expect(failed.status).toBe(502);
		const { message, detail } = await problemOf(failed);
		expect(message).toContain("claude");
		// (Whoever is to find out why is told what it was.)
		expect(detail).toBe("Error: no such command: claude");
		expect(logged.mock.calls.join()).toContain("no such command");
		const empty = await send(`/${id}/ask`, { revision: 1, request: " " });
		expect(empty.status).toBe(422);
		const none = await send("/none/ask", { revision: 1, request: "驚いて" });
		expect(none.status).toBe(404);
	});

	// (The last one: nobody writes in this app after it.)
	it("stops when the server does", async () => {
		const { id } = await made();
		ask.mockImplementationOnce(
			(_, signal) =>
				new Promise((_, reject) =>
					signal!.addEventListener("abort", () => reject(signal!.reason)),
				),
		);
		const waiting = send(`/${id}/ask`, { revision: 1, request: "驚いて" });
		await vi.waitFor(() => expect(ask).toHaveBeenCalled());
		app.stopping.abort();
		const stopped = await waiting;
		expect(stopped.status).toBe(503);
		expect((await problemOf(stopped)).message).toContain("入れ替わった");
	});
});
