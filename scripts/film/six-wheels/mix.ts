/** 収録と読みの照合のあとで、声・曲・効果音を一本にする。声の長さを測り直してから、置く所を決める。 */
import { mkdir, rename } from "node:fs/promises";
import { join } from "node:path";
import flight from "../../../works/six-wheels/flight.json" with { type: "json" };
import { secondsOfMp3 } from "../../sound/mp3";
import { hz, read, sample, takes } from "./lengths";
import { out, work } from "./voices";
import { readPart } from "../json/source";
import type { CutsA, CutsB, CutsC, CutsD, Timing } from "./parts";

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
	"works/six-wheels/timing.json",
);
const a = await readPart<CutsA>("works/six-wheels/cuts-a.json");
const b = await readPart<CutsB>("works/six-wheels/cuts-b.json");
const c = await readPart<CutsC>("works/six-wheels/cuts-c.json");
const d = await readPart<CutsD>("works/six-wheels/cuts-d.json");
const { within } = b;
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
// 打ち上げと火星着陸。既録の噴射音と、この作品の最後の曲を使う。
const rocket = join(work, "../hayabusa/fx/launch");
await add(rocket, a.LAUNCH + 0.25, flight.approach, 0.17, 0.38);
await add(
	join(work, "music/home"),
	a.LAUNCH + flight.approach,
	17.9,
	0.11,
	0.9,
	true,
);
await fx(
	"wind",
	a.LAUNCH + flight.entry,
	flight.seconds - flight.entry,
	0.078,
	0.52,
);
await add(
	rocket,
	a.LAUNCH + flight.split + 0.38,
	flight.seconds - flight.split - 0.6,
	0.058,
	0.6,
);
await fx("lands", a.TOUCH, 0.5, 0.15);
// 火星の風。
for (const [from, to, loud] of [
	[a.START, on("2-1") + 3, 0.035],
	[on("2-4") - 0.5, a.FOUND, 0.025],
	[on("2-9") - 0.5, on("3-1") - 0.8, 0.045],
	[on("3-2") - 0.6, a.HELD, 0.03],
	[on("4-5") - 0.4, on("4-6"), 0.03],
	[b.STUCK, b.TEAR, 0.025],
	[on("7-2") - 0.4, on("7-3"), 0.03],
	[on("7-7") - 0.7, off("7-7") + 0.6, 0.03],
	[d.FIVE, on("11-8") - 0.8, 0.042],
	[off("11-9"), on("12-1") - 0.6, 0.03],
	[d.LAST, duration - 0.3, 0.036],
] as const)
	await fx("wind", from, to - from, loud, 0.8);
/** 前の一つはずっと高いまま。ほかの五つは、待つ間だけ、低くゆっくりになる。 */
async function motors(
	from: number,
	to: number,
	waits: readonly (readonly [number, number])[],
	loud: number,
) {
	await fx("motor", from, to - from, loud * 0.62, 0.25);
	let start = from;
	for (const [slow, quick] of waits) {
		await fx("motors", start, slow - start + 0.12, loud, 0.12);
		await fx("motors-slow", slow, 1.2, loud, 0.06);
		await fx("motors-wait", slow + 1, quick - slow - 0.9, loud * 0.8, 0.15);
		// 待ったまま場が終わる所では、もどさない。
		if (quick >= to) return;
		await fx("motors-quick", quick, 1.2, loud, 0.06);
		start = quick + 1;
	}
	await fx("motors", start, to - start, loud, 0.2);
}
await motors(on("2-1") - 2, on("2-1") + 1.2, [], 0.05);
await motors(b.STUCK, b.TEAR + 0.05, [], 0.11);
await motors(b.TRIO, b.PIERCE + 1.6, [], 0.05);
await motors(on("7-3") - 0.1, on("7-4"), [], 0.06);
await motors(c.SHOVE, on("9-4") + 0.8, [], 0.06);
await motors(
	on("9-5") - 0.2,
	on("10-1") - 0.7,
	[[c.waited.slow, c.waited.back]],
	0.11,
);
await motors(d.YARD, d.FIX, [], 0.05);
await motors(d.OVER, on("11-1") - 0.7, [], 0.05);
await motors(...d.runs.five, [], 0.07);
await motors(...d.runs.twenty, [], 0.05);
await motors(
	d.FIELD,
	on("11-8") - 0.9,
	[
		[d.WAITS, d.LANDS],
		[d.WAITS2, d.LANDS2],
	],
	0.13,
);
await motors(d.LAST, spoken + 0.9, [[d.HIT3 + 0.2, d.LANDS3]], 0.09);
for (const [at, loud] of [
	[within("5-7", 0.42), 0.12],
	[c.waited.back - 0.35, 0.26],
	[d.LANDS - 0.15, 0.34],
	[d.LANDS2 - 0.15, 0.3],
	[d.LANDS3 - 0.1, 0.26],
] as const)
	await fx("lands", at, 0.5, loud);
// かばんと、段。
await fx("rolls", b.PUSH + 0.6, off("5-1") - b.PUSH - 0.6, 0.06, 0.15);
for (const [at, loud] of [
	[off("5-1") + 0.02, 0.34],
	[off("5-1") + 1.32, 0.4],
	[off("5-1") + 2.22, 0.34],
	[b.HAUL + 0.33, 0.2],
	[b.HAUL + 0.95, 0.24],
] as const)
	await fx("bumps", at, 0.4, loud);
await fx("rolls", b.HAUL + 0.9, 1.4, 0.08, 0.1);
// 皮が裂ける。
await fx("tears", b.TEAR - 0.38, 1.9, 0.5);
await fx("door", b.DEPOT + 0.25, 1.1, 0.12);
await fx("crushed", b.PIERCE + 0.3, 3.2, 0.13);
for (let at = b.TIRED + 0.2; at < b.MORE - 0.4; at += 0.605)
	await fx("dents", at, 0.5, 0.09);
await fx("paper", b.MORE + 1.25, 0.6, 0.16);
await fx("spike", c.STAB - 0.03, 0.9, 0.46);
await fx("dents", c.POP - 0.03, 0.6, 0.46);
await fx("grinds", c.TURN + 1.4, c.TOP - c.TURN - 1, 0.07, 0.2);
await fx("grinds", c.TOP + 0.6, 4.6, 0.08, 0.3);
// 写真と、月めくり。
for (const at of [
	a.FOUND,
	a.HELD,
	on("3-6") - 0.1,
	on("6-6") - 0.4,
	on("12-7") - 0.4,
])
	await fx("paper", at, 0.6, 0.12);
for (let i = 0; i < 4; i++) await fx("paper", c.APRIL + i * 0.75, 0.6, 0.12);
for (let i = 0; i < 14; i += 2)
	await fx("pencil", a.BIG + 0.1 + (i * 1.9) / 14, 0.3, 0.05);
// 打つ手と、鉛筆。
for (let at = on("10-1") - 0.4; at < d.PAPER - 1.9; at += 1.95)
	await fx("keys", at, 2, 0.035);
await fx("keys", d.FIX + 0.1, 2, 0.04);
for (let at = d.PAPER + 0.5; at < off("10-2") - 0.6; at += 0.83)
	await fx("pencil", at, 0.5, 0.035);
// 骨をたどる光と、消えていく点線。
for (let i = 0; i < 10; i++)
	await fx("tone", within("12-2", 0.3 + 0.032 * i), 1.2, 0.05);
for (let i = 0; i < 8; i++) await fx("tone", d.VANISH + i * 0.19, 1.4, 0.07);
// 巻き尺。
const [pulled, held] = [within("12-9", 0.36), within("12-9", 0.76)];
await fx("tape-out", pulled, 2.4, 0.05, 0.1);
await fx("tape-out", held - 2.4, 2.4, 0.05, 0.1);
await fx("tape-out", d.TAPES + 0.5, 2.4, 0.09, 0.1);
await fx("tape-out", d.TAPES + 1.6, 2.4, 0.07, 0.1);
await fx("tape-back", off("12-10") + 0.95, 0.9, 0.16);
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
