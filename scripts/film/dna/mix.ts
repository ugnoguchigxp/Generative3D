/** 音を鳴らさず、全行を測って時刻を確定し、再生用の音声を作る。 */
import { join } from "node:path";
import { rename } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { heardIn } from "../../sound/cut";
import { secondsOfMp3 } from "../../sound/mp3";
import { lines, out } from "./voices";
import { readPart } from "../json/source";
import type { Sound, Timing } from "./parts";
import { keepPart } from "../json/keep";

const { effects, pieces } = await readPart<Sound>("works/dna/sound.json");

const rate = 48000;
const ff = ["ffmpeg", "-nostdin", "-hide_banner", "-loglevel", "error"];
async function decode(file: string, filter: string, hz: number, ch: number) {
	const job = Bun.spawn(
		[
			...ff,
			"-i",
			file,
			"-af",
			filter,
			"-ar",
			String(hz),
			"-ac",
			String(ch),
			"-f",
			"f32le",
			"-",
		],
		{ stdout: "pipe", stderr: "inherit" },
	);
	const data = new Float32Array(await new Response(job.stdout).arrayBuffer());
	if ((await job.exited) || !data.length) throw new Error(file);
	return data;
}
const lengths: Record<string, number> = {};
const takes = new Map<string, { from: number; file: string; to: number }>();
for (const { file, id } of lines) {
	const voice = await decode(file, "anull", 24000, 1);
	const m = heardIn(voice, 47);
	if (m.from < 0 || m.to <= m.from || m.peak < -46) throw new Error(id);
	const from = Math.max(m.from - 0.055, 0),
		to = Math.min(voice.length / 24000, m.to + 0.095);
	lengths[id] = Number((to - from).toFixed(4));
	takes.set(id, { file, from, to });
}
const file = join(import.meta.dir, "../../../works/dna/lengths.json");
await keepPart(
	file,
	"scripts/film/dna/mix.ts が測った、前後の無音を除いた秒数。",
	{ lengths },
);
const { beats, duration, chapters, close, tempo } = await readPart<Timing>(
	"works/dna/timing.json",
);
const stereo = new Float32Array(rate * duration * 2);
const amplitude = (db: number) => 10 ** (db / 20);
function strength(a: Float32Array) {
	let high = 0,
		power = 0;
	for (const x of a) {
		high = Math.max(high, Math.abs(x));
		power += x * x;
	}
	if (!Number.isFinite(power) || high < 0.00001)
		throw new Error("無音または不正な音声");
	return { high, rms: Math.sqrt(power / a.length) };
}
const sample = (t: number) => 2 * Math.round(t * rate);
// 語の切れ目では口を閉じる。再生用に間と速さを決めた後の声を20ミリ秒ずつ見る。
function parts(a: Float32Array) {
	const step = rate / 50;
	const levels: number[] = [];
	for (let i = 0; i < a.length; i += step) {
		const values = a.subarray(i, i + step);
		levels.push(
			Math.sqrt(values.reduce((s, x) => s + x * x, 0) / values.length),
		);
	}
	const threshold = Math.max(...levels) * 0.04;
	const spans: [number, number][] = [];
	for (const [i, v] of levels.entries()) {
		if (v < threshold) continue;
		const start = Math.max(0, i * 20 - 40) / 1000;
		const end =
			Math.min(Math.floor((a.length * 1000) / rate), i * 20 + 70) / 1000;
		const last = spans.at(-1);
		if (last && start - last[1] < 0.12) last[1] = end;
		else spans.push([start, end]);
	}
	return spans;
}
const phrases: Record<string, [number, number][]> = {};
async function lay(url: URL, start: number, end: number, fx = false) {
	const a = await decode(fileURLToPath(url), "anull", rate, 2);
	const { high, rms } = strength(a);
	const gain = fx ? Math.min(0.11 / high, amplitude(-34) / rms) : 1;
	const count = Math.min(a.length, sample(end - start));
	const at = sample(start);
	const fade = count === a.length ? sample(0.01) : sample(0.64);
	for (let i = 0; i < count; i++)
		stereo[at + i] =
			stereo[at + i]! + a[i]! * gain * Math.min(1, (count - i) / fade);
}
await lay(pieces[0]!, 0, 5);
for (const { scene, start, end } of chapters) {
	const until = Math.min(close, end);
	const from = scene === 1 ? 5 : start;
	const seconds = secondsOfMp3(await Bun.file(pieces[scene]!).bytes())!;
	// 謎を出す前半か、答えが動く後半に置く。
	const offset = [6, 7, 9, 10, 12, 13, 14].includes(scene)
		? Math.max(0, until - from - seconds)
		: 0;
	await lay(pieces[scene]!, from + offset, until);
}
await lay(pieces.at(-1)!, close, duration);
for (const [view, part, url] of effects) {
	const b = beats.find((b) => b.view === view)!;
	await lay(url, b.start + part * (b.end - b.start), b.end, true);
}
let prev = 0,
	scene = 0,
	gap = Infinity,
	maxGap = 0,
	contrast = Infinity;
for (const { speech, view, voice, scene: n, end } of beats) {
	if (!speech) continue;
	const { start } = speech;
	const rec = takes.get(view)!;
	const a = await decode(
		rec.file,
		`atrim=${rec.from}:${rec.to},asetpts=PTS-STARTPTS,highpass=f=60,atempo=${tempo}`,
		rate,
		1,
	);
	const stop = start + a.length / rate;
	if (voice === "ソラ") phrases[view] = parts(a);
	if (scene) {
		const pause = start - prev;
		if (n !== scene) gap = Math.min(gap, pause);
		maxGap = Math.max(maxGap, pause);
		if (pause < (scene === n ? 0 : 1) || pause > 5)
			throw new Error(view + " 声の間 " + pause);
	}
	if (stop > end + 0.001) throw new Error(view + " 声が長すぎます");
	const { rms, high } = strength(a);
	const scale = Math.min(0.68 / high, amplitude(-20) / rms);
	const at = sample(start);
	const bed = stereo.subarray(at, at + a.length * 2);
	let power = 0;
	for (const b of bed) power += b * b;
	const bg = Math.sqrt(power / bed.length);
	const duck = Math.min(1, (rms * scale) / (bg * amplitude(13)));
	contrast = Math.min(contrast, 20 * Math.log10((rms * scale) / (bg * duck)));
	for (let i = 0; i < a.length; i++) {
		const turn = Math.min(1, i / 1200, (a.length - i) / 1200);
		const voice = a[i]! * scale;
		const mix = 1 - (1 - duck) * turn;
		bed[2 * i] = bed[2 * i]! * mix + voice;
		bed[2 * i + 1] = bed[2 * i + 1]! * mix + voice;
	}
	scene = n;
	prev = stop;
}
const { high } = strength(stereo);
if (high >= 1) throw new Error("音割れ " + high);
const temp = join(out, "mix-next.mp3");
const enc = Bun.spawn(
	[
		...ff,
		"-y",
		"-ar",
		"48000",
		"-ac",
		"2",
		"-f",
		"f32le",
		"-i",
		"pipe:0",
		"-b:a",
		"160k",
		temp,
	],
	{ stdin: new Uint8Array(stereo.buffer), stderr: "inherit" },
);
if (await enc.exited) throw new Error("mix");
const seconds = secondsOfMp3(await Bun.file(temp).bytes());
if (!seconds || Math.abs(seconds - duration) > 0.02)
	throw new Error("尺 " + seconds);
await rename(temp, join(out, "mix.mp3"));
const cues = join(import.meta.dir, "../../../works/dna/phrases.json");
await keepPart(
	cues,
	"scripts/film/dna/mix.ts で測った、ソラが話している区間。発声の開始からの秒数。",
	{ phrases },
);
console.log({
	seconds,
	tempo,
	lines: lines.length,
	peakDb: 20 * Math.log10(high),
	gap,
	maxGap,
	contrast,
});
