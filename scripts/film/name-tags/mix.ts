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
	"works/name-tags/timing.json",
);
const a = await readPart<CutsA>("works/name-tags/cuts-a.json");
const b = await readPart<CutsB>("works/name-tags/cuts-b.json");
const c = await readPart<CutsC>("works/name-tags/cuts-c.json");
const d = await readPart<CutsD>("works/name-tags/cuts-d.json");
const e = await readPart<CutsE>("works/name-tags/cuts-e.json");
const f = await readPart<CutsF>("works/name-tags/cuts-f.json");
const g = await readPart<CutsG>("works/name-tags/cuts-g.json");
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
/** 白い札が、上がるか、下がる。 */
const slip = (at: number, peak = 0.15) => fx("slip", at, 0.4, peak, 0.004);
/** 箱が、床に置かれる。ふたが開く。 */
const put = (at: number) => borrowed("carry-the-one/fx/set-down", at, 0.6, 0.2);
const opens = async (at: number) => {
	await fx("arm", at - 1.1, 1.5, 0.045, 0.15);
	await fx("lid", at, 0.7, 0.2, 0.004);
};
/** `from` から `to` まで、石の道を歩く。 */
async function walks(from: number, to: number, peak = 0.06, pace = 0.62) {
	for (let at = from; at < to; at += pace) await fx("step", at, 0.5, peak);
}
// 幕の向こう。見えるのは、箱と札だけ。
for (const at of [a.PUT1, a.PUT2, f.PUT3]) await put(at);
for (const at of [a.OPEN1, a.OPEN2, a.AGAIN + 0.75, f.OPEN3, g.SHOWN[3] + 2.6])
	await opens(at);
for (const at of [
	a.PUT1 + 0.75,
	on("1-3") + 0.8,
	a.PUT2 + 0.6,
	a.OPEN2 + 1.3,
	f.PUT3 + 0.95,
])
	await slip(at);
await paper(a.NAMED, 0.1, 0.5);
// アテナイ。はだしの足と、名札と、合わない二枚の石。
await walks(b.COURT[0] + 0.2, on("2-1") - 0.2, 0.05, 0.7);
await paper(b.TIED, 0.12, 0.5);
await fx("stones", b.CLASH - 0.15, 1.7, 0.16);
await slip(b.TOPS + 0.05, 0.2);
await walks(b.STROLLS[0] + 0.1, off("2-7") + 0.2);
await walks(b.LEAVES, b.LEAVES + 1.6, 0.05);
await paper(b.LOOSE, 0.12, 0.6);
await walks(b.STROLLS[1] + 0.1, off("2-13") + 0.6);
await fx("card", b.DROPS + 0.75, 0.6, 0.3, 0.004);
// 市場。割れる音のところは、ほかに何も鳴らさない。
await paper(c.LOVED - 0.3, 0.09, 0.5);
await walks(c.STALL + 0.2, c.STALL + 3.6, 0.045);
await paper(c.LIKED - 0.2, 0.09, 0.5);
for (const at of [c.SOUR - 0.5, c.SWEET - 0.1]) await paper(at, 0.07, 0.5);
await slip(c.WHITE);
await fx("snap", c.SNAP - 0.045, 0.6, 0.62, 0.001);
await slip(c.PASSES + 0.3, 0.2);
await paper(c.RENAMED - 0.2, 0.12, 0.6);
await slip(c.SWAPS + 0.3, 0.12);
await fx("snap", c.BOTH, 0.6, 0.3, 0.001);
// 急な雨。
await fx("drop", d.DROP, 1.4, 0.2);
await fx("drop", d.DROP + 0.9, 1.4, 0.14);
await fx("thunder", d.POURS - 0.5, 5, 0.09, 0.4);
await fx("rain", d.POURS - 0.4, on("4-3") - d.POURS, 0.05, 0.8);
await fx("rain", on("4-3") - 1.2, d.CLEARS - on("4-3") + 2.6, 0.042, 1.2);
await slip(d.RISEN, 0.2);
await paper(d.LOVE, 0.08, 0.5);
await fx("whoosh", d.OPENS - 0.1, 0.7, 0.05, 0.08);
for (const at of [d.OPENS - 1.0, on("4-12") - 0.9]) await paper(at, 0.08);
// 本をめくって、庭へ。鳥は、名札の前も後も、鳴いている。
await borrowed("current-of-light/fx/book", on("5-2") - 1.3, 0.6, 0.15);
await paper(on("5-2") - 0.6, 0.1);
for (const at of [e.GARDEN[0] + 1, e.PASSED, off("5-5") + 0.2, on("5-7") - 1])
	await fx("bird", at, 3.4, 0.05, 0.1);
await writes(e.WRITES - 0.5, on("5-4") + 0.7, 0.1);
await fx("card", e.FALLS + 1.4, 0.6, 0.16, 0.004);
await fx("wind", e.COLD[0], e.COLD[1] - e.COLD[0], 0.03, 1);
await paper(e.LEAF, 0.07, 0.8);
// 幕が上がる。決まりは、三つ。
await fx("whoosh", f.LIFTS - 0.1, 1.6, 0.07, 0.3);
// 名札が、床に落ちる。
await paper(f.PEELS, 0.1, 0.5);
await fx("card", f.PEELS + 0.72, 0.6, 0.2, 0.004);
for (const s of [2.3, 4.4, 7.4])
	await borrowed("carry-the-one/fx/tap", on("6-4") + s, 0.4, 0.1);
// オセロの石が裏返り、次の場所が動く。
await fx("mark", on("6-13") + 0.3, 1.4, 0.05);
await fx("slip", f.FLIPS + 0.5, 0.4, 0.34, 0.004);
await fx("mark", f.MOVES + 0.7, 1.4, 0.1);
await fx("knob", f.TURNS, 0.5, 0.2);
await fx("knob", f.TURNS + 0.55, 0.5, 0.2);
await slip(f.SLIPS + 0.3, 0.2);
// 図書館。一枚、二枚、どっと。
for (const at of [g.FIRST, g.SECOND]) await paper(at + 0.3, 0.1);
for (let i = 0; i < 9; i++)
	await paper(g.BURST + i * 0.21, 0.14 - i * 0.008, 1.2);
for (const at of g.FLIPS7) await paper(at + 0.1, 0.11, 0.5);
await fx("bird", on("7-8") - 0.2, 3.4, 0.04, 0.1);
// もう一度、雨。
await fx("rain", g.SOAKS[0] - 0.3, duration - g.SOAKS[0] - 5.4, 0.045, 1.2);
await slip(g.RISE7 + 0.6, 0.18);
await writes(g.WRITES7 - 0.2, g.WRITES7 + 0.9, 0.1);
await borrowed("carry-the-one/fx/tap", g.FOURTH, 0.4, 0.16);
await fx("wheels", g.G13 + 0.3, g.ARRIVES - g.G13 - 0.4, 0.05, 0.3);
await fx("whoosh", g.OPENS7 - 0.1, 0.7, 0.05, 0.08);
await fx("fits", g.TAKEN - 0.2, 2.4, 0.06);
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
