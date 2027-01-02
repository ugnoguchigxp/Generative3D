/**
 * bun scripts/film/carry-the-one/music.ts <csound-studio> [曲か効果音の名前…]
 * 曲を、声を測ったあとの長さで作る。効果音は、まだ無い物だけを作る。名前を渡すと、その音を作り直す。
 */
import { join, resolve } from "node:path";
import { readPart } from "../json/source";
import type { Sound } from "./parts";

const { made, pieces } = await readPart<Sound>(
	"works/carry-the-one/sound.json",
);

const [folder, ...only] = process.argv.slice(2);
if (!folder) throw new Error("Csound Studioの場所を指定してください");
const { make } = await import(resolve(folder, "src/book.ts"));
const work = join(import.meta.dir, "../../../works/carry-the-one");
const wanted = (name: string) => !only.length || only.includes(name);

type Job = { name: string; of: string; wish: object; file: string };
const jobs: Job[] = pieces
	.filter(({ name }) => wanted(name))
	.map(({ name, of, key = 0, from, to }) => ({
		name,
		of,
		wish: { seconds: Number((to - from).toFixed(2)), key },
		file: join(work, "music", `${name}.mp3`),
	}));
for (const [name, [of, seconds, key = 0]] of Object.entries(made) as [
	string,
	readonly [string, number, number?],
][]) {
	const file = join(work, "fx", `${name}.mp3`);
	if (only.includes(name) || (!only.length && !(await Bun.file(file).exists())))
		jobs.push({ name, of, wish: { seconds, ...(key && { key }) }, file });
}
/** 決まった長さの合図は、長さを渡さずに作る。 */
const fixed = new Set(["carries-over", "rule-song", "tone", "fits-in"]);
async function worker() {
	for (let job = jobs.shift(); job; job = jobs.shift()) {
		const { seconds, ...rest } = job.wish as { seconds?: number };
		await make(
			job.of,
			fixed.has(job.of) ? rest : { seconds, ...rest },
			job.file,
		);
		console.log(job.name);
	}
}
await Promise.all([worker(), worker(), worker()]);
