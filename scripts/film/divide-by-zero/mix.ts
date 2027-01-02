/** 収録と読みの照合のあとで、声・曲・効果音を一本にする。声の長さを測り直してから、置く所を決める。 */
import { mkdir, rename } from "node:fs/promises";
import { join } from "node:path";
import { secondsOfMp3 } from "../../sound/mp3";
import { hz, read, sample, takes } from "./lengths";
import { out, work } from "./voices";
import { readPart } from "../json/source";
import type { Timing } from "./parts";

const db = (level: number) => 20 * Math.log10(level);
await mkdir(out, { recursive: true });
function levels(data: Float32Array) {
	let peak = 0,
		power = 0;
	for (const v of data) {
		peak = Math.max(peak, Math.abs(v));
		power += v * v;
	}
	return { peak, rms: Math.sqrt(power / data.length) };
}
// 尺は、書いたばかりの長さから決まる。
const { beats, duration } = await readPart<Timing>(
	"works/divide-by-zero/timing.json",
);
const { score } = await import("./music");
const { silent, sounds } = await import("./sounds");
const track = new Float32Array(sample(duration) * 2);
const heard = new Map<string, Float32Array>();
async function add(
	path: string,
	start: number,
	seconds: number,
	max: number,
	fade = 0.04,
	music = false,
) {
	const input = heard.get(path) ?? (await read(path + ".mp3"));
	heard.set(path, input);
	const { peak, rms } = levels(input);
	if (!peak || (music && input.length / 2 < sample(seconds)))
		throw Error("音の長さ " + path);
	const gain = music ? Math.min(0.113 / peak, 0.017 / rms) : max / peak;
	const long = input.length / 2;
	// 風や火は、短い録音をくり返す。
	const n =
		music || seconds <= long / hz
			? Math.min(sample(seconds), long)
			: seconds > 4
				? sample(seconds)
				: long;
	for (let i = 0; i < n; i++) {
		const vol =
			gain * Math.min(1, i / sample(fade), (n - 1 - i) / sample(fade));
		const s = 2 * (sample(start) + i);
		const k = 2 * (i % long);
		if (s + 1 >= track.length) break;
		track[s] = track[s]! + input[k]! * vol;
		track[s + 1] = track[s + 1]! + input[k + 1]! * vol;
	}
}
for (const [name, , from, to] of score)
	await add(join(work, "music", name), from, to - from, 0.11, 0.9, true);
for (const { name, at, long, peak, fade = 0.012 } of sounds) {
	const file = name.includes("/")
		? join(work, "..", name)
		: join(work, "fx", name);
	const seconds = long ?? secondsOfMp3(await Bun.file(`${file}.mp3`).bytes())!;
	await add(file, at, seconds, peak, fade);
}
// 音を止めた所が、本当に静かか。
for (const [from, to] of silent) {
	const { peak } = levels(track.subarray(2 * sample(from), 2 * sample(to)));
	if (peak > 0.004) throw Error(`静けさに音があります ${from}秒 ${db(peak)}dB`);
}
let gap = Infinity,
	margin = Infinity,
	last = 0,
	scene = 0;
for (const b of beats) {
	const a = takes.get(b.id)!;
	const start = sample(b.from),
		{ peak, rms } = levels(a);
	const k = Math.min(0.62 / peak, 0.109 / rms);
	if (scene !== b.scene) gap = Math.min(gap, b.from - last);
	if (last > b.from) throw Error("声が重なります " + b.id);
	scene = b.scene;
	last = b.from + a.length / hz;
	const under = levels(track.subarray(start * 2, (start + a.length) * 2)).rms;
	const duck = under ? Math.min(1, (k * rms) / (under * 7)) : 1;
	if (under) margin = Math.min(margin, db((k * rms) / (under * duck)));
	const wing = sample(0.12);
	for (let i = -wing; i < a.length + wing; i++) {
		const level = duck + ((1 - duck) * Math.max(0, -i, i - a.length)) / wing;
		const v = (a[i] ?? 0) * k * Math.min(1, i / 225, (a.length - 1 - i) / 385);
		for (let j = 2 * (start + i); j <= 2 * (start + i) + 1; j++)
			track[j] = track[j]! * level + (i >= 0 && i < a.length ? v : 0);
	}
}
const { peak } = levels(track);
if (
	!Number.isFinite(peak) ||
	peak > 0.94 ||
	gap < 1 ||
	margin < 15 ||
	last > duration - 10
)
	throw Error(JSON.stringify({ peak, gap, margin, last }));
const next = join(out, "next.mp3");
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
		"48000",
		"-ac",
		"2",
		"-i",
		"pipe:0",
		"-b:a",
		"160k",
		next,
	],
	{ stdin: track, stderr: "inherit" },
);
if (await job.exited) throw Error("音の合成失敗");
const seconds = secondsOfMp3(await Bun.file(next).bytes());
if (!seconds || Math.abs(seconds - duration) > 0.06)
	throw Error("音の長さ " + seconds);
const report = {
	seconds,
	duration,
	peakDb: db(peak),
	gap,
	margin,
	lines: takes.size,
	last,
};
await rename(next, join(out, "mix.mp3"));
await Bun.write(join(out, "mix-check.json"), JSON.stringify(report, null, 2));
console.log(report);
