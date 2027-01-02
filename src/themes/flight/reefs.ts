import {
	twins,
	atoll,
	lagoon,
	reefGrid,
	type Request,
} from "../../algorithms/archipelago";
import { heightAt, type Field } from "../../algorithms/field";
import { randomOf } from "../../algorithms/random";

/** Even at maximum radius all relief ends 1808 m from the centre. Leave ocean on every cell edge. */
export const SPAN = 5120;
export const reefOrders: readonly { values: Request; seed: number }[] = [
	{ values: twins, seed: 7 },
	{ values: atoll, seed: 7 },
	{ values: lagoon, seed: 7 },
	{
		values: { ...twins, peak: 183, lagoonDepth: 3.25, cayCover: 0.21 },
		seed: 11,
	},
	{ values: { ...atoll, cayCover: 0.52, aspect: 0.76 }, seed: 3 },
	{ values: { ...lagoon, peak: 85, aspect: 0.81 }, seed: 12 },
];
const beds = new Map<number, Field>();
export function setReef(index: number, height: Float32Array) {
	beds.set(index, { height, ...reefGrid });
}
export const reefsReady = () => beds.size === reefOrders.length;
/** Fixed on the ground. Adjacent lanes start at different points in the succession of reefs. */
export function reefSite(i: number, j: number) {
	const random = randomOf(i, j, 4893);
	const kind = (((i - j) % 3) + 3) % 3;
	const index = kind + (random() < 0.5 ? 0 : 3);
	const turn = (random() - 0.5) * 0.36;
	return {
		x: i * SPAN + (random() - 0.5) * 780,
		z: j * SPAN,
		c: Math.cos(turn),
		s: Math.sin(turn),
		index,
	};
}
export function reefHeight(x: number, z: number) {
	const site = reefSite(Math.round(x / SPAN), Math.round(z / SPAN));
	const bed = beds.get(site.index);
	if (!bed) throw new Error("The reefs are not made yet");
	const u = x - site.x,
		v = z - site.z;
	return Math.max(
		0,
		heightAt(bed, site.c * u + site.s * v, site.c * v - site.s * u),
	);
}
