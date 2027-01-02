/** After fill and the readings check. --score is a rehearsal with music and effects only. */
import { mkdir, rename } from "node:fs/promises";
import { join } from "node:path";
import { heardIn } from "../../sound/cut";
import { secondsOfMp3 } from "../../sound/mp3";
import { lines, work, out } from "./voices";
import { readPart } from "../json/source";
import type { Timing } from "./parts";

const rehearsal = process.argv.includes("--score");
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
if (!rehearsal) {
	const lengths: Record<string, number> = {};
	for (const { id, file } of lines) {
		const pcm = await read(file, 1);
		const { from, to, peak } = heardIn(
			pcm.filter((_, i) => i % 2 === 0),
			45,
		);
		if (peak < -40 || to <= from) throw Error("無音 " + id);
		const v = pcm.subarray(
			sample(Math.max(0, from - 0.072)),
			sample(to + 0.106),
		);
		lengths[id] = v.length / hz;
		takes.set(id, v);
	}
	const ledger = join(work, "lengths.json");
	await Bun.write(ledger, JSON.stringify(lengths, null, "\t") + "\n");
	if (
		await Bun.spawn([process.execPath, "fmt", ledger], { stdout: "ignore" })
			.exited
	)
		throw Error("収録の長さを整形できません");
}
const { cues, cue, at, duration } = await readPart<Timing>(
	"works/hayabusa/timing.json",
);
const { score } = await import("./music");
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
for (const id of ["1-9", "3-2", "11-1", "11-5", "11-8", "11-10", "12-5"])
	await fx(
		"wind",
		at(id),
		id === "11-10"
			? at("12-1") - at(id)
			: id === "11-5"
				? at("11-8") - at(id)
				: 7,
		0.043,
		1.04,
	);
for (const id of ["2-1", "2-7", "7-3", "7-4", "8-1", "10-7"])
	await fx("switch", at(id), 0.3, 0.16);
for (const id of ["3-10", "4-7", "8-12"])
	await fx("pass", at(id) - 0.12, 1.4, 0.094);
for (const id of ["2-10", "5-1", "5-7", "6-7", "8-15"])
	await add(join(work, "../current-of-light/fx/paper"), at(id), 1.4, 0.127);
await add(
	join(work, "../current-of-light/fx/paper"),
	cue("5-5").stop,
	1.4,
	0.127,
);
await fx("launch", at("7-9"), 6, 0.095, 0.23);
await fx("coin", at("9-2") - 0.37, 2.2, 0.208);
await fx("beacon", at("12-1"), 1.5, 0.19);
await add(
	join(work, "../../scripts/play/tales/fourth-launch/chopper-1"),
	at("12-5") - 1.72,
	4.6,
	0.116,
	0.64,
);
let gap = Infinity,
	margin = Infinity,
	last = 0,
	scene = 0;
if (!rehearsal)
	for (const b of cues) {
		const a = takes.get(b.id)!;
		const start = sample(b.start),
			{ peak, rms } = levels(a);
		const k = Math.min(0.62 / peak, 0.109 / rms);
		if (scene !== b.scene) gap = Math.min(gap, b.start - last);
		if (last > b.start) throw Error("声が重なります " + b.id);
		scene = b.scene;
		last = b.start + a.length / hz;
		const under = levels(track.subarray(start * 2, (start + a.length) * 2)).rms;
		const duck = Math.min(1, (k * rms) / (under * 7));
		if (under) margin = Math.min(margin, db((k * rms) / (under * duck)));
		const wing = sample(0.12);
		for (let i = -wing; i < a.length + wing; i++) {
			const level = duck + ((1 - duck) * Math.max(0, -i, i - a.length)) / wing;
			const v =
				(a[i] ?? 0) * k * Math.min(1, i / 225, (a.length - 1 - i) / 385);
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
	last >= duration - 10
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
