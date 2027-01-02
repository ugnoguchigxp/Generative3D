/** One guide in a quiet room. A silent span in the script must stay silent down to the last frame. */
import { mkdir, rename } from "node:fs/promises";
import { join } from "node:path";
import { heardIn } from "../../sound/cut";
import { secondsOfMp3 } from "../../sound/mp3";
import { lines, work } from "./voices";
import { readPart } from "../json/source";
import type { Script, Timing } from "./parts";

const { script } = await readPart<Script>("works/gallery/script.json");
const { duration, rooms, windowOf } = await readPart<Timing>(
	"works/gallery/timing.json",
);
const { ranges } = await readPart<{ ranges: [number, number][] }>(
	"works/gallery/edit.json",
);

const rate = 48000;
const ff = ["ffmpeg", "-nostdin", "-loglevel", "error"];
const out = join(work, "../../verification-reports/film/gallery");
/** Keep the selected source spans on the same sample boundaries as the picture. */
export function editSound(pcm: Float32Array, spans: [number, number][]) {
	const size = spans.reduce((sum, [a, b]) => sum + (b - a) * rate, 0);
	const edited = new Float32Array(size);
	let offset = 0;
	for (const [a, b] of spans) {
		if (
			!Number.isInteger(a * rate) ||
			!Number.isInteger(b * rate) ||
			a < 0 ||
			b <= a ||
			b * rate > pcm.length
		)
			throw Error("音の編集範囲を確認してください。");
		const part = pcm.subarray(a * rate, b * rate);
		edited.set(part, offset);
		offset += part.length;
	}
	// The original welcome announces an artwork count which is no longer true.
	edited.fill(0, 0, 9 * rate);
	return edited;
}
// When a take runs long, take time only from the middle of silent gaps.
// Keep at least 400 ms in each gap, including the breaths at either end.
export function fit(data: Float32Array, seconds: number) {
	const excess = data.length - Math.floor(seconds * rate);
	if (excess <= 0) return data;
	const gaps: { center: number; available: number }[] = [];
	const keep = 0.4 * rate;
	let from = 0;
	for (let i = 0; i < data.length; i++) {
		if (Math.abs(data[i]!) < 0.004) continue;
		if (i - from > keep)
			gaps.push({
				center: Math.floor((i + from) / 2),
				available: i - from - keep,
			});
		from = i + 1;
	}
	const spare = gaps.reduce((sum, g) => sum + g.available, 0);
	if (spare < excess) throw Error("語りの間を確保できません " + seconds);
	const result = new Float32Array(data.length - excess);
	let offset = 0,
		cut = 0,
		total = 0;
	for (const { center, available } of gaps) {
		total += available;
		const count = Math.round((total * excess) / spare) - cut;
		if (!count) continue;
		const a = center - Math.floor(count / 2);
		result.set(data.subarray(offset, a), offset - cut);
		offset = a + count;
		cut += count;
		const edge = offset - cut;
		for (let i = 0; i < 240; i++) {
			result[edge - 1 - i] = result[edge - 1 - i]! * (i / 240);
			data[offset + i] = data[offset + i]! * (i / 240);
		}
	}
	result.set(data.subarray(offset), offset - cut);
	return result;
}
async function decode(file: string) {
	const p = Bun.spawn(
		[...ff, "-i", file, "-ac", "1", "-ar", String(rate), "-f", "f32le", "-"],
		{ stdout: "pipe", stderr: "inherit" },
	);
	const data = new Float32Array(await new Response(p.stdout).arrayBuffer());
	if ((await p.exited) || !data.length) throw Error(file);
	const { peak, from, to, loudest } = heardIn(
		data.filter((_, i) => !(i % 2)),
		38,
	);
	if (peak > -0.5 || !Number.isFinite(peak) || loudest < -32 || to - from < 0.8)
		throw Error(JSON.stringify({ file, peak, from, to, loudest }));
	// Keep leading consonants and the full decay. Only remove surplus padding.
	const voice = data.subarray(
		Math.max(0, Math.round((from - 0.065) * rate)),
		Math.round((to + 0.14) * rate),
	);
	return { voice, peak, loudest, seconds: voice.length / rate };
}
async function mix() {
	const measure = process.argv.includes("--measure");
	const pcm = new Float32Array(measure ? 0 : duration * rate);
	const lengths: Record<number, number> = {};
	const log = [];
	let end = 0,
		gap = duration,
		minRoom = duration;
	for (const [i, { file, id }] of lines.entries()) {
		if (measure && !(await Bun.file(file).exists())) continue;
		const { from, pause } = script[i]!;
		const ceiling = windowOf(i);
		const raw = await decode(file);
		const { peak, loudest } = raw;
		const voice = fit(raw.voice, ceiling);
		const seconds = voice.length / rate;
		if (i > 0) {
			gap = Math.min(gap, from - end);
			if (rooms.includes(from - 1)) minRoom = Math.min(minRoom, from - end);
		}
		if (!measure) pcm.set(voice, from * rate);
		end = from + seconds;
		lengths[from] = Math.ceil(seconds * 1000) / 1000;
		log.push({
			id,
			shorterBy: raw.seconds - seconds,
			seconds,
			pause,
			peak,
			loudest,
		});
	}
	const report = {
		voices: log.length,
		adjusted: log.filter((s) => s.shorterBy > 0).map((s) => s.id),
		peak: Math.max(...log.map((s) => s.peak)),
		quietest: Math.min(...log.map((s) => s.loudest)),
		gap,
		minRoom,
		end,
	};
	console.log(report);
	if (measure) return;
	if (end > 885 || gap < 0.27 || minRoom < 1 || log.length !== script.length)
		throw Error("声と休止の境界を要確認");
	await mkdir(out, { recursive: true });
	const edited = editSound(pcm, ranges);
	const next = join(out, "next.mp3");
	const p = Bun.spawn(
		[
			...ff,
			"-y",
			"-f",
			"f32le",
			"-ar",
			String(rate),
			"-ac",
			"1",
			"-i",
			"pipe:0",
			"-af",
			// Leave headroom for the peaks after MP3 decoding.
			"volume=-3dB,pan=stereo|c0=c0|c1=c0",
			"-b:a",
			"144k",
			next,
		],
		{ stdin: edited, stderr: "inherit" },
	);
	if (await p.exited) throw Error(next);
	const total = secondsOfMp3(await Bun.file(next).bytes());
	if (!total || Math.abs(total - edited.length / rate) > 0.06)
		throw Error("尺 " + total);
	await rename(next, join(out, "mix.mp3"));
	await Bun.write(
		join(work, "lengths.json"),
		JSON.stringify(lengths, null, "\t") + "\n",
	);
	await Bun.write(
		join(out, "mix-check.json"),
		JSON.stringify({ ...report, total, log }, null, 2),
	);
}
if (import.meta.main) await mix();
