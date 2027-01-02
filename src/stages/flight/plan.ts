/**
 * Where an aeroplane is seen from outside, as a model of it that is as long as a car: over the clouds, over fields, or as it
 * comes down onto a runway, all of which are as much smaller. Nobody can be here: the stage is for pictures between those of who is in it.
 */
import {
	type Asked,
	mended,
	understood,
	type Values,
} from "../../algorithms/values";
import type { StagePlan } from "../../play";
import { plansByName } from "../plans";

/** So many metres of the land are one here: an airliner of seventy metres is one of less than five. */
export const LARGE = 14.9;

export const flightValues = {
	below: {
		means:
			"what is under it: a sea of clouds, fields that go by, or a runway that it comes down to, along +z",
		usual: "clouds",
		of: ["clouds", "fields", "runway"],
	},
	high: {
		means:
			"how many metres it is over the fields; over a runway it comes down to the ground",
		usual: 700,
		least: 150,
		most: 3000,
	},
} as const satisfies Values;
export type FlightValues = Asked<typeof flightValues>;

const usual: StagePlan = {
	version: 1,
	means:
		"The open sky, to see an `airliner` from outside as it flies over clouds or fields or comes down onto a runway: put it at `middle`. Nobody can stand here",
	marks: {
		middle: {
			means: "Where the aeroplane is; its nose looks at those who watch",
			at: [0, -4],
			spot: [0, 0],
			tight: true,
		},
	},
	ways: [],
	streams: {},
	around: true,
	shots: {
		wide: {
			means: "It from before and beside, whole, with the sky round it",
			eye: [6.2, 1.5, 9.4],
			to: [0, 0.62, 0],
			fov: 30,
		},
		medium: {
			means:
				"Close to its nose and its windows, from beside and a little below",
			eye: [2.7, 0.55, 4.9],
			to: [0.05, 0.72, 0.9],
			fov: 26,
		},
		above: {
			means: "From high over it, down onto its back and what is below",
			eye: [2.4, 9.5, -7.5],
			to: [0, 0.4, 0.8],
			fov: 34,
		},
		afar: {
			means: "It small in the wide sky",
			eye: [-16, 4.6, 27],
			to: [1.6, 2.6, 0],
			fov: 34,
		},
		"from-behind": {
			means: "It from behind, on its way into the sky before it",
			eye: [-3.4, 2.5, -13],
			to: [0.2, 0.9, 1.5],
			fov: 32,
		},
		"from-beside": {
			means: "It from straight beside, with its wheels and its wing",
			eye: [9.2, 0.35, 0.6],
			to: [0, 0.6, 0.1],
			fov: 32,
		},
		"by-the-runway": {
			means:
				"From the grass beside the runway, low, as it comes down out of the sky, touches the ground and goes past",
			eye: [3.4, 0.34, 9.6],
			to: [0.1, 1.05, -9],
			fov: 34,
		},
		"down-the-runway": {
			means:
				"From behind where it touches the ground, over all that is left of the runway before it",
			eye: [0.6, 1.9, -12],
			to: [0, 0.35, 14],
			fov: 34,
		},
	},
	opening: "wide",
	values: flightValues,
	// (Its marks and its pictures are the same whatever is below.)
	as: () => usual,
};
export const flightAsked = (
	asked: Readonly<Record<string, unknown>> = {},
): FlightValues => understood(flightValues, mended(flightValues, asked));
export const flightStages = plansByName(["flight"], () => usual);
