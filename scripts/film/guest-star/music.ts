/** bun scripts/film/guest-star/music.ts <csound-studio> */
import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { secondsOfMp3 } from "../../sound/mp3";
import { work } from "./voices";
import { readPart } from "../json/source";
import type { CutsA, CutsB, CutsC, CutsE, Timing } from "./parts";

const { SUN } = await readPart<CutsA>("works/guest-star/cuts-a.json");
const { SHUT } = await readPart<CutsB>("works/guest-star/cuts-b.json");
const { STUCK_IN } = await readPart<CutsC>("works/guest-star/cuts-c.json");
const { BACK, REACHED } = await readPart<CutsE>("works/guest-star/cuts-e.json");
const { duration, off, on, spoken } = await readPart<Timing>(
	"works/guest-star/timing.json",
);

/**
 * 曲の名前、元の曲、始まり、終わり。見る人に考えてもらう間、二度の「いますね」、1138年で止まった後、四枚の札、
 * 電波の音だけの所では、曲を止める。
 */
export const score: [string, string, number, number][] = [
	["title", "moonlight", 0, SUN - 0.4],
	["guest", "question", on("1-4") - 0.6, off("1-6") + 1.3],
	["watch", "thinking", on("2-1") - 2.2, on("2-2") + 5],
	["records", "setting-marks", on("2-3") - 0.3, off("2-5") + 1],
	["fading", "lonely-cello", on("2-6") - 1.6, on("2-7") - 2.2],
	["omen", "evening-lesson", on("3-1") - 0.9, off("3-3") + 0.9],
	["two-boxes", "inquiry", on("3-4") - 0.4, on("3-5") - 0.4],
	["gone", "scattered", on("3-7") - 2.7, SHUT + 2.4],
	["telescope", "moonlight", on("4-1") - 3.2, off("4-2") + 0.8],
	["spreads", "searching", on("4-4") - 0.1, off("4-5") + 0.4],
	["kept", "setting-marks", on("4-7") - 0.6, STUCK_IN - 0.4],
	["opposite", "question", on("5-1") - 0.4, off("5-3") + 0.7],
	["unread", "inquiry", on("5-4") - 0.4, on("5-5") - 0.5],
	["asking", "evening-lesson", on("5-6") - 1.6, on("5-7") - 3.2],
	["far", "thinking", on("5-9") - 0.4, off("5-9") + 4],
	["fits", "noon-light", on("5-12") - 0.2, off("5-12") + 0.5],
	["across-voice-timing", "arriving", on("5-13") - 0.9, on("6-1") - 1.5],
	["two-clues", "searching", on("6-1") - 1.1, off("6-1") + 0.4],
	["again", "setting-marks", on("6-3") - 0.2, BACK - 0.7],
	["differ", "scattered", on("6-5") - 0.3, off("6-5") + 2.4],
	["steps", "inquiry", on("6-8") - 1, off("6-8") + 0.5],
	["reached", "noon-light", REACHED + 0.7, off("6-10") + 0.7],
	["printed", "evening-lesson", on("6-11") - 4.1, off("6-11") + 1],
	["inside", "moonlight", on("6-12") - 1, off("6-13") + 0.2],
	["torn", "climbing", on("6-18") - 0.3, off("6-18") + 1.6],
	["told", "settled", on("6-19") - 0.1, off("6-21") + 0.5],
	["years", "homecoming", on("6-22") - 0.4, off("6-22") + 1.1],
	["matches", "same-pattern", on("7-1") - 0.4, off("7-1") + 1.1],
	["one-left", "searching", on("7-2") - 0.7, off("7-3") + 0.7],
	["here", "moon-home", on("7-5") - 0.7, off("7-6") + 1.6],
	["before", "arriving", on("7-7") - 3.2, off("7-8") + 1.6],
	["handed-on", "blue-tiles", on("7-10") - 3.6, spoken + 0.3],
	["last", "noon-light", spoken + 3.4, duration - 0.5],
];
const effects: [string, string, number][] = [
	["wind", "wind", 30],
	["birds", "birdsong", 3.4],
	["door", "door", 1.1],
	["sea", "sea-waves", 30],
	["brush", "brush-writes", 1.9],
	["drop", "card-in-box", 0.6],
	["drop-deep", "card-in-box-deep", 0.9],
	["lids", "lids-close", 0.7],
	["beat", "pulsar-beat", 0.12],
	["click", "relay-clicks", 0.3],
	["step", "gear-tick", 0.4],
	["mark", "mark-seen", 1.4],
	["burst", "dark-boom", 5],
];
if (import.meta.main) {
	const studio = process.argv[2];
	if (!studio) throw Error("Csound Studio の場所を指定してください");
	const { make } = await import(resolve(studio, "src/book.ts"));
	for (const kind of ["music", "fx"])
		await mkdir(join(work, kind), { recursive: true });
	// 曲は、ちょうどその長さで閉じるように作る。尺が変わった曲だけ、作り直す。
	async function record(path: string, of: string, seconds: number) {
		const file = Bun.file(join(work, `${path}.mp3`));
		const now = (await file.exists())
			? (secondsOfMp3(await file.bytes()) ?? 0)
			: 0;
		if (now >= seconds + 0.03 && now < seconds + 0.4) return;
		await make(of, { seconds: seconds + 0.1 }, join(work, `${path}.mp3`));
	}
	const all = [
		...effects.map(
			([name, of, seconds]) => [`fx/${name}`, of, seconds] as const,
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
