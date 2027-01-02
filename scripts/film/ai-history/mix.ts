import { mkdir, rename } from "node:fs/promises";
import { join } from "node:path";
import { heardIn } from "../../sound/cut";
import { secondsOfMp3 } from "../../sound/mp3";
import { score } from "./music";
import { lines } from "./voices";
import { readPart } from "../json/source";
import type { Edit, Script } from "./parts";

const { duration, timing } = await readPart<Edit>("works/ai-history/edit.json");
const { chapters } = await readPart<Script>("works/ai-history/script.json");

const root = join(import.meta.dir, "../../..");
const out = join(root, "verification-reports/film/ai-history");
const ffmpeg = ["ffmpeg", "-nostdin", "-loglevel", "error"];
const rate = 48_000;
const sample = (t: number) => Math.round(rate * t);
const amplitude = (db: number) => 10 ** (db / 20);
const tracks = new Map(lines.map((line) => [line.id, line.file]));

async function samples(file: string, channels = 1) {
	const job = Bun.spawn(
		[
			...ffmpeg,
			"-i",
			file,
			"-ac",
			String(channels),
			"-ar",
			String(rate),
			"-f",
			"f32le",
			"pipe:1",
		],
		{ stdout: "pipe", stderr: "inherit" },
	);
	const raw = new Float32Array(await new Response(job.stdout).arrayBuffer());
	if ((await job.exited) || !raw.length)
		throw new Error("音源を読めません " + file);
	return raw;
}

async function recording(id: string) {
	const source = tracks.get(id);
	if (!source) throw new Error("収録の指定がありません " + id);
	const raw = await samples(source);
	// heardIn は 24 kHz。合成には 48 kHz のまま使う。
	const heard = heardIn(
		raw.filter((_, j) => j % 2 === 0),
		42,
	);
	if (heard.peak < -45 || heard.to <= heard.from)
		throw new Error("無音の収録 " + id);
	const audio = raw.subarray(
		sample(Math.max(0, heard.from - 0.04)),
		sample(heard.to + 0.08),
	);
	const length = audio.length / rate;
	const gain = amplitude(Math.min(-4 - heard.peak, -19 - heard.loudest));
	return {
		id,
		audio,
		length,
		gain,
		voicePower: (power(audio) * gain ** 2) / 2,
	};
}
type Clip = Awaited<ReturnType<typeof recording>>;
const clips = new Map<string, Clip>();
for (const chapter of chapters)
	for (const { id } of chapter.lines) clips.set(id, await recording(id));
const lengths = Object.fromEntries(
	Array.from(clips, ([id, { length }]) => [
		id,
		Math.ceil(length * 1000) / 1000,
	]),
);
const scenes = timing(lengths);
const readings: (Clip & { at: number })[] = [];
let previousEnd = -2;
let minSceneGap = Infinity;
let minGap = Infinity;
for (const scene of scenes) {
	for (const [j, { id, at, to }] of scene.voices.entries()) {
		const clip = clips.get(id)!;
		const gap = at - previousEnd;
		if (j === 0) minSceneGap = Math.min(minSceneGap, gap);
		minGap = Math.min(minGap, gap);
		if (gap < 0.2 || to > scene.to || to > duration - 10)
			throw Error("声と間を確認 " + id + " " + gap + " " + to);
		readings.push({ ...clip, at });
		previousEnd = to;
	}
}
if (minSceneGap < 1)
	throw new Error(`場面間の声の間 ${minSceneGap.toFixed(2)}秒`);

const mix = new Float32Array(2 * sample(duration));
function addMono(clip: Float32Array, start: number, gain: number) {
	const at = sample(start);
	for (let i = 0; i < clip.length; i++) {
		const j = 2 * (at + i);
		const v = clip[i]! * gain * Math.SQRT1_2;
		mix[j] = mix[j]! + v;
		mix[j + 1] = mix[j + 1]! + v;
	}
}
function power(clip: Float32Array) {
	let sum = 0;
	for (const x of clip) sum += x * x;
	return sum / clip.length;
}
const maximum = (clip: Float32Array) =>
	clip.reduce((high, value) => Math.max(high, Math.abs(value)), 0);

// 曲は編集後の尺で収録済み。左右の楽器の受け渡しを残す。
for (const { name, file, from, to } of score) {
	const audio = await samples(file, 2);
	if (audio.length !== 2 * sample(to - from) || !(power(audio) > 0))
		throw new Error("曲の尺または音量を確認してください " + name);
	const gain = amplitude(-12);
	const start = 2 * sample(from);
	for (let i = 0; i < audio.length; i++) mix[start + i] = audio[i]! * gain;
}
// 台詞ごとに声と曲の差を 13 dB 以上取り、語尾の後にゆっくり戻す。紙や打音はそのまま。
const before = sample(0.45);
const after = sample(0.9);
for (const { at, audio, voicePower } of readings) {
	const first = sample(at);
	const last = first + audio.length;
	const music = power(mix.subarray(2 * first, 2 * last));
	const under = Math.min(0.55, amplitude(-13) * Math.sqrt(voicePower / music));
	for (
		let i = Math.max(0, first - before);
		i < Math.min(mix.length / 2, last + after);
		i++
	) {
		const ramp = Math.max(0, (first - i) / before, (i - last) / after);
		const gain = under + (1 - under) * ramp * ramp * (3 - 2 * ramp);
		mix[2 * i] = mix[2 * i]! * gain;
		mix[2 * i + 1] = mix[2 * i + 1]! * gain;
	}
}
const mark = (id: string, offset: number, after = false) => {
	const clip = readings.find((x) => x.id === id)!;
	return clip.at + (after ? clip.length : 0) + offset;
};
const paper = "works/xray/fx/paper.mp3";
const tap = "works/darwin/fx/tap.mp3";
const knock = "works/current-of-light/fx/knock.mp3";
const motor = "works/paper-voice/fx/motor.mp3";
const effectCues = [
	{ file: knock, at: 5, db: -19 },
	{ file: paper, at: mark("01-03", 0.15, true), db: -23 },
	{ file: paper, at: mark("01-06", 0.05, true), db: -22 },
	{ file: tap, at: mark("02-08", 0), db: -26 },
	{ file: motor, at: mark("03-07", -0.68, true), db: -23 },
	{ file: paper, at: mark("03-08", 0), db: -26 },
	{ file: tap, at: mark("04-05", -0.35), db: -24 },
	{ file: paper, at: mark("05-09", -0.7), db: -23 },
	{ file: tap, at: mark("05-10", 0.1), db: -23 },
	{ file: paper, at: mark("06-01", -0.25), db: -25 },
	{ file: tap, at: mark("06-06", 0), db: -24 },
	{ file: paper, at: mark("07-04", -0.5), db: -26 },
	{ file: tap, at: mark("07-08", -0.2), db: -26 },
	{ file: paper, at: mark("08-05", 0.3), db: -26 },
	...[0, 1, 2, 3, 4, 5].map((i) => ({
		file: tap,
		at: mark("08-11", 1 + i * 0.55),
		db: -32,
	})),
	{ file: paper, at: mark("08-12", -0.1), db: -26 },
	{ file: tap, at: mark("08-13", 1), db: -25 },
	{ file: paper, at: mark("09-01", 0.1), db: -26 },
	{ file: motor, at: mark("09-03", 4.2), db: -27 },
	{ file: paper, at: mark("09-04", 0.1, true), db: -23 },
	{ file: paper, at: mark("10-05", 0), db: -24 },
	{ file: paper, at: mark("10-p2", -0.1), db: -26 },
	{ file: tap, at: mark("10-p5", 0.1, true), db: -26 },
	{ file: knock, at: mark("10-15", -0.55), db: -28 },
	{ file: paper, at: mark("10-16", -1.7), db: -25 },
];
for (const cue of effectCues) {
	const audio = await samples(join(root, cue.file));
	if (cue.file === motor) {
		const tail = sample(1.15);
		for (let j = 0; j < audio.length; j++)
			audio[j] =
				audio[j]! * Math.max(0, Math.min(1, j / 900, (tail - j) / 4100));
	}
	const at = cue.at;
	addMono(audio, at, amplitude(cue.db) / maximum(audio));
}
let minVoiceDb = Infinity;
for (const { id, audio, at, gain, voicePower } of readings) {
	const start = 2 * sample(at);
	const background = power(mix.subarray(start, start + 2 * audio.length));
	const margin = 10 * Math.log10(voicePower / background);
	if (margin < 6)
		throw new Error(`声が埋もれます ${id} ${margin.toFixed(1)} dB`);
	minVoiceDb = Math.min(minVoiceDb, margin);
	addMono(audio, at, gain);
}
const peak = maximum(mix);
if (!Number.isFinite(peak) || peak >= 1) throw new Error("音割れ");
const peakDb = 20 * Math.log10(peak);
const finalGainDb = Math.min(5, -6 - peakDb);

await mkdir(out, { recursive: true });
const temp = join(out, "mix-next.mp3");
const encoder = Bun.spawn(
	[
		...ffmpeg,
		"-y",
		"-f",
		"f32le",
		"-ar",
		String(rate),
		"-ac",
		"2",
		"-i",
		"pipe:0",
		"-af",
		`volume=${finalGainDb}dB`,
		"-b:a",
		"160k",
		temp,
	],
	{ stdin: new Uint8Array(mix.buffer), stderr: "inherit" },
);
if (await encoder.exited) throw new Error("mix.mp3 を書けません");
const seconds = secondsOfMp3(await Bun.file(temp).bytes());
if (seconds === undefined || Math.abs(seconds - duration) > 0.02)
	throw new Error(
		`音声と映像の長さが違います。音声 ${seconds}、映像 ${duration}`,
	);
await Bun.write(
	join(root, "works/ai-history/lengths.json"),
	JSON.stringify(lengths, null, "\t") + "\n",
);
await rename(temp, join(out, "mix.mp3"));
console.log({
	seconds,
	readings: readings.length,
	music: score.length,
	minVoiceDb,
	peakDb: peakDb + finalGainDb,
	minSceneGap,
	minGap,
});
