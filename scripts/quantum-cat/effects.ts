/** bun scripts/quantum-cat/effects.ts <Csound Studio> */
import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { cut } from "../sound/cut";
import { once } from "../sound/kinds";
import { out } from "./voices";

const studio = process.argv[2];
if (!studio) throw Error("Csound Studio の場所を指定してください。");
const { played, effect } = await import(resolve(studio, "src/run.ts"));
const { finished } = await import(resolve(studio, "src/finish.ts"));
const fx = join(import.meta.dir, "../../works/quantum-cat/fx");
await mkdir(out, { recursive: true });
await mkdir(fx, { recursive: true });

// LARM で録った足音を、靴の左右で変える。紙とペンの `unfold`・`turn`・`pen` は、`fx/` にある物が原本。
const step = once("板張りの床を歩く音", "A step on a wooden floor", 0.4, -32);
for (const [id, from, sound] of [
	["stepA", "circle-and-cross/step-wood-1", step],
	["stepB", "circle-and-cross/step-wood-2", step],
] as const) {
	const source = join(import.meta.dir, "../play/tales", from + ".mp3");
	await cut(source, sound, join(fx, id + ".mp3"));
}

const wav = join(out, "effect.wav");
for (const [name, seconds, loud] of [
	["doorbell", 2.2, { peak: -24 }],
	["clock", 8, { peak: -25 }],
	["hum", 24, { all: -49 }],
	["whoosh", 1.6, { all: -38 }],
] as const) {
	await effect(name, seconds, 1926, wav);
	await finished(wav, join(fx, name + ".mp3"), { seconds, loud, ends: 0.24 });
}

// 展示の音。単独の点と、点が押し寄せるときの粒を同じ材質にする。
for (const [id, count, seconds, peak] of [
	["point", 1, 0.8, -17],
	["stream", 42, 3.5, -24],
] as const) {
	const notes = Array.from({ length: count }, (_, i) => {
		const t = i / count;
		return [
			0.01 + 3.13 * (1 - (1 - t) ** 1.9),
			0.09,
			[74, 81, 76, 86, 83][(i * 3) % 5],
			63 - 15 * t + (i % 3) * 4,
		];
	});
	await played(
		{
			parts: [{ by: "marimba", place: 64, room: 25, notes }],
			bpm: 60,
			seconds: seconds + 1,
			loose: 0,
			take: 1989,
		},
		wav,
	);
	await finished(wav, join(fx, id + ".mp3"), {
		seconds,
		loud: { peak },
		ends: 0.23,
	});
}
