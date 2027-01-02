/** What the rules have to know of the people and the ground, as those who draw them have it. */
import { join } from "node:path";
import { groundOf, shipNames } from "../../src/stages/ship/plan";
import { shoreOf } from "../../src/stages/archipelago/ground";
import { islandNames } from "../../src/stages/archipelago/plan";
import { bailey } from "../../src/algorithms/edo/bailey";
import { castleSite } from "../../src/stages/japanese-castle/plan";
import { castleFloor } from "../../src/stages/japanese-castle/floor";
import { groundAt as grove } from "../../src/stages/bamboo-path/ground";
import { groundAt as pond } from "../../src/stages/garden-pond/ground";
import { planned, standsAt } from "../../src/algorithms/grounds";
import {
	type PresetName,
	presets,
	sceneryOf,
} from "../../src/stages/grounds/presets";
import { gridOf, standing } from "../../src/stages/river-bank/land";
import {
	groundAt as station,
	stationStages,
} from "../../src/stages/station/plan";
import { groundAt as trail } from "../../src/stages/mountain-trail/ground";
import { plains, sands } from "../../src/stages/sand-road/ground";
import { groundAt as shops } from "../../src/stages/steam-street/ground";
import { groundAt as square } from "../../src/stages/stone-square/ground";
import { groundAt as veranda } from "../../src/stages/temple-veranda/ground";
import { groundAt as basin } from "../../src/stages/waterfall-basin/ground";
import { siteOf } from "../../src/stages/waterfalls/ground";
import { waterfallAsked } from "../../src/stages/waterfalls/plan";
import { known } from "../../src/play/registered";
import { castOf } from "../../src/acting";
import { builtOf } from "../../src/acting/built";
import { largeBody } from "../../src/acting/giants";
import { dresser, readModel, sizeOf } from "../../src/people";
import type { Judged } from "./works";
import type { Acting } from "./rules";

const model = join(import.meta.dir, "../../src/people/assets/people.bin");

/** By stage; the floors of the houses are flat. */
export type Ground = (
	x: number,
	z: number,
	/** What is asked of the stage. */
	values?: Readonly<Record<string, unknown>>,
) => number;
const fallsAt: Ground = (x, z, values) =>
	siteOf(waterfallAsked(values)).groundAt(x, z);
// In the default cut the whole acting area is on the Edo bridge. Other cuts can
// include dozens of treads. Keep their small floor index for the life of the scene.
const castleFloors = new WeakMap<object, ReturnType<typeof castleFloor>>();
const castle: Ground = (x, z, values) => {
	if (!values) return 0.025;
	let floor = castleFloors.get(values);
	if (!floor) {
		const site = castleSite(values);
		const c = bailey(
			{ width: 0, depth: 0, style: site.style, relief: site.relief },
			7,
			site.gate,
		);
		floor = castleFloor(site, [c.shape, c.surroundings]);
		castleFloors.set(values, floor);
	}
	return floor(x, z);
};
export const grounds = {
	"river-bank": standing(gridOf()),
	"old-house": () => 0,
	kitchen: () => 0,
	room: () => 0,
	cockpit: () => 0,
	...Object.fromEntries(
		shipNames.map((name): [string, Ground] => [
			name,
			(_x, _z, values) => groundOf(name, values),
		]),
	),
	flight: () => 0,
	waterfall: fallsAt,
	"garden-pond": pond,
	"stone-square": square,
	"japanese-castle": castle,
	venice: () => 0,
	"temple-veranda": veranda,
	"waterfall-basin": basin,
	"mountain-trail": trail,
	...Object.fromEntries(
		islandNames.map((name): [string, Ground] => {
			// Build the matching elevation field only for the shores used by this play.
			let ground: Ground | undefined;
			return [name, (x, z) => (ground ??= shoreOf(name).groundAt)(x, z)];
		}),
	),
	"bamboo-path": grove,
	"steam-street": shops,
	"sand-road": sands.stands,
	"plain-road": plains.stands,
	...Object.fromEntries(
		stationStages.map((name): [string, Ground] => [
			name,
			(x, z, values) => station(name, x, z, values),
		]),
	),
	...Object.fromEntries(
		Object.entries(presets).map(([name, { layout, look }]) => [
			name,
			standsAt(planned(layout, sceneryOf(name as PresetName), look)),
		]),
	),
} satisfies Readonly<Record<string, Ground>>;
const all: Readonly<Record<string, Ground>> = grounds;

export async function actingOf() {
	const people = readModel(await Bun.file(model).bytes());
	const { rig, dress } = dresser(people);
	const groundAt: Acting["groundAt"] = (stage, x, z, values) =>
		known(all, stage, "ground of a stage")(x, z, values);
	return ({ judged: { work } }: Judged): Acting => {
		const cast = work.cast.map(({ id, person }) => {
			const asked = castOf(person);
			const times = sizeOf(asked);
			const dressed = dress(asked);
			const { at, height } = dressed.made;
			const { body, eyes } = builtOf(rig, dressed);
			// From the chin to the top of the head, on the very corners that are drawn: hair and hats are not in it.
			const head = height - at[people.marks.chin! * 3 + 1]!;
			return {
				id,
				body: largeBody(body, times),
				eyes: eyes * times,
				head: head * times,
			};
		});
		const each = <K extends "body" | "eyes" | "head">(of: K) =>
			Object.fromEntries(cast.map((one) => [one.id, one[of]]));
		return {
			bodies: each("body"),
			eyes: each("eyes"),
			heads: each("head"),
			groundAt,
		} as Acting;
	};
}
