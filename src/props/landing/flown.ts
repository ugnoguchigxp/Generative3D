/** Where an aeroplane is that comes down to a runway, by the second: metres and radians, and nothing remembered. */
import { RUNWAY } from "../../parts/airfield/glsl";

const FOOT = 0.3048;
/** Metres a second along it and down, as at 136 knots with 700 feet a minute. */
const [ALONG, DOWN] = [70, 3.56] as const;
/** So high its wheels are where it begins to hold its nose up, and how fast it still sinks as they touch the ground. */
const [HOLDS, SOFT] = [11, 0.7] as const;
/** Metres that a second takes from its speed on the ground. */
const BRAKES = 2.6;
/** How high the eyes of whoever flies it are over its wheels. */
const EYES = 5.4;

/** Seconds from where it begins to hold up its nose until it touches: it sinks the slower the lower it is. */
const RATE = (DOWN - SOFT) / HOLDS;
const HELD = Math.log(DOWN / SOFT) / RATE;
/** Seconds until it touches the ground from so many feet over it. */
export const touchesIn = (feet: number) => {
	const high = feet * FOOT;
	return high > HOLDS
		? (high - HOLDS) / DOWN + HELD
		: Math.log((SOFT + RATE * high) / SOFT) / RATE;
};

export type Flown = {
	/** Its eyes, from the middle of where the runway begins, which it goes along to +z. */
	at: readonly [x: number, y: number, z: number];
	/** How far it leans to its left, and how far its nose is up. */
	leans: number;
	nose: number;
};
export function flownAt(
	seconds: number,
	{ high, gust }: { high: number; gust: number },
): Flown {
	// (One that never comes open is as far off as it may be.)
	const t = Math.max(seconds, -40);
	const left = touchesIn(high) - t;
	const wheels =
		left <= 0
			? 0
			: left > HELD
				? HOLDS + (left - HELD) * DOWN
				: (SOFT * (Math.exp(RATE * left) - 1)) / RATE;
	const stops = ALONG / BRAKES;
	const on = Math.min(-left, stops);
	const z =
		RUNWAY.touch +
		60 +
		(left > 0 ? -ALONG * left : ALONG * on - (BRAKES * on * on) / 2);
	const air = Math.min(1, wheels / 6);
	const since = gust ? t - gust : -1;
	const shaken =
		since > 0 ? Math.exp(-since / 1.7) * Math.min(1, since / 0.25) : 0;
	const wave = (often: number, off = 0) =>
		Math.sin(2 * Math.PI * often * t + off);
	return {
		at: [
			air * (1.4 * wave(0.05) + 9 * shaken * Math.sin(since * 1.7)),
			wheels +
				EYES +
				air * (0.3 * wave(0.21, 2) - 5 * shaken * Math.sin(since * 2.6)),
			z,
		],
		leans: air * (0.012 * wave(0.09, 1) + 0.1 * shaken * Math.sin(since * 3.1)),
		nose:
			air * (0.004 * wave(0.17) - 0.035 * shaken * Math.sin(since * 4.3)) +
			(left <= 0 && on < stops ? 0.0016 * wave(4.7) * (1 - on / stops) : 0),
	};
}
