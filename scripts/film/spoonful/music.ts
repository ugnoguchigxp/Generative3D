/**
 * bun scripts/film/spoonful/music.ts <csound-studio> [曲か効果音の名前…]
 * 曲を、声を測ったあとの長さで作る。長さの合っている曲と、もうある効果音は、作り直さない。名前を渡すと、その音を作り直す。
 */
import { join, resolve } from "node:path";
import { secondsOfMp3 } from "../../sound/mp3";
import { readPart } from "../json/source";
import type { Sound } from "./parts";

const { made, pieces } = await readPart<Sound>("works/spoonful/sound.json");

const [folder, ...only] = process.argv.slice(2);
if (!folder) throw new Error("Csound Studioの場所を指定してください");
const { known, make, music } = await import(resolve(folder, "src/book.ts"));
const work = join(import.meta.dir, "../../../works/spoonful");

/** 曲は四小節より短くならず、短い所に合わせると速くなる。ふつうの速さで長めに作り、mix.ts が途中で消す。 */
function long(of: string, seconds: number) {
	const piece = music[of] as { bpm: number; beats: number } | undefined;
	if (!piece) return seconds;
	const bars = (n: number) => 2.6 + (n * piece.beats * 60) / piece.bpm;
	return seconds < bars(4) ? bars(8) : seconds;
}

/** もうある曲が、いまの長さに合っているか。 */
async function fits(file: string, of: string, seconds: number) {
	const own = Bun.file(file);
	if (!(await own.exists())) return false;
	const now = secondsOfMp3(await own.bytes()) ?? 0;
	return known(of).kind === "合図" || Math.abs(now - seconds) < 0.12;
}

type Job = { of: string; wish: object; file: string };
const jobs: Job[] = [];
for (const { name, of, key = 0, from, to } of pieces) {
	const seconds = Number(long(of, to - from).toFixed(2));
	const file = join(work, "music", `${name}.mp3`);
	if (only.length ? !only.includes(name) : await fits(file, of, seconds))
		continue;
	jobs.push({ of, wish: { seconds, key }, file });
}
for (const [name, [of, seconds, key = 0]] of Object.entries(made) as [
	string,
	readonly [string, number, number?],
][]) {
	const file = join(work, "fx", `${name}.mp3`);
	if (only.includes(name) || (!only.length && !(await Bun.file(file).exists())))
		jobs.push({ of, wish: { seconds, ...(key && { key }) }, file });
}
const all = jobs.length;
async function worker() {
	for (let job = jobs.shift(); job; job = jobs.shift()) {
		const { seconds, ...rest } = job.wish as { seconds?: number };
		// 決まった長さの合図は、長さを渡さずに作る。
		const signs = known(job.of).kind === "合図";
		await make(job.of, signs ? rest : { seconds, ...rest }, job.file);
	}
}
await Promise.all([worker(), worker(), worker()]);
console.log(`${all}個`);
