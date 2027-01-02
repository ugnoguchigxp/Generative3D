/**
 * Waterfalls: from how much water comes and over what lip to how thick it is, how fast it goes, where it breaks up and how
 * much of it goes up as mist. `waterfall(values, seed)` gives all its shapes, and `waterAt` its water alone; it reads nothing but the algorithms' own
 * files, and needs no page and no three.js.
 *
 * What the picture goes by is in `extra.water`: how many seconds ago the water at a corner left the lip. A pattern that is
 * read at that less the clock goes down as the water does, ever faster and ever longer, and any second can be drawn first.
 */
import { whole } from "../crag/shape";
import type { Mesh } from "../mesh";
import {
	behindOf,
	cliff,
	type Edge,
	edgeOf,
	type Fallen,
	fallenRocks,
} from "./cliff";
import { faceAt } from "./faces";
import { brinks } from "./flow";
import type { WaterfallForm } from "./kinds";
import { check, checkLong } from "./limits";
import { rounded } from "./line";
import { moved } from "./moved";
import { type Foot, footOf, pool } from "./pool";
import { type Rest, restsOf } from "./rests";
import { abreast, columnsOf, goesOver, sheet, upstream } from "./sheet";
import { type Spray, sprayOf, strength } from "./spray";
import { springsOf } from "./springs";

export type { Mesh } from "../mesh";
export {
	waterfallKinds,
	type Place,
	type WaterfallForm,
	type WaterfallName,
} from "./kinds";
export { HOLLOW } from "./cliff";
export { fitted, type Size, sizeOf } from "./fit";
export { backFrom } from "./sheet";
export { type Picture, tornPicture, veilPicture } from "./torn";
export type { Edge, Fallen, Foot, Rest, Spray };

/** All that is water. */
export type Water = {
	/** The river, the lip and what falls (./sheet.ts); and what falls behind that, seen where it is torn. */
	sheet: Mesh;
	behind: Mesh;
	pool: Mesh;
	/** What comes out of the cliff itself, if anything does; made as `sheet` is. */
	springs?: Mesh;
	/** Where the water comes down: for foam, spray and sound. And where that of its springs does. */
	foot: Foot[];
	seeps: Foot[];
	/** What of it is in the air. */
	spray: Spray[];
	/** Which way the river comes from, along x and z; and how high it stands over the pool, a little way up. */
	from: readonly [number, number];
	level: number;
	/** What it all comes to: metres deep on the lip and metres a second there, in the middle of all; seconds of the fall; how much spray, 0 to 1. */
	told: {
		deep: number;
		fast: number;
		seconds: number;
		wet: number;
		spray: number;
	};
};
export type Waterfall = Water & {
	cliff: Mesh;
	fallen: Fallen[];
	/** The edge of the cliff all along: what lies on the ground behind it others lay. */
	edge: Edge[];
	/** Where trees and bushes can take hold on the cliff itself, about so many metres from each other. */
	rests(apart: number): Rest[];
};

/** The water, the ways it goes down, and how high it stands on the lip; done bit by bit. `bare`: with no rock of its own beside it. */
function* run(form: WaterfallForm, seed: number, bare = false) {
	check(form, seed);
	checkLong(rounded(form.lip, Infinity).at(-1)!.u, form.fine);
	const line = abreast(rounded(form.lip, form.fine), form);
	const { level, brinks: over } = brinks(line, form, seed);
	const { high } = form;
	const path = edgeOf(form, form.fine, 0);
	const lip = path.filter(({ on }) => on);
	const to = goesOver(line, form, path, [lip[0]!.u, lip.at(-1)!.u]);
	const face = (i: number) =>
		faceAt(form, line[i]!, 0, high + over[i]!.rock, to(i));
	yield;
	const falls = columnsOf(line, over, face, 1, to);
	yield;
	const foot = footOf(falls, high);
	const springs = springsOf(form, Math.max(...over.map(({ q }) => q)), seed);
	const seeps = springs?.foot ?? [];
	const wet = over.filter(({ q }) => q > 0);
	const mean = (of: (one: (typeof wet)[number]) => number) =>
		wet.reduce((sum, one) => sum + of(one), 0) / wet.length;
	const most = bare ? mean(({ rock, deep }) => rock + deep) : Infinity;
	const before = sheet(falls, form, level, { most });
	yield;
	const slower = columnsOf(line, over, face, 0.55, to);
	yield;
	const behind = sheet(slower, form, level, { river: false, thick: 0.4, most });
	yield;
	const spray = sprayOf(falls, foot, form, seed);
	if (springs)
		spray.push(...sprayOf(springs.columns, seeps, springs.form, seed + 1));
	const water: Water = {
		sheet: before,
		behind,
		pool: yield* pool(line, [foot, seeps], form),
		...(springs && { springs: springs.sheet }),
		foot,
		seeps,
		spray,
		from: upstream(line),
		level: high + level,
		told: {
			deep: mean(({ deep }) => deep),
			fast: mean(({ fast }) => fast),
			seconds: Math.max(
				...falls.map(({ brink, way }) => (brink.q > 0 ? way.at(-1)!.t : 0)),
			),
			wet: wet.length / over.length,
			spray: strength(foot, form),
		},
	};
	return { water, falls, level };
}

/** The waterfall that these values and this seed make. The same make the same one on the same engine. */
export function waterfall(form: WaterfallForm, seed: number): Waterfall {
	const { water, falls, level } = whole(run(form, seed));
	const rock = cliff(form, level, seed);
	return {
		...water,
		cliff: rock,
		fallen: fallenRocks(form, seed),
		edge: edgeOf(form, Math.max(form.fine, form.high * 0.05), level).map(
			(it) => ({
				...it,
				x: it.x - it.nx * behindOf(form),
				z: it.z - it.nz * behindOf(form),
			}),
		),
		rests: (apart) => restsOf(form, falls, rock, apart),
	};
}

/**
 * Its water alone, for a cliff that is there already: the middle of the line that it falls from lies at `x`, `z`, and it falls
 * towards `turn`, radians from +z on towards +x. Made bit by bit, for whoever draws meanwhile; `whole` makes it at once.
 */
export function* waterAt(
	form: WaterfallForm,
	seed: number,
	{ x, z, turn }: { x: number; z: number; turn: number },
): Generator<void, Water> {
	const { water } = yield* run(form, seed, true);
	yield;
	return moved(water, x, z, turn);
}
