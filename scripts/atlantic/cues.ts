/** bun scripts/atlantic/cues.ts。実際の録音から尺と音量を決める。 */
import { join } from "node:path";
import { heardIn } from "../sound/cut";
import { secondsOfMp3 } from "../sound/mp3";
import { lines, out } from "./voices";
import { keepPart } from "../film/json/keep";

async function measure({ file, id }: (typeof lines)[number]) {
	const length = secondsOfMp3(await Bun.file(file).bytes());
	const proc = Bun.spawn(
		[
			"ffmpeg",
			"-hide_banner",
			"-nostdin",
			"-i",
			file,
			"-af",
			"ebur128=peak=true:framelog=verbose,silencedetect=n=-40dB:d=0.15",
			"-ar",
			"24000",
			"-ac",
			"1",
			"-f",
			"f32le",
			"-",
		],
		{ stderr: "pipe", stdout: "pipe" },
	);
	const [raw, log, code] = await Promise.all([
		new Response(proc.stdout).arrayBuffer(),
		new Response(proc.stderr).text(),
		proc.exited,
	]);
	const level = Number(/I:\s+(-?[\d.]+) LUFS/.exec(log)?.[1]);
	const peak = Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(log)?.[1]);
	const { from, to } = heardIn(new Float32Array(raw), 48);
	if (
		code ||
		!length ||
		!Number.isFinite(level + peak) ||
		level < -55 ||
		from < 0 ||
		from >= to ||
		Math.abs(raw.byteLength / 96000 - length) > 0.001
	)
		throw new Error("声を確認してください " + id);
	// 子音の立ち上がりと余韻を残す。声量をそろえ、最も強い音にも余裕を取る。
	const offset = Number(Math.max(0, from - 0.08).toFixed(3));
	const seconds =
		Math.floor((Math.min(length, to + 0.12) - offset) * 48000) / 48000;
	const gain = Number(
		(10 ** (Math.min(-19 - level, -4 - peak) / 20)).toFixed(4),
	);
	const rests = [
		...log.matchAll(/silence_end: ([\d.]+) \| silence_duration: ([\d.]+)/g),
	].map(
		([, b, len]) =>
			(Number(b) - Number(len) - offset).toFixed(2) +
			"–" +
			(Number(b) - offset).toFixed(2),
	);
	console.log(id, seconds.toFixed(3), level, peak, gain, rests.join(" "));
	return { offset, seconds, gain };
}
const rows = [];
// 長編は収録済みの行から順に測れる。録り直した行と測定方法が変わったときだけ測り直す。
const follow = process.argv.includes("--follow");
const version = Bun.hash(await Bun.file(import.meta.path).bytes());
for (const line of lines) {
	const source = Bun.file(line.file);
	const limit = Date.now() + 300_000;
	while (follow && !(await source.exists()) && Date.now() < limit)
		await Bun.sleep(3000);
	const cache = Bun.file(
		join(
			out,
			"levels",
			version + "-" + Bun.hash(await source.bytes()) + ".json",
		),
	);
	const result: Awaited<ReturnType<typeof measure>> = (await cache.exists())
		? await cache.json()
		: await measure(line);
	const { offset, seconds, gain } = result;
	if (
		!Number.isFinite(offset + seconds + gain) ||
		seconds <= 0 ||
		offset < 0 ||
		gain <= 0
	)
		throw Error(line.id);
	if (!(await cache.exists())) await Bun.write(cache, JSON.stringify(result));
	rows.push({
		id: line.id,
		url: { $asset: `./voices/${line.key}.mp3` },
		offset,
		seconds,
		gain,
	});
}
const dest = join(import.meta.dir, "../../works/atlantic/takes.json");
await keepPart(dest, "scripts/atlantic/cues.ts が収録後に測って書く。", {
	takes: rows,
});
