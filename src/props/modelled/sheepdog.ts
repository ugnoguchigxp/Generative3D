import type { Played, Plays } from "./playing";

export const barkSoundAt = 0.15;

// Relative to the first sound. The attack and shorter second peak are in the same bark.
const pulse = [
	[-0.06, 0],
	[0, 0.46],
	[0.074, 1],
	[0.11, 0.68],
	[0.143, 0.84],
	[0.203, 0.2],
	[0.285, 0],
] as const;
const bark: Played = {
	keys: pulse.map(([from, morph]) => ({
		at: barkSoundAt + from,
		morph,
		way: "soft",
	})),
};

export const barking: Plays = {
	dog: bark,
	mouth: bark,
	tongue: bark,
	"elizabethan-collar": bark,
};
