/** bun scripts/film/name-tags/music.ts <csound-studio> */
import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { secondsOfMp3 } from "../../sound/mp3";
import { work } from "./voices";
import { readPart } from "../json/source";
import type { CutsB, CutsF, CutsG, Timing } from "./parts";

const { TOPS } = await readPart<CutsB>("works/name-tags/cuts-b.json");
const { LIFTS } = await readPart<CutsF>("works/name-tags/cuts-f.json");
const { G13, WRITES7 } = await readPart<CutsG>("works/name-tags/cuts-g.json");
const { duration, off, on, spoken } = await readPart<Timing>(
	"works/name-tags/timing.json",
);

/** 曲の名前、元の曲、始まり、終わり。箱を開ける所、見る人が選ぶ間、割れる音、雨だけの所は、曲を止める。 */
export const score: [string, string, number, number][] = [
	["title", "question", 0, 5.7],
	["behind", "tiptoe", on("1-1") - 0.7, off("1-2") + 0.2],
	["what-name", "question", on("1-4") - 0.4, off("1-5") + 0.5],
	["long-ago", "question", on("1-7") - 0.5, off("1-8") + 0.3],
	["athens", "sea-town", on("2-1") - 1.6, off("2-3") + 0.4],
	["oracle", "inquiry", on("2-4") - 0.7, off("2-5") + 0.7],
	["goes", "one-by-one", TOPS - 0.4, off("2-8") + 0.8],
	["knows-not", "thinking", on("2-9") - 0.3, off("2-11") + 0.5],
	["untied", "thinking", on("2-13") - 0.4, off("2-14") + 0.2],
	["trial", "lonely-cello", on("2-15") - 0.3, off("2-15") + 1.4],
	["liking", "two-jars", on("3-1") - 0.6, off("3-2") + 0.2],
	["bread", "someones-guitar", on("3-3") - 2, off("3-5") + 0.4],
	["liked", "settled", on("3-7") + 0.2, off("3-9") + 0.8],
	["umbrella", "moonlight", on("4-2") - 0.4, off("4-3") + 0.4],
	["first", "evening-lesson", on("4-5") - 0.3, off("4-8") + 1.3],
	["sun-and-rain", "arriving", on("4-11") - 0.3, off("4-14") + 0.6],
	["opposite", "inquiry", on("4-15") - 0.3, off("4-16") + 0.8],
	["story", "noon-light", on("5-2") - 1.1, off("5-3") + 1.2],
	["flies", "evening-flight", on("5-5") - 0.3, off("5-7") + 1.1],
	["sent-out", "one-jar", on("5-8") - 0.6, off("5-10") + 2],
	["curtain", "tiptoe", on("6-1") - 0.8, LIFTS - 0.2],
	["three-rules", "setting-marks", on("6-3") + 0.4, off("6-5") + 0.8],
	["no-one-put", "inquiry", on("6-8") - 0.2, off("6-12") + 0.4],
	["changed", "same-pattern", on("6-14") - 0.2, off("6-18") + 0.5],
	["people", "searching", on("7-1") - 0.3, off("7-4") + 0.1],
	["ninety-two", "thinking", on("7-6") - 0.3, off("7-7") + 1.4],
	["same-as-bird", "evening-flight", on("7-8") - 0.5, off("7-12") + 0.6],
	["handed", "evening-lesson", on("7-16") - 1.4, WRITES7 + 1.6],
	["goes-out", "settled", G13 + 0.2, on("7-18") - 0.6],
	["last", "question", spoken + 2.4, duration - 1],
];
const effects: [string, string, number][] = [
	["snap", "cracker-snaps", 0],
	["slip", "board-hung", 0.4],
	["card", "card-in-box", 0],
	["lid", "lids-close", 0],
	["whoosh", "whoosh", 0],
	["rain", "rain", 40],
	["drop", "one-drop", 0],
	["thunder", "thunder", 5],
	["step", "step-stone", 0],
	["stones", "stone-squeeze", 0],
	["bird", "birdsong", 0],
	["wind", "wind", 30],
	["arm", "robot-arm", 3],
	["wheels", "wooden-works", 5],
	["knob", "knob-turns", 0],
	["mark", "mark-seen", 1.4],
	["fits", "fits-in", 0],
];
if (import.meta.main) {
	const studio = process.argv[2];
	if (!studio) throw Error("Csound Studio の場所を指定してください");
	const { known, make } = await import(resolve(studio, "src/book.ts"));
	for (const kind of ["music", "fx"])
		await mkdir(join(work, kind), { recursive: true });
	// 曲は、ちょうどその長さで閉じるように作る。尺が変わった曲だけ、作り直す。
	async function record(path: string, of: string, seconds: number) {
		const file = Bun.file(join(work, `${path}.mp3`));
		const now = (await file.exists())
			? (secondsOfMp3(await file.bytes()) ?? 0)
			: 0;
		if (now >= seconds - 0.02 && now < seconds + 0.3) return;
		await make(of, { seconds: seconds + 0.1 }, join(work, `${path}.mp3`));
	}
	const all = [
		...effects.map(
			([name, of, seconds]) =>
				[`fx/${name}`, of, seconds || known(of).seconds] as const,
		),
		...score.map(
			([name, of, from, to]) => [`music/${name}`, of, to - from] as const,
		),
	];
	const next = all.values();
	await Promise.all(
		Array.from({ length: 3 }, async () => {
			for (const [path, of, seconds] of next) await record(path, of, seconds);
		}),
	);
}
