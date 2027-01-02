import { join } from "node:path";
import { voiceMotion } from "../../src/play/speech";
import { heardIn } from "../sound/cut";
import { secondsOfMp3 } from "../sound/mp3";
import { lines } from "./voices";
import { keepPart } from "../film/json/keep";

// 句点と問いの直後を候補にし、録音で実際に声の小さくなる所に字幕の境界を置く。
function breaks(
	text: string,
	samples: Float32Array,
	offset: number,
	seconds: number,
) {
	const results: number[][] = [];
	let last = 0;
	for (const match of text.matchAll(/[。！？]」?\s*/gu)) {
		const at = match.index + match[0].length;
		if (at - last < 9 || text.length - at < 9 || text.length < 33) continue;
		const guess = (seconds * at) / text.length;
		let best = Infinity,
			when = guess;
		for (
			let t = Math.max(guess - 1.2, (results.at(-1)?.[1] ?? 0) + 1.05);
			t < Math.min(seconds - 1, guess + 1.2);
			t += 0.01
		) {
			const middle = Math.round((offset + t) * 24000);
			let power = 0;
			for (let j = middle - 1080; j < middle + 1080; j += 3)
				power += samples[j]! ** 2;
			const cost = Math.log(power + 0.0001) + 3 * (t - guess) ** 2;
			if (cost < best) {
				best = cost;
				when = t;
			}
		}
		if (Number.isFinite(best)) {
			results.push([at, Number(when.toFixed(3))]);
			last = at;
		}
	}
	return results;
}
const rows = [];
for (const { view, key, file, text, who } of lines) {
	const full = secondsOfMp3(await Bun.file(file).bytes());
	const run = Bun.spawn(
		[
			"ffmpeg",
			"-nostdin",
			"-hide_banner",
			"-i",
			file,
			"-af",
			"ebur128=peak=true:framelog=verbose",
			"-ar",
			"24000",
			"-ac",
			"1",
			"-f",
			"f32le",
			"-",
		],
		{ stdout: "pipe", stderr: "pipe" },
	);
	const [bytes, report, code] = await Promise.all([
		new Response(run.stdout).arrayBuffer(),
		new Response(run.stderr).text(),
		run.exited,
	]);
	const loud = Number(/I:\s+(-?[\d.]+) LUFS/.exec(report)?.[1]);
	const peak = Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(report)?.[1]);
	const samples = new Float32Array(bytes);
	const { from, to } = heardIn(samples, 46);
	if (
		!full ||
		code ||
		from < 0 ||
		to <= from ||
		!Number.isFinite(loud + peak) ||
		loud < -60
	)
		throw new Error("録音を確認してください。 " + view);
	const offset = Math.max(0, from - 0.05);
	const seconds = Math.min(full, to + 0.09) - offset;
	const gain = 10 ** (Math.min(-19.5 - loud, -3.8 - peak) / 20);
	const parts = breaks(text, samples, offset, seconds);
	const motion =
		who === "語り"
			? ""
			: voiceMotion(
					[
						samples.subarray(
							Math.round(offset * 24000),
							Math.round((offset + seconds) * 24000),
						),
					],
					24000,
				);
	rows.push({
		view,
		url: { $asset: `./voices/${key}.mp3` },
		offset: Number(offset.toFixed(4)),
		seconds: Number(seconds.toFixed(6)),
		gain: Number(gain.toFixed(5)),
		parts,
		...(motion && { levels: motion.levels, shapes: motion.shapes }),
	});
}
const file = join(import.meta.dir, "../../works/eye-lens/takes.json");
await keepPart(file, "scripts/eye-lens/cues.ts で測った録音。時刻は秒。", {
	takes: rows,
});
console.log(rows.length + " 行");
