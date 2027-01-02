/** Cut only the sounds used in this film from existing takes in the repository. (`room`, `glass`, `glass2`, `page`, `paper`, `chalk` and `pen` in its folder are originals: the takes they came from are gone.) */
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { cut } from "../sound/cut";
import { once } from "../sound/kinds";

const fx = join(import.meta.dir, "../../works/xray/fx");
await mkdir(fx, { recursive: true });
for (const [id, source, sound] of [
	["wood", "archimedes/beam-1", once("木", "A wooden board or lid", 1.2, -26)],
	[
		"metal",
		"archimedes/iron-1",
		once("金属", "A metal plate or weight", 1.2, -25),
	],
] as const) {
	const from = join(import.meta.dir, "../play/tales", source + ".mp3");
	const { seconds } = await cut(from, sound, join(fx, id + ".mp3"));
	console.log(id, seconds);
}
