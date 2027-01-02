import { join } from "node:path";
import roles from "../../works/lost-day/cast.json";
import { readModel } from "../../src/people/model";
import { footfallsOf } from "../../src/acting/footfalls";
import { readPart } from "../film/json/source";
import type { Paths, Timing } from "./parts";
import { keepPart } from "../film/json/keep";

const { paths } = await readPart<Paths>("works/lost-day/paths.json");
const { line } = await readPart<Timing>("works/lost-day/timing.json");

const walk = footfallsOf(
	readModel(
		await Bun.file(
			join(import.meta.dir, "../../src/people/assets/people.bin"),
		).bytes(),
	),
)(roles.nico);
const pier = line("sprint");
const steps = paths.flatMap(({ way, run, kind }) =>
	walk(way, () => 0, "calm", run ? "run" : undefined)
		.filter(
			({ stood, second }) =>
				!stood &&
				(kind !== "pier" || (second >= pier.start && second < pier.end)),
		)
		.map((f) => [+f.second.toFixed(4), f.left ? 0 : 1, run ? 1 : 0]),
);
const file = join(import.meta.dir, "../../works/lost-day/steps.json");
await keepPart(
	file,
	"scripts/lost-day/steps.ts が歩行から測った着地の秒、左右、走るか。",
	{ steps },
);
