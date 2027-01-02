/** Find the utterances, audible pauses and levels before cutting the play. */
import { join, relative } from "node:path";
import { heardIn } from "../../sound/cut";
import { lines, work } from "./voices";
import { keepPart } from "../json/keep";
const rows = [];
for (const { view, file } of lines) {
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
	const [raw, info, exit] = await Promise.all([
		new Response(run.stdout).arrayBuffer(),
		new Response(run.stderr).text(),
		run.exited,
	]);
	const pcm = new Float32Array(raw);
	const { from, to, loudest } = heardIn(pcm, 46);
	const loud = Number(/I:\s+(-?[\d.]+) LUFS/.exec(info)?.[1]);
	const peak = Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(info)?.[1]);
	if (
		exit ||
		from < 0 ||
		to <= from ||
		!Number.isFinite(loud + peak) ||
		loud < -55
	)
		throw Error("録音を確認 " + view);
	const offset = Math.max(0, from - 0.06);
	const seconds = Math.min(pcm.length / 24000, to + 0.09) - offset;
	const rests = [];
	let quiet = 0;
	for (let i = 0; i + 240 <= pcm.length; i += 240) {
		let power = 0;
		for (let k = i; k < i + 240; k++) power += pcm[k]! ** 2;
		if (power / 240 < 10 ** ((loudest - 29) / 10)) {
			quiet++;
			continue;
		}
		const end = i / 24000 - offset,
			begin = end - quiet / 100;
		if (quiet >= 13 && begin > 0.1 && end < seconds - 0.1)
			rests.push([+begin.toFixed(2), +end.toFixed(2)]);
		quiet = 0;
	}
	const url = relative(work, file);
	const gain = 10 ** (Math.min(-20 - loud, -5 - peak) / 20);
	rows.push([
		view,
		{
			url: { $asset: url.startsWith(".") ? url : `./${url}` },
			offset: Number(offset.toFixed(3)),
			seconds: Number(seconds.toFixed(4)),
			gain: Number(gain.toFixed(5)),
			rests,
		},
	]);
	console.log(view, seconds.toFixed(2), JSON.stringify(rests));
}
await keepPart(
	join(work, "takes.json"),
	"scripts/film/helen-on-stage/cues.ts で計測。単位は秒。",
	{ takes: Object.fromEntries(rows) },
);
