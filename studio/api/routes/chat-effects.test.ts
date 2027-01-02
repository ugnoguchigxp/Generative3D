import { expect, it } from "bun:test";
import { join } from "node:path";
import { openReader } from "../../shared/making/sqlite";
import { samples } from "../../shared/play";
import { repositoryRoot } from "../../shared/root";
import { createChatEffects } from "../modules/sounds/chat-effects";
import { openApp } from "../test/app";

const json = (value: unknown) => ({
	method: "POST",
	headers: { "Content-Type": "application/json" },
	body: JSON.stringify(value),
});
const sound = { kind: "action", target: "e5", preset: "steam-valve" } as const;
const rain = { kind: "ambient", target: "river", preset: "rain" } as const;
const music = { kind: "music", target: "@music", preset: "thinking" } as const;

it("saves the writer's valid sound choices on a version and renders only requested cues", async () => {
	let rendering = 0;
	const started = Promise.withResolvers<void>();
	const finish = Promise.withResolvers<void>();
	const bytes = await Bun.file(
		join(repositoryRoot(), "scripts/sound/samples/shelf/puts-1.mp3"),
	).bytes();
	const app = await openApp(
		{},
		async ({ user, schema }) => {
			if (!user.includes("Existing cues:"))
				return {
					text: JSON.stringify({
						edits: [],
						says: "音の指定はありません。",
						without: [],
					}),
				};
			expect(JSON.stringify(schema)).toContain("steam-valve");
			expect(JSON.stringify(schema)).toContain("thinking");
			const effectCues = user.includes("外す")
				? [sound, music].map(({ target }) => ({ kind: "clear", target }))
				: [
						sound,
						rain,
						music,
						{ ...music, target: "river" },
						{ ...music, preset: "unknown" },
						{ ...sound, target: "missing" },
						{ ...sound, preset: "unknown" },
					];
			return {
				text: JSON.stringify({
					edits: [],
					says: "音を調整しました。",
					without: [],
					effectCues,
				}),
			};
		},
		undefined,
		undefined,
		(folder) =>
			createChatEffects(folder, {
				version: async () => "fixture",
				render: async (cue) => {
					expect(cue).toEqual(cue.kind === "music" ? music : sound);
					rendering++;
					started.resolve();
					await finish.promise;
					return bytes;
				},
			}),
	);
	try {
		const { id, revision } = await (
			await app.request("/api/works", json({ work: samples[0] }))
		).json();
		const base = `/api/works/${id}`;
		const saved = await (
			await app.request(
				`${base}/ask`,
				json({ revision, request: "効果音を付けて", chat: true }),
			)
		).json();
		expect(saved.revision).toBe(revision + 1);
		expect(saved.effects).toEqual([sound, rain, music]);
		expect(rendering).toBe(0);
		const effect = (target: string, revision: number) =>
			app.request(`${base}/effect`, json({ revision, target }));
		expect((await effect(sound.target, revision)).status).toBe(409);
		expect((await effect("missing", saved.revision)).status).toBe(404);
		const both = Promise.all([
			effect(sound.target, saved.revision),
			effect(sound.target, saved.revision),
		]);
		await started.promise;
		const deferred = await effect(music.target, saved.revision);
		expect(deferred.status).toBe(204);
		expect(deferred.headers.get("Retry-After")).toBe("1");
		finish.resolve();
		for (const result of await both) {
			expect(result.headers.get("Content-Type")).toBe("audio/mpeg");
			expect(new Uint8Array(await result.arrayBuffer())).toEqual(bytes);
		}
		expect(rendering).toBe(1);
		const score = await effect(music.target, saved.revision);
		expect(score.headers.get("Content-Type")).toBe("audio/mpeg");
		expect(new Uint8Array(await score.arrayBuffer())).toEqual(bytes);
		expect(rendering).toBe(2);
		const removed = await (
			await app.request(
				`${base}/ask`,
				json({
					revision: saved.revision,
					request: "動作音とBGMを外す",
					chat: true,
				}),
			)
		).json();
		expect(removed.effects).toEqual([rain]);
		expect(
			(
				await app.request(
					base + "/effect",
					json({ version: saved.version, target: sound.target }),
				)
			).status,
		).toBe(200);
		expect(
			(
				await app.request(
					base + "/effect",
					json({
						version: saved.version,
						revision: removed.revision,
						target: sound.target,
					}),
				)
			).status,
		).toBe(422);
		expect((await effect(sound.target, removed.revision)).status).toBe(404);
		expect((await effect(music.target, removed.revision)).status).toBe(404);
		const restored = await (
			await app.request(
				`${base}/head`,
				json({ revision: removed.revision, to: "before" }),
			)
		).json();
		expect(restored.effects).toEqual([sound, rain, music]);
		expect((await effect(sound.target, restored.revision)).ok).toBe(true);
		expect((await effect(music.target, restored.revision)).status).toBe(200);
		expect(rendering).toBe(2);
		expect([...new Bun.Glob(`${id}/*.mp3`).scanSync(app.folder)]).toHaveLength(
			2,
		);
		expect((await app.request(base, { method: "DELETE" })).status).toBe(204);
		expect([...new Bun.Glob(`${id}/*`).scanSync(app.folder)]).toEqual([]);
		expect((await effect(sound.target, restored.revision)).status).toBe(404);
		using db = openReader(app.databaseUrl);
		expect(
			db
				.query("SELECT id FROM versions WHERE work_id = ? AND effects != '[]'")
				.all(id),
		).toEqual([]);
	} finally {
		finish.resolve();
		await app.close();
	}
});
