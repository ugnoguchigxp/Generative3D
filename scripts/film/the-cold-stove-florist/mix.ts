/** Mix the timed narration to stereo without rendering any video. */
import { mkdir, rename, rm } from "node:fs/promises";
import { join } from "node:path";
import { openBrowser } from "../browser";
import { secondsOfMp3 } from "../../sound/mp3";
import { out } from "./voices";
import { readPart } from "../json/source";
import type { Timing } from "./parts";

const { beats, duration, fps } = await readPart<Timing>(
	"works/the-cold-stove-florist/timing.json",
);

const spoken = beats.filter(({ text }) => text);
const cues = spoken.map((beat) => {
	if (!beat.speech) throw new Error("声がありません。 " + beat.view);
	return { ...beat.speech, scene: beat.scene, view: beat.view };
});
let shortest = Infinity,
	longest = 0;
for (const [i, cue] of cues.entries()) {
	const previous = cues[i - 1];
	if (!previous) continue;
	const gap = cue.start - previous.start - previous.take.seconds;
	if (previous.scene !== cue.scene) shortest = Math.min(shortest, gap);
	longest = Math.max(longest, gap);
	if (gap < 0 || gap > 5 + 1e-7 || shortest < 1 - 1e-7)
		throw Error("声の間を確認してください。" + cue.view + " " + gap);
}

const count = Math.round(duration * fps);
const rate = 48000;
const samples = Math.round(duration * rate);
const raw = join(out, "stereo.pcm");
const part = join(out, "mix.part.mp3");
await mkdir(out, { recursive: true });
const stem = join(out, "speech.ts");
await Bun.write(
	stem,
	`
 import {sound} from "../../../film/audio"
 import {clips} from "../../../works/the-cold-stove-florist/track.json"
 import film from "../../../works/the-cold-stove-florist/main.json"
 export default {...film,create(){return {audio:sound(clips),draw(){},dispose(){}}}}
`,
);
const session = await openBrowser(out, new AbortController().signal);
let peak = 0;
try {
	const work = await session.load(
		join(import.meta.dir, "../../../works/the-cold-stove-florist/main.json"),
	);
	try {
		const { plan } = await work.info("default");
		if (plan.total !== count || !(await work.start("default", 1920, 1080)))
			throw new Error("映像と録音の尺を確認してください。");
		await rm(raw, { force: true });
		const writer = Bun.file(raw).writer();
		try {
			await work.audio(count, fps, 0, samples, async (bytes) => {
				for (const sample of new Float32Array(
					bytes.buffer,
					bytes.byteOffset,
					bytes.byteLength / 4,
				))
					peak = Math.max(peak, Math.abs(sample));
				writer.write(bytes);
				await writer.flush();
			});
		} finally {
			await writer.end();
		}
	} finally {
		await work.dispose();
	}
	if (Bun.file(raw).size !== samples * 8 || !(peak > 0 && peak < 1))
		throw new Error("録音の長さと音量を確認してください。");
	// 同じデコーダーで声だけを合成し、左右別々に伴奏と効果音の大きさを測る。
	const voice = await session.load(stem);
	const meter = cues.map(({ view, start, take }) => ({
		view,
		from: Math.round(start * rate),
		to: Math.round((start + take.seconds) * rate),
		speech: [0, 0],
		rest: [0, 0],
	}));
	let offset = 0;
	try {
		if (!(await voice.start("default", 1920, 1080)))
			throw Error("声だけの録音がありません");
		await voice.audio(count, fps, 0, samples, async (bytes) => {
			const line = new Float32Array(
				bytes.buffer,
				bytes.byteOffset,
				bytes.byteLength / 4,
			);
			const mix = new Float32Array(
				await Bun.file(raw)
					.slice(offset * 8, offset * 8 + bytes.length)
					.arrayBuffer(),
			);
			for (const { from, to, speech, rest } of meter) {
				const a = Math.max(0, from - offset) * 2,
					b = Math.min(line.length, (to - offset) * 2);
				for (let i = a; i < b; i++) {
					speech[i % 2]! += line[i]! ** 2;
					rest[i % 2]! += (mix[i]! - line[i]!) ** 2;
				}
			}
			offset += line.length / 2;
		});
	} finally {
		await voice.dispose();
	}
	const levels = meter
		.map(({ view, speech, rest }) => ({
			view,
			dB: Math.min(
				...speech.map((v, ch) => 10 * Math.log10(v / (rest[ch]! + 1e-15))),
			),
		}))
		.sort((a, b) => a.dB - b.dB);
	console.log({ shortest, longest, lowest: levels.slice(0, 3) });
	if (offset !== samples || levels.some((l) => !(l.dB >= 6)))
		throw Error("声とほかの音の差を確認してください。");
	const encode = Bun.spawn(
		[
			"ffmpeg",
			"-nostdin",
			"-loglevel",
			"error",
			"-y",
			"-f",
			"f32le",
			"-ar",
			String(rate),
			"-ac",
			"2",
			"-i",
			raw,
			"-c:a",
			"libmp3lame",
			"-b:a",
			"192k",
			part,
		],
		{ stderr: "inherit" },
	);
	if (
		(await encode.exited) ||
		secondsOfMp3(await Bun.file(part).bytes()) !== duration
	)
		throw new Error("音声の保存または長さの確認に失敗しました。");
	await rename(part, join(out, "mix.mp3"));
	console.log(
		`${cues.length} 行・${duration} 秒・ピーク ${(20 * Math.log10(peak)).toFixed(2)} dBFS`,
	);
} finally {
	await session.dispose();
	await Promise.all([raw, part, stem].map((file) => rm(file, { force: true })));
}
