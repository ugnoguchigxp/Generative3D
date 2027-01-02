/**
 * A ball that goes from one to another in the same beat: whoever is to meet it begins so that they do just as it has
 * got to them, and whoever sends it waits, if the other takes longer to be ready.
 */
import { BALL_MOVES, type BallMove, flight, isBallMove } from "./ballgames";
import type { Body, Spot, StagePlan } from "./registered";
import type { Event } from "./script";
import type { Standing } from "./standing";
import type { Timetable } from "./timetable";
import { gap } from "./ways";

/** Where a ball is met, in metres: to the side of the strong hand, over the ground, and before whoever meets it. */
const MET: Partial<Record<BallMove, readonly [number, number, number]>> = {
	bat: [0.9, 0.9, 0.65],
	"swing-miss": [0.9, 0.75, 0.65],
	bunt: [0.9, 1.25, 1],
	"catch-ball": [0.01, 1.75, 0.1],
	"scoop-ball": [0.4, 0.35, 1.5],
	"catch-low": [-0.1, 0.85, 0.75],
	"knee-catch": [-0.25, 0.75, 0.85],
	volley: [0.8, 0.45, 2.15],
	"trap-ball": [0.13, 0.09, 1.3],
	"chest-trap": [0.08, 1.35, 0.55],
	"thigh-trap": [0.22, 1.2, 0.7],
	"head-ball": [0.02, 2.2, 1.6],
	"dive-head": [-0.2, 0.95, 2.35],
	"catch-high": [0.11, 2.35, 0.2],
	"save-ball": [1.75, 1.45, 0.09],
};
/** Those with a bat: whoever pitches to another has the ball for them if they are between the two. */
const BATS: ReadonlySet<BallMove> = new Set(["bat", "bunt", "swing-miss"]);
/** What a game tells of one who plays it with another. */
export type Rally = {
	/** Somebody sends them the ball; or sent it, and another has hit it before. */
	sent?: true;
	lost?: true;
	/** Where whoever they send it to meets it, as they see that one: to their own left, over the ground, and before that one. */
	meets?: readonly [left: number, high: number, near: number];
	/** Seconds after their own beginning in which it is there. */
	until?: number;
};
type Played = { event: Event; who: string; how: BallMove; to?: string };

/** Puts the balls of one beat in order, once all who play have their moves; `all` are the times of its events. */
export function rallying(
	events: readonly Event[],
	all: Map<Event, { from: number; to: number }>,
	{
		table,
		stage,
		before,
		bodyOf,
	}: {
		table: Timetable;
		stage: StagePlan;
		before: Standing;
		bodyOf(who: string): Body;
	},
) {
	const plays = events.flatMap((event): Played[] =>
		event.do === "gesture" && isBallMove(event.how)
			? [
					{
						event,
						who: event.who,
						how: event.how,
						...(event.to !== undefined && { to: event.to }),
					},
				]
			: [],
	);
	if (plays.length < 2) return;
	const moveOf = ({ who, how }: Played) => {
		const move = table.people
			.get(who)!
			.moves.findLast((it) => it.act === "gesture");
		return move?.act === "gesture" && move.how === how ? move : undefined;
	};
	const placeOf = (who: string): Spot => stage.marks[before.at.get(who)!]!.at;
	const later = (one: Played, by: number) => {
		const move = moveOf(one)!;
		move.from += by;
		move.to += by;
		const { from, to } = all.get(one.event)!;
		all.set(one.event, { from: from + by, to: to + by });
	};
	const matched = new Set<Played>();
	for (const sender of plays) {
		const { strikes, speed } = BALL_MOVES[sender.how];
		// (Whoever bats does so with what has come to them: where that goes is nobody's.)
		if (!speed || BALL_MOVES[sender.how].comes || !sender.to) continue;
		const meets = plays.filter((it) => {
			const { comes, speed } = BALL_MOVES[it.how];
			if (!comes || matched.has(it)) return false;
			const bats = BATS.has(it.how);
			// A header or volley may name where the ball goes next.
			if (
				(bats || speed === undefined) &&
				it.to !== undefined &&
				it.to !== sender.who
			)
				return false;
			return it.who === sender.to || (bats && it.to === sender.who);
		});
		// (A swing that misses lets it go on to whoever is behind.)
		const first =
			meets.find(({ how }) => BATS.has(how) && how !== "swing-miss") ??
			meets.find(({ how }) => how !== "swing-miss") ??
			meets[0];
		const sends = moveOf(sender);
		const gets = first && moveOf(first);
		if (!first || !sends || !gets) continue;
		const [aside, high, near] = MET[first.how]!;
		const far = gap(placeOf(sender.who), placeOf(first.who)) - near;
		const until = strikes + flight(sender.how, Math.max(0.5, far));
		/** The second of whoever sends it at which it is where this one is. */
		const passes = (it: Played) => {
			if (it.how !== "swing-miss" || it === first) return until;
			const near = gap(placeOf(sender.who), placeOf(it.who)) - MET[it.how]![2];
			return strikes + flight(sender.how, Math.max(0.5, near));
		};
		const waits =
			sends.from + until - (gets.from + BALL_MOVES[first.how].strikes);
		if (waits > 0) later(first, waits);
		else later(sender, -waits);
		// (They face each other: what is at the right of the one is at the left of the other.)
		const left = bodyOf(first.who).left ? -aside : aside;
		sends.rally = { ...sends.rally, until, meets: [left, high, near] };
		if (first.who !== sender.to) sends.at = first.who;
		gets.rally = { ...gets.rally, sent: true };
		matched.add(first);
		for (const other of meets) {
			const move = other !== first && moveOf(other);
			if (!move) continue;
			// (A catcher is down in time for it as well.)
			const late =
				sends.from +
				passes(other) -
				(move.from + BALL_MOVES[other.how].strikes);
			if (late > 0) later(other, late);
			move.rally = { lost: true };
			matched.add(other);
		}
	}
}
