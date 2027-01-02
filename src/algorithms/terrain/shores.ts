/** Land by the water, some tens of metres across, as one walks on it: a farm on a fjord, a strand, a skerry. */
import { noise2 } from "../value-noise";
import { gently, mix, smooth } from "../vector";
import { knollsAt, mounds, onKnoll } from "./bits";

export const shoreKinds = ["fjord-farm", "strand", "skerry"] as const;
export type ShoreKind = (typeof shoreKinds)[number];

/** What is known of a place before anything is levelled or trodden there. */
export type Lie = {
	high: number;
	/** How high the mounds in the turf stand over that. */
	mound: number;
	/** 0 to 1: bare rock; mown or grazed short, not heath; and metres inland from the water's edge. */
	bare: number;
	field: number;
	inland: number;
};
export type Shore = {
	water: number;
	far: number;
	/** What the sea has thrown up. */
	beach: "shingle" | "sand";
	lie(x: number, z: number): Lie;
};
type Asked = {
	relief: number;
	hummocks: number;
	across: number;
	away?: number;
};

/** -1 to 1, broad and soft. */
const wavy = (x: number, z: number, seed: number) => 2 * noise2(x, z, seed) - 1;

/**
 * A coast that runs along x with the water towards -z: how the beach climbs out of the water to `land`, over a small
 * bank that the storms have cut.
 */
function ashore(
	land: number,
	inland: number,
	water: number,
	{ slope, broad, deep }: { slope: number; broad: number; deep: number },
) {
	const beach =
		water + (inland > 0 ? slope * inland : Math.max(-deep, 0.34 * inland));
	return mix(beach, land, gently((inland - broad) / 1.1));
}

function fjordFarm(
	{ relief, hummocks, away = 13.2 }: Asked,
	seed: number,
): Shore {
	const water = -1.1;
	const line = (x: number) =>
		-away + 2.4 * wavy(x / 11, 3, seed + 1) + 0.9 * wavy(x / 3.1, 7, seed + 2);
	const ice = { apart: 11, many: 0.62, way: -1.25, size: 4.6 };
	return {
		water,
		far: 60,
		beach: "shingle",
		lie(x, z) {
			const inland = z - line(x);
			// The valley's sides: the hill on the left, a lower one on the right, and the slope at one's back.
			const west = smooth(12, 44, -x - 0.12 * z);
			const east = smooth(15, 46, x + 0.05 * z);
			const back = smooth(8, 34, z);
			const rise = relief * (8.5 * west + 4.2 * east + 3.4 * back);
			const wild = Math.max(west, east, 0.7 * back);
			const land =
				rise +
				relief *
					((0.55 + 1.6 * wild) * wavy(x / 9.5 + 5, z / 8, seed + 3) +
						0.2 * wavy(x / 3.3, z / 3.3, seed + 4));
			let high = ashore(land, inland, water, {
				slope: 0.17,
				broad: 2.5,
				deep: 4,
			});
			let bare = 0;
			for (const k of knollsAt(x, z, seed, ice)) {
				const own = onKnoll(k, x, z);
				high += relief * own.high;
				bare = Math.max(bare, own.bare);
			}
			const field =
				(1 - smooth(0.04, 0.4, wild)) *
				smooth(0.16, 0.4, noise2(x / 6 + 11, z / 6, seed + 5) + 0.25);
			const damp = smooth(0.3, 0.62, noise2(x / 7.5, z / 7.5 + 20, seed + 6));
			return {
				high,
				mound:
					0.34 *
					hummocks *
					(0.35 + 0.65 * damp) *
					(1 - bare) *
					smooth(3.4, 5, inland) *
					mounds(x, z, seed + 40),
				bare,
				field,
				inland,
			};
		},
	};
}

function strand({ relief, hummocks, away = 14.2 }: Asked, seed: number): Shore {
	const water = -1.1;
	const line = (x: number) =>
		-away + 2.6 * wavy(x / 17, 3, seed + 1) + 0.35 * wavy(x / 3, 7, seed + 2);
	return {
		water,
		far: 40,
		beach: "sand",
		lie(x, z) {
			const inland = z - line(x);
			// Old beaches lie one behind the other, each a little higher and long grown over.
			const ridges =
				0.16 * Math.sin((inland + 2 * wavy(x / 14, 1, seed + 3)) * 0.9);
			const sides = smooth(13, 42, Math.abs(x));
			const land =
				relief *
				(1.6 * sides +
					1.4 * smooth(8, 30, z) +
					ridges +
					0.34 * wavy(x / 8, z / 8, seed + 4) +
					0.12 * wavy(x / 2.7, z / 2.7, seed + 5));
			const high = ashore(land, inland, water, {
				slope: 0.11,
				broad: 4.2,
				deep: 3,
			});
			const damp = smooth(0.42, 0.7, noise2(x / 6, z / 6 + 20, seed + 6));
			return {
				high,
				mound:
					0.17 *
					hummocks *
					damp *
					smooth(5, 7, inland) *
					mounds(x, z, seed + 40),
				bare: 0,
				field:
					0.55 +
					0.45 * (1 - sides) * smooth(0.2, 0.6, noise2(x / 5, z / 5, seed + 7)),
				inland,
			};
		},
	};
}

function skerry({ relief, hummocks, across }: Asked, seed: number): Shore {
	const half = across / 2;
	return {
		water: 0,
		far: 0,
		beach: "shingle",
		lie(x, z) {
			const r = Math.hypot(x, z);
			const [c, s] = r > 1e-6 ? [x / r, z / r] : [1, 0];
			// Ragged, with a bay on the side one lands at (+z), where the rock goes down more gently.
			const landing = smooth(0.72, 0.98, s);
			const edge =
				half *
				(0.9 +
					0.2 * wavy(c * 1.6 + 5, s * 1.6 + 5, seed + 1) +
					0.1 * wavy(c * 4.3 + 9, s * 4.3, seed + 2) -
					0.08 * landing);
			const t = r / edge;
			const inland = edge - r;
			const joints =
				0.5 * wavy(x / 1.9, z / 1.9, seed + 3) +
				0.3 * wavy(x / 0.7, z / 0.7, seed + 4);
			const top =
				relief *
				(across / 24) *
				(2.1 +
					0.5 * wavy(x / 5, z / 5, seed + 5) -
					0.7 * landing * smooth(0.45, 0.9, t));
			// It comes down in steps to the water, and goes on down under it.
			const down = smooth(0.66 - 0.16 * landing, 1, t + 0.05 * joints);
			const tread = Math.floor(down * 4 + 0.35 * joints) / 4;
			const fall = mix(
				down,
				Math.max(0, Math.min(1, tread)),
				0.55 * (1 - landing),
			);
			const shelf = 4.5 * gently((t - 0.98) / 0.42);
			const high =
				top * (1 - fall) -
				0.35 * fall -
				shelf +
				0.13 * joints * smooth(0.5, 0.8, t);
			return {
				high,
				mound:
					0.16 *
					hummocks *
					(1 - smooth(0.5, 0.68, t)) *
					mounds(x, z, seed + 40),
				bare: smooth(0.56 - 0.1 * landing, 0.76, t + 0.1 * joints),
				field: 0.75,
				inland,
			};
		},
	};
}

export const shores: Record<ShoreKind, (asked: Asked, seed: number) => Shore> =
	{ "fjord-farm": fjordFarm, strand, skerry };
