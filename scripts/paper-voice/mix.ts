/** Verify the mix delivered by the film against the same cues with only speech enabled. */
import { mkdir, rename, rm } from "node:fs/promises";
import { join } from "node:path";
import { openBrowser } from "../film/browser";
import { secondsOfMp3 } from "../sound/mp3";
import { out } from "./voices";
import { readPart } from "../film/json/source";
import type { Timing, Track } from "./parts";

const { duration, fps, chapters } = await readPart<Timing>(
	"works/paper-voice/timing.json",
);
const { soundtrack } = await readPart<Track>("works/paper-voice/track.json");

const rate = 48000;
const frames = Math.round(duration * fps);
const { speech, bed } = soundtrack();
for (const [i, scene] of chapters.entries()) {
	const clip = bed[i]!;
	const seconds = secondsOfMp3(await Bun.file(clip.url).bytes());
	if (
		!seconds ||
		seconds < scene.end - scene.start ||
		clip.start !== scene.start
	)
		throw Error(scene.name);
}
const lines = speech.map(({ start, duration, rate: r = 1 }) => ({
	from: Math.round(start * rate),
	to: Math.round((start + duration! / r) * rate),
	scene: chapters.find((c) => c.end > start)!.scene,
	voice: [0, 0],
	rest: [0, 0],
}));
const gaps = lines.slice(1).map((b, i) => {
	const gap = (b.from - lines[i]!.to) / rate;
	const scene = b.scene !== lines[i]!.scene;
	if (gap < (scene ? 1 : 0) || gap > 5)
		throw Error("発話の間 " + gap + " 秒 @ " + b.from / rate);
	return { scene, gap };
});
await mkdir(out, { recursive: true });
const pcm = join(out, "stereo.pcm");
const voice = join(out, "speech.ts");
await Bun.write(
	voice,
	`
import {sound} from "../../../film/audio"
import {soundtrack} from "../../../works/paper-voice/track.json"
import film from "../../../works/paper-voice/main.json"
export default {...film,create(){return {audio:sound(soundtrack().speech),draw(){},dispose(){}}}}
`,
);
const session = await openBrowser(out, new AbortController().signal);
let peak = 0;
try {
	for (const path of [
		join(import.meta.dir, "../../works/paper-voice/main.json"),
		voice,
	]) {
		const work = await session.load(path);
		const writer = path === voice ? undefined : Bun.file(pcm).writer();
		try {
			const { plan } = await work.info("default");
			if (plan.total !== frames || !(await work.start("default", 1920, 1080)))
				throw Error("映像の尺");
			let position = 0;
			await work.audio(frames, fps, 0, duration * rate, async (bytes) => {
				const chunk = new Float32Array(
					bytes.buffer,
					bytes.byteOffset,
					bytes.byteLength / 4,
				);
				if (writer) {
					for (const x of chunk) peak = Math.max(peak, Math.abs(x));
					writer.write(bytes);
					await writer.flush();
				} else {
					const start = position * 8;
					const all = new Float32Array(
						await Bun.file(pcm)
							.slice(start, start + bytes.byteLength)
							.arrayBuffer(),
					);
					if (all.length !== chunk.length) throw Error("音声の尺");
					for (const l of lines) {
						const first = Math.max(0, l.from - position) * 2,
							last = Math.min(chunk.length, (l.to - position) * 2);
						for (let i = first; i < last; i++) {
							const x = chunk[i]!,
								noise = all[i]! - x;
							l.voice[i % 2]! += x * x;
							l.rest[i % 2]! += noise * noise;
						}
					}
				}
				position += chunk.length / 2;
			});
			if (position !== duration * rate) throw Error("サンプル数");
		} finally {
			await writer?.end();
			await work.dispose();
		}
	}
} finally {
	await session.dispose();
	await rm(voice, { force: true });
}
const db = (power: number) => 10 * Math.log10(power + 1e-15);
const above = lines.map((l) =>
	Math.min(...l.voice.map((x, ch) => db(x) - db(l.rest[ch]!))),
);
const minimum = Math.min(...above);
console.log({
	duration,
	frames,
	lines: lines.length,
	minimum,
	peak: db(peak * peak),
	minSceneGap: Math.min(...gaps.filter((g) => g.scene).map((g) => g.gap)),
	maxGap: Math.max(...gaps.map((g) => g.gap)),
	lastVoice: lines.at(-1)!.to / rate,
});
if (!(minimum >= 6 && peak > 0 && peak < 1)) throw Error("音量");
const fresh = join(out, "mix-new.mp3");
const encoding = Bun.spawn(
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
		pcm,
		"-b:a",
		"224k",
		fresh,
	],
	{ stderr: "inherit" },
);
if (
	(await encoding.exited) ||
	secondsOfMp3(await Bun.file(fresh).bytes()) !== duration
)
	throw Error("圧縮後の尺");
await rename(fresh, join(out, "mix.mp3"));
await rm(pcm);
