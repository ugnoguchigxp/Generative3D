/** Where what a work puts together is laid out: a room (./rooms/set/), or the open ground of a stage (./grounds/set.ts). What stands there already keeps its place. */
import type { P } from "../algorithms/rooms";
import type { Within } from "../play/registered";
import type { View } from "./view";

/** `yaw`: where its front looks, 0 along +z and on to +x; `half`: to either side of its middle, and before and behind it. */
export type Box = { at: P; yaw: number; half: P; low: number; high: number };
export type Taken = Box & {
	of: string;
	/** `hung`: on a wall, over what stands there: nobody gets by it otherwise than by the wall itself. */
	is: "thing" | "body" | "hung";
	/** What it stands on, if not on the floor. */
	on?: string;
};

export type Site = {
	/** Within these corners all of it stands. */
	outline: readonly P[];
	/** What stands there before anything is put there. */
	built: readonly Taken[];
	/** What of its walls is no wall, where nothing hangs: windows, and doors. */
	openings?: readonly Taken[];
	/** Metres that what is on those walls stands out of them: what hangs there is before it. */
	proud?: number;
	/** Where one comes in, if there is a door. */
	door?: { at: P; yaw: number } | undefined;
	/** Within these corners a lens may be, and look any way; under a roof that is so high. */
	lens: readonly P[];
	roof: number;
	/** It is a room: a lens there stays within its walls, and one sees no end of it. */
	walled: boolean;
	/** What of its own is in the way of a lens. */
	stands: Within["stands"];
	/** Whether nothing is seen past what is drawn. */
	frames: (view: View) => boolean;
	/** All of it that counts, with what has been put there round the middle of that. */
	whole: (all: Box) => View;
	/** How far to the front one may be to see all of it, and how near at the least. */
	off: { from: number; to: number };
};
/** All the places of one kind for a set: as large as is asked for, up to the largest. */
export type Sites = {
	/** What it is called: what was found for another is not taken for it. */
	name: string;
	means: string;
	most: { wide: number; deep: number };
	/** What stands on a platform can stand there. */
	raises: boolean;
	at(
		asked: Readonly<Record<string, unknown>>,
		wide: number,
		deep: number,
	): { site: Site; values: Readonly<Record<string, string | number>> };
};

export const block = (of: string, box: Omit<Box, "low" | "high">): Taken => ({
	...box,
	of,
	is: "thing",
	low: -1,
	high: 9,
});
/** Four corners, as those of a room go round. */
export const cornersOf = ([left, right]: P, [back, front]: P): readonly P[] => [
	[left, back],
	[right, back],
	[right, front],
	[left, front],
];
