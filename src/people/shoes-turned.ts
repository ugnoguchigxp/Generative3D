/**
 * Shoes sewn inside out and turned, as they were in the north about the year 1000: one thin sole and no heel, soft
 * leather up to the ankle, and something to pull it close there. How each pair is cut follows from what is asked of it.
 */
import { Vector3 } from "three";
import {
	bounds,
	type Builder,
	hull,
	lerp,
	type Point,
	reach,
} from "./extras-mesh";
import type { Outfit } from "./outfit";
import { LACE } from "./shoes-art";
import type { Foot } from "./shoes-foot";
import type { Shape } from "./shoes-kinds";
import type { Choice } from "./wear-kind";

/** What holds such a shoe on the foot. */
export const shoeTies: Choice[] = [
	{ name: "none", label: "留め具なし" },
	{ name: "toggles", label: "革の留め玉" },
	{ name: "thong", label: "足首の革ひも" },
];
export type Cut = Pick<Outfit, "shoeHigh" | "shoeToe" | "shoeTie">;

const share = (n: number) => Math.min(1, Math.max(0, n));
/** So high it is still open over the instep; from there on it has a leg of its own. */
const LOW = 0.3;

/** The numbers of a pair: how high it comes, and how its toe is cut. */
export function turned(shape: Shape, { shoeHigh, shoeToe }: Cut): Shape {
	const [high, toe] = [share(shoeHigh), share(shoeToe)];
	const up = Math.min(1, high / LOW);
	return {
		...shape,
		toe: lerp(0.002, 0.03, toe),
		box: lerp(0.0315, 0.0245, toe),
		blunt: lerp(2.7, 1.9, toe),
		collar: [
			lerp(0.058, 0.09, up),
			lerp(0.044, 0.08, up),
			lerp(0.052, 0.092, up),
		],
		open: lerp(0.09, 0.056, up),
		shaft: high > LOW ? lerp(0.106, 0.2, (high - LOW) / (1 - LOW)) : undefined,
	};
}

/** Where a place so far round the leg is: 0 behind, 0.25 on the outer side, 0.5 in front, and so far off the skin. */
function skin(foot: Foot, y: number) {
	const outline = hull(foot.level(y));
	const b = bounds(outline);
	const middle: Point = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
	return (turn: number, off: number) => {
		const a = (turn + 0.5) * Math.PI * 2;
		const way: Point = [Math.cos(a), -Math.sin(a)];
		const far = reach(outline, middle, way) + off;
		return foot.world(middle[0] + way[0] * far, middle[1] + way[1] * far, y);
	};
}
const AROUND = 20;
const how = (foot: Foot) => ({
	uv: () => LACE,
	bind: (p: Vector3) => foot.bind(0, p.y),
	line: 0.7,
});

/** Rolls of leather on the outer side, each pulled through a loop that comes from the front. */
function toggles(mesh: Builder, foot: Foot, top: number, room: number) {
	const from = foot.ankle - 0.004;
	const heights = top - from > 0.05 ? [top - 0.018, top - 0.05] : [top - 0.016];
	for (const y of heights) {
		const on = skin(foot, y);
		const off = room + 0.0024;
		const [front, back] = [0.47, 0.345];
		const loop = Array.from({ length: 6 }, (_, i) =>
			on(lerp(front, back, i / 5), off),
		);
		mesh.tube(loop, 0.0023, 5, how(foot));
		const [a, b] = [
			on(back + 0.004, off + 0.003),
			on(back - 0.03, off + 0.003),
		];
		const middle = a.clone().add(b).divideScalar(2);
		const along = a.clone().sub(b).normalize();
		const up = new Vector3(0, 1, 0);
		mesh.ball(
			middle,
			[
				up.clone().multiplyScalar(0.0088),
				along.clone().multiplyScalar(0.0046),
				along.clone().cross(up).normalize().multiplyScalar(0.0042),
			],
			5,
			8,
			how(foot),
		);
	}
}

/** A thong drawn through the leather all round the ankle; its ends are tied in front. */
function thong(
	mesh: Builder,
	foot: Foot,
	top: number,
	room: number,
	least: number,
) {
	const on = skin(foot, Math.min(top - 0.006, Math.max(least, top - 0.026)));
	mesh.tube(
		Array.from({ length: AROUND }, (_, i) => on(i / AROUND, room + 0.0012)),
		0.0025,
		5,
		{ ...how(foot), loop: true },
	);
	const knot = on(0.5, room + 0.004);
	const ahead = on(0.5, room + 0.02)
		.sub(knot)
		.normalize();
	const aside = new Vector3(0, 1, 0).cross(ahead).normalize();
	const spot = ([out, up, far]: readonly number[], g: number) =>
		knot
			.clone()
			.addScaledVector(aside, g * out!)
			.addScaledVector(ahead, far!)
			.add(new Vector3(0, up!, 0));
	mesh.ball(
		knot,
		[
			aside.clone().multiplyScalar(0.0058),
			new Vector3(0, 0.0048, 0),
			ahead.clone().multiplyScalar(0.0042),
		],
		5,
		8,
		how(foot),
	);
	for (const g of [1, -1])
		mesh.tube(
			(
				[
					[0.002, 0, 0.001],
					[0.011, -0.004, 0.006],
					[0.0155, -0.02, 0.0055],
					[0.0165, -0.036 - 0.004 * g, 0.004],
				] as const
			).map((p) => spot(p, g)),
			0.0021,
			5,
			how(foot),
		);
}

/** The same over a low shoe: one strap across the instep, held at its outer edge. */
function strapped(
	mesh: Builder,
	foot: Foot,
	at: { s: number; t: number; gap: number; y: number },
	round: boolean,
) {
	const steps = 8;
	const path = Array.from({ length: steps + 1 }, (_, i) => {
		const t = (i / steps) * 2 - 1;
		return foot.world(
			at.s - 0.004 * t * t,
			at.t + t * (at.gap + 0.004),
			at.y + 0.0055 + 0.009 * (1 - t * t),
		);
	});
	const held = {
		uv: () => LACE,
		bind: (p: Vector3) => foot.bind(at.s, p.y),
		line: 0.7,
	};
	mesh.tube(path, 0.003, 6, held);
	const end = path[round ? steps / 2 : steps]!;
	mesh.ball(
		end,
		[
			new Vector3(0.005, 0, 0),
			new Vector3(0, round ? 0.0046 : 0.0085, 0),
			new Vector3(0, 0, 0.005),
		],
		5,
		8,
		held,
	);
}

/** Puts on what holds the shoe: round its leg that ends at `top`, or over the opening of a low one. */
export function tied(
	mesh: Builder,
	foot: Foot,
	tie: string,
	leg: { top: number; room: number },
	low: { s: number; t: number; gap: number; y: number },
) {
	if (!shoeTies.slice(1).some(({ name }) => name === tie)) return;
	if (!leg.top) strapped(mesh, foot, low, tie === "thong");
	else if (tie === "toggles") toggles(mesh, foot, leg.top, leg.room);
	else thong(mesh, foot, leg.top, leg.room, low.y + 0.012);
}
