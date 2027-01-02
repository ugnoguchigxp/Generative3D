/** Keep only the sounds used in this film, cut from the series' existing takes. (`glass`, `reply`, `quill`, `letter`, `page`, `room` and `chalk` in its folder are originals: the takes they came from are gone.) */
import { join } from "node:path";
import { mkdir } from "node:fs/promises";
import { cut } from "../sound/cut";
import { garden } from "../sound/common";
import { around } from "../sound/kinds";

const fx = join(import.meta.dir, "../../works/pascal/fx");
await mkdir(fx, { recursive: true });
for (const [id, source, sound] of [
	["garden", "circle-and-cross/garden-1", { ...garden, loud: -40 }],
	[
		"wind",
		"without-going-there/wind-1",
		around("外の風", "A low soft wind over an open place", -37),
	],
	[
		"rain",
		"two-wards/rain-1",
		around("雨", "Steady rain falling on a stone street", -37),
	],
] as const) {
	const from = join(import.meta.dir, "../play/tales", source + ".mp3");
	const { seconds } = await cut(from, sound, join(fx, id + ".mp3"));
	console.log(id, seconds);
}
