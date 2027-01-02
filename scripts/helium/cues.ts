/** 各録音の両端と音量を測る。演出を合わせるため、言葉の間が空いた時刻も表示する。 */
import { join } from "node:path";
import { heardIn } from "../sound/cut";
import { secondsOfMp3 } from "../sound/mp3";
import { lines } from "./voices";
import { keepPart } from "../film/json/keep";

const dest = join(import.meta.dir, "../../works/helium/takes.json");
const inspect = process.argv[2] === "--inspect";
const rows = [];
for (const { view, file, key, text } of lines) {
	if (inspect && !(await Bun.file(file).exists())) continue;
	const full = secondsOfMp3(await Bun.file(file).bytes());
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
	const [raw, report, status] = await Promise.all([
		new Response(p.stdout).arrayBuffer(),
		new Response(p.stderr).text(),
		p.exited,
	]);
	const loud = Number(/I:\s+(-?[\d.]+) LUFS/.exec(report)?.[1]);
	const peak = Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(report)?.[1]);
	const samples = new Float32Array(raw);
	const { from, to, loudest } = heardIn(samples, 46);
	if (
		!full ||
		status ||
		!Number.isFinite(loud + peak) ||
		loud < -60 ||
		from < 0 ||
		to <= from ||
		Math.abs(full - samples.length / 24000) > 0.001
	)
		throw new Error("録音を確認 " + view);
	const offset = Number(Math.max(0, from - 0.06).toFixed(3));
	const seconds = Number((Math.min(full, to + 0.1) - offset).toFixed(4));
	const gain = Number(
		(10 ** (Math.min(-19.5 - loud, -4 - peak) / 20)).toFixed(4),
	);
	const rests: string[] = [];
	let quiet = 0;
	for (let i = 0; i + 240 <= samples.length; i += 240) {
		const energy =
			samples.subarray(i, i + 240).reduce((sum, x) => sum + x * x, 0) / 240;
		if (energy < 10 ** ((loudest - 34) / 10)) {
			quiet++;
			continue;
		}
		const now = i / 24000 - offset;
		if (quiet >= 14 && now - quiet / 100 > 0.05) rests.push(now.toFixed(2));
		quiet = 0;
	}
	console.log(view, seconds, gain, rests.join(" "), text);
	rows.push([
		view,
		{ url: { $asset: `./voices/${key}.mp3` }, offset, seconds, gain },
	]);
}
if (inspect) process.exit(0);
await keepPart(
	dest,
	"scripts/helium/cues.ts で測定。開始位置と長さの単位は秒。",
	{ takes: Object.fromEntries(rows) },
);
