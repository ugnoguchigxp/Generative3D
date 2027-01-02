/** The dry land that the road goes through, in numbers alone: level along the road, and dunes beyond. And the plain of grass that has the same shape. */
import { dune, duneKinds, heightAt } from "../../algorithms/dune";
import type { Land } from "../../algorithms/grounds";
import { hash2 } from "../../algorithms/value-noise";
import { mix, smooth } from "../../algorithms/vector";

/** So far from the road's middle line it is level, and so far off the dunes are as high as they are. */
const [LEVEL, FULL] = [26, 170] as const;
/** The road is so long to either side of its middle, for those who go along it and a little more. */
const HALF = 20;
/** Metres to either side of its middle line that people have gone on. */
export const WIDE = 1.5;
const SEED = 2;
/**
 * Where among the dunes the road lies, how far they are turned and how much smaller they are than they grew: of all that was
 * tried, there the crests go up and down the most against the sky at both ends of the road and behind it.
 */
const [AMONG, TURN, FINER] = [[1843, 524], 0.52, 1.9] as const;
/** How high they are, of what they grew to: one sees over whoever is on the road. */
const HIGH = 0.66;
const ROUND = [
	[-5, -5],
	[5, -5],
	[-5, 5],
	[5, 5],
] as const;
const [COS, SIN] = [Math.cos(TURN), Math.sin(TURN)];
let dunes: ReturnType<typeof dune> | undefined;

/** Metres from the stretch of road that is played on. */
const off = (x: number, z: number) =>
	Math.hypot(Math.max(0, Math.abs(x) - HALF), z);
function at(x: number, z: number) {
	const far = off(x, z);
	if (far <= LEVEL) return 0;
	dunes ??= dune(duneKinds.low, SEED);
	const [u, v] = [(x * COS - z * SIN) * FINER, (x * SIN + z * COS) * FINER];
	// (Between four places near by: a crest that is sharper than the ground's own mesh comes out as a saw.)
	let sum = 0;
	for (const [i, k] of ROUND)
		sum += heightAt(dunes, u + AMONG[0] + i, v + AMONG[1] + k);
	return (HIGH * sum * smooth(LEVEL, FULL, far)) / ROUND.length;
}
export const sands: Land = {
	at,
	stands: at,
	over: at,
	paved: (_, z) => WIDE - Math.abs(z),
	dry: () => 99,
	woods: () => 0,
};
/** The same land under grass, with lower hills, and woods on these. */
const lower = (x: number, z: number) => 0.6 * at(x, z);
export const plains: Land = {
	...sands,
	at: lower,
	stands: lower,
	over: lower,
	woods: (x, z) => smooth(80, 260, off(x, z)) * smooth(2, 8, lower(x, z)),
};

/** Stones along both sides of the road, that one finds it by, and a few larger ones further off: none where somebody goes or stands. */
export type Stone = {
	x: number;
	z: number;
	metres: number;
	turn: number;
	seed: number;
};
const any = (i: number, use: number) => hash2(i, use, SEED);
export const stones: readonly Stone[] = [
	...Array.from({ length: 44 }, (_, i): Stone => {
		const side = i % 2 ? 1 : -1;
		return {
			x: -21 + i + mix(-0.4, 0.4, any(i, 1)),
			z:
				side * (WIDE + 0.25) + (side < 0 ? -0.2 : 0.5) + 0.5 * any(i, 2) * side,
			metres: mix(0.1, 0.3, any(i, 3) ** 2),
			turn: any(i, 4) * 6.28,
			seed: 1 + (i % 7),
		};
	}),
	...(
		[
			[-9.4, -5.6, 1.1],
			[-8.3, -6.3, 0.6],
			[9.8, -8.2, 1.5],
			[11.4, -7.6, 0.8],
			[-15.6, -9.4, 1.8],
			[-1.6, -10.8, 0.9],
			[17.4, -5.2, 0.7],
			[-13.2, 8.6, 1.2],
			[14.6, 9.2, 1.4],
		] as const
	).map(([x, z, metres], i): Stone => ({
		x,
		z,
		metres,
		turn: i * 1.7,
		seed: 11 + i,
	})),
];
