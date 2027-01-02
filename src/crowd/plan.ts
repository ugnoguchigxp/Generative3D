/** A few people standing on a level mark. Only scenes placing the group have them. */
import { mended, understood, type Values } from "../algorithms/values";
import type { PropPlan } from "../play/registered";
import { troopOf } from "./troop";

const asks = {
	count: {
		means: "how many are there",
		least: 1,
		most: 60,
		whole: true,
		usual: 6,
	},
	columns: {
		means: "how many stand side by side before the next row begins",
		least: 1,
		most: 12,
		whole: true,
		usual: 6,
	},
	seed: {
		means: "which people, unchanged across cuts",
		least: 0,
		most: 999999,
		whole: true,
		usual: 1,
	},
	age: {
		means: "which generation is there",
		usual: "mixed",
		of: ["mixed", "child", "young", "middle", "elder"],
	},
	does: {
		means: "whether they watch quietly or applaud",
		usual: "watch",
		of: ["watch", "clap"],
	},
	facing: {
		means: "which way they face relative to the mark, right towards positive x",
		usual: "front",
		of: ["front", "back", "left", "right"],
	},
} as const satisfies Values;
export const across = 0.77,
	deep = 0.78;
type Asked = Readonly<Record<string, unknown>>;
export function layout(asked: Asked) {
	const values = understood(asks, mended(asks, asked));
	const columns = Math.min(values.count, values.columns);
	const rows = Math.ceil(values.count / columns);
	const high = values.age === "child" ? 1.45 : 1.94;
	const [width, depth] =
		values.facing === "left" || values.facing === "right"
			? [rows * deep, columns * across]
			: [columns * across, rows * deep];
	return { ...values, columns, rows, size: [width, high, depth] as const };
}
export const onlookers: PropPlan = {
	version: 1,
	means:
		"A group of silent bystanders on a flat patch of floor. Place only where the whole group fits and no one walks through it.",
	can: [],
	values: asks,
	room: (asked) => ({ size: layout(asked).size }),
};

export const rankSize = [0.976, 1.872, 2.849] as const;
const rankValues = {
	era: {
		means:
			"Dress and equipment of the soldiers. The two sides have different colours.",
		usual: "greek",
		of: [
			"greek",
			"roman",
			"medieval",
			"napoleonic",
			"ww1",
			"modern",
			"ancient-china",
			"mongol",
			"qing",
			"islamic",
			"scythian",
			"ashigaru",
			"line-infantry",
			"russian",
			"viking",
			"continental",
			"ww1-german",
		],
	},
	mount: {
		means: "All soldiers on foot or all riding horses, for every era.",
		usual: "foot",
		of: ["foot", "horse"],
	},
	does: {
		means:
			"Two ranks face each other (meet), one side gives chase (chase), the fleeing side turns and advances (turns-round), scattered soldiers flee to the right (rout) or past a walker (past), allies stand close (helped), a line approaches from the right at a walk and halts after a few steps, right before whoever is at the mark and around them (alone), or one troop by itself, no enemy near, goes on and on to the right for some 45 seconds, at a run on foot and at a gallop on horseback (gallop). Two go together, for an attack with arrows from afar: archers, of the eras mongol and scythian alone, who shoot arrow after arrow for some 25 seconds at whoever is some 50 metres ahead and to their left, on horseback at a gallop past them and on foot standing (shoot), and a troop of any era who stand out there on foot while arrows come down on them, and some of them fall (under-fire)",
		usual: "meet",
		of: [
			"meet",
			"chase",
			"turns-round",
			"rout",
			"past",
			"helped",
			"alone",
			"gallop",
			"shoot",
			"under-fire",
		],
	},
} as const satisfies Values;
export const ranks = {
	version: 1,
	means:
		'Soldiers on foot or horseback behind the cast, relative to road-middle of plain-road or a mark on a field. Give the era and how they move from when the group comes open. In a scene with "seen": "as-film", a shot "on" it, whole or far, has them in the picture and goes along with them. Most of these ways end in a halt: soldiers or riders who are to be seen running or galloping across the land are "gallop". For horse archers who attack a troop, have two of these at the same mark in the same scene, one that does "shoot" and one that does "under-fire", and both come open in the first beat: the distance between them is there by itself. A shot "on" the riders from the "back" has both in one picture; cut from the one to the other. Nobody of the cast shoots from a horse: leave them out of that scene, and never have one shoot on foot at a troop of "alone", which comes within reach of a hand',
	can: ["comeOpen"],
	values: rankValues,
	room: () => ({ size: rankSize }),
	crowd: (asked) => troopOf(understood(rankValues, mended(rankValues, asked))),
} as const satisfies PropPlan;
export type Era = (typeof ranks.values.era.of)[number];
export type Mount = (typeof ranks.values.mount.of)[number];
