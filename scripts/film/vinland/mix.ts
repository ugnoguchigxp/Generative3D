/** bun scripts/film/vinland/cues.ts && bun scripts/film/vinland/mix.ts */
import { join } from "node:path";
import { rename } from "node:fs/promises";
import roles from "../../../works/vinland/cast.json";
import { readModel } from "../../../src/people/model";
import { footfallsOf } from "../../../src/acting/footfalls";
import { secondsOfMp3 } from "../../sound/mp3";
import { amplitude, clip, sample, samples, rate } from "./cues";
import { work, out, cues } from "./music";
import { readPart } from "../json/source";
import type { Paths, Script, Timing } from "./parts";

const { chapters, plan } = await readPart<Script>("works/vinland/script.json");
const { duration, lead, lines } = await readPart<Timing>(
	"works/vinland/timing.json",
);
const { paths } = await readPart<Paths>("works/vinland/paths.json");

const track = new Float32Array(2 * sample(duration));
const base = (t: number) => sample(lead + t);
const max = (a: Float32Array) =>
	a.reduce((v, k) => Math.max(v, Math.abs(k)), 0);
const rms = (a: Float32Array) =>
	Math.sqrt(a.reduce((v, k) => v + k * k, 0) / a.length);
const db = (v: number) => 20 * Math.log10(Math.max(1e-9, v));
const fx = new Map<string, Float32Array>();
for (const name of [
	"lapping",
	"wind",
	"sea-waves",
	"stream",
	"rain",
	"crickets",
	"hearth",
	"hum",
	"wood",
	"pen",
	"paper",
	"strain",
	"splash",
	"step1",
	"step2",
]) {
	fx.set(name, await samples(join(work, "fx", name + ".mp3")));
}
function layer(
	a: Float32Array,
	at: number,
	gain: number,
	pan = 0,
	channels = 1,
	fade = 0.01,
	length = a.length / channels,
) {
	const left = gain * Math.sqrt(0.5 - 0.5 * pan),
		right = gain * Math.sqrt(0.5 + 0.5 * pan);
	const start = base(at);
	for (let n = 0; n < length && start + n < track.length / 2; n++) {
		const j = (start + n) * 2;
		if (j < 0) continue;
		const envelope = Math.min(1, n / sample(fade), (length - n) / sample(fade));
		track[j] = track[j]! + a[n * channels]! * left * envelope;
		track[j + 1] =
			track[j + 1]! + a[n * channels + channels - 1]! * right * envelope;
	}
}
// Crossfade locations rather than starting the sea again at every cut.
for (const [key, from, to, loud, pan] of [
	["sea-waves", -5, 59, -33, -0.21],
	["wind", 2, 184, -39, 0.27],
	["rain", 58, 68, -31, -0.19],
	["lapping", 66, 163, -32, -0.42],
	["sea-waves", 158, 198, -35, 0.45],
	["wind", 183, 262, -39, -0.09],
	["lapping", 208, 252, -40, 0.25],
	["sea-waves", 249, 312, -31, 0.26],
	["wind", 258, 328, -39, -0.31],
	["lapping", 298, 354, -36, 0.14],
	["wind", 327, 378, -39, -0.28],
	["sea-waves", 345, 385, -36, 0.19],
	["stream", 378, 419, -34, -0.24],
	["hearth", 414, 474, -36, 0.22],
	["crickets", 448, 519, -40, -0.36],
	["wind", 466, 501, -36, 0.2],
	["lapping", 516, 559, -36, 0.32],
	["sea-waves", 555, 583, -34, -0.32],
	["hum", 580, 681, -44, 0.13],
	["wind", 593, 600, -36, -0.27],
	["sea-waves", 680, 686, -36, 0.3],
	["lapping", 687, 704, -36, 0.13],
	["sea-waves", 701, 822, -33, -0.14],
	["wind", 705, 820, -39, 0.31],
	["lapping", 816, 840, -37, -0.17],
	["sea-waves", 838, 870, -32, 0.26],
	["wind", 839, 869, -37, -0.45],
] as const) {
	const a = fx.get(key)!,
		gain = amplitude(loud) / rms(a);
	for (let at = from; at < to; at += a.length / rate - 1.24)
		layer(a, at, gain, pan, 1, 1.24, Math.min(a.length, sample(to - at)));
}
for (const [key, from] of cues) {
	const a = await samples(join(work, "music", key + ".mp3"), 2);
	layer(a, from, amplitude(-28) / rms(a), 0, 2, 0.36);
}
const effects: { key: string; at: number; peak: number; pan: number }[] = [];
function spot(key: string, at: number, peak: number, pan = 0) {
	const a = fx.get(key)!;
	layer(a, at, amplitude(peak) / max(a), pan);
	effects.push({ key, at, peak, pan });
}
for (const at of [
	4.41, 12.86, 29.93, 35.1, 52.61, 61.3, 70.82, 103.27, 125.39, 137.61, 154.31,
	175.28, 181.17, 220.6, 251.92, 260.2, 282.64, 287.06, 350.82, 376.17, 382,
	407.1, 536.93, 694.31, 703.62, 724.35, 755.22, 761.13, 773.4, 797.2, 823.2,
	852.72,
])
	spot("strain", at, -24, 0.13);
for (const at of [
	1.29, 26.59, 30.02, 56.8, 62.71, 104.27, 138.2, 166.9, 262.4, 290.85, 294.31,
	328.09, 356.41, 377.89, 384.12, 397.29, 399.25, 557, 717.68, 725.13, 731,
	743.37, 764.41, 780.31, 815.64, 854.23, 862.91,
])
	spot("splash", at, -22, -0.24);
for (const at of [
	222.54, 224.14, 289.74, 351.99, 401.75, 417.65, 534, 545.8, 548.27, 686.79,
	692.22, 764.04, 802.13, 812.02,
])
	spot("wood", at, -20);
for (const at of [581.31, 586.88, 619.64, 628.97, 635.23, 639.55, 670.64])
	spot("paper", at, -26, 0.2);
for (const at of [613.37, 642.76, 653.43, 657.37, 665.84])
	spot("pen", at, -26, -0.18);
for (let i = 0; i < 17; i++)
	spot(
		i % 2 ? "step1" : "step2",
		214.92 + i * 0.377,
		-27 + 0.29 * i,
		-0.42 + 0.042 * i,
	);
const feet = footfallsOf(
	readModel(
		await Bun.file(
			join(import.meta.dir, "../../../src/people/assets/people.bin"),
		).bytes(),
	),
);
for (const { cut, role, way, mood } of paths) {
	const from = plan[cut - 1]![0],
		to = plan[cut]![0];
	const falls = feet(roles[role])(way, () => 0, mood);
	const threshold = [92, 93, 94].includes(cut);
	const onSill = threshold
		? falls
				.filter((step) => !step.stood)
				.sort((a, b) => Math.abs(a.at[1] + 2.52) - Math.abs(b.at[1] + 2.52))[0]
		: undefined;
	for (const foot of falls) {
		const at = from + foot.second;
		if (foot.stood || at < from || at > to - 0.08) continue;
		const depth = Math.abs(foot.at[1] + 2.52);
		// The sill is a single resonant plank. The ground beyond is turf.
		if (threshold && foot !== onSill) continue;
		const level = threshold
			? -18 - 5 * depth
			: [64, 69, 70, 79, 99].includes(cut)
				? -21
				: -27;
		spot(
			foot.left ? "step1" : "step2",
			at,
			level,
			Math.max(-0.58, Math.min(0.58, foot.at[0] * 0.22)),
		);
	}
}
await Bun.write(
	join(out, "effects.json"),
	JSON.stringify(effects.sort((a, b) => a.at - b.at)),
);
const voices = [];
let sceneGap = Infinity,
	gap = Infinity;
for (const [i, line] of lines.entries()) {
	const take = await clip(i);
	if (!line.take || line.seconds !== take.seconds)
		throw Error("口の時刻表を更新してください " + line.id);
	const prev = lines[i - 1];
	const scene = (t: number) => chapters.findLastIndex((c) => c.from <= t);
	if (prev) {
		const rest = line.at - prev.at - prev.seconds;
		gap = Math.min(gap, rest);
		if (scene(prev.at) !== scene(line.at)) sceneGap = Math.min(sceneGap, rest);
	}
	voices.push({ ...take, at: line.at, id: line.id });
}
if (gap < 0.2 || sceneGap < 1) throw Error("声の間が短いです");
// Follow the level of each line. Ramps stay outside the actual words.
const dip = new Float32Array(track.length / 2).fill(1);
for (const { at, audio, gain } of voices) {
	const start = base(at),
		end = start + audio.length;
	const voice = (rms(audio) * gain) / Math.SQRT2;
	const underneath = rms(track.subarray(2 * start, 2 * end));
	const level = Math.min(0.64, voice / (underneath * amplitude(13)));
	const fade = sample(0.34);
	for (let j = start - fade; j < end + fade; j++) {
		const d = Math.max(0, start - j, j - end) / fade;
		dip[j] = Math.min(dip[j]!, level + (1 - level) * d * d * (3 - 2 * d));
	}
}
for (let i = 0; i < track.length; i++) track[i] = track[i]! * dip[i >> 1]!;
let margin = Infinity;
for (const { at, audio, gain, id } of voices) {
	const j = 2 * base(at),
		voice = (gain * rms(audio)) / Math.SQRT2;
	const delta = db(voice / rms(track.subarray(j, j + 2 * audio.length)));
	if (delta < 6) throw Error("声が埋もれます " + id);
	margin = Math.min(delta, margin);
	layer(audio, at, gain, 0, 1, 0.004);
}
const peak = db(max(track));
if (!Number.isFinite(peak) || peak >= 0) throw Error("音割れ");
const boost = Math.min(6, -5 - peak);
const temp = join(out, "mix-next.mp3");
const job = Bun.spawn(
	[
		"ffmpeg",
		"-nostdin",
		"-loglevel",
		"error",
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
		"volume=" + boost + "dB",
		"-b:a",
		"160k",
		temp,
	],
	{ stdin: new Uint8Array(track.buffer), stderr: "inherit" },
);
if (await job.exited) throw Error("音を合成できません");
const seconds = secondsOfMp3(await Bun.file(temp).bytes());
if (!seconds || Math.abs(seconds - duration) > 0.02)
	throw Error("映像と音の尺が違います");
await rename(temp, join(out, "mix.mp3"));
console.log({
	seconds,
	voices: voices.length,
	music: cues.length,
	effects: effects.length,
	margin,
	peak: peak + boost,
	gap,
	sceneGap,
});
