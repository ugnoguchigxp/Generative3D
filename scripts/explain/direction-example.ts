import type { Direction } from "./direction";

// Recorded output of the live director. No prompt matching or network access in standalone mode.
export const recorded: Direction = {
	events: [
		["counsel", "show", 0, 27],
		["witness", "look", 1, 0, "paper"],
		["witness", "back", 1, 24],
		["witness", "surprised", 1, 24],
		["prosecutor", "flinch", 3, 4],
		["judge", "surprised", 3, 6],
		["defendant", "surprised", 3, 8],
		["counsel", "surprised", 3, 10],
		["extras", "flinch", 3, 6],
		["witness", "shake", 3, 36],
		["witness", "troubled", 10, 0],
		["witness", "cover", 10, 44],
	],
	shots: [
		["counsel", "medium", 0, 0],
		["witness", "close", 3, 0],
		["room", "wide", 3, 30],
		["witness", "push", 12, 0],
	],
};
