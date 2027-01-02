/** Where in a room (./registered.ts) a lens can be, and what it sees from there. */
import type { Spot, Within } from "./registered";
import { apart, off } from "./ways";

/** Metres that a lens is at the least from a wall, and from what stands there. */
const FREE = 0.3;
/** Metres that something is at the least beside what one sees past it. */
const PAST = 0.12;

/** Whether a place is within such corners. */
export const isIn = (walls: readonly Spot[], [x, z]: Spot) =>
	walls.reduce((is, [ax, az], i) => {
		const [bx, bz] = walls[(i + 1) % walls.length]!;
		const crosses =
			az > z !== bz > z && x < ax + ((bx - ax) * (z - az)) / (bz - az);
		return crosses ? !is : is;
	}, false);
/** Whether there is room for a lens at that place in it. */
export const hasRoom = ({ walls, stands }: Within, at: Spot) =>
	isIn(walls, at) &&
	walls.every((it, i) => off(at, it, walls[(i + 1) % walls.length]!) > FREE) &&
	stands.every(({ from, to, wide }) => off(at, from, to) > wide / 2 + FREE);
/** As near to that place as a lens can be before the walls: it stops at them. */
export function stopped({ walls }: Within, at: Spot): Spot {
	const least = FREE + 0.01;
	const sides = walls.map(
		(from, i) => [from, walls[(i + 1) % walls.length]!] as const,
	);
	const about = sides.reduce(
		(sum, [a, b]) => sum + a[0] * b[1] - b[0] * a[1],
		0,
	);
	let now = at;
	// (Once for a wall, and once more in a corner.)
	for (let i = 0; i < 4; i++) {
		const within = isIn(walls, now);
		let near: { off: number; to: Spot } | undefined;
		for (const [a, b] of sides) {
			const [x, z] = [b[0] - a[0], b[1] - a[1]];
			const long = Math.hypot(x, z);
			if (!long) continue;
			const along = ((now[0] - a[0]) * x + (now[1] - a[1]) * z) / (long * long);
			const t = Math.min(1, Math.max(0, along));
			const on: Spot = [a[0] + t * x, a[1] + t * z];
			const off = Math.hypot(now[0] - on[0], now[1] - on[1]);
			if (near && near.off <= off + 1e-9) continue;
			const by = (Math.sign(about) * least) / long;
			near = { off, to: [on[0] - z * by, on[1] + x * by] };
		}
		if (!near || (within && near.off >= least - 1e-6)) return now;
		now = near.to;
	}
	return now;
}
/** Whether nothing that stands there is between two places, and no corner of the walls. */
export const seesPast = ({ walls, stands }: Within, eye: Spot, at: Spot) =>
	walls.every(
		(it, i) => apart([eye, at], [it, walls[(i + 1) % walls.length]!]) > PAST,
	) &&
	stands.every(
		({ from, to, wide }) => apart([eye, at], [from, to]) > wide / 2 + PAST,
	);
