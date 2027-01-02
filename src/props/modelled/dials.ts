/** How the hands and the marks go on two round dials that look alike (scripts/stage-props/dials.py): the one that shows how fast an aeroplane flies, and a clock on a desk. Numbers alone, by the second (./playing.ts). */
import type { Key, Played, Plays } from "./playing";

/** All of it turns about the middle of the face, so high. */
const turning =
	(high: number) =>
	(...keys: Key[]): Played => ({ about: [0, high, 0], keys });
const turns = turning(0.132);
const clocks = turning(0.116);
const at = (turn: number) => turns({ at: 0, turn });
/** (It is turned round with all of it, to look at whoever stands before it.) */
const still = at(0);

/** Degrees with the clock from the top at which so many knots stand: dials.py draws the same. */
const KNOTS = [
	[60, 20],
	[100, 68],
	[120, 102],
	[140, 134],
	[160, 163],
	[180, 188],
	[200, 210],
	[250, 250],
	[300, 284],
	[350, 311],
	[400, 334],
] as const;
const angle = (knots: number) => {
	const i = Math.max(
		1,
		KNOTS.findIndex(([most]) => knots <= most),
	);
	const [[a, x], [b, y]] = [KNOTS[i - 1]!, KNOTS[i]!];
	return x + ((y - x) * (knots - a)) / (b - a);
};

/** Pushed away to where they are of no use; and where they stand for a landing of a jet of 122,000 pounds. */
const AWAY = [322, 344, 368, 394];
const SET = [132, 152, 177, 227];
const marks = (each: (i: number) => Played) =>
	Object.fromEntries(SET.map((_, i) => [`mark-${i}`, each(i)]));
const set = marks((i) => at(angle(SET[i]!)));
/** The hand is never quite still in the air. */
const trembles = { every: 2.3, by: 1.1 };
const needle = (...keys: readonly (readonly [at: number, knots: number])[]) =>
	turns(...keys.map(([at, knots]) => ({ at, turn: angle(knots) })));

/** (They cannot pass each other on the rim: the one that has furthest to go is the first.) */
const SLIDES = [
	[0.3, 1.9],
	[2.3, 3.2],
	[3.5, 4.3],
	[4.6, 5.2],
] as const;
export const slides: Plays = {
	still,
	needle: { ...needle([0, 290]), sways: trembles },
	...marks((i) => {
		const [from, to] = SLIDES[i]!;
		return turns(
			{ at: from, turn: angle(AWAY[i]!) },
			{ at: to, turn: angle(SET[i]!), way: "out" },
		);
	}),
};
export const slows: Plays = {
	still,
	needle: { ...needle([-1, 262], [6, 158]), sways: trembles },
	...set,
};
/** Four knots over the mark of the last of the way. */
export const holds: Plays = {
	still,
	needle: { ...needle([0, 136]), sways: trembles },
	...set,
};
/** On the runway it comes down to nothing, and the marks stay. */
export const rests: Plays = {
	still,
	needle: needle([0, 128], [20, 60]),
	...set,
};
/** Six under it all at once, and after a while back at it. */
export const drops: Plays = {
	still,
	needle: {
		...needle([0.2, 136], [1.1, 125], [1.6, 127], [2, 126], [5, 126], [8, 132]),
		sways: trembles,
	},
	...set,
};

const hands = (
	...keys: readonly (readonly [at: number, hours: number])[]
): Plays => ({
	still: clocks({ at: 0, turn: 0 }),
	hour: clocks(...keys.map(([at, hours]) => ({ at, turn: hours * 30 }))),
	minute: clocks(...keys.map(([at, hours]) => ({ at, turn: hours * 360 }))),
});
const stuck: Played = clocks({ at: 0, turn: 90 });
const none: Played = clocks({ at: 0, turn: 90, seen: false });
/** From two o'clock past four, faster than any clock goes. */
export const races: Plays = { ...hands([0, 2.05], [2.6, 4.1]), tape: none };
/** A strip of tape comes to be on it where it is three. */
export const taped: Plays = {
	...hands([0, 9.4]),
	tape: clocks(
		{ at: 0, turn: 90, seen: false },
		{ at: 0.01, turn: 90, seen: true, way: "jump" },
	),
};
/** With that on it, until its short hand is there. */
export const nears: Plays = { ...hands([0, 2.35], [3, 3]), tape: stuck };
export const plain: Plays = { ...hands([0, 2.02]), tape: none };
