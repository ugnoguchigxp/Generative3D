/** bun scripts/film/not-one-step/music.ts <csound-studio> */
import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { secondsOfMp3 } from "../../sound/mp3";
import { work } from "./voices";
import { readPart } from "../json/source";
import type { Times, Timing } from "./parts";

const { off, on, POSTER } = await readPart<Timing>(
	"works/not-one-step/timing.json",
);
const T = await readPart<Times>("works/not-one-step/times.json");

/** 曲の名前、元の曲、始まり、終わり、終わりの消え方。
 * 石の中、「わたしの、こと？」、図の前で考える間、みんながこちらを見る間、「わたしだ」、くぼみの波では、曲を鳴らさない。 */
export const score: [string, string, number, number, number?][] = [
	["title", "sea-town", 0, POSTER - 0.1],
	["alone", "lonely-cello", on("1-5") - 0.6, T.VIEW + 0.6],
	["far", "evening-flight", T.VIEW + 0.2, T.GUST + 0.3],
	["left", "lonely-cello", T.FAR + 0.2, off("1-13") + 1],
	["shallow", "sea-town", T.SEA + 0.3, T.STORM + 0.4],
	["ash", "in-the-dark", T.ISLE, T.DARK + 1.2],
	["years", "one-by-one", T.YEARS, T.RIDER + 1],
	["climb", "searching", T.RIDER + 1.2, T.TOUCH - 0.4],
	["stones", "inquiry", T.MATES + 0.3, on("3-7") - 0.4],
	["leave", "lonely-cello", T.LEAVE, off("3-8") + 0.8],
	["today", "blue-tiles", T.TODAY + 0.2, T.PINCH + 0.4],
	["grains", "setting-marks", T.PINCH + 0.8, T.BOOK + 0.6],
	["hatted", "moonlight", on("4-5") - 0.3, T.SECOND + 0.8],
	["asks", "question", on("4-9") - 0.2, T.RIVER + 0.8],
	["mud", "searching", T.FIGURE + 0.2, off("4-13") + 0.1],
	["filled", "settled", T.FILL, off("4-15") + 0.3],
	// 終わりの曲のつもりで鳴りはじめ、「おわり」の「お」で、とぎれる。
	["false-end", "homecoming", off("4-15") + 0.1, T.AGAIN, 0.03],
	["line", "tiptoe", T.LINE, T.BROW + 0.3],
	["undo", "final-approach", T.UNDO, T.ARRIVED + 0.3],
	["ice", "climbing", off("5-8") + 0.5, T.MELTED],
	["rises", "standing", T.ARROWS, T.COVERED - 0.4],
	["moved", "moon-home", on("6-9") - 0.2, T.BAG + 0.6],
	["slowly", "lonely-cello", T.HEIGHT + 0.2, off("6-13") + 0.8],
	["draws", "evening-lesson", T.DRAW + 0.2, T.TOUCHED + 0.4],
	["both", "moonlight", T.LOOKS + 0.4, off("7-3") + 1.8],
	["upstream", "arriving", T.FLY - 0.2, on("8-4") - 0.5],
	["from-sea", "moon-home", on("8-5") - 0.2, off("8-6") + 0.6],
	["east", "never-breaks-off", T.RILL + 0.2, on("8-11") - 0.7],
];
export const effects: [string, string, number, { key?: number }?][] = [
	["wind", "wind", 60],
	["waves", "sea-waves", 60],
	["rain", "rain", 40],
	["stream", "stream", 40],
	["pebbles", "pebbles", 24],
	["thud", "dark-boom", 5],
	["squeeze", "stone-squeeze", 1.7],
	["scrape", "stone-scrape", 0.5],
	["lap", "small-lap", 1.2],
	["drop", "one-drop", 1.4],
	["drips", "drips", 3],
	["sand", "grains-pour", 4],
	["thunder", "thunder", 5],
	["whoosh", "whoosh", 1.6],
	["birds", "birdsong", 3.4],
	["step", "step-stone", 0.5],
	["snow", "step-carpet", 0.4],
	["set", "clay-set", 0.6],
	["seen", "mark-seen", 1.4],
	["now", "back-to-now", 3.4],
	["beep", "tone", 1.4, { key: 12 }],
];
if (import.meta.main) {
	const studio = process.argv[2];
	if (!studio) throw Error("Csound Studio の場所を指定してください");
	const { make } = await import(resolve(studio, "src/book.ts"));
	for (const kind of ["music", "fx"])
		await mkdir(join(work, kind), { recursive: true });
	async function record(path: string, of: string, seconds: number, more = {}) {
		const file = join(work, `${path}.mp3`);
		if (
			(await Bun.file(file).exists()) &&
			(secondsOfMp3(await Bun.file(file).bytes()) ?? 0) >= seconds - 0.06
		)
			return;
		await make(of, { seconds, ...more }, file);
	}
	const jobs = [
		...effects.map(
			([name, of, seconds, more]) =>
				() =>
					record(`fx/${name}`, of, seconds, more),
		),
		// 録音前の見積もりから尺が変わっても足りるよう、少し長く作る。
		...score.map(
			([name, of, start, end]) =>
				() =>
					record(`music/${name}`, of, Math.ceil((end - start) * 1.15 + 3)),
		),
	];
	// 3つずつ、並べて作る。
	await Promise.all(
		[0, 1, 2].map(async () => {
			for (let job = jobs.shift(); job; job = jobs.shift()) await job();
		}),
	);
}
