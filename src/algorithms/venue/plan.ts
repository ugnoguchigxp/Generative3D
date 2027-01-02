/**
 * Works out where all of a venue goes: the walls, the stage, the rows and how high each lies, the galleries over one
 * another, the ways in. What does not go together is made to fit, and `told` says what was changed and why.
 */
import { randomOf } from "../random";
import { clamp, mix, smooth } from "../vector";
import {
	type Band,
	bandOf,
	LEAST,
	EYE,
	raked,
	type Sector,
	type Strip,
	STEP,
	stripAt,
	under,
} from "./band";
import {
	across,
	Curve,
	cut,
	finer,
	inset,
	meeting,
	Outline,
	type P,
	rounded,
} from "./outline";
import {
	fill,
	type Filling,
	type Run,
	type Seat,
	standsOn,
	type Step,
	stepsOf,
} from "./seating";
import { doorsOf } from "./doors";
import type { VenueAsked } from "./values";

export type Told = { what: string; there: number | string; why: string };
/** Something that stands on the floor and is walked round: its middle, half its size, how far it is turned. */
export type Thing = {
	what: "pillar" | "column" | "bar" | "booth" | "organ" | "stair";
	at: P;
	half: P;
	/** The floor it stands on, and where it ends if that is not the ceiling. */
	y?: number;
	top?: number;
};
/** A way out: the middle of its sill, the way into the room, and where it leads. */
export type Door = {
	at: readonly [x: number, y: number, z: number];
	into: P;
	wide: number;
	high: number;
	to: "foyer" | "street" | "backstage";
	/** Open, with something built behind it; or a shutter. */
	open?: boolean;
	shutter?: boolean;
	of: string;
};
export type Gallery = { band: Band; boxes: boolean; walls: number[] };
export type VenuePlan = {
	asked: VenueAsked;
	seed: number;
	told: Told[];
	walls: Outline;
	/** Where the room ends at the stage's side. */
	front: number;
	/** The boards seen from above, from the front on the left round to the back on the left. */
	deck: P[];
	/** Behind an opening: how far the boards come out before it. */
	apron: number;
	/** The first row's place; the row's radius. */
	first: number;
	radius: number;
	floor?: Band;
	around?: Band;
	galleries: Gallery[];
	things: Thing[];
	doors: Door[];
	seats: Seat[];
	runs: Run[];
	steps: Step[];
	/** People that stand on the floor. */
	standing: number;
	high: number;
};

/** People to a square metre where they stand: 500 on 168 m² in one house, 180 on 49 m² in another. */
const CROWD = 3;
const HEAD = 2.3;
const THICK = 0.3;
const BOX = 2.3;

type Instead = <K extends keyof VenueAsked>(
	what: K,
	there: VenueAsked[K],
	why: string,
) => void;
/** What cannot be had together gives way before anything is laid out. `side`: what an opening leaves beside it. */
function reconciled(asked: VenueAsked, instead: Instead, side: number) {
	const opening = asked.frame === "proscenium";
	if (opening && asked.around)
		instead("around", 0, "nobody sits behind an opening");
	if (opening && asked.organ === "yes")
		instead("organ", "no", "behind an opening there is no wall for it");
	if (asked.floor === "standing" && asked.plan === "polygon" && asked.around)
		instead("floor", "fixed", "blocks round a stage are of seats");
	if (!opening && asked.pit) instead("pit", 0, "a pit lies before an opening");
	const most = asked.wide - 2 * side;
	if (asked.stageWide > most)
		instead("stageWide", most, "the room is no wider");
	if (asked.pit > asked.long * 0.3)
		instead("pit", asked.long * 0.3, "the room is too short for it");
	if (asked.boxes > asked.tiers)
		instead("boxes", asked.tiers, "there are no more galleries");

	// A gallery leaves the middle of the room open.
	const rows = Math.floor((asked.long * 0.5 - 1.2) / asked.pitch);
	const beside = Math.floor((asked.wide * 0.27 - 1.08) / asked.pitch);
	if (asked.tiers && (rows < 1 || (asked.boxes && BOX > asked.wide * 0.27))) {
		instead("tiers", 0, "the room is too small for a gallery");
		instead("boxes", 0, "there is no gallery");
	}
	if (asked.tiers && asked.tierDeep > rows)
		instead("tierDeep", rows, "the room is too short for more");
	if (asked.tiers && asked.tierSide > Math.max(0, beside))
		instead("tierSide", Math.max(0, beside), "the room is too narrow for more");
}

/** How many stand in it, when it is full. */
function crowdIn({ asked, things, walls, galleries }: VenuePlan) {
	let standing = 0;
	if (
		asked.floor === "standing" &&
		!(asked.plan === "polygon" && asked.around > 0)
	) {
		const taken = things.reduce(
			(sum, { half: own }) => sum + 4 * own[0] * own[1],
			0,
		);
		let area = 0;
		for (let z = 0.35; z < asked.long; z += 0.1)
			area += 0.1 * 2 * walls.half(z);
		standing = Math.round((area - taken) * CROWD * 0.9);
	}
	if (asked.upstairs === "standing")
		for (const { band, boxes } of galleries) {
			if (boxes) continue;
			let area = 0;
			for (let i = 0; i < band.curve.last; i++) {
				const deep = (band.reach[i]! + band.reach[i + 1]!) / 2;
				const { at: a } = band.curve.at(i, deep / 2);
				const { at: b } = band.curve.at(i + 1, deep / 2);
				area += deep * Math.hypot(b[0] - a[0], b[1] - a[1]);
			}
			// (There they stand two or three deep along the rail, and walk behind.)
			standing += Math.round(area * CROWD * 0.6);
		}
	return standing;
}

export function planned(given: VenueAsked, seed: number): VenuePlan {
	const asked = { ...given };
	const told: Told[] = [];
	const instead: Instead = (what, there, why) => {
		const own =
			typeof there === "number" ? Math.round(there * 100) / 100 : there;
		if (asked[what] === own) return;
		asked[what] = own as (typeof asked)[typeof what];
		told.push({ what, there: own, why });
	};
	const chance = randomOf(seed, 71);
	const opening = asked.frame === "proscenium";
	const side = opening ? 1.2 : 0;
	reconciled(asked, instead, side);

	const { stageWide, stageDeep, stageHigh, pit, long, pitch } = asked;
	const half = asked.wide / 2;
	const wing = stageWide / 2;
	const apron = opening ? (pit ? 2 : 1.4) : 0;
	const behind = opening
		? 0
		: (asked.around ? asked.around * pitch + 1.25 : 0) +
			(asked.organ === "yes" ? 1.5 : 0);
	const front = opening ? -apron : -stageDeep - behind;

	if (asked.plan === "fan") {
		const least = wing + side + 0.2;
		const wanted = Math.tan((asked.splay * Math.PI) / 180);
		const slope = Math.min(
			wanted,
			Math.max(0, (half - least) / (long - front)),
		);
		if (slope < wanted - 1e-6)
			instead(
				"splay",
				Math.floor((Math.atan(slope) * 1800) / Math.PI) / 10,
				"the walls would meet the stage",
			);
	}
	const walls = new Outline(outlineOf(asked, front, side));
	const deep = stageDeep;
	// Boards that narrow to the back throw the sound out into the room.
	const narrow =
		!opening && ["orchestra", "piano"].includes(asked.set) && deep > 5
			? 0.82
			: 1;
	const back = wing * narrow;
	const round = asked.plan === "polygon" && asked.around > 0;

	const plain = stageHigh > 0.2 ? 1.9 : 1.3;
	const first = (pit ? pit + 1.6 : plain) + 0.03 * asked.wide * asked.bend;
	const radius = bent(asked, walls, first);

	const things: Thing[] = [];
	const seats: Seat[] = [];
	const runs: Run[] = [];
	const steps: Step[] = [];
	const focus: P = [0, -Math.min(2, deep / 3)];
	const awayFrom =
		(curve: Curve, u: number, [x, z]: P) =>
		(off: number) => {
			const { at } = curve.at(u, off);
			return Math.hypot(at[0] - x, at[1] - z);
		};
	const over = asked.sight / 100;

	if (asked.organ === "yes") {
		const wide = Math.min(stageWide * 0.32, walls.half(front + 1.6) - 1.6);
		things.push({ what: "organ", at: [0, front + 0.75], half: [wide, 0.75] });
	}
	const blocked = (x: number, z: number) =>
		things.some(
			({ at, half: own }) =>
				Math.abs(x - at[0]) < own[0] + 0.32 &&
				Math.abs(z - at[1]) < own[1] + 0.35,
		);
	const take = (band: Band, own: Filling) => {
		const filled = fill(band, { blocked, ...own });
		seats.push(...filled.seats);
		runs.push(...filled.runs);
		steps.push(...stepsOf(band, own.beside ? filled.ends : undefined));
	};

	// What stands on the floor.
	for (const at of pillarsOf(asked, chance))
		things.push({ what: "pillar", at, half: [0.17, 0.17] });
	// Where the floor steps up, the bar and the desk stand on top of it, along the back.
	const raised = asked.floor === "standing" && asked.steps > 0;
	if (asked.bar === "yes" && (raised || asked.plan !== "box")) {
		const reach = clamp(asked.wide * 0.2, 1.7, 4.5);
		things.push({
			what: "bar",
			at: [walls.half(long - 0.4) - 0.5 - reach, long - 0.85],
			half: [reach, 0.85],
		});
	} else if (asked.bar === "yes") {
		const reach = clamp(long * 0.34, 1.8, 6);
		const z = long - 0.7 - reach / 2;
		things.push({
			what: "bar",
			at: [walls.half(z) - 0.85, z],
			half: [0.85, reach / 2],
		});
	}
	if (asked.floor === "standing") {
		const wide = clamp(asked.wide * 0.14, 0.9, 2.2);
		const aside =
			asked.bar === "yes"
				? raised || asked.plan !== "box"
					? -asked.wide * 0.12
					: asked.wide < 12
						? -0.4
						: 0
				: 0;
		things.push({ what: "booth", at: [aside, long - 0.75], half: [wide, 0.7] });
	}

	// The floor, and what is round the stage.
	let floor: Band | undefined;
	let around: Band | undefined;
	let deck: P[] = [
		[-wing, 0],
		[wing, 0],
		[back, -deep],
		[-back, -deep],
	];
	if (round) {
		const made = blocksRound(asked, walls, first, [wing, back], chance);
		floor = made.band;
		deck = cut(made.line, [0, 0], [0, 1]);
		take(floor, { seat: asked.seat, kind: "fixed", towards: [0, -deep / 2] });
	} else {
		if (raised) {
			floor = standingFloor(asked, walls, radius);
			steps.push(...stepsOf(floor));
			for (const own of things) own.y = stripAt(floor, own.at)?.y ?? 0;
		}
		if (asked.floor !== "standing") {
			const curve = meeting(walls, across(walls, first, radius));
			const middle = curve.last / 2;
			const strips = rowsTo(long - first, pitch);
			floor = bandOf({
				name: "floor",
				curve,
				walls,
				sectors: [
					{
						from: 0,
						to: curve.last,
						foot: 0,
						aisles: [],
						strips: raked(strips, 0, {
							over,
							focus: stageHigh + 0.1,
							away: awayFrom(curve, middle, focus),
							level: asked.floor === "loose",
						}),
					},
				],
			});
			take(floor, {
				seat: asked.floor === "loose" ? Math.max(asked.seat, 0.5) : asked.seat,
				kind: asked.floor === "loose" ? "chair" : "fixed",
				beside: asked.wide > 9 ? 1.25 : 0.95,
			});
		}
		if (asked.around) {
			const line = rounded(
				[
					[-wing, 0],
					[-back, -deep],
					[back, -deep],
					[wing, 0],
				],
				1.2,
			);
			const curve = meeting(walls, finer(line, 0.5));
			const base = stageHigh + 2.3;
			around = bandOf({
				name: "around",
				curve,
				walls,
				sectors: [
					{
						from: 0,
						to: curve.last,
						foot: 0,
						aisles: [],
						strips: raked(
							plainRows(
								Math.ceil(Math.max(...reaches(walls, curve)) / pitch),
								pitch,
							),
							base,
							{
								over,
								focus: stageHigh,
								away: awayFrom(curve, curve.last / 2, [0, -deep / 2]),
							},
						),
					},
				],
			});
			take(around, {
				seat: asked.seat,
				kind: "fixed",
				towards: [0, -deep / 2],
			});
		}
	}

	// The galleries, each as low as those under it let it be; the first higher, where there is room, if it hangs far out.
	const lower = [floor, around].filter((b) => b !== undefined);
	const stack = (extra: number) => {
		const all: { band: Band; boxes: boolean }[] = [];
		const below = (p: P) =>
			floorUnder([...lower, ...all.map((it) => it.band)], p);
		for (let t = 0; t < asked.tiers; t++) {
			const boxes = t < asked.boxes;
			const curve = galleryLine(asked, walls, { front, first, radius, boxes });
			const reach = reaches(walls, curve);
			const deep = asked.tierDeep * pitch + 1.6;
			const strips: Bare[] = boxes
				? [{ from: 0, to: BOX + 0.4, use: "boxes" as const }]
				: asked.upstairs === "standing"
					? [
							{ from: 0, to: Math.min(deep, 2.1), use: "stand" as const },
							...(deep > 3.2
								? [{ from: 2.1, to: deep, use: "stand" as const, jump: 0.2 }]
								: []),
						]
					: [
							...plainRows(asked.tierDeep, pitch),
							{
								from: asked.tierDeep * pitch,
								to: asked.tierDeep * pitch + 1.6,
								use: "walk" as const,
							},
						];
			const bandAt = (base: number) =>
				bandOf({
					name: `gallery ${t + 1}`,
					curve,
					walls,
					thick: THICK,
					sectors: [
						{
							from: 0,
							to: curve.last,
							foot: 0,
							aisles: [],
							strips: raked(strips, base, {
								over: Math.max(over, 0.05),
								focus: stageHigh,
								away: awayFrom(curve, curve.last / 2, focus),
							}),
						},
					],
				});
			let base = Math.max(
				stageHigh + (boxes ? 1.7 : 2.4),
				all.at(-1)?.band.sectors[0]!.strips[0]!.low ?? 0,
			);
			let band = bandAt(base);
			// (How far it climbs goes by how high it lies: a few rounds, and both agree.)
			for (let k = 0; k < 4; k++) {
				const [sector] = band.sectors as [Sector];
				let short = -Infinity;
				for (let i = 0; i <= curve.last; i++)
					for (const off of [
						0.02,
						...sector.strips.flatMap((s) => [s.from + 0.02, s.to - 0.02]),
					]) {
						if (off > reach[i]! + 0.01) continue;
						const { at } = curve.at(i, off);
						short = Math.max(
							short,
							below(at) + HEAD - under(band, sector, off),
						);
					}
				// Whoever sits at the very back still sees a head taller than the tallest on the stage.
				if (floor && !t && !round) {
					const { at } = curve.at(curve.last / 2);
					const eye = below([0, long - 2.4]) + EYE;
					const line = mix(stageHigh + 2.6, eye, clamp(at[1] / (long - 2.4)));
					short = Math.max(short, line - under(band, sector, 0));
				}
				if (Math.abs(short) < 0.005 || (short < 0 && k === 0)) break;
				base = Math.round((base + short) * 100) / 100;
				band = bandAt(base);
			}
			if (!t && extra) band = bandAt(Math.round((base + extra) * 100) / 100);
			all.push({ band, boxes });
		}
		const [lowest] = all;
		const deepest = lowest ? Math.max(...lowest.band.reach) : 0;
		const gap = lowest
			? under(lowest.band, lowest.band.sectors[0]!, 0) -
				floorUnder(lower, lowest.band.curve.at(lowest.band.curve.last / 2).at)
			: 1;
		return {
			all,
			deepest,
			gap,
			top: Math.max(0, ...all.map(({ band }) => topOf(band))),
		};
	};
	// Beranek: no deeper than the height left open before it in a hall for music, twice that in an opera house. (Between them, where all comes from loudspeakers: judged by eye.)
	const least = opening ? 2 : asked.floor === "standing" ? 1.5 : 1;
	let stacked = stack(0);
	const short = stacked.deepest / least - stacked.gap;
	const spare = asked.high - 2.6 - stacked.top;
	if (asked.tiers && short > 0.05 && spare > 0.1)
		stacked = stack(Math.min(short, spare * 0.75));
	if (asked.tiers && stacked.deepest > least * stacked.gap * 1.25)
		told.push({
			what: "tierDeep",
			there: Math.round((stacked.deepest / stacked.gap) * 10) / 10,
			why: `times the height left open before it is how far the lowest gallery hangs over: no more than ${least} is good to hear under`,
		});
	const galleries = stacked.all.map(({ band, boxes }): Gallery => {
		const own: Gallery = {
			band,
			boxes,
			walls: boxes ? boxWalls(band.curve) : [],
		};
		if (boxes) seats.push(...boxSeats(band, own.walls, focus));
		else if (asked.upstairs === "seats")
			take(band, { seat: asked.seat, kind: "fixed", towards: focus });
		else {
			things.push(...columnsUnder(band, (p) => floorUnder(lower, p)));
			const up =
				asked.tierSide || asked.plan !== "box"
					? undefined
					: loftStair(band, walls, (p) => floorUnder(lower, p));
			if (up) things.push(up);
		}
		lower.push(band);
		return own;
	});

	const top = Math.max(0, ...lower.map(topOf));
	const need = Math.max(
		top + 2.5,
		stageHigh + 2,
		opening ? asked.openHigh + stageHigh + 1.2 : 0,
	);
	if (asked.high < need)
		instead(
			"high",
			Math.ceil(need * 10) / 10,
			"the rows at the top need the room",
		);
	if (opening && asked.fly < asked.openHigh + stageHigh + 1.5)
		instead(
			"fly",
			asked.openHigh + stageHigh + 1.5,
			"the opening is higher than that",
		);

	const plan: VenuePlan = {
		asked,
		seed,
		told,
		walls,
		front,
		deck,
		apron,
		first,
		radius,
		...(floor && { floor }),
		...(around && { around }),
		galleries,
		things,
		doors: [],
		seats,
		runs,
		steps,
		standing: 0,
		high: asked.high,
	};
	plan.standing = crowdIn(plan);
	plan.doors = doorsOf(plan);
	return plan;
}

/** The walls, from the front on the right round the back to the front on the left. */
function outlineOf(
	{ plan, wide, long, splay, stageWide }: VenueAsked,
	front: number,
	side: number,
): P[] {
	const half = wide / 2;
	const both = (right: readonly P[]): P[] => [
		...right,
		...right.toReversed().flatMap(([x, z]): P[] => (x > 1e-6 ? [[-x, z]] : [])),
	];
	switch (plan) {
		case "fan": {
			const slope = Math.tan((splay * Math.PI) / 180);
			return both([
				[half - slope * (long - front), front],
				[half, long],
			]);
		}
		case "horseshoe": {
			const near = Math.min(half, stageWide / 2 + side);
			const turn = Math.max(long - half * 0.95, front + (long - front) * 0.45);
			const right = Array.from({ length: 13 }, (_, i): P => {
				const t = i / 12;
				return [
					mix(near, half, Math.sin((t * Math.PI) / 2)),
					mix(front, turn, t),
				];
			});
			for (let i = 1; i <= 16; i++) {
				const a = (i / 16) * (Math.PI / 2);
				right.push([half * Math.cos(a), turn + (long - turn) * Math.sin(a)]);
			}
			return both(right);
		}
		case "polygon": {
			const far = long - front;
			return both([
				[Math.max(half * 0.55, stageWide / 2), front],
				[half, front + far * 0.36],
				[half, front + far * 0.66],
				[half * 0.5, long],
			]);
		}
		default:
			return both([
				[half, front],
				[half, long],
			]);
	}
}
/** How large the circle is that the first row lies on: not so small that its ends run into the stage or the pit. */
function bent(
	{ bend, stageDeep, pit, stageWide }: VenueAsked,
	walls: Outline,
	first: number,
) {
	if (bend < 0.02) return 2000;
	const least = (half: number, sag: number) =>
		(half * half + sag * sag) / (2 * sag);
	return Math.max(
		(first + stageDeep * 0.35) / bend,
		least(walls.half(first), Math.max(0.2, first - 0.6)),
		pit ? least(stageWide / 2 + 0.5, 0.9) : 0,
	);
}
const reaches = (walls: Outline, curve: Curve) =>
	curve.points.map((p, i) => walls.reach(p[0], p[1], curve.outs[i]!));

const floorUnder = (bands: readonly Band[], p: P) =>
	Math.max(0, ...bands.map((band) => stripAt(band, p)?.y ?? 0));
/** How high the highest floor of a band is that there is room for. */
const topOf = (band: Band) =>
	Math.max(
		...band.sectors.map(({ strips, from, to }) => {
			const far = Math.max(...band.reach.slice(from, to + 1));
			return strips.findLast((s) => s.from + LEAST <= far)?.high ?? 0;
		}),
	);

type Bare = Omit<Strip, "low" | "high">;
const plainRows = (many: number, pitch: number): Bare[] =>
	Array.from({ length: many }, (_, k) => ({
		from: k * pitch,
		to: (k + 1) * pitch,
		use: "row",
	}));
/** Rows as far as the wall, a way across behind each twenty at the most, and one behind them all. */
function rowsTo(far: number, pitch: number): Bare[] {
	const room = far - 1.5;
	const parts = Math.max(1, Math.ceil(Math.floor(room / pitch) / 20));
	const many = Math.floor((room - (parts - 1) * 1.25) / pitch);
	const out: Bare[] = [];
	let at = 0;
	for (let part = 0; part < parts; part++) {
		const own =
			Math.floor((many * (part + 1)) / parts) -
			Math.floor((many * part) / parts);
		for (let k = 0; k < own; k++, at += pitch)
			out.push({ from: at, to: at + pitch, use: "row" });
		const deep = part < parts - 1 ? 1.25 : 60;
		out.push({ from: at, to: at + deep, use: "walk" });
		at += deep;
	}
	return out;
}

/** The line that a gallery's front goes along. */
function galleryLine(
	{ long, pitch, tierDeep, tierSide, frame, plan, stageWide }: VenueAsked,
	walls: Outline,
	{
		front,
		first,
		radius,
		boxes,
	}: { front: number; first: number; radius: number; boxes: boolean },
) {
	const deep = boxes ? BOX : tierDeep * pitch + 1.2;
	if (!boxes && !tierSide) {
		const z = long - deep;
		return meeting(walls, across(walls, z, radius + z - first));
	}
	const beside = boxes ? BOX : tierSide * pitch + 1.08;
	// (In a broad room it begins further back: beside the opening one sees nothing of the stage.)
	const start =
		frame !== "proscenium"
			? 0.5
			: plan === "horseshoe"
				? front
				: front +
					clamp(
						(walls.half(front + 1) - beside - stageWide / 2) * 1.25,
						0.5,
						(long - deep - front) * 0.4,
					);
	const shape = inset(walls.corners, (_, out) =>
		out[1] < -0.9
			? start - front
			: mix(beside, deep, smooth(0.3, 0.95, out[1])),
	);
	const at = shape.findIndex(
		([x, z], i) =>
			x > 0 &&
			Math.abs(z - start) < 1e-3 &&
			Math.abs(shape[(i + shape.length - 1) % shape.length]![1] - start) < 1e-3,
	);
	const line = [...shape.slice(at), ...shape.slice(0, at)];
	return meeting(walls, finer(rounded(line, 1.6), 0.5));
}

/** Where the walls between the boxes stand, about 1.9 m from one another at the front. */
function boxWalls(curve: Curve) {
	const long = [0];
	for (let i = 1; i <= curve.last; i++) {
		const [a, b] = [curve.points[i - 1]!, curve.points[i]!];
		long.push(long[i - 1]! + Math.hypot(b[0] - a[0], b[1] - a[1]));
	}
	const all = long.at(-1)!;
	// (An odd number: one box lies right in the middle.)
	const many = 2 * Math.round((all / 1.9 - 1) / 2) + 1;
	return Array.from({ length: many + 1 }, (_, k) => {
		const wanted = (all * k) / many;
		const i = clamp(
			long.findIndex((s) => s >= wanted - 1e-6),
			1,
			curve.last,
		);
		return i - 1 + (wanted - long[i - 1]!) / (long[i]! - long[i - 1]!);
	});
}
/** Two chairs at the front of each box, and two behind, a little apart. */
function boxSeats(band: Band, walls: readonly number[], to: P): Seat[] {
	const y = band.sectors[0]!.strips[0]!.low;
	return walls.slice(1).flatMap((u, k) => {
		const from = walls[k]!;
		return [0, 1].flatMap((row) => {
			const off = 0.5 + row * 0.85;
			return [0.29, 0.71]
				.map((t): Seat => {
					const { at, out } = band.curve.at(mix(from, u, row ? 1 - t : t), off);
					const straight = Math.atan2(-out[0], -out[1]);
					const by = Math.atan2(to[0] - at[0], to[1] - at[1]) - straight;
					const turn =
						straight + clamp(Math.atan2(Math.sin(by), Math.cos(by)), -0.6, 0.6);
					return {
						at: [at[0], y, at[1]],
						turn,
						kind: "chair",
						band: band.name,
						row,
					};
				})
				.filter((seat) => standsOn(band, seat));
		});
	});
}

/** The line round the stage, and blocks of rows outward from it, those far out stepped above the ones before them. */
function blocksRound(
	{ stageDeep, stageHigh, pitch, sight }: VenueAsked,
	walls: Outline,
	first: number,
	[wing, back]: readonly [number, number],
	chance: () => number,
) {
	const corners: P[] = [
		[wing + 0.6, first],
		[-wing - 0.6, first],
		[-back, -stageDeep],
		[back, -stageDeep],
	];
	const line = finer(rounded(corners, 2.6, true, 0.07), 0.6);
	const angle = (out: P) => Math.atan2(out[0], out[1]);
	const ring = new Curve([...line, line[0]!], true);
	// It begins at the back on the right, where the blocks beside the stage meet those behind it.
	const cuts = [2.2, 1.28, 0.42, -0.42, -1.28, -2.2];
	const near = (wanted: number, list: readonly P[]) =>
		list.reduce(
			(best, out, i) =>
				Math.abs(angle(out) - wanted) < Math.abs(angle(list[best]!) - wanted)
					? i
					: best,
			0,
		);
	const begin = near(cuts[0]!, ring.outs.slice(0, -1));
	const turned = [...line.slice(begin), ...line.slice(0, begin)];
	const curve = meeting(walls, [...turned, turned[0]!], true);
	const at = cuts.map((wanted, k) => (k ? near(wanted, curve.outs) : 0));
	const reach = reaches(walls, curve);
	const middleOf = (from: number, to: number) => (from + to) / 2;
	const over = sight / 100;
	// Both sides alike: what chance has is had once.
	const early = 5 + Math.floor(chance() * 3);
	const late = early + 3 + Math.floor(chance() * 2);
	const names = [
		"side",
		"corner",
		"front",
		"corner",
		"side",
		"behind",
	] as const;
	const sectors = names.map((name, k): Sector => {
		const [from, to] = [at[k]!, k === 5 ? curve.last : at[k + 1]!];
		const far = Math.max(...reach.slice(from, to + 1));
		const low = name === "front" || name === "corner";
		const strips: Bare[] = [];
		let off = 0;
		let jump = 0;
		const breaks =
			name === "front"
				? [late]
				: name === "corner"
					? [early, early + 7]
					: name === "side"
						? [4]
						: [];
		for (let row = 1; off + 0.35 < far; row++) {
			strips.push({
				from: off,
				to: off + pitch,
				use: "row",
				...(jump && { jump }),
			});
			jump = 0;
			off += pitch;
			if (breaks.includes(row) && far - off > 5.5) {
				// The blocks at the corners stand higher over their way than the one in the middle does.
				jump = name === "corner" ? 1.35 : name === "front" ? 1 : 0.8;
				const deep = 1.25 + 0.29 * (Math.ceil(jump / STEP) - 1);
				strips.push({ from: off, to: off + deep, use: "walk" });
				off += deep;
			}
		}
		const middle = middleOf(from, to);
		return {
			from,
			to,
			foot: 0,
			aisles: [{ u: middle, from: 0 }],
			strips: raked(strips, low ? 0 : stageHigh + 2.3, {
				over,
				focus: stageHigh + (low ? 0.1 : 0),
				up: low ? 0.36 : 0.42,
				away: (d) => {
					const { at: p } = curve.at(middle, d);
					return Math.hypot(p[0], p[1] + (low ? 2 : stageDeep / 2));
				},
			}),
		};
	});
	return {
		band: bandOf({ name: "floor", curve, walls, closed: true, sectors }),
		line,
	};
}

/** A floor that steps up to the back: the first part the deepest, right before the stage. */
function standingFloor(
	{ long, wide, steps, stepHigh, bend }: VenueAsked,
	walls: Outline,
	radius: number,
): Band {
	const from = 0.6;
	const near = Math.max(3.2, long * (steps > 2 ? 0.34 : 0.55));
	const curve = meeting(
		walls,
		across(walls, from, bend < 0.02 ? 2000 : radius),
	);
	const room = long - near;
	// (The last is as deep as the desk and the bar need it to be.)
	const last = steps > 1 ? Math.max(room / steps, 3.1) : room;
	const each = steps > 1 ? (room - last) / (steps - 1) : 0;
	const strips = Array.from({ length: steps + 1 }, (_, k): Strip => {
		const at = (n: number) => (n ? near + (n - 1) * each : from) - from;
		return {
			from: at(k),
			to: k === steps ? 60 : at(k + 1),
			low: k * stepHigh,
			high: k * stepHigh,
			use: "stand",
		};
	});
	// A way up along both walls, and one in the middle of a broad room.
	const half = walls.half(long * 0.6) - 0.75;
	const us = [half, ...(wide > 15 ? [0.12 * wide] : []), -half].flatMap((x) => {
		const on = curve.under([x, long * 0.6]);
		return on ? [on.u] : [];
	});
	return bandOf({
		name: "floor",
		curve,
		walls,
		sectors: [
			{
				from: 0,
				to: curve.last,
				foot: 0,
				strips,
				aisles: us.map((u) => ({ u, from: 0 })),
			},
		],
	});
}
/** What carries a gallery that people stand on. */
function columnsUnder(band: Band, floor: (p: P) => number): Thing[] {
	const { curve } = band;
	let long = 0;
	let next = 2.4;
	const all: Thing[] = [];
	for (let i = 1; i <= curve.last; i++) {
		const [a, b] = [curve.points[i - 1]!, curve.points[i]!];
		long += Math.hypot(b[0] - a[0], b[1] - a[1]);
		if (long < next || band.reach[i]! < 1.2) continue;
		next = long + 4.6;
		const { at } = curve.at(i, 0.3);
		if (band.walls.depth(...at) < 1) continue;
		all.push({
			what: "column",
			at,
			half: [0.09, 0.09],
			y: floor(at),
			top: under(band, band.sectors[0]!, 0.3),
		});
	}
	return all;
}

/** A flight of steps in the room itself, along the wall on the left, up to the front of a loft at the back. */
export const LOFT = { wide: 1.05, going: 0.26, rise: 0.185 };
function loftStair(
	band: Band,
	walls: Outline,
	floor: (p: P) => number,
): Thing | undefined {
	const end = band.curve.points.at(-1)!;
	const top = band.sectors[0]!.strips[0]!.low;
	const x = -walls.half(end[1]) + LOFT.wide / 2 + 0.03;
	const y = floor([x, end[1] - 2]);
	const long = Math.ceil((top - y) / LOFT.rise) * LOFT.going;
	if (end[1] - long < 2.2) return undefined;
	return {
		what: "stair",
		at: [x, end[1] - long / 2],
		half: [LOFT.wide / 2, long / 2],
		y,
		top,
	};
}

function pillarsOf(
	{ pillars, wide, long }: VenueAsked,
	chance: () => number,
): P[] {
	const rows = Math.ceil(pillars / 2);
	return Array.from({ length: pillars }, (_, i): P => {
		const row = Math.floor(i / 2);
		// (One alone stands well forward: it was there before the stage was.)
		const z =
			(pillars === 1 ? long * 0.3 : (long * (row + 1)) / (rows + 1)) +
			(chance() - 0.5) * 0.3;
		return [(i % 2 || pillars === 1 ? -1 : 1) * wide * 0.29, z];
	});
}
