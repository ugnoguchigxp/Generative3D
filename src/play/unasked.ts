/** Whether what is alive and no person can do what it is to do, as things stand: a part of ./doable.ts. */
import { wayThere } from "./creatures";
import type { Known } from "./doable";
import type { StagePlan } from "./registered";
import type { Event } from "./script";
import { copied, done, type Standing } from "./standing";
import { four, said, three, type Wrong } from "./wrong";

/** What keeps something from doing by itself what only what is alive does. */
export function unasked(
	event: Extract<Event, { do: "act" }>,
	stage: StagePlan,
	now: Standing,
	{ lives, plan }: Pick<Known, "lives" | "plan">,
): Wrong | undefined {
	const { what, how, at, to, asks, sign } = event;
	const is = lives(what);
	if (!is) return three(said("notAlive", [what]));
	const goes = how === "walk" || how === "trot" || how === "canter";
	if (goes !== (to !== undefined)) return three(said("actSays", [how, "to"]));
	const needs = how === "nip" || how === "nuzzle" || how === "look";
	if ((needs && at === undefined) || at === what)
		return three(said("actSays", [how, "at"]));
	if (how !== "tap" && (asks !== undefined || sign !== undefined))
		return three(said("actSays", [how, ""]));
	if (how === "eat" && at !== undefined) {
		const food = now.holds.get(at);
		return food !== undefined && plan(food, stage).uses?.includes("eat")
			? undefined
			: three(said("noFood", [at]));
	}
	if (to === undefined) return undefined;
	const after = copied(now);
	done(event, stage, now, after);
	return wayThere(is, what, stage, [now, after])
		? undefined
		: four(said("noWay", [now.at.get(what)!, to]));
}
