/** Where a house's walls, posts and ridge stand, from its values: metres, the doorway's sill at 0, 0, and outside towards +z. */
import type { P } from "../terrain/bits";
import { hash2 } from "../value-noise";
import { gently, mix } from "../vector";
import type { Asked } from "./index";

/** A place on the outline of a wall's foot: the way out from there, and metres round to it. */
export type Edge = { p: P; out: P; round: number };
export type Plan = Asked & {
	seed: number;
	/** The inner room's middle line lies at this z, from x = `left` to `right`. */
	middle: number;
	left: number;
	right: number;
	/** Half the breadth of the room there. */
	half(x: number): number;
	/** The outline `off` metres outside the room, going round it: the front from left to right first. */
	outline(off: number, step: number): Edge[];
	/** Where the ridge runs, and how high it and the walls are. */
	ridge: { from: number; to: number; high: number };
	/** How far the eaves are swept up over a door that is higher than they are and has no gable of its own; and the wall's top under them. */
	brow(x: number): number;
	raised(x: number): number;
	/** How high the roof lies over a place inside its eaves. */
	roofAt(x: number, z: number): number;
	/** The opening cut for the door, as far as the posts' outer sides. */
	gate: { half: number; high: number };
	/** How deep the way in is: through the wall, and on to where the roof is over the door's height. */
	passage: number;
	chance(k: number, n: number): number;
};
/** How far the eaves stand out over the wall, and how thick the roof is. */
export const EAVES = 0.26;
export const THICK = 0.2;
/** How high the roof is from the eaves (0) to the ridge (1): straight, and round over the top. */
export const crown = (t: number) =>
	t < 0.9 ? t : 0.9 + 0.055 * (1 - ((1 - t) / 0.1) ** 2);

/** What is left, that far up the roof, of the sweep over a door. */
export const swept = (t: number) => Math.max(0, 1 - t / 0.8) ** 2;

export function planOf(v: Asked, seed: number): Plan {
	const left = -v.long * v.doorAt;
	const right = left + v.long;
	const half = (x: number) => {
		const t = (2 * (x - left)) / v.long - 1;
		return (v.wide / 2) * (1 - 0.24 * v.bow * Math.min(1, t * t));
	};
	const middle = -half(0) - v.wall.thick;
	const chance = (k: number, n: number) => hash2(k, n, seed);
	const gate = { half: v.door.wide / 2 + 0.17, high: v.door.high + 0.22 };

	function outline(off: number, step: number) {
		const r = Math.min(0.35 + 0.55 * off, 1.1) * v.round;
		const ends: P[] = [];
		const front: P[] = [];
		const [a, b] = [left - off, right + off];
		// (The gate's own sides are always among the places.)
		const stops = [a + r, -gate.half, gate.half, b - r];
		for (let i = 1; i < stops.length; i++) {
			const [from, to] = [stops[i - 1]!, stops[i]!];
			const many = Math.max(1, Math.round((to - from) / step));
			for (let k = i === 1 ? 0 : 1; k <= many; k++) {
				const x = mix(from, to, k / many);
				front.push([x, half(Math.min(right, Math.max(left, x))) + off]);
			}
		}
		const deep = half(right) + off;
		const arc = Math.max(1, Math.round((r * Math.PI) / 2 / step));
		if (r > 0.02)
			for (let k = 1; k < arc; k++) {
				const t = ((k / arc) * Math.PI) / 2;
				ends.push([b - r + r * Math.sin(t), deep - r + r * Math.cos(t)]);
			}
		const side = Math.max(1, Math.round((2 * (deep - r)) / step));
		for (let k = 0; k <= side; k++)
			ends.push([b, mix(deep - r, -(deep - r), k / side)]);
		if (r > 0.02)
			for (let k = arc - 1; k > 0; k--) {
				const t = ((k / arc) * Math.PI) / 2;
				ends.push([b - r + r * Math.sin(t), -(deep - r + r * Math.cos(t))]);
			}
		// What is on the right is on the left too, and the back is as the front is.
		const far = [...front].reverse().map(([x, z]): P => [x, -z]);
		const back = ends.map(([x, z]): P => [left + right - x, -z]);
		const all = [...front, ...ends, ...far, ...back];
		const places = all.filter((p, i) => {
			const q = all[(i + all.length - 1) % all.length]!;
			return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4;
		});
		let round = 0;
		return places.map((p, i): Edge => {
			const before = places[(i + places.length - 1) % places.length]!;
			const after = places[(i + 1) % places.length]!;
			if (i) round += Math.hypot(p[0] - before[0], p[1] - before[1]);
			const [dx, dz] = [after[0] - before[0], after[1] - before[1]];
			const l = Math.hypot(dx, dz) || 1;
			return { p: [p[0], p[1] + middle], out: [-dz / l, dx / l], round };
		});
	}

	const over = v.wall.thick + EAVES;
	const pitch = Math.tan((v.pitch * Math.PI) / 180);
	const rise = (v.wide / 2 + v.wall.thick * 0.55) * pitch;
	// (However steep its ends, a ridge is left between them.)
	const inset = Math.min(v.hip * (half(right) + over) - over, v.long / 2 - 0.3);
	const ridge = {
		from: left + inset,
		to: right - inset,
		high: v.wall.high + rise,
	};
	const lift = v.porch
		? 0
		: Math.max(0, gate.high + THICK + 0.02 - v.wall.high);
	// (It has come down again before the corners.)
	const side = Math.min(-left, right) + v.wall.thick - gate.half - 0.1;
	const brow = (x: number) =>
		lift * (1 - gently((Math.abs(x) - gate.half - 0.1) / Math.min(1.1, side)));
	const roofAt = (x: number, z: number) => {
		const e = Math.min(right, Math.max(left, x));
		const aside = Math.abs(z - middle) / (half(e) + over);
		const end =
			v.hip > 0.05
				? Math.max(ridge.from - x, x - ridge.to, 0) / (inset + over)
				: 0;
		const t = 1 - Math.min(1, Math.max(aside, end));
		return (
			v.wall.high + rise * crown(t) + (z > middle ? brow(x) * swept(t) : 0)
		);
	};
	let passage = v.wall.thick;
	while (
		roofAt(0, -passage) - THICK - 0.04 < v.door.high + 0.03 &&
		passage < v.wall.thick + v.wide / 2
	)
		passage += 0.05;
	return {
		...v,
		seed,
		middle,
		left,
		right,
		half,
		outline,
		ridge,
		brow,
		raised: (x) => brow(x) * swept(EAVES / (half(0) + over)),
		roofAt,
		gate,
		passage,
		chance,
	};
}
