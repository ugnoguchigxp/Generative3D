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
	Moves,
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
const { beats, duration, off, on, spoken } = await readPart<Timing>(
	"works/guest-star/timing.json",
);
const a = await readPart<CutsA>("works/guest-star/cuts-a.json");
const b = await readPart<CutsB>("works/guest-star/cuts-b.json");
const c = await readPart<CutsC>("works/guest-star/cuts-c.json");
const d = await readPart<CutsD>("works/guest-star/cuts-d.json");
const e = await readPart<CutsE>("works/guest-star/cuts-e.json");
const f = await readPart<CutsF>("works/guest-star/cuts-f.json");
const g = await readPart<CutsG>("works/guest-star/cuts-g.json");
const { DROP } = await readPart<Moves>("works/guest-star/moves.json");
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
// 夜の高い台の風、朝の鳥、海の波。
for (const [name, from, to, loud] of [
	["wind", 5, a.SUN + 1, 0.03],
	["wind", on("2-1") - 2.4, on("2-3") - 0.5, 0.035],
	["wind", on("2-8") - 0.3, off("2-8") + 0.8, 0.03],
	["wind", on("3-3") - 0.3, off("3-3") + 0.6, 0.025],
	["wind", on("4-1") - 3.3, on("4-1") - 1, 0.035],
	["wind", on("5-10"), d.DAWN + 3, 0.03],
	["sea", d.SEA, on("6-1") - 1.4, 0.055],
	["sea", f.LAMP + 0.3, f.COUNTED, 0.035],
	["wind", on("7-9") - 3.4, on("7-10") - 4, 0.03],
	["wind", spoken + 0.2, duration - 0.3, 0.02],
] as const)
	await fx(name, from, to - from, loud, 0.8);
for (const at of [
	a.SUN + 0.8,
	a.BLUE - 0.3,
	a.BRIDGE + 0.5,
	d.SECOND_BLUE - 1.8,
	on("7-9") - 3.2,
])
	await fx("birds", at, 3.4, 0.05, 0.05);
await fx("door", a.SUN + 3.1, 1.1, 0.06);
// 筆の音は、いつも同じ物。離れた時代の一行を、つなぐ。
for (const at of [
	a.FIRST + 0.9,
	a.SECOND + 0.8,
	a.THIRD + 0.8,
	d.FRIEND + 2.7,
	g.WRITE + 0.5,
	g.WRITE + 2.3,
	g.COPIES + 0.1,
	g.COPIES + 1.9,
])
	await fx("brush", at, 1.9, 0.12, 0.05);
// 札が、箱の底に着く。引っかかった一枚だけは、鳴らない。
const lands = DROP - 0.03;
for (const at of [
	b.DAY_IN,
	b.SUMMER_IN,
	b.SAGE_IN,
	b.GONE_IN,
	c.MOVED_IN,
	c.MIDDLE_IN,
	d.BECAME_IN,
	e.FASTER_IN,
	f.HEART_IN,
	f.PULSE_IN,
	f.WIND_IN,
	g.PLACE_IN,
])
	await fx("drop", at + lands, 0.6, 0.24);
await fx("drop-deep", e.STEADY_IN + lands, 0.9, 0.5);
await fx("lids", b.SHUT + 1.35, 0.7, 0.16);
// 写真を見くらべる、カチ。
for (let at = c.BLINK + c.PERIOD; at < c.RULER - 0.1; at += c.PERIOD)
	await fx("click", at, 0.3, 0.12);
for (const at of [c.RULER + 0.7, e.TURNED]) await fx("click", at, 0.3, 0.16);
/** 画の数が変わる時の一覧。 */
function changes(
	of: (t: number) => number,
	from: number,
	to: number,
	seconds = 1 / 240,
) {
	const at: number[] = [];
	for (let t = from, was = of(from); t < to; t += seconds) {
		const now = of(t);
		if (now !== was) at.push(t);
		was = now;
	}
	return at;
}
for (const at of [c.ONE + 0.1, c.TWO + 0.1]) await fx("step", at, 0.4, 0.2);
for (const at of changes((t) => Math.floor(c.strides(t)), c.RUN, c.RAN + 0.1))
	await fx("step", at, 0.4, 0.085);
for (const at of changes(e.walkedBack, e.BACK, e.HALT + 0.1))
	await fx("step", at, 0.4, 0.15);
for (const at of changes(
	(t) => Math.floor(e.tried(t) + 1e-6),
	e.TRY_BIG,
	e.TRIED + 0.1,
))
	await fx("step", at, 0.4, 0.12);
for (const at of changes(e.yearBack, e.TOGETHER, e.REACHED + 0.1))
	await fx("step", at, 0.4, 0.15);
for (const at of changes(e.yearOn, e.FORWARD, e.FORWARDED + 0.1))
	await fx("step", at, 0.4, 0.1);
// 紙と、鉛筆。
for (const at of [
	on("4-9") - 4,
	on("4-9") - 2.6,
	d.ASK + 0.4,
	d.ASK + 2.2,
	d.RING + 0.2,
	d.WRITES + 0.2,
	d.WRITES + 2,
	e.TRY_BIG + 0.1,
	e.TRY_BIG + 1.9,
	e.DRAFT + 0.3,
	e.DRAFT + 2,
	e.DRAFT + 4,
	g.CIRCLE + 0.2,
])
	await borrowed("current-of-light/fx/pen", at, 1.6, 0.07, 0.1);
for (const at of [
	on("2-3") - 0.2,
	a.FIRST + 0.1,
	a.SECOND + 0.1,
	a.THIRD + 0.1,
	on("3-2") - 0.7,
	d.LETTER,
	on("6-5") - 0.4,
	e.PRINT,
	g.OPENED + 0.6,
])
	await borrowed("current-of-light/fx/paper", at, 1.2, 0.08);
for (const at of [
	d.LIGHTS + 0.5,
	on("6-4") + 1.5,
	on("6-19") + 0.5,
	g.RIGHT,
	d.DAWN + 1.4,
])
	await fx("mark", at, 1.4, 0.08);
await fx("burst", d.LIGHTS + 2.6, 4, 0.12);
await fx("burst", g.FLASH - 0.1, 4, 0.16);
// 電波。灯台が、こちらを向くたびに一回。速くなると、つながって、一つの低い音になる。
const beat = await read(join(work, "fx/beat.mp3"));
const top = levels(beat).peak;
function hum(at: number, rate: number, loud: number) {
	const gain = (loud / top) * Math.min(1, 1 / Math.sqrt(rate * 0.05));
	for (let i = 0; i < beat.length; i++) {
		const s = 2 * sample(at) + i;
		if (s < track.length) track[s] = track[s]! + beat[i]! * gain;
	}
}
const silent = f.COUNTED - 0.5;
const pulses = changes(
	(t) => Math.floor(f.turns(t) + 1e-9),
	f.FIRST - 0.05,
	f.COUNTED,
	1 / 4800,
);
for (const [i, at] of pulses.entries()) {
	const rate = i + 1 < pulses.length ? 1 / (pulses[i + 1]! - at) : 30;
	hum(at, rate, 0.3 * (1 - Math.max(0, (at - silent) / 0.5)));
}
for (const [from, to, loud] of [
	[off("7-6") - 2.4, off("7-6") + 1.8, 0.05],
	[spoken + 0.7, spoken + 3.8, 0.06],
] as const)
	for (let at = from; at < to; at += 1 / 30)
		hum(at, 30, loud * Math.min(1, (at - from) / 0.8, (to - at) / 0.8));
let gap = Infinity,
	margin = Infinity,
	last = 0,
	scene = 0;
for (const it of beats) {
	const voice = takes.get(it.id)!;
	const start = sample(it.from),
		{ peak, rms } = levels(voice);
	const k = Math.min(0.62 / peak, 0.109 / rms);
	if (scene !== it.scene) gap = Math.min(gap, it.from - last);
	if (last > it.from) throw Error("声が重なります " + it.id);
	scene = it.scene;
	last = it.from + voice.length / hz;
	const under = levels(
		track.subarray(start * 2, (start + voice.length) * 2),
	).rms;
	const duck = under ? Math.min(1, (k * rms) / (under * 7)) : 1;
	if (under) margin = Math.min(margin, db((k * rms) / (under * duck)));
	const wing = sample(0.12);
	for (let i = -wing; i < voice.length + wing; i++) {
		const level =
			duck + ((1 - duck) * Math.max(0, -i, i - voice.length)) / wing;
		const v =
			(voice[i] ?? 0) * k * Math.min(1, i / 225, (voice.length - 1 - i) / 385);
		for (let j = 2 * (start + i); j <= 2 * (start + i) + 1; j++)
			track[j] = track[j]! * level + (i >= 0 && i < voice.length ? v : 0);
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
