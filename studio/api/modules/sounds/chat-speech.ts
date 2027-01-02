import {
	defaultChatVoice,
	defaultChatVoices,
	googleVoice,
} from "../../../shared/chat-speech";
import { profileOf } from "../../../shared/chat-voices";
import { isMp3 } from "../../../shared/making";
import { HttpError } from "../../app/http-error";
import { chatClips } from "./chat-clips";

const host = "https://texttospeech.googleapis.com/v1";
const limit = 2 * 1024 * 1024;
type Speak = (
	read: string,
	signal: AbortSignal,
	voice: string,
) => Promise<Uint8Array<ArrayBuffer>>;
type Send = (url: string, options: RequestInit) => Promise<Response>;
type List = () => Promise<string[]>;

function googleRequest(key: string, send: Send) {
	return async (path: string, init: RequestInit): Promise<unknown> => {
		const response = await send(`${host}${path}`, {
			...init,
			redirect: "error",
			headers: { "Content-Type": "application/json", "x-goog-api-key": key },
		});
		if (!response.ok || !response.body) {
			await response.body?.cancel();
			throw new HttpError(
				response.status === 429 || response.status >= 500 ? 503 : 502,
				"Google の音声を作れませんでした。",
			);
		}
		const reader = response.body.getReader();
		const chunks: Uint8Array<ArrayBuffer>[] = [];
		let size = 0;
		try {
			while (true) {
				const { done, value } = await reader.read();
				if (done) break;
				size += value.length;
				if (size > limit) throw new Error("TTS response too large");
				chunks.push(value.slice());
			}
		} finally {
			await reader.cancel();
		}
		return JSON.parse(await new Blob(chunks).text());
	};
}

export function googleChatSpeech(key: string, send: Send = fetch): Speak {
	const request = googleRequest(key, send);
	return async (read, signal, voice = defaultChatVoice) => {
		const { audioContent } = (await request("/text:synthesize", {
			method: "POST",
			signal: AbortSignal.any([signal, AbortSignal.timeout(8_000)]),
			body: JSON.stringify({
				input: { text: read },
				voice: { languageCode: "ja-JP", name: voice },
				audioConfig: { audioEncoding: "MP3" },
			}),
		})) as { audioContent?: unknown };
		if (typeof audioContent !== "string") throw new Error("Missing TTS audio");
		return Uint8Array.fromBase64(audioContent);
	};
}

export function googleChatVoices(key: string, send: Send = fetch): List {
	const request = googleRequest(key, send);
	return async () => {
		const { voices } = (await request("/voices?languageCode=ja-JP", {
			signal: AbortSignal.timeout(4_000),
		})) as { voices?: { name?: unknown; ssmlGender?: unknown }[] };
		return (voices ?? []).flatMap(({ name, ssmlGender }) => {
			const parsed = googleVoice.safeParse(name);
			if (!parsed.success) return [];
			// Don't offer a measured profile under a label that contradicts the live catalog.
			const known = profileOf(parsed.data);
			if (
				known &&
				ssmlGender &&
				ssmlGender !== (known.sex === 1 ? "MALE" : "FEMALE")
			)
				return [];
			return [parsed.data];
		});
	};
}

export type ChatSpeech = ReturnType<typeof createChatSpeech>;

async function savedSpeech(file: Bun.BunFile) {
	return (
		(await file.exists()) && file.size <= limit && isMp3(await file.bytes())
	);
}

export function createChatSpeech(folder: string, speak?: Speak, list?: List) {
	const cache = chatClips(folder, 4, savedSpeech);
	let listed = defaultChatVoices;
	let until = 0;
	let listing: Promise<string[]> | undefined;
	return {
		voices(): Promise<string[]> {
			if (!list || Date.now() < until) return Promise.resolve(listed);
			return (listing ??= list()
				.then((voices) => {
					if (!voices.length) throw new Error("No Japanese Chirp voices");
					listed = [...new Set(voices)].sort();
					until = Date.now() + 600_000;
					return listed;
				})
				.catch(() => {
					until = Date.now() + 30_000;
					return listed;
				})
				.finally(() => {
					listing = undefined;
				}));
		},
		make(
			id: string,
			read: string,
			current: () => void,
			voice = defaultChatVoice,
		) {
			const hash = Bun.CryptoHasher.hash("sha256", `${voice}\n${read}`, "hex");
			return cache.make(
				id,
				`${hash}.mp3`,
				current,
				async (_, signal) => {
					if (!speak)
						throw new HttpError(424, "Google の音声が設定されていません。");
					if (new TextEncoder().encode(read).byteLength > 5000)
						throw new HttpError(422, "せりふが長すぎて音声を作れません。");
					const audio = await speak(read, signal, voice);
					// Google can omit the duration tag written by the production recorder.
					if (!isMp3(audio)) throw new Error("Invalid TTS audio");
					return audio;
				},
				"Google の音声を作れませんでした。",
			);
		},
		busy: cache.busy,
		remove: cache.remove,
	};
}
