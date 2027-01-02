/** Recut the theatre's recorded Foley. The single pitch is a reference for the fork, not the 1860 recording. */
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { cut } from "../sound/cut";
import { once } from "../sound/kinds";
const folder = join(import.meta.dir, "../../works/paper-voice/fx");
await mkdir(folder, { recursive: true });
for (const [name, source, seconds, loud] of [
	["page", "circle-and-cross/page-1", 1.1, -32],
	["paper", "circle-and-cross/paper-1", 1.6, -32],
	["stepA", "circle-and-cross/step-wood-1", 0.41, -33],
	["stepB", "circle-and-cross/step-wood-2", 0.42, -33],
	["wheel", "faraday/crank-1", 2.85, -34],
	["pen", "faraday/pen-1", 2.1, -34],
	["stack", "faraday/papers-1", 2.18, -32],
	["tick", "game-boy-and-proteins/tick-1", 4.7, -35],
	["key", "game-boy-and-proteins/click-1", 0.39, -28],
	["motor", "game-boy-and-proteins/hum-1", 6.5, -38],
] as const) {
	const input = join(import.meta.dir, "../play/tales", source + ".mp3");
	const fx = once(name, source, seconds, loud);
	const clip = await cut(input, fx, join(folder, name + ".mp3"));
	console.log(name, clip.seconds);
}
const tone = Bun.spawn(
	[
		"ffmpeg",
		"-hide_banner",
		"-nostdin",
		"-loglevel",
		"error",
		"-y",
		"-f",
		"lavfi",
		"-i",
		"sine=frequency=250:sample_rate=48000:duration=2.8",
		"-af",
		"volume=-12dB,afade=t=in:d=0.012,afade=t=out:st=0.14:d=2.65:curve=qua",
		"-b:a",
		"128k",
		join(folder, "fork.mp3"),
	],
	{ stderr: "inherit" },
);
if (await tone.exited) throw Error("音叉");
