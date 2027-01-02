/**
 * Puts all that is heard in a work into one recording, once its voices are there (../sound/fill.ts).
 *   bun scripts/film/mix.ts works/<work> --lengths           only measures the voices, for the timetable to be made of
 *   bun scripts/film/mix.ts works/<work> --music <studio>    has the Csound project make what sound.json asks of it
 *   bun scripts/film/mix.ts works/<work>                     both of it measured and joined: mix.mp3 for `film page`
 * The seconds of each voice and how the mouth goes are kept in its lengths.json. Its sound.json gives `duration`,
 * `beats` (when which line begins) and `sounds`, and `made` for what Csound is to make.
 */
import { existsSync } from "node:fs";
import { mkdir, rename } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { voiceMotion } from "../../src/play/speech";
import { heardIn } from "../sound/cut";
import { secondsOfMp3 } from "../sound/mp3";
import { reports, root } from "./build";
import { older } from "./json/older";
import { readPart } from "./json/source";
import { linesIn, type SpokenLine } from "./lines";

const RATE = 48_000;
/** Seconds that are left before and after the words of a voice, and in which all else gives way to it. */
const [AHEAD, AFTER, WING] = [0.072, 0.106, 0.12];
/** All else is to be this much softer than the voice over it. */
const UNDER = 7;
/** Seconds between the last voice of a scene and the first of the next. */
const BREAK = 1;

export type Sounding = {
	file: URL;
	/** The second of the film at which it begins. */
	at: number;
	/** Seconds that it is heard; without it, to its end. */
	long?: number;
	/** Of 1, at its loudest. */
	peak?: number;
	/** Goes under a scene: as loud as other music, whatever its peaks are. */
	music?: boolean;
	/** Goes round until `long` is over, one time going over into the next. */
	loops?: boolean;
	/** Seconds in which it comes up, and dies away. */
	fades?: readonly [up: number, away: number];
	/** −1 is left, 1 right. */
	pan?: number;
	/** So many times as fast, and that much higher. */
	rate?: number;
	/** The second of the recording from which it is taken. */
	offset?: number;
};
type Beat = { id: string; from: number; scene?: number };
type Plan = {
	duration: number;
	beats?: readonly Beat[];
	sounds?: readonly Sounding[];
	/** What Csound makes, by the name that it has in that project. */
	made?: readonly { file: URL; of: string; seconds: number }[];
};

const sample = (seconds: number) => Math.round(seconds * RATE);
export function loudness(data: Float32Array) {
	let [peak, power] = [0, 0];
	for (const it of data) {
		peak = Math.max(peak, Math.abs(it));
		power += it * it;
	}
	return { peak, rms: Math.sqrt(power / (data.length || 1)) };
}
/** Lays a sound of two channels into the track; how far into the recording is told by `rate` and `offset`. */
export function lay(
	track: Float32Array,
	input: Float32Array,
	it: Omit<Sounding, "file">,
) {
	const { at, music, loops, pan = 0, rate = 1, offset = 0, peak = 0.1 } = it;
	const [up, away] = it.fades ?? (music ? [1.4, 1.4] : [0.01, 0.015]);
	const has = (input.length / 2 / RATE - offset) / rate;
	const long = Math.min(it.long ?? has, loops ? Infinity : has);
	if (!(has > 0 && long > 0 && at >= 0 && up >= 0 && away >= 0))
		throw new Error(`音の長さか位置を確かめてください（${at}秒）`);
	if (music && !loops && it.long !== undefined && has < it.long - 0.1)
		throw new Error(`${at}秒からの曲が短く、${it.long}秒に足りません`);
	const loud = loudness(input);
	if (!loud.peak) throw new Error(`${at}秒の音は無音です`);
	const gain = music
		? Math.min(0.113 / loud.peak, 0.017 / loud.rms)
		: peak / loud.peak;
	const side = [Math.min(1, 1 - pan), Math.min(1, 1 + pan)];
	// Each time comes up just as the last dies away: together they are no louder than one.
	const cross = Math.min(1.2, has / 4);
	for (let begun = 0; ; begun += has - cross) {
		const last = begun + has >= long - 1e-6;
		const [comes, goes] = [begun ? cross : up, last ? away : cross];
		const [first, count] = [
			sample(at + begun),
			sample(Math.min(has, long - begun)),
		];
		for (let i = 0; i < count && 2 * (first + i) < track.length; i++) {
			const from = (offset + (i / RATE) * rate) * RATE;
			const [low, part] = [Math.floor(from), from % 1];
			const fade = Math.min(
				1,
				comes ? i / sample(comes) : 1,
				goes ? (count - 1 - i) / sample(goes) : 1,
			);
			for (const ear of [0, 1] as const) {
				const now = input[2 * low + ear] ?? 0;
				const next = input[2 * (low + 1) + ear] ?? now;
				track[2 * (first + i) + ear]! +=
					(now + (next - now) * part) * gain * fade * side[ear]!;
			}
		}
		if (last) break;
	}
}
/** Lays a voice over all that is there already, which gives way to it. */
export function speak(track: Float32Array, voice: Float32Array, at: number) {
	const [first, wing] = [sample(at), sample(WING)];
	const { peak, rms } = loudness(voice);
	const gain = Math.min(0.62 / peak, 0.109 / rms);
	const under = loudness(
		track.subarray(2 * first, 2 * (first + voice.length)),
	).rms;
	const least = Math.min(1, (gain * rms) / (under * UNDER));
	for (let i = -wing; i < voice.length + wing; i++) {
		const level =
			least + ((1 - least) * Math.max(0, -i, i - voice.length)) / wing;
		const said =
			(voice[i] ?? 0) *
			gain *
			Math.max(0, Math.min(1, i / 225, (voice.length - 1 - i) / 385));
		for (const j of [2 * (first + i), 2 * (first + i) + 1])
			if (j >= 0 && j < track.length) track[j] = track[j]! * level + said;
	}
}

const ffmpeg = ["ffmpeg", "-nostdin", "-loglevel", "error", "-y"];
const raw = ["-f", "f32le", "-ar", String(RATE)];
async function read(file: string, channels: number) {
	const run = Bun.spawn(
		[...ffmpeg, "-i", file, "-ac", String(channels), ...raw, "-"],
		{ stdout: "pipe", stderr: "inherit" },
	);
	const data = new Float32Array(await new Response(run.stdout).arrayBuffer());
	if ((await run.exited) || !data.length)
		throw new Error(`${file} を読めません`);
	return data;
}
/** The words alone, without the silence around them. */
async function wordsOf({ id, file }: SpokenLine) {
	const all = await read(file, 1);
	const { from, to, peak } = heardIn(
		all.filter((_, i) => i % 2 === 0),
		45,
	);
	if (peak < -40 || to <= from) throw new Error(`${id} の声が無音です`);
	return all.subarray(sample(Math.max(0, from - AHEAD)), sample(to + AFTER));
}

/** Measures all voices, and keeps what the timetable and the mouths need of them. */
async function measured(folder: string, lines: readonly SpokenLine[]) {
	const takes = new Map<string, Float32Array>();
	const lengths: Record<string, object> = {};
	for (const line of lines) {
		const words = await wordsOf(line);
		takes.set(line.id, words);
		lengths[line.id] = {
			seconds: Math.round((words.length / RATE) * 1000) / 1000,
			...voiceMotion([words], RATE),
		};
	}
	if (lines.length)
		await Bun.write(
			join(folder, "lengths.json"),
			`${JSON.stringify(lengths, null, "\t")}\n`,
		);
	return takes;
}
async function compose({ made = [] }: Plan, studio: string) {
	const { make } = (await import(resolve(studio, "src/book.ts"))) as {
		make: (
			of: string,
			how: { seconds: number },
			file: string,
		) => Promise<unknown>;
	};
	for (const { file, of, seconds } of made) {
		const path = fileURLToPath(file);
		const there = Bun.file(path);
		if (
			(await there.exists()) &&
			(secondsOfMp3(await there.bytes()) ?? 0) >= seconds - 0.06
		)
			continue;
		await mkdir(dirname(path), { recursive: true });
		await make(of, { seconds }, path);
	}
}
async function joined(
	{ duration, beats = [], sounds = [] }: Plan,
	takes: ReadonlyMap<string, Float32Array>,
	out: string,
) {
	const track = new Float32Array(2 * sample(duration));
	const files = new Map<string, Float32Array>();
	for (const { file, ...it } of sounds) {
		const path = fileURLToPath(file);
		if (!files.has(path)) files.set(path, await read(path, 2));
		lay(track, files.get(path)!, it);
	}
	const unsaid = [...takes.keys()].filter(
		(id) => !beats.some((it) => it.id === id),
	);
	if (unsaid.length)
		throw new Error(`時刻表に無い声があります。${unsaid.join("、")}`);
	let last: { to: number; scene?: number } = { to: 0 };
	let gap = Infinity;
	for (const { id, from, scene } of beats) {
		const voice = takes.get(id);
		if (!voice) continue;
		if (from < last.to) throw new Error(`声が重なります（${id}）`);
		if (last.to && scene !== last.scene) gap = Math.min(gap, from - last.to);
		speak(track, voice, from);
		last = { to: from + voice.length / RATE, scene };
	}
	const { peak } = loudness(track);
	const told = { duration, peak, gap, voices: takes.size, last: last.to };
	if (!(peak > 0 && peak <= 0.94) || gap < BREAK || last.to > duration)
		throw new Error(
			`音割れ、場面の間（${BREAK}秒以上）、終わりを確かめてください。${JSON.stringify(told)}`,
		);
	await mkdir(out, { recursive: true });
	const next = join(out, "mix-next.mp3");
	const run = Bun.spawn(
		[...ffmpeg, ...raw, "-ac", "2", "-i", "pipe:0", "-b:a", "160k", next],
		{ stdin: track, stderr: "inherit" },
	);
	if (await run.exited) throw new Error("音を書けません");
	const seconds = secondsOfMp3(await Bun.file(next).bytes()) ?? 0;
	if (Math.abs(seconds - duration) > 0.06)
		throw new Error(`音は${seconds}秒、映像は${duration}秒です`);
	await rename(next, join(out, "mix.mp3"));
	await Bun.write(
		join(out, "mix-check.json"),
		JSON.stringify(told, null, "\t"),
	);
	return told;
}

if (import.meta.main) {
	const { values, positionals } = parseArgs({
		allowPositionals: true,
		options: { lengths: { type: "boolean" }, music: { type: "string" } },
	});
	const work = (positionals[0] ?? "").replace(/\/$/, "");
	const folder = join(root, work);
	const file = join(folder, "sound.json");
	if (older.has(basename(folder)) || !existsSync(file))
		throw new Error(
			"bun scripts/film/mix.ts works/<作品>（sound.json のある作品。書き方は docs/film-json.md。前からの作品には専用の mix.ts がある）",
		);
	// (The timetable is made of the lengths: they are written before it is read.)
	const takes = values.music
		? new Map<string, Float32Array>()
		: await measured(folder, (await linesIn(work)) ?? []);
	if (values.lengths) console.log(`${takes.size}行の長さを測りました`);
	else {
		const plan = await readPart<Plan>(file);
		if (values.music) await compose(plan, values.music);
		else
			console.log(await joined(plan, takes, join(reports, basename(folder))));
	}
}
