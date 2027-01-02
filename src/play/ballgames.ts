/**
 * Moves of baseball and football: how long each takes, and when in it the ball is met or let go of. How they are done:
 * ../acting/ballgames.ts. When one answers another's ball: ./rallying.ts.
 */

type Plan = {
	/** Seconds after it has begun in which the ball leaves them, or comes to them. */
	strikes: number;
	/** And that all of it takes. */
	long: number;
	/** Metres a second that the ball has which leaves them; those without one keep it. */
	speed?: number;
	/** Whether it comes to them from elsewhere first. */
	comes?: true;
	/** It is held until they are to do something else. */
	held?: true;
};
const all = {
	pitch: { strikes: 2.033, long: 4.8, speed: 36 },
	"pitch-side": { strikes: 2.033, long: 4.8, speed: 34 },
	"pitch-under": { strikes: 2.033, long: 4.8, speed: 31 },
	"throw-ball": { strikes: 0.85, long: 3.45, speed: 24 },
	bat: { strikes: 1.5, long: 3.2, speed: 38, comes: true },
	"swing-miss": { strikes: 1.5, long: 3.2, comes: true },
	bunt: { strikes: 1.35, long: 3.05, speed: 7, comes: true },
	"catch-ball": { strikes: 1, long: 2.35, comes: true },
	"scoop-ball": { strikes: 1.05, long: 2.5, comes: true },
	"catch-low": { strikes: 1.9, long: 4, comes: true, held: true },
	"knee-catch": { strikes: 1.9, long: 4, comes: true, held: true },
	"shoot-ball": { strikes: 1.9, long: 4.85, speed: 25 },
	"long-ball": { strikes: 1.733, long: 4.4, speed: 20 },
	volley: { strikes: 0.98, long: 3.65, speed: 24, comes: true },
	"throw-in": { strikes: 0.883, long: 1.95, speed: 13 },
	"pass-ball": { strikes: 0.95, long: 3.7, speed: 11 },
	"trap-ball": { strikes: 0.72, long: 3.4, comes: true },
	"chest-trap": { strikes: 0.78, long: 3.35, comes: true },
	"thigh-trap": { strikes: 0.767, long: 3.45, comes: true },
	"head-ball": { strikes: 0.608, long: 3, speed: 11, comes: true },
	"dive-head": { strikes: 0.61, long: 5.5, speed: 13, comes: true },
	"catch-high": { strikes: 0.917, long: 2.5, comes: true },
	"save-ball": { strikes: 0.6, long: 5.4, comes: true },
	dribble: { strikes: 0, long: 4, held: true },
} as const satisfies Record<string, Plan>;
export type BallMove = keyof typeof all;
export const BALL_MOVES: Readonly<Record<BallMove, Plan>> = all;
export const isBallMove = (how: string): how is BallMove => how in all;

/** Metres that a ball goes of itself, before it is lost sight of, if it is for nobody. */
export const FLIES = 18;
/** Seconds that a ball takes from one to another so far off. */
export const flight = (how: BallMove, far: number) =>
	far / (BALL_MOVES[how].speed ?? 14);
