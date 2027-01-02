/**
 * bun scripts/lost-day/effects.ts <csound-studio>
 * 灯具、歯車、船の鐘、波と風を作る。紙をめくる2点は録音を使用。
 */
import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { cut } from "../sound/cut";
import { once } from "../sound/kinds";

const studio = process.argv[2];
if (!studio) throw new Error("Csound Studio の場所を指定してください。");
const { make } = await import(resolve(studio, "src/book.ts"));
const fx = join(import.meta.dir, "../../works/lost-day/fx");
await mkdir(fx, { recursive: true });
for (const [id, name, wish] of [
	["sea", "sea-waves", { seconds: 30, loud: -38, take: 4 }],
	["tide", "lapping", { seconds: 30, loud: -39, take: 3 }],
	["wind", "wind", { seconds: 30, loud: -42, take: 2 }],
	["gear", "gear-tick", { take: 3 }],
	["latch", "knob-turns", { take: 3 }],
	["bell", "ship-bell", { take: 2 }],
] as const)
	console.log(id, (await make(name, wish, join(fx, `${id}.mp3`))).seconds);

const step = once("板の間の足音", "A step on an old wooden floor", 0.4, -27);
for (const [id, source, sound] of [
	["step1", "circle-and-cross/step-wood-1", step],
	["step2", "circle-and-cross/step-wood-2", step],
	["step3", "circle-and-cross/step-wood-3", step],
] as const) {
	const from = join(import.meta.dir, "../play/tales", `${source}.mp3`);
	console.log(id, (await cut(from, sound, join(fx, `${id}.mp3`))).seconds);
}
