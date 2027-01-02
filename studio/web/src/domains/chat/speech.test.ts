import { expect, it, vi } from "bun:test";
import { chatLines } from "@shared/chat-speech";
import { samples } from "@shared/play";
import { ApiStatusError } from "../../api";
import { beforeSpeech, chatSpeechQueue, readChatSpeech } from "./speech";

const work = samples[0]!;
const [first, second] = chatLines(work).map(({ id }) => id);
const words = [
	{ event: first!, from: 0, to: 2 },
	{ event: second!, from: 2.5, to: 4 },
];
const audio = { duration: 0.8 } as AudioBuffer;

it("reads the speech clip and reports when speech synthesis is unavailable", async () => {
	const reply = vi
		.fn()
		.mockResolvedValueOnce(new Response(new Uint8Array([42])))
		.mockResolvedValueOnce(new Response(null, { status: 204 }));
	vi.stubGlobal("fetch", reply);
	try {
		const signal = new AbortController().signal;
		const bytes = await readChatSpeech("work", 2, first!, signal);
		expect([...new Uint8Array(bytes)]).toEqual([42]);
		expect(reply).toHaveBeenCalledWith(
			"/api/works/work/speech",
			expect.objectContaining({
				method: "POST",
				body: JSON.stringify({ revision: 2, event: first }),
				signal,
			}),
		);
		await expect(
			readChatSpeech("work", 2, first!, signal),
		).rejects.toMatchObject({ status: 424 });
	} finally {
		vi.unstubAllGlobals();
	}
});

it("retries a busy speech service once and rejects an invalid decoded duration", async () => {
	const changed = Promise.withResolvers<void>();
	const read = vi
		.fn()
		.mockRejectedValueOnce(new ApiStatusError(503, { message: "busy" }))
		.mockResolvedValueOnce(new ArrayBuffer(0));
	const queue = chatSpeechQueue(read, () => changed.resolve());
	queue.put(work, 1);
	queue.warm(
		words.slice(0, 1),
		0,
		1,
		async () => ({ duration: 0 }) as AudioBuffer,
	);
	await changed.promise;
	expect(read).toHaveBeenCalledTimes(2);
	expect(queue.has(first!)).toBe(false);
	expect(queue.failed()).toBe(true);
});

it("keeps the first missing line as the boundary even if the next clip is ready", async () => {
	const pending = new Map<
		string,
		ReturnType<typeof Promise.withResolvers<ArrayBuffer>>
	>();
	let changed = Promise.withResolvers<string | undefined>();
	const queue = chatSpeechQueue(
		(_revision, event) => {
			const deferred = Promise.withResolvers<ArrayBuffer>();
			pending.set(event, deferred);
			return deferred.promise;
		},
		(event) => changed.resolve(event),
	);
	queue.put(work, 1);
	queue.warm(words, 0, 1, async () => audio);
	expect(queue.busy()).toBe(true);
	pending.get(second!)!.resolve(new ArrayBuffer(0));
	expect(await changed.promise).toBe(second!);
	expect(queue.boundary(words, 0)).toBe(words[0]);
	changed = Promise.withResolvers();
	pending.get(first!)!.resolve(new ArrayBuffer(0));
	expect(await changed.promise).toBe(first!);
	expect(queue.busy()).toBe(false);
	expect(queue.boundary(words, 0)).toBeUndefined();
	const { track, decoded } = queue.track(undefined, new Set([first!]));
	const clip = track.voices[0]!.clip;
	expect(track.clips[clip]?.seconds).toBe(0.8);
	expect(decoded.get(clip)).toBe(audio);
});

it("ignores a canceled response after a seek or revision change", async () => {
	const old = Promise.withResolvers<ArrayBuffer>();
	let issued: AbortSignal | undefined;
	let changes = 0;
	const queue = chatSpeechQueue(
		(_revision, _event, signal) => {
			issued = signal;
			return old.promise;
		},
		() => changes++,
	);
	queue.put(work, 1);
	queue.warm(words.slice(0, 1), 0, 1, async () => audio);
	queue.put(work, { version: 1 });
	old.resolve(new ArrayBuffer(0));
	await Bun.sleep(0);
	expect(issued?.aborted).toBe(true);
	expect(changes).toBe(0);
	expect(queue.boundary(words, 0)).toBe(words[0]);
});

it("uses a later cached line even after an uncached line without Google configured", async () => {
	let changed = Promise.withResolvers<void>();
	const queue = chatSpeechQueue(
		async (_, event) => {
			if (event === second) return new ArrayBuffer(1);
			throw new ApiStatusError(424, { message: "unavailable" });
		},
		() => changed.resolve(),
	);
	queue.put(work, 1);
	queue.warm(words.slice(0, 1), 0, 1, async () => audio);
	await changed.promise;
	expect(queue.failed()).toBe(true);
	expect(queue.boundary(words, 0)).toBe(words[1]);
	changed = Promise.withResolvers();
	queue.warm(words, 0, 1, async () => audio);
	await changed.promise;
	expect(queue.has(first!)).toBe(false);
	expect(queue.has(second!)).toBe(true);
	expect(queue.boundary(words, 0)).toBeUndefined();
});

it("ends a crossing effect at the speech boundary and excludes later effects", () => {
	const cues = [
		{ clip: "one", kind: "effect" as const, from: 0, to: 0.5 },
		{ clip: "two", kind: "effect" as const, from: 0.5, to: 1.5 },
		{ clip: "three", kind: "effect" as const, from: 1, to: 2 },
	];
	expect(beforeSpeech(cues)).toBe(cues);
	expect(beforeSpeech(cues, 1)).toEqual([
		cues[0]!,
		{ ...cues[1]!, to: 1, fades: 0.02 },
	]);
});
