/** Mix the recordings into the common player's offline track. No video export. */
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { secondsOfMp3 } from "../../sound/mp3";
import { out } from "./voices";
import { readPart } from "../json/source";
import type { Timing } from "./parts";

const { beats, duration, marks, cue, ticks } = await readPart<Timing>(
	"works/helen-on-stage/timing.json",
);

const rate = 48000;
const frame = (s: number) => Math.round(s * rate);
const spoken = new Float32Array(frame(duration) * 2),
	house = new Float32Array(spoken.length);
const from = join(import.meta.dir, "../../play/tales");
const tap = "../../../works/bernissart/fx/tap-1";
function place(
	file: string,
	t: number,
	length: number,
	gain: number,
	up = 0.014,
	down = 0.045,
	offset = 0,
	voice = false,
) {
	const pick = Bun.spawnSync(
		[
			"ffmpeg",
			"-v",
			"error",
			"-nostdin",
			"-i",
			file,
			"-ss",
			String(offset),
			"-t",
			String(length),
			"-ac",
			"2",
			"-ar",
			"48000",
			"-f",
			"f32le",
			"-",
		],
		{ stdout: "pipe", stderr: "pipe" },
	);
	if (pick.exitCode || !pick.stdout.length)
		throw Error("録音を読めません " + file);
	const pcm = new Float32Array(
		pick.stdout.buffer,
		pick.stdout.byteOffset,
		pick.stdout.length / 4,
	);
	const at = 2 * frame(t),
		count = Math.min(pcm.length, spoken.length - at);
	if (count < 2 * frame(length - 0.08))
		throw Error(
			"録音が足りません " + file + " " + count / 96000 + " / " + length,
		);
	const dest = voice ? spoken : house;
	for (let i = 0; i < count; i++) {
		const fade = Math.min(
			1,
			i / (up * rate * 2),
			(count - i) / (down * rate * 2),
		);
		dest[at + i] = dest[at + i]! + pcm[i]! * gain * fade;
	}
}
const lines = beats.filter((b) => b.speech);
let gap = Infinity;
for (const [i, b] of lines.entries()) {
	const prev = lines[i - 1];
	if (prev && b.scene !== prev.scene) gap = Math.min(gap, b.start - prev.stop);
	const { take } = b.speech!;
	place(
		fileURLToPath(take.url),
		b.start,
		take.seconds,
		take.gain,
		0.006,
		0.015,
		take.offset,
		true,
	);
}
if (gap < 1) throw Error("場面の間が短すぎます。");
function fx(
	key: string,
	t: number,
	length: number,
	gain: number,
	up = 0.04,
	down = 0.23,
	offset = 0,
) {
	const path = key.includes("/") ? key : "helen-answers/" + key;
	place(join(from, path + ".mp3"), t, length, gain, up, down, offset);
}
const {
	question,
	taste,
	sign,
	spring,
	water,
	where,
	abstract,
	pattern,
	letter,
	prepare,
	mother,
	source,
	radio,
	empty,
	bow,
} = marks;
// The score gives way to the water, the bead exercise and the audience's turn to think.
fx("music-bill-1", 0, Math.min(taste.start, 47), 0.3, 0.12, 2.2);
fx(
	"music-pulse-1",
	spring.start - 0.9,
	Math.min(water.start - spring.start - 0.15, 52),
	0.23,
	1.3,
	2.2,
);
fx(
	"music-pulse-1",
	where.start + 1.8,
	Math.min(26, pattern.start - where.start - 1.9),
	0.22,
	1.7,
	2,
	26,
);
fx(
	"music-stage-1",
	cue("bridge", 1) - 0.4,
	Math.min(mother.start - cue("bridge", 1) + 0.4, 118),
	0.27,
	1.8,
	1.8,
);
fx(
	"music-pulse-1",
	marks.fingers.start - 0.72,
	bow.end - marks.fingers.start + 0.8,
	0.32,
	1.4,
	1.24,
	18,
);
fx("music-end-1", bow.end - 0.48, duration - bow.end + 0.48, 0.36, 0.55, 2.2);
function room(a: number, end: number) {
	for (let t = a, i = 0; t < end - 0.6; t += 25, i++)
		fx("theatre-" + (1 + (i % 2)), t, Math.min(26, end - t), 0.53, 0.48, 0.72);
}
room(0, taste.start);
room(cue("bridge", 1), mother.start);
room(source.end, radio.start);
room(empty.end - 0.35, bow.end);
fx("applause-1", 0.55, 3.45, 0.56, 0.35, 0.76);
fx("wood-1", question.start - 0.5, 1.4, 0.35);
for (const t of [
	cue("list", 1) - 0.37,
	cue("clue") - 0.16,
	letter.start - 0.18,
	cue("prepare", 1) - 0.27,
	cue("book", 1) - 0.32,
	cue("source", 1) - 0.32,
	cue("return") + 1.96,
])
	fx("circle-and-cross/page-1", t, 1.24, 0.34);
for (let t = taste.start, i = 0; t < sign.stop - 0.5; t += 3.36, i++)
	fx(
		"faraday/crank-" + (1 + (i % 2)),
		t,
		Math.min(3.63, sign.stop - t),
		0.32,
		0.21,
		0.33,
	);
fx("faraday/crank-1", marks.return.start, 2.29, 0.5);
for (const t of [marks.mother.start, cue("mother", 1), marks.source.start])
	fx(
		"faraday/crank-1",
		t,
		Math.min(
			3.45,
			(t === marks.source.start
				? cue("source", 1)
				: t === marks.mother.start
					? cue("mother", 1)
					: cue("mother", 2)) - t,
		),
		0.35,
		0.18,
		0.3,
	);
fx("ether/cloth-1", marks.listening.start, 2.36, 0.4);
fx("ether/cloth-1", marks.fear.stop - 0.6, 1.68, 0.29);
fx("murmur-1", marks.glare.start + 0.34, 1.94, 0.38);
fx("wood-1", marks.dream.start - 0.58, 1.3, 0.26);
fx("archimedes/drop-1", marks.receive.start + 0.4, 0.86, 0.62);
for (
	let t = water.start - 0.72, i = 0;
	t < marks.awakening.start - 0.5;
	t += 2.97, i++
) {
	const fade = t >= where.start ? 0.2 : 0.6;
	fx(
		"archimedes/wash-" + (1 + (i % 3)),
		t,
		Math.min(3.48, marks.awakening.start - t),
		fade,
		0.32,
		0.53,
	);
}
for (const t of [marks.tap.start + 1.6, cue("teacher", 1) - 1.18])
	fx(tap, t, 0.38, 0.4, 0.01, 0.1);
fx("archimedes/drop-1", abstract.start, 0.77, 0.48);
for (const [i, t] of ticks.entries())
	fx(
		i % 5 < 2 || i === 14 ? tap : "game-boy-and-proteins/click-1",
		t,
		0.24,
		0.31,
		0.004,
		0.05,
	);
fx("socrates/slide-1", marks.pause.start + 0.58, 1.31, 0.31);
fx(tap, cue("think", 3) - 1.27, 0.44, 0.24);
fx("step-wood-1", prepare.start - 0.65, 1.48, 0.48);
fx("ether/cloth-1", cue("backstage", 1), 3.16, 0.53);
fx("wood-2", empty.end - 0.56, 1.57, 0.51);
fx("ether/cloth-1", empty.end - 0.26, 2.31, 0.4);
fx("applause-2", bow.start + 0.04, 3.75, 0.86);
fx("applause-1", bow.start + 1.88, 3.53, 0.78, 0.43, 0.83);
// Match the backing to the voice actually heard, with a lead-in and release.
const envelope = new Float32Array(frame(duration)).fill(1);
for (const { start, stop } of lines) {
	let scale = 0.56;
	for (let side = 0; side < 2; side++) {
		let speech = 0,
			other = 0;
		for (let i = frame(start) * 2 + side; i < frame(stop) * 2; i += 2) {
			speech += spoken[i]! ** 2;
			other += house[i]! ** 2;
		}
		scale = Math.min(scale, Math.sqrt(speech / (other + 1e-14)) * 0.223);
	}
	for (let i = frame(start - 0.32); i < frame(stop + 0.49); i++) {
		const t = i / rate;
		const k = Math.max(0, (start - t) / 0.32, (t - stop) / 0.49);
		envelope[i] = Math.min(envelope[i]!, scale + (1 - scale) * k);
	}
}
for (let i = 0; i < house.length; i++)
	house[i] = house[i]! * envelope[Math.floor(i / 2)]!;
let min = Infinity;
for (const { start, stop, view } of lines) {
	for (let ch = 0; ch < 2; ch++) {
		let a = 0,
			b = 0;
		for (let i = 2 * frame(start) + ch; i < 2 * frame(stop); i += 2) {
			a += spoken[i]! ** 2;
			b += house[i]! ** 2;
		}
		const dB = 10 * Math.log10(a / (b + 1e-12));
		min = Math.min(min, dB);
		if (!(dB > 6)) throw Error("声の音量を確認 " + view + " " + dB);
	}
}
let peak = 0;
for (let i = 0; i < spoken.length; i++) {
	spoken[i] = spoken[i]! + house[i]!;
	peak = Math.max(peak, Math.abs(spoken[i]!));
}
const scale = Math.min(1, 0.84 / peak);
for (let i = 0; i < spoken.length; i++) spoken[i] = spoken[i]! * scale;
await mkdir(out, { recursive: true });
const target = join(out, "mix.mp3");
const encode = Bun.spawn(
	[
		"ffmpeg",
		"-v",
		"error",
		"-nostdin",
		"-y",
		"-f",
		"f32le",
		"-ar",
		"48000",
		"-ac",
		"2",
		"-i",
		"pipe:0",
		"-c:a",
		"libmp3lame",
		"-b:a",
		"192k",
		target,
	],
	{ stdin: new Uint8Array(spoken.buffer), stderr: "inherit" },
);
if (
	(await encode.exited) ||
	Math.abs((secondsOfMp3(await Bun.file(target).bytes()) ?? 0) - duration) >
		0.04
)
	throw Error("尺を確認してください。");
console.log({
	duration,
	lines: lines.length,
	minGap: gap,
	voiceAbove: min,
	peakDb: 20 * Math.log10(peak * scale),
});
