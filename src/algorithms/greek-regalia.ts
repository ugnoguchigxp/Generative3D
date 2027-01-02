/** Layout of ornaments along a shaft. Metres, +y up, the viewer on +z. */
import type { V } from "./vector";

/** Opposite helices pass in front of and behind the shaft in turn.
 * The lone serpent follows the bends in a branch, just outside its bark. */
export function coils(paired: boolean) {
	const top = paired ? 0.815 : 1.385;
	const axis = (y: number) =>
		paired
			? 0
			: 0.016 * Math.sin(12 * (y - 0.86)) + 0.008 * Math.sin(21 * (y - 0.86));
	const radius = (y: number) =>
		paired ? 0.013 : 0.019 + 0.002 * Math.sin(23 * y);
	const diameter = (t: number) =>
		0.006 + (paired ? 0.014 : 0.024) * Math.min(1, t * 5);
	const tails = (paired ? [-1, 1] : [1]).map((side) => (t: number): V => {
		const y = paired ? 0.347 + 0.307 * t : 0.98 + 0.359 * t;
		const angle = (t - 1) * Math.PI * (paired ? 4 : 4.5);
		// Seat both tails inside the collar, then open out over the first quarter turn.
		const r = paired
			? 0.031 + 0.041 * t - 0.013 * Math.max(0, 1 - 8 * t) ** 2
			: radius(y) + diameter(t) / 2 - 0.001;
		return [
			axis(y) + side * r * Math.cos(angle),
			y,
			side * r * Math.sin(angle),
		];
	});
	return { top, axis, radius, diameter, tails };
}

/** Strings fan from the tailpiece across the bridge to separate pegs. */
export function lyreStrings(count: number) {
	return Array.from({ length: count }, (_, i) => {
		const s = (2 * i) / (count - 1) - 1;
		return { peg: 0.117 * s, bridge: 0.087 * s, tail: 0.062 * s };
	});
}
