import { afterAll, beforeAll, expect, test, vi } from "bun:test";
import { join } from "node:path";
import { Hono } from "hono";
import { sampleFile, voiceFile } from "../../shared/making";
import {
	check,
	emptyWork,
	linesOf,
	registered,
	sample,
	samples,
} from "../../shared/play";
import { repositoryRoot } from "../../shared/root";
import { videoInfo, videoJob } from "../../shared/schemas/videos";
import { openWork } from "../../shared/schemas/works";
import { createVoices } from "../modules/sounds/voices";
import { createVideos } from "../modules/videos/jobs";
import { createWorks } from "../modules/works/works";
import { openApp, site } from "../test/app";
import { createVideoRoute } from "./videos.route";

let app: Awaited<ReturnType<typeof openApp>>;
beforeAll(async () => {
	vi.spyOn(console, "log").mockImplementation(() => {});
	app = await openApp();
});
afterAll(async () => {
	await app.close();
	vi.restoreAllMocks();
});

const post = (path: string, content: unknown) =>
	app.request(path, {
		method: "POST",
		headers: { "Content-Type": "application/json", Origin: site },
		body: JSON.stringify(content),
	});

test("rejects a stale script stamp or invalid request", async () => {
	const { id, revision } = openWork.parse(
		await (await post("/api/works", { work: sample })).json(),
	);
	const path = `/api/videos/works/${id}`;
	const info = videoInfo.parse(await (await app.request(path)).json());
	await post(`/api/works/${id}/edits`, {
		revision,
		edits: [{ op: "change", set: { title: "もう一つの版" } }],
	});
	const stale = await post(path, { orientation: "wide", stamp: info.stamp });
	expect(stale.status).toBe(409);
	expect(await stale.json()).toMatchObject({
		message: expect.stringContaining("開き直して"),
	});
	expect(
		(await post(path, { orientation: "square", stamp: info.stamp })).status,
	).toBe(422);
	expect((await app.request("/api/videos/films/something")).status).toBe(404);
	expect((await app.request("/api/videos/jobs/unknown/file")).status).toBe(404);
}, 15_000);

test("opens the episode source and explains an empty work before accepting an export", async () => {
	const episode = await app.request("/api/videos/episodes/tesla-at-sunset");
	expect(episode.status).toBe(200);
	const { title } = videoInfo.parse(await episode.json());
	expect(title).toBe("夕日と、回る磁石（ニコラ・テスラ）");
	const { id } = openWork.parse(
		await (await post("/api/works", { work: emptyWork() })).json(),
	);
	const url = `/api/videos/works/${id}`;
	const empty = videoInfo.parse(await (await app.request(url)).json());
	expect(empty.problem).toBe("書き出す場面がありません。");
	expect(
		(await post(url, { orientation: "portrait", stamp: empty.stamp })).status,
	).toBe(409);
}, 15_000);

test("tells what is not made yet, and exports nothing that has something wrong in it", async () => {
	const work = structuredClone(sample);
	// (Whoever has no voice is only read.)
	const { told } = samples[1]!.sound!;
	work.sound = { told: told! };
	const [scene] = work.scenes;
	scene!.sound = {
		around: [{ sound: "river-1" }],
		music: { sound: "music-river-1" },
	};
	const { events } = scene!.beats[0]!;
	events[0]!.sounds = [{ sound: "splash-1" }];
	events.push({ id: "e99", do: "narrate", text: "まだだれも読んでいない文。" });
	// (Whatever this machine has to draw with.)
	const { signal } = new AbortController();
	const jobs = createVideos(
		app.databaseUrl,
		signal,
		async () => {},
		() => ({ ffmpeg: "ffmpeg", ffprobe: "ffprobe" }),
	);
	const route = createVideoRoute(
		createWorks(app.dbRuntime.client),
		createVoices({ folder: app.folder, speak: undefined }),
		jobs,
	);
	const infoOf = async (work: unknown) => {
		const { id } = openWork.parse(
			await (await post("/api/works", { work })).json(),
		);
		return videoInfo.parse(await (await route.request(`/works/${id}`)).json());
	};
	expect(check(work, registered).faults).toEqual([]);
	const { missingVoices, missingSounds, problem } = await infoOf(work);
	expect(problem).toBeUndefined();
	expect(missingVoices).toBe(linesOf(work).length);
	expect(missingVoices).toBeGreaterThan(0);
	// (Those that everybody may use are kept.)
	expect(missingSounds).toEqual([]);
	// (Once somebody has said all of it, nothing is missing.)
	const tale = samples[1]!;
	const names = new Set(linesOf(tale).map(({ asked }) => voiceFile(asked)!));
	expect((await infoOf(tale)).missingVoices).toBe(linesOf(tale).length);
	for (const name of names)
		await Bun.write(
			join(app.folder, `${name}.mp3`),
			Bun.file(sampleFile(repositoryRoot(), "puts-1")),
		);
	expect((await infoOf(tale)).missingVoices).toBe(0);
	scene!.stage = "nowhere";
	expect(await infoOf(work)).toMatchObject({
		problem: "間違いが残っているので、書き出せません。",
		missingVoices: 0,
		missingSounds: [],
	});
}, 15_000);

test("accepts a video job and serves the checked file as an attachment", async () => {
	const { id } = openWork.parse(
		await (await post("/api/works", { work: sample })).json(),
	);
	const controller = new AbortController();
	try {
		const jobs = createVideos(
			app.databaseUrl,
			controller.signal,
			async ({ output, subtitles }) => {
				expect(subtitles).toBeDefined();
				await Bun.write(output, "the checked video");
				await Bun.write(
					subtitles!,
					"1\r\n00:00:00,000 --> 00:00:00,500\r\n桃だ。\r\n",
				);
			},
			() => ({ ffmpeg: "ffmpeg", ffprobe: "ffprobe" }),
		);
		const route = new Hono().route(
			"/",
			createVideoRoute(
				createWorks(app.dbRuntime.client),
				createVoices({ folder: app.folder, speak: undefined }),
				jobs,
			),
		);
		const { stamp } = videoInfo.parse(
			await (await route.request(`/works/${id}`)).json(),
		);
		const started = await route.request(`/works/${id}`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				stamp,
				orientation: "portrait",
				burnCaptions: false,
			}),
		});
		expect(started.status).toBe(202);
		const { id: job } = videoJob.parse(await started.json());
		for (let i = 0; i < 500 && jobs.get(job).state !== "done"; i++)
			await Bun.sleep(10);
		const status = await route.request(`/jobs/${job}`);
		expect(videoJob.parse(await status.json())).toMatchObject({
			state: "done",
			hasSubtitles: true,
			burnCaptions: false,
		});
		const download = await route.request(`/jobs/${job}/file`);
		expect(download.headers.get("Content-Type")).toBe("video/mp4");
		expect(download.headers.get("Content-Disposition")).toContain(
			encodeURIComponent("桃を拾う_ショート_30fps_台詞字幕なし.mp4"),
		);
		expect(await download.text()).toBe("the checked video");
		const srt = await route.request(`/jobs/${job}/subtitles`);
		expect(srt.headers.get("Content-Type")).toBe("text/plain; charset=utf-8");
		expect(srt.headers.get("Content-Disposition")).toContain(
			encodeURIComponent("桃を拾う_ショート_30fps_台詞字幕なし.ja.srt"),
		);
		expect(await srt.text()).toBe(
			"1\r\n00:00:00,000 --> 00:00:00,500\r\n桃だ。\r\n",
		);
		// (What is done is not stopped any more.)
		const stopped = await route.request(`/jobs/${job}`, { method: "DELETE" });
		expect(videoJob.parse(await stopped.json()).state).toBe("done");
	} finally {
		controller.abort();
	}
}, 15_000);
