/** bun scripts/quantum-cat/steps.ts — 左右の靴の接地を、歩く二人と同じ体格と経路から求める。 */
import { join } from "node:path";
import roles from "../../works/quantum-cat/cast.json";
import { readModel } from "../../src/people/model";
import { footfallsOf } from "../../src/acting/footfalls";
import { readPart } from "../film/json/source";
import type { Acting, Script, Timing } from "./parts";
import { keepPart } from "../film/json/keep";

const { paths, mood } = await readPart<Acting>("works/quantum-cat/acting.json");
const { kai, shino } = await readPart<Script>("works/quantum-cat/script.json");
const { at } = await readPart<Timing>("works/quantum-cat/timing.json");

const feet = footfallsOf(
	readModel(
		await Bun.file(
			join(import.meta.dir, "../../src/people/assets/people.bin"),
		).bytes(),
	),
);
const steps = paths.flatMap((ways, i) => {
	const walk = feet(i ? roles.shino : roles.kai);
	return ways.flatMap((way) => {
		const { view, voice, start } = at(way.at(-1)!.when);
		const feeling = mood(view, voice === (i ? shino : kai));
		return walk(way, () => 0, feeling)
			.filter((f) => !f.stood)
			.map((f) => [
				view,
				Number((f.second - start).toFixed(4)),
				f.left ? 0 : 1,
				i,
			]);
	});
});
const path = join(import.meta.dir, "../../works/quantum-cat/steps.json");
await keepPart(
	path,
	"scripts/quantum-cat/steps.ts で計算。合図、頭からの秒、左右、役。",
	{ footsteps: steps },
);
console.log(steps.length + " 歩");
