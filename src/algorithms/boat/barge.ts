import type { V } from "../vector";

/** Along the canal, in metres. Every size is length, height, width. */
function barge(
	long: number,
	wide: number,
	side: number,
	cabin: number,
	room: V,
	roof: V,
	load: number,
	hold: V,
) {
	return {
		long,
		wide,
		deck: -1.7 + side,
		side,
		half: [long / 2, wide / 2] as const,
		cabin,
		room,
		roof,
		load,
		hold,
	};
}
export const covered = barge(
	13.6,
	3.3,
	0.75,
	-4,
	[2.6, 1.25, 2.3],
	[2.9, 0.1, 2.6],
	1.7,
	[6.6, 0.55, 2.755],
);
export const freight = barge(
	16.8,
	4.2,
	1.08,
	-4.4,
	[3.2, 2.2, 2.7],
	[3.6, 0.16, 3.1],
	3.3,
	[6.1, 2.2, 2.4],
);

/** The reflection shows the envelope of both load arrangements, including the roof overhang. */
export function reflected({
	cabin,
	roof,
	room,
	load,
	hold,
	side,
}: typeof freight) {
	return {
		aft: cabin - roof[0] / 2,
		fore: cabin + roof[0] / 2,
		high: room[1],
		side,
		from: load - hold[0] / 2,
		to: load + hold[0] / 2,
		loadHeight: hold[1] - 0.2,
	};
}
