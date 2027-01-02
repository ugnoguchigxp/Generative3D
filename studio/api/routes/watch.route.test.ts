import { afterAll, beforeAll, describe, expect, it, vi } from "bun:test";
import { createHash } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { emptyWork, sample } from "../../shared/play";
import { repositoryRoot } from "../../shared/root";
import { episodeList } from "../../shared/schemas/episodes";
import {
	openWork,
	pageSize,
	problem,
	versionList,
} from "../../shared/schemas/works";
import { versions, works } from "../db/schema";
import * as episodes from "../modules/works/episodes";
import { previewScene } from "../modules/works/preview-scene";
import { createWorks } from "../modules/works/works";
import { openApp, site } from "../test/app";

let app: Awaited<ReturnType<typeof openApp>>;
beforeAll(async () => {
	vi.spyOn(console, "log").mockImplementation(() => {});
	app = await openApp();
});
afterAll(async () => {
	await app.close();
	vi.restoreAllMocks();
});
async function made(work: unknown) {
	const response = await app.request("/api/works", {
		method: "POST",
		headers: { "Content-Type": "application/json", Origin: site },
		body: JSON.stringify({ work }),
	});
	return openWork.parse(await response.json()).id;
}
const broken = () => {
	const work = structuredClone(sample);
	work.scenes[0]!.beats.splice(1, 1);
	return work;
};

it("lists a film only when the shared theater and a soundtrack are ready", async () => {
	const root = await mkdtemp(join(tmpdir(), "studio-episode-"));
	try {
		const page = join(root, "verification-reports/theater/film/story.js");
		await Bun.write(join(root, "works/story/main.json"), "{}");
		await Bun.write(
			page,
			'window.episodeInfo={"title":"絵コンテ","sound":false,"assets":[]};',
		);
		await Bun.write(
			join(root, "verification-reports/theater/play.html"),
			"<!--episode-->",
		);
		expect(await episodes.filmPlayPath("story", root)).toBeUndefined();
		await Bun.write(
			page,
			'<title>絵コンテ</title><canvas></canvas><script>const example = "data:audio/mpeg;base64,SUQz";</script>',
		);
		expect(await episodes.filmPlayPath("story", root)).toBeUndefined();
		await Bun.write(
			page,
			'window.episodeInfo={"title":"本編","sound":true,"assets":[]};\nwindow.episodeData="SUQz";',
		);
		expect(await episodes.filmPlayPath("story", root)).toBe(page);
	} finally {
		await rm(root, { recursive: true, force: true });
	}
});

describe("the page of a work", () => {
	it("is watched under rules of its own, which let nothing run but what is in it", async () => {
		const id = await made({ ...sample, title: "</script><script>alert(1)" });
		const response = await app.request(`/works/${id}/play`);
		expect(response.status).toBe(200);
		const page = await response.text();
		expect(page).not.toContain("<script>alert");
		expect(page).toContain('<a href="/theater">メニューに戻る</a>');
		expect(page).toContain(
			`<a class="watch-video" href="/videos/works/${id}?stamp=`,
		);
		const policy = response.headers.get("content-security-policy")!;
		const allowed = /script-src ([^;]+)/.exec(policy)![1]!.split(" ");
		const code = [
			...page.matchAll(/<script(?: type="module")?>([^]*?)<\/script>/g),
		];
		expect(code).toHaveLength(2);
		expect(allowed).toEqual([
			...code.map(
				([, text]) =>
					`'sha256-${createHash("sha256").update(text!).digest("base64")}'`,
			),
			// (What unpacks the models. No text is run as a script for it.)
			"'wasm-unsafe-eval'",
		]);
		expect(policy).toContain("default-src 'none'");
		expect(response.headers.get("x-content-type-options")).toBe("nosniff");
		// All other pages keep the rules of the studio.
		const other = await app.request(`/works/${id}`);
		expect(other.headers.get("content-security-policy")).toContain(
			"script-src 'self'",
		);
	}, 60_000);

	it("is given as a file named after the work, with its size told before", async () => {
		const id = await made(sample);
		const response = await app.request(`/api/works/${id}/page`);
		expect(response.headers.get("content-disposition")).toContain(
			`filename*=UTF-8''${encodeURIComponent("桃を拾う.html")}`,
		);
		const page = await response.text();
		expect(page).not.toContain("メニューに戻る");
		const bytes = Buffer.byteLength(page);
		const size = pageSize.parse(
			await (await app.request(`/api/works/${id}/page/size`)).json(),
		);
		expect(size.work + size.rest).toBe(bytes);
		// (Of the program it has the river's bank for itself: ../../../scripts/play/parts.ts.)
		expect(size.work).toBeLessThan(1_000_000);
		expect(size.rest).toBeGreaterThan(1_000_000);
	}, 60_000);

	it("is not made of what cannot be played; to be watched, it says why", async () => {
		const id = await made(broken());
		for (const path of ["page", "page/size"]) {
			const response = await app.request(`/api/works/${id}/${path}`);
			expect(response.status).toBe(409);
			const { faults } = problem.parse(await response.json());
			expect(faults).toEqual([expect.objectContaining({ of: "e5" })]);
		}
		const watched = await app.request(`/works/${id}/play`);
		expect(watched.status).toBe(409);
		expect(watched.headers.get("content-type")).toContain("text/html");
		const page = await watched.text();
		expect(page).toContain(`<a href="/works/${id}">編集画面に戻る</a>`);
		expect(page).toContain('<a href="/theater">メニューに戻る</a>');
		const empty = await made(emptyWork());
		expect((await app.request(`/api/works/${empty}/page`)).status).toBe(409);
		expect((await app.request("/works/none/play")).status).toBe(404);
	}, 60_000);

	it("is waited for by the server for as long as it takes", async () => {
		const { patient } = await import("../middleware/patient");
		const { Hono } = await import("hono");
		const timeout = vi.fn();
		const one = new Hono().get("/", patient, (c) => c.text("done"));
		await one.request("/", {}, { timeout });
		expect(timeout).toHaveBeenCalledWith(expect.any(Request), 0);
	});
});

// (No film's page is in git: here one is made, wherever this runs.)
it("opens a film with the shared player and a way back, without an editable script", async () => {
	const root = await mkdtemp(join(tmpdir(), "studio-film-"));
	const open = episodes.openFilmEpisode;
	const spy = vi
		.spyOn(episodes, "openFilmEpisode")
		.mockImplementation((id, _root, chapter) => open(id, root, chapter));
	try {
		await Bun.write(join(root, "works/story/main.json"), "{}");
		await Bun.write(
			join(root, "verification-reports/theater/play.html"),
			"<!--header--><!--episode--><script>play()</script>",
		);
		await Bun.write(
			join(root, "verification-reports/theater/film/story.js"),
			'window.episodeInfo={"title":"光 & 影","sound":true,"assets":[],"chapters":[{"name":"光","from":0},{"name":"影 & 光","from":15.5}]};\nwindow.episodeData="SUQz";',
		);
		const watched = await app.request("/episodes/story");
		expect(watched.status).toBe(200);
		const policy = watched.headers.get("content-security-policy")!;
		expect(policy).toContain("default-src 'none'");
		expect(policy).toContain("media-src data: blob:");
		expect(policy).toContain(
			`'sha256-${createHash("sha256").update("play()").digest("base64")}'`,
		);
		const page = await watched.text();
		expect(page).toContain('<a href="/theater">メニューに戻る</a>');
		expect(page).toContain("<h1>光 &amp; 影</h1>");
		expect(page).toContain('window.episodeData="SUQz";');
		const preview = await app.request("/episodes/story?chapter=2");
		expect(preview.status).toBe(200);
		const chapter = await preview.text();
		expect(chapter).toContain('data-start-chapter="2"');
		expect(chapter).toContain('data-chapter-from="15.5"');
		expect(chapter).toContain("<h1>影 &amp; 光</h1>");
		expect(chapter).toContain("window.episodeData=null;");
		expect(chapter).not.toContain("SUQz");
		for (const invalid of ["0", "3", "2&scene=s1"])
			expect(
				(await app.request(`/episodes/story?chapter=${invalid}`)).status,
			).toBe(404);
		expect((await app.request("/episodes/no-such-film")).status).toBe(404);
		expect(
			(await app.request("/api/episodes/story/work", { method: "POST" }))
				.status,
		).toBe(404);
	} finally {
		spy.mockRestore();
		await rm(root, { recursive: true, force: true });
	}
});

it("copies a self-contained template into the regular work editor", async () => {
	const path = "/api/episodes/pretending-to-be-human/scenes";
	const response = await app.request(`${path}/fair-play`);
	expect(response.status).toBe(200);
	const work = await response.json();
	expect(work.scenes.map(({ id }: { id: string }) => id)).toEqual([
		"fair-play",
	]);
	const id = await made(work);
	expect((await app.request(`/api/works/${id}`)).status).toBe(200);
	expect((await app.request(`${path}/missing`)).status).toBe(404);
});

it("opens a tale directly at a scene and rejects unknown scenes", async () => {
	const path = "/episodes/pretending-to-be-human?scene=";
	const response = await app.request(`${path}fair-play`);
	expect(response.status).toBe(200);
	expect(await response.text()).toContain('data-start-scene="fair-play"');
	expect((await app.request(`${path}missing`)).status).toBe(404);
	expect((await app.request("/episodes/missing?scene=fair-play")).status).toBe(
		404,
	);
}, 60_000);

it("keeps the full work when a preview scene was not in it", () => {
	const scene = { ...sample.scenes[0]!, id: "another-scene" };
	expect(previewScene(sample, scene)).toBe(sample);
});

it("lists the repository's episodes and opens one by its own address", async () => {
	const list = await app.request("/api/episodes");
	expect(list.status).toBe(200);
	const { episodes: listed } = episodeList.parse(await list.json());
	const root = repositoryRoot();
	const folder = join(root, "scripts/play/tales");
	const expectedTales = [...new Bun.Glob("*.json").scanSync(folder)].map((f) =>
		f.slice(0, -5),
	);
	const expectedFilms: string[] = [];
	for (const file of new Bun.Glob("*/main.json").scanSync(
		join(root, "works"),
	)) {
		const id = file.slice(0, file.indexOf("/"));
		if (await episodes.filmPlayPath(id, root)) expectedFilms.push(id);
	}
	expect(listed.map(({ id }) => id).sort()).toEqual(
		[...expectedTales, ...expectedFilms].sort(),
	);
	const id = "tesla-at-sunset";
	const title = "夕日と、回る磁石（ニコラ・テスラ）";
	expect(listed).toContainEqual({ id, title, thumbnail: true });
	const image = await app.request(`/api/episodes/${id}/thumbnail`);
	expect(image.status).toBe(200);
	expect(image.headers.get("content-type")).toBe("image/jpeg");
	const bytes = Buffer.from(await image.arrayBuffer());
	expect(bytes.toString("hex", 0, 3)).toBe("ffd8ff");
	for (const missing of ["no-such-episode", "tesla-at-sunset.json", "momotaro"])
		expect(
			(await app.request(`/api/episodes/${missing}/thumbnail`)).status,
		).toBe(404);
	const watched = await app.request(`/episodes/${id}`);
	expect(watched.status).toBe(200);
	expect(watched.headers.get("content-security-policy")).toContain(
		"default-src 'none'",
	);
	const page = await watched.text();
	expect(page).toContain(`<h1>${title}</h1>`);
	expect(page).toContain(
		'<a href="/episodes/tesla-at-sunset/edit">編集画面に戻る</a>',
	);
	expect(page).toContain(
		'<a class="watch-video" href="/videos/episodes/tesla-at-sunset?stamp=',
	);
	expect(page).toContain('<a href="/theater">メニューに戻る</a>');
	expect(
		app.dbRuntime.client.read
			.select({ id: works.id })
			.from(works)
			.where(eq(works.episode, id))
			.get(),
	).toBeUndefined();
	for (const missing of ["no-such-episode", "tesla-at-sunset.json", "momotaro"])
		expect((await app.request(`/episodes/${missing}`)).status).toBe(404);
}, 60_000);

it("opens a single episode draft, and plays it once it is changed", async () => {
	const open = (id = "tesla-at-sunset") =>
		app.request(`/api/episodes/${id}/work`, { method: "POST" });
	const [a, b] = await Promise.all([open(), open()]);
	expect([a.status, b.status]).toEqual([200, 200]);
	const draft = openWork.parse(await a.json());
	expect(openWork.parse(await b.json()).id).toBe(draft.id);
	expect(draft).toMatchObject({
		episode: "tesla-at-sunset",
		draft: true,
		work: { title: "夕日と、回る磁石（ニコラ・テスラ）" },
	});
	for (const endpoint of ["page", "page/size"]) {
		const refused = await app.request(`/api/works/${draft.id}/${endpoint}`);
		expect(refused.status).toBe(409);
		expect((await refused.json()).message).toContain("共通プレーヤー");
	}
	expect((await app.request(`/api/works/${draft.id}/file`)).status).toBe(200);
	// (Whether its sounds have been made here is another matter.)
	const audio = await app.request(`/api/works/${draft.id}/audio`);
	const prepared = (await episodes.preparedAudio("tesla-at-sunset")) ?? null;
	expect(await audio.json()).toEqual(JSON.parse(JSON.stringify(prepared)));
	const change = await app.request(`/api/works/${draft.id}/edits`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			revision: draft.revision,
			edits: [{ op: "change", set: { title: "夕日と、回る磁石の下書き" } }],
		}),
	});
	expect(change.status).toBe(200);
	const edited = openWork.parse(await (await open()).json());
	expect(edited).toMatchObject({
		id: draft.id,
		draft: true,
		work: { title: "夕日と、回る磁石の下書き" },
	});
	// (It is not among the chats.)
	const listed = createWorks(app.dbRuntime.client).list();
	expect(listed.map(({ id }) => id)).not.toContain(draft.id);
	const response = await app.request("/episodes/tesla-at-sunset");
	expect(response.status).toBe(200);
	const page = await response.text();
	expect(page).toContain("<h1>夕日と、回る磁石の下書き</h1>");
	expect(page).toContain(`<a href="/works/${draft.id}">編集画面に戻る</a>`);

	for (const id of ["no-such-episode", "momotaro"])
		expect((await open(id)).status).toBe(404);
}, 60_000);

it("follows an episode that has changed since, until somebody changes the draft", async () => {
	const id = "pretending-to-be-human";
	const open = async () =>
		openWork.parse(
			await (
				await app.request(`/api/episodes/${id}/work`, { method: "POST" })
			).json(),
		);
	const watched = async () => {
		const response = await app.request(`/episodes/${id}`);
		const page = await response.text();
		return [response.status, /<h1>(.*?)<\/h1>/.exec(page)![1]];
	};
	const first = await open();
	// As it was when it was opened: of another title, and of people that are drawn otherwise by now.
	const old = structuredClone(first.work);
	old.title = "前の台本";
	old.madeWith!.people = 1;
	await app.dbRuntime.client.write.execute((db) =>
		db
			.update(versions)
			.set({ work: JSON.stringify(old) })
			.where(eq(versions.id, first.version))
			.run(),
	);
	expect((await app.request(`/works/${first.id}/play`)).status).toBe(409);
	expect(await watched()).toEqual([200, first.work.title]);

	const now = await open();
	expect(now).toMatchObject({
		id: first.id,
		draft: true,
		work: first.work,
		revision: first.revision + 1,
		before: false,
	});
	// (Nothing is lost by it, and it is done once.)
	const { versions: all } = versionList.parse(
		await (await app.request(`/api/works/${first.id}/versions`)).json(),
	);
	expect(all.map((it) => it.id)).toEqual([now.version, first.version]);
	expect(await open()).toEqual(now);

	const title = "人間のふりをする機械の下書き";
	const change = await app.request(`/api/works/${first.id}/edits`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			revision: now.revision,
			edits: [{ op: "change", set: { title } }],
		}),
	});
	expect(change.status).toBe(200);
	expect((await open()).work.title).toBe(title);
	expect(await watched()).toEqual([200, title]);
}, 60_000);
