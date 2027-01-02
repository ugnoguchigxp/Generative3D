/** bun scripts/film/late-moon/music.ts <csound-studio> */
import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { secondsOfMp3 } from "../../sound/mp3";
import { work } from "./voices";
import { readPart } from "../json/source";
import type { CutsC, Timing } from "./parts";

const { ARRIVE, BRIGHT, FREED, FREEZE, START } = await readPart<CutsC>(
	"works/late-moon/cuts-c.json",
);
const { duration, off, on } = await readPart<Timing>(
	"works/late-moon/timing.json",
);

/** 曲の名前、元の曲、始まり、終わり。待つ所、玉の音を聞く所、最後の光の前は、曲を止める。 */
export const score: [string, string, number, number][] = [
	["title", "moonlight", 0, on("1-8") - 0.2],
	["clock", "setting-marks", on("2-1") - 0.5, on("2-8") - 1],
	["island", "one-by-one", on("2-8") - 0.8, off("2-11") + 0.1],
	["astray", "tiptoe", on("2-12") - 0.3, off("2-12") + 1.3],
	["table", "thinking", on("3-1") - 0.8, off("3-5") + 0.5],
	["why", "question", on("3-6") - 0.3, on("4-2") - 0.6],
	["records", "searching", on("4-2") - 0.3, on("4-6") - 1.2],
	["model", "inquiry", on("4-7") - 0.2, off("4-13") + 0.4],
	["pull", "arriving", off("4-13") + 0.8, off("5-1") + 0.4],
	["same", "same-pattern", on("5-13") - 0.2, off("5-14") - 0.6],
	["candle", "evening-lesson", on("6-1") - 0.8, on("6-5") - 0.7],
	["reason", "settled", on("6-5") - 0.4, on("6-7") - 2],
	["sum", "thinking", on("6-7") - 1.7, off("6-11") + 0.8],
	["seen", "in-step", off("7-7") + 2.3, on("8-1") - 1.2],
	["scattered", "searching", on("8-4") - 0.2, on("8-9") - 0.8],
	["two", "lonely-cello", on("8-9") - 0.5, off("8-13") + 0.4],
	["travel", "inquiry", on("8-14") - 0.4, on("9-2") - 0.3],
	["running", "final-approach", on("9-5") - 0.2, FREEZE],
	["home", "moon-home", on("9-13") - 0.4, FREED + 3],
	["last", "moonlight", ARRIVE + 3, duration - 0.3],
];
export const effects: [string, string, number][] = [
	["tick", "gear-tick", 0.4],
	["strike", "relay-clicks", 0.3],
	["knock", "bottle-set", 0.6],
	["dot", "tone", 1.4],
	["drop", "one-drop", 1.4],
	["waves", "sea-waves", 14],
	["flame", "mark-seen", 1.4],
	["night", "wind", 30],
	["ride", "cargo-plane", 14],
];
export const marks = { ARRIVE, BRIGHT, FREED, FREEZE, START };
if (import.meta.main) {
	const studio = process.argv[2];
	if (!studio) throw Error("Csound Studio の場所を指定してください");
	const { make } = await import(resolve(studio, "src/book.ts"));
	for (const kind of ["music", "fx"])
		await mkdir(join(work, kind), { recursive: true });
	async function record(path: string, of: string, seconds: number) {
		const file = join(work, `${path}.mp3`);
		if (
			(await Bun.file(file).exists()) &&
			(secondsOfMp3(await Bun.file(file).bytes()) ?? 0) >= seconds - 0.06
		)
			return;
		await make(of, { seconds }, file);
	}
	for (const [name, of, seconds] of effects)
		await record(`fx/${name}`, of, seconds);
	// 録音前の見積もりから尺が変わっても足りるよう、少し長く作る。
	for (const [name, of, start, end] of score)
		await record(`music/${name}`, of, Math.ceil((end - start) * 1.15 + 3));
}
