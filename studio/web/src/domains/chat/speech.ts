import { type ChatSource, audioAt, audioKey } from "./audio";
import { chatLines } from "@shared/chat-speech";
import type { Cue, Timetable, Track, Work } from "@shared/play";
import { ApiStatusError, checkStatus, client } from "../../api";

export async function readChatSpeech(
	id: string,
	revision: ChatSource,
	event: string,
	signal: AbortSignal,
) {
	const response = await client.works[":id"].speech.$post(
		{ param: { id }, json: { ...audioAt(revision), event } },
		{ init: { signal } },
	);
	if (response.status === 204)
		throw new ApiStatusError(424, {
			message: "Google の音声が設定されていません。",
		});
	await checkStatus(response);
	return response.arrayBuffer();
}

type Word = Pick<Timetable["words"][number], "event" | "from" | "to">;

export function beforeSpeech(
	cues: readonly Cue[],
	boundary?: number,
): readonly Cue[] {
	if (boundary === undefined) return cues;
	return cues.flatMap((cue) => {
		if (cue.from >= boundary) return [];
		if (cue.to <= boundary) return [cue];
		return [{ ...cue, to: boundary, fades: 0.02 }];
	});
}

export function chatSpeechQueue(
	read: (
		revision: ChatSource,
		event: string,
		signal: AbortSignal,
	) => Promise<ArrayBuffer>,
	changed: (event?: string) => void,
) {
	let revision: ChatSource | undefined;
	let lines = new Map<string, ReturnType<typeof chatLines>[number]>();
	const pending = new Map<string, AbortController>();
	const ready = new Map<string, AudioBuffer | null>();
	let seconds = 0;
	let failed = false;
	const key = (event: string) => `chat/${audioKey(revision!)}/${event}`;
	const needs = (event: string) => lines.has(event) && !ready.has(event);
	function cancel() {
		for (const request of pending.values()) request.abort();
		pending.clear();
	}
	return {
		put(work: Work, next: ChatSource) {
			cancel();
			lines = new Map(chatLines(work).map((line) => [line.id, line]));
			revision = next;
			ready.clear();
			failed = false;
		},
		cancel,
		busy: () => pending.size > 0,
		has: (event: string) => Boolean(ready.get(event)),
		failed: () => failed,
		boundary(words: readonly Word[], at: number) {
			return words.find(({ event, to }) => to > at && needs(event));
		},
		warm(
			words: readonly Word[],
			at: number,
			speed: number,
			decode: (bytes: ArrayBuffer) => Promise<AudioBuffer>,
			first = false,
		) {
			if (revision === undefined) return;
			const upcoming = words.length
				? words
				: [...lines.keys()].map((event) => ({ event, from: 0, to: 1 }));
			const goal = at + Math.min(20, Math.max(6, seconds * speed * 2));
			const next = upcoming.filter(({ event, to }) => to > at && needs(event));
			for (const [index, { event, from }] of next.entries()) {
				if (pending.size >= 2 || (from > goal && !(first && index === 0)))
					break;
				if (pending.has(event)) continue;
				const abort = new AbortController();
				pending.set(event, abort);
				const current = revision;
				const began = performance.now();
				const signal = AbortSignal.any([
					abort.signal,
					AbortSignal.timeout(12_000),
				]);
				const attempt = () => read(current, event, signal);
				void attempt()
					.catch(async (error: unknown) => {
						if (!(error instanceof ApiStatusError) || error.status !== 503)
							throw error;
						await new Promise((resolve) => setTimeout(resolve, 300));
						signal.throwIfAborted();
						return attempt();
					})
					.then(decode)
					.then((buffer) => {
						if (pending.get(event) !== abort) return;
						if (!(buffer.duration > 0 && buffer.duration < 590))
							throw new Error("Invalid speech duration");
						const elapsed = (performance.now() - began) / 1000;
						seconds = seconds ? (seconds * 3 + elapsed) / 4 : elapsed;
						ready.set(event, buffer);
					})
					.catch(() => {
						if (pending.get(event) !== abort) return;
						// Later lines may already be on disk even when Google is unavailable.
						ready.set(event, null);
						failed = true;
					})
					.finally(() => {
						if (pending.get(event) !== abort) return;
						pending.delete(event);
						changed(event);
					});
			}
		},
		track(base: Track | undefined, included: ReadonlySet<string>) {
			const clips = { ...base?.clips };
			const voices = [...(base?.voices ?? [])];
			const decoded = new Map<string, AudioBuffer>();
			for (const event of included) {
				const buffer = ready.get(event);
				if (!buffer) continue;
				const line = lines.get(event)!;
				const clip = key(event);
				decoded.set(clip, buffer);
				clips[clip] = { data: "", seconds: buffer.duration };
				voices.push({
					event,
					text: line.text,
					clip,
					...(line.who && { who: line.who }),
					...(line.loud !== undefined && { loud: line.loud }),
				});
			}
			const track: Track = {
				scenes: {},
				deeds: [],
				steps: {},
				wet: [],
				...base,
				clips,
				voices,
			};
			return { track, decoded };
		},
	};
}
