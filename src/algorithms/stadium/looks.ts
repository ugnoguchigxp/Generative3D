/** The colours of a ground: quiet ones, none of them pure, and none of a club's own. */
import type { Of, Rgb } from "../venue/writer";
import type { Deck } from "./stands";
import type { StadiumAsked } from "./values";

export const concrete: Of = ["stone", [0.66, 0.65, 0.63]];
export const pale: Of = ["stone", [0.74, 0.73, 0.7]];
export const shade: Of = ["stone", [0.4, 0.4, 0.41]];
export const deep: Of = ["stone", [0.2, 0.2, 0.22]];
export const iron: Of = ["metal", [0.62, 0.63, 0.64]];
export const coal: Of = ["metal", [0.2, 0.21, 0.23]];
export const chalk: Of = ["plaster", [0.9, 0.9, 0.87]];
export const grass: Of = ["grass", [0.33, 0.47, 0.26]];
export const mown: Of = ["grass", [0.38, 0.52, 0.29]];
export const earth: Of = ["earth", [0.56, 0.42, 0.31]];
export const sand: Of = ["earth", [0.66, 0.58, 0.47]];
export const paving: Of = ["stone", [0.57, 0.56, 0.54]];
export const pad: Of = ["plaster", [0.19, 0.31, 0.29]];
export const running: Of = ["earth", [0.6, 0.33, 0.27]];
export const mesh: Of = ["net", [0.32, 0.36, 0.34]];
export const pane: Of = ["glass", [0.34, 0.42, 0.47]];
export const lamp: Of = ["glow", [1, 0.97, 0.88]];
export const sheet: Of = ["film", [0.89, 0.88, 0.84]];

const covers = {
	blue: [0.25, 0.37, 0.52],
	green: [0.25, 0.42, 0.34],
	red: [0.58, 0.25, 0.23],
	orange: [0.72, 0.43, 0.24],
	yellow: [0.76, 0.64, 0.31],
	grey: [0.55, 0.56, 0.57],
} satisfies Record<Exclude<StadiumAsked["seats"], "decks">, Rgb>;
/** From the field to the top, where each deck has its own. */
const byDeck: readonly Rgb[] = [
	covers.yellow,
	[0.72, 0.5, 0.33],
	[0.42, 0.56, 0.55],
	[0.38, 0.5, 0.62],
	covers.blue,
];
export const coverOf = (seats: StadiumAsked["seats"], { level }: Deck): Of => [
	"plaster",
	seats === "decks" ? byDeck[level % byDeck.length]! : covers[seats],
];
/** What the building is of, outside: its walls, what runs along them, and what is set back. */
export function outsideOf({ finish }: StadiumAsked): {
	wall: Of;
	band: Of;
	post: Of;
	/** Whether the walls are shut, or the ways behind them open to the air. */
	shut: boolean;
} {
	switch (finish) {
		case "brick":
			return {
				wall: ["stone", [0.5, 0.32, 0.26]],
				band: ["stone", [0.66, 0.6, 0.52]],
				post: ["stone", [0.45, 0.28, 0.23]],
				shut: true,
			};
		case "ivy":
			return {
				wall: ["grass", [0.3, 0.41, 0.25]],
				band: ["stone", [0.55, 0.4, 0.32]],
				post: ["grass", [0.27, 0.37, 0.23]],
				shut: true,
			};
		case "white":
			return {
				wall: ["plaster", [0.84, 0.84, 0.82]],
				band: ["plaster", [0.88, 0.88, 0.86]],
				post: ["plaster", [0.8, 0.8, 0.79]],
				shut: false,
			};
		case "steel":
			return {
				wall: pane,
				band: ["metal", [0.68, 0.7, 0.72]],
				post: ["metal", [0.56, 0.58, 0.6]],
				shut: false,
			};
		default:
			return { wall: concrete, band: pale, post: concrete, shut: false };
	}
}
