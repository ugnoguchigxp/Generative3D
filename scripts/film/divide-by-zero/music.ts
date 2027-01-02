/** 曲と効果音を作る。bun scripts/film/divide-by-zero/music.ts <csound-studio> */
import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { secondsOfMp3 } from "../../sound/mp3";
import { work } from "./voices";
import { readPart } from "../json/source";
import type {
	Cuts1,
	Cuts2,
	Cuts3,
	Cuts4,
	Cuts5,
	Cuts6,
	Cuts7,
	Timing,
} from "./parts";

const { PUSH } = await readPart<Cuts1>("works/divide-by-zero/cuts-1.json");
const { BEFORE } = await readPart<Cuts2>("works/divide-by-zero/cuts-2.json");
const { CALC } = await readPart<Cuts3>("works/divide-by-zero/cuts-3.json");
const { GROWS, OPENS } = await readPart<Cuts4>(
	"works/divide-by-zero/cuts-4.json",
);
const { OUT } = await readPart<Cuts5>("works/divide-by-zero/cuts-5.json");
const { CARD, SEVEN, SKY7 } = await readPart<Cuts6>(
	"works/divide-by-zero/cuts-6.json",
);
const { ODD, TURNED } = await readPart<Cuts7>(
	"works/divide-by-zero/cuts-7.json",
);
const { duration, off, on, opens } = await readPart<Timing>(
	"works/divide-by-zero/timing.json",
);

/**
 * 曲の名前、元の曲、始まり、終わり。「ガシャン」だけを聞く朝の実験室、星が全部消えた暗やみ、風のむしろ、四つ目の扉、
 * 機械が止まった後の静けさでは、曲を鳴らさない。
 */
export const score: [string, string, number, number][] = [
	["trick", "tiptoe", 0, PUSH[1] - 0.2],
	["culprit", "stuck-robot", BEFORE[0] - 0.3, on("2-4") - 0.9],
	["who", "question", on("2-5") + 1.6, opens(3) - 0.3],
	["six", "one-by-one", opens(3) + 0.4, on("3-3") - 1.6],
	["error", "searching", CALC - 1.2, opens(4) - 0.3],
	["tries", "setting-marks", on("4-2") - 0.2, OPENS[4] + 0.7],
	["hills", "arriving", GROWS - 0.2, on("4-7") - 0.4],
	["night", "evening-flight", on("4-7") - 0.2, on("5-4") - 1.3],
	["sun", "one-drop-spreads", on("5-4") - 1, off("5-5") + 0.8],
	["none", "question", on("5-6") - 0.6, OUT - 0.4],
	["sand", "moonlight", opens(6), off("6-3") + 0.5],
	["yours", "one-by-one", SEVEN - 0.3, CARD - 0.7],
	["stars", "noon-light", SKY7 - 0.2, opens(7) - 0.3],
	["secret", "tiptoe", opens(7) + 0.2, off("7-2") + 0.6],
	["doors", "setting-marks", on("7-3") - 1.1, TURNED - 0.4],
	["again", "stuck-robot", on("7-5") - 0.4, ODD[2] + 1.1],
	["why", "settled", on("7-7") - 0.2, opens(8) - 0.5],
	["skies", "inquiry", opens(8), on("8-3") - 2],
	["supper", "someones-guitar", opens(9) - 0.2, off("9-2") + 0.5],
	["morning", "moon-home", on("9-3") - 1, duration - 0.3],
];
export const effects: [string, string, number][] = [
	["clank", "subtracts", 1.3],
	["key", "relay-clicks", 0.3],
	["stop", "button-down", 0.4],
	["set", "basket-set", 0.5],
	["tumble", "baskets-tumble", 8.45],
	["creak", "plank-creaks", 0.9],
	["bird", "birdsong", 3.4],
	["wind", "wind", 30],
	["crickets", "crickets", 30],
	["sand", "grains-pour", 4],
	["star", "tone", 1.4],
	["gone", "mark-seen", 1.4],
	["full", "fills-up", 3.4],
	["fits", "fits-in", 2.4],
	["dawn", "to-long-ago", 3.4],
];
if (import.meta.main) {
	const studio = process.argv[2];
	if (!studio) throw Error("Csound Studio の場所を指定してください");
	const { make, several } = await import(resolve(studio, "src/book.ts"));
	for (const kind of ["music", "fx"])
		await mkdir(join(work, kind), { recursive: true });
	const wanted: [string, string, number][] = [
		...effects.map(([name, of, seconds]): [string, string, number] => [
			`fx/${name}`,
			of,
			seconds,
		]),
		// 録音前の見積もりから尺が変わっても足りるよう、少し長く作る。
		...score.map(([name, of, from, to]): [string, string, number] => [
			`music/${name}`,
			of,
			Math.ceil((to - from) * 1.12 + 3),
		]),
	];
	await several(
		wanted,
		async ([path, of, seconds]: [string, string, number]) => {
			const file = join(work, `${path}.mp3`);
			const now = (await Bun.file(file).exists())
				? (secondsOfMp3(await Bun.file(file).bytes()) ?? 0)
				: 0;
			const [, , from = 0, to = seconds] =
				score.find(([name]) => path === `music/${name}`) ?? [];
			// 今の長さで足りていれば、作り直さない。
			if (now < to - from) await make(of, { seconds }, file);
		},
	);
}
