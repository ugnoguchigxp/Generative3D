/** bun scripts/film/ulugh-beg/music.ts <csound-studio> */
import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { secondsOfMp3 } from "../../sound/mp3";
import { work } from "./voices";
import { readPart } from "../json/source";
import type { CutsA, CutsD, CutsG, CutsH, CutsI, Timing } from "./parts";

const { BLOWS } = await readPart<CutsA>("works/ulugh-beg/cuts-a.json");
const { FELL, LET } = await readPart<CutsD>("works/ulugh-beg/cuts-d.json");
const { NOONAT } = await readPart<CutsG>("works/ulugh-beg/cuts-g.json");
const { AFTER, RUN } = await readPart<CutsH>("works/ulugh-beg/cuts-h.json");
const { CLINK, GLIDE, GONG } = await readPart<CutsI>(
	"works/ulugh-beg/cuts-i.json",
);
const { off, on, spoken } = await readPart<Timing>(
	"works/ulugh-beg/timing.json",
);

/** 曲の名前、元の曲、始まり、終わり。輪をこわす前後、問いのあと、正午を待つ間、石に当たる音の前後は、曲を止める。 */
export const score: [string, string, number, number][] = [
	["title", "blue-tiles", 0, BLOWS[0] - 1.7],
	["why", "question", on("1-6") - 0.8, on("2-1") - 1.8],
	["letter", "moonlight", on("2-1") - 1.5, on("2-5") - 1.2],
	["stranger", "tiptoe", on("2-5") - 0.9, on("2-6") - 0.9],
	["solving", "at-work", on("2-6") - 0.6, off("2-8") + 0.7],
	["king", "evening-lesson", on("2-9") - 0.9, on("2-12") - 1.2],
	["hole", "inquiry", on("2-12") - 0.8, off("2-14") + 1.3],
	["prayer", "noon-light", off("2-14") + 1.6, off("2-16") + 1.2],
	["sky", "thinking", on("3-1") - 0.8, off("3-7") + 0.8],
	["scale", "setting-marks", on("3-8") - 0.6, on("3-14") - 0.5],
	["bigger", "climbing", on("3-14") - 0.3, off("3-15") + 0.5],
	["paper", "one-by-one", on("4-1") - 0.7, LET - 1.2],
	["thin", "searching", on("4-8") - 1, off("4-11") + 0.5],
	["stranger-again", "in-the-dark", on("4-12") - 0.6, off("4-13") + 0.4],
	["slope", "inquiry", on("4-16") - 0.3, off("4-19") + 0.6],
	["child", "blue-tiles", on("4-20") - 0.6, off("4-21") + 1.7],
	["farewell", "lonely-cello", on("4-24") - 0.6, off("4-25") + 0.3],
	["wanted", "scattered", on("4-27") - 0.3, off("4-28") + 1.2],
	["round", "question", on("5-1") - 0.7, off("5-7") + 0.3],
	["bow", "same-pattern", on("5-8") - 0.1, off("5-14") + 0.9],
	["lowered", "searching", on("5-15") - 0.3, off("5-17") + 0.6],
	["promises", "settled", on("5-18") - 0.4, off("5-19") + 1.3],
	["hill", "one-by-one", on("6-1") - 1, off("6-6") + 0.8],
	["low", "thinking", on("6-9") - 0.7, off("6-11") + 0.4],
	["down", "arriving", on("6-12") - 0.4, off("6-13") + 1.2],
	["rock", "standing", on("6-14") - 0.8, off("6-19") + 1.4],
	["across", "moonlight", on("7-3") - 0.7, off("7-4") + 0.8],
	["noon", "noon-light", off("7-6") + 0.3, off("7-10") + 1],
	["half-year", "arriving", on("7-11") - 0.5, off("7-14") + 0.9],
	["counted", "in-step", on("7-15") - 0.5, off("7-20") + 1.2],
	["tilt", "moonlight", on("7-21") - 0.5, off("7-23") + 1.4],
	["book", "blue-tiles", on("8-1") - 0.9, off("8-4") + 1],
	["pen", "lonely-cello", on("8-5") - 0.8, off("8-5") + 1.5],
	["half", "thinking", on("8-6") - 0.5, off("8-7") + 0.8],
	["race", "final-approach", on("8-8") - 0.6, RUN.near[1]],
	["one-finger", "moon-home", off("8-10") + 0.5, off("8-11") + 0.8],
	["years", "scattered", AFTER + 0.4, off("9-3") + 1],
	["search", "searching", on("9-4") - 0.5, off("9-7") + 1],
	["found", "noon-light", on("9-10") - 0.8, off("9-12") + 0.6],
	["last", "noon-light", spoken + 1, GLIDE[1] + 0.3],
];
export const marks = { CLINK, FELL, GLIDE, GONG, NOONAT };
const effects: [string, string, number][] = [
	["breaks", "ring-breaks", 2.8],
	["struck", "ring-struck", 3.6],
	["pick", "pick-rock", 0.5],
	["spade", "spade-stone", 0.9],
	["light", "fits-in", 0],
	["mark", "mark-seen", 1.4],
	["tick", "gear-tick", 0.4],
	["fire", "hearth", 30],
	["wind", "wind", 30],
	["falls", "boulder", 1.8],
	["brush", "grains-pour", 4],
	["step", "step-stone", 0.5],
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
