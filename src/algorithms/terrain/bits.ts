/** What makes ground out of a bare slope: mounds, knolls of rock, level places and trodden ways. A place and a seed alone decide them. */
import { hash2, noise2 } from "../value-noise";
import { gently, mix, smooth } from "../vector";

export type P = readonly [x: number, z: number];

/** A place that is to be level, as a floor or a yard is: turned `turn` radians about its middle, `long` along x before that. */
export type Keep = {
	at: P;
	long: number;
	wide: number;
	turn?: number;
	/** How high it lies; as high as the land about it if not given. */
	high?: number;
	/** Metres in which the land comes back to its own. */
	soft?: number;
	/** Whether the feet of people and beasts keep it bare. */
	trodden?: number;
	/** Whether something stands there, so that nothing grows. */
	clear?: boolean;
};
/** A way worn by feet, `wide` metres from side to side. */
export type Way = { points: readonly P[]; wide: number };

/** Metres from a place to the edge of a level one; less than 0 inside. */
export function offKeep(
	{ at, long, wide, turn = 0 }: Keep,
	x: number,
	z: number,
) {
	const [c, s] = [Math.cos(turn), Math.sin(turn)];
	const [dx, dz] = [x - at[0], z - at[1]];
	const u = Math.abs(dx * c - dz * s) - long / 2;
	const v = Math.abs(dx * s + dz * c) - wide / 2;
	return (
		Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0)
	);
}
/** Metres from a place to the middle of a way. */
export function offWay({ points }: Way, x: number, z: number) {
	let least = Infinity;
	for (let i = 1; i < points.length; i++) {
		const [a, b] = [points[i - 1]!, points[i]!];
		const [ex, ez] = [b[0] - a[0], b[1] - a[1]];
		const t = Math.min(
			1,
			Math.max(
				0,
				((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez || 1),
			),
		);
		least = Math.min(least, Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t));
	}
	return least;
}

/** Metres from mound to mound. */
const MOUND = 0.62;
/**
 * The mounds frost heaves up in old turf (thufur), 0 between them to 1 on their tops: round, close together, each of its
 * own breadth, about 0.45 to 0.75 m.
 */
export function mounds(x: number, z: number, seed: number) {
	const [u, v] = [x / MOUND, z / MOUND];
	const [i, j] = [Math.floor(u), Math.floor(v)];
	let top = 0;
	for (let b = j - 1; b <= j + 1; b++)
		for (let a = i - 1; a <= i + 1; a++) {
			const px = a + 0.5 + 0.56 * (hash2(a, b, seed) - 0.5);
			const pz = b + 0.5 + 0.56 * (hash2(a, b, seed + 1) - 0.5);
			const r = 0.42 + 0.2 * hash2(a, b, seed + 2);
			const d = ((u - px) ** 2 + (v - pz) ** 2) / (r * r);
			if (d >= 1) continue;
			// (Steeper at the side than a bell: a cushion.)
			top = Math.max(top, (1 - d * d) * (0.62 + 0.38 * hash2(a, b, seed + 3)));
		}
	return top;
}

/** A knoll the ice has gone over: ground smooth on the side it came from, plucked into steps on the other. */
export type Knoll = {
	at: P;
	/** Half its length the way the ice went, half its breadth, how high it stands. */
	long: number;
	wide: number;
	high: number;
	/** The way the ice went, in radians from +x towards +z. */
	way: number;
	seed: number;
};
/** The knolls that lie near a place, one at the most to a square of `apart` metres. `many`: the share of the squares that have one. */
export function knollsAt(
	x: number,
	z: number,
	seed: number,
	{
		apart,
		many,
		way,
		size,
	}: {
		apart: number;
		many: number;
		way: number;
		size: number;
	},
): Knoll[] {
	const [i, j] = [Math.floor(x / apart), Math.floor(z / apart)];
	const out: Knoll[] = [];
	for (let b = j - 1; b <= j + 1; b++)
		for (let a = i - 1; a <= i + 1; a++) {
			if (hash2(a, b, seed + 11) > many) continue;
			const k = (n: number) => hash2(a, b, seed + 12 + n);
			const long = size * (0.6 + 0.8 * k(0));
			out.push({
				at: [(a + 0.2 + 0.6 * k(1)) * apart, (b + 0.2 + 0.6 * k(2)) * apart],
				long,
				wide: long * (0.45 + 0.3 * k(3)),
				high: long * (0.24 + 0.2 * k(4)),
				way: way + 0.7 * (k(5) - 0.5),
				seed: Math.floor(k(6) * 1e6),
			});
		}
	return out;
}
/** How high a knoll stands at a place, and how much of what one sees there is bare rock. */
export function onKnoll(k: Knoll, x: number, z: number) {
	const [c, s] = [Math.cos(k.way), Math.sin(k.way)];
	const [dx, dz] = [x - k.at[0], z - k.at[1]];
	const rag = 0.34 * (noise2(x / 1.7, z / 1.7, k.seed) - 0.5);
	const u = dx * c + dz * s;
	const v = -dx * s + dz * c;
	const lee = u > 0;
	const e = Math.hypot(u / (k.long * (lee ? 0.62 : 1)), v / k.wide) + rag;
	if (e >= 1) return { high: 0, bare: 0 };
	let h = lee ? 1 - gently((e - 0.3) / 0.7) : 1 - e * e;
	if (lee) {
		// Blocks have come away along the joints: treads and risers.
		const steps = 4;
		const q = h * steps + 0.5 * (noise2(x * 0.9, z * 0.9, k.seed + 1) - 0.5);
		h = mix(
			h,
			Math.max(0, (Math.floor(q) + gently((q % 1) * 3)) / steps),
			0.75,
		);
	}
	// Fine grooves the way the ice went.
	const groove = noise2(v * 3.4 + 9, u * 0.35, k.seed + 2) - 0.5;
	const patch = noise2(x / 2.3 + 40, z / 2.3, k.seed + 3);
	return {
		high:
			k.high * Math.max(0, Math.min(1, h)) +
			0.09 * groove * gently((1 - e) * 4),
		bare:
			smooth(0.02, 0.24, 1 - e) *
			(lee ? 1 : smooth(0.16, 0.42, patch + 0.5 * (1 - e))),
	};
}
