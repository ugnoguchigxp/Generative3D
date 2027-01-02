import { type ChatSource, audioAt, audioKey } from "./audio";
import type { ChatEffect } from "@shared/chat-effects";
import { actionSoundAt, type Timetable, type Track } from "@shared/play";
import { ApiStatusError, checkStatus, client } from "../../api";

export async function readChatEffect(
	id: string,
	revision: ChatSource,
	target: string,
	signal: AbortSignal,
) {
	const response = await client.works[":id"].effect.$post(
		{ param: { id }, json: { ...audioAt(revision), target } },
		{ init: { signal } },
	);
	if (response.status === 204 && response.headers.has("Retry-After"))
		throw new ApiStatusError(503, { message: "ほかの音を生成中です。" });
	if (response.status === 204)
		throw new ApiStatusError(424, { message: "Csound が設定されていません。" });
	await checkStatus(response);
	return response.arrayBuffer();
}

type Music = Extract<ChatEffect, { kind: "music" }>;
type Scheduled = {
	cue: Exclude<ChatEffect, Music>;
	scene: string;
	from: number;
	to: number;
	hold: number;
	after: number;
};

export function scheduleEffects(
	tables: readonly Timetable[],
	effects: readonly ChatEffect[],
): Scheduled[] {
	const targets = new Map(effects.map((cue) => [cue.target, cue]));
	const result: Scheduled[] = [];
	for (const table of tables) {
		const room = targets.get(table.scene);
		if (room?.kind === "ambient")
			result.push({
				cue: room,
				scene: table.scene,
				from: table.from,
				to: table.to,
				hold: table.from,
				after: 0,
			});
		for (const { id } of table.events) {
			const cue = targets.get(id);
			if (cue?.kind !== "action") continue;
			const at = actionSoundAt(table, id);
			if (at === undefined) continue;
			const from = Math.max(table.from, at + (cue.after ?? 0));
			if (from >= table.to) continue;
			const word = table.words.find(
				(word) => word.from <= from && from < word.to,
			);
			result.push({
				cue,
				scene: table.scene,
				from,
				hold: word?.from ?? from,
				to: from,
				after: from - at,
			});
		}
	}
	return result.toSorted((a, b) => a.hold - b.hold);
}

const pad = 0.001;
type Read = (
	revision: ChatSource,
	target: string,
	signal: AbortSignal,
) => Promise<ArrayBuffer>;
type Decode = (bytes: ArrayBuffer) => Promise<AudioBuffer>;

export function chatEffectQueue(read: Read, changed: () => void) {
	let revision: ChatSource = 0;
	let definitions: readonly ChatEffect[] = [];
	let planned: Scheduled[] = [];
	let tables: readonly Timetable[] = [];
	let score: Music | undefined;
	let musicJob: AbortController | undefined;
	let musicFrom = 0;
	let retryMusic = 0;
	const pending = new Map<string, AbortController>();
	const ready = new Map<ChatEffect["preset"], AudioBuffer>();
	const missed = new Set<string>();
	let unavailable = false;
	let failed = false;
	let elapsed = 0;
	let waited: { hold: number; from: number } | undefined;
	const needs = ({ cue }: Scheduled) =>
		!unavailable && !missed.has(cue.target) && !ready.has(cue.preset);
	function cancel() {
		musicJob?.abort();
		musicJob = undefined;
		for (const task of pending.values()) task.abort();
		pending.clear();
		waited = undefined;
	}
	function miss(target: string) {
		pending.get(target)?.abort();
		pending.delete(target);
		missed.add(target);
	}
	// Music never takes either of the two effect slots or sets a playback boundary.
	async function prepareMusic(
		cue: Music,
		decode: Decode,
		current: () => number,
	) {
		const abort = new AbortController();
		musicJob = abort;
		const signal = AbortSignal.any([abort.signal, AbortSignal.timeout(15_000)]);
		try {
			const buffer = await decode(await read(revision, cue.target, signal));
			if (musicJob !== abort) return;
			if (!(buffer.duration > 0 && buffer.duration <= 60))
				throw new Error("Invalid music duration");
			ready.set(cue.preset, buffer);
			// Keep the scene index even if later voice recordings change scene times.
			const at = current();
			musicFrom = tables.findLastIndex(({ from }) => from + pad < at) + 1;
			if (musicFrom < tables.length) changed();
		} catch (error) {
			if (musicJob !== abort) return;
			retryMusic =
				error instanceof ApiStatusError && error.status === 503
					? performance.now() + 1500
					: Infinity;
		} finally {
			if (musicJob === abort) musicJob = undefined;
		}
	}
	return {
		put(next: ChatSource, effects: readonly ChatEffect[]) {
			cancel();
			revision = next;
			definitions = effects;
			score = effects.find((cue) => cue.kind === "music");
			tables = [];
			musicFrom = retryMusic = 0;
			planned = [];
			missed.clear();
			ready.clear();
			unavailable = false;
			failed = false;
		},
		plan(next: readonly Timetable[]) {
			tables = next;
			planned = scheduleEffects(tables, definitions);
		},
		cancel,
		seek(at: number) {
			cancel();
			retryMusic = 0;
			if (at <= pad) musicFrom = 0;
			missed.clear();
			failed = false;
			for (const item of planned)
				if (item.cue.kind === "action" && item.from + pad < at)
					missed.add(item.cue.target);
		},
		failed: () => unavailable || failed,
		boundary(at: number) {
			return planned.find(
				(item) =>
					item.cue.kind === "action" && item.hold + pad >= at && needs(item),
			);
		},
		wait(target: string | undefined, now: number) {
			const hold = planned.find(({ cue }) => cue.target === target)?.hold;
			if (hold === undefined) waited = undefined;
			else if (waited?.hold !== hold) waited = { hold, from: now };
			else if (now - waited.from >= 3) {
				for (const item of planned)
					if (item.cue.kind === "action" && item.hold === hold && needs(item))
						miss(item.cue.target);
				failed = true;
				waited = undefined;
				changed();
			}
		},
		warm(
			at: number,
			speed: number,
			decode: Decode,
			current: () => number,
			speechBusy = false,
		) {
			const until = at + Math.min(20, Math.max(6, elapsed * speed * 2));
			const candidates = planned.filter(
				(item) => item.to + pad >= at && item.hold <= until && needs(item),
			);
			const next = [
				...candidates.filter(({ cue }) => cue.kind === "action"),
				...candidates.filter(({ cue }) => cue.kind === "ambient"),
			];
			for (const item of next) {
				if (pending.size >= 2) break;
				const { target, preset } = item.cue;
				if (
					pending.has(target) ||
					planned.some(
						({ cue }) => cue.preset === preset && pending.has(cue.target),
					)
				)
					continue;
				const abort = new AbortController();
				pending.set(target, abort);
				const began = performance.now();
				const signal = AbortSignal.any([
					abort.signal,
					AbortSignal.timeout(15_000),
				]);
				void read(revision, target, signal)
					.then(decode)
					.then((buffer) => {
						if (pending.get(target) !== abort) return;
						if (!(buffer.duration > 0 && buffer.duration <= 30))
							throw new Error("Invalid effect duration");
						for (const { cue, from } of planned)
							if (
								cue.preset === preset &&
								cue.kind === "action" &&
								from + pad < current()
							)
								missed.add(cue.target);
						ready.set(preset, buffer);
						const took = (performance.now() - began) / 1000;
						elapsed = elapsed ? (elapsed * 3 + took) / 4 : took;
					})
					.catch((error: unknown) => {
						if (pending.get(target) !== abort) return;
						missed.add(target);
						failed = true;
						if (error instanceof ApiStatusError && error.status === 424)
							unavailable = true;
					})
					.finally(() => {
						if (pending.get(target) !== abort) return;
						pending.delete(target);
						changed();
					});
			}
			if (
				score &&
				!unavailable &&
				!speechBusy &&
				!pending.size &&
				!musicJob &&
				!ready.has(score.preset) &&
				performance.now() >= retryMusic &&
				at < (tables.at(-1)?.to ?? 0)
			)
				void prepareMusic(score, decode, current);
		},
		mix(track: Track, loaded?: ReadonlyMap<string, AudioBuffer>) {
			const clips = { ...track.clips };
			const deeds = [...track.deeds];
			const scenes = { ...track.scenes };
			const decoded = new Map(loaded);
			for (const { cue, scene, after } of planned) {
				const buffer = ready.get(cue.preset);
				if (!buffer || missed.has(cue.target)) continue;
				const clip = `chat-effect/${audioKey(revision)}/${cue.preset}`;
				decoded.set(clip, buffer);
				clips[clip] = {
					data: "",
					seconds: buffer.duration,
					...(cue.kind === "ambient" && { loops: true }),
				};
				const loud = cue.loud ?? (cue.kind === "ambient" ? -3 : -10);
				if (cue.kind === "action")
					deeds.push({ event: cue.target, clip, after, loud, whole: true });
				else {
					const prior = scenes[scene];
					scenes[scene] = {
						around: [...(prior?.around ?? []), clip],
						music: prior?.music ?? [],
						loud: { ...prior?.loud, [clip]: loud },
					};
				}
			}
			const music = score && ready.get(score.preset);
			if (score && music && musicFrom < tables.length) {
				const clip = `chat-music/${audioKey(revision)}/${score.preset}`;
				decoded.set(clip, music);
				clips[clip] = { data: "", seconds: music.duration, loops: true };
				for (const { scene } of tables.slice(musicFrom)) {
					const prior = scenes[scene];
					if (prior?.music.length) continue;
					scenes[scene] = {
						around: prior?.around ?? [],
						music: [clip],
						loud: { ...prior?.loud, [clip]: -12 },
					};
				}
			}
			return { track: { ...track, clips, deeds, scenes }, decoded };
		},
	};
}
