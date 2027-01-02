/** Measure the original MP3s once. Keep their sample rate, pitch and the whole audible part of every take. */
import { join } from "node:path";
import { heardIn } from "../sound/cut";
import { secondsOfMp3 } from "../sound/mp3";
import { lines } from "./voices";
import { keepPart } from "../film/json/keep";

const dest = join(import.meta.dir, "../../works/pascal/takes.json");
async function measure({ id, key, file }: (typeof lines)[number]) {
	const bytes = await Bun.file(file).bytes();
	const full = secondsOfMp3(bytes);
	if (!full) throw new Error(id + " MP3");
	const p = Bun.spawn(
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
	const [out, err, code] = await Promise.all([
		new Response(p.stdout).arrayBuffer(),
		new Response(p.stderr).text(),
		p.exited,
	]);
	const loud = Number(/I:\s+(-?[\d.]+) LUFS/.exec(err)?.[1]);
	const peak = Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(err)?.[1]);
	const { from, to } = heardIn(new Float32Array(out), 46);
	if (
		code ||
		!Number.isFinite(peak + loud) ||
		from < 0 ||
		to <= from ||
		loud < -60
	)
		throw new Error(id + " audio");
	const offset = Math.max(0, from - 0.05);
	const seconds = Math.min(full, to + 0.09) - offset;
	const gain = 10 ** (Math.min(-19.5 - loud, -3.8 - peak) / 20);
	return {
		id,
		url: { $asset: `./voices/${key}.mp3` },
		offset: Number(offset.toFixed(3)),
		seconds: Number(seconds.toFixed(6)),
		gain: Number(gain.toFixed(5)),
	};
}
if (import.meta.main) {
	const rows = [];
	for (const line of lines) rows.push(await measure(line));
	await keepPart(
		dest,
		"Measured by scripts/pascal/cues.ts. One row per spoken line.",
		{ takes: rows },
	);
}
