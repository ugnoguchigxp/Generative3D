/**
 * What a hand does with a thing as that runs: it has hold of one place of it after the other, or of a part that goes, and
 * so goes with that (`handle` in ../../play/gestures.ts). All by the thing's own seconds.
 */
import { Vector3 } from "three";
import type { V } from "../../algorithms/vector";
import type { Handled } from "../../player/drawn";

/** From one second to another the fingers are at this place, as it lies in the file; `part`: on this part, wherever that is. */
export type Holds = { from: number; to: number; at: V; part?: string };

/** Seconds in which a hand comes to the first of them, and goes off after the last. */
const COMES = 0.95;
const LEAVES = 0.85;
/** Metres that it is over a place before it has hold of it and after; and by how much more, for each metre to the next. */
const OVER = 0.045;
const RISES = 0.12;
/** Seconds from there down to it, and up again. */
const DOWN = 0.22;
/** How far its fingers open, on the way from one to the next, of all that they do. */
const OPENS = 0.8;

const eased = (x: number, a: number, b: number) => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
};

/** Where the fingers are at a second; `placed`: where that place of the thing is just then. */
export function handledAt(
	holds: readonly Holds[],
	seconds: number,
	placed: (at: V, part?: string) => Vector3,
): Handled | undefined {
	const [first, last] = [holds[0]!, holds.at(-1)!];
	const much =
		eased(seconds, first.from - COMES, first.from - DOWN) *
		(1 - eased(seconds, last.to + DOWN, last.to + LEAVES));
	if (much <= 0) return undefined;
	const where = ({ at, part }: Holds) => placed(at, part);
	const over = (it: Holds, up: number, grips: number): Handled => {
		const at = where(it);
		at.y += OVER * up;
		return { at, grips, much };
	};
	if (seconds < first.from) {
		const down = eased(seconds, first.from - DOWN, first.from);
		return over(first, 1 - down, 1 - OPENS * (1 - down));
	}
	const next = holds.findIndex(({ to }) => seconds <= to);
	if (next < 0) {
		const up = eased(seconds, last.to, last.to + DOWN);
		return over(last, up, 1 - OPENS * up);
	}
	const now = holds[next]!;
	if (seconds >= now.from) return over(now, 0, 1);
	const was = holds[next - 1]!;
	const part = eased(seconds, was.to, now.from);
	const [a, b] = [where(was), where(now)];
	const arc = Math.sin(Math.PI * part);
	const at = a.clone().lerp(b, part);
	at.y += (OVER + RISES * a.distanceTo(b)) * arc;
	return { at, grips: 1 - OPENS * arc, much };
}
