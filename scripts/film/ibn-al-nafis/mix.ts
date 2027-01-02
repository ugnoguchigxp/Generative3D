/** 収録と読みの照合のあとで、声・曲・効果音を一本にする。声の長さを測り直してから、置く所を決める。 */
import { mkdir, rename } from "node:fs/promises";
import { join } from "node:path";
import { secondsOfMp3 } from "../../sound/mp3";
import { hz, read, sample, takes } from "./lengths";
import { out, work } from "./voices";
import { readPart } from "../json/source";
import type {
	CutsA,
	CutsB,
	CutsC,
	CutsD,
	CutsE,
	CutsF,
	CutsG,
	CutsH,
	CutsI,
	CutsJ,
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
const { BEAT, beats, duration, off, on } = await readPart<Timing>(
	"works/ibn-al-nafis/timing.json",
);
const a = await readPart<CutsA>("works/ibn-al-nafis/cuts-a.json");
const b = await readPart<CutsB>("works/ibn-al-nafis/cuts-b.json");
const c = await readPart<CutsC>("works/ibn-al-nafis/cuts-c.json");
const d = await readPart<CutsD>("works/ibn-al-nafis/cuts-d.json");
const e = await readPart<CutsE>("works/ibn-al-nafis/cuts-e.json");
const f = await readPart<CutsF>("works/ibn-al-nafis/cuts-f.json");
const g = await readPart<CutsG>("works/ibn-al-nafis/cuts-g.json");
const h = await readPart<CutsH>("works/ibn-al-nafis/cuts-h.json");
const i = await readPart<CutsI>("works/ibn-al-nafis/cuts-i.json");
const j = await readPart<CutsJ>("works/ibn-al-nafis/cuts-j.json");
const { score } = await import("./music");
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
const paper = (time: number, peak = 0.1, seconds = 1.2) =>
	borrowed("current-of-light/fx/paper", time, seconds, peak);
/** `from` から `to` まで、ペンの音をつづける。 */
async function writes(from: number, to: number, peak: number) {
	for (let at = from; at < to - 0.4; at += 1.72)
		await borrowed(
			"current-of-light/fx/pen",
			at,
			Math.min(1.6, to - at),
			peak,
			0.1,
		);
}
// 夜の部屋。虫の声と、ペンの音だけ。
await fx("night", a.A1, off("1-14") + 1.4 - a.A1, 0.014, 1);
await writes(a.A1 + 0.3, a.DROPS[0] - 1.5, 0.15);
await writes(on("1-6") + 0.5, on("1-10") - 0.4, 0.09);
await writes(off("1-11") + 0.5, on("1-12") - 0.6, 0.09);
for (const at of a.SLIDES) await paper(at, 0.09);
// 床に落ちるペン。
for (const at of [...a.DROPS, e.TOSSED + 0.95, i.PEN + 0.35])
	await fx("clack", at, 0.4, 0.3, 0.004);
await fx("whoosh", e.TOSSED - 0.1, 0.8, 0.05, 0.1);
await fx("whoosh", i.PEN - 0.5, 0.8, 0.05, 0.1);
// 脈。画の、とん、と同じ時に。
const pulse = async (from: number, to: number, peak: number) => {
	for (let at = from; at < to; at += BEAT) await fx("pulse", at, 0.98, peak);
};
await pulse(b.FIRST, on("2-7") - 0.6, 0.3);
await pulse(e.WAITS, e.GO - 0.6, 0.12);
for (const at of j.LUBS) await fx("pulse", at, 0.98, 0.2);
// 札。貼る音と、はがれる音。
for (const at of [c.STICK, f.STUCK, h.GUESS, i.STUCK, j.PAIRED]) {
	await paper(at - 0.05, 0.13, 0.5);
	await borrowed("carry-the-one/fx/tap", at + 0.14, 0.4, 0.1);
}
for (const at of [...d.TAPS, e.BUMP])
	await borrowed("carry-the-one/fx/tap", at, 0.4, 0.2);
for (const at of [
	c.RINGS + 1,
	d.LOOSE,
	h.PEELS,
	j.FALLS,
	j.LOOSE,
	j.RINGS10 + 1,
])
	await paper(at, 0.12);
// 冷蔵庫。
await fx("hum", on("3-14") - 0.8, on("4-1") - on("3-14") - 0.6, 0.02, 0.4);
await fx("fridge", c.OPENS, 0.6, 0.2);
await borrowed("pascal/fx/glass", c.RINGS, 0.82, 0.2);
await fx("hum", on("10-10") - 0.8, on("10-11") - on("10-10") - 0.4, 0.02, 0.4);
await fx("fridge", j.OPENS10, 0.6, 0.2);
await borrowed("pascal/fx/glass", j.RINGS10, 0.82, 0.2);
// 本と、紙。
for (const at of [on("3-1") + 0.2, i.OPENS])
	await borrowed("current-of-light/fx/book", at, 0.6, 0.15);
for (const at of [i.OPENS + 0.6, f.F2]) await paper(at, 0.09);
// 道が、つながる。
await fx("mark", e.LAND, 1.4, 0.09);
await fx("fits", e.HOME, 2.4, 0.12);
await fx("mark", e.WAITS, 1.4, 0.06);
await fx("mark", e.WAITS + 1.5, 1.4, 0.06);
await fx("mark", h.PEELS + 1.1, 1.4, 0.08);
await writes(off("5-7") + 1, off("5-8") + 0.2, 0.09);
await writes(on("6-6") - 0.4, off("6-6") + 0.3, 0.07);
// 本人へもどる二度。ペンの音だけ。
await writes(off("7-10") + 0.6, off("7-13") + 0.4, 0.08);
await writes(off("8-15") + 1.5, off("8-16") + 0.9, 0.08);
// 一回目。押しても、出ない。二回目は、ふき出す。
for (const at of [...g.TIES, g.TIED2]) await fx("taut", at, 0.7, 0.07, 0.05);
await fx("pour", g.PUSH, 2, 0.14, 0.3);
await fx("pour", g.PUSH + 1.5, 2, 0.08, 0.3);
await fx("pour", g.PUSH2, 1.9, 0.16, 0.1);
await borrowed("atlantic/fx/splash", g.BURST, 2.6, 0.3);
await fx("stream", g.BURST + 0.3, g.GUSHES + 0.6, 0.12, 0.5);
// レンズを、取り替える。
await borrowed("carry-the-one/fx/set-down", off("8-11") + 0.2, 0.6, 0.12);
// 書き写す手と、訳す字。
await writes(on("9-1") - 0.5, on("9-2") - 1.2, 0.09);
await fx("night", j.FIRST10 - 1, duration - j.FIRST10 + 0.6, 0.008, 1);
let gap = Infinity,
	margin = Infinity,
	last = 0,
	scene = 0;
for (const line of beats) {
	const said = takes.get(line.id)!;
	const start = sample(line.from),
		{ peak, rms } = levels(said);
	const k = Math.min(0.62 / peak, 0.109 / rms);
	if (scene !== line.scene) gap = Math.min(gap, line.from - last);
	if (last > line.from) throw Error("声が重なります " + line.id);
	scene = line.scene;
	last = line.from + said.length / hz;
	const under = levels(
		track.subarray(start * 2, (start + said.length) * 2),
	).rms;
	const duck = under ? Math.min(1, (k * rms) / (under * 7)) : 1;
	if (under) margin = Math.min(margin, db((k * rms) / (under * duck)));
	const wing = sample(0.12);
	for (let i = -wing; i < said.length + wing; i++) {
		const level = duck + ((1 - duck) * Math.max(0, -i, i - said.length)) / wing;
		const v =
			(said[i] ?? 0) * k * Math.min(1, i / 225, (said.length - 1 - i) / 385);
		for (let j = 2 * (start + i); j <= 2 * (start + i) + 1; j++)
			track[j] = track[j]! * level + (i >= 0 && i < said.length ? v : 0);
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
