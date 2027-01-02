/** The main street of a frontier town: as broad as a wagon with its team needs to turn, with boards to walk on before the houses. */
import { avenue, corners, type Drawn, ring, strewn, withWays } from "./kind";

/** From the middle to the houses on either side; to the last of them; and how far down it the two doors are that one stands before. */
const [HALF, BACK, DOOR] = [12, -56, -10.5] as const;
/** Before such a door one stands so far from the middle, whether the boards are narrow or broad. */
const BEFORE = 11.05;
/** Nothing stands further out than this: there one steps up onto the boards. */
const ROOM = 8;
/** One goes up onto them and down again straight on, between these. */
const RISES = [8.3, 10.46] as const;

const drawn: Drawn = {
	means:
		"The broad main street of a frontier town, seen along it to its end, with boards to walk on before the houses on both sides",
	marks: {
		"mid-street": {
			means: "In the middle of the street",
			at: [-0.48, 0],
			spot: [-0.48, 0.6],
		},
		"mid-street-beside": {
			means: "In the middle too, within reach of whoever is at `mid-street`",
			at: [0.48, 0],
			spot: [0.48, 0.6],
		},
		"left-side": {
			means: "On the left side of the street",
			at: [-3.8, 0.3],
			spot: [-3.8, 0.9],
		},
		"right-side": {
			means: "On the right side of the street",
			at: [3.8, 0.3],
			spot: [3.8, 0.9],
		},
		further: {
			means: "Further along the street",
			at: [1.4, -4.2],
			spot: [1.4, -3.6],
		},
		"further-beside": {
			means: "Further along too, within reach of whoever is at `further`",
			at: [2.36, -4.2],
			spot: [2.36, -3.6],
		},
		"down-the-street": {
			means:
				"Far down the street, where one comes from or goes to, or faces whoever is at `mid-street`",
			at: [-3, -14],
			spot: [-3, -13.4],
		},
		"left-porch": {
			means:
				"On the boards under the porch on the left, before the door of the house there (`leftHouse`: a saloon, if nothing else is asked)",
			at: [-BEFORE, DOOR],
			spot: [-BEFORE + 0.6, DOOR],
			tight: true,
		},
		"right-porch": {
			means:
				"On the boards under the porch on the right, before the door of the house there (`rightHouse`: the sheriff's, if nothing else is asked)",
			at: [BEFORE, DOOR],
			spot: [BEFORE - 0.6, DOOR],
			tight: true,
		},
	},
	seats: {},
	reach: [
		["mid-street", "mid-street-beside"],
		["further", "further-beside"],
	],
	shots: {
		wide: {
			means: "The street with all who are there, down to its end",
			eye: [0.2, 1.75, 8.8],
			to: [0, 2.35, -2],
			fov: 42,
		},
		medium: {
			means: "Closer to those in the middle of the street",
			eye: [-0.5, 1.5, 4.8],
			to: [0, 1.2, 0],
			fov: 30,
		},
		low: {
			means:
				"From low down in the middle of the street: whoever stands there is tall against the sky, and whoever faces them is far down the street",
			eye: [-1.75, 0.62, 4.4],
			to: [-1.05, 1.75, -2],
			fov: 44,
		},
		"at-the-left": {
			means: "Close to who is on the left side, the houses behind them",
			eye: [-1.9, 1.5, 4.4],
			to: [-3.8, 1.2, 0.3],
			fov: 32,
		},
		"at-the-right": {
			means: "Close to who is on the right side, the houses behind them",
			eye: [1.9, 1.5, 4.4],
			to: [3.8, 1.2, 0.3],
			fov: 32,
		},
		"further-along": {
			means: "Close to those further along the street",
			eye: [1.25, 1.55, 0.2],
			to: [1.88, 1.2, -4.2],
			fov: 34,
		},
		"at-the-left-porch": {
			means: "Close to who is under the porch on the left, before the door",
			eye: [-7, 1.75, DOOR + 0.6],
			to: [-BEFORE, 1.5, DOOR],
			fov: 36,
		},
		"at-the-right-porch": {
			means: "Close to who is under the porch on the right, before the door",
			eye: [7, 1.75, DOOR + 0.6],
			to: [BEFORE, 1.5, DOOR],
			fov: 36,
		},
		above: {
			means: "All the marks from high up: who is where",
			eye: [0, 9.6, 10],
			to: [0, 0.3, -5],
			fov: 48,
		},
	},
	ends: 20 - BACK,
	level: 92,
	paved: (x, z) => Math.min(HALF + 24 - Math.abs(x), z - BACK + 34, 30 - z),
	rows: {
		left: { from: [-HALF, 15], to: [-HALF, BACK] },
		right: { from: [HALF, BACK], to: [HALF, 15] },
	},
	boards: {
		doors: { left: DOOR, right: DOOR },
		rises: RISES,
		crossings: [2.45, -30],
	},
	turns: [
		[-RISES[0] + 0.1, DOOR],
		[RISES[0] - 0.1, DOOR],
	],
	end: [0, BACK - 7],
	towers: [
		[-12.4, BACK - 9],
		[12.6, BACK - 12],
	],
	edges: {
		left: { from: [-HALF, 15], to: [-HALF, -50] },
		right: { from: [HALF, -50], to: [HALF, 15] },
	},
	room: { half: ROOM, back: BACK + 6, front: 5 },
	sides: ROOM - 0.4,
	stands: {
		avenue: avenue(7.4, -5.4, 8, 6),
		row: Array.from({ length: 6 }, (_, k) => [-7.4, -5.4 - 8 * k] as const),
		corners: corners(7.4, -16, -44),
		ring: ring([0, -32], 6.4, 6),
		grove: strewn([-6.8, -24], 1, 7, 5),
		scattered: strewn([0, -30], 7, 18, 9),
		single: [[-7, -19]],
	},
	lamps: {
		row: Array.from({ length: 6 }, (_, k) => [8, 1.4 - 8 * k] as const),
		avenue: avenue(8, 1, 14, 4),
		corners: corners(8, 1, -20),
	},
	centre: [0, -26],
	benches: Array.from({ length: 6 }, (_, k) => {
		const side = k % 2 ? 1 : -1;
		return {
			at: [side * 7.8, -5.4 - 5 * k] as const,
			turn: (-side * Math.PI) / 2,
		};
	}),
	bins: Array.from(
		{ length: 6 },
		(_, k) => [(k % 2 ? 1 : -1) * 8, -3.4 - 6 * k] as const,
	),
	planters: Array.from(
		{ length: 6 },
		(_, k) => [(k % 2 ? -1 : 1) * 8, -2 - 6 * k] as const,
	),
	bollards: [-5, -3, -1, 1, 3, 5].map((x) => [x, -30]),
	tables: Array.from(
		{ length: 6 },
		(_, k) => [(k % 2 ? 1 : -1) * 7, -17 - 6 * k] as const,
	),
};
export const mainStreet = withWays(drawn);
