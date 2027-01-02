/**
 * Where nobody is heard for long in a work, and how that is filled without another word of the writer: what is done there is done
 * while somebody speaks, before it or after it (./ways.ts), by whichever change leaves the least of it.
 */
import {
	type Body,
	check,
	type Edit,
	edited,
	type Played,
	type Registered,
	silences,
	timetables,
	type Work,
} from "../../src/play";
import { keptOf } from "./mend";
import { waysHeard } from "./ways";

/** Seconds that nobody is heard, and the beats that go on then. */
export type Quiet = { beats: string[]; seconds: number };

/** Somebody of sixty or so: how long it takes this one or that one makes little difference to a silence. */
const usual: Body = {
	speed: 1,
	quickening: 1,
	turning: 1.5,
	lifting: 4.6,
	grasp: 0.45,
	handing: 4,
	reach: 0.55,
	front: 0.16,
};
/** Where nobody is heard for long in a work, and that was not so before. */
export function quietIn(
	work: Work,
	before: Work,
	registered: Registered,
): Quiet[] {
	const all = (one: Work) => {
		const judged = check(one, registered);
		if (!judged.work) return [];
		const bodies = Object.fromEntries(one.cast.map(({ id }) => [id, usual]));
		const tables = timetables(judged, registered, { bodies });
		return silences(tables, one).map(({ from, to, beats }) => ({
			beats,
			seconds: to - from,
		}));
	};
	const had = new Set(all(before).map(({ beats }) => beats.join()));
	return all(work).filter(({ beats }) => !had.has(beats.join()));
}

/** So often something is changed for it; what a change counts as against a second of silence; and after how many milliseconds no more are tried. */
const [TIMES, COST, LONG] = [8, 0.3, 4_000] as const;
/** Each silence counts, and each second of it. */
const weighed = (all: readonly Quiet[]) =>
	all.reduce((sum, { seconds }) => sum + 1 + seconds, 0);

/** The edits that leave the least silence in a work, with nothing wrong in it that was not so before. */
export function filled(
	work: Work,
	registered: Registered,
	{
		before,
		faultsIn,
		played,
	}: {
		before: Work;
		faultsIn: (work: Work) => number;
		played?: Played | undefined;
	},
): { work: Work; edits: Edit[]; quiet: Quiet[] } {
	const keeps = keptOf(before, work);
	const wrong = faultsIn(work);
	const until = performance.now() + LONG;
	let now = {
		work,
		edits: [] as Edit[],
		quiet: quietIn(work, before, registered),
	};
	for (let i = 0; i < TIMES && now.quiet.length; i++) {
		let best: (typeof now & { bad: number }) | undefined;
		const beats = now.quiet.flatMap((it) => it.beats);
		const had = weighed(now.quiet);
		for (const { edits, cost } of waysHeard(now.work, beats)) {
			if (performance.now() > until) break;
			if (!edits.every(keeps)) continue;
			const done = edited(now.work, edits, registered, played);
			if (!done.work || faultsIn(done.work) > wrong) continue;
			const quiet = quietIn(done.work, before, registered);
			const left = weighed(quiet);
			const bad = left + cost * COST;
			if (left > had - 0.5 || (best && bad >= best.bad)) continue;
			best = {
				work: done.work,
				edits: [...now.edits, ...done.edits],
				quiet,
				bad,
			};
		}
		if (!best) break;
		now = best;
	}
	return now;
}
