/**
 * The town of Hades under its roof of rock: a hollow, six streets of Greek houses, the hall over them, the rivers and what lies
 * beyond them, as numbers and shapes. Old writers have the hall, the rivers, the meadow, the gates; the town itself nobody tells
 * of: it is made up (../../../docs/hades.md). It needs no page and no three.js.
 */
import { built } from "../house/pieces";
import { seeded } from "../limits";
import { understood, type Asked } from "../values";
import { beast } from "./beast";
import { dripstone, land, rockField, shell } from "./cave";
import { ferry } from "./ferry";
import { gates, hound, house, pit, prison } from "./hall";
import { lampPicture } from "./lamps";
import { floorAt, groundAt, river } from "./plan";
import { planted } from "./planted";
import type { Piece } from "./stone";
import { yardOf } from "./stone";
import { townYards } from "./town";
import { hadesValues } from "./values";
import { roomAt } from "./walk";

export { hadesValues, type HadesValues } from "./values";

/** The rock and the dog, which no value changes: they take the longest, and are kept for the next town of the same seed. */
let kept: { seed: number; rocks: ReturnType<typeof rocks> } | undefined;
function rocks(seed: number) {
	const roof = shell(seed);
	const { shape: drips, feet } = dripstone(seed, roof);
	return {
		roof,
		drips,
		feet,
		land: land(),
		dog: beast(hound.high),
	};
}

export function hades(
	asked: Partial<Asked<typeof hadesValues>> = {},
	seed = 41,
) {
	seeded(seed);
	const values = understood(hadesValues, asked);
	const hall = yardOf(seed, 60);
	house(hall);
	const gate = yardOf(seed, 61);
	gates(gate);
	const prison_ = yardOf(seed, 62);
	prison(prison_);
	pit(prison_);
	const yards = [
		...townYards(seed),
		["hall", hall],
		["gate", gate],
		["prison", prison_],
	] as const;
	const all = yards.flatMap(([, { lamps }]) => lamps);
	const blocks = yards.flatMap(([, yard]) => yard.blocks);
	/** Up to 1 so many of them burn, the same ones each time; over 1 all of them, stronger. */
	const lamps = all
		.filter((_, i) => (i * 0.618034) % 1 < values.lamps)
		.map((it) => ({ ...it, much: it.much * Math.max(1, values.lamps) }));
	if (kept?.seed !== seed) kept = { seed, rocks: rocks(seed) };
	const { dog, feet, ...cave } = kept.rocks;
	const grown = planted(seed, values);
	const rock = rockField(seed);
	const pieces = yards.map(([name, { out, fine }]): Piece => ({
		name,
		shape: out,
		...(fine.length && {
			fine: () => {
				const own = built();
				for (const add of fine) add(own);
				return own;
			},
		}),
	}));
	return {
		seed,
		values,
		pieces,
		boat: ferry(),
		blocks,
		lamps,
		fires: values.lamps > 0 ? yards.flatMap(([, { fires }]) => fires) : [],
		lit: lampPicture(lamps, blocks),
		cave,
		dog,
		...grown,
		/** The floor of the town, the terrace and the hall; none elsewhere. */
		floorAt,
		groundAt,
		/** Whether somebody can stand there, and whether one can float there. */
		free: roomAt(blocks, grown.trees, feet, rock),
		airAt: (x: number, y: number, z: number) =>
			y > Math.max(river.y + 0.6, groundAt(x, z) + 0.8) && rock(x, y, z) < -1.5,
	};
}
