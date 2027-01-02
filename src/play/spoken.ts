/**
 * Which way whoever speaks looks while a picture stands: the lens is then where their face is seen from
 * (../player/framing.ts). Known only once all of a scene is laid down, for they turn as they speak.
 */
import { struckAt } from "./casting";
import { chores } from "./chores";
import { type Frame, type shapesIn, stoodAt } from "./film";
import type { Gesture } from "./gestures";
import type { Spot, StagePlan } from "./registered";
import type { Standing } from "./standing";
import type { PersonTrack, Timetable } from "./timetable";
import { facing, gap, onStage } from "./ways";
import { hasRoom } from "./within";

/** Who speaks, where they are, which way their face is, and for how much of all that is said meanwhile. */
export type Spoken = { who: string; at: Spot; yaw: number; much: number };
/** Seconds from one moment to the next at which it is looked where they look; and that they take to turn there. */
const EVERY = 0.4;
const TURNS = 0.6;
/** Radians that a head is turned at the most from where the feet are. */
const NECK = 1.05;
/** Seconds that a picture stands at the least. */
const STANDS = 1.6;
/** Radians from before somebody from which they are still seen, and the part of all that is said that may be seen otherwise. */
const [SIDEWAYS, LOST] = [1.25, 0.15];
const turned = (it: number) =>
	it - 2 * Math.PI * Math.round(it / (2 * Math.PI));

/** Which way somebody's face is at a second, by what they look at. */
export function gazing(
	{ people, things }: Pick<Timetable, "people" | "things">,
	stage: StagePlan,
	now: Standing,
) {
	const placeOf = (what: string, t: number): Spot | undefined => {
		const track = people.get(what);
		if (track) return stoodAt(track, t).at;
		const stay = things.get(what)?.findLast((it) => it.from <= t);
		if (stay && "by" in stay && stay.by !== undefined)
			return placeOf(stay.by, t);
		if (stay && "at" in stay) return stay.at;
		return stage.marks[what] || stage.fixtures?.[what] || stay
			? struckAt(what, stage, now)
			: undefined;
	};
	return (who: string, t: number): Looks => {
		const track = people.get(who)!;
		const { at, yaw } = stoodAt(track, t);
		const look = track.looks.findLast((it) => it.from <= t - TURNS);
		const there = look && placeOf(look.at, t);
		if (!there || gap(at, there) < 0.1) return { at, yaw };
		const busy = track.moves.findLast((it) => it.from <= t && it.to > t);
		// (Whoever walks or has their hands on something looks before them; in a gesture they turn for a part of the way.)
		const much = !busy ? 1 : busy.act === "gesture" ? 0.5 : 0;
		const off = turned(facing(at, there, yaw) - yaw);
		return { at, yaw: yaw + much * Math.max(-NECK, Math.min(NECK, off)) };
	};
}
/** Says so for every picture of a scene that has somebody in it, but those that are asked for from another side. */
export function spokenIn(
	table: Timetable,
	stage: StagePlan,
	now: Standing,
	shapeOf: ReturnType<typeof shapesIn>,
) {
	const { people, shots, words } = table;
	const looksAt = gazing(table, stage, now);
	const looks = (who: string, a: number, b: number): Said[] => {
		const many = Math.max(1, Math.floor((b - a) / EVERY));
		return Array.from({ length: many }, (_, k) => ({
			who,
			...looksAt(who, a + ((k + 0.5) * (b - a)) / many),
		}));
	};
	const all: Timetable["shots"] = [];
	for (const [i, given] of shots.entries()) {
		// (Another shot may have the same frame: what is said while this one stands is only its own.)
		const { camera: kept } = given;
		const shot = kept?.frame
			? { ...given, camera: { ...kept, frame: { ...kept.frame } } }
			: given;
		all.push(shot);
		const { camera } = shot;
		const { frame, ...how } = camera ?? {};
		if (frame) {
			const stands = [
				...tallIn(table, shot.from, frame, shapeOf),
				...(stage.fills ?? []),
			];
			if (stands.length) frame.stands = stands;
		}
		if (frame?.neat) {
			const until = shots[i + 1]?.from ?? table.to;
			const bends = frame.of.flatMap((it) => {
				const track = it && !it.thing && people.get(it.id);
				if (!track) return [];
				const down = [bent, lowers].some((by) => by(track, shot.from, until));
				return down ? [it.id] : [];
			});
			if (bends.length) frame.bends = bends;
		}
		// (Whoever is asked for from the front is to be seen as they speak: that is what is meant by it.)
		if (!camera || !frame || (frame.asked && frame.from !== "front")) continue;
		const to = shots[i + 1]?.from ?? table.to;
		const seen = new Set(frame.of.map((it) => it?.id));
		let { from } = shot;
		let own = frame;
		let faces: Said[] = [];
		for (const { who, from: begins, to: ends } of words) {
			if (who === undefined || !people.has(who) || !seen.has(who)) continue;
			const [a, b] = [Math.max(from, begins), Math.min(to, ends)];
			if (b - a < EVERY / 2) continue;
			const next = looks(who, a, b);
			// (There is no place from which both are seen from before: it is cut to them anew.)
			const parts = a - from >= STANDS && to - a >= STANDS;
			if (parts && !frame.moves && !together([...faces, ...next], stage)) {
				if (faces.length) says(own, faces);
				[from, own, faces] = [a, { ...frame }, []];
				all.push({
					...shot,
					from,
					camera: { ...how, how: camera.how, frame: own },
				});
			}
			faces.push(...next);
		}
		if (faces.length) says(own, faces);
		const bends = [...new Set(faces.map(({ who }) => who))].find((who) =>
			bent(people.get(who)!, from, to),
		);
		if (bends !== undefined && !own.asked) allOf(own, bends);
		// (Whoever only listens is seen for their face, too, if the picture is of them alone.)
		const [one, other] = frame.of;
		if (!faces.length && one && !one.thing && !other && people.has(one.id))
			says(frame, looks(one.id, shot.from, to));
	}
	table.shots = all;
}
/** Whoever is seen alone is seen from before where they look as they speak, and not as the beat began. */
function says(frame: Frame, faces: readonly Said[]) {
	const speaks = joined(faces);
	frame.speaks = speaks;
	const [one, other] = frame.of;
	if (!one || other || one.thing || frame.moves === "with") return;
	const side = frame.side - frame.line;
	frame.line = speaks.reduce((a, b) => (b.much > a.much ? b : a)).yaw;
	frame.side = frame.line + side;
}
/** Whether somebody bends to something while a picture stands: their face is not where it is as they stand. */
const bent = ({ moves }: PersonTrack, from: number, to: number) =>
	moves.some(
		(it) =>
			it.from < to - TURNS &&
			it.to > from + TURNS &&
			(it.act === "pickUp" ||
				it.act === "putDown" ||
				it.act === "open" ||
				(it.act === "use" && chores(it.how))),
	);
/** What brings somebody's head down, or far to the front. */
const DOWN: ReadonlySet<string> = new Set<Gesture>([
	"bow",
	"brood",
	"dodge",
	"kneel",
	"laugh",
	"look-into",
	"tend",
	"writhe",
]);
const lowers = ({ moves }: PersonTrack, from: number, to: number) =>
	moves.some(
		(it) =>
			it.act === "gesture" &&
			DOWN.has(it.how) &&
			it.from < to - TURNS &&
			it.to > from + TURNS,
	);
/** All of whoever speaks is seen, if no more than their breast was to be, or the other's back before them. */
function allOf(frame: Frame, who: string) {
	const one = frame.of.find((it) => it?.id === who);
	const near = frame.size === "close" || frame.size === "chest";
	if (!one || one.thing || !near || frame.moves === "with") return;
	if (frame.past) {
		frame.of = [one];
		delete frame.past;
		frame.from = "front";
		const own = frame.speaks!.filter((it) => it.who === who);
		frame.line = own.reduce((a, b) => (b.much > a.much ? b : a)).yaw;
		frame.speaks = own;
	}
	frame.size = "whole";
}
type Said = Omit<Spoken, "much">;
type Looks = Omit<Said, "who">;
/** Metres from which on a thing is before somebody's face. */
const TALL = 1.25;
/** What stands on the floor and is as high as that, but for what the picture is of. */
const tallIn = (
	{ things }: Timetable,
	t: number,
	{ of }: Frame,
	shapeOf: ReturnType<typeof shapesIn>,
): NonNullable<Frame["stands"]> =>
	[...things].flatMap(([id, stays]) => {
		const stay = stays.findLast((it) => it.from <= t + 0.01);
		if (!stay || !("at" in stay) || !stay.at || of.some((it) => it?.id === id))
			return [];
		const { wide = 0, tall = 0, deep = 0 } = shapeOf(id);
		if (tall + (stay.high ?? 0) < TALL) return [];
		const [long, thick] = [Math.max(wide, deep), Math.min(wide, deep)];
		const [from, to] = [-1, 1].map((side) => {
			const by = (side * (long - thick)) / 2;
			const own = { at: stay.at!, yaw: stay.yaw ?? 0 };
			return onStage(own, wide > deep ? [by, 0, 0] : [0, 0, by]);
		}) as [Spot, Spot];
		return [{ from, to, wide: thick }];
	});
/** Sides that are looked at for that, all round; and metres that a lens is off two of them. */
const [ROUND, OFF] = [24, 1.9];
/** Whether there is a side with room for a lens from which all of these are seen, or nearly all. */
function together(all: readonly Looks[], { roam, within }: StagePlan) {
	const room = roam ?? within;
	const middle = ([0, 1] as const).map((i) => {
		const of = all.map(({ at }) => at[i]);
		return (Math.min(...of) + Math.max(...of)) / 2;
	}) as [number, number];
	return Array.from({ length: ROUND }, (_, i) => {
		const side = (i / ROUND) * 2 * Math.PI;
		const lens: Spot = [
			middle[0] + OFF * Math.sin(side),
			middle[1] + OFF * Math.cos(side),
		];
		const lost = all.filter(
			(it) => Math.abs(turned(facing(it.at, lens, side) - it.yaw)) > SIDEWAYS,
		);
		return (!room || hasRoom(room, lens)) && lost.length <= all.length * LOST;
	}).some(Boolean);
}
/** Those that are the same but for a hair are one. */
function joined(all: readonly Said[]) {
	const out: Spoken[] = [];
	for (const { who, at, yaw } of all) {
		const same = out.find(
			(it) =>
				it.who === who &&
				gap(it.at, at) < 0.1 &&
				Math.abs(turned(it.yaw - yaw)) < 0.05,
		);
		if (same) same.much += 1 / all.length;
		else out.push({ who, at, yaw, much: 1 / all.length });
	}
	return out satisfies NonNullable<Frame["speaks"]>;
}
