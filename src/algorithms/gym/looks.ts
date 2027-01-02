/** The colours of a hall: woods, walls and what is laid on the floor. Quiet ones, none of them pure, none of a club's own. */
import type { Of, Rgb } from "../venue/writer";
import type { Court } from "./rules";
import type { GymAsked } from "./values";

export const white: Of = ["plaster", [0.9, 0.9, 0.87]];
export const iron: Of = ["metal", [0.62, 0.63, 0.64]];
export const coal: Of = ["metal", [0.2, 0.21, 0.23]];
export const black: Of = ["cloth", [0.12, 0.12, 0.13]];
export const pale: Of = ["plaster", [0.78, 0.77, 0.74]];
export const concrete: Of = ["stone", [0.64, 0.63, 0.61]];
export const shade: Of = ["stone", [0.36, 0.36, 0.37]];
/** Daylight behind a pane, as one sees it from inside. */
export const day: Of = ["glow", [0.74, 0.82, 0.88]];
export const pane: Of = ["glass", [0.34, 0.42, 0.47]];
export const paving: Of = ["stone", [0.57, 0.56, 0.54]];
export const lawn: Of = ["grass", [0.36, 0.47, 0.28]];

const floors = {
	maple: [0.77, 0.63, 0.45],
	beech: [0.72, 0.54, 0.38],
	oak: [0.56, 0.42, 0.29],
	grey: [0.6, 0.61, 0.61],
} satisfies Record<GymAsked["floor"], Rgb>;
export const floorOf = (floor: GymAsked["floor"]): Of => [
	floor === "grey" ? "stone" : "wood",
	floors[floor],
];
const covers = {
	blue: [0.25, 0.37, 0.52],
	green: [0.25, 0.42, 0.34],
	red: [0.55, 0.25, 0.23],
	orange: [0.7, 0.42, 0.25],
	yellow: [0.76, 0.64, 0.31],
	grey: [0.55, 0.56, 0.57],
	wood: [0.68, 0.53, 0.36],
} satisfies Record<GymAsked["seats"], Rgb>;
export const coverOf = (seats: GymAsked["seats"]): Of => [
	seats === "wood" ? "wood" : "plaster",
	covers[seats],
];
/** Inside: the lower part of a wall, what is over it, and under the roof. */
export function insideOf({ inside }: GymAsked): {
	low: Of;
	high: Of;
	under: Of;
} {
	switch (inside) {
		case "wood":
			return {
				low: ["wood", [0.74, 0.61, 0.45]],
				high: ["plaster", [0.83, 0.8, 0.73]],
				under: ["plaster", [0.72, 0.71, 0.67]],
			};
		case "white":
			return {
				low: ["wood", [0.76, 0.66, 0.51]],
				high: ["plaster", [0.86, 0.86, 0.84]],
				under: ["plaster", [0.78, 0.78, 0.76]],
			};
		case "concrete":
			return {
				low: ["stone", [0.56, 0.55, 0.53]],
				high: ["stone", [0.7, 0.69, 0.66]],
				under: ["plaster", [0.62, 0.62, 0.61]],
			};
		default:
			return {
				low: ["plaster", [0.3, 0.32, 0.35]],
				high: ["plaster", [0.24, 0.26, 0.29]],
				under: ["plaster", [0.27, 0.28, 0.31]],
			};
	}
}
/** Outside: the walls, the band along their top, and what stands out of them. */
export function outsideOf({ finish }: GymAsked): {
	wall: Of;
	band: Of;
	post: Of;
} {
	switch (finish) {
		case "brick":
			return {
				wall: ["stone", [0.5, 0.33, 0.27]],
				band: ["stone", [0.68, 0.64, 0.57]],
				post: ["stone", [0.44, 0.29, 0.24]],
			};
		case "white":
			return {
				wall: ["plaster", [0.82, 0.82, 0.79]],
				band: ["metal", [0.66, 0.68, 0.69]],
				post: ["plaster", [0.76, 0.76, 0.74]],
			};
		case "steel":
			return {
				wall: ["metal", [0.63, 0.66, 0.69]],
				band: ["metal", [0.5, 0.53, 0.56]],
				post: ["metal", [0.55, 0.58, 0.61]],
			};
		case "timber":
			return {
				wall: ["wood", [0.52, 0.42, 0.32]],
				band: ["plaster", [0.84, 0.81, 0.73]],
				post: ["wood", [0.38, 0.28, 0.2]],
			};
		case "glass":
			return {
				wall: pane,
				band: ["metal", [0.76, 0.77, 0.77]],
				post: ["metal", [0.64, 0.66, 0.68]],
			};
		default:
			return {
				wall: concrete,
				band: pale,
				post: ["stone", [0.58, 0.57, 0.55]],
			};
	}
}
export const coverings = {
	grey: ["metal", [0.5, 0.52, 0.54]],
	green: ["metal", [0.36, 0.48, 0.43]],
	blue: ["metal", [0.34, 0.43, 0.54]],
	red: ["metal", [0.52, 0.31, 0.27]],
	white: ["metal", [0.8, 0.81, 0.8]],
} satisfies Record<GymAsked["cover"], Of>;

/** The lines of each sport have a colour of their own where several lie on one floor. */
const lines: Partial<Record<Court, Rgb>> = {
	basketball: [0.93, 0.92, 0.88],
	threes: [0.93, 0.92, 0.88],
	volleyball: [0.24, 0.38, 0.6],
	badminton: [0.25, 0.48, 0.36],
	takraw: [0.25, 0.48, 0.36],
	futsal: [0.64, 0.28, 0.25],
	handball: [0.84, 0.67, 0.27],
	tennis: [0.84, 0.67, 0.27],
	dodgeball: [0.3, 0.27, 0.34],
};
export const lineOf = (sport: Court): Of => [
	"plaster",
	lines[sport] ?? [0.93, 0.92, 0.88],
];
/** A court painted, or laid on the floor: what is played on, what is round it, and what stands out in it. */
export const courtOf = (
	sport: Court,
): { on: Of; round: Of; mark: Of; line: Of } => {
	const own = (on: Rgb, round: Rgb, mark: Rgb = round) => ({
		on: ["plaster", on] as Of,
		round: ["plaster", round] as Of,
		mark: ["plaster", mark] as Of,
		line: white,
	});
	switch (sport) {
		case "volleyball":
			return own([0.76, 0.46, 0.31], [0.35, 0.52, 0.47]);
		case "badminton":
		case "takraw":
			return own([0.28, 0.47, 0.38], [0.33, 0.36, 0.38]);
		case "tabletennis":
			return own([0.56, 0.28, 0.27], [0.56, 0.28, 0.27]);
		case "handball":
			return own([0.35, 0.52, 0.62], [0.3, 0.36, 0.44], [0.78, 0.6, 0.34]);
		case "futsal":
			return own([0.34, 0.5, 0.6], [0.28, 0.34, 0.42]);
		case "tennis":
			return own([0.3, 0.44, 0.58], [0.33, 0.48, 0.42]);
		case "goalball":
		case "boccia":
			return own([0.3, 0.45, 0.58], [0.5, 0.52, 0.52]);
		default:
			return own([0.79, 0.65, 0.46], [0.3, 0.39, 0.5]);
	}
};
