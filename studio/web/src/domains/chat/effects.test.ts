import { expect, it, vi } from "bun:test";
import { cuesOf, type Timetable, type Track } from "@shared/play";
import { ApiStatusError } from "../../api";
import { chatEffectQueue, readChatEffect, scheduleEffects } from "./effects";

const tables = [
	{
		scene: "room",
		from: 0,
		to: 10,
		events: [
			{ id: "switch", from: 3, to: 4 },
			{ id: "bell", from: 3.2, to: 4 },
		],
		words: [{ event: "line", from: 2, to: 4.2 }],
		people: new Map(),
		casts: [],
		opens: new Map(),
	},
] as unknown as Timetable[];
const valve = {
	kind: "action",
	target: "switch",
	preset: "steam-valve",
	after: 0.25,
} as const;
const bell = { kind: "action", target: "bell", preset: "desk-bell" } as const;
const rain = { kind: "ambient", target: "room", preset: "rain" } as const;
const music = { kind: "music", target: "@music", preset: "settled" } as const;
const base: Track = {
	clips: {},
	scenes: {},
	voices: [],
	deeds: [],
	steps: {},
	wet: [],
};

it("waits for idle speech and effects, then fades the score in at the next scene even after retiming", async () => {
	const requests: string[] = [];
	const changed = vi.fn();
	const queue = chatEffectQueue(async (_, target) => {
		requests.push(target);
		return new ArrayBuffer(0);
	}, changed);
	const later = { ...tables[0]!, scene: "later", from: 10, to: 20, events: [] };
	queue.put({ version: 4 }, [music, valve, rain]);
	queue.plan([...tables, later]);
	const warm = (busy = false) =>
		queue.warm(
			1,
			1,
			async () => ({ duration: requests.length === 3 ? 44 : 2 }) as AudioBuffer,
			() => 6,
			busy,
		);
	warm();
	expect(requests).toEqual(["switch", "room"]);
	await Bun.sleep(0);
	warm(true);
	expect(requests).toHaveLength(2);
	warm();
	warm();
	expect(requests).toEqual(["switch", "room", "@music"]);
	expect(queue.boundary(1)).toBeUndefined();
	await Bun.sleep(0);
	expect(changed).toHaveBeenCalledTimes(3);
	const retimed = [
		{ ...tables[0]!, to: 8 },
		{ ...later, from: 8 },
	];
	queue.plan(retimed);
	const { track, decoded } = queue.mix(base);
	expect(track.scenes.room?.music).toEqual([]);
	const clip = track.scenes.later!.music[0]!;
	expect(decoded.get(clip)?.duration).toBe(44);
	expect(track.clips[clip]?.loops).toBe(true);
	const heard = (track: Track) =>
		cuesOf(retimed, track, () => []).filter(({ kind }) => kind === "music");
	expect(heard(track)).toMatchObject([
		{ from: 8, to: 20, soft: true, loud: -12 },
	]);
	queue.seek(0);
	expect(heard(queue.mix(base).track)).toMatchObject([
		{ from: 0, to: 20, soft: true },
	]);
	expect(
		queue.mix({ ...base, scenes: { room: { around: [], music: ["own"] } } })
			.track.scenes.room?.music,
	).toEqual(["own"]);
	expect(requests).toHaveLength(3);
});

it("keeps music that missed the last scene for replay and discards a stale response", async () => {
	const read = vi.fn(async () => new ArrayBuffer(0));
	const queue = chatEffectQueue(read, vi.fn());
	const warm = (at: number) =>
		queue.warm(
			at,
			1,
			async () => ({ duration: 42 }) as AudioBuffer,
			() => at,
		);
	queue.put(1, [music]);
	queue.plan(tables);
	warm(10);
	expect(read).not.toHaveBeenCalled();
	warm(3);
	await Bun.sleep(0);
	expect(queue.mix(base).track.scenes).toEqual({});
	queue.seek(0);
	warm(0);
	expect(queue.mix(base).track.scenes.room?.music).toHaveLength(1);
	expect(read).toHaveBeenCalledTimes(1);
	queue.put(2, [music]);
	queue.plan(tables);
	warm(0);
	queue.put(3, [music]);
	queue.plan(tables);
	await Bun.sleep(0);
	expect(queue.mix(base).decoded.size).toBe(0);
});

it("backs off a deferred score, ignores a failed score and still serves upcoming actions", async () => {
	const now = vi.spyOn(performance, "now").mockReturnValue(0);
	try {
		const read = vi
			.fn()
			.mockRejectedValueOnce(new ApiStatusError(503, { message: "busy" }))
			.mockRejectedValueOnce(
				new ApiStatusError(424, { message: "unavailable" }),
			)
			.mockResolvedValue(new ArrayBuffer(0));
		const queue = chatEffectQueue(read, vi.fn());
		queue.put(1, [music, { ...valve, after: 5 }]);
		queue.plan(tables);
		const warm = (at: number) =>
			queue.warm(
				at,
				1,
				async () => ({ duration: 1 }) as AudioBuffer,
				() => at,
			);
		warm(0);
		await Bun.sleep(0);
		warm(0);
		expect(read).toHaveBeenCalledTimes(1);
		now.mockReturnValue(2000);
		warm(0);
		await Bun.sleep(0);
		warm(0);
		expect(read).toHaveBeenCalledTimes(2);
		expect(queue.failed()).toBe(false);
		warm(4);
		await Bun.sleep(0);
		expect(queue.mix(base).track.deeds).toMatchObject([{ event: "switch" }]);
	} finally {
		now.mockRestore();
	}
});

it("plans a contact at its own time and reserves it before any overlapping speech", () => {
	expect(scheduleEffects(tables, [valve, rain])).toMatchObject([
		{ cue: rain, from: 0, to: 10 },
		{ cue: valve, from: 3.25, hold: 2, after: 0.25 },
	]);
	expect(scheduleEffects(tables, [{ ...valve, after: 60 }])).toEqual([]);
});

it("reads requested effects and skips pending playback when effect synthesis is unavailable", async () => {
	const reply = vi
		.fn()
		.mockResolvedValueOnce(new Response(new Uint8Array([42])))
		.mockResolvedValueOnce(
			new Response(null, { status: 204, headers: { "Retry-After": "1" } }),
		)
		.mockImplementation(async () => new Response(null, { status: 204 }));
	vi.stubGlobal("fetch", reply);
	try {
		const signal = new AbortController().signal;
		const bytes = await readChatEffect("work", 2, "switch", signal);
		expect([...new Uint8Array(bytes)]).toEqual([42]);
		expect(reply).toHaveBeenCalledWith(
			"/api/works/work/effect",
			expect.objectContaining({
				method: "POST",
				body: JSON.stringify({ revision: 2, target: "switch" }),
				signal,
			}),
		);
		await expect(
			readChatEffect("work", 2, "@music", signal),
		).rejects.toMatchObject({ status: 503 });
		const changed = Promise.withResolvers<void>();
		const queue = chatEffectQueue(
			(revision, target, cancel) =>
				readChatEffect("work", revision, target, cancel),
			() => changed.resolve(),
		);
		queue.put(2, [valve, bell]);
		queue.plan(tables);
		const decode = vi.fn();
		queue.warm(0, 1, decode, () => 0);
		await changed.promise;
		expect(queue.boundary(0)).toBeUndefined();
		expect(queue.failed()).toBe(true);
		expect(decode).not.toHaveBeenCalled();
	} finally {
		vi.unstubAllGlobals();
	}
});

it("allows a late loop to join the current scene and won't schedule a missed attack", async () => {
	let notified = Promise.withResolvers<void>();
	const queue = chatEffectQueue(
		async () => new ArrayBuffer(0),
		() => notified.resolve(),
	);
	queue.put(1, [rain]);
	queue.plan(tables);
	expect(queue.boundary(0)).toBeUndefined();
	queue.warm(
		5,
		1,
		async () => ({ duration: 8 }) as AudioBuffer,
		() => 5,
	);
	await notified.promise;
	const { track } = queue.mix(base);
	const clip = track.scenes.room!.around[0]!;
	expect(track.clips[clip]).toMatchObject({ loops: true, seconds: 8 });
	notified = Promise.withResolvers();
	queue.put(2, [valve]);
	queue.plan(tables);
	queue.warm(
		1,
		1,
		async () => ({ duration: 1.4 }) as AudioBuffer,
		() => 4,
	);
	await notified.promise;
	expect(queue.mix(base).track.deeds).toEqual([]);
	queue.seek(0);
	expect(queue.mix(base).track.deeds).toMatchObject([
		{ event: "switch", whole: true, after: 0.25 },
	]);
});

it("times out the group at a shared boundary and ignores its canceled responses", async () => {
	const reply = Promise.withResolvers<ArrayBuffer>();
	const signals: AbortSignal[] = [];
	const queue = chatEffectQueue(
		(_revision, _target, signal) => {
			signals.push(signal);
			return reply.promise;
		},
		() => {},
	);
	queue.put(1, [valve, bell]);
	queue.plan(tables);
	queue.warm(
		0,
		1,
		async () => ({ duration: 1 }) as AudioBuffer,
		() => 2,
	);
	expect(queue.boundary(1.999)?.hold).toBe(2);
	queue.wait("switch", 1);
	queue.wait("switch", 4);
	expect(queue.boundary(2)).toBeUndefined();
	expect(signals.map((signal) => signal.aborted)).toEqual([true, true]);
	expect(queue.failed()).toBe(true);
	reply.resolve(new ArrayBuffer(0));
	await Bun.sleep(0);
	expect(queue.mix(base).track.deeds).toEqual([]);
});
