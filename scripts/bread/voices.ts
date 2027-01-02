import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { readOut } from "../../src/player/reading";
import { heardIn, keepVoice } from "../sound/cut";
import { larmHere } from "../sound/neighbour";
import { tellReads } from "../sound/reads";
import { clipOf } from "../sound/score";
import { voices } from "../sound/shelf";
import { turn } from "../workshop";
import { readPart } from "../film/json/source";
import type { Script } from "./parts";
import { keepPart } from "../film/json/keep";

const { bosch, haber, later, scenes } = await readPart<Script>(
	"works/bread/script.json",
);

const folder = join(import.meta.dir, "../../works/bread");
const home = join(folder, "voices");
const dictionary = {
	鋼: "はがね",
	麦: "むぎ",
	実った麦: "みのったむぎ",
	所からはなれた: "ところから、はなれた",
	けんび鏡: "けんびきょう",
	向かう道: "むかうみち",
	硝石: "しょうせき",
	チリ硝石: "チリしょうせき",
	内筒: "うちづつ",
	薄い内筒: "うすいうちづつ",
	穂へ: "ほへ",
	麦粒: "むぎつぶ",
	"3センチ": "さんセンチ",
	"10時間": "じゅうじかん",
	"50時間": "ごじゅうじかん",
	"80時間": "はちじゅうじかん",
	"1905年": "せんきゅうひゃくごねん",
	"1908年": "せんきゅうひゃくはちねん",
	"1909年": "せんきゅうひゃくきゅうねん",
	"1911年": "せんきゅうひゃくじゅういちねん",
	"1913年9月9日": "せんきゅうひゃくじゅうさんねん、くがつここのか",
	"1914年": "せんきゅうひゃくじゅうよねん",
	BASF: "ビーエーエスエフ",
};
const readers = {
	[haber]: "man-soft",
	[bosch]: "man-calm",
	[later]: "man-calm",
} as const;

export const lines = scenes.flatMap(({ lines: scene }, index) =>
	scene.flatMap(([view, text, who], row) => {
		if (!text) return [];
		const voice = voices[who ? readers[who] : "young-woman-calm"]!;
		const read = readOut(text, dictionary);
		const name = clipOf(read, { ...voice, pace: 1 }) + ".mp3";
		const id = `${index + 1}-${row + 1}`;
		return [{ view, id, text, read, who, voice, name, file: join(home, name) }];
	}),
);

async function measure(file: string) {
	const run = Bun.spawn(
		[
			"ffmpeg",
			"-hide_banner",
			"-nostdin",
			"-i",
			file,
			"-af",
			"ebur128=peak=true:framelog=verbose",
			"-ar",
			"24000",
			"-ac",
			"1",
			"-f",
			"f32le",
			"-",
		],
		{ stdout: "pipe", stderr: "pipe" },
	);
	const [raw, log, status] = await Promise.all([
		new Response(run.stdout).arrayBuffer(),
		new Response(run.stderr).text(),
		run.exited,
	]);
	const loud = Number(/I:\s+(-?[\d.]+) LUFS/.exec(log)?.[1]);
	const peak = Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(log)?.[1]);
	const pcm = new Float32Array(raw);
	const { from, to } = heardIn(pcm, 46);
	if (
		status ||
		!Number.isFinite(peak + loud) ||
		loud < -60 ||
		from < 0 ||
		to <= from
	)
		throw new Error(`録音に声がありません ${file}`);
	const offset = Math.max(0, from - 0.07);
	const seconds = Math.min(pcm.length / 24000, to + 0.12) - offset;
	const gain = 10 ** (Math.min(-19.5 - loud, -4 - peak) / 20);
	return { offset, seconds, gain };
}

if (import.meta.main) {
	switch (process.argv[2]) {
		case "record": {
			const leave =
				process.platform === "darwin"
					? await turn("bread-voices", 1)
					: undefined;
			try {
				await mkdir(home, { recursive: true });
				const larm = await larmHere();
				const pending = [
					...new Map(lines.map((line) => [line.file, line])).values(),
				];
				while (pending.length) {
					const group = await Promise.allSettled(
						pending.splice(0, 3).map(async ({ id, read, voice, file }) => {
							if (await Bun.file(file).exists()) return;
							await keepVoice(
								await larm.say(read, {
									model: voice.model!,
									voice: voice.voice,
								}),
								file,
							);
							console.log(id);
						}),
					);
					const failed = group.filter((result) => result.status === "rejected");
					if (failed.length)
						throw new AggregateError(
							failed.map(({ reason }) => reason),
							"録音できない行があります。",
						);
				}
			} finally {
				leave?.();
			}
			break;
		}
		case "reads":
			if (await tellReads(lines)) process.exitCode = 1;
			break;
		case "takes": {
			const entries = [];
			for (const { view, text, who, name, file } of lines) {
				const { offset, seconds, gain } = await measure(file);
				entries.push([
					view,
					{
						text,
						voice: who ?? "",
						url: { $asset: `./voices/${name}` },
						offset: Number(offset.toFixed(3)),
						seconds: Number(seconds.toFixed(6)),
						gain: Number(gain.toFixed(5)),
					},
				]);
			}
			const dest = join(folder, "takes.json");
			await keepPart(
				dest,
				"録音の実測値。bun scripts/bread/voices.ts takes で更新します。",
				{ takes: Object.fromEntries(entries) },
			);
			break;
		}
		default:
			throw new Error("record | reads | takes");
	}
}
