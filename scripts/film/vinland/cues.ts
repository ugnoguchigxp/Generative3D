/** Measure the same trimmed samples used by the mixer. */
import { join } from "node:path";
import { voiceMotion } from "../../../src/play/speech";
import { heardIn } from "../../sound/cut";
import { lines } from "./voices";
import { work } from "./music";
import { readPart } from "../json/source";
import type { Script, Take, Timing } from "./parts";

const { script, chapters } = await readPart<Script>(
	"works/vinland/script.json",
);
const { schedule } = await readPart<Timing>("works/vinland/timing.json");

export const rate = 48000;
export const sample = (t: number) => Math.round(t * rate);
export const amplitude = (db: number) => 10 ** (db / 20);
export async function samples(file: string, n = 1) {
	const job = Bun.spawn(
		[
			"ffmpeg",
			"-nostdin",
			"-loglevel",
			"error",
			"-i",
			file,
			"-ac",
			String(n),
			"-ar",
			String(rate),
			"-f",
			"f32le",
			"pipe:1",
		],
		{ stdout: "pipe", stderr: "inherit" },
	);
	const raw = new Float32Array(await new Response(job.stdout).arrayBuffer());
	if ((await job.exited) || !raw.length)
		throw Error("録音を読めません " + file);
	return raw;
}
function pauses(text: string, seconds: number, levels: string) {
	const parts = text.split(/(?<=[。！？])/u);
	const total = parts.join("").length;
	let length = 0,
		prev = 0;
	return parts.slice(0, -1).map((part) => {
		length += part.length;
		const expected = (length / total) * seconds;
		let best = Infinity,
			at = expected;
		for (
			let n = Math.max(
				Math.floor((prev + 0.41) * 50),
				Math.floor((expected - 0.86) * 50),
				2,
			);
			n < Math.min(levels.length - 3, (expected + 0.86) * 50);
			n++
		) {
			let power = 0;
			for (let k = -2; k <= 2; k++) power += parseInt(levels[n + k]!, 36);
			const cost = power + (0.9 * Math.abs(expected * 50 - n)) / 6;
			if (cost < best) {
				at = n / 50;
				best = cost;
			}
		}
		// Withhold the next sentence through the silence before it.
		let mark = Math.round(50 * at);
		while (mark < levels.length - 3 && parseInt(levels[mark]!, 36) <= 4) mark++;
		at = Math.max(at, (mark - 1) / 50);
		prev = at;
		return at;
	});
}
export async function clip(index: number) {
	const line = lines[index]!,
		raw = await samples(line.file);
	const heard = heardIn(
		raw.filter((_, i) => i % 2 === 0),
		42,
	);
	if (heard.peak < -45 || heard.to <= heard.from)
		throw Error(line.id + " 無音");
	const audio = raw.subarray(
		sample(Math.max(0, heard.from - 0.04)),
		sample(heard.to + 0.08),
	);
	const seconds = Math.ceil((1000 * audio.length) / rate) / 1000;
	const gain = amplitude(Math.min(-4 - heard.peak, -19 - heard.loudest));
	return { audio, gain, seconds };
}
if (import.meta.main) {
	const draft = process.argv.includes("--partial");
	const takes: Record<string, Take> = {};
	for (const [i, line] of lines.entries()) {
		if (draft && !(await Bun.file(line.file).exists())) continue;
		const { seconds, audio } = await clip(i);
		const { levels, shapes } = voiceMotion([audio], rate);
		takes[line.id] = {
			seconds,
			levels,
			shapes,
			marks: pauses(line.text, seconds, levels),
		};
	}
	const all = schedule(takes);
	const here = (t: number) => chapters.findLastIndex((c) => c.from <= t);
	for (const [i, line] of all.entries()) {
		if (!line.take) continue;
		const next = all[i + 1];
		const end = line.at + line.seconds;
		const gap = (next?.at ?? 863) - end;
		const min =
			next && here(script[i]!.at) !== here(script[i + 1]!.at) ? 1 : 0.2;
		if (draft || gap < min)
			console.log(
				line.id,
				line.at,
				end.toFixed(3),
				gap.toFixed(3),
				line.text.slice(0, 15),
				line.take.marks,
			);
	}
	if (!draft)
		await Bun.write(
			join(work, "takes.json"),
			JSON.stringify(takes, null, "\t") + "\n",
		);
}
