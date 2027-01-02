/** bun scripts/quantum-cat/cues.ts — 言いよどむ間も、聞いている側に回った時も口を閉じる。 */
import { join } from "node:path";
import { heardIn } from "../sound/cut";
import { secondsOfMp3 } from "../sound/mp3";
import { lines } from "./voices";
import { keepPart } from "../film/json/keep";

// 20 ms ごとの実効値。子音で細切れにならないよう、160 ms 以上の間で分ける。
function phrases(
	samples: Float32Array,
	offset: number,
	seconds: number,
	threshold: number,
) {
	const spans: [number, number][] = [];
	const unit = 480;
	for (let i = 0; i < seconds * 50; i++) {
		const at = Math.round(offset * 24000) + unit * i;
		let power = 0;
		for (const v of samples.subarray(at, at + unit)) power += v * v;
		if (power < unit * threshold * threshold) continue;
		const last = spans.at(-1);
		if (last && i - last[1] < 8) last[1] = i + 1;
		else spans.push([i, i + 1]);
	}
	return spans.map(([a, b]) => [
		Math.max(0, a - 1) / 50,
		Math.min(seconds, (b + 1) / 50),
	]);
}

const rows = [];
for (const { view, key, file } of lines) {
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
	const [raw, report, code] = await Promise.all([
		new Response(run.stdout).arrayBuffer(),
		new Response(run.stderr).text(),
		run.exited,
	]);
	const loud = Number(/I:\s+(-?[\d.]+) LUFS/.exec(report)?.[1]);
	const peak = Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(report)?.[1]);
	const samples = new Float32Array(raw);
	const { from, to, loudest } = heardIn(samples, 46);
	if (
		!full ||
		code ||
		from < 0 ||
		to <= from ||
		!Number.isFinite(loud + peak) ||
		loud < -60
	)
		throw Error("録音を確認してください。" + view);
	const offset = Math.max(0, from - 0.05);
	const seconds = Number((Math.min(full, to + 0.09) - offset).toFixed(6));
	const gain = 10 ** (Math.min(-19.5 - loud, -4 - peak) / 20);
	const spans = phrases(samples, offset, seconds, 10 ** ((loudest - 28) / 20));
	if (!spans.length) throw Error("発声区間なし " + view);
	rows.push({
		view,
		url: { $asset: `./voices/${key}.mp3` },
		offset: Number(offset.toFixed(4)),
		seconds,
		gain: Number(gain.toFixed(5)),
		phrases: spans,
	});
}
const path = join(import.meta.dir, "../../works/quantum-cat/takes.json");
await keepPart(
	path,
	"scripts/quantum-cat/cues.ts で録音から計測。phrases は再生開始からの秒。",
	{ takes: rows },
);
console.log(rows.length + " 行");
