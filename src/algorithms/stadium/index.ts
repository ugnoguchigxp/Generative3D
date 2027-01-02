/**
 * Grounds for baseball and football, and what else is done in them: from a futsal park to a dome for fifty thousand.
 * `stadium(values, seed)` gives the shapes, where every seat is, the ways in and out and the lights, for a match, a concert
 * or an exhibition on the same ground. It reads nothing but the algorithms' own files. Metres; the field lies at y = 0.
 * In baseball home is over the origin and centre field towards -z; in football the middle of the pitch is, and a stage
 * stands at the end towards -z.
 */
import { seeded } from "../limits";
import type { Mesh } from "../mesh";
import type { V } from "../vector";
import type { Lamp } from "../venue/rig";
import { Writer } from "../venue/writer";
import { type Building, buildingOf, drawBuilding, outside } from "./building";
import { overCourts, park } from "./courts";
import { drawBoxes, drawDeck } from "./decks";
import { type Field, fieldOf } from "./field";
import { type Event, eventOf, seesStage } from "./event";
import { extras } from "./extras";
import {
	bases,
	boardsOf,
	drawBoards,
	drawMasts,
	fences,
	goals,
	lampsOf,
	mastsOf,
} from "./fittings";
import {
	drawCanopies,
	drawDome,
	domeAt,
	canopyAt,
	type Roof,
	roofOf,
	shellAt,
	shellOutline,
	feetOf,
} from "./roof";
import { around, type Shared } from "./around";
import { closer } from "./closer";
import { atWalls } from "./facade";
import { edges, smallThings } from "./near";
import { coverOf } from "./looks";
import { away, type P } from "./ring";
import { type Seats, seatsOf } from "./seats";
import { dockPlaces, EYE, type Region, regionsOf } from "./stands";
import { chairShape, drawEvent, FLIGHT } from "./show";
import { diamond, footballField } from "./turf";
import { settled, type StadiumAsked, type StadiumValues } from "./values";

export type { Mesh } from "../mesh";
export type { Lamp } from "../venue/rig";
export { type Stuff, stuffs } from "../venue/writer";
export { examples, type StadiumExample } from "./examples";
export type { Shared, TreeKind } from "./around";
export type { Field } from "./field";
export type { Block, Seats } from "./seats";
export type { Region } from "./stands";
export {
	kinds,
	settled,
	type Sport,
	sportOf,
	type StadiumAsked,
	type StadiumKind,
	type StadiumValues,
	stadiumValues,
} from "./values";

/** What it is put together from; any of them may be left away, as the roof is to look in from above. */
export const layers = [
	"field",
	"stands",
	"seats",
	"building",
	"roof",
	"shell",
	"fittings",
	"event",
	"outside",
] as const;
export type Layer = (typeof layers)[number];
export type View = { eye: V; to: V; fov: number; without?: readonly Layer[] };
export type Told = { what: string; there: number | string; why: string };
/** One shape that stands in many places: four numbers for each, x, y, z and its turn. */
export type Many = {
	name: string;
	layer: Layer;
	shape: Mesh;
	at: Float32Array<ArrayBuffer>;
	/** How much wider, higher and deeper than the shape each of them is, three numbers for each, if they are not alike. */
	size?: Float32Array<ArrayBuffer>;
	/** So many metres off one sees all that there is to it; not said: from everywhere. */
	near?: number;
	/** What is drawn in its place from further off, with a part of the faces; none: nothing is. */
	far?: Mesh;
	/** And further off than that, nothing at all. */
	until?: number;
	/** It hangs on a wall, and is seen only by whoever stands before it (+z). */
	front?: true;
};
export type Stadium = {
	values: StadiumAsked;
	/** What was changed so that it goes together. */
	told: Told[];
	/** What a use of this ground has to reckon with. */
	notes: string[];
	plan: {
		field: Field;
		regions: Region[];
		building: Building;
		roof: Roof;
		docks: number[];
		event?: Event;
	};
	shapes: Record<Layer, Mesh>;
	seats: Seats;
	many: Many[];
	/** Where the trees, benches and lamps that the repository shares stand outside; their shapes are not made here. */
	shared: Shared[];
	people: {
		seats: number;
		standing: number;
		floor: number;
		closed: number;
	};
	lamps: Lamp[];
	views: Record<string, View>;
};

export function stadium(values: StadiumValues = {}, seed = 1): Stadium {
	seeded(seed);
	const asked = settled(values);
	const told: Told[] = [];
	const notes: string[] = [];
	const tell = (what: string, there: number | string, why: string) =>
		void told.push({ what, there, why });
	const field = fieldOf(asked);
	const { ring, sport } = field;
	if (sport === "football" && !asked.lanes && ring.radius < asked.corner - 0.01)
		tell(
			"corner",
			Math.floor(ring.radius),
			"the corners of the pitch would lie under the stands",
		);
	const regions = regionsOf(asked, field);
	const made = Object.fromEntries(
		layers.map((name) => [name, new Writer()]),
	) as Record<Layer, Writer>;
	const roof = roofOf(asked, field, regions, tell);
	const building = buildingOf(asked, field, regions, roof.dome);
	const docks = dockPlaces(asked, field);
	const event = eventOf(
		asked,
		field,
		regions,
		docks,
		!!roof.dome && !(asked.roof === "leaves" && asked.open > 0.1),
		tell,
		(text) => void notes.push(text),
	);
	const seats = seatsOf(
		asked,
		ring,
		regions,
		([x, , z]) => event?.use === "concert" && !seesStage(asked, event, x, z),
		{ cover: (deck) => coverOf(asked.seats, deck) },
	);
	const many: Many[] = [];
	let lamps: Lamp[] = [];
	const middle: P = sport === "baseball" ? [0, -asked.centre * 0.42] : [0, 0];

	let courts: ReturnType<typeof park> | undefined;
	if (sport === "futsal") {
		courts = park(made.field, asked, ring.line(0), !event);
		lamps = courts.lamps;
	} else if (sport === "baseball") {
		diamond(made.field, asked, field, !!event);
		fences(made.fittings, asked, field, docks);
		bases(made.fittings, asked, field, regions);
	} else {
		footballField(made.field, asked, field);
		if (!event) goals(made.fittings, asked);
	}
	for (const region of regions) {
		for (const deck of region.decks)
			drawDeck(
				made.stands,
				ring,
				deck,
				region.outer,
				building.ground,
				(event?.stairs ?? []).flatMap(({ u }): [number, number][] => {
					if (deck.level) return [];
					const half = FLIGHT / ring.scale(u, 0);
					return [[u - half, u + half]];
				}),
			);
		drawBoxes(made.stands, ring, region, asked.boxes);
	}
	const roofs = new Map(roof.canopies.map((one) => [one.region, one]));
	const walls = drawBuilding(
		made.building,
		asked,
		field,
		regions,
		building,
		(region) => {
			const one = roofs.get(region);
			return one &&
				Math.abs(one.back - region.outer) < 8 &&
				asked.roof !== "canopy"
				? one.high - 0.6
				: undefined;
		},
	);
	drawCanopies(made.roof, asked, field, roof);
	if (roof.dome) {
		const { dome } = roof;
		const holes = docks.map((u) => {
			const { at } = ring.at(u, 60);
			return shellAt(dome, Math.atan2(at[0], at[1] - dome.middle)).at;
		});
		drawDome(made.roof, made.shell, asked, roof.dome, holes);
	}
	const ceiling = (p: P) => (roof.dome ? domeAt(roof.dome, p) : Infinity);
	const edgeAt = (u: number) => {
		for (const one of roof.canopies)
			for (const own of [u, u + ring.long, u - ring.long])
				if (own >= one.from && own <= one.to)
					return {
						off: one.inner,
						high: canopyAt(asked, one, own, one.inner),
					};
		return;
	};
	const boards = boardsOf(asked, field, regions, ceiling, edgeAt, tell);
	drawBoards(made.fittings, asked, field, boards, regions);
	const masts = mastsOf(asked, field, regions);
	drawMasts(made.fittings, asked, masts, middle);
	if (asked.detail === "fine")
		closer(
			made.fittings,
			asked,
			field,
			masts,
			middle,
			boards,
			regions.length > 0,
			!!event,
		);
	lamps.push(...lampsOf(masts, middle));
	if (roof.dome || (!masts.length && regions.length)) {
		const line = ring.line(roof.dome ? -18 : 6);
		const n = 8;
		for (let i = 0; i < n; i++) {
			const p = line[Math.floor((i * line.length) / n)]!;
			const high = roof.dome
				? domeAt(roof.dome, p) - 7
				: (roof.canopies[0]?.high ?? 30);
			lamps.push({
				of: "room",
				at: [p[0], high, p[1]],
				to: [(p[0] + middle[0]) / 2, 0, (p[1] + middle[1]) / 2],
				colour: [1, 0.97, 0.91],
				strength: high * high * 190,
				spread: 1.05,
			});
		}
	}
	const far =
		Math.max(
			8,
			...regions.map(({ outer }) => outer),
			roof.dome
				? Math.max(
						...shellOutline(roof.dome).map((p) =>
							away(p, ring.at(ring.near(p), 0).at),
						),
					)
				: 0,
		) + 6;
	outside(made.outside, asked, field, regions, far);
	const fine = asked.detail === "fine";
	if (fine) {
		many.push(...atWalls(asked, ring, building, walls, seed));
		many.push(...smallThings(ring, regions));
		edges(made.stands, asked, ring, regions, (region) =>
			(event?.stairs ?? []).flatMap(({ u }): [number, number][] => {
				const half = FLIGHT / ring.scale(u, 0);
				return u > region.from && u < region.to ? [[u - half, u + half]] : [];
			}),
		);
	}
	const round = around(
		made.outside,
		asked,
		field,
		regions,
		building,
		far,
		[...masts.map(({ at }) => at), ...feetOf(asked, ring, roof)],
		docks,
		seed,
	);
	many.push(...round.many);

	const extra = extras(made.fittings, asked, field, regions, docks);
	many.push(...extra.many);
	if (event) {
		lamps.push(...drawEvent(made.event, asked, field, regions, event, seed));
		if (event.use === "concert" && event.chairs.length)
			many.push({
				name: "chair",
				layer: "event",
				shape: chairShape(),
				near: 32,
				far: chairShape(false),
				at: new Float32Array(event.chairs),
			});
	}

	const open = seats.blocks.filter(({ closed }) => !closed);
	return {
		values: asked,
		told,
		notes,
		plan: { field, regions, building, roof, docks, ...(event && { event }) },
		shapes: {
			...(Object.fromEntries(
				layers.map((name) => [name, made[name].mesh()]),
			) as Record<Layer, Mesh>),
			seats: seats.bands,
		},
		seats,
		many,
		shared: round.shared,
		people: {
			seats: open.reduce((n, it) => n + it.count, extra.seats),
			standing: open.reduce((n, it) => n + it.standing, 0),
			floor:
				event?.use === "concert" ? event.chairs.length / 4 + event.standing : 0,
			closed: seats.blocks.reduce(
				(n, it) => n + (it.closed ? it.count + it.standing : 0),
				0,
			),
		},
		lamps,
		views: viewsOf(asked, field, regions, roof, event, seats, courts?.size),
	};
}

function viewsOf(
	asked: StadiumAsked,
	{ ring, sport }: Field,
	regions: readonly Region[],
	roof: Roof,
	event: Event | undefined,
	seats: Seats,
	courts?: { x: number; z: number },
): Record<string, View> {
	const line = ring.line(Math.max(6, ...regions.map(({ outer }) => outer)));
	const [x1, z0, z1] = [
		Math.max(...line.map((p) => p[0])),
		Math.min(...line.map((p) => p[1])),
		Math.max(...line.map((p) => p[1])),
	];
	const middle = (z0 + z1) / 2;
	const size = Math.max(x1 * 2, z1 - z0);
	const open: Layer[] = ["roof", "shell"];
	const baseball = sport === "baseball";
	const seatNear = (x: number, y: number, z: number): V => {
		let [best, least] = [-1, Infinity];
		for (let i = 0; i < seats.at.length; i += 4) {
			const d = Math.hypot(
				seats.at[i]! - x,
				(seats.at[i + 1]! - y) * 2,
				seats.at[i + 2]! - z,
			);
			if (d < least) [best, least] = [i, d];
		}
		return best < 0
			? [x, 1.65, z]
			: // (A little over the heads, as if nobody sat before one.)
				[
					seats.at[best]!,
					seats.at[best + 1]! + EYE + 0.35,
					seats.at[best + 2]!,
				];
	};
	if (courts) {
		const eye = overCourts(courts);
		return {
			above: { eye, to: [0, 0, 0], fov: 50 },
			field: {
				eye: [courts.x * 0.1, 1.6, courts.z / 2 + 6],
				to: [-courts.x * 0.1, 1.6, 0],
				fov: 60,
			},
			outside: {
				eye: [courts.x * 0.66, 3.4, courts.z * 0.5 + 13],
				to: [0, 1.6, courts.z * 0.1],
				fov: 50,
			},
		};
	}
	const top = Math.max(6, ...regions.map(({ high }) => high));
	const deep = (name: string) =>
		regions.find((it) => it.name === name)?.decks[0]?.rows.length ?? 0;
	const big = deep("near") > deep("far") ? 1 : -1;
	const views: Record<string, View> = {
		above: {
			eye: [0, size * 1.0, middle + size * 0.72],
			to: [0, 0, middle + size * 0.03],
			fov: 46,
			without: open,
		},
		plan: {
			eye: [0, size * 1.55, middle + 0.5],
			to: [0, 0, middle],
			fov: 42,
			without: open,
		},
		field: baseball
			? { eye: [-4, 1.7, -38], to: [4, top * 0.45, 20], fov: 72 }
			: {
					// (Towards the greater of the two ends.)
					eye: [0, 1.7, -big * asked.pitchLong * 0.25],
					to: [0, top * 0.4, (big * asked.pitchLong) / 2],
					fov: 72,
				},
		outside: {
			eye: [size * 0.72, asked.sunk + size * 0.16, middle + size * 0.62],
			to: [0, asked.sunk + top * 0.3, middle],
			fov: 46,
		},
	};
	if (regions.length) {
		views.seat = baseball
			? { eye: seatNear(26, top * 0.3, 32), to: [-6, 2, -62], fov: 66 }
			: {
					eye: seatNear(asked.pitchWide, top * 0.45, 24),
					to: [-8, 0, -8],
					fov: 66,
				};
		views.top = baseball
			? { eye: seatNear(-30, top, 70), to: [6, 2, -52], fov: 66 }
			: { eye: seatNear(0, top, asked.pitchLong), to: [0, 0, -12], fov: 66 };
	} else
		views.seat = baseball
			? { eye: [-7, 3.4, asked.backstop + 9], to: [3, 0.5, -24], fov: 60 }
			: {
					eye: [asked.pitchWide / 2 + 9, 3, 20],
					to: [0, 0.5, -6],
					fov: 60,
				};
	if (roof.canopies.length || roof.dome) {
		views.roofed = {
			eye: [size * 0.28, size * 0.85, middle + size * 0.95],
			to: [0, top * 0.3, middle],
			fov: 42,
		};
	}
	if (event?.use === "concert") {
		const { stage, round } = event;
		const front = stage.z1;
		views.floor = {
			eye: [round ? 14 : 7, 1.75, front + 30],
			to: [0, asked.stageRoof * 0.36, front - 4],
			fov: 62,
		};
		views.stage = {
			eye: [2, asked.stageHigh + 1.7, front - 2.5],
			to: [-2, Math.min(top * 0.4, 9), front + 70],
			fov: 74,
		};
	}
	if (event?.use === "exhibition")
		views.floor = {
			eye: [
				0,
				1.7,
				event.floor.reduce((z, p) => Math.max(z, p[1]), -Infinity) - 9,
			],
			to: [0, 3, middle - 30],
			fov: 64,
		};
	return views;
}
