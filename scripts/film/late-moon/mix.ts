/** 収録と読みの照合のあとで、声・曲・効果音を一本にする。声の長さと口の開きは、作品の lengths.json に書く。 */
import { mkdir, rename } from "node:fs/promises";
import { join } from "node:path";
import { voiceMotion } from "../../../src/play/speech";
import { heardIn } from "../../sound/cut";
import { secondsOfMp3 } from "../../sound/mp3";
import { lines, work, out } from "./voices";
import { readPart } from "../json/source";
import type { CutsB, CutsC, Timing } from "./parts";

const hz = 48000;
const sample = (seconds: number) => Math.round(hz * seconds);
const db = (level: number) => 20 * Math.log10(level);
const ff = ["ffmpeg", "-nostdin", "-loglevel", "error"];
await mkdir(out, { recursive: true });
async function read(file: string, channels = 2) {
	const p = Bun.spawn(
		[
			...ff,
			"-i",
			file,
			"-ac",
			String(channels),
			"-ar",
			String(hz),
			"-f",
			"f32le",
			"-",
		],
		{ stdout: "pipe", stderr: "inherit" },
	);
	const data = new Float32Array(await new Response(p.stdout).arrayBuffer());
	if ((await p.exited) || !data.length) throw Error(file);
	return data;
}
function levels(data: Float32Array) {
	let peak = 0,
		power = 0;
	for (const v of data) {
		peak = Math.max(peak, Math.abs(v));
		power += v * v;
	}
	return { peak, rms: Math.sqrt(power / data.length) };
}
const takes = new Map<string, Float32Array>();
const lengths: Record<
	string,
	{ seconds: number; levels?: string; shapes?: string }
> = {};
for (const { id, file, who } of lines) {
	const pcm = await read(file, 1);
	const { from, to, peak } = heardIn(
		pcm.filter((_, i) => i % 2 === 0),
		45,
	);
	if (peak < -40 || to <= from) throw Error(`無音 ${id}`);
	const v = pcm.subarray(sample(Math.max(0, from - 0.072)), sample(to + 0.106));
	lengths[id] = {
		seconds: Math.round((v.length / hz) * 1000) / 1000,
		...(who !== "語り" && voiceMotion([v], hz)),
	};
	takes.set(id, v);
}
const ledger = join(work, "lengths.json");
await Bun.write(ledger, `${JSON.stringify(lengths, null, "\t")}\n`);
if (
	await Bun.spawn([process.execPath, "fmt", ledger], { stdout: "ignore" })
		.exited
)
	throw Error("収録の長さを整形できません");

// 尺は、書いたばかりの長さから決まる。
const { beats, CLICK, duration, off, on } = await readPart<Timing>(
	"works/late-moon/timing.json",
);
const { landing, LIT, trials } = await readPart<CutsB>(
	"works/late-moon/cuts-b.json",
);
const { back, early, none, still } = trials;
const { FLY, REPORT } = await readPart<CutsC>("works/late-moon/cuts-c.json");
const { score, marks } = await import("./music");
const track = new Float32Array(sample(duration) * 2);
async function add(
	path: string,
	start: number,
	seconds: number,
	max: number,
	fade = 0.04,
	music = false,
) {
	const input = await read(path + ".mp3");
	const { peak, rms } = levels(input);
	if (!peak || (music && input.length / 2 < sample(seconds)))
		throw Error("音の長さ " + path);
	const gain = music ? Math.min(0.113 / peak, 0.017 / rms) : max / peak;
	const n = Math.min(sample(seconds), input.length / 2);
	for (let i = 0; i < n; i++) {
		const vol =
			gain * Math.min(1, i / sample(fade), (n - 1 - i) / sample(fade));
		const s = 2 * (sample(start) + i);
		track[s] = track[s]! + input[i * 2]! * vol;
		track[s + 1] = track[s + 1]! + input[i * 2 + 1]! * vol;
	}
}
for (const [name, , from, to] of score)
	await add(join(work, "music", name), from, to - from, 0.11, 1.4, true);
const fx = (
	name: string,
	time: number,
	seconds: number,
	peak: number,
	fade = 0.015,
) => add(join(work, "fx", name), time, seconds, peak, fade);
const borrowed = (name: string) => join(work, "../current-of-light/fx", name);
// 振り子は一秒に一度。5時27分ちょうどだけ、カチと鳴る。
for (let k = -9; CLICK + k < on("1-16") - 0.2; k++)
	if (k) await fx("tick", CLICK + k, 0.35, 0.07);
await fx("strike", CLICK - 0.02, 0.3, 0.24);
await fx("strike", on("1-15") - 0.75, 0.3, 0.13);
for (let t = on("7-3") - 0.2; t < off("7-7") + 0.4; t++)
	await fx("tick", t, 0.35, 0.06);
for (let t = marks.FREED + 0.4; t < marks.ARRIVE - 0.4; t++)
	await fx("tick", t, 0.35, 0.05);
// ぽつん。
for (const [at, loud] of [
	[on("2-5") - 0.1, 0.1],
	[off("2-5") + 2, 0.1],
	[on("7-11") + 0.55, 0.06],
	[on("7-11") + 1.05, 0.06],
	[on("7-12"), 0.06],
	[on("9-7") - 0.2, 0.1],
	[FLY, 0.07],
	[marks.ARRIVE, 0.15],
] as const)
	await fx("dot", at, 1.4, loud);
// 紙と、ペン。
for (const at of [
	on("1-8") + 0.5,
	on("2-8") + 2.3,
	on("2-8") + 3.1,
	on("3-7") + 0.4,
	on("3-7") + 1.7,
	on("4-3") - 0.1,
	on("4-4") + 0.4,
	on("6-5") + 0.2,
	on("6-5") + 1,
	off("8-9") - 1.4,
])
	await add(borrowed("paper"), at, 1.4, 0.1);
for (const [at, seconds] of [
	[REPORT + 0.4, 2.3],
	[on("7-9") + 0.3, 2.6],
	[off("7-12") + 0.7, 0.9],
] as const)
	await add(borrowed("pen"), at, seconds, 0.09, 0.12);
await fx("waves", on("2-10") - 0.8, on("2-11") - on("2-10") + 1, 0.06, 1.2);
await fx("drop", off("2-12") - 0.6, 1.4, 0.2);
await fx("night", 5, on("1-4") - 5.4, 0.035, 1.4);
await fx("night", off("4-14") + 1, 5.6, 0.035, 1.2);
// 玉の実験。出たらカチ、届いたらコン。
const intro = on("5-2") + 1.6;
for (const k of [0, 1])
	if (intro + 3 * k < on("5-3") - 0.4)
		await fx("strike", intro + 3 * k, 0.3, 0.17);
for (const [it, begins, end] of [
	[still, 0, on("5-9") - 1.3],
	[back, 0, on("5-9") - 1.3],
	[early, on("5-11") - 0.4, on("5-12") - 0.4],
	[none, 0, on("5-13") - 0.5],
] as const)
	for (let k = 0; k < it.many; k++) {
		const [gone, come] = [it.T + 3 * k, it.T + landing(it, k)];
		// 上と下は同時に出るので、カチは一度だけ。
		if (it !== back && gone < end && gone >= begins)
			await fx("strike", gone, 0.3, 0.17);
		if (come < end && come >= begins)
			await fx("knock", come - 0.02, 0.55, it === still ? 0.15 : 0.25);
	}
await fx("flame", LIT, 1.3, 0.12);
await fx("ride", on("4-16") - 2, off("4-16") - on("4-16") + 3, 0.07, 1.3);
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
	const duck = Math.min(1, (k * rms) / (under * 7));
	if (under) margin = Math.min(margin, db((k * rms) / (under * duck)));
	const wing = sample(0.12);
	for (let i = -wing; i < a.length + wing; i++) {
		const level = duck + ((1 - duck) * Math.max(0, -i, i - a.length)) / wing;
		const v = (a[i] ?? 0) * k * Math.min(1, i / 225, (a.length - 1 - i) / 385);
		for (let j = 2 * (start + i); j <= 2 * (start + i) + 1; j++)
			track[j] = track[j]! * level + v;
	}
}
const peak = levels(track).peak;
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
		...ff,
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
