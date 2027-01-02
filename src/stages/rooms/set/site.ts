/** A room that a set is laid out in, with what stands there already (../../site.ts). */
import {
	boundsOf,
	ceilingOf,
	type P,
	type RoomPlan,
	wallAt,
} from "../../../algorithms/rooms";
import type { Planned } from "../../../rooms";
import { casesIn } from "../../../rooms/filing";
import { leaves } from "../places";
import { block, type Site, type Taken } from "../../site";
import { frames, wholeOf } from "../../view";

/** What is before the door: nothing stands there. */
const AHEAD = 0.75;
/** Metres before the wall that is left away from which a room may still be seen. */
const FAR = 9;
/** Metres that no picture is taken from under a beam. */
const UNDER = 0.15;

/** What stands in a room before anything is put into it. */
function builtIn(planned: Planned): Taken[] {
	return [
		...casesIn(planned).map(({ at, wide, deep }) =>
			block("(case)", { at, yaw: 0, half: [wide / 2, deep / 2] }),
		),
		...planned.pillars.map(({ at, wide }) =>
			block("(pillar)", { at, yaw: 0, half: [wide / 2, wide / 2] }),
		),
		...leaves(planned).map(([[x, z], [u, v]]) =>
			block("(leaf)", {
				at: [(x + u) / 2, (z + v) / 2],
				yaw: Math.atan2(u - x, v - z),
				half: [0.03, Math.hypot(u - x, v - z) / 2],
			}),
		),
	];
}
/** Metres beside a window that nothing hangs, for its frame and its curtains. */
const FRAME = 0.12;
/** Metres that the posts and rails of its walls stand out of them. */
const proudOf = ({ finish: { posts, dado } }: Planned) =>
	posts ? 0.036 : dado ? 0.028 : 0;
function openingsIn(planned: Planned): Taken[] {
	return planned.walls.flatMap(({ openings, away }, i) => {
		if (away) return [];
		const wall = wallAt(planned as RoomPlan, i);
		const [x, z] = wall.inward;
		return openings.map(({ at, wide, low, high, curtain }): Taken => ({
			of: curtain ? "(curtain)" : "(opening)",
			is: "thing",
			at: wall.on(at, 0.1),
			yaw: Math.atan2(x, z),
			half: [wide / 2 + FRAME + (curtain ? 0.15 : 0), 0.2],
			low: low - FRAME,
			high: low + high + FRAME,
		}));
	});
}
function doorOf(planned: Planned): Site["door"] {
	for (const [i, { openings, away }] of planned.walls.entries()) {
		const door = openings.find(({ is }) => is === "door");
		if (!door || away) continue;
		const wall = wallAt(planned as RoomPlan, i);
		const [x, z] = wall.inward;
		return { at: wall.on(door.at, AHEAD), yaw: Math.atan2(x, z) };
	}
	return undefined;
}

export function roomSite(planned: Planned): Site {
	const { up } = ceilingOf(planned);
	const { size: beam, over: battens } = planned.ceiling.beams ?? {};
	const under =
		Math.min(...planned.outline.map(up)) -
		(beam?.[1] ?? 0) -
		(battens?.size[1] ?? 0);
	const { back, front } = boundsOf(planned.outline);
	return {
		outline: planned.outline,
		built: builtIn(planned),
		openings: openingsIn(planned),
		proud: proudOf(planned),
		door: doorOf(planned),
		lens: planned.outline,
		roof: under - UNDER,
		walled: true,
		stands: [
			...planned.pillars.map(({ at, wide }) => ({ from: at, to: at, wide })),
			...casesIn(planned).map(({ at: [x, z], wide, deep }) => ({
				from: [x - wide / 2, z] as P,
				to: [x + wide / 2, z] as P,
				wide: deep,
			})),
			...leaves(planned).map(([from, to]) => ({ from, to, wide: 0.05 })),
		],
		frames: (view) => frames(planned, view),
		whole: () => wholeOf(planned),
		off: { from: front + FAR, to: front - (front - back) * 0.3 },
	};
}
