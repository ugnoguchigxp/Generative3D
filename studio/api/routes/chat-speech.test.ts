import { expect, it } from "bun:test";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { chatLines, defaultChatVoices } from "../../shared/chat-speech";
import { secondsOfMp3 } from "../../shared/making";
import { samples } from "../../shared/play";
import { repositoryRoot } from "../../shared/root";
import {
	createChatSpeech,
	googleChatSpeech,
	googleChatVoices,
} from "../modules/sounds/chat-speech";
import { openWork } from "../../shared/schemas/works";
import { openApp } from "../test/app";

const json = (body: unknown) => ({
	method: "POST",
	headers: { "Content-Type": "application/json" },
	body: JSON.stringify(body),
});

it("keeps unclassified new voices available for manual selection and checks known voice labels", async () => {
	const list = googleChatVoices("fixture", async () =>
		Response.json({
			voices: [
				{ name: "ja-JP-Chirp3-HD-Charon", ssmlGender: "MALE" },
				{ name: "ja-JP-Chirp3-HD-Aoede", ssmlGender: "FEMALE" },
				{ name: "ja-JP-Chirp3-HD-Puck", ssmlGender: "FEMALE" },
				{ name: "ja-JP-Chirp3-HD-Unknown" },
			],
		}),
	);
	expect(await list()).toEqual([
		"ja-JP-Chirp3-HD-Charon",
		"ja-JP-Chirp3-HD-Aoede",
		"ja-JP-Chirp3-HD-Unknown",
	]);
});

it("does not read an unassigned role in the narrator's voice and permits a manual choice", async () => {
	const cast = Array.from({ length: 17 }, (_, i) => ({
		id: "actor" + i,
		name: "役" + i,
		person: { sex: 1 },
	}));
	const source = samples[0]!;
	const work = {
		...source,
		cast,
		scenes: [
			{
				...source.scenes[0]!,
				begins: { at: { actor0: "washing-place" } },
				beats: cast.map(({ id }, i) => ({
					id: "beat" + i,
					events: [{ id: "line" + i, do: "say", who: id, text: "どうぞ。" }],
				})),
			},
		],
	};
	const app = await openApp();
	try {
		const opened = openWork.parse(
			await (await app.request("/api/works", json({ work }))).json(),
		);
		const base = `/api/works/${opened.id}`;
		const { revision, voiceCast } = opened;
		const missing = cast.findIndex(
			({ id }) => !voiceCast!.some((v) => v.role === id),
		);
		expect(missing).toBeGreaterThanOrEqual(0);
		const skipped = await app.request(
			base + "/speech",
			json({ revision, event: "line" + missing }),
		);
		expect(skipped.status).toBe(422);
		const selected = { role: cast[missing]!.id, voice: "ja-JP-Chirp3-HD-Leda" };
		const saved = openWork.parse(
			await (
				await app.request(base + "/voice-cast", json({ revision, ...selected }))
			).json(),
		);
		expect(saved.voiceCast).toContainEqual(selected);
		expect(saved.voiceCast).toHaveLength(18);
	} finally {
		await app.close();
	}
});

it("synthesizes a saved line once, serves the MP3 and removes the cache with the chat", async () => {
	const work = samples[0]!;
	const line = chatLines(work)[0]!;
	const mp3 = Bun.file(
		join(repositoryRoot(), "scripts/sound/samples/shelf/puts-1.mp3"),
	);
	const bytes = Buffer.from(await mp3.bytes());
	const durationTag = bytes.indexOf("Info");
	expect(durationTag).toBeGreaterThan(0);
	bytes.fill(0, durationTag, durationTag + 4);
	expect(secondsOfMp3(bytes)).toBeUndefined();
	const begun = Promise.withResolvers<void>();
	const release = Promise.withResolvers<void>();
	let requests = 0;
	const provider = googleChatSpeech("fixture", async (url, init) => {
		expect(url).toBe("https://texttospeech.googleapis.com/v1/text:synthesize");
		expect(new Headers(init.headers).get("x-goog-api-key")).toBe("fixture");
		expect(JSON.parse(String(init.body)).input).toEqual({ text: line.read });
		expect(init.redirect).toBe("error");
		requests++;
		begun.resolve();
		await release.promise;
		return Response.json({ audioContent: bytes.toBase64() });
	});
	const app = await openApp({}, undefined, undefined, (folder) =>
		createChatSpeech(folder, provider),
	);
	try {
		const { id, revision, version } = await (
			await app.request("/api/works", json({ work }))
		).json();
		const path = `/api/works/${id}/speech`;
		expect(
			(
				await app.request(
					path,
					json({ revision: revision + 1, event: line.id }),
				)
			).status,
		).toBe(409);
		expect(
			(await app.request(path, json({ revision, event: "unknown" }))).status,
		).toBe(404);
		const first = app.request(path, json({ revision, event: line.id }));
		await begun.promise;
		const second = app.request(path, json({ revision, event: line.id }));
		release.resolve();
		for (const response of await Promise.all([first, second])) {
			expect(response.headers.get("Content-Type")).toBe("audio/mpeg");
			expect(Buffer.from(await response.arrayBuffer())).toEqual(bytes);
		}
		const cached = await app.request(path, json({ revision, event: line.id }));
		expect((await cached.arrayBuffer()).byteLength).toBe(bytes.length);
		expect(
			(
				await app.request(
					"/api/works/" + id + "/edits",
					json({
						revision,
						edits: [{ op: "change", set: { title: "次の版" } }],
					}),
				)
			).ok,
		).toBe(true);
		const past = await app.request(path, json({ version, event: line.id }));
		expect(Buffer.from(await past.arrayBuffer())).toEqual(bytes);
		expect(
			(await app.request(path, json({ version, revision, event: line.id })))
				.status,
		).toBe(422);
		expect(requests).toBe(1);
		expect([...new Bun.Glob(`${id}/*.mp3`).scanSync(app.folder)]).toHaveLength(
			1,
		);
		expect(
			(await app.request(`/api/works/${id}`, { method: "DELETE" })).status,
		).toBe(204);
		expect([...new Bun.Glob(`${id}/*`).scanSync(app.folder)]).toEqual([]);
	} finally {
		await app.close();
	}
});

it("reopens a session with its saved MP3 offline, regenerates corrupt audio and deletes both sound folders", async () => {
	const app = await openApp();
	try {
		const work = samples[0]!;
		const line = chatLines(work)[0]!;
		const { id, revision, voiceCast } = openWork.parse(
			await (await app.request("/api/works", json({ work }))).json(),
		);
		const voice = voiceCast!.find(
			({ role }) => role === (line.who ?? null),
		)!.voice;
		const base = `/api/works/${id}`;
		const listen = () =>
			app.request(base + "/speech", json({ revision, event: line.id }));
		const folder = join(app.folder, "voices/chat");
		const effects = join(app.folder, "sound-effects/chat");
		const bytes = await Bun.file(
			join(repositoryRoot(), "scripts/sound/samples/shelf/puts-1.mp3"),
		).bytes();
		let calls = 0;
		const record = () =>
			createChatSpeech(folder, async () => {
				calls++;
				return bytes;
			}).make(id, line.read, () => {}, voice);

		// The app has no Google key and sees only the files saved by the earlier instance.
		const saved = await record();
		expect(new Uint8Array(await (await listen()).arrayBuffer())).toEqual(bytes);
		await record();
		expect(calls).toBe(1);
		await Bun.write(saved.name!, "damaged");
		expect((await listen()).status).toBe(204);
		expect(await (await record()).bytes()).toEqual(bytes);
		expect(calls).toBe(2);

		await Bun.write(join(folder, id, "unfinished.mp3.part"), "partial");
		await Bun.write(join(effects, id, "rain.wav"), "rain");
		await Bun.write(join(folder, "other", "keep.mp3"), bytes);
		expect((await app.request(base, { method: "DELETE" })).status).toBe(204);
		expect((await listen()).status).toBe(404);
		expect(existsSync(join(folder, id))).toBe(false);
		expect(existsSync(join(effects, id))).toBe(false);
		expect(existsSync(join(folder, "other", "keep.mp3"))).toBe(true);
	} finally {
		await app.close();
	}
});

it("does not recreate a file when a chat is deleted during synthesis", async () => {
	const work = samples[0]!;
	const event = chatLines(work)[0]!.id;
	const begun = Promise.withResolvers<void>();
	const app = await openApp({}, undefined, undefined, (folder) =>
		createChatSpeech(folder, async (_, signal) => {
			begun.resolve();
			await new Promise<void>((resolve) =>
				signal.addEventListener("abort", () => resolve(), { once: true }),
			);
			return Bun.file(
				join(repositoryRoot(), "scripts/sound/samples/shelf/puts-1.mp3"),
			).bytes();
		}),
	);
	try {
		const { id, revision } = await (
			await app.request("/api/works", json({ work }))
		).json();
		const making = app.request(
			`/api/works/${id}/speech`,
			json({ revision, event }),
		);
		await begun.promise;
		expect(
			(await app.request(`/api/works/${id}`, { method: "DELETE" })).status,
		).toBe(204);
		expect((await making).ok).toBe(false);
		expect([...new Bun.Glob(`${id}/*`).scanSync(app.folder)]).toEqual([]);
	} finally {
		await app.close();
	}
});

it("offers the confirmed voices when Google's catalog is temporarily unavailable", async () => {
	const app = await openApp();
	try {
		let calls = 0;
		const send = async () => {
			calls++;
			return new Response("Limit exceeded", { status: 429 });
		};
		const speech = createChatSpeech(
			app.folder,
			googleChatSpeech("fixture", send),
			googleChatVoices("fixture", send),
		);
		expect(await speech.voices()).toEqual(defaultChatVoices);
		expect(await speech.voices()).toEqual(defaultChatVoices);
		const work = samples[0]!;
		const event = chatLines(work)[0]!.id;
		const opened = openWork.parse(
			await (await app.request("/api/works", json({ work }))).json(),
		);
		const unavailable = await app.request(
			`/api/works/${opened.id}/speech`,
			json({ revision: opened.revision, event }),
		);
		expect(unavailable.status).toBe(204);
		await expect(
			speech.make(opened.id, "あ".repeat(1667), () => {}),
		).rejects.toMatchObject({ status: 422 });
		expect(calls).toBe(1);
	} finally {
		await app.close();
	}
});

it("keeps distinct Google voices with the roles through edits and version changes", async () => {
	const source = samples[0]!;
	const scene = source.scenes[0]!;
	const text = "おはよう。";
	const work = {
		...source,
		cast: [...source.cast, { ...source.cast[0]!, id: "visitor", name: "客" }],
		scenes: [
			{
				...scene,
				begins: { at: { ...scene.begins?.at, visitor: "shallows" } },
				beats: [
					{ id: "b1", events: [{ id: "e1", do: "narrate", text }] },
					{
						id: "b2",
						events: [{ id: "e2", do: "say", who: "grandmother", text }],
					},
					{ id: "b3", events: [{ id: "e3", do: "say", who: "visitor", text }] },
					{
						id: "b4",
						events: [{ id: "e4", do: "narrate", as: "grandmother", text }],
					},
				],
			},
		],
	};
	const narrator = "ja-JP-Chirp3-HD-Kore";
	const grandmother = "ja-JP-Chirp3-HD-Pulcherrima";
	const visitor = "ja-JP-Chirp3-HD-Vindemiatrix";
	const chosen = "ja-JP-Chirp3-HD-Puck";
	const bytes = await Bun.file(
		join(repositoryRoot(), "scripts/sound/samples/shelf/puts-1.mp3"),
	).bytes();
	const made: string[] = [];
	let listings = 0;
	const speech = googleChatSpeech("fixture", async (_, init) => {
		const body = JSON.parse(String(init.body));
		expect(body.input.text).toBe(text);
		expect(body.voice.languageCode).toBe("ja-JP");
		made.push(body.voice.name);
		return Response.json({ audioContent: bytes.toBase64() });
	});
	const list = googleChatVoices("fixture", async (url, init) => {
		expect(url).toBe(
			"https://texttospeech.googleapis.com/v1/voices?languageCode=ja-JP",
		);
		expect(new Headers(init.headers).get("x-goog-api-key")).toBe("fixture");
		listings++;
		return Response.json({
			voices: [
				chosen,
				narrator,
				grandmother,
				visitor,
				narrator,
				"en-US-Chirp3-HD-Puck",
			].map((name) => ({ name })),
		});
	});
	const app = await openApp({}, undefined, undefined, (folder) =>
		createChatSpeech(folder, speech, list),
	);
	try {
		const opened = openWork.parse(
			await (await app.request("/api/works", json({ work }))).json(),
		);
		const base = `/api/works/${opened.id}`;
		const options = await Promise.all([
			app.request(`${base}/voice-cast`),
			app.request(`${base}/voice-cast`),
		]);
		for (const response of options) {
			expect(response.status).toBe(200);
			expect(await response.json()).toEqual(
				[visitor, grandmother, narrator, chosen].sort(),
			);
		}
		expect(listings).toBe(1);
		const original = [
			{ role: null, voice: narrator },
			{ role: "grandmother", voice: grandmother },
			{ role: "visitor", voice: visitor },
		];
		expect(opened.voiceCast).toEqual(original);
		const hear = async (revision: number, events: string[]) => {
			for (const event of events) {
				const response = await app.request(
					`${base}/speech`,
					json({ revision, event }),
				);
				expect(response.headers.get("Content-Type")).toBe("audio/mpeg");
				expect(await response.arrayBuffer()).toHaveProperty(
					"byteLength",
					bytes.length,
				);
			}
		};
		await hear(opened.revision, ["e1", "e2", "e3", "e4"]);
		expect(made).toEqual([narrator, grandmother, visitor]);
		const select = (revision: number, role: string | null, voice: string) =>
			app.request(`${base}/voice-cast`, json({ revision, role, voice }));
		expect(
			(await select(opened.revision, "grandmother", narrator)).status,
		).toBe(422);
		expect(
			(await select(opened.revision, "grandmother", "ja-JP-Chirp3-HD-Orus"))
				.status,
		).toBe(422);
		expect((await select(opened.revision, "unknown", chosen)).status).toBe(404);
		const changed = openWork.parse(
			await (await select(opened.revision, "grandmother", chosen)).json(),
		);
		expect(changed.revision).toBe(opened.revision + 1);
		expect((await select(opened.revision, "grandmother", chosen)).status).toBe(
			409,
		);
		const same = openWork.parse(
			await (await select(changed.revision, "grandmother", chosen)).json(),
		);
		expect(same.revision).toBe(changed.revision);
		await hear(changed.revision, ["e1", "e4", "e2", "e3"]);
		expect(made).toEqual([narrator, grandmother, visitor, chosen]);

		const edited = openWork.parse(
			await (
				await app.request(
					`${base}/edits`,
					json({
						revision: changed.revision,
						edits: [
							{ op: "change", id: "grandmother", set: { name: "祖母" } },
							{
								op: "addCast",
								person: { id: "neighbor", name: "隣人", person: {} },
							},
						],
					}),
				)
			).json(),
		);
		const saved = openWork.parse(await (await app.request(base)).json());
		expect(saved.voiceCast).toEqual([
			{ role: null, voice: narrator },
			{ role: "grandmother", voice: chosen },
			{ role: "visitor", voice: visitor },
			{ role: "neighbor", voice: "ja-JP-Chirp3-HD-Charon" },
		]);
		expect(saved.work.cast[0]?.name).toBe("祖母");
		expect(saved.revision).toBe(edited.revision);
		await hear(saved.revision, ["e4"]);
		expect(made).toEqual([narrator, grandmother, visitor, chosen]);
		const go = async (revision: number, to: "before" | "after") =>
			openWork.parse(
				await (
					await app.request(`${base}/head`, json({ revision, to }))
				).json(),
			);
		const previous = await go(saved.revision, "before");
		const undone = await go(previous.revision, "before");
		expect(undone.voiceCast).toEqual(original);
		expect((await go(undone.revision, "after")).voiceCast).toEqual(
			changed.voiceCast,
		);
	} finally {
		await app.close();
	}
});
