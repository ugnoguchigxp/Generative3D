/** Boxes that stand on a floor, turned about the way up: how far one is in another, and how far a place is from one. */
import type { P } from "../../../algorithms/rooms";
import type { Box } from "../../site";

/** Where its own left is, and its front. */
export const axes = (yaw: number): readonly [left: P, front: P] => [
	[Math.cos(yaw), -Math.sin(yaw)],
	[Math.sin(yaw), Math.cos(yaw)],
];
/** A place that is so far to the left of another and so far before it, by where that looks. */
export function off([x, z]: P, yaw: number, left: number, ahead: number): P {
	const [u, v] = axes(yaw);
	return [x + u[0] * left + v[0] * ahead, z + u[1] * left + v[1] * ahead];
}
export const cornersOf = ({ at, yaw, half: [a, b] }: Box): P[] => [
	off(at, yaw, a, b),
	off(at, yaw, a, -b),
	off(at, yaw, -a, -b),
	off(at, yaw, -a, b),
];
const reachOn = ({ at, yaw, half }: Box, [x, z]: P): [number, number] => {
	const [u, v] = axes(yaw);
	const middle = at[0] * x + at[1] * z;
	const round =
		Math.abs(u[0] * x + u[1] * z) * half[0] +
		Math.abs(v[0] * x + v[1] * z) * half[1];
	return [middle - round, middle + round];
};
/** Metres that two boxes are in each other as seen from above, and less than 0 if they are so far apart at the least; far apart if one is over the other. */
export function depth(a: Box, b: Box): number {
	if (a.low >= b.high - 0.005 || b.low >= a.high - 0.005) return -Infinity;
	return Math.min(
		...[...axes(a.yaw), ...axes(b.yaw)].map((axis) => {
			const [[from, to], [low, high]] = [reachOn(a, axis), reachOn(b, axis)];
			return Math.min(to, high) - Math.max(from, low);
		}),
	);
}
/** Metres from a place to the nearest side of a box, and less than 0 within it. */
export function toSide(
	[x, z]: P,
	{ at, yaw, half }: Pick<Box, "at" | "yaw" | "half">,
): number {
	const [u, v] = axes(yaw);
	const [dx, dz] = [x - at[0], z - at[1]];
	const a = Math.abs(dx * u[0] + dz * u[1]) - half[0];
	const b = Math.abs(dx * v[0] + dz * v[1]) - half[1];
	return a > 0 && b > 0 ? Math.hypot(a, b) : Math.max(a, b);
}
export const shifted = <T extends Box>(box: T, [x, z]: P): T => ({
	...box,
	at: [box.at[0] + x, box.at[1] + z],
});
/** Its corners, and places along its sides that are no further apart than so much. */
export function rimOf(box: Box, step = 0.2): P[] {
	const corners = cornersOf(box);
	return corners.flatMap((a, i) => {
		const b = corners[(i + 1) % 4]!;
		const many = Math.max(
			1,
			Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step),
		);
		return Array.from({ length: many }, (_, k): P => {
			const t = k / many;
			return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
		});
	});
}
/** The least box along x and z round some. */
export function around(boxes: readonly Box[]): Box {
	const all = boxes.flatMap(cornersOf);
	const [xs, zs] = [all.map(([x]) => x), all.map(([, z]) => z)];
	const [left, right] = [Math.min(...xs), Math.max(...xs)];
	const [back, front] = [Math.min(...zs), Math.max(...zs)];
	return {
		at: [(left + right) / 2, (back + front) / 2],
		yaw: 0,
		half: [(right - left) / 2, (front - back) / 2],
		low: Math.min(...boxes.map(({ low }) => low)),
		high: Math.max(...boxes.map(({ high }) => high)),
	};
}
