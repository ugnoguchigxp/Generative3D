/** Who is there when all of a stage is seen: for that to be a picture of them, and not of where they might be. */
import type { Spot, StagePlan } from "./registered";
import { satAt } from "./seats";
import type { PersonTrack, Timetable } from "./timetable";
import { stepAt } from "./ways";

/** Seconds from a cut until all stand as they are seen, and the most of such a picture that counts: who comes long after has one of their own. */
const [SOON, LONG] = [0.1, 6];
/** Metres that somebody goes for both ends of their way to be in it. */
const GOES = 0.3;

export type There = { who: string; at: Spot; sits: boolean };
function thereAt(who: string, track: PersonTrack, t: number): There {
	const walk = track.moves.findLast(
		({ act, from }) => act === "walk" && from <= t,
	);
	const at = walk?.act === "walk" ? stepAt(walk.steps, t).at : track.at;
	return { who, at, sits: !!satAt(track, t) };
}
/** Says so for each picture of all of the stage. */
export function openedFor(table: Timetable, { opening }: StagePlan): void {
	for (const [i, cut] of table.shots.entries()) {
		if (cut.shot !== opening || cut.camera || cut.of) continue;
		const from = Math.max(cut.from, table.from) + SOON;
		const next = table.shots[i + 1]?.from ?? table.to;
		const to = Math.max(from, Math.min(next - SOON, from + LONG));
		cut.there = [...table.people].flatMap(([who, track]) => {
			if (track.until !== undefined && track.until <= from) return [];
			const first = thereAt(who, track, from);
			const last = thereAt(who, track, to);
			const far = Math.hypot(
				first.at[0] - last.at[0],
				first.at[1] - last.at[1],
			);
			return far > GOES ? [first, last] : [last];
		});
	}
}
