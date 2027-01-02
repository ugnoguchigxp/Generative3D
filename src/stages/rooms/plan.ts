/**
 * A room of any kind as a stage: what is asked for makes the room (../../rooms), and where one stands, goes and looks
 * from in it follows from how it came out. All of that is called the same in every room, so that a work can change its
 * room and stay as it is; only what is on the table and at it is not there where the table is left out, and in a hall
 * without one two more can stand. This is where a work plays indoors, if nothing speaks against it.
 */
import {
	boundsOf,
	ceilingOf,
	inside,
	type P,
	type RoomPlan,
	toWalls,
} from "../../algorithms/rooms";
import { outsideValues } from "../../algorithms/outside";
import { mended, type Values } from "../../algorithms/values";
import type { StagePlan } from "../../play";
import {
	type Planned,
	planRoom,
	roomAsked,
	type RoomValues,
	roomValues,
	styles as defaults,
} from "../../rooms";
import { casesIn } from "../../rooms/filing";
import { rugValues } from "./floors";
import { withEntrance } from "./entrance";
import { setFor } from "./set/plan";
import { leaves, type Name, named, type Placed, placesIn } from "./places";
import { frames, seenFrom, type View, wholeOf } from "../view";
import { waysOf } from "../ways";
import { plansByName } from "../plans";

type Shot = StagePlan["shots"]["wide"];
const { wide, deep } = roomValues;
/** What may be asked of it: any of the values of a room, but none so small that people have no room in it. */
const values: Values = {
	...roomValues,
	wide: { ...wide, least: 4.6 },
	deep: { ...deep, least: 4 },
};
const choices = { ...outsideValues, ...rugValues, ...values };
/** Preserve the shared choices for existing rooms. In offices "none" must override a fitted curtain or cabinet. */
function choicesFor(style: RoomValues["style"]) {
	if (style !== "office" && style !== "period-office") return choices;
	const usual = Object.fromEntries(
		Object.entries(defaults[style]).map(([name, usual]) => [
			name,
			{ ...values[name], usual },
		]),
	);
	return { ...choices, ...usual };
}

/** Of these there is a whole number. */
const counts = ["windows", "doors", "gates", "pillars", "lamps"];

/** Metres from what the camera goes by, and how high it is there. */
const PAST = 0.3;
const EYES = 1.45;
const line = (a: P, b: P, t: number): P => [
	a[0] + (b[0] - a[0]) * t,
	a[1] + (b[1] - a[1]) * t,
];
/** Whether nothing that is higher than a table stands between an eye and what it looks at. */
function sees(plan: RoomPlan, eye: P, at: P) {
	const cases = casesIn(plan);
	if (!plan.pillars.length && !cases.length) return true;
	return Array.from({ length: 21 }, (_, i) => line(eye, at, i / 20)).every(
		([x, z]) =>
			plan.pillars.every(
				(it) =>
					Math.hypot(x - it.at[0], z - it.at[1]) > it.wide / 2 + PAST * 0.6,
			) &&
			cases.every(
				({ at, wide, deep }) =>
					Math.abs(x - at[0]) > wide / 2 + PAST * 0.6 ||
					Math.abs(z - at[1]) > deep / 2 + PAST * 0.6,
			),
	);
}

/** Two who stand side by side, from before them: as near as they are both large in the picture, and no further than the room is seen. */
function before(
	plan: RoomPlan,
	[a, b]: readonly [P, P],
	aims: number,
): Omit<Shot, "means"> {
	const [x, z] = line(a, b, 0.5);
	const all = [3.3, 3.1, 2.9, 2.7, 2.5, 2.3].map((far): View => ({
		eye: [x, 1.4, z + far],
		to: [x, aims, z],
		fov: 34,
	}));
	return (
		all.find(
			(view) =>
				frames(plan, view) &&
				[a, b].every((at) => sees(plan, [x, view.eye[2]], at)),
		) ?? all[3]!
	);
}
/** Somebody from the side, with what is before them. */
function beside(
	plan: RoomPlan,
	{ at, spot }: Placed["marks"][Name],
	others: readonly P[],
): Omit<Shot, "means"> {
	const ahead = Math.atan2(spot[0] - at[0], spot[1] - at[1]);
	let least = Infinity;
	let found: View | undefined;
	for (const far of [2.3, 2, 1.7, 1.4])
		for (let turn = 25; turn <= 120; turn += 5)
			for (const side of [-1, 1]) {
				const way = ahead + (side * turn * Math.PI) / 180;
				const eye: P = [
					at[0] + Math.sin(way) * far,
					at[1] + Math.cos(way) * far,
				];
				const to = line(at, spot, 0.35);
				const view: View = {
					eye: [eye[0], EYES + 0.05, eye[1]],
					to: [to[0], 1.18, to[1]],
					fov: 40,
				};
				const [middle, walls] = [
					line(eye, at, 0.5),
					inside(plan.outline, eye) ? toWalls(plan.outline, eye) : -1,
				];
				if (walls < PAST || !sees(plan, eye, at)) continue;
				const passed = Math.min(
					9,
					...others.map((it) =>
						Math.min(
							Math.hypot(it[0] - eye[0], it[1] - eye[1]),
							Math.hypot(it[0] - middle[0], it[1] - middle[1]) + 0.3,
						),
					),
				);
				const bad =
					Math.abs(turn - 60) / 60 +
					(2.3 - far) * 0.5 +
					(frames(plan, view) ? 0 : 3) +
					Math.max(0, 0.8 - passed) * 2;
				if (bad < least) [least, found] = [bad, view];
			}
	return (
		found ?? {
			eye: [at[0], EYES, at[1] + 2.2],
			to: [at[0], 1.1, at[1]],
			fov: 40,
		}
	);
}
/** All who stand there from high up, however far apart they are. */
function over(marks: readonly P[]): Omit<Shot, "means"> {
	const { left, right, back, front } = boundsOf(marks);
	const [x, z] = [(left + right) / 2, (back + front) / 2];
	for (let far = 4; ; far += 0.25) {
		const view: View = {
			eye: [x, far * 0.86, z + far * 0.51],
			to: [x, 0, z - 0.2],
			fov: 42,
		};
		const seenAt = seenFrom(view);
		const all = marks.every((at) =>
			[0, 1.8].every((up) => {
				const seen = seenAt(at, up);
				return (
					seen.far > 0 &&
					Math.min(seen.x, 1 - seen.x, seen.y, 1 - seen.y) > 0.05
				);
			}),
		);
		if (all) return view;
	}
}

/** Two who watch from behind what stands in the middle of a hall, and how one gets there, if it is so deep that they are not in it. */
function behindTheMiddle(plan: RoomPlan, { marks, free }: Placed) {
	const [x, z] = marks["floor-middle"].at;
	const far = (z - boundsOf(plan.outline).back) / 2;
	if (far < DEEP) return;
	const beside = (aside: number): Place => ({
		at: [x + aside, z - far],
		spot: [x + aside, z - far + 0.6],
	});
	const two: [Place, Place] = [beside(-0.5), beside(0.5)];
	if (two.some(({ at }) => free(at) < 0.4)) return;
	const all = {
		...marks,
		"behind-the-middle": two[0],
		"behind-the-middle-beside": two[1],
	};
	const ways = waysOf(all, plan.outline, free, { bows: true });
	return ways && { two, ways };
}
/** Metres that they are at least behind it. */
const DEEP = 2;
type Place = { at: P; spot: P };

const styles: Record<string, string> = {
	japanese: "a Japanese house",
	chinese: "a Chinese house",
	"middle-eastern": "a house of the Middle East",
	medieval: "a castle or an old inn",
	loft: "a workshop of brick and steel",
	garage: "a garage, with a wide door for a car",
	warehouse: "a warehouse: a high hall of steel with a shutter",
	"period-office":
		"an early twentieth-century office with wood panelling and ledgers",
	office: "a modern office with Venetian blinds and filing cabinets",
	western: "a Western house",
};

/** What the plate of the switch is of, where it is not white. */
const plates: Record<string, string> = {
	japanese: "brass",
	chinese: "brass",
	"middle-eastern": "brass",
	medieval: "brass",
	loft: "steel",
	garage: "steel",
	warehouse: "steel",
	"period-office": "brass",
	office: "steel",
};

function deskChair(style: string) {
	const seat = { wide: 0.4, deep: 0.36, seat: 0.43, lean: 0.08 };
	if (style === "period-office")
		return { ...seat, wood: "walnut", back: "across" };
	if (style === "office")
		return {
			...seat,
			stands: "runners",
			back: "padded",
			top: "padded",
			cover: "nap-blue",
		};
}

function staged(
	plan: Planned,
	whole: View,
	placed: Placed,
	{ style, bare, wired }: { style: string; bare: boolean; wired: boolean },
) {
	const low = isLow(plan);
	const { marks: at, table, seats, ways, across } = placed;
	const [x, z] = line(at["behind-table"].at, at["behind-table-beside"].at, 0.5);
	const all = [...Object.values(at), ...(across ?? [])].map((it) => it.at);
	const except = (name: Name) => all.filter((it) => it !== at[name].at);
	const { up } = ceilingOf(plan);
	const { size: beam, over: battens } = plan.ceiling.beams ?? {};
	const under =
		Math.min(...plan.outline.map(up)) -
		(beam?.[1] ?? 0) -
		(battens?.size[1] ?? 0);
	const within = {
		walls: plan.outline,
		stands: [
			...plan.pillars.map(({ at, wide }) => ({ from: at, to: at, wide })),
			...casesIn(plan).map(({ at: [x, z], wide, deep }) => ({
				from: [x - wide / 2, z] as P,
				to: [x + wide / 2, z] as P,
				wide: deep,
			})),
			...leaves(plan).map(([from, to]) => ({ from, to, wide: 0.05 })),
		],
	};
	const top = bare ? {} : { high: table.high, tight: true as const };
	const [tableX, tableZ] = table.at;
	const corners = [
		[tableX - table.wide / 2, tableZ - table.deep / 2],
		[tableX + table.wide / 2, tableZ + table.deep / 2],
	] as const;
	const ends =
		at["behind-table"].at[0] < at["behind-table-beside"].at[0]
			? (["behind-table", "behind-table-beside"] as const)
			: (["behind-table-beside", "behind-table"] as const);
	const behind = bare && behindTheMiddle(plan, placed);
	const sat = bare
		? []
		: ([
				[
					"table-seat",
					"behind-table",
					"The seat at the table there: a chair in an office, a cushion on tatami, a stool elsewhere",
				],
				["table-seat-beside", "behind-table-beside", "The one next to it"],
				...(across
					? ([
							[
								"table-seat-across",
								"before-table",
								"The one across the table from `table-seat`",
							],
							[
								"table-seat-across-beside",
								"before-table-beside",
								"The one across from `table-seat-beside`",
							],
						] as const)
					: []),
			] as const);
	const chair = deskChair(style);
	const seating = () =>
		Object.fromEntries(
			sat.map(([name, by, means], i) => [
				name,
				{
					means,
					by: [by] as const,
					at: seats[i]!,
					// (The front of a thing looks at whoever has it before them: turned round, a chair has its back behind them.)
					yaw: i < 2 === !chair ? 0 : Math.PI,
					prop: chair ? "chair" : "stool",
					values: chair ?? { wide: 0.32 },
					// So near that their hands get at what lies on it, and their knees not yet at its legs (./furnish.ts).
					// (By a small one they sit right before the legs.)
					draws: table.wide < 1.4 ? 0.12 : 0.24,
				},
			]),
		);
	const cushions = () =>
		Object.fromEntries(
			sat.map(([name, by, means], i) => [
				name,
				{ means, by, kind: "floor" as const, at: seats[i]! },
			]),
		);
	const stage: StagePlan = {
		version: 3,
		means: `A room of ${styles[style] ?? styles.western}, ${bare ? "without a table" : `with a table and ${across ? "four" : "two"} seats`}. Its style can be chosen for a scene indoors`,
		marks: {
			"behind-table": {
				means: bare
					? "In the back of the room, facing whoever watches"
					: "Behind the table, facing whoever watches",
				...at["behind-table"],
				...top,
			},
			"behind-table-beside": {
				means: `${bare ? "There too" : "Behind the same table"}, within reach of whoever is at \`behind-table\``,
				...at["behind-table-beside"],
				...top,
			},
			"floor-middle": {
				means: "In the middle of the room, where there is most room",
				...at["floor-middle"],
			},
			"floor-middle-beside": {
				means: "There too, within reach of whoever is at `floor-middle`",
				...at["floor-middle-beside"],
			},
			"by-the-window": {
				means:
					"At a window, looking out; in a room without one, before the wall",
				...at["by-the-window"],
			},
			"inside-door": {
				means: "Just inside the door, beside the switch of the light",
				...at["inside-door"],
			},
			...(across &&
				named([
					{
						means:
							"Before the table, across from `behind-table`, one's back to whoever watches",
						...across[0],
						...top,
					},
					{
						means:
							"Before the table too, across from `behind-table-beside`, within reach of whoever is at `before-table`",
						...across[1],
						...top,
					},
				])),
			...(behind && {
				"behind-the-middle": {
					means:
						"Far back behind the middle of a great hall, looking over what stands there",
					...behind.two[0],
				},
				"behind-the-middle-beside": {
					means: "There too, within reach of whoever is at `behind-the-middle`",
					...behind.two[1],
				},
			}),
		},
		places: bare
			? {}
			: {
					"table-middle": {
						means:
							"On the table, between `behind-table` and `behind-table-beside`",
						by: ["behind-table", "behind-table-beside"],
						at: [x, at["behind-table"].spot[1]],
						high: table.high,
						table: corners,
					},
					...(across && {
						"table-left": {
							means: "Centred front to back on the left half of the table",
							by: [ends[0]],
							at: [tableX - table.wide / 4, tableZ],
							yaw: 0,
							high: table.high,
							table: corners,
						},
						"table-right": {
							means: "Centred front to back on the right half of the table",
							by: [ends[1]],
							at: [tableX + table.wide / 4, tableZ],
							yaw: 0,
							high: table.high,
							table: corners,
						},
						"table-between": {
							means:
								"On the table, between `behind-table` and `before-table`: what two play who sit across from each other, square with the table",
							by: ["behind-table", "before-table"],
							at: [at["behind-table"].at[0], at["behind-table"].spot[1]],
							high: table.high,
						},
					}),
				},
		fixtures: {
			// (Nobody puts candles on or out at the wall, nor any lamp in a castle.)
			...(wired &&
				style !== "medieval" &&
				plan.lamps.some(({ kind }) => kind !== "candles") && {
					light: {
						means: "The light under the ceiling, by its switch at the door",
						by: ["inside-door"] as const,
						at: placed.switch.at,
						high: placed.switch.high,
						yaw: placed.switch.yaw,
						prop: "toggle",
						values: { stuff: plates[style] ?? "white-plastic" },
						on:
							plan.sun === "none" ? everyTime : (["evening", "night"] as const),
					},
				}),
			...(!low && seating()),
		},
		...(low && !bare && { seats: cushions() }),
		ways: behind ? behind.ways : ways,
		narrow: true,
		reach: [
			["behind-table", "behind-table-beside"],
			["floor-middle", "floor-middle-beside"],
			...(across ? [["before-table", "before-table-beside"] as const] : []),
			...(behind
				? [["behind-the-middle", "behind-the-middle-beside"] as const]
				: []),
		],
		streams: {},
		shots: {
			wide: { means: "All of the room", ...whole },
			medium: {
				means: bare
					? "Close to the two in the middle of the room"
					: "Close to the two in the middle of the room; whoever is at the table is at its edge, and has `at-the-table`",
				...before(
					plan,
					[at["floor-middle"].at, at["floor-middle-beside"].at],
					1.2,
				),
			},
			"at-the-table": {
				means: bare
					? "Close to the two in the back of the room"
					: "Close to those behind the table",
				...before(
					plan,
					[at["behind-table"].at, at["behind-table-beside"].at],
					low ? 0.95 : 1.05,
				),
			},
			...(!bare && {
				tabletop: {
					means: "Down onto the table: what lies there, and hands",
					// (Over the heads of those who sit before it.)
					eye: across
						? [x, Math.min(table.high + 1.7, up([x, z]) - 0.2), z + 1.3]
						: [x, Math.min(table.high + 1.03, up([x, z]) - 0.2), z + 2.1],
					to: [x, table.high, z + 0.56],
					fov: 40,
				},
			}),
			"at-the-window": {
				means: "Whoever is at the window, from the side",
				...beside(plan, at["by-the-window"], except("by-the-window")),
			},
			"at-the-door": {
				means: "Whoever is at the door, from the side",
				...beside(plan, at["inside-door"], except("inside-door")),
			},
			above: {
				means: "All the marks from high up: who is where",
				...over([...all, ...(behind ? behind.two.map((it) => it.at) : [])]),
			},
		},
		opening: "wide",
		within,
		// (No picture is taken from between the beams.)
		roam: { ...within, high: under - 0.15 },
	};
	return stage;
}
/** Nobody puts a chair on tatami. */
const isLow = ({ finish }: Planned) => finish.floor === "tatami-floor";
const everyTime = ["morning", "day", "evening", "night"] as const;

export type RoomStage = { planned: Planned; stage: StagePlan; placed: Placed };
/** Rooms that have been asked for: a page asks for the same one again and again. */
const known = new Map<string, RoomStage>();
const KEPT = 40;
/** What of all that is asked for a room is not as it was asked for, and how it is. */
function otherwise(
	asked: RoomValues,
	got: RoomValues,
	planned: Planned,
): StagePlan["instead"] {
	const { walls, pillars, lamps } = planned;
	const openings = walls.flatMap((wall) => wall.openings);
	const many = (what: "window" | "door" | "gate") =>
		openings.filter(({ is }) => is === what).length;
	const { shape, doorOpen, gateOpen } = got;
	const all = {
		shape,
		wide: Math.round(got.wide * 100) / 100,
		deep: Math.round(got.deep * 100) / 100,
		windows: many("window"),
		filing: casesIn(planned).length ? got.filing : "none",
		blind: got.windows && got.windowHead !== "flat" ? 0 : got.blind,
		doors: many("door"),
		doorOpen,
		gates: many("gate"),
		gateOpen,
		pillars: pillars.length,
		lamps: lamps.length,
	};
	const other = Object.entries(all).filter(([name, it]) => {
		const own = asked[name as keyof typeof all];
		return typeof it === "number"
			? Math.abs(it - Number(own)) > 0.005
			: it !== own;
	});
	return other.length ? Object.fromEntries(other) : undefined;
}
/** A room so small, or so full of doors and pillars, that people do not find a place in it gets larger and emptier until they do. */
function roomy(
	own: Readonly<Record<string, string | number>>,
	table: string,
	/** With a switch for its light. */
	wired: boolean,
	swing = false,
): RoomStage {
	const bare = table === "none";
	const four = table === "four";
	const asked = roomAsked(own);
	const { wide, deep, windows, doors, gates, pillars } = asked;
	const larger = (by: number) => ({
		...own,
		wide: Math.min(roomValues.wide.most, wide * by),
		deep: Math.min(roomValues.deep.most, deep * by),
	});
	const fewer = (
		most: readonly [
			windows: number,
			doors: number,
			pillars: number,
			gates: number,
		],
	) => ({
		doorOpen: 0,
		windows: Math.min(most[0], windows),
		doors: Math.min(most[1], doors),
		pillars: Math.min(most[2], pillars),
		gates: Math.min(most[3], gates),
	});
	const least = fewer([3, 1, 0, 1]);
	const tries = [
		...[1, 1.12, 1.25].map(larger),
		{ ...larger(1.25), ...fewer([8, 2, 4, 2]) },
		{ ...larger(1.25), ...fewer([5, 1, 2, 1]) },
		{ ...larger(1.25), ...least },
		{ ...larger(1.6), ...least },
		{ ...own, ...least, shape: "box", wide: 6, deep: 5 },
	];
	const seen = new Set<string>();
	for (const it of tries) {
		// (One that is as large as can be, or has no more than that in it, is the same again.)
		if (seen.size === seen.add(JSON.stringify(roomAsked(it))).size) continue;
		const planned = planRoom(it);
		const whole = wholeOf(planned);
		const placed = placesIn(
			planned,
			whole,
			isLow(planned),
			four,
			swing,
			deskChair(asked.style) ? 0.24 : 0.17,
		);
		if (!placed) continue;
		const instead = otherwise(asked, roomAsked(it), planned);
		const stage = staged(planned, whole, placed, {
			style: asked.style,
			bare,
			wired,
		});
		return {
			planned,
			placed,
			stage: {
				...stage,
				values: choicesFor(asked.style),
				...(instead && { instead }),
			},
		};
	}
	if (four) {
		const { stage, ...rest } = roomy(own, "wood", wired, swing);
		const instead = { ...stage.instead, table: "wood" };
		return { ...rest, stage: { ...stage, instead } };
	}
	throw new RangeError("a room in which nobody finds a place to stand");
}
/** The room that is asked for, and the stage that it makes. What is not to be had is put right, or left out. */
export function roomFor(
	asked: Readonly<Record<string, unknown>> = {},
): RoomStage {
	const own = Object.fromEntries(
		Object.entries(mended(values, asked)).map(([name, it]) => [
			name,
			counts.includes(name) ? Math.round(Number(it)) : it,
		]),
	);
	const { table, switch: by, entrance } = mended(rugValues, asked);
	const key = JSON.stringify([own, table, by, entrance]);
	const old = known.get(key);
	if (old) return old;
	const make = (it = own, swing = false) =>
		roomy(it, String(table), by !== "none", swing);
	const entering = () => {
		const { doors, doorOpen } = roomAsked(own);
		if (doors !== 1 || (doorOpen !== 0 && doorOpen !== 1)) return;
		return withEntrance(make({ ...own, doorOpen: 1 }, true), doorOpen === 1);
	};
	const made = entrance === "swing" ? (entering() ?? make()) : make();
	if (entrance === "swing" && !made.stage.fixtures?.door)
		made.stage = {
			...made.stage,
			instead: { ...made.stage.instead, entrance: "none" },
		};
	if (known.size >= KEPT) known.delete(known.keys().next().value!);
	known.set(key, made);
	return made;
}

export const roomStages = plansByName(["room"], () => ({
	...roomFor().stage,
	as: (asked) => roomFor(asked).stage,
	with: setFor,
}));
