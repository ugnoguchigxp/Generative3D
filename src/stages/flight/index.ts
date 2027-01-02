/** The stage of ./plan.ts, drawn: nothing is built on it, all of it is its sky (./glsl.ts). */
import type { MakeStage } from "../../player/drawn";
import { roomTable } from "../../parts/rooms/kinds";
import { lightAt, madeOut, type Own, perHour } from "../hours";
import { type Room, type RoomLight, roomStage } from "../room";
import { roomVertex, skyVertex } from "../room-glsl";
import { flightSky } from "./glsl";
import { flightAsked, flightStages, LARGE } from "./plan";

const own: Own = { sunset: -38, night: { sky: 1.5, moon: 2 } };
/** Metres a second. */
const SPEED = { clouds: 240, fields: 95, runway: 0 };
const BELOW = { clouds: 0, fields: 1, runway: 2 };
/** So bright it is to eyes that have got used to it, by day and at night. */
const EXPOSURE = { day: 1.02, night: 1.7 };

export const createFlight: MakeStage = (renderer, asked) => {
	const { below, high } = flightAsked(asked.values);
	return roomStage((): Room<RoomLight> => {
		const values = {
			uBelow: { value: BELOW[below] },
			uHigh: { value: below === "runway" ? 0 : high },
			uLarge: { value: LARGE },
			uSpeed: { value: SPEED[below] },
			uDot: { value: 0.0007 },
			uNight: { value: 0 },
		};
		const light = perHour((hour): RoomLight => {
			const { outside, seen, people } = lightAt(hour, own);
			return {
				outside,
				shadowing: outside,
				sun: outside.sun,
				strength: seen.sunStrength,
				sunColour: outside.sunColour,
				open: [0, 0, 0],
				bounce: [0, 0, 0],
				exposure:
					EXPOSURE.day + (EXPOSURE.night - EXPOSURE.day) * outside.night,
				outdoors: 1,
				people: madeOut(people, 0.5),
			};
		});
		return {
			name: "flight",
			plan: flightStages.flight,
			shadow: {
				size: 1024,
				half: 6,
				away: 18,
				far: 36,
				soft: 0.04,
				lift: 0.01,
				bias: 0.01,
			},
			middle: [0, 0.8, 0],
			stuffs: roomTable,
			tops: [],
			// (No rain falls where it would be drawn as large as if somebody stood there.)
			dry: { left: -50, right: 50, back: -50, front: 50, eaves: 50 },
			shaders: {
				room: { vertex: roomVertex, fragment: "void main() { discard; }" },
				sky: { vertex: skyVertex, fragment: flightSky },
			},
			own: values,
			set({ outside }) {
				values.uNight.value = outside.night;
			},
			light,
			onPeople: 0.4,
			beyond: 0.7,
			floor: below === "clouds" ? [0.62, 0.62, 0.64] : [0.4, 0.42, 0.32],
			build: async () => ({ drawn: [], casting: [] }),
		};
	})(renderer, asked);
};
