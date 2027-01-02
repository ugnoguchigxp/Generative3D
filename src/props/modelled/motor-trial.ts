/** The bench test, timed from the motor's start in the workshop. */
import type { Plays } from "./playing";

const STARTED = 1.2;
const THROWN = 13.8;
const REST = 0.48;
const BACK_UP = 1;
const SPEED = 0.55 * 360;
const atThrow = SPEED * (THROWN - STARTED / 2);
const atRest = atThrow + (SPEED * REST) / 2;
const backAt = THROWN + REST + BACK_UP;
const atBackSpeed = atRest - (SPEED * BACK_UP) / 2;

export const motorTrial = {
	rotor: {
		about: [0, 0.78, 0],
		keys: [
			{ at: 0, turn: 0 },
			{ at: STARTED, turn: (SPEED * STARTED) / 2, way: "in" },
			{ at: THROWN, turn: atThrow },
			{ at: THROWN + REST, turn: atRest, way: "out" },
			{ at: backAt, turn: atBackSpeed, way: "in" },
			{ at: 45, turn: atBackSpeed - SPEED * (45 - backAt) },
		],
	},
	lever: {
		about: [0.28, 0.265, 0.162],
		keys: [
			{ at: 0, tip: 0 },
			{ at: THROWN - 0.85, tip: 0 },
			{ at: THROWN, tip: 180, way: "soft" },
		],
	},
} satisfies Plays;
