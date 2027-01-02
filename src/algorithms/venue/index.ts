/**
 * Places where people come to hear and to see: a live house down a stair, a hall for a thousand on their feet, a black
 * box, a town's theatre, an opera house, a concert hall like a shoe box, one with its seats all round the stage.
 * `venue(values, seed)` gives the shapes, where every seat stands, the ways out and the lights; it reads nothing but the
 * algorithms' own files, and needs no page and no three.js. The middle of the stage's front edge lies over the origin, on
 * the floor before it; the audience sits towards +z and the stage goes back towards -z.
 */
import type { Mesh } from "../mesh";
import { seeded } from "../limits";
import { hash } from "../random";
import type { V } from "../vector";
import { EYE } from "./band";
import { floors, galleries, rails } from "./galleries";
import { atTable, orchestra, piano, band, scenery } from "./gear";
import { paletteOf } from "./looks";
import { Outline } from "./outline";
import { type Door, planned, type Told, type VenuePlan } from "./plan";
import { type Lamp, rig } from "./rig";
import type { Seat, SeatKind } from "./seating";
import { boards, opening, PIT, pit, pitHole, roomOf, tower } from "./stage";
import { traces } from "./wear";
import {
	bar,
	booth,
	loftSteps,
	organ,
	pillars,
	seatShape,
	stair,
} from "./things";
import { settled, type VenueAsked, type VenueValues } from "./values";
import { ceiling, drawDoors, ground, walls } from "./walls";
import { put, Writer } from "./writer";

export type { Mesh } from "../mesh";
export type { Lamp } from "./rig";
export type { Door, Told, VenuePlan } from "./plan";
export type { Seat, SeatKind } from "./seating";
export {
	examples,
	kinds,
	settled,
	type VenueAsked,
	type VenueExample,
	type VenueKind,
	type VenueValues,
	venueValues,
} from "./values";
export { type Stuff, stuffs } from "./writer";
export { type Band, EYE, lastStrip, stripAt } from "./band";
export { MOST, standsOn } from "./seating";

/** What it is put together from; any of them may be left away, as the ceiling is to look in from above. */
export const layers = [
	"floor",
	"walls",
	"ceiling",
	"galleries",
	"stage",
	"tower",
	"rig",
	"gear",
	"ways",
] as const;
export type Layer = (typeof layers)[number];
/** Somewhere to look from. */
export type View = {
	eye: V;
	to: V;
	fov: number;
	/** What is in the way of it. */ without?: readonly Layer[];
};
export type Venue = {
	/** What was asked, with all that was not said; and what was changed so that it goes together. */
	values: VenueAsked;
	told: Told[];
	plan: VenuePlan;
	shapes: Record<Layer, Mesh>;
	/** One seat of each sort there is, and where they stand. */
	chairs: { kind: SeatKind; shape: Mesh; at: Seat[] }[];
	/** How many people there is room for. */
	seats: number;
	standing: number;
	doors: Door[];
	lamps: Lamp[];
	views: Record<string, View>;
};

export function venue(values: VenueValues = {}, seed = 1): Venue {
	seeded(seed);
	const plan = planned(settled(values), seed);
	const { asked, deck, seats } = plan;
	const look = paletteOf(asked);
	const made = Object.fromEntries(
		layers.map((name) => [name, new Writer()]),
	) as Record<Layer, Writer>;
	ground(made.floor, plan, look, pitHole(plan));
	floors(made.floor, plan, look);
	walls(made.walls, plan, look);
	const hung = ceiling(made.ceiling, plan, look);
	galleries(made.galleries, plan, look);
	boards(made.stage, plan, look);
	const hole = pit(made.stage, plan, look);
	if (asked.frame === "proscenium") {
		opening(made.walls, plan, look);
		tower(made.tower, plan);
	}
	const lamps = rig(made.rig, plan, hung, look);
	const room = roomOf(plan);
	const inside = new Outline(
		asked.frame === "open"
			? deck
			: [
					[room.half, 0],
					[-room.half, 0],
					[-room.half, room.back],
					[room.half, room.back],
				],
	);
	const onStage: Seat[] = [];
	switch (asked.set) {
		case "band":
			band(made.gear, room, seed, asked.stageDeep > 6);
			break;
		case "piano":
			piano(made.gear, {
				at: [
					0.35,
					room.y,
					Math.max(
						room.back + 1.2,
						room.from - Math.min(2.6, (room.from - room.back) * 0.5),
					),
				],
				turn: 0,
			});
			break;
		case "orchestra":
			onStage.push(
				...orchestra(
					made.gear,
					room,
					(x, z) => inside.depth(x, z) > 0.05,
					look,
				),
			);
			break;
		case "play":
			scenery(
				made.gear,
				room,
				asked.frame === "open" ? asked.high - asked.stageHigh : asked.openHigh,
				seed,
				look,
			);
			if (look.trim[0] !== "gilt") onStage.push(...atTable(room));
			break;
		default:
	}
	if (hole && hole.deep > 2.4)
		onStage.push(
			...orchestra(
				made.gear,
				{ half: hole.half - 0.4, back: -1.2, from: hole.deep - 0.9, y: -PIT },
				(x, z) =>
					Math.abs(x) < hole.half - 0.5 &&
					z < hole.deep - 0.9 * (x / hole.half) ** 2 - 0.7 &&
					z > -1,
				look,
				60,
			).map((seat) => ({ ...seat, band: "pit" })),
		);
	pillars(made.ways, plan, look);
	bar(made.ways, plan, look);
	booth(made.ways, plan, look);
	loftSteps(made.ways, plan, look);
	rails(made.ways, plan, look);
	traces(made.ways, plan, look);
	organ(made.walls, plan, look);
	drawDoors(made.ways, plan, look);
	const street = stair(made.ways, plan, look);
	for (const at of street?.lamps ?? [])
		lamps.push({
			of: "way",
			at,
			colour: [1, 0.94, 0.84],
			strength: 70,
			spread: Math.PI,
		});

	const all = [...seats, ...onStage];
	const chairs = (["fixed", "chair"] as const).flatMap((kind) => {
		const at = all.filter((seat) => seat.kind === kind);
		return at.length
			? [{ kind, shape: seatShape(kind, asked.seat, look).mesh(), at }]
			: [];
	});
	return {
		values: asked,
		told: plan.told,
		plan,
		shapes: Object.fromEntries(
			layers.map((name) => [name, made[name].mesh()]),
		) as Record<Layer, Mesh>,
		chairs,
		seats: seats.length,
		standing: plan.standing,
		doors: plan.doors,
		lamps,
		views: viewsOf(plan, street),
	};
}

/** Places to look from: a seat, the gallery, the stage, over it all with the ceiling away. */
function viewsOf(
	plan: VenuePlan,
	street: ReturnType<typeof stair>,
): Record<string, View> {
	const { asked, seats, high, front } = plan;
	const { long, wide, stageHigh, stageDeep, stageWide } = asked;
	const nearest = (band: (name: string) => boolean, x: number, z: number) =>
		seats
			.filter((s) => band(s.band))
			.toSorted(
				(a, b) =>
					Math.hypot(a.at[0] - x, a.at[2] - z) -
					Math.hypot(b.at[0] - x, b.at[2] - z),
			)[0];
	const eyeOf = (seat: Seat | undefined, usual: V): V =>
		seat ? put({ at: seat.at, turn: seat.turn }, [0, EYE + 0.12, 0]) : usual;
	const stage: V = [
		0,
		stageHigh + Math.min(2.6, high * 0.22),
		-Math.min(stageDeep * 0.4, 5),
	];
	// (Who stands is on the highest step of the floor, at the rail.)
	const step =
		asked.floor === "standing"
			? plan.floor?.sectors[0]!.strips.at(-1)
			: undefined;
	const standing: V = step
		? [-wide * 0.07, step.high + 1.66, 1.35 + step.from]
		: [wide * 0.1, 1.62, long * 0.8];
	const last = plan.galleries.length;
	// All of it in the picture, as one looks down from behind the audience.
	const [back, far] = [Math.max(front, -stageDeep * 2), long];
	const middle = (back + far) / 2;
	const away = Math.max((far - back) * 1.45, wide * 0.95) + high * 0.75;
	const views: Record<string, View> = {
		audience: {
			eye: eyeOf(
				nearest((b) => b === "floor", wide * 0.06, long * 0.66),
				standing,
			),
			to: stage,
			fov: 62,
		},
		stage: {
			eye: [stageWide * 0.12, stageHigh + 1.65, -Math.min(stageDeep * 0.5, 6)],
			to: [0, Math.min(high * 0.3, 5), long * 0.7],
			fov: 74,
		},
		above: {
			eye: [0, away * Math.sin(1.08), middle + away * Math.cos(1.08)],
			to: [0, high * 0.1, middle],
			fov: 40,
			without: ["ceiling", "rig", "tower"],
		},
	};
	if (last)
		views.gallery = {
			eye: eyeOf(
				nearest(
					(b) => b === `gallery ${Math.min(last, 2)}`,
					wide * 0.3,
					long * 0.8,
				),
				[0, high * 0.6, long * 0.8],
			),
			to: [0, stageHigh + 1, front * 0.3],
			fov: 68,
		};
	if (street)
		views.stair = {
			eye: [street.foot[0], 1.6, street.foot[2]],
			to: [street.end[0], street.end[1] + 1, street.end[2]],
			fov: 62,
		};
	return views;
}

/** All of it in one shape, the seats too: larger by far than the parts, for what cannot draw one thing many times. */
export function meshOf(
	{ shapes, chairs }: Venue,
	without: readonly Layer[] = [],
): Mesh {
	const own = layers
		.filter((name) => !without.includes(name))
		.map((name) => shapes[name]);
	const corners =
		own.reduce((n, m) => n + m.position.length / 3, 0) +
		chairs.reduce((n, c) => n + (c.at.length * c.shape.position.length) / 3, 0);
	const sides =
		own.reduce((n, m) => n + m.index.length, 0) +
		chairs.reduce((n, c) => n + c.at.length * c.shape.index.length, 0);
	const out = {
		position: new Float32Array(corners * 3),
		normal: new Float32Array(corners * 3),
		index: new Uint32Array(sides),
		extra: {
			tint: { size: 3 as const, data: new Float32Array(corners * 3) },
			stuff: { size: 1 as const, data: new Float32Array(corners) },
		},
	};
	let [k, n] = [0, 0];
	const add = (m: Mesh, seat?: Seat, tone = 1) => {
		const { position, normal, index } = m;
		for (const i of index) out.index[n++] = k + i;
		const where = seat && { at: seat.at, turn: seat.turn };
		for (let i = 0; i < position.length; i += 3, k++) {
			const p: V = [position[i]!, position[i + 1]!, position[i + 2]!];
			const v: V = [normal[i]!, normal[i + 1]!, normal[i + 2]!];
			out.position.set(where ? put(where, p) : p, k * 3);
			out.normal.set(
				where ? put({ at: [0, 0, 0], turn: where.turn }, v) : v,
				k * 3,
			);
			for (let j = 0; j < 3; j++)
				out.extra.tint.data[k * 3 + j] = m.extra.tint!.data[i + j]! * tone;
			out.extra.stuff.data[k] = m.extra.stuff!.data[i / 3]!;
		}
	};
	for (const m of own) add(m);
	for (const { shape, at } of chairs)
		at.forEach((seat, i) => add(shape, seat, 0.93 + (hash(i, 3) % 100) / 800));
	return out;
}
