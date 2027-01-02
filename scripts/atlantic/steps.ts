/** 甲板を歩く二人の靴の接地を、作画と同じ体格、経路と速さから求める。 */
import { join } from "node:path";
import roles from "../../works/atlantic/cast.json";
import { readModel } from "../../src/people/model";
import { footfallsOf } from "../../src/acting/footfalls";
import { readPart } from "../film/json/source";
import type { Paths } from "./parts";
import { keepPart } from "../film/json/keep";

const { walkDeck, approach, returnToSea } = await readPart<Paths>(
	"works/atlantic/paths.json",
);

const source = await Bun.file(
	join(import.meta.dir, "../../src/people/assets/people.bin"),
).bytes();
const feet = footfallsOf(readModel(source));
const steps = Object.fromEntries(
	(
		[
			["acrossDeck", "wireman", approach, "calm"],
			["boots", "hand", walkDeck, "grave"],
			["leaving", "hand", returnToSea, "sad"],
		] as const
	).map(([shot, role, route, mood]) => [
		shot,
		feet(roles[role])(route, () => 0, mood)
			.filter((f) => !f.stood)
			.map((f) => [+f.second.toFixed(4), f.left ? "step1" : "step2"]),
	]),
);
const file = join(import.meta.dir, "../../works/atlantic/steps.json");
await keepPart(
	file,
	"scripts/atlantic/steps.ts で計算。カット頭からの秒と靴音。",
	{ footsteps: steps },
);
