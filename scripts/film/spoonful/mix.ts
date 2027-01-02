/**
 * bun scripts/film/spoonful/mix.ts [draft]
 * 音を鳴らさずに、全行を測って時刻と口の動きを決め、声・効果音・曲を1本にする。
 * 大ぜいの行は、先頭の声の長さに、ほかの声（id が「+2」から）をそろえて重ねる。
 * draft は、まだ録れていない行を無音のまま、見積もりの長さで通す。
 */
import { rename } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { heardIn } from "../../sound/cut";
import { secondsOfMp3 } from "../../sound/mp3";
import { lines, out } from "./voices";
import { readPart } from "../json/source";
import type { Sound, Timing } from "./parts";
import { keepPart } from "../json/keep";

const draft = process.argv.includes("draft");
const rate = 48000;
const ff = ["ffmpeg", "-nostdin", "-hide_banner", "-loglevel", "error"];
const work = join(import.meta.dir, "../../../works/spoonful");
const decibels = (db: number) => 10 ** (db / 20);

async function decode(
	file: string,
	filter: string,
	hz: number,
	channels: number,
) {
	const job = Bun.spawn(
		[
			...ff,
			"-i",
			file,
			"-af",
			filter,
			"-ar",
			`${hz}`,
			"-ac",
			`${channels}`,
			"-f",
			"f32le",
			"-",
		],
		{ stdout: "pipe", stderr: "inherit" },
	);
	const data = new Float32Array(await new Response(job.stdout).arrayBuffer());
	if ((await job.exited) || !data.length)
		throw new Error(`読めない録音です: ${file}`);
	return data;
}
const strength0 = (sound: Float32Array) =>
	Math.sqrt(
		sound.reduce((sum, it) => sum + it * it, 0) / Math.max(1, sound.length),
	);
function strength(sound: Float32Array) {
	let high = 0;
	let power = 0;
	for (let i = 0; i < sound.length; i++) {
		const it = sound[i]!;
		if (it > high) high = it;
		else if (-it > high) high = -it;
		power += it * it;
	}
	if (!Number.isFinite(power) || high < 0.00001)
		throw new Error("無音または不正な音声です");
	return { high, rms: Math.sqrt(power / sound.length) };
}

/** 同時に四つまで。 */
async function each<T>(all: readonly T[], work: (one: T) => Promise<void>) {
	const rest = [...all];
	const go = async () => {
		for (let one = rest.shift(); one; one = rest.shift()) await work(one);
	};
	await Promise.all([go(), go(), go(), go()]);
}

const lengths: Record<string, number> = {};
/** 1秒を12に分けた、声の大きさ。0〜9。 */
const loudness: Record<string, string> = {};
function heights(voice: Float32Array, hz: number) {
	const step = hz / 12;
	const all = Array.from({ length: Math.ceil(voice.length / step) }, (_, i) =>
		strength0(voice.subarray(Math.round(i * step), Math.round((i + 1) * step))),
	);
	const top = all.toSorted((a, b) => a - b)[Math.floor(all.length * 0.9)]!;
	return all
		.map((it) => Math.round(9 * Math.min(1, (it / top) ** 0.8)))
		.join("");
}
const takes = new Map<string, { file: string; from: number; to: number }>();
const missing: string[] = [];
for (const { file, id } of lines)
	if (!(await Bun.file(file).exists())) missing.push(id);
await each(lines, async ({ file, id }) => {
	if (missing.includes(id)) return;
	const voice = await decode(file, "anull", 24000, 1);
	const heard = heardIn(voice, 47);
	if (heard.from < 0 || heard.to <= heard.from || heard.peak < -46)
		throw new Error(`${id} の声が聞こえません`);
	const from = Math.max(heard.from - 0.055, 0);
	const to = Math.min(voice.length / 24000, heard.to + 0.095);
	lengths[id] = Number((to - from).toFixed(4));
	loudness[id] = heights(
		voice.subarray(Math.round(from * 24000), Math.round(to * 24000)),
		24000,
	);
	takes.set(id, { file, from, to });
});
if (missing.length && !draft)
	throw new Error(`まだ録れていない行: ${missing.join(" ")}`);
const table = join(work, "lengths.json");
const own = lines.filter(({ id }) => !id.includes("+") && lengths[id]);
const written = (of: Record<string, unknown>) =>
	Object.fromEntries(own.map(({ id }) => [id, of[id]]));
await keepPart(
	table,
	"scripts/film/spoonful/mix.ts が測った、前後の無音を除いた声の秒数と、1秒を12に分けた声の大きさ（0〜9）。",
	{ lengths: written(lengths), loudness: written(loudness) },
);
if (process.argv.includes("measure")) process.exit();

const { beats, duration } = await readPart<Timing>(
	"works/spoonful/timing.json",
);
const { effects, pieces, urlOf } = await readPart<Sound>(
	"works/spoonful/sound.json",
);
const stereo = new Float32Array(Math.round(rate * duration) * 2);
const sample = (time: number) => 2 * Math.round(time * rate);
const known = new Map<string, Promise<Float32Array>>();
const recording = (file: string) => {
	const found = known.get(file) ?? decode(file, "anull", rate, 2);
	known.set(file, found);
	return found;
};
/** 録音を、つなぎ目の1.5秒を重ねながら、要る長さまでくり返す。 */
function around(sound: Float32Array, count: number) {
	if (count <= sound.length) return sound;
	const joint = Math.min(sample(1.5), 2 * Math.floor(sound.length / 8));
	const period = sound.length - joint;
	const long = new Float32Array(count);
	for (let i = 0; i < count; i++) {
		const p = i % period;
		const k = i >= period && p < joint ? p / joint : 1;
		long[i] =
			sound[p]! * Math.sqrt(k) +
			(k < 1 ? sound[p + period]! * Math.sqrt(1 - k) : 0);
	}
	return long;
}
async function lay(
	file: string,
	start: number,
	end: number,
	{
		level,
		top,
		loud = 0,
		fades,
		loops = false,
	}: {
		level: number;
		top: number;
		loud?: number;
		fades: number;
		loops?: boolean;
	},
) {
	const once = await recording(file);
	const { high, rms } = strength(once);
	const sound = loops
		? around(once, sample(Math.min(end, duration) - start))
		: once;
	const gain =
		Math.min(decibels(top) / high, decibels(level) / rms) * decibels(loud);
	const count = Math.min(sound.length, sample(Math.min(end, duration) - start));
	const at = sample(start);
	const fade = count === sound.length ? sample(0.01) : sample(fades);
	for (let i = 0; i < count; i++)
		stereo[at + i]! += sound[i]! * gain * Math.min(1, (count - i) / fade);
}
for (const { name, from, to, loud } of pieces)
	await lay(join(work, "music", `${name}.mp3`), from, to, {
		level: -32,
		top: -13,
		loud,
		fades: 0.8,
	});
for (const { at, of, long = Infinity, loud, fades = 0.12, loops } of effects)
	await lay(fileURLToPath(urlOf(of)), at, at + long, {
		level: -33,
		top: -18,
		loud,
		fades,
		loops,
	});

/** 言い終わらないうちに、流されていく声。終わりの何秒で消えるか。 */
const swept: Readonly<Record<string, number>> = { "6-4": 0.5, "9-4": 0.35 };
const voiced = new Map<string, Float32Array>();
await each([...takes], async ([id, { file, from, to }]) => {
	const [lead, nth] = id.split("+");
	const first = takes.get(lead!);
	const tempo = nth && first ? (to - from) / (first.to - first.from) : 1;
	voiced.set(
		id,
		await decode(
			file,
			`atrim=${from}:${to},asetpts=PTS-STARTPTS,highpass=f=60${nth ? `,atempo=${Math.min(1.35, Math.max(0.75, tempo)).toFixed(4)}` : ""}`,
			rate,
			1,
		),
	);
	const fades = swept[id];
	if (fades) {
		const voice = voiced.get(id)!;
		const count = Math.round(fades * rate);
		for (let i = 0; i < count; i++)
			voice[voice.length - 1 - i]! *= (i / count) ** 0.8;
	}
});
/** 大ぜいの声。二人目からは、少し遅れて、少し小さい。 */
for (const [id, voice] of voiced) {
	const [lead, nth] = id.split("+");
	const first = voiced.get(lead!);
	if (!nth || !first) continue;
	const own = Math.min(1, strength(first).rms / strength(voice).rms) * 0.75;
	const late = Math.round(rate * (0.035 + 0.03 * (Number(nth) - 2)));
	for (let i = 0; i < Math.min(voice.length, first.length - late); i++)
		first[i + late]! += voice[i]! * own;
}
let said = 0;
let least = Infinity;
let contrast = Infinity;
for (const { id, spoken, end } of beats) {
	const take = takes.get(id);
	if (!take) continue;
	const voice = voiced.get(id)!;
	const stop = spoken + voice.length / rate;
	if (spoken < said) throw new Error(`${id} が前の声に重なります`);
	if (stop > end + 0.001) throw new Error(`${id} の声が次の行へはみ出します`);
	if (said) least = Math.min(least, spoken - said);
	const { high, rms } = strength(voice);
	const scale = Math.min(0.68 / high, decibels(-20) / rms);
	const at = sample(spoken);
	const bed = stereo.subarray(at, at + voice.length * 2);
	const under = Math.sqrt(
		bed.reduce((sum, it) => sum + it * it, 0) / bed.length,
	);
	// 声の下では、曲も効果音も13dB以上小さくする。
	const duck = under ? Math.min(1, (rms * scale) / (under * decibels(13))) : 1;
	if (under)
		contrast = Math.min(
			contrast,
			20 * Math.log10((rms * scale) / (under * duck)),
		);
	for (let i = 0; i < voice.length; i++) {
		const turn = Math.min(1, i / 2400, (voice.length - i) / 2400);
		const keeps = 1 - (1 - duck) * turn;
		bed[2 * i] = bed[2 * i]! * keeps + voice[i]! * scale;
		bed[2 * i + 1] = bed[2 * i + 1]! * keeps + voice[i]! * scale;
	}
	said = stop;
}
const { high } = strength(stereo);
if (high >= 1) throw new Error(`音割れしています（${high}）`);
const next = join(out, "mix-next.mp3");
const encoder = Bun.spawn(
	[
		...ff,
		"-y",
		"-ar",
		`${rate}`,
		"-ac",
		"2",
		"-f",
		"f32le",
		"-i",
		"pipe:0",
		"-b:a",
		"160k",
		next,
	],
	{ stdin: new Uint8Array(stereo.buffer), stderr: "inherit" },
);
if (await encoder.exited) throw new Error("mix.mp3 を書けません");
const seconds = secondsOfMp3(await Bun.file(next).bytes());
if (!seconds || Math.abs(seconds - duration) > 0.05)
	throw new Error(`長さが合いません（${seconds} と ${duration}）`);
await rename(next, join(out, "mix.mp3"));
console.log({
	seconds,
	lines: takes.size,
	missing: missing.length,
	pieces: pieces.length,
	effects: effects.length,
	peak: Number((20 * Math.log10(high)).toFixed(1)),
	least: Number(least.toFixed(2)),
	contrast: Number(contrast.toFixed(1)),
});
