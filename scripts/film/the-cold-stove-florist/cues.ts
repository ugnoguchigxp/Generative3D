/** Measure every utterance and its silences. Only split subtitles where the voice actually pauses. */
import { join } from "node:path";
import { heardIn } from "../../sound/cut";
import { secondsOfMp3 } from "../../sound/mp3";
import { lines, work } from "./voices";
import { keepPart } from "../json/keep";

const rate = 24000;
const rows = [];
for (const { view, key, file, text } of lines) {
	const full = secondsOfMp3(await Bun.file(file).bytes());
	const job = Bun.spawn(
		[
			"ffmpeg",
			"-hide_banner",
			"-nostdin",
			"-i",
			file,
			"-af",
			"ebur128=peak=true:framelog=verbose",
			"-ar",
			String(rate),
			"-ac",
			"1",
			"-f",
			"f32le",
			"-",
		],
		{ stdout: "pipe", stderr: "pipe" },
	);
	const [raw, report, status] = await Promise.all([
		new Response(job.stdout).arrayBuffer(),
		new Response(job.stderr).text(),
		job.exited,
	]);
	const pcm = new Float32Array(raw);
	const { from, to, loudest } = heardIn(pcm, 46);
	const loud = Number(/I:\s+(-?[\d.]+) LUFS/.exec(report)?.[1]);
	const peak = Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(report)?.[1]);
	if (
		status ||
		!full ||
		from < 0 ||
		to <= from ||
		!Number.isFinite(loud + peak) ||
		loud < -58
	)
		throw Error("録音を確認 " + view);
	const offset = Math.max(0, from - 0.065);
	const seconds = Math.min(full, to + 0.107) - offset;
	const gain = 10 ** (Math.min(-20 - loud, -5 - peak) / 20);
	const rests: number[][] = [];
	let quiet = 0;
	for (let i = 0; i + 240 < pcm.length; i += 240) {
		let power = 0;
		for (let j = i; j < i + 240; j++) power += pcm[j]! ** 2;
		if (power / 240 < 10 ** ((loudest - 29) / 10)) {
			quiet++;
			continue;
		}
		const end = i / rate - offset,
			begin = end - quiet / 100;
		if (quiet >= 14 && begin > 0.13 && end < seconds - 0.16)
			rests.push([+begin.toFixed(3), +end.toFixed(3)]);
		quiet = 0;
	}
	const splitAt = text.indexOf("。") + 1;
	const position = (seconds * splitAt) / text.length;
	const distance = ([a, b]: number[]) => Math.abs((a! + b!) / 2 - position);
	const split =
		splitAt > 0 && text.length - splitAt >= 5
			? rests
					.filter((r) => distance(r) < 0.62)
					.sort((a, b) => distance(a) - distance(b))[0]
			: undefined;
	rows.push({
		view,
		url: { $asset: `./voices/${key}.mp3` },
		offset: Number(offset.toFixed(4)),
		seconds: Number(seconds.toFixed(5)),
		gain: Number(gain.toFixed(5)),
		rests,
		...(split && { split: [splitAt, split[1]] }),
	});
}
const dest = join(work, "takes.json");
await keepPart(
	dest,
	"scripts/film/the-cold-stove-florist/cues.ts で計測。単位は秒。",
	{ takes: rows },
);
