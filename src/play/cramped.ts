/** Rooms that a work puts together and that can be played, but are not as they were meant: what of them had to be left out, and who is hidden. */
import { copiesIn } from "../algorithms/rooms/copies";
import type { Fault } from "./check";
import type { Edit } from "./edit";
import { withOwn } from "./own-stages";
import { own, type Registered } from "./registered";
import type { Work } from "./script";
import type { SetSpot, SetThing, WorkSet } from "./set";
import { said } from "./wrong";

/** A set with one fewer of what there is no room for, in its longer rows, or without it and what is beside it or on it. Nothing, if somebody is to be there. */
function fewer(set: WorkSet, id: string): WorkSet | undefined {
	const { things, spots } = set;
	const it = things.find((one) => one.id === id);
	if (!it) return undefined;
	const { at, row } = it;
	const of = "of" in at ? at.of : "on" in at ? at.on : undefined;
	if ("each" in at && at.each && things.some((one) => one.id === of && one.row))
		return fewer(set, of!);
	const { across, deep = 1 } = row ?? { across: 1 };
	if (across * deep > 1) {
		const lessDeep = deep > 3 || (deep > 1 && across <= 4);
		const less = lessDeep
			? { across, deep: deep - 1 }
			: { across: across - 1, deep };
		return {
			...set,
			things: things.map((one) => (one === it ? { ...one, row: less } : one)),
		};
	}
	const gone = new Set([id]);
	const hangs = ({ at }: SetThing | SetSpot) =>
		("of" in at && gone.has(at.of)) ||
		("on" in at && gone.has(at.on)) ||
		("sits" in at && gone.has(at.sits));
	for (const one of things) if (hangs(one)) gone.add(one.id);
	return spots.some(hangs)
		? undefined
		: { ...set, things: things.filter((one) => !gone.has(one.id)) };
}
/** A set in which what hides somebody stands at the back of the room, or behind what it was before. */
function behind(set: WorkSet, id: string): WorkSet | undefined {
	const { things } = set;
	const back = (one: SetThing): SetThing | undefined =>
		"in" in one.at && one.at.in !== "back"
			? { ...one, at: { in: "back" } }
			: "of" in one.at && one.at.side === "front"
				? { ...one, at: { ...one.at, side: "back" } }
				: undefined;
	const it = things.find((one) => one.id === id);
	const moved = it && back(it);
	return (
		moved && {
			...set,
			things: things.map((one) => (one === it ? moved : one)),
		}
	);
}
/**
 * What is not as it was meant in the rooms that a work puts together, though it can be played: things that are left out for
 * want of room, and people whom something hides. Whoever writes a work is told of it, with what would help.
 */
export function cramped(work: Work, registered: Registered): Fault[] {
	const { stages: made = {} } = work;
	const plans = withOwn(work, registered).stages;
	return Object.entries(made).flatMap(([of, stage]): Fault[] => {
		const { set } = stage;
		const amiss = set && own(plans, of)?.made?.amiss;
		if (!amiss) return [];
		const copies = copiesIn(set.things);
		const whole = (name: string) =>
			set.things.find(({ id }) => id === name || copies.get(id)!.includes(name))
				?.id;
		const change = (to: WorkSet | undefined): { fix?: Edit[] } =>
			to
				? {
						fix: [
							{
								op: "change",
								set: { stages: { ...made, [of]: { ...stage, set: to } } },
							},
						],
					}
				: {};
		const full = new Set(
			amiss.flatMap(({ id, is }) => (is === "full" ? (whole(id) ?? []) : [])),
		);
		// (A spot that is there by itself, before a table, matters only where somebody goes to it.)
		const scenes = work.scenes.filter((it) => it.stage === of);
		const used = (mark: string) =>
			set.spots.some(({ id }) => id === mark) ||
			JSON.stringify(scenes).includes(`"${mark}"`);
		return [
			...[...full].map((id): Fault => {
				const many = copies.get(id)!.length;
				const what = said("noSpace", [id, many > 1 ? `${many}` : ""]);
				return { step: 2, of, ...what, ...change(fewer(set, id)) };
			}),
			...amiss.flatMap(({ id, is, of: who }): Fault[] =>
				is === "hides" && used(who)
					? [
							{
								step: 2,
								of,
								...said("hides", [id, who]),
								...change(behind(set, whole(id) ?? id)),
							},
						]
					: [],
			),
		];
	});
}
