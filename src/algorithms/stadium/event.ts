/**
 * The same ground on another day: how a concert or an exhibition is laid out on the covered field, who can still see,
 * and how people and lorries come in. Only places and numbers; ./show.ts draws them.
 */
import { clamp } from "../vector";
import { ball, type Field, parkOf } from "./field";
import { areaOf, away, clipped, type P, within } from "./ring";
import type { Region, RegionName } from "./stands";
import { groundOf } from "./turf";
import type { StadiumAsked } from "./values";

/** People on a square metre of a covered field, where they stand. */
export const ON_FIELD = 3;
/** How high the panels over the field are. */
export const COVER = 0.13;
export const CHAIR = { wide: 0.5, deep: 0.95, across: 16, rows: 14 };
export type Rect = { x0: number; x1: number; z0: number; z1: number };
export type Stair = { u: number; region: RegionName };
export type Lane = P[];
type Common = {
	/** What lies over the field: light panels for people, heavy ones for the stage and lorries. */
	light: P[][];
	heavy: P[][];
	lanes: Lane[];
	stairs: Stair[];
	floor: P[];
};
export type Concert = Common & {
	use: "concert";
	stage: Rect;
	/** Whether people are all round it. */
	round: boolean;
	runway?: Rect;
	island?: Rect;
	desk: Rect;
	delays: P[];
	barriers: [P, P][];
	/** Four numbers for each chair. */
	chairs: number[];
	standing: number;
};
/** A covered floor with nothing on it: whoever fills it builds on `rooms`, which lie `high` over the field. */
export type Exhibition = Common & {
	use: "exhibition";
	rooms: P[][];
	high: number;
	/** In square metres, without what the mound takes. */
	area: number;
	/** A mound that cannot be taken away stands out of the floor: nothing goes within so many metres of its middle. */
	mound?: { at: P; round: number };
};
export type Event = Concert | Exhibition;
type Tell = (what: string, there: number | string, why: string) => void;

const inRect = ([x, z]: P, r: Rect, by = 0) =>
	x > r.x0 - by && x < r.x1 + by && z > r.z0 - by && z < r.z1 + by;
const cornersOf = ({ x0, x1, z0, z1 }: Rect): P[] => [
	[x0, z0],
	[x1, z0],
	[x1, z1],
	[x0, z1],
];
/** What one may build on: as far as the fence and the stands, less a strip along them. */
const roomOf = (asked: StadiumAsked, field: Field, less: number): P[] => {
	if (field.sport === "baseball") return groundOf(field, less);
	const r = field.ring.radius;
	return field.ring.line(-Math.min(less, r - 0.5));
};

/** The ways down from the stands: at aisles of the lowest decks, shared out over those that are open. */
function stairsOf(
	field: Field,
	regions: readonly Region[],
	people: number,
	open: (p: P) => boolean,
): Stair[] {
	const { ring } = field;
	const all = regions.flatMap(({ name, decks }) => {
		const deck = decks[0]!;
		return deck.aisles
			.slice(1, -1)
			.filter(
				(u) =>
					!deck.holes.some(
						(it) => it.what === "dock" && Math.abs(it.u - u) < it.half * 2.5,
					),
			)
			.filter((u) => open(ring.at(u, 0).at) && deck.rows[0]!.y < 6)
			.map((u): Stair => ({ u, region: name }));
	});
	const many = Math.min(all.length, clamp(Math.ceil(people / 700), 4, 24));
	return Array.from(
		{ length: many },
		(_, i) => all[Math.floor(((i + 0.5) * all.length) / many)]!,
	);
}
/** From a way in to a place, round what stands there: straight in first, then over. */
const laneOf = (field: Field, u: number, to: P): Lane => {
	const { at, out } = field.ring.at(u, 0);
	return [
		[at[0] + out[0] * 2, at[1] + out[1] * 2],
		[at[0] - out[0] * 7, at[1] - out[1] * 7],
		to,
	];
};

export function eventOf(
	asked: StadiumAsked,
	field: Field,
	regions: readonly Region[],
	docks: readonly number[],
	roofed: boolean,
	tell: Tell,
	note: (text: string) => void,
): Event | undefined {
	if (asked.use === "match") return;
	const { sport } = field;
	if (asked.use === "concert" && sport === "futsal") {
		tell(
			"use",
			"match",
			"the nets and lights of a futsal park leave no room for a stage and an audience",
		);
		return;
	}
	if (sport !== "futsal") {
		if (!roofed) note("no-roof");
		if (asked.turf === "natural")
			note(asked.use === "exhibition" ? "turf-exhibition" : "turf-concert");
		if (
			sport === "baseball" &&
			asked.mound === "fixed" &&
			!(asked.use === "concert" && asked.stageAt === "middle")
		)
			note("mound");
		if (!docks.length) note("no-dock");
		if (asked.lanes) note("track");
	}
	return asked.use === "concert"
		? concertOf(asked, field, regions, docks, tell, note)
		: exhibitionOf(asked, field, regions, docks);
}

function concertOf(
	asked: StadiumAsked,
	field: Field,
	regions: readonly Region[],
	docks: readonly number[],
	tell: Tell,
	note: (text: string) => void,
): Concert {
	const { sport } = field;
	const whole = roomOf(asked, field, 3);
	let room = whole;
	const zs = room.map((p) => p[1]);
	const [far, near] = [Math.min(...zs), Math.max(...zs)];
	const round = asked.stageAt === "middle";
	const wings = Math.min(7, asked.stageWide * 0.16);
	const fits = (r: Rect) =>
		cornersOf(r).every((p) => within(room, p)) && within(room, [0, r.z0]);
	let [wide, deep] = [asked.stageWide, asked.stageDeep];
	let at = asked.stageAt;
	if (at === "second" && sport !== "baseball") {
		at = "end";
		tell("stageAt", "end", "there is no second base on this field");
	}
	if (round) {
		const most = Math.min(wide, 26);
		if (most < wide)
			tell(
				"stageWide",
				most,
				"a stage that all look at from every side is small",
			);
		wide = most;
		deep = Math.min(deep, wide);
	}
	let stage: Rect | undefined;
	while (!stage) {
		const half = wide / 2;
		if (at === "end") {
			for (let z = far; z + deep < near - (near - far) * 0.35; z += 0.5) {
				const own = {
					x0: -half - wings,
					x1: half + wings,
					z0: z,
					z1: z + deep,
				};
				if (!fits(own)) continue;
				stage = { x0: -half, x1: half, z0: z, z1: z + deep };
				break;
			}
		} else {
			const front =
				at === "second"
					? -(ball.base * Math.SQRT2 + 5)
					: (sport === "baseball" ? -asked.centre * 0.46 : 0) + deep / 2;
			const own = {
				x0: -half - wings,
				x1: half + wings,
				z0: front - deep,
				z1: front,
			};
			if (fits(own))
				stage = { x0: -half, x1: half, z0: front - deep, z1: front };
		}
		if (stage || wide < 9) break;
		wide = Math.floor(wide * 0.92);
	}
	stage ??= { x0: -4, x1: 4, z0: far + 1, z1: far + 1 + Math.min(deep, 6) };
	const got = stage.x1 - stage.x0;
	if (!round && got < asked.stageWide - 0.01)
		tell("stageWide", got, "the field is no wider where the stage stands");
	const front = stage.z1;
	const long = near - front;
	const way =
		asked.runway > 0 && !round ? Math.min(asked.runway, long * 0.55) : 0;
	if (way && way < asked.runway - 0.01)
		tell("runway", Math.round(way), "it would leave no floor before its end");
	const runway: Rect | undefined = way
		? { x0: -1.6, x1: 1.6, z0: front, z1: front + way - 4 }
		: undefined;
	const island: Rect | undefined = way
		? { x0: -4.5, x1: 4.5, z0: front + way - 8, z1: front + way }
		: undefined;
	const small = got < 20;
	// From before a small stage nobody sees it from further off, or from far aside: the rest of the field stays free.
	if (small && !round) {
		const sides: [P, number][] = [
			[[1, 0], got * 2.2],
			[[-1, 0], got * 2.2],
			[[0, 1], front + 42],
		];
		for (const [n, out2] of sides) room = clipped(room, n, out2);
	}
	// Whoever mixes sits in the middle, where it sounds as it does for most.
	const out = small ? clamp(long * 0.35, 10, 20) : clamp(long * 0.4, 24, 46);
	const from = round
		? front + 20
		: Math.max(front + out, (island?.z1 ?? 0) + 12);
	const desk: Rect = {
		x0: small ? -2 : -5,
		x1: small ? 2 : 5,
		z0: from,
		z1: from + (small ? 3 : 6),
	};
	const delays: P[] = [];
	if (!small && !round)
		for (const d of [58, 104])
			if (long > d + 14)
				for (const s of [1, -1]) {
					const x = Math.min(24, got * 0.42);
					if (within(room, [s * x, front + d])) delays.push([s * x, front + d]);
				}
	const mound: P = [0, -ball.plate];
	const fixed = sport === "baseball" && asked.mound === "fixed";
	const things: Rect[] = [
		desk,
		...(runway ? [runway] : []),
		...(island ? [island] : []),
		...delays.map(([x, z]): Rect => ({
			x0: x - 1.6,
			x1: x + 1.6,
			z0: z - 1.6,
			z1: z + 1.6,
		})),
	];
	const pit = small ? 1.5 : 2.6;
	const free = (p: P, by: number) =>
		within(room, p) &&
		(round ? !inRect(p, stage!, pit + by) : p[1] > front + pit + by) &&
		!things.some((r) =>
			inRect(p, r, r === runway || r === island ? 1.6 : 1.2),
		) &&
		!(fixed && away(p, mound) < ball.moundRound + 0.8);
	const feet =
		asked.floor === "standing"
			? Infinity
			: asked.floor === "both"
				? front + Math.min(28, long * 0.4)
				: -Infinity;
	const chairs: number[] = [];
	if (asked.floor === "chairs" || asked.floor === "both")
		seated(
			room,
			stage,
			round,
			Math.max(
				feet === Infinity ? 0 : feet + 2,
				round ? far : front + pit + 1.4,
			),
			near,
			free,
			chairs,
		);
	let standing = 0;
	if (asked.floor !== "none" && asked.floor !== "chairs")
		for (
			let x = Math.min(...room.map((p) => p[0])) + 0.5;
			x < Math.max(...room.map((p) => p[0]));
			x++
		)
			for (let z = far + 0.5; z < Math.min(near, feet); z++)
				if (free([x, z], 0.4)) standing += ON_FIELD;
	// (A tenth is kept free, to get out by.)
	standing = Math.round(standing * 0.9);
	const barriers: [P, P][] = [];
	if (!round) {
		const edge = (z: number): [number, number] => {
			let x = 0;
			while (within(room, [x + 0.5, z]) && x < stage!.x1 + 14) x += 0.5;
			return [-x, x];
		};
		const first = front + pit;
		const [a, b] = edge(first);
		if (runway && island) {
			const g = 1.5;
			barriers.push(
				[
					[a, first],
					[runway.x0 - g, first],
				],
				[
					[runway.x0 - g, first],
					[runway.x0 - g, island.z0 - g],
				],
				[
					[runway.x0 - g, island.z0 - g],
					[island.x0 - g, island.z0 - g],
				],
				[
					[island.x0 - g, island.z0 - g],
					[island.x0 - g, island.z1 + g],
				],
				[
					[island.x0 - g, island.z1 + g],
					[island.x1 + g, island.z1 + g],
				],
			);
			barriers.push(
				[
					[island.x1 + g, island.z1 + g],
					[island.x1 + g, island.z0 - g],
				],
				[
					[island.x1 + g, island.z0 - g],
					[runway.x1 + g, island.z0 - g],
				],
				[
					[runway.x1 + g, island.z0 - g],
					[runway.x1 + g, first],
				],
				[
					[runway.x1 + g, first],
					[b, first],
				],
			);
		} else
			barriers.push([
				[a, first],
				[b, first],
			]);
		if (asked.floor !== "chairs" && asked.floor !== "none" && !small) {
			// A second rail, so that not all lean on the first.
			const z = front + Math.min(28, long * 0.4);
			const [c, e] = edge(z);
			const gap = (island ? island.x1 + 3 : 0) + 1.5;
			if (z < desk.z0 - 2 || asked.floor === "both")
				barriers.push(
					[
						[c, z],
						[-gap, z],
					],
					[
						[gap, z],
						[e, z],
					],
				);
		}
	} else {
		const g = pit;
		const c = cornersOf({
			x0: stage.x0 - g,
			x1: stage.x1 + g,
			z0: stage.z0 - g,
			z1: stage.z1 + g,
		});
		c.forEach((p, i) => barriers.push([p, c[(i + 1) % 4]!]));
	}
	const people = chairs.length / 4 + standing;
	const centre: P = [0, round ? (stage.z0 + stage.z1) / 2 : front];
	const stairs = stairsOf(
		field,
		regions,
		people,
		(p) => round || p[1] > front + 6,
	);
	if (people && !stairs.length && regions.length) note("no-stairs");
	const under: Rect = {
		x0: stage.x0 - wings - 3,
		x1: stage.x1 + wings + 3,
		z0: stage.z0 - 2,
		z1: stage.z1 + 1,
	};
	const lanes = docks.slice(0, 2).map((u) => {
		const s = Math.sign(field.ring.at(u, 0).at[0]) || 1;
		return laneOf(
			field,
			u,
			round
				? [s * (stage!.x1 + 2), centre[1]]
				: [s * (stage!.x1 + wings + 1), (stage!.z0 + stage!.z1) / 2],
		);
	});
	return {
		use: "concert",
		stage,
		round,
		...(runway && { runway }),
		...(island && { island }),
		desk,
		delays,
		barriers,
		chairs,
		standing,
		floor: room,
		light: people ? [cut(room, round ? undefined : stage.z1 - 0.5)] : [],
		heavy: [cornersOf(under)],
		lanes,
		stairs,
	};
}
/** What lies nearer than a line across. */
function cut(room: readonly P[], z: number | undefined): P[] {
	if (z === undefined) return [...room];
	return room.flatMap((a, i): P[] => {
		const b = room[(i + 1) % room.length]!;
		const [s, t] = [a[1] - z, b[1] - z];
		const between: P[] =
			s >= 0 !== t >= 0 ? [[a[0] + ((b[0] - a[0]) * s) / (s - t), z]] : [];
		return s >= 0 ? [a, ...between] : between;
	});
}
/** Blocks of chairs with ways between them; none of them has more in a row than may be. */
function seated(
	room: readonly P[],
	stage: Rect,
	round: boolean,
	from: number,
	to: number,
	free: (p: P, by: number) => boolean,
	out: number[],
) {
	const [w, l] = [CHAIR.across * CHAIR.wide, CHAIR.rows * CHAIR.deep];
	const [aisle, walk] = [1.4, 2.4];
	const half = Math.max(...room.map((p) => Math.abs(p[0])));
	const across = Math.ceil(half / (w + aisle));
	const lines: { z: number; turn: number }[] = [];
	const rows = (start: number, end: number, s: 1 | -1) => {
		for (let b = 0; ; b++) {
			for (let r = 0; r < CHAIR.rows; r++) {
				const z = start + s * (b * (l + walk) + r * CHAIR.deep + 0.5);
				if (s > 0 ? z > end : z < end) return;
				lines.push({ z, turn: s > 0 ? Math.PI : 0 });
			}
		}
	};
	if (round) {
		rows(stage.z1 + 4, to, 1);
		rows(stage.z0 - 4, from, -1);
	} else rows(from, to, 1);
	for (const { z, turn } of lines)
		for (let b = -across; b < across; b++) {
			const x0 = b * (w + aisle) + aisle / 2;
			let run: number[] = [];
			const close = () => {
				// (Two chairs by themselves are none.)
				if (run.length >= 4) for (const x of run) out.push(x, 0.13, z, turn);
				run = [];
			};
			for (let i = 0; i < CHAIR.across; i++) {
				const x = x0 + (i + 0.5) * CHAIR.wide;
				if (free([x, z], 0.6)) run.push(x);
				else close();
			}
			close();
		}
}

function exhibitionOf(
	asked: StadiumAsked,
	field: Field,
	regions: readonly Region[],
	docks: readonly number[],
): Exhibition {
	const { sport } = field;
	const futsal = sport === "futsal";
	const rooms: P[][] = futsal
		? parkOf(asked).middles.map(([x, z]): P[] =>
				cornersOf({
					x0: x - asked.courtWide / 2 - 1,
					x1: x + asked.courtWide / 2 + 1,
					z0: z - asked.courtLong / 2 - 1.5,
					z1: z + asked.courtLong / 2 + 1.5,
				}),
			)
		: [roomOf(asked, field, 5)];
	const mound =
		sport === "baseball" && asked.mound === "fixed"
			? { at: [0, -ball.plate] as P, round: ball.moundRound + 1.2 }
			: undefined;
	return {
		use: "exhibition",
		rooms,
		high: COVER,
		area:
			rooms.reduce((sum, room) => sum + areaOf(room), 0) -
			(mound ? Math.PI * mound.round ** 2 : 0),
		...(mound && { mound }),
		floor: rooms[0]!,
		light: rooms,
		heavy: [],
		// (Plates from the docks to the edge of the floor, and no further.)
		lanes: futsal
			? []
			: docks.slice(0, 2).map((u) => laneOf(field, u, [0, 0]).slice(0, 2)),
		stairs: futsal ? [] : stairsOf(field, regions, 7000, () => true),
	};
}
/** Whether a place in the stands still sees the stage from before it. */
export function seesStage(
	asked: StadiumAsked,
	{ stage, round }: Concert,
	x: number,
	z: number,
) {
	if (round) return true;
	const a = (Math.atan2(Math.abs(x), z - stage.z1) * 180) / Math.PI;
	return a <= asked.wrap;
}
