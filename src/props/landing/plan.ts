/** What is seen through the windows of a cockpit as it lands, in numbers and names alone: ./index.ts draws it. */
import type { Values } from "../../algorithms/values";
import type { PropPlan } from "../../play/registered";

export const asks = {
	high: {
		means:
			"how many feet its wheels are over the ground as it comes open: from 500 it takes about 45 seconds until they touch it, from 60 about 8; 0 for just now, and it rolls",
		usual: 500,
		least: 0,
		most: 2000,
	},
	gust: {
		means:
			"how many seconds after that a gust shakes it, for the sea of fields to tilt and heave; 0 for none",
		usual: 0,
		least: 0,
		most: 60,
	},
	time: {
		means: "the time of day out there: the same as of the scene",
		usual: "evening",
		of: ["morning", "day", "evening", "night"],
	},
} as const satisfies Values;

export const landing: PropPlan = {
	version: 1,
	means:
		"What is before the windows of `cockpit` instead of clouds: the land in the last minute before an aeroplane lands, with the runway that it comes down to, ever larger, until it rolls on it and stands. Its seconds begin as it comes open; before that it is as much further off. It may be at any mark there: nobody can touch it",
	can: ["comeOpen"],
	values: asks,
	room: () => ({ size: [0.02, 0.02, 0.02] }),
};
