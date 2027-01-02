/** bun scripts/film/six-wheels/music.ts <csound-studio> */
import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { secondsOfMp3 } from "../../sound/mp3";
import { work } from "./voices";
import { readPart } from "../json/source";
import type { Timing } from "./parts";

const { duration, off, on, spoken } = await readPart<Timing>(
	"works/six-wheels/timing.json",
);

/**
 * 曲の名前、元の曲、始まり、終わり。見る人に考えてもらう間、仲間の五つが光る所、三つの石、八秒の一枚では、曲を止める。
 */
export const score: [string, string, number, number][] = [
	["title", "arriving", 0, on("1-2") - 0.4],
	["six", "question", on("1-3") - 0.4, off("1-7") + 0.6],
	["curious", "same-pattern", on("2-1") - 2, off("2-3") + 0.8],
	["first-hole", "thinking", on("2-4") - 0.5, off("2-4") + 0.3],
	["worst-day", "scattered", off("2-5") + 2.5, off("2-7") + 0.9],
	["nobody", "lonely-cello", on("2-8") - 0.4, off("2-9") + 1.8],
	["suspect", "tiptoe", on("3-1") - 0.5, off("3-3") + 0.5],
	["unhurt", "inquiry", on("3-5") - 0.3, off("3-6") + 1.3],
	["crossed-out", "setting-marks", on("4-1") - 0.8, off("4-4") + 0.3],
	["arms", "searching", on("4-6") - 0.1, off("4-8") + 1.2],
	["case", "tiptoe", on("5-1") - 0.9, off("5-1") + 0.1],
	["down", "setting-marks", on("5-3") - 0.4, off("5-3") + 0.7],
	["up", "at-work", on("5-5") - 0.1, off("5-6") + 0.6],
	["who", "searching", on("5-7") - 0.4, off("5-8") - 5.4],
	["five", "standing", on("5-9") - 0.2, off("5-10") + 1.2],
	["alone", "evening-lesson", on("6-1") - 0.5, off("6-3") + 0.7],
	["again", "same-pattern", on("6-4") - 0.2, off("6-5") + 0.8],
	["sign", "scattered", on("6-6") - 0.4, off("6-7") + 1.2],
	["how", "searching", on("7-1") - 0.8, off("7-1") + 0.5],
	["backwards", "at-work", on("7-3") - 0.1, off("7-4") + 0.5],
	["away", "climbing", on("7-7") - 0.6, off("7-8") + 0.5],
	["blocked", "thinking", on("8-1") - 0.7, off("8-1") + 0.2],
	["turns", "stuck-robot", on("8-2") - 0.3, off("8-3") + 0.6],
	["forward", "searching", on("8-4") - 0.4, off("8-5") + 1.2],
	["cords", "setting-marks", on("9-1") - 0.8, off("9-4") + 0.3],
	["programs", "same-pattern", on("10-1") - 0.6, off("10-3") + 0.6],
	["feels", "inquiry", on("10-4") - 0.3, off("10-4") + 0.2],
	["reckons", "one-by-one", on("10-7") - 0.4, off("10-8") + 1.2],
	["broken", "lonely-cello", on("11-1") - 0.6, off("11-1") + 0.7],
	["sent", "moonlight", on("11-2") - 0.4, off("11-2") + 1.2],
	["over-stones", "homecoming", on("11-8") - 0.7, off("11-9") + 1.5],
	["four-left", "climbing", on("12-1") - 0.5, off("12-2") + 0.5],
	["flag", "moon-home", on("12-4") - 0.2, off("12-6") + 0.7],
	["two-things", "settled", on("12-7") - 0.3, off("12-8") + 0.7],
	["goes-on", "scattered", on("12-9") - 0.2, off("12-10") + 1],
	["home", "homecoming", spoken + 0.6, duration - 0.5],
];
const effects: [string, string, number][] = [
	["wind", "wind", 30],
	["motor", "rover-motor", 14],
	["motors", "rover-motors", 14],
	["motors-wait", "rover-motors-wait", 14],
	["motors-slow", "rover-motors-slow", 1.2],
	["motors-quick", "rover-motors-quick", 1.2],
	["tears", "skin-tears", 1.9],
	["spike", "spike-through", 0.9],
	["dents", "skin-dents", 0.6],
	["lands", "wheel-lands", 0.5],
	["grinds", "wheel-grinds", 2.6],
	["crushed", "tin-crushed", 3.2],
	["tape-out", "tape-out", 2.4],
	["tape-back", "tape-back", 0.9],
	["bumps", "case-bumps", 0.4],
	["rolls", "case-rolls", 8],
	["tone", "tone", 1.4],
	["keys", "soft-keys", 2],
	["pencil", "stone-scrape", 0.5],
	["door", "door", 1.1],
	["paper", "card-in-box", 0.6],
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
