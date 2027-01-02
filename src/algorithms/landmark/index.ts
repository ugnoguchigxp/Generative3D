/** Landmark exteriors in metres. +z faces front, y=0 is the foot. Centre the bounding box in x and z. */
import { built, type Built } from "../house/pieces";
import { seeded } from "../limits";
import { randomOf } from "../random";
import { understood, type Asked } from "../values";
import { castle, castleValues } from "./castle";
import { cathedral, cathedralValues } from "./cathedral";
import {
	boardedChurch,
	boardedValues,
	villageChurch,
	villageValues,
} from "./church";
import { japaneseCastle, japaneseCastleValues } from "./japanese-castle";
import type { Told, Work } from "./kit";
import { pentagon } from "./pentagon";
import { pylon, pylonValues } from "./pylon";
import { tenshu, tenshuValues } from "./tenshu";
import { greekTemple, greekValues, romanTemple, romanValues } from "./temple";
import { buildingValues } from "./washington";
import { whiteHouse } from "./white-house";

// Append new names: the position in this list is part of the random seed.
const makers = {
	tenshu: { values: tenshuValues, make: tenshu },
	castle: { values: castleValues, make: castle },
	"village-church": { values: villageValues, make: villageChurch },
	"boarded-church": { values: boardedValues, make: boardedChurch },
	cathedral: { values: cathedralValues, make: cathedral },
	"greek-temple": { values: greekValues, make: greekTemple },
	"roman-temple": { values: romanValues, make: romanTemple },
	"egyptian-temple": { values: pylonValues, make: pylon },
	"japanese-castle": { values: japaneseCastleValues, make: japaneseCastle },
	"white-house": { values: buildingValues, make: whiteHouse },
	pentagon: { values: buildingValues, make: pentagon },
} as const;
export type LandmarkName = keyof typeof makers;
export const landmarkNames = Object.keys(makers) as LandmarkName[];
/** What may be asked of the one of that name. */
export type LandmarkChanges<N extends LandmarkName = LandmarkName> = Partial<
	Asked<(typeof makers)[N]["values"]>
>;
/** What may be asked of it, with what it has if nothing is. */
export const valuesOf = <N extends LandmarkName>(
	name: N,
): (typeof makers)[N]["values"] => makers[name].values;

export type Landmark = {
	/** What it is made of is told by the numbers of ../house/stuffs.ts. */
	shape: Built;
	/** From its lowest corner to its highest: across, up and along. */
	size: readonly [number, number, number];
	/** What was asked for and could not be had, in words. */
	told: readonly string[];
};
/** `detail`: 0 for what stands far off, 1, or 2 for what one walks up to. */
export function landmark<N extends LandmarkName>(
	name: N,
	changes: LandmarkChanges<N> = {},
	seed = 0,
	detail: 0 | 1 | 2 = 2,
): Landmark {
	seeded(seed);
	const own = makers[name];
	if (!own)
		throw new RangeError(
			`no landmark is called ${String(name)}: there are ${landmarkNames.join(", ")}`,
		);
	const out = built();
	const chance = randomOf(seed, landmarkNames.indexOf(name));
	const make = own.make as (work: Work, v: object) => Told;
	const told = make(
		{ out, chance, detail },
		understood(own.values, changes as Record<string, unknown>),
	);
	// (Steps go out to one side only: the middle of all of it is found at the end.)
	const low = [Infinity, Infinity, Infinity];
	const high = [-Infinity, -Infinity, -Infinity];
	const { position } = out;
	for (let i = 0; i < position.length; i++) {
		const v = position[i]!;
		if (v < low[i % 3]!) low[i % 3] = v;
		if (v > high[i % 3]!) high[i % 3] = v;
	}
	const [x, z] = [(low[0]! + high[0]!) / 2, (low[2]! + high[2]!) / 2];
	for (let i = 0; i < position.length; i += 3) {
		position[i]! -= x;
		position[i + 2]! -= z;
	}
	return {
		shape: out,
		size: [high[0]! - low[0]!, high[1]! - low[1]!, high[2]! - low[2]!],
		told,
	};
}
