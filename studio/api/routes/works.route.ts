import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { chatLines } from "../../shared/chat-speech";
import {
	chatEffectRequest,
	chatVoiceRequest,
	chatVoiceSelection,
} from "../../shared/schemas/chats";
import {
	askFor,
	goTo,
	newWork,
	someEdits,
	scriptVersion,
} from "../../shared/schemas/works";
import { HttpError } from "../app/http-error";
import { patient } from "../middleware/patient";
import { preparedAudio } from "../modules/works/episodes";
import { pageFor, sizesOf } from "../modules/works/playing";
import type { Voices } from "../modules/sounds/voices";
import type { ChatSpeech } from "../modules/sounds/chat-speech";
import { effectFormat, type ChatEffects } from "../modules/sounds/chat-effects";
import { exportable, type Works } from "../modules/works/works";
import type { Writer } from "../modules/works/writer";
import { namedAfter, sent, unread } from "./sent";

const LARGEST = 4 * 1024 * 1024;

export function createWorksRoute(
	works: Works,
	writer: Writer,
	voices: Voices,
	speech: ChatSpeech,
	effects: ChatEffects,
) {
	function clipOf(id: string, at: { version: number } | { revision: number }) {
		const opened =
			"version" in at ? works.script(id, at.version) : works.open(id);
		if (opened.episode) throw new HttpError(404, "この chat はありません。");
		const current = () => {
			const revision = works.revision(id);
			if ("revision" in at && revision !== at.revision)
				throw new HttpError(409, "台本が更新されています。");
		};
		current();
		return { opened, current };
	}
	const route = new Hono()
		.use(async (c, next) => {
			if (c.req.method === "GET") c.header("Cache-Control", "no-store");
			await next();
		})
		.use(
			bodyLimit({
				maxSize: LARGEST,
				onError: () => {
					throw new HttpError(413, "送られた物が大き過ぎます（4 MB まで）。");
				},
			}),
		)
		.post("/", sent(newWork), async (c) =>
			c.json(await works.create(c.req.valid("json").work, "person"), 201),
		)
		.get("/", (c) => c.json(works.list()))
		.get("/:id", (c) => c.json(works.open(c.req.param("id"))))
		.get("/:id/audio", async (c) => {
			const { episode } = works.open(c.req.param("id"));
			return c.json(episode ? ((await preparedAudio(episode)) ?? null) : null);
		})
		.delete("/:id", async (c) => {
			const id = c.req.param("id");
			// Check the ID against a live work before using it as a directory name.
			works.revision(id);
			await effects.remove(id, () => speech.remove(id, () => works.remove(id)));
			return c.body(null, 204);
		})
		.get("/:id/voice-cast", async (c) => {
			if (works.open(c.req.param("id")).episode)
				throw new HttpError(404, "この chat はありません。");
			return c.json(await speech.voices());
		})
		.post("/:id/voice-cast", sent(chatVoiceSelection), async (c) => {
			const { revision, role, voice } = c.req.valid("json");
			if (!(await speech.voices()).includes(voice))
				throw new HttpError(422, "選んだ声は現在使えません。");
			return c.json(
				await works.selectVoice(c.req.param("id"), revision, { role, voice }),
			);
		})
		.post("/:id/speech", patient, sent(chatVoiceRequest), async (c) => {
			const id = c.req.param("id");
			const asked = c.req.valid("json");
			const { event } = asked;
			const { opened, current } = clipOf(id, asked);
			const line = chatLines(opened.work).find(({ id }) => id === event);
			if (!line) throw new HttpError(404, "このせりふはありません。");
			const voice = opened.voiceCast?.find(
				({ role }) => role === (line.who ?? null),
			)?.voice;
			// An unassigned role should never fall back to the narrator.
			if (!voice)
				throw new HttpError(422, "「声の配役」でこの役の声を選んでください。");
			const file = await speech
				.make(id, line.read, current, voice)
				.catch((error: unknown) => {
					if (error instanceof HttpError && error.status === 424)
						return undefined;
					throw error;
				});
			current();
			if (!file) return c.body(null, 204, { "Cache-Control": "no-store" });
			return c.body(file.stream(), 200, {
				"Content-Type": "audio/mpeg",
				"Cache-Control": "no-store",
			});
		})
		.post("/:id/effect", patient, sent(chatEffectRequest), async (c) => {
			const id = c.req.param("id");
			const asked = c.req.valid("json");
			const { target } = asked;
			const { opened, current } = clipOf(id, asked);
			const cue = opened.effects?.find((effect) => effect.target === target);
			if (!cue) throw new HttpError(404, "この効果音はありません。");
			const file = await effects
				.make(id, cue, current, speech.busy)
				.catch((error: unknown) => {
					if (
						cue.kind === "music" &&
						error instanceof HttpError &&
						error.status === 503
					) {
						c.header("Retry-After", "1");
						return undefined;
					}
					if (error instanceof HttpError && error.status === 424)
						return undefined;
					throw error;
				});
			current();
			if (!file) return c.body(null, 204, { "Cache-Control": "no-store" });
			return c.body(file.stream(), 200, {
				"Content-Type":
					effectFormat(cue) === "wav" ? "audio/wav" : "audio/mpeg",
				"Cache-Control": "no-store",
			});
		})
		.get("/:id/revision", (c) =>
			c.json({ revision: works.revision(c.req.param("id")) }),
		)
		.get("/:id/versions", (c) => c.json(works.versions(c.req.param("id"))))
		.get("/:id/versions/:version", (c) => {
			const { id, version } = c.req.param();
			if (!/^[1-9]\d*$/.test(version) || !Number.isSafeInteger(Number(version)))
				throw new HttpError(404, "この台本はありません。");
			return c.json(scriptVersion.parse(works.script(id, Number(version))));
		})
		.get("/:id/file", (c) => {
			const { work } = works.open(c.req.param("id"));
			return c.body(JSON.stringify(work, null, "\t"), 200, {
				"Content-Type": "application/json; charset=UTF-8",
				"Content-Disposition": namedAfter(work.title, "json"),
			});
		})
		.get("/:id/page", patient, async (c) => {
			const open = works.open(c.req.param("id"));
			const work = exportable(open);
			return c.body(await pageFor(work, voices), 200, {
				"Content-Type": "text/html; charset=UTF-8",
				"Content-Disposition": namedAfter(work.title, "html"),
			});
		})
		.get("/:id/page/size", patient, async (c) => {
			const open = works.open(c.req.param("id"));
			return c.json(await sizesOf(exportable(open), voices));
		})
		.post("/:id/edits", sent(someEdits), async (c) => {
			const { revision, edits, says, key } = c.req.valid("json");
			return c.json(
				await works.edit(c.req.param("id"), revision, edits, {
					by: "person",
					says,
					key,
				}),
			);
		})
		.post("/:id/head", sent(goTo), async (c) => {
			const { revision, to } = c.req.valid("json");
			return c.json(await works.goTo(c.req.param("id"), revision, to));
		})
		.post("/:id/ask", patient, sent(askFor), async (c) =>
			c.json(
				await writer(c.req.param("id"), c.req.valid("json"), c.req.raw.signal),
			),
		);
	route.onError(unread);
	return route;
}
