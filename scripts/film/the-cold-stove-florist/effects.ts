// The existing episode supplies its own score, cat and office recordings.
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { larmHere } from "../../sound/neighbour";
import { work } from "./voices";
const larm = await larmHere(),
	folder = join(work, "fx");
await mkdir(folder, { recursive: true });
const cues: [string, string, number][] = [
	[
		"type",
		"Rapid light typing with both hands on a modern laptop keyboard in a quiet room, distinct irregular dry clicks",
		4,
	],
	[
		"land",
		"Close soft thump of two little padded paws landing on an oval wool rug on a wooden floor",
		1,
	],
	[
		"tick",
		"A mechanical stopwatch button being pressed, crisp click close up",
		1,
	],
];
for (const [i, [name, prompt, seconds]] of cues.entries()) {
	const file = join(folder, name + ".mp3");
	if (await Bun.file(file).exists()) continue;
	const { bytes } = await larm.make({
		task: "sound-effect",
		prompt,
		seconds,
		seed: name === "tick" ? 5411 : 5407 + i,
	});
	await Bun.write(file, bytes);
	console.log(name);
}
