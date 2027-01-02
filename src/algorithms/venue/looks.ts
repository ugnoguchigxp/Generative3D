/** The colours of each finish: quiet ones, none of them pure. */
import type { VenueAsked } from "./values";
import { type Of, toned } from "./writer";

export type Palette = {
	wall: Of;
	/** The other tone of the walls' panels, and what runs along them. */
	other: Of;
	trim: Of;
	floor: Of;
	tread: Of;
	riser: Of;
	rail: Of;
	cap: Of;
	soffit: Of;
	ceiling: Of;
	hung: Of;
	seat: Of;
	frame: Of;
	curtain: Of;
	door: Of;
	boards: Of;
};
const black: Palette = {
	wall: ["plaster", [0.21, 0.21, 0.225]],
	other: ["cloth", [0.17, 0.17, 0.185]],
	trim: ["metal", [0.23, 0.23, 0.25]],
	floor: ["wood", [0.36, 0.3, 0.26]],
	tread: ["wood", [0.31, 0.26, 0.23]],
	riser: ["wood", [0.13, 0.12, 0.12]],
	rail: ["metal", [0.17, 0.17, 0.19]],
	cap: ["wood", [0.36, 0.27, 0.19]],
	soffit: ["plaster", [0.13, 0.13, 0.14]],
	ceiling: ["plaster", [0.15, 0.15, 0.16]],
	hung: ["metal", [0.22, 0.22, 0.23]],
	seat: ["cloth", [0.33, 0.14, 0.15]],
	frame: ["metal", [0.12, 0.12, 0.13]],
	curtain: ["cloth", [0.16, 0.13, 0.14]],
	door: ["metal", [0.27, 0.27, 0.29]],
	boards: ["wood", [0.38, 0.3, 0.24]],
};
const palettes: Record<VenueAsked["finish"], Palette> = {
	black,
	brick: {
		...black,
		wall: ["stone", [0.43, 0.29, 0.24]],
		other: ["stone", [0.35, 0.23, 0.19]],
		trim: ["wood", [0.3, 0.21, 0.15]],
		floor: ["stone", [0.32, 0.3, 0.28]],
		seat: ["cloth", [0.28, 0.24, 0.2]],
	},
	wood: {
		wall: ["wood", [0.6, 0.48, 0.36]],
		other: ["wood", [0.51, 0.39, 0.29]],
		trim: ["wood", [0.36, 0.24, 0.15]],
		floor: ["wood", [0.55, 0.42, 0.29]],
		tread: ["wood", [0.58, 0.44, 0.3]],
		riser: ["wood", [0.4, 0.29, 0.19]],
		rail: ["wood", [0.62, 0.5, 0.38]],
		cap: ["wood", [0.38, 0.26, 0.17]],
		soffit: ["plaster", [0.76, 0.7, 0.6]],
		ceiling: ["plaster", [0.72, 0.65, 0.54]],
		hung: ["wood", [0.72, 0.56, 0.4]],
		seat: ["cloth", [0.23, 0.34, 0.42]],
		frame: ["wood", [0.32, 0.22, 0.15]],
		curtain: ["cloth", [0.42, 0.16, 0.16]],
		door: ["wood", [0.33, 0.22, 0.14]],
		boards: ["wood", [0.74, 0.57, 0.38]],
	},
	white: {
		wall: ["plaster", [0.84, 0.81, 0.75]],
		other: ["wood", [0.64, 0.48, 0.33]],
		trim: ["wood", [0.5, 0.37, 0.25]],
		floor: ["wood", [0.6, 0.47, 0.34]],
		tread: ["wood", [0.62, 0.49, 0.36]],
		riser: ["wood", [0.46, 0.35, 0.25]],
		rail: ["plaster", [0.86, 0.83, 0.77]],
		cap: ["wood", [0.5, 0.37, 0.25]],
		soffit: ["plaster", [0.82, 0.79, 0.73]],
		ceiling: ["plaster", [0.84, 0.82, 0.77]],
		hung: ["plaster", [0.9, 0.87, 0.81]],
		seat: ["cloth", [0.53, 0.25, 0.2]],
		frame: ["wood", [0.44, 0.32, 0.22]],
		curtain: ["cloth", [0.26, 0.33, 0.4]],
		door: ["wood", [0.48, 0.34, 0.22]],
		boards: ["wood", [0.78, 0.62, 0.43]],
	},
	gilt: {
		wall: ["cloth", [0.45, 0.15, 0.14]],
		other: ["plaster", [0.83, 0.75, 0.6]],
		trim: ["gilt", [0.76, 0.58, 0.29]],
		floor: ["wood", [0.42, 0.28, 0.19]],
		tread: ["cloth", [0.42, 0.14, 0.14]],
		riser: ["wood", [0.33, 0.21, 0.14]],
		rail: ["plaster", [0.87, 0.8, 0.67]],
		cap: ["cloth", [0.5, 0.16, 0.16]],
		soffit: ["plaster", [0.82, 0.74, 0.6]],
		ceiling: ["plaster", [0.84, 0.77, 0.64]],
		hung: ["gilt", [0.76, 0.58, 0.29]],
		seat: ["cloth", [0.53, 0.15, 0.16]],
		frame: ["gilt", [0.7, 0.53, 0.27]],
		curtain: ["cloth", [0.5, 0.12, 0.14]],
		door: ["wood", [0.76, 0.67, 0.52]],
		boards: ["wood", [0.5, 0.36, 0.24]],
	},
	concrete: {
		wall: ["stone", [0.58, 0.57, 0.55]],
		other: ["stone", [0.52, 0.51, 0.5]],
		trim: ["metal", [0.34, 0.34, 0.35]],
		floor: ["stone", [0.4, 0.4, 0.39]],
		tread: ["wood", [0.5, 0.39, 0.28]],
		riser: ["stone", [0.38, 0.38, 0.37]],
		rail: ["stone", [0.6, 0.59, 0.57]],
		cap: ["wood", [0.44, 0.32, 0.22]],
		soffit: ["stone", [0.55, 0.54, 0.53]],
		ceiling: ["stone", [0.42, 0.42, 0.42]],
		hung: ["wood", [0.6, 0.45, 0.31]],
		seat: ["cloth", [0.3, 0.36, 0.33]],
		frame: ["metal", [0.25, 0.25, 0.27]],
		curtain: ["cloth", [0.24, 0.26, 0.3]],
		door: ["metal", [0.33, 0.35, 0.36]],
		boards: ["wood", [0.62, 0.47, 0.32]],
	},
};
/** Where people stand before a loud stage, whatever the walls are of is kept dark, and all that hangs is black. */
export function paletteOf({ finish, floor }: VenueAsked): Palette {
	const own = palettes[finish];
	if (floor !== "standing" || finish === "black" || finish === "brick")
		return own;
	const { ceiling, soffit, hung, rail, tread, boards } = black;
	return {
		...own,
		ceiling,
		soffit,
		hung,
		rail,
		tread,
		boards,
		floor: black.floor,
		wall: toned(own.wall, 0.62),
		other: toned(own.other, 0.62),
		door: toned(own.door, 0.8),
	};
}
export const lit = {
	warm: ["glow", [1, 0.82, 0.56]],
	white: ["glow", [1, 0.95, 0.86]],
	exit: ["glow", [0.3, 0.85, 0.55]],
	blue: ["glow", [0.45, 0.62, 0.95]],
	red: ["glow", [0.95, 0.4, 0.42]],
} as const satisfies Record<string, Of>;
export const dark: Of = ["metal", [0.09, 0.09, 0.1]];
export const steel: Of = ["metal", [0.55, 0.56, 0.58]];
