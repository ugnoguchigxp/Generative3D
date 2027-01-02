/** Measures what was recorded: from where to where each line is heard, how loud it is, and where it pauses. */
import { join } from "node:path";
import { heardIn } from "../../sound/cut";
import { secondsOfMp3 } from "../../sound/mp3";
import { lines, work } from "./voices";
import { keepPart } from "../json/keep";

const RATE = 24000;
async function measured({ file, id, key }: (typeof lines)[number]) {
	const full = secondsOfMp3(await Bun.file(file).bytes());
	if (!full) throw new Error(`録音を読めません ${id}`);
	const child = Bun.spawn(
		[
			"ffmpeg",
			"-hide_banner",
			"-nostdin",
			"-i",
			file,
			"-af",
			"ebur128=peak=true:framelog=verbose",
			"-ar",
			String(RATE),
			"-ac",
			"1",
			"-f",
			"f32le",
			"-",
		],
		{ stdout: "pipe", stderr: "pipe" },
	);
	const [raw, told, status] = await Promise.all([
		new Response(child.stdout).arrayBuffer(),
		new Response(child.stderr).text(),
		child.exited,
	]);
	const loud = Number(/I:\s+(-?[\d.]+) LUFS/.exec(told)?.[1]);
	const peak = Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(told)?.[1]);
	const pcm = new Float32Array(raw);
	const { from, to, loudest } = heardIn(pcm, 46);
	if (
		status ||
		!Number.isFinite(peak + loud) ||
		from < 0 ||
		to <= from ||
		loud < -60
	)
		throw new Error(`録音に声がありません ${id}`);
	const offset = Math.max(0, Math.floor((from - 0.07) * 1000) / 1000);
	const seconds = Math.min(to + 0.12, full) - offset;
	const gain = 10 ** (Math.min(-19.5 - loud, -4 - peak) / 20);
	const rests: number[] = [];
	const step = RATE / 100;
	let quiet = 0;
	for (let i = 0; i + step < pcm.length; i += step) {
		let sum = 0;
		for (let j = i; j < i + step; j++) sum += pcm[j]! ** 2;
		if (sum / step < 10 ** ((loudest - 30) / 10)) {
			quiet += 0.01;
			continue;
		}
		const now = i / RATE;
		if (quiet >= 0.136 && now - quiet > from + 0.16 && now < to - 0.16)
			rests.push(+(now - quiet * 0.33 - offset).toFixed(2));
		quiet = 0;
	}
	return {
		id,
		url: { $asset: `./voices/${key}.mp3` },
		offset: Number(offset.toFixed(3)),
		seconds: Number(seconds.toFixed(6)),
		gain: Number(gain.toFixed(5)),
		rests,
	};
}
const rows: Awaited<ReturnType<typeof measured>>[] = [];
for (let i = 0; i < lines.length; i += 6)
	rows.push(...(await Promise.all(lines.slice(i, i + 6).map(measured))));
const dest = join(work, "takes.json");
await keepPart(
	dest,
	"What was recorded, as scripts/film/current-of-light/cues.ts has measured it.",
	{ takes: rows },
);
