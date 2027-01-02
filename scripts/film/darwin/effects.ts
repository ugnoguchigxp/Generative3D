/** The sounds of the film: most by Csound Studio, and from the tales' own recordings what it has none of (birds, paper, bark, feet). */
import { mkdir, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { cut } from "../../sound/cut";
import { around, once } from "../../sound/kinds";
import { out, work } from "./voices";

const [studio] = process.argv.slice(2);
if (!studio) throw new Error("Csound Studio の場所を指定してください");
const { effect } = await import(resolve(studio, "src/run.ts"));
const { finished } = await import(resolve(studio, "src/finish.ts"));
const folder = join(work, "fx");
await mkdir(folder, { recursive: true });
await mkdir(out, { recursive: true });

/** Its name here, its name there, how long, how loud (all along, or at its peak), and what chance makes of it. */
const made: [
	string,
	string,
	number,
	{ all: number } | { peak: number },
	number,
][] = [
	["shore", "sea-waves", 30, { all: -42 }, 2],
	["rain", "rain", 30, { all: -37 }, 1],
	["hiss", "steam-valve", 1.4, { peak: -13 }, 1],
	["thud", "boulder", 1.8, { peak: -9 }, 1],
	["knock", "wooden-steps", 0.9, { peak: -13 }, 1],
	["tap", "rod-falls", 0.5, { peak: -11 }, 1],
	["whoosh", "whoosh", 1.6, { peak: -20 }, 1],
	["drop", "one-drop", 1.4, { peak: -15 }, 1],
	["down", "clay-set", 0.6, { peak: -15 }, 1],
	["sprinkle", "snow-falls", 2.4, { peak: -20 }, 1],
];
/** From the recordings of the tales: whose, which, seconds of it (none: it goes on), and how loud. (`room`, `page`, `letter`, `scratch` and `glass` in the folder are originals: the takes they came from are gone.) */
const kept: [string, string, number, number][] = [
	["wood", "eight-barrels/hill-1", 0, -43],
	["creak", "eight-barrels/cork-1", 1.6, -31],
	["bark", "circle-and-cross/cut-1", 0.8, -23],
	["cup", "circle-and-cross/cup-1", 0.6, -27],
	["book", "circle-and-cross/book-1", 0.6, -26],
	["grass", "eight-barrels/step-earth-1", 0.4, -32],
	["step", "clever-hans/step-wood-1", 0.4, -31],
];
await Promise.all([
	...made.map(async ([name, of, seconds, loud, take]) => {
		const wav = join(out, `fx-${name}.wav`);
		try {
			await effect(of, seconds, take, wav);
			const it = await finished(wav, join(folder, `${name}.mp3`), {
				seconds,
				loud,
				ends: "all" in loud ? 0.02 : seconds / 4,
			});
			console.log(name, it.seconds, it.loud, it.peak);
		} finally {
			await rm(wav, { force: true });
		}
	}),
	...kept.map(async ([name, path, seconds, loud]) => {
		const it = await cut(
			join(import.meta.dir, "../../play/tales", `${path}.mp3`),
			seconds ? once(name, path, seconds, loud) : around(name, path, loud),
			join(folder, `${name}.mp3`),
		);
		console.log(name, it.seconds);
	}),
]);
