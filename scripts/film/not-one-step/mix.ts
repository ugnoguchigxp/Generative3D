/** 収録と読みの照合のあとで、声・曲・効果音を一本にする。声の長さは、作品の lengths.json に書く。 */
import { mkdir, rename } from "node:fs/promises";
import { join } from "node:path";
import { heardIn } from "../../sound/cut";
import { secondsOfMp3 } from "../../sound/mp3";
import { lines, out, work } from "./voices";
import { readPart } from "../json/source";
import type { Times, Timing } from "./parts";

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
const lengths: Record<string, { seconds: number }> = {};
for (const { id, file } of lines) {
	const pcm = await read(file, 1);
	const half = pcm.filter((_, i) => i % 2 === 0);
	const { from: first, to, peak } = heardIn(half, 45);
	// 声より半秒も前にある、かすかな息は、落とす。
	const clear = heardIn(half, 26).from;
	const from = clear - first > 0.5 ? clear - 0.1 : first;
	if (peak < -40 || to <= from) throw Error(`無音 ${id}`);
	const v = pcm.subarray(sample(Math.max(0, from - 0.072)), sample(to + 0.106));
	lengths[id] = { seconds: Math.round((v.length / hz) * 1000) / 1000 };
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
const { beats, duration, off, on, POSTER } = await readPart<Timing>(
	"works/not-one-step/timing.json",
);
const T = await readPart<Times>("works/not-one-step/times.json");
const { score } = await import("./music");
const track = new Float32Array(sample(duration) * 2);
const known = new Map<string, Promise<Float32Array>>();
const load = (path: string) => {
	const own = known.get(path) ?? read(`${path}.mp3`);
	known.set(path, own);
	return own;
};
type How = {
	/** 出はじめと、終わりにかける秒。 */
	rise?: number;
	fall?: number;
	/** 時刻ごとの大きさ。 */
	swell?: (second: number) => number;
};
async function add(
	path: string,
	start: number,
	seconds: number,
	gainOf: (levels: { peak: number; rms: number }) => number,
	{ rise = 0.015, fall = rise, swell }: How = {},
	loop = false,
) {
	const input = await load(path);
	const own = levels(input);
	if (!own.peak) throw Error(`無音 ${path}`);
	const gain = gainOf(own);
	const long = input.length / 2;
	const n = loop ? sample(seconds) : Math.min(sample(seconds), long);
	// くり返す所は、1秒かけて、次の回と重ねる。
	const wing = hz;
	for (let i = 0; i < n; i++) {
		const vol =
			gain *
			Math.min(1, i / sample(rise), (n - 1 - i) / sample(fall)) *
			(swell?.(start + i / hz) ?? 1);
		const s = 2 * (sample(start) + i);
		if (s < 0 || s + 1 >= track.length) continue;
		const at = loop ? i % (long - wing) : i;
		const over = loop && i >= long - wing && at < wing ? at / wing : 1;
		for (const j of [0, 1]) {
			let v = input[at * 2 + j]!;
			if (over < 1)
				v =
					v * Math.sqrt(over) +
					input[(at + long - wing) * 2 + j]! * Math.sqrt(1 - over);
			track[s + j] = track[s + j]! + v * vol;
		}
	}
}
for (const [name, , from, to, fall = 1.4] of score) {
	const path = join(work, "music", name);
	if ((await load(path)).length / 2 < sample(to - from))
		throw Error(`曲の長さ ${name}`);
	await add(
		path,
		from,
		to - from,
		({ peak, rms }) => Math.min(0.113 / peak, 0.017 / rms),
		{ rise: name === "title" ? 0.1 : 1.2, fall },
	);
}
const fx = (
	name: string,
	at: number,
	seconds: number,
	loud: number,
	how?: How,
) => add(join(work, "fx", name), at, seconds, ({ peak }) => loud / peak, how);
/** 場に敷く音。長さだけ、つなぎ目なくくり返す。 */
const bed = (
	name: string,
	from: number,
	to: number,
	loud: number,
	how: How = {},
) =>
	add(
		join(work, "fx", name),
		from,
		to - from,
		({ peak }) => loud / peak,
		{ rise: 0.8, ...how },
		true,
	);
const borrowed = (
	name: string,
	at: number,
	seconds: number,
	loud: number,
	fade = 0.1,
) =>
	add(
		join(work, "../current-of-light/fx", name),
		at,
		seconds,
		({ peak }) => loud / peak,
		{ rise: fade },
	);
/** 書いている間の、鉛筆の音。ひと筆ごとに、息をつぐ。 */
async function scribble(from: number, to: number, loud: number) {
	for (let at = from, k = 0; at < to - 0.4; at += 1.75, k++)
		await borrowed(
			"pen",
			at,
			Math.min(1.6, to - at),
			loud * [1, 0.8, 0.92][k % 3]!,
		);
}
const wave = (second: number, long: number) =>
	0.5 - 0.5 * Math.cos((2 * Math.PI * second) / long);

// 第1場。まっ暗な中の、寄せて返す音。明るくなると、谷をわたる風。同じ音のまま。
await bed("wind", POSTER - 0.2, T.PULL + 1, 0.2, {
	rise: 0.6,
	fall: 2.4,
	swell: (s) => 0.16 + 0.84 * wave(s - POSTER + 0.4, 4.6) ** 1.4,
});
await bed("wind", T.PULL - 1, T.SEA + 0.4, 0.034, { rise: 2 });
await fx("snow", T.PLOP, 0.4, 0.07);
await bed("wind", T.GUST, T.FAR + 0.6, 0.15, { rise: 0.35, fall: 1.4 });
await fx("whoosh", T.GUST + 0.1, 1.6, 0.06, { rise: 0.2 });

// 第2場。浅い海。波のたび、小石が、ころころ。
await bed("waves", T.SEA - 0.4, T.STORM + 0.4, 0.075, { rise: 1.2 });
await bed("pebbles", T.SEA + 0.2, T.SNAIL + 0.6, 0.15);
await bed("waves", T.STORM - 0.4, T.ISLE, 0.2, { rise: 1.6 });
await bed("wind", T.STORM - 0.2, T.ISLE, 0.09);
await fx("thunder", T.STORM + 0.8, 5, 0.12);
await fx("sand", T.BURIED - 2, 4, 0.14, { rise: 0.9, fall: 0.8 });
await fx("thud", T.ISLE + 0.5, 5, 0.09, { rise: 0.25 });
await bed("wind", T.ISLE, T.DARK + 0.4, 0.026);
// 石の中。波が、近い、遠い、近い、もっと遠い。
for (const [i, at] of T.WAVES.entries())
	await fx("waves", at - 0.2, 2, [0.12, 0.04, 0.1, 0.018][i]!, {
		rise: 0.8,
		fall: 1,
	});
await bed("wind", T.GRASS, T.THUDS[0]!, 0.05, {
	rise: 0.7,
	fall: 0.6,
	swell: (s) => 0.35 + 0.65 * wave(s, 1.7),
});
const thud = (at: number, loud = 0.2) =>
	fx("thud", at, 2.4, loud, { fall: 1.2 });
const squeeze = (at: number, loud = 0.17) => fx("squeeze", at, 1.7, loud);
const scrape = (at: number, loud = 0.2) => fx("scrape", at, 0.5, loud);
for (const at of T.THUDS) await thud(at);
for (const at of T.SQUEEZES) await squeeze(at);
await bed("rain", T.RAIN, T.WHITE + 0.5, 0.1, {
	fall: 0.5,
	swell: (s) => 0.25 + 0.75 * Math.min(1, (s - T.RAIN) / (T.RAY - T.RAIN)),
});
for (const at of T.SCRAPES) await scrape(at);
await scrape(T.WHITE - 0.05, 0.24);
await bed("wind", T.OUTSIDE - 0.3, T.YEARS + 0.4, 0.026, { rise: 1.6 });

// 第3場。
await bed("wind", T.YEARS, T.TOUCH, 0.03);
await fx("birds", T.YEARS + 0.5, 3.4, 0.045);
/** 岩の道を行く、馬のひづめ。 */
async function hooves(from: number, to: number, loud: (u: number) => number) {
	const beat = [0, 0.27, 0.56, 0.83];
	for (let t = from; t < to; t += 1.12)
		for (const [k, d] of beat.entries())
			if (t + d < to)
				await fx(
					"step",
					t + d,
					0.3,
					loud((t - from) / (to - from)) * (k % 2 ? 0.7 : 1),
				);
}
await hooves(T.RIDER + 0.2, on("3-2") - 0.6, () => 0.05);
for (let t = T.CLIMB + 0.2, k = 0; t < T.TOUCH - 0.3; t += 0.72, k++)
	await fx("step", t, 0.5, 0.045 + 0.012 * k);
await fx("set", T.TOUCH + 0.95, 0.6, 0.05);
await bed("wind", T.TOUCH, T.SPIN + 0.4, 0.024);
await hooves(T.AWAY, T.SPIN - 0.2, (u) => 0.055 * (1 - 0.8 * u));
await fx("now", T.SPIN - 0.1, 3.4, 0.1);
await bed("wind", T.SPIN, T.TODAY, 0.09, {
	rise: 0.3,
	swell: (s) => 0.3 + 0.7 * wave(s - T.SPIN, 0.62),
});

// 第4場。
await bed("wind", T.TODAY, T.RIVER, 0.022);
await scribble(T.TODAY + 0.5, T.OTHER - 0.5, 0.06);
for (const d of [0, 0.6, 1.2, 1.8]) await fx("step", T.HALT - 2 + d, 0.5, 0.05);
await fx("sand", T.PINCH + 2.1, 1.3, 0.05, { rise: 0.3 });
await borrowed("paper", T.BOOK + 0.1, 1.4, 0.09);
await fx("waves", T.HEARD, 3.4, 0.09, { rise: 1, fall: 1.4 });
await fx("pebbles", T.HEARD + 0.1, 3.1, 0.12, { rise: 0.3, fall: 0.8 });
await bed("stream", T.RIVER - 0.4, T.FIGURE + 0.4, 0.075);
await bed("stream", T.FIGURE - 0.2, T.PLAIN + 0.4, 0.032);
await fx("sand", T.FIRST, 1.6, 0.06, { rise: 0.4 });
await fx("sand", T.FILL, 4, 0.07, { rise: 0.5, fall: 0.6 });
await bed("wind", T.PLAIN, T.FALSE_END + 1, 0.026);

// 第5場。
await bed("wind", T.AGAIN + 0.1, T.LINE, 0.028, { rise: 0.3 });
await fx("beep", T.BEEP, 0.5, 0.11, { fall: 0.3 });
await scribble(T.LINE + 0.3, T.LINE + 2.9, 0.06);
await borrowed("pen", T.BETWEEN + 1.4, 1.6, 0.045);
await bed("sand", T.UNDO + 0.4, T.ARRIVED, 0.05, { rise: 0.6 });
await bed("waves", T.UNDO + 1, T.ARRIVED + 1, 0.05);
await fx("lap", T.ARRIVED, 1.2, 0.12);
for (const [k, loud] of [
	[0, 0.13],
	[1.5, 0.09],
] as const)
	await fx("lap", T.LAP + k, 1.2, loud);
await bed("stream", T.MELT - 0.2, T.MELTED + 0.2, 0.06, { rise: 0.6 });
await fx("drips", T.MELT, 3, 0.06);
await fx("waves", T.LOWER, 2.6, 0.035, { rise: 0.8 });
// 「動いたものが、あるんでしょうか」のあとは、音もしない。人が目を上げて、風がもどる。
await bed("wind", T.STARE, T.TRACE + 0.4, 0.024, { rise: 0.6 });

// 第6場。布の「ぎゅう」と、石の中の「ぎゅう」は、同じ録音。
await bed("wind", T.TRACE, T.INNER, 0.02);
await borrowed("paper", T.FOLD + 0.2, 1.4, 0.03, 0.3);
await fx("set", T.FOLD + 1.6, 0.6, 0.05);
for (const at of T.PRESSES) await squeeze(at);
await squeeze(T.INNER_SQUEEZE);
for (const at of T.STEPPING) await thud(at);
for (const at of T.RISES) await squeeze(at, 0.2);
await bed("rain", T.SHOWER, T.WHITE_AGAIN + 0.5, 0.1, { rise: 0.5, fall: 0.5 });
await scrape(T.COVERED + 0.45);
await scrape(T.RAY_AGAIN);
await scrape(T.WHITE_AGAIN - 0.05, 0.24);
// 「わたしだ」まで、何も鳴らさない。
await bed("wind", T.MINE - 0.2, T.BAG + 0.4, 0.02, { rise: 1.6 });
await fx("set", T.BAG + 0.1, 0.6, 0.05);
await bed("wind", T.HEIGHT, T.SLOWLY + 0.6, 0.06, { rise: 1.2, fall: 1.4 });

// 第7場。
await bed("wind", T.DRAW, T.DRIP + 0.4, 0.022);
await scribble(T.DRAW + 0.5, off("7-1") - 0.4, 0.05);
await borrowed("paper", T.TUCK + 0.9, 1.4, 0.08);
await fx("set", T.TOUCHED + 1.15, 0.6, 0.05);

// 第8場。
for (const at of T.DRIPS) await fx("drop", at, 1.4, 0.12);
await bed("rain", off("8-1") - 0.2, T.FLY + 1.4, 0.055, { rise: 2 });
await bed("wind", T.FLY - 0.4, T.OCEAN + 1.4, 0.06, { rise: 1 });
await bed("waves", T.OCEAN - 0.6, T.CUP + 0.4, 0.1, { rise: 1.8 });
await bed("rain", T.CUP - 0.2, T.LAPS + 2.4, 0.045, { fall: 3 });
for (
	let t = T.CUP + 0.5, k = 0;
	t < T.LAPS - 0.6;
	t += 0.95 + 0.3 * Math.sin(k * 5), k++
)
	await fx("drop", t, 1.2, 0.04);
for (const [k, at] of T.RIPPLES.entries())
	await fx("lap", at, 1.2, [0.12, 0.1, 0.12, 0.1][k]!);
await bed("stream", T.SPILL + 0.4, T.MUDDY + 0.5, 0.045, { rise: 1.2 });
await scrape(T.CHIP);
await bed("stream", T.MUDDY - 0.4, T.EAST + 0.8, 0.08, { rise: 1 });
await bed("stream", T.EAST - 0.4, T.MIRROR, 0.035, { fall: 2 });
// 今度は、風ではない。ほんとうの、波の音。最後まで残る。
await bed("waves", off("8-10") + 1.4, duration, 0.12, { rise: 3, fall: 4 });
await fx("seen", T.MIRROR + 0.6, 1.4, 0.05);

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
