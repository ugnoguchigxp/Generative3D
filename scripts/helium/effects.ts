/** bun scripts/helium/effects.ts <Csound Studio>。光に添える音の高さは演出。`glass`・`flap`・`letter` は `fx/` にある物が原本。 */
import { mkdir, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { cut } from "../sound/cut";
import { once } from "../sound/kinds";
import { out } from "./voices";

const studio = process.argv[2];
if (!studio) throw new Error("Csound Studio の場所を指定してください。");
const { played } = await import(resolve(studio, "src/run.ts"));
const { finished } = await import(resolve(studio, "src/finish.ts"));
const { make } = await import(resolve(studio, "src/book.ts"));
const fx = join(import.meta.dir, "../../works/helium/fx");
await mkdir(out, { recursive: true });
await mkdir(fx, { recursive: true });

const step = once("板張りの床を歩く音", "A step on a wooden floor", 0.4, -32);
for (const [id, source, sound] of [
	["footA", "circle-and-cross/step-wood-1", step],
	["footB", "circle-and-cross/step-wood-2", step],
] as const) {
	const input = join(import.meta.dir, "../play/tales", source + ".mp3");
	console.log(id, (await cut(input, sound, join(fx, id + ".mp3"))).seconds);
}

for (const [id, name, loud] of [
	["shadow", "whoosh", -35],
	["flame", "gas-ignites", -35],
	["tube", "hum", -42],
] as const) {
	console.log(
		id,
		(
			await make(
				name,
				{ loud, ...(id === "tube" && { seconds: 12 }) },
				join(fx, id + ".mp3"),
			)
		).seconds,
	);
}
// 黄線にはいつも同じラの音。上下が結ばれた時だけ、二つの楽器が同じ高さで重なる。
for (const [id, parts, seconds] of [
	[
		"line",
		[{ by: "celesta", place: 64, room: 42, notes: [[0.02, 0.61, 81, 56]] }],
		1.65,
	],
	[
		"match",
		[
			{ by: "vibraphone", place: 42, room: 56, notes: [[0.02, 2.1, 81, 52]] },
			{
				by: "harp",
				place: 86,
				room: 54,
				notes: [
					[0.04, 1.8, 81, 58],
					[0.29, 2.3, 69, 51],
					[0.56, 1.9, 74, 43],
				],
			},
		],
		3.3,
	],
] as const) {
	const wav = join(out, id + ".wav");
	try {
		await played({ parts, seconds, bpm: 60, loose: 0, take: 1868 }, wav);
		console.log(
			id,
			await finished(wav, join(fx, id + ".mp3"), {
				seconds,
				loud: { all: -28 },
				ends: 0.5,
			}),
		);
	} finally {
		await rm(wav, { force: true });
	}
}
