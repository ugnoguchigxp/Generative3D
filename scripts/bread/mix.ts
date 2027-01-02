/** 収録した語りと映像の尺を検査し、共通プレーヤーに渡す音を作る。 */
import { mkdir, rename, rm } from "node:fs/promises";
import { join } from "node:path";
import { openBrowser } from "../film/browser";
import { sampleAt } from "../film/clock";
import { secondsOfMp3 } from "../sound/mp3";
import { readPart } from "../film/json/source";
import type { Music, Timing } from "./parts";

const { music } = await readPart<Music>("works/bread/music.json");
const { beats, duration, fps } = await readPart<Timing>(
	"works/bread/timing.json",
);

const out = join(import.meta.dir, "../../verification-reports/film/bread");
const file = join(import.meta.dir, "../../works/bread/main.json");
const temporary = join(out, `mix.${process.pid}.mp3`);
const spoken = beats.flatMap(({ speech, scene, view }) =>
	speech ? [{ ...speech, scene, view }] : [],
);
if (!spoken.length) throw new Error("録音がありません");
for (const clip of music) {
	const seconds = secondsOfMp3(await Bun.file(clip.url).bytes());
	if (!seconds || seconds < clip.duration)
		throw new Error(
			`曲が場面より短くなっています: ${clip.url.pathname.split("/").pop()}`,
		);
}
let shortest = Infinity;
let longest = 0;
for (const [i, current] of spoken.entries()) {
	const before = spoken[i - 1];
	if (!before) continue;
	const gap = current.start - before.start - before.take.seconds;
	const changedScene = before.scene !== current.scene;
	if (changedScene) shortest = Math.min(shortest, gap);
	longest = Math.max(longest, gap);
	if (gap < (changedScene ? 1 : 0) - 1e-7 || gap > 5)
		throw new Error(
			`声の間を確認してください: ${current.view} ${gap.toFixed(3)}秒`,
		);
}

await mkdir(out, { recursive: true });
const browser = await openBrowser(out, new AbortController().signal);
let peak = 0;
try {
	const film = await browser.load(file);
	try {
		const frames = Math.round(duration * fps);
		const { plan } = await film.info("default");
		if (plan.total !== frames || !(await film.start("default", 960, 540)))
			throw new Error("映像と録音の尺を確認してください");
		const encoder = Bun.spawn(
			[
				"ffmpeg",
				"-nostdin",
				"-y",
				"-loglevel",
				"error",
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
				"160k",
				temporary,
			],
			{ stdin: "pipe", stderr: "inherit" },
		);
		let status: number;
		try {
			await film.audio(frames, fps, 0, sampleAt(frames, fps), async (bytes) => {
				const values = new Float32Array(
					bytes.buffer,
					bytes.byteOffset,
					bytes.byteLength / 4,
				);
				for (const value of values) peak = Math.max(peak, Math.abs(value));
				encoder.stdin.write(bytes);
				await encoder.stdin.flush();
			});
		} finally {
			await encoder.stdin.end();
			status = await encoder.exited;
		}
		if (status || !(peak > 0 && peak < 1))
			throw new Error("音量または音声出力を確認してください");
		await rename(temporary, join(out, "mix.mp3"));
		console.log({
			duration,
			frames,
			lines: spoken.length,
			music: music.length,
			shortest,
			longest,
			peak,
		});
	} finally {
		await film.dispose();
	}
} finally {
	await browser.dispose();
	await rm(temporary, { force: true });
}
