/** bun scripts/film/hayabusa/music.ts <csound-studio> */
import { join, resolve } from "node:path";
import { mkdir } from "node:fs/promises";
import { work } from "./voices";
import { secondsOfMp3 } from "../../sound/mp3";
import { readPart } from "../json/source";
import type { Timing } from "./parts";

const { at, cue, duration } = await readPart<Timing>(
	"works/hayabusa/timing.json",
);

export const score: [string, string, number, number][] = [
	["orbit", "moonlight", 0, at("1-9")],
	["stop", "falling-behind", at("2-3"), at("2-12")],
	["inside", "searching", at("3-3"), at("3-10")],
	["pair", "one-by-one", at("4-1"), at("4-10")],
	["guess", "question", at("5-1"), cue("5-4").stop],
	["answer", "setting-marks", at("5-6"), at("6-2")],
	["wire", "thinking", at("6-3"), cue("6-7").stop],
	["spare", "standing", at("7-1"), at("7-10")],
	["wait", "countdown", at("8-1"), cue("8-7").stop],
	["power", "in-step", at("8-8"), at("9-2")],
	["days", "climbing", at("9-4"), at("10-1")],
	["separate", "evening-flight", at("10-2"), at("11-1")],
	["sky", "in-the-dark", at("11-2"), cue("11-5").stop],
	["find", "arriving", at("12-2"), at("12-8")],
	["home", "moon-home", at("12-10"), duration - 10],
];
export const effects: [string, string, number][] = [
	["wind", "wind", 24],
	["beacon", "heart-monitor", 2.8],
	["switch", "relay-clicks", 0.32],
	["coin", "coin-drop", 2.2],
	["launch", "rocket", 6],
	["pass", "whoosh", 1.4],
];
if (import.meta.main) {
	const studio = process.argv[2];
	if (!studio) throw Error("Csound Studio の場所を指定してください");
	const { make } = await import(resolve(studio, "src/book.ts"));
	for (const kind of ["music", "fx"])
		await mkdir(join(work, kind), { recursive: true });
	async function record(path: string, of: string, seconds: number) {
		const file = join(work, path + ".mp3");
		if (
			(await Bun.file(file).exists()) &&
			(secondsOfMp3(await Bun.file(file).bytes()) ?? 0) >= seconds - 0.06
		)
			return;
		await make(of, { seconds }, file);
	}
	for (const [name, of, seconds] of effects)
		await record("fx/" + name, of, seconds);
	for (const [name, of, start, end] of score)
		await record("music/" + name, of, Math.ceil((end - start) * 1.15 + 3));
}
