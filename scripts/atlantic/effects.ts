/** bun scripts/atlantic/effects.ts <csound-studio>。声と同じく、必要な録音だけを残す。 */
import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { archimedes } from "../sound/archimedes";
import { cut } from "../sound/cut";
import { faraday } from "../sound/faraday";
import { fourthLaunch } from "../sound/fourth-launch";
import { once } from "../sound/kinds";
import { larmHere } from "../sound/neighbour";
import { out } from "./voices";

const fx = join(import.meta.dir, "../../works/atlantic/fx");
const drafts = join(out, "sounds");
const studio = process.argv[2];
if (!studio) throw new Error("Csound Studio の場所を指定してください。");
await mkdir(drafts, { recursive: true });
await mkdir(fx, { recursive: true });
const { make } = await import(resolve(studio, "src/book.ts"));
const step = once("甲板を踏む靴音", "A step on an old wooden floor", 0.4, -27);
for (const i of [1, 2]) {
	const to = join(fx, "step" + i + ".mp3");
	if (await Bun.file(to).exists()) continue;
	const from = join(
		import.meta.dir,
		"../play/tales/circle-and-cross/step-wood-" + i + ".mp3",
	);
	console.log("step", i, (await cut(from, step, to)).seconds);
}
for (const [name, source, seconds, loud] of [
	["sea", "sea-waves", 30, -37],
	["hull", "lapping", 30, -38],
	["steam", "engine-room", 15, -36],
] as const) {
	const dest = join(fx, name + ".mp3");
	if (await Bun.file(dest).exists()) continue;
	console.log(
		name,
		(await make(source, { take: 7, seconds, loud }, dest)).seconds,
	);
}
// 候補は同じ物音の中で CLAP の一致度が最も高かったもの。
const chosen = {
	snap: 2,
	saw: 1,
	key: 3,
	hook: 1,
	splash: 3,
	strain: 3,
	cheer: 1,
};
for (const [name, source, sound, seed] of [
	[
		"snap",
		"",
		once(
			"張った電線が切れる",
			"A taut steel cable suddenly snaps with one sharp metallic twang",
			1.15,
			-23,
		),
		18650,
	],
	[
		"saw",
		"",
		once(
			"電線の外側の鉄線を切る",
			"A hand hacksaw scraping back and forth through metal in steady strokes",
			3.6,
			-29,
		),
		18660,
	],
	["key", "faraday/join", faraday.sounds.join!, 0],
	["hook", "archimedes/iron", archimedes.sounds.iron!, 0],
	["splash", "archimedes/splash", archimedes.sounds.splash!, 0],
	["strain", "fourth-launch/creak", fourthLaunch.sounds.creak!, 0],
	["cheer", "fourth-launch/cheer", fourthLaunch.sounds.cheer!, 0],
] as const) {
	const i = chosen[name];
	const dest = join(fx, name + ".mp3");
	if (await Bun.file(dest).exists()) continue;
	const from = source
		? join(import.meta.dir, "../play/tales", source + "-" + i + ".mp3")
		: join(drafts, name + "-raw-" + i + ".mp3");
	if (!source && !(await Bun.file(from).exists())) {
		const larm = await larmHere();
		await Bun.write(
			from,
			(await larm.make({ ...sound, seed: seed + i })).bytes,
		);
	}
	console.log(name, i, (await cut(from, sound, dest)).seconds);
}
