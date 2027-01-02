/** 語り・講演と実景の足音、紙と映写機。上映用の音には全行の収録が要る。 */
import { mkdir, rename } from "node:fs/promises";
import { join } from "node:path";
import { cutVoice } from "../../sound/cut";
import { lines, out, work } from "./voices";
import { readPart } from "../json/source";
import type { Script, Subtitles, Timing } from "./parts";
import { keepPart } from "../json/keep";

const { splitAt } = await readPart<Subtitles>(
	"works/horse-in-motion/subtitles.json",
);
const { script } = await readPart<Script>("works/horse-in-motion/script.json");
const { duration, opening, taps, shutters, leaf } = await readPart<Timing>(
	"works/horse-in-motion/timing.json",
);

const root = join(import.meta.dir, "../../..");
const proof = process.argv.includes("--foley");
const hz = 48000;
const samples = (t: number) => Math.round(t * hz);
const mix = new Float32Array(2 * samples(duration));
const ff = ["ffmpeg", "-nostdin", "-loglevel", "error"];
async function read(path: string, channels = 1) {
	const file = path.endsWith(".mp3") ? path : join(root, path + ".mp3");
	const proc = Bun.spawn(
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
	const pcm = new Float32Array(await new Response(proc.stdout).arrayBuffer());
	if ((await proc.exited) || !pcm.length) throw Error(file);
	return pcm;
}
function peak(data: Float32Array) {
	let top = 0;
	for (const v of data) top = Math.max(top, Math.abs(v));
	if (top < 0.00001) throw Error("無音の素材");
	return top;
}
function strike(
	pcm: Float32Array,
	start: number,
	volume: number,
	pan: number,
	rate: number,
) {
	const base = samples(start),
		gain = volume / peak(pcm);
	for (
		let j = Math.max(0, -base);
		j * rate < pcm.length - 1 && base + j < mix.length / 2;
		j++
	) {
		const i = Math.floor(j * rate),
			u = j * rate - i;
		const v =
			((1 - u) * pcm[i]! + u * pcm[i + 1]!) *
			gain *
			Math.min(1, i / 120, (pcm.length - 1 - i) / 1950);
		mix[2 * (base + j)]! += v * (1 - pan);
		mix[2 * (base + j) + 1]! += v * (1 + pan);
	}
}

const voicePath = join(out, "cuts");
await mkdir(voicePath, { recursive: true });
const speech: [number, number, number?][] = [];
const voices = [];
const stop: Record<number, number> = {
	3: 32.84,
	6: 52.92,
	7: 57.51,
	8: 70.96,
	9: 82,
	13: 116.8,
	16: 147.76,
	17: 153.98,
	18: 184,
	19: 197.56,
	20: 209,
	22: 228.95,
	23: 240.94,
	24: 253,
	26: 268.38,
	27: 277.55,
	28: 292,
	30: 308,
	32: 335.8,
	33: 345.5,
	34: 349.86,
	36: 364.17,
	38: 378.97,
	39: 385.94,
	40: 410.8,
	42: 429.49,
	43: 439.92,
	44: 446.94,
	48: 478.05,
	49: 501,
};
if (!proof) {
	for (const [i, line] of lines.entries()) {
		const file = join(voicePath, line.key + ".mp3");
		const at = script[i]!.at;
		const limit = Math.min(
			stop[i + 1] ?? duration,
			(script[i + 1]?.at ?? duration) - 0.19,
		);
		const time = limit - at;
		await cutVoice(line.file, { pace: 1 }, file);
		let pcm = await read(file);
		if (pcm.length > samples(time)) {
			const pace = (pcm.length / hz + 0.055) / time;
			if (pace > 1.19) throw new Error("間を要調整 " + line.id + " " + pace);
			await cutVoice(line.file, { pace }, file);
			pcm = await read(file);
		}
		if (pcm.length > samples(time)) throw new Error("台詞の重なり " + line.id);
		const to = at + pcm.length / hz;

		const row: [number, number, number?] = [at, Math.round(1000 * to) / 1000];
		const index = splitAt(line.text);
		if (index) {
			const middle = (pcm.length * index) / line.text.length;
			let best = Infinity,
				place = middle;
			for (
				let j = Math.max(samples(0.65), Math.floor(middle) - samples(0.74));
				j < Math.min(pcm.length - samples(0.65), middle + samples(0.74));
				j += samples(0.01)
			) {
				let sum = 0;
				for (let k = j - samples(0.056); k < j + samples(0.056); k++)
					sum += pcm[k]! ** 2;
				const loss =
					Math.sqrt(sum / samples(0.112)) + (0.003 * Math.abs(j - middle)) / hz;
				if (loss < best) {
					best = loss;
					place = j;
				}
			}
			row.push(Math.round(1000 * (at + place / hz)) / 1000);
		}
		speech.push(row);
		voices.push({ at, pcm });
	}
}
const clip = (v: number) => Math.max(0, Math.min(1, v));
const within = (t: number, a: number, b: number, r = 0.48) =>
	clip((t - a) / r) * clip((b - t) / r);
const speaking = (at: number) =>
	script.some(
		({ at: t, text }, i) =>
			at > t - 0.24 &&
			at <
				(speech[i]?.[1] ??
					Math.min(
						t + text.length * 0.156 + 0.5,
						(script[i + 1]?.at ?? duration) - 0.28,
					)) +
					0.25,
	);
const breeze = await read("works/horse-in-motion/fx/wind");
const wind = 0.115 / peak(breeze);
const air = (t: number) =>
	0.085 +
	0.915 *
		(within(t, -1, 33, 0.36) +
			within(t, 51, 86) +
			within(t, 93.6, 105.5) +
			within(t, 116.85, 214) +
			within(t, 228.8, 241) +
			within(t, 270.8, 301) +
			within(t, 307.5, 336) +
			within(t, 385.5, 395.5) +
			within(t, 431, 525));
for (let i = 0; i < mix.length / 2; i++) {
	const t = i / hz;
	const gain =
		((t > 32.98 && t < 36) || (t > 429.5 && t < 431) ? 0 : wind * air(t)) *
		(1 - 0.37 * within(t, 184, 200)) *
		(1 - 0.42 * within(t, 278, 293));
	mix[i * 2] = breeze[i % breeze.length]! * gain;
	mix[i * 2 + 1] = breeze[(i + 418) % breeze.length]! * gain;
}
const clips = [];
for (const [k, offset] of [0.118, 0.118, 0.127, 0.168].entries()) {
	const recording = await read(
		"scripts/play/tales/clever-hans/hoof-" + (k + 1),
	);
	clips.push(recording.subarray(samples(offset), samples(offset + 0.151)));
}

for (const [n, { at, foot, slow, trot }] of taps.entries()) {
	const front = foot[1] === "F",
		left = foot[0] === "L";
	const rate = (slow ? 0.742 : trot ? 0.922 : 1) + 0.055 * Math.sin(n * 7.43);
	const tail = 1 / (1 + Math.max(0, at - 499) ** 2 * 0.252);
	const distance =
		trot && at > 92
			? 0.18 + 0.82 * within(at, at < 100 ? 94 : 101, at < 100 ? 98 : 105, 1.92)
			: 1;
	const vol =
		(front ? 0.276 : 0.202) *
		tail *
		(1 + 0.08 * Math.sin(n * 13)) *
		distance *
		(trot ? 0.57 : 1) *
		(speaking(at) ? 0.51 : 1) *
		(1 - within(at, 31.98, 34, 0.91)) *
		(1 - 0.82 * within(at, 209.5, 214.1)) *
		(1 - 0.63 * within(at, 168.86, 172.28));
	const sound = clips[(front ? 2 : 0) + (left ? 0 : 1)]!;
	strike(sound, at - 0.011 / rate, vol, front ? 0.1 : -0.1, rate);
	if (at > 29 && at < 32.83) strike(sound, at + 0.044, 0.37 * vol, 0.32, 1.126);
}
const click = await read("works/horse-in-motion/fx/click");
for (const { at, i } of shutters)
	strike(click, at - 0.005, 0.173, (i - 5) * 0.083, at < 181 ? 1.15 : 0.81);
for (const at of [82.23, 96, 102.86, 190.48, 191.42, 193.22, 405.65])
	strike(click, at - 0.005, 0.115, 0.06, 0.88);
const pages = await read("works/paper-voice/fx/page"),
	stack = await read("works/paper-voice/fx/stack"),
	pen = await read("works/paper-voice/fx/pen"),
	wheel = await read("works/paper-voice/fx/wheel");
for (const at of [
	65.26, 90.88, 99.22, 105.12, 111.9, 215.08, 242.8, 256.52, 263.81, 265.33,
	305.34, 338.88, 347.29, 366.25, 369.51, 373.42,
])
	strike(pages, at, 0.089, 0.09 * Math.cos(at), 1 + 0.12 * Math.sin(at));
for (const at of [98.06, 217.03, 245.02, 358.11, 371.4, 398.28])
	strike(stack, at, 0.062, -0.14, 1.27);
strike(pen, 336.19, 0.112, 0.08, 0.82);
for (let f = 350 * 24; f < 383 * 24; f++) {
	const t = f / 24;
	if (leaf(t).index !== leaf(t - 1 / 24).index && t !== 366 && t !== 350)
		strike(
			pages.subarray(0, samples(0.26)),
			t - 0.063,
			0.084 * (1 - within(t, 380.5, 390, 2.5)),
			0.19,
			1.26 + 0.24 * Math.sin(t),
		);
}
for (let j = 0; j < 7; j++)
	strike(wheel, 406.52 + j * 2.38, 0.054, -0.21, 1.137);
for (const { at, pcm } of voices) strike(pcm, at, peak(pcm) * 0.98, 0, 1);
const gain = Math.min(1, 0.86 / peak(mix));
for (let i = 0; i < mix.length; i++)
	mix[i]! *=
		gain * Math.min(1, i / (hz * 0.075), (mix.length - i) / (hz * 3.2));
// 題の5秒は曲と、画面のサリーのひづめ。本編は、その後に続く。
const front = new Float32Array(2 * samples(opening));
const theme = await read(join(work, "music/title.mp3"), 2);
for (let i = 0; i < Math.min(theme.length, front.length); i++)
	front[i] = theme[i]! * Math.min(1, (front.length - i) / (hz * 0.3));
for (const { at, foot } of taps.filter(({ at }) => at < opening - 0.15)) {
	const sound = clips[(foot[1] === "F" ? 2 : 0) + (foot[0] === "L" ? 0 : 1)]!;
	const to = 2 * samples(at),
		level = 0.09 / peak(sound);
	for (const [i, v] of sound.entries()) {
		const faded =
			v * level * Math.min(1, i / 120, (sound.length - 1 - i) / 1950);
		front[to + 2 * i]! += faded;
		front[to + 2 * i + 1]! += faded;
	}
}
await mkdir(out, { recursive: true });
const temp = join(out, "next.mp3");
const encode = Bun.spawn(
	[
		...ff,
		"-f",
		"f32le",
		"-ar",
		String(hz),
		"-ac",
		"2",
		"-i",
		"pipe:0",
		"-b:a",
		"160k",
		"-y",
		temp,
	],
	{ stdin: new Blob([front, mix]), stderr: "inherit" },
);
if (await encode.exited) throw Error("本編の音を書けません");
await rename(temp, join(out, proof ? "foley.mp3" : "mix.mp3"));
if (!proof)
	await keepPart(
		join(root, "works/horse-in-motion/lengths.json"),
		"収録後の台詞の始まりと終わり。mix.ts で計算。",
		{ speech },
	);
