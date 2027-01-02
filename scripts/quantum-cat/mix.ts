/** Capture the actual film mix. Compare both channels of each line to the other sounds over exactly that interval. */
import { mkdir, rm, rename } from "node:fs/promises";
import { join } from "node:path";
import { sampleAt } from "../film/clock";
import { openBrowser } from "../film/browser";
import { secondsOfMp3 } from "../sound/mp3";
import { out } from "./voices";
import { readPart } from "../film/json/source";
import type { Timing, Track } from "./parts";

const { beats, chapters, duration, fps } = await readPart<Timing>(
	"works/quantum-cat/timing.json",
);
const { clips, backing } = await readPart<Track>(
	"works/quantum-cat/track.json",
);

const rate = 48000;
const count = Math.round(duration * fps);
const samplesPerSide = sampleAt(count, fps);
const pcm = join(out, "stereo.pcm");
const single = join(out, "speech.ts");
const db = (power: number) => 10 * Math.log10(power + 1e-16);

if (clips.length !== beats.filter((b) => b.text).length)
	throw new Error("声の本数");
for (const [i, chapter] of chapters.entries()) {
	const clip = backing[i]!;
	const length = secondsOfMp3(await Bun.file(clip.url).bytes());
	if (
		!length ||
		length < chapter.end - chapter.start ||
		clip.start !== chapter.start
	)
		throw new Error("BGMが短い " + chapter.name);
}
const spoken = beats.flatMap((b) =>
	b.speech ? [{ ...b.speech, id: b.view, scene: b.scene }] : [],
);
let shortest = Infinity,
	longest = 0;
for (const [i, b] of spoken.entries()) {
	const p = spoken[i - 1];
	if (!p) continue;
	const gap = b.start - (p.start + p.take.seconds);
	if (p.scene !== b.scene) shortest = Math.min(shortest, gap);
	if (
		gap < (p.scene === b.scene ? 0 : 1) - 1e-7 ||
		Math.round(gap * rate) > 5 * rate
	)
		throw new Error("声の間 " + b.id + " " + gap);
	longest = Math.max(longest, gap);
}
await mkdir(out, { recursive: true });
await Bun.write(
	single,
	`
import {sound} from "../../../film/audio"
import {clips} from "../../../works/quantum-cat/track.json"
import film from "../../../works/quantum-cat/main.json"
export default {...film,create(){return {audio:sound(clips),draw(){},dispose(){}}}}
`,
);
const session = await openBrowser(out, new AbortController().signal);
let peak = 0,
	over = 0;
const measurements = spoken.map((b) => ({
	id: b.id,
	start: Math.round(b.start * rate),
	end: Math.round((b.start + b.take.seconds) * rate),
	voice: [0, 0],
	rest: [0, 0],
}));
try {
	for (const [i, entry] of [
		join(import.meta.dir, "../../works/quantum-cat/main.json"),
		single,
	].entries()) {
		const work = await session.load(entry);
		try {
			const { plan } = await work.info("default");
			if (plan.total !== count || !(await work.start("default", 1920, 1080)))
				throw new Error("映像と録音の尺を確認してください");
			// A shorter cut must not keep samples from a previous mix.
			if (!i) await rm(pcm, { force: true });
			const file = Bun.file(pcm);
			const writer = !i ? file.writer() : undefined;
			let position = 0;
			try {
				await work.audio(count, fps, 0, samplesPerSide, async (bytes) => {
					const samples = new Float32Array(
						bytes.buffer,
						bytes.byteOffset,
						bytes.length / 4,
					);
					if (writer) {
						for (const x of samples) {
							peak = Math.max(peak, Math.abs(x));
							if (Math.abs(x) > 1) over++;
						}
						writer.write(bytes);
						await writer.flush();
					} else {
						const raw = await file
							.slice(position * 8, position * 8 + bytes.length)
							.arrayBuffer();
						const mixed = new Float32Array(raw);
						if (mixed.length !== samples.length)
							throw new Error("録音の長さが違います");
						for (const m of measurements) {
							const first = Math.max(m.start - position, 0),
								last = Math.min(m.end - position, samples.length / 2);
							for (let s = first * 2; s < last * 2; s++) {
								const x = samples[s]!,
									ch = s % 2;
								m.voice[ch]! += x * x;
								m.rest[ch]! += (mixed[s]! - x) ** 2;
							}
						}
					}
					position += samples.length / 2;
				});
				if (position !== samplesPerSide)
					throw new Error("出力したサンプル数 " + position);
			} finally {
				await writer?.end();
			}
		} finally {
			await work.dispose();
		}
	}
} finally {
	await session.dispose();
	await rm(single, { force: true });
}
const results = measurements
	.map((m) => ({
		id: m.id,
		above: Math.min(...m.voice.map((v, ch) => db(v) - db(m.rest[ch]!))),
	}))
	.sort((a, b) => a.above - b.above);
console.log({
	duration,
	count,
	peak: db(peak * peak),
	over,
	shortest,
	longest,
	lines: results.length,
	lowest: results.slice(0, 5),
});
if (!(peak > 0 && peak < 1) || over || results.some((r) => !(r.above >= 6)))
	throw new Error("音量の検査に失敗しました");
const part = join(out, "mix-new.mp3");
const encode = Bun.spawn(
	[
		"ffmpeg",
		"-y",
		"-loglevel",
		"error",
		"-nostdin",
		"-f",
		"f32le",
		"-ar",
		String(rate),
		"-ac",
		"2",
		"-i",
		pcm,
		"-codec:a",
		"libmp3lame",
		"-b:a",
		"224k",
		part,
	],
	{ stderr: "inherit" },
);
if (await encode.exited) throw new Error("視聴用の音声を作れません");
if (secondsOfMp3(await Bun.file(part).bytes()) !== duration)
	throw new Error("圧縮後の音の長さが違います");
await rename(part, join(out, "mix.mp3"));
await rm(pcm);
console.log("mix.mp3", samplesPerSide, "samples/channel");
