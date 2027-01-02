/** A work to be watched from the studio. */
import { createHash } from "node:crypto";
import { Hono, type Context } from "hono";
import { html } from "hono/html";
import { episodeId } from "../../shared/schemas/episodes";
import { pageOf } from "../../shared/making";
import { repositoryRoot } from "../../shared/root";
import type { Work } from "../../shared/play";
import { serializeContentSecurityPolicy } from "../app/security-headers";
import { HttpError } from "../app/http-error";
import { patient } from "../middleware/patient";
import type { Voices } from "../modules/sounds/voices";
import {
	episodeDraft,
	episodeMenu,
	openEpisode,
	openFilmEpisode,
	thumbnailPath,
} from "../modules/works/episodes";
import { pageFor } from "../modules/works/playing";
import { previewScene } from "../modules/works/preview-scene";
import {
	watchSource,
	watchStamp,
	type WatchSource,
} from "../modules/works/watching";
import type { Works } from "../modules/works/works";

/** Where it is. Its headers are its own, for all that the page runs is written in it. */
export const isWatch = (path: string) =>
	/^\/(?:works\/[^/]+\/play|episodes\/[^/]+)$/.test(path);

const hashOf = (text: string) =>
	`'sha256-${createHash("sha256").update(text).digest("base64")}'`;
/**
 * Lets run what is written in this page, and nothing else. (A work has no "<" in it there: it can add no script.) Its
 * models are unpacked by WebAssembly that it has with it, which needs leave of its own; no text can be run as a script.
 */
const policyOf = (page: string) =>
	serializeContentSecurityPolicy({
		defaultSrc: ["'none'"],
		baseUri: ["'none'"],
		formAction: ["'none'"],
		frameAncestors: ["'self'"],
		connectSrc: ["data:", "blob:"],
		fontSrc: ["data:"],
		imgSrc: ["data:", "blob:"],
		mediaSrc: ["data:", "blob:"],
		scriptSrc: [
			...[
				...page.matchAll(
					/<script(?:\s+type=(?:"module"|module))?>([^]*?)<\/script>/g,
				),
			].map(([, code]) => hashOf(code!)),
			"'wasm-unsafe-eval'",
		],
		styleSrc: ["'unsafe-inline'"],
		workerSrc: ["blob:"],
	});

async function watchScene(c: Context, work: Work, id: string) {
	const scene = work.scenes.find((s) => s.id === id && s.as !== "title");
	if (!scene) throw new HttpError(404, "この場面はありません。");
	const header = await html`<header
		id="watch-header"
		data-start-scene="${scene.id}"
	>
		<div class="watch-title"><h1>${scene.title || work.title}</h1></div>
	</header>`;
	const page = await pageOf(
		previewScene(work, scene),
		repositoryRoot(),
		undefined,
		String(header),
	);
	c.header("Cache-Control", "no-store");
	c.header("Content-Security-Policy", policyOf(page));
	return c.html(page);
}

/** A film has its page already, with all that is in it, and a place for the header of whoever opens it. */
async function watchFilm(c: Context, id: string, chapter?: number) {
	const film = await openFilmEpisode(id, undefined, chapter);
	if (!film)
		throw new HttpError(
			404,
			chapter ? "この章はありません。" : "このエピソードはありません。",
		);
	const start = film.start;
	const mark = start
		? html` data-start-chapter="${chapter}" data-chapter-from="${start.from}"
			data-chapter-name="${start.name}"`
		: "";
	const header = await html`<header id="watch-header" ${mark}>
		<div class="watch-title">
			<a href="/theater">メニューに戻る</a>
			<h1>${start?.name ?? film.title}</h1>
		</div>
	</header>`;
	const page = film.html.replace("<!--header-->", () => String(header));
	c.header("Cache-Control", "no-store");
	c.header("Content-Security-Policy", policyOf(page));
	return c.html(page, 200);
}

async function watch(
	c: Context,
	source: WatchSource,
	works: Works,
	voices: Pick<Voices, "track">,
) {
	const opened = await watchSource(source, works, voices);
	const { work, faults, editor } = opened;
	const video = `/videos/${source.kind}/${encodeURIComponent(source.id)}?stamp=${watchStamp(opened)}`;
	const header = await html`<header id="watch-header">
		<div class="watch-title">
			<a href="${editor}">編集画面に戻る</a>
			<a href="/theater">メニューに戻る</a>
			<h1>${work.title || "（題がありません）"}</h1>
		</div>
		<a class="watch-video" href="${video}">動画に書き出す</a>
	</header>`;
	const page = await pageFor(work, opened.voices, String(header));
	c.header("Cache-Control", "no-store");
	c.header("Content-Security-Policy", policyOf(page));
	// (Of a work with faults the page says what they are.)
	return c.html(page, faults.length ? 409 : 200);
}

export function createEpisodeListRoute(works: Works) {
	return new Hono()
		.get("/", async (c) => {
			c.header("Cache-Control", "no-store");
			return c.json(await episodeMenu());
		})
		.post("/:id/work", async (c) => {
			const id = c.req.param("id");
			const work = await openEpisode(id);
			if (!work) throw new HttpError(404, "このエピソードはありません。");
			return c.json(await works.openEpisode(id, await episodeDraft(id, work)));
		})
		.get("/:id/scenes/:scene", patient, async (c) => {
			const work = await openEpisode(c.req.param("id"));
			const scene = work?.scenes.find(
				({ id, as }) => id === c.req.param("scene") && as !== "title",
			);
			if (!work || !scene) throw new HttpError(404, "この場面はありません。");
			c.header("Cache-Control", "no-store");
			return c.json(previewScene(work, scene));
		})
		.get("/:id/thumbnail", async (c) => {
			const id = c.req.param("id");
			if (!episodeId.safeParse(id).success) return c.notFound();
			const file = Bun.file(thumbnailPath(id));
			if (!(await file.exists())) return c.notFound();
			return c.body(await file.arrayBuffer(), 200, {
				"Cache-Control": "no-store",
				"Content-Type": "image/jpeg",
			});
		});
}

export function createWatchRoute(works: Works, voices: Voices) {
	return new Hono()
		.get("/works/:id/play", patient, (c) =>
			watch(c, { kind: "works", id: c.req.param("id") }, works, voices),
		)
		.get("/episodes/:id", patient, async (c) => {
			const id = c.req.param("id");
			const work = await openEpisode(id);
			const scene = c.req.query("scene");
			const chapter = c.req.query("chapter");
			if (chapter !== undefined) {
				if (work || scene !== undefined || !/^[1-9]\d{0,5}$/.test(chapter))
					throw new HttpError(404, "この章はありません。");
				return watchFilm(c, id, Number(chapter));
			}
			if (scene !== undefined) {
				if (!work) throw new HttpError(404, "このエピソードはありません。");
				return watchScene(c, work, scene);
			}
			if (work) return watch(c, { kind: "episodes", id }, works, voices);
			return watchFilm(c, id);
		});
}
