/** Measure the actual takes. The comparison on the monitor uses the envelope of the one spoken sample. */
import { join } from "node:path";
import { heardIn } from "../sound/cut";
import { secondsOfMp3 } from "../sound/mp3";
import { lines } from "./voices";
import { keepPart } from "../film/json/keep";

const rows: [string, object][] = [];
let envelope: number[] = [];
for (const { view, key, file } of lines) {
	const seconds = secondsOfMp3(await Bun.file(file).bytes());
	const child = Bun.spawn(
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
	const [raw, told, code] = await Promise.all([
		new Response(child.stdout).arrayBuffer(),
		new Response(child.stderr).text(),
		child.exited,
	]);
	const pcm = new Float32Array(raw);
	const loud = Number(/I:\s+(-?[\d.]+) LUFS/.exec(told)?.[1]);
	const peak = Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(told)?.[1]);
	const { from, to } = heardIn(pcm, 46);
	if (
		!seconds ||
		code ||
		Math.abs(seconds - pcm.length / 24000) > 0.001 ||
		!Number.isFinite(loud + peak) ||
		loud < -60 ||
		from < 0 ||
		to <= from
	)
		throw Error(view);
	const offset = Number(Math.max(0, from - 0.06).toFixed(3));
	const duration = Number((Math.min(seconds, to + 0.1) - offset).toFixed(4));
	const gain = Number(
		(10 ** (Math.min(-19.5 - loud, -4 - peak) / 20)).toFixed(4),
	);
	if (view === "sample") {
		const boundary = (i: number) =>
			Math.round((offset + (duration * i) / 300) * 24000);
		const peaks = Array.from({ length: 300 }, (_, i) =>
			pcm
				.subarray(boundary(i), boundary(i + 1))
				.reduce((v, x) => Math.max(v, Math.abs(x)), 0),
		);
		const high = Math.max(...peaks);
		envelope = peaks.map((n) => Math.round((100 * n) / high));
	}
	rows.push([
		view,
		{
			url: { $asset: `./voices/${key}.mp3` },
			seconds: duration,
			offset,
			gain,
		},
	]);
	console.log(view, duration, loud, peak);
}
const dest = join(import.meta.dir, "../../works/paper-voice/takes.json");
await keepPart(dest, "bun scripts/paper-voice/cues.ts で測定。単位は秒。", {
	takes: Object.fromEntries(rows),
	envelope,
});
