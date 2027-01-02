/** Ordinary playback follows a revision. A preview stays on one immutable version. */
export type ChatSource = number | { version: number };
export const audioAt = (source: ChatSource) =>
	typeof source === "number" ? { revision: source } : source;
export const audioKey = (source: ChatSource) =>
	typeof source === "number" ? source : "v" + source.version;

/** Keeps the audio permission from the submit gesture across the first chat's route change. */
let waiting: AudioContext | undefined;

export function prepareChatAudio() {
	if (typeof AudioContext !== "function") return;
	waiting ??= new AudioContext();
	void waiting.resume().catch(() => {});
}

export function takeChatAudio() {
	const context = waiting;
	waiting = undefined;
	return context;
}

export function discardChatAudio() {
	void takeChatAudio()?.close();
}
