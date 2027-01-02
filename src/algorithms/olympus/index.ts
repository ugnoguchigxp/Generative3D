/**
 * The city of the gods on Olympus: one house to a god, each on a rock of its own over a sea of clouds, about a square under the
 * palace of Zeus. Metres; the middle of the square's floor is the origin, the palace stands to the north (-z). Numbers alone.
 */
import { seeded } from "../limits";
import { understood } from "../values";
import { type Built } from "./build";
import { noPuts, type Oblong, type Puts, type Yard, yardOf } from "./yard";
import { court } from "./courts";
import { grown } from "./green";
import { landOf } from "./land";
import { gate } from "./gate";
import { square, terrace } from "./monuments";
import { type HouseName, houseNames, planOf } from "./plan";
import { bySquares, inside, type Point } from "./tracts";
import { olympusValues, type OlympusValues } from "./values";
import { ways } from "./ways";

export { olympusValues, type OlympusValues } from "./values";
export { type HouseName, houseNames } from "./plan";

/** Something that is built, as finely as one asks: 2 to walk up to, 0 to be seen from afar. */
export type Piece = {
	name: string;
	/** Round about which place it stands, and how far from there it reaches. */
	at: Point;
	reach: number;
	made(detail: 0 | 1 | 2): Built;
};

export function olympus(asked: Partial<OlympusValues> = {}, seed = 41) {
	seeded(seed);
	// (House by house something is added to it: the largest of them would no longer be whole numbers.)
	const chance = seed % 2 ** 32;
	const values = understood(olympusValues, asked);
	const plan = planOf(values);
	const puts = noPuts();
	const piece = (
		name: string,
		own: number,
		at: Point,
		reach: number,
		make: (yard: Yard) => void,
		house?: HouseName,
	): Piece => {
		const drawn = (detail: 0 | 1 | 2) => {
			const yard = yardOf(chance, own, detail, values, house);
			make(yard);
			return yard;
		};
		// (What comes with it is the same however finely it is drawn; the middle one has all of it.)
		const middle = drawn(1);
		for (const key of Object.keys(puts) as (keyof Puts)[])
			(puts[key] as unknown[]).push(...middle.puts[key]);
		return {
			name,
			at,
			reach,
			made: (detail) => (detail === 1 ? middle.out : drawn(detail).out),
		};
	};
	const pieces = [
		piece("gate", 21, plan.gate.at, 12, (yard) => void gate(yard, plan)),
		piece("square", 22, [0, 0], 42, square),
		piece("terrace", 23, [0, 77], 34, (yard) => terrace(yard, values.stair)),
		...houseNames.map((name, i) => {
			const { x, z } = plan.grounds.get(name)!;
			return piece(
				name,
				i + 1,
				[x, z],
				name === "zeus" ? 44 : 18,
				(yard) => court(yard, plan, name, chance + i, values.ruin),
				name,
			);
		}),
	];
	const land = landOf(plan, chance, puts.falls);
	grown(puts, plan, land, values, chance);
	const on = (it: Oblong, x: number, z: number, by = 0) => {
		const [a, b] = inside(it, x, z);
		return Math.abs(a) <= it.half + by && Math.abs(b) <= it.deep + by;
	};
	const around = (by: number) => (it: Oblong) =>
		[it.x, it.z, Math.hypot(it.half, it.deep) + by] as const;
	const [solids, raised] = [
		bySquares(puts.solids, around(1)),
		bySquares(puts.raised, around(0)),
	];
	/** How high one stands there, if one can stand there at all. */
	const floorAt = (x: number, z: number) => {
		let y = plan.floorAt(x, z);
		if (y === undefined) return undefined;
		for (const it of raised(x, z)) if (it.y > y && on(it, x, z)) y = it.y;
		return y;
	};
	return {
		values,
		seed,
		plan,
		puts,
		land,
		/** Floors, walls, stairs and bridges: as fine from anywhere. */
		ways: piece("ways", 0, [0, 20], 200, (yard) => ways(yard, plan, chance)),
		pieces,
		floorAt,
		/** Whether one who is so wide can stand there. */
		free: (x: number, z: number, wide = 0.28) =>
			[
				[0, 0],
				[wide, 0],
				[-wide, 0],
				[0, wide],
				[0, -wide],
			].every(([a, b]) => floorAt(x + a!, z + b!) !== undefined) &&
			!solids(x, z).some((it) => on(it, x, z, wide)),
	};
}
export type Olympus = ReturnType<typeof olympus>;
