/** Exterior study dimensions in metres. See spec/.archived/washington-landmarks-2026-12-29.md. */
import type { Values } from "../values";
import type { Work } from "./kit";

export const buildingValues = {
	scale: {
		means: "Uniform size relative to the full-size exterior",
		usual: 1,
		least: 0.25,
		most: 2,
	},
} as const satisfies Values;

export function scaled(build: (work: Work) => void) {
	return (work: Work, { scale }: { scale: number }) => {
		build(work);
		const { position } = work.out;
		if (scale !== 1)
			for (let i = 0; i < position.length; i++)
				position[i] = position[i]! * scale;
		return [];
	};
}
const foot = 0.3048;
export const residence = {
	wide: 168 * foot,
	deep: 85.5 * foot,
	extent: 152 * foot,
	north: (9 + 8 / 12) * foot,
	porch: 3.46,
};
const side = 921.6 * foot;
export const halfAngle = Math.PI / 5;
const radius = side / (2 * Math.sin(halfAngle)),
	apothem = radius * Math.cos(halfAngle);
// landmark() centres the bounding box. The court is between the front edge and the opposite vertex.
export const pentagonPlan = {
	side,
	radius,
	apothem,
	front: apothem + 7.4 + 7 * 0.4,
	ring: 20,
	gap: 9,
	roof: 19.2,
};

export function lawnLevel(z: number) {
	const t = Math.max(0, Math.min(1, (z + 11) / 22));
	return residence.north * t * t * (3 - 2 * t);
}
