/** bun scripts/atlantic/mix.ts。原本の音を左右別々に調べ、合格した音だけを単体 HTML に渡す。 */
import { mkdir, rm } from "node:fs/promises";
import { join } from "node:path";
import { openBrowser } from "../film/browser";
import { sampleAt } from "../film/clock";
import { secondsOfMp3 } from "../sound/mp3";
import { lines, out } from "./voices";
import { readPart } from "../film/json/source";
import type { Timing, Track } from "./parts";

const { beats, chapters, cue, duration, fps } = await readPart<Timing>(
	"works/atlantic/timing.json",
);
const { soundtrack } = await readPart<Track>("works/atlantic/track.json");

const rate = 48000;
const frames = duration * fps;
const samples = sampleAt(frames, fps);
const { voices, score, effects } = soundtrack();
const decibels = (power: number) => 10 * Math.log10(power + 1e-16);
const spans = beats.flatMap((b) =>
	b.speech ? [{ ...b.speech, scene: b.scene, id: b.view }] : [],
);
if (
	spans.length !== lines.length ||
	voices.length !== lines.length ||
	spans.at(-1)?.id !== "end"
)
	throw new Error("語りの過不足");
for (const [i, chapter] of chapters.entries()) {
	const clip = score[i]!;
	const length = secondsOfMp3(await Bun.file(clip.url).bytes());
	if (
		clip.start !== chapter.start ||
		!length ||
		length <= chapter.end - chapter.start
	)
		throw new Error("曲の長さ " + chapter.name);
}
let shortest = Infinity,
	longest = 0;
for (const [i, b] of spans.entries()) {
	const line = lines[i]!;
	const full = secondsOfMp3(await Bun.file(b.take.url).bytes());
	if (
		line.id !== b.id ||
		!b.take.url.pathname.endsWith("/" + line.key + ".mp3") ||
		!full ||
		b.take.offset + b.take.seconds > full + 1e-6
	)
		throw new Error("録音を確認してください " + b.id);
	const last = spans[i - 1];
	if (!last) continue;
	const gap = b.start - last.start - last.take.seconds;
	if (b.scene !== last.scene) shortest = Math.min(shortest, gap);
	longest = Math.max(longest, gap);
	// 左を切る前の問いに4秒、切断を見届けるのに2.5秒。経路を指でたどる間は5秒。
	const longestGap = b.id === "short" ? 7.25 : b.id === "right" ? 6 : 5;
	if (gap < (b.scene !== last.scene ? 1 : 0) || gap > longestGap)
		throw new Error("語りの間 " + b.id + " " + gap);
}
await mkdir(out, { recursive: true });
const entry = join(out, "levels.ts");
const raw = join(out, "stereo.pcm");
const mix = join(out, "mix.mp3");
const credit = cue("credit").start * rate;
const stats = spans.map(({ id, start, take }) => ({
	id,
	from: Math.round(start * rate),
	to: Math.round((start + take.seconds) * rate),
	voice: [0, 0],
	other: [0, 0],
}));
await Bun.write(
	entry,
	`
import film from "../../../works/atlantic/main.json";
import {sound} from "../../../film/audio";
import {soundtrack} from "../../../works/atlantic/track.json";
export default film;
export const takes={narration:{...film,create(){
 return {audio:sound(soundtrack().voices),draw(){},dispose(){}};
}}};
`,
);
const session = await openBrowser(out, new AbortController().signal);
let peak = 0,
	over = 0,
	after = 0;
try {
	const work = await session.load(entry);
	try {
		await rm(raw, { force: true });
		const file = Bun.file(raw);
		for (const take of ["default", "narration"]) {
			const { plan } = await work.info(take);
			if (plan.total !== frames || !(await work.start(take, 1920, 1080)))
				throw new Error("映像と音声の尺");
			let position = 0;
			const writer = take === "default" ? file.writer() : undefined;
			try {
				await work.audio(frames, fps, 0, samples, async (bytes) => {
					const data = new Float32Array(
						bytes.buffer,
						bytes.byteOffset,
						bytes.length / 4,
					);
					if (writer) {
						for (let j = 0; j < data.length; j++) {
							const x = Math.abs(data[j]!);
							if (x >= 1) over++;
							peak = Math.max(peak, x);
							if (position + j / 2 >= credit) after = Math.max(after, x);
						}
						writer.write(bytes);
						await writer.flush();
					} else {
						const combined = new Float32Array(
							await file
								.slice(position * 8, position * 8 + bytes.length)
								.arrayBuffer(),
						);
						if (combined.length !== data.length)
							throw new Error("前後の音が合いません");
						for (const row of stats) {
							const from = Math.max(0, (row.from - position) * 2),
								to = Math.min(data.length, (row.to - position) * 2);
							for (let j = from; j < to; j++) {
								const voice = data[j]!;
								row.voice[j % 2]! += voice ** 2;
								row.other[j % 2]! += (combined[j]! - voice) ** 2;
							}
						}
					}
					position += data.length / 2;
				});
				if (position !== samples) throw new Error("音声サンプル数 " + position);
			} finally {
				await writer?.end();
			}
		}
	} finally {
		await work.dispose();
	}
} finally {
	await session.dispose();
	await rm(entry, { force: true });
}
const levels = stats
	.map((row) => ({
		id: row.id,
		above: Math.min(
			...row.voice.map((v, i) => decibels(v) - decibels(row.other[i]!)),
		),
		rms: decibels(Math.min(...row.voice) / (row.to - row.from)),
	}))
	.sort((a, b) => a.above - b.above);
console.log({
	duration,
	frames,
	samples,
	peak: decibels(peak ** 2),
	over,
	after,
	shortest,
	longest,
	lines: levels.length,
	effects: effects.length,
	lowest: levels.slice(0, 4),
});
if (
	!(peak > 0 && peak < 1) ||
	over ||
	after ||
	levels.some((l) => !(l.above >= 6 && l.rms > -36))
)
	throw new Error("音量を確認してください");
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
		"224k",
		mix,
	],
	{ stderr: "inherit" },
);
if (
	(await encode.exited) ||
	secondsOfMp3(await Bun.file(mix).bytes()) !== duration
)
	throw new Error("視聴用の音声を確認してください");
await rm(raw, { force: true });
