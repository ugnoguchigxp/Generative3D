/** What the grounds of all the halls have: their walls, floors, flags, galleries and plinths. */
import {
	type Frame,
	type Of,
	type P,
	board,
	point,
	within,
} from "../house/pieces";
import { slab } from "../landmark/kit";
import { inlaidFloor, standard } from "./adorn";
import { type Order, beams, column, thickOf } from "./build";
import { block, plate, wall } from "./furnish";
import { type HouseName, type Plan, houseOf } from "./plan";
import { closed, goesOn } from "./ways";
import {
	type Yard,
	ashlar,
	marble,
	pale,
	roofing,
	smoothStone,
	stands,
	timber,
} from "./yard";

export type Court = {
	yard: Yard;
	plan: Plan;
	name: HouseName;
	f: Frame;
	seed: number;
	ruin: number;
};

/** Garden walls behind a hall and along its sides, so far forward; they stop beside each way that comes in, with a post there. */
export function enclosed(
	{ yard, plan, name, f }: Court,
	high: number,
	front: number,
	of?: Of,
) {
	const {
		ground: [half, back],
	} = houseOf(name);
	const own = plan.grounds.get(name)!;
	for (const [turn, far, x0, x1] of [
		[Math.PI, back, -half, half],
		[Math.PI / 2, half, -front, back],
		[-Math.PI / 2, half, -back, front],
	] as const) {
		const side = within(f, [0, 0, 0], turn);
		const runs = closed(x0, x1, (along) => {
			const [x, , z] = point(side, [along, 0, far + 0.4]);
			return goesOn(plan, own, x, z, own.y);
		});
		for (const [a, b] of runs) {
			const [p, q] = [a > x0 + 0.01 ? a + 0.7 : a, b < x1 - 0.01 ? b - 0.7 : b];
			if (q - p < 1) continue;
			wall(yard, side, [p, q], far + 0.06, high, 0.52);
			for (const [end, there] of [
				[p, a > x0 + 0.01],
				[q, b < x1 - 0.01],
			] as const) {
				if (!there) continue;
				block(
					yard,
					side,
					[end - 0.34, 0, far - 0.54],
					[end + 0.34, high + 0.3, far + 0.14],
					of ?? ashlar(marble, 10),
				);
				board(
					yard.out,
					side,
					[end - 0.44, high + 0.3, far - 0.64],
					[end + 0.44, high + 0.46, far + 0.24],
					smoothStone(marble),
				);
			}
		}
	}
}
/** What each court has before its hall: a floor in its colours, cloths on poles, and gifts. */
export function kept(
	{ yard, f, name }: Court,
	{
		floor,
		poles = [],
		cloth = "madder",
		other = "indigo",
	}: {
		floor?: readonly [P, P];
		poles?: readonly P[];
		cloth?: Parameters<typeof standard>[4];
		other?: Parameters<typeof standard>[4];
	},
) {
	if (floor)
		inlaidFloor(yard, f, floor[0], floor[1], {
			border: 0.45,
			panels: name !== "demeter" && name !== "artemis",
		});
	for (const [k, at] of poles.entries())
		standard(
			yard,
			f,
			at,
			3.9,
			k % 2 ? other : cloth,
			((k % 3) + 1) as 1 | 2 | 3,
		);
}
/** A porch against a wall: along x, open to +z, its columns on the frame's origin. */
export function gallery(
	yard: Yard,
	f: Frame,
	long: number,
	deep: number,
	high: number,
	order: Order,
	of: Of,
) {
	const { out } = yard;
	const d = thickOf(order, high);
	const w = long / 2;
	const bays = Math.max(2, Math.round(long / Math.max(1.9, d * 3)));
	board(out, f, [-w - 0.4, -0.1, -deep - 0.2], [w + 0.4, 0.14, 0.5], of, {
		but: "d",
		laid: true,
	});
	yard.puts.raised.push(
		...[0.14].map((y) => ({
			...lyingOf(f, [0, 0.15 - deep / 2], [w + 0.4, deep / 2 + 0.35]),
			y: f.at[1] + y,
		})),
	);
	const on = within(f, [0, 0.14, 0]);
	for (let k = 0; k <= bays; k++) {
		const x = -w + (long * k) / bays;
		column(yard, on, [x, 0], order, high, of);
		stands(yard, on, [x, 0], [d * 0.55, d * 0.55]);
	}
	const { top, reach } = beams(yard, on, order, d, [-w, w], high, of, {
		pitch: long / bays,
		ends: [1, 1],
	});
	const up = top + deep * 0.26;
	block(yard, on, [-w, 0, -deep - 0.4], [w, up, -deep], ashlar(pale, 60));
	for (const s of [1, -1]) {
		const end = within(on, [s * (w - 0.18), 0, 0], Math.PI / 2);
		plate(
			yard,
			end,
			[
				[0.4, 0],
				[deep + 0.1, 0],
				[deep + 0.1, up],
				[0.4, top + 0.1],
			],
			0.36,
			ashlar(pale, 60),
		);
		stands(yard, on, [s * (w - 0.18), -deep / 2 - 0.2], [0.2, deep / 2 - 0.2]);
	}
	const [z0, z1] = [reach + 0.1, -deep - 0.5];
	const y = (z: number) => top + 0.16 - (z - reach) * 0.26;
	slab(
		out,
		on,
		[
			[-w - 0.4, y(z0), z0],
			[w + 0.4, y(z0), z0],
			[w + 0.4, y(z1), z1],
			[-w - 0.4, y(z1), z1],
		],
		0.15,
		roofing,
		timber,
	);
	return on;
}
export const lyingOf = (f: Frame, [x, z]: P, [half, deep]: P) => {
	const [px, , pz] = point(f, [x, 0, z]);
	return { x: px, z: pz, turn: Math.atan2(f.z[0], f.z[2]), half, deep };
};
/** A block that something stands on; answers where. */
export function plinth(
	yard: Yard,
	f: Frame,
	[x, z]: P,
	[half, deep]: P,
	high: number,
	turn = 0,
) {
	const own = within(f, [x, 0, z], turn);
	const of = smoothStone(marble);
	for (const [y0, y1, by] of [
		[0, 0.12, 0.1],
		[0.12, high - 0.1, 0],
		[high - 0.1, high, 0.07],
	] as const)
		board(
			yard.out,
			own,
			[-half - by, y0, -deep - by],
			[half + by, y1, deep + by],
			of,
			{ but: "d", laid: true },
		);
	stands(yard, own, [0, 0], [half + 0.1, deep + 0.1]);
	return within(own, [0, high, 0]);
}
