/** 収録と読みの照合のあとで、声・曲・効果音を一本にする。声の長さを測り直してから、置く所を決める。 */
import { mkdir, rename } from "node:fs/promises";
import { join } from "node:path";
import { secondsOfMp3 } from "../../sound/mp3";
import { hz, read, sample, takes } from "./lengths";
import { out, work } from "./voices";
import { readPart } from "../json/source";
import type {
	CutsA,
	CutsD,
	CutsG,
	CutsH,
	CutsHill,
	CutsI,
	Timing,
} from "./parts";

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
const { beats, duration, off, on } = await readPart<Timing>(
	"works/ulugh-beg/timing.json",
);
const { BLOWS } = await readPart<CutsA>("works/ulugh-beg/cuts-a.json");
const { LET } = await readPart<CutsD>("works/ulugh-beg/cuts-d.json");
const { COUNT } = await readPart<CutsG>("works/ulugh-beg/cuts-g.json");
const { AFTER, FILED, LATER, RUN } = await readPart<CutsH>(
	"works/ulugh-beg/cuts-h.json",
);
const { BRUSH, FALL } = await readPart<CutsI>("works/ulugh-beg/cuts-i.json");
const { PERIOD } = await readPart<CutsHill>("works/ulugh-beg/cuts-hill.json");
const { score, marks } = await import("./music");
const { CLINK, FELL, GONG, NOONAT } = marks;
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
	await add(
		join(work, "music", name),
		from,
		to - from,
		0.11,
		name === "title" ? 0.3 : 0.9,
		true,
	);
const fx = (
	name: string,
	time: number,
	seconds: number,
	peak: number,
	fade = 0.012,
) => add(join(work, "fx", name), time, seconds, peak, fade);
const borrowed = (
	name: string,
	time: number,
	seconds: number,
	peak: number,
	fade = 0.02,
) => add(join(work, "..", name), time, seconds, peak, fade);
// 仕事場の火と、丘の風。
for (const [name, from, to, loud] of [
	["fire", 5.2, off("1-5") + 0.8, 0.05],
	["wind", off("1-5") + 0.8, on("2-1") - 1.8, 0.04],
	["fire", on("4-8") - 1.6, on("4-20") - 1.2, 0.04],
	["wind", on("4-20") - 1, on("4-22") - 1.2, 0.04],
	["fire", on("4-22") - 1, on("5-1") - 1.4, 0.045],
	["wind", on("6-1") - 1.5, off("6-3") + 0.4, 0.035],
	["wind", on("6-14") - 1.4, on("6-17") - 1.6, 0.04],
	["wind", on("7-1") - 4, on("7-3") - 1, 0.03],
	["wind", AFTER + 2, on("9-5") - 0.8, 0.045],
	["wind", off("9-7") + 1, on("9-11") - 1.6, 0.04],
	["wind", GONG - 5, GONG + 5, 0.02],
	["wind", marks.GLIDE[1] - 1, duration - 0.3, 0.022],
] as const)
	await fx(name, from, to - from, loud, 1);
for (const at of [...BLOWS, FELL]) await fx("breaks", at, 2.8, 0.42);
await fx("struck", GONG, 3.6, 0.2);
for (const [first, from, to] of [
	[on("1-6") - 0.9, off("1-5") + 1, on("1-7") - 1.4],
	[on("6-14") - 0.5, on("6-14") - 1.4, on("6-15") - 0.2],
	[on("6-14") + 5.8, on("6-15") - 0.2, on("6-16") - 0.8],
] as const)
	for (let k = -4; k < 6; k++) {
		const at = first + k * PERIOD;
		if (at > from && at < to) await fx("pick", at, 0.5, 0.2);
	}
// 紙と、ペン。
for (const at of [
	on("2-1") - 1.5,
	on("2-1") + 0.4,
	on("2-7") + 1.7,
	on("2-7") + 3.4,
	on("2-7") + 5,
	FILED + 0.3,
	FILED + 2,
	LATER + 0.6,
	LATER + 2.3,
])
	await borrowed("current-of-light/fx/pen", at, 1.6, 0.07, 0.1);
for (const at of [
	...[0, 1, 2, 3, 4].map((k) => on("2-6") - 0.6 + k * 0.92),
	on("2-8") + 0.2,
	LET + 0.1,
	LATER,
	on("9-5") - 0.2,
	off("9-7") + 1.3,
])
	await borrowed("current-of-light/fx/paper", at, 1.2, 0.08);
await borrowed("current-of-light/fx/book", on("8-3") + 0.6, 0.6, 0.12);
await borrowed("current-of-light/fx/book", AFTER + 1.55, 0.6, 0.2);
// 印がつく所。
for (const at of [
	on("5-5") + 0.65,
	on("5-8") - 0.3,
	on("7-9") - 0.2,
	on("7-13") - 0.4,
	RUN.run[1] - 0.1,
])
	await fx("mark", at, 1.4, 0.09);
await fx("light", NOONAT, 3, 0.12);
// 一度ごとに一つ。画の数と同じ時に鳴る。
for (let n = 1; n <= 46; n++)
	await fx(
		"tick",
		COUNT[0] + (COUNT[1] - COUNT[0]) * (n / 46) ** (1 / 1.7),
		0.35,
		0.09,
	);
for (const k of [0, 1, 2])
	await fx("step", on("7-1") - 1.5 + k * 0.72, 0.5, 0.08);
for (const u of [0.16, 0.3, 0.44, 0.6, 0.76])
	await fx("falls", FALL[0] + (FALL[1] - FALL[0]) * u, 1.8, 0.09);
for (const at of [on("9-8") - 0.65, on("9-8") + 1.15])
	await borrowed("current-of-light/fx/dig", at, 1, 0.16);
await fx("spade", CLINK, 0.9, 0.42);
await fx("brush", BRUSH[0], BRUSH[1] - BRUSH[0], 0.07, 0.3);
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
