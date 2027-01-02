/** bun scripts/film/ibn-al-nafis/music.ts <csound-studio> */
import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { secondsOfMp3 } from "../../sound/mp3";
import { work } from "./voices";
import { readPart } from "../json/source";
import type { CutsA, CutsE, CutsF, CutsH, CutsI, Timing } from "./parts";

const { A1 } = await readPart<CutsA>("works/ibn-al-nafis/cuts-a.json");
const { GO, TOSSED } = await readPart<CutsE>("works/ibn-al-nafis/cuts-e.json");
const { STUCK } = await readPart<CutsF>("works/ibn-al-nafis/cuts-f.json");
const { SHARP } = await readPart<CutsH>("works/ibn-al-nafis/cuts-h.json");
const { READ, STUCK: LABELLED } = await readPart<CutsI>(
	"works/ibn-al-nafis/cuts-i.json",
);
const { duration, off, on, spoken } = await readPart<Timing>(
	"works/ibn-al-nafis/timing.json",
);

/** 曲の名前、元の曲、始まり、終わり。問いのあとの考える間、心臓の実験、ピントが合う所の前後は、曲を止める。 */
export const score: [string, string, number, number][] = [
	["title", "blue-tiles", 0, A1 + 1],
	["wall", "blue-tiles", on("1-7") - 0.8, off("1-11") + 0.9],
	["another-wall", "question", on("1-13") - 0.6, on("2-1") - 1.6],
	["rooms", "inquiry", on("2-3") - 0.5, off("2-8") + 1.4],
	["galen", "searching", on("3-1") - 0.7, on("3-5") - 1.6],
	["dark", "in-the-dark", on("3-5") - 1.2, off("3-6") + 0.5],
	["tunnel", "thinking", on("3-8") - 0.6, off("3-11") + 0.5],
	["slips", "setting-marks", on("3-12") - 0.6, off("3-13") + 0.9],
	["own-head", "blue-tiles", on("4-1") - 0.8, off("4-7") + 0.9],
	["let-go", "climbing", on("4-9") - 0.7, off("4-10") + 1.6],
	["pipes", "one-by-one", on("5-1") - 0.6, on("5-5") + 3],
	["trace", "arriving", GO - 0.3, off("5-7") + 1.2],
	["written-voice-timing", "noon-light", on("5-8") - 0.7, TOSSED - 0.2],
	["gap", "tiptoe", on("6-2") - 0.4, off("6-3") + 0.3],
	["leapt", "inquiry", on("6-4") - 0.3, on("6-5") - 1.4],
	["page", "moonlight", on("6-5") - 1, STUCK - 0.8],
	["how", "setting-marks", on("6-8") - 0.7, off("6-10") + 0.3],
	["harvey", "lute-dance", on("7-1") - 0.9, off("7-6") + 0.8],
	["again", "at-work", on("7-14") - 0.5, off("7-15") + 0.4],
	["through", "lute-dance", on("7-18") - 0.5, off("7-18") + 0.8],
	["unseen", "thinking", on("7-19") - 0.4, off("7-20") + 1.4],
	["frogs-voice-timing", "evening-lesson", on("8-1") - 0.8, off("8-5") + 1],
	["vanish", "inquiry", on("8-6") - 0.6, off("8-7") + 0.6],
	["believed-voice-timing", "searching", on("8-8") - 0.5, off("8-10") + 1],
	["better-lens", "climbing", on("8-11") - 0.6, SHARP - 0.1],
	["net", "one-drop-spreads", on("8-14") - 0.7, off("8-15") + 1.2],
	["copied", "moonlight", on("9-1") - 0.7, off("9-1") + 0.7],
	["berlin", "searching", on("9-2") - 0.6, off("9-3") + 0.5],
	["same-line", "noon-light", READ, LABELLED - 0.6],
	["bottom", "in-the-dark", on("10-1") - 1, on("10-3") - 0.4],
	["most-people", "inquiry", on("10-4") - 0.4, off("10-5") + 0.7],
	["blood", "never-breaks-off", on("10-6") - 0.6, on("10-8") - 1],
	["two-slips", "setting-marks", on("10-8") - 0.7, off("10-9") + 0.7],
	["last", "moon-home", spoken + 1.2, duration - 1],
];
const effects: [string, string, number][] = [
	["pulse", "heartbeat", 5],
	["clack", "board-hung", 0.4],
	["pour", "poured", 2],
	["stream", "stream", 20],
	["mark", "mark-seen", 1.4],
	["fits", "fits-in", 0],
	["night", "crickets", 30],
	["fridge", "bottle-set", 0.6],
	["hum", "hum", 12],
	["whoosh", "whoosh", 0],
	["taut", "thread-taut", 0],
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
