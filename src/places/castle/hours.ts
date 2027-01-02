/** The light over a castle at four hours of a fine day in early summer, as eyes see it that have got used to it. */
import {
	type Atmosphere,
	atmosphere,
	inputsOf,
} from "../../parts/climate/atmosphere";
import type { Rgb } from "../../parts/sky/air";

export const hourNames = ["morning", "day", "evening", "night"] as const;
export type Hour = (typeof hourNames)[number];

/** (Of the date only the moon hangs on it: it is nearly full.) */
const DAY = new Date(Date.UTC(2026, 4, 28, 3));
/** Late May: all is green, and most of it is in flower. */
const SEASON = 0.95;
type Own = {
	/** How high the sun is, in degrees, how far on its way (0 at sunrise, 1 at sunset), and degrees that it is turned round. */
	sun?: readonly [elevation: number, turn: number, turned: number];
	turned?: number;
	/** The clouds that are out, and how thick they are. */
	clouds: readonly [cloud: number, thick: number];
	/** So many times more of the sky's light than there is, and of what tint; and of the sun's or the moon's. */
	sky: number;
	tint: Rgb;
	beams: number;
	/** How far the lamps and fires are lit. */
	lamps?: number;
	/** Metres that one sees, as a share of a fine day's. */
	clear: number;
};
const hours: Record<Hour, Own> = {
	morning: {
		sun: [17, 0.2, -32],
		clouds: [0.32, 0.4],
		sky: 1.36,
		tint: [1, 1, 1],
		beams: 0.88,
		clear: 0.8,
	},
	day: {
		sun: [43, 0.36, -30],
		clouds: [0.36, 0.45],
		sky: 1.42,
		tint: [1.02, 1, 0.97],
		beams: 0.84,
		clear: 1.6,
	},
	evening: {
		sun: [11, 0.9, 18],
		clouds: [0.4, 0.4],
		sky: 1.75,
		tint: [1.1, 0.98, 0.9],
		beams: 0.95,
		lamps: 0.45,
		clear: 1.1,
	},
	night: {
		turned: -20,
		clouds: [0.3, 0.4],
		sky: 1.9,
		tint: [0.94, 1, 1.05],
		beams: 2.6,
		clear: 1.1,
	},
};

const lit = (
	{
		sun,
		turned = 0,
		clouds: [cloud, thick],
		sky,
		tint,
		beams,
		lamps = 0,
		clear,
	}: Own,
	front: number,
): Atmosphere => {
	const inputs = inputsOf(DAY, {
		time: sun ? "day" : "night",
		season: "summer",
		weather: "fine",
	});
	inputs.season = SEASON;
	inputs.turned = turned;
	if (sun) [inputs.elevation, inputs.turn, inputs.turned] = sun;
	inputs.turned -= front;
	Object.assign(inputs.weather, { cloud, thick });
	const light = atmosphere(inputs);
	const more = (colour: Rgb) =>
		colour.map((c, i) => c * sky * tint[i]!) as unknown as typeof light.leaf;
	return {
		...light,
		skyAmbient: more(light.skyAmbient),
		groundAmbient: more(light.groundAmbient),
		sunStrength: light.sunStrength * beams,
		night: Math.max(light.night, lamps),
		visibility: light.visibility * clear,
	};
};
/** All four, for a castle whose gate looks along an angle about the upright: the sun and the moon stand before it, to one side. */
export const lightsOver = (front: number): Record<Hour, Atmosphere> =>
	Object.fromEntries(
		hourNames.map((hour) => [hour, lit(hours[hour], (front * 180) / Math.PI)]),
	) as Record<Hour, Atmosphere>;
