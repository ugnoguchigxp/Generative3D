import { SAMPLE, STEP, type Transit } from "./dive-plan";
import { mixSeed } from "./noise";

/** The observer keeps moving while levelling off to watch the crossing. */
export const WATCH = 24;
export function transit(
	path: Float32Array,
	from: number,
	start: number,
	rising: boolean,
	seed: number,
): Transit {
	const i = SAMPLE * Math.round((start + WATCH / 2 - from) / STEP);
	const a = path[i + 3]!,
		c = Math.cos(a),
		s = Math.sin(a);
	const side = mixSeed(seed, 8261) % 2 ? 1 : -1;
	const kind = rising ? "u-boat" : "modern-sub";
	// Offset the keel so the hull centre is in the window, above on ascent and below on descent.
	const across = side * 10.2,
		distance = rising ? 32 : 37;
	return {
		kind,
		start,
		end: start + WATCH,
		x: path[i]! + c * distance,
		y: path[i + 1]! + Math.tan(path[i + 5]!) * distance - (rising ? 3 : 5),
		z: path[i + 2]! + s * distance,
		vx: -s * across,
		vz: c * across,
	};
}
export function passingAt(pass: Transit, time: number) {
	const dt = time - (pass.start + pass.end) * 0.5;
	return {
		x: pass.x + dt * pass.vx,
		y: pass.y,
		z: pass.z + dt * pass.vz,
		yaw: Math.atan2(pass.vx, pass.vz),
		angle: dt * 3.6,
	};
}
