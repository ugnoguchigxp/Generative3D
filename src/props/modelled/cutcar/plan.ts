/** The four demonstrations share a footprint. The motor change follows the sound cue of the battery line. */
import { TIMES } from "../fluffline";
import { planned } from "../planned";
import type { Model } from "../plans";
import type { Played, Plays } from "../playing";
const page = (from: number, to: number, wide: number) => ({ from, to, wide });
const { rear } = TIMES;
const still: Played = { keys: [{ at: 0 }] };
const hidden: Played = { keys: [{ at: 0, seen: false }] };

const carHas = (...parts: string[]): Plays =>
	Object.fromEntries(
		["mat", "microphone", "front-motor", "wire", "blank"].map((it) => [
			it,
			parts.includes(it) ? still : hidden,
		]),
	);
const layers = (high: number): Played => ({
	keys: [
		{ at: 0 },
		{ at: 0.8 },
		{ at: 1.5, to: [0, high / 2, 0], way: "in" },
		{ at: 2.2, to: [0, high, 0], way: "out" },
		{ at: 5.4, to: [0, high, 0] },
		{ at: 6.1, to: [0, high / 2, 0], way: "in" },
		{ at: 6.8, to: [0, 0, 0], way: "out" },
	],
});

export const section = {
	version: 1,
	label: "真ん中で切った車",
	means: `An electric saloon cut open on the near side, so that its seats, its floor and the battery under that are seen from beside; its front is on the left. It is like no make; nobody can carry it, nor stand where it is`,
	can: ["comeOpen"],
	of: {
		name: "does",
		means:
			"whether floor, mat and battery go apart at 0.8 seconds and are together again at 6.8 (comes-apart); it stands there with the mat and something that hears in its seat (with-mat), or without the mat (without-mat); or a wire goes from a motor at its front into the hole of the battery, at 1.4, and later there is no such motor, and a plate goes over the hole (two-then-one)",
		usual: "comes-apart",
		of: ["comes-apart", "with-mat", "without-mat", "two-then-one"],
	},
	plays: {
		"comes-apart": { ...carHas(), body: layers(0.8), mat: layers(0.36) },
		"with-mat": carHas("mat", "microphone"),
		"without-mat": carHas("microphone"),
		"two-then-one": {
			...carHas(),
			"front-motor": { keys: [{ at: 0 }, { at: rear, seen: false }] },
			wire: {
				keys: [
					{ at: 0, to: [-0.3, 0.22, 0.16] },
					{ at: 0.6, to: [-0.3, 0.22, 0.16] },
					{ at: 1.4, to: [0, 0, 0], way: "in" },
					{ at: rear - 0.7, to: [0, 0, 0] },
					{ at: rear, to: [-0.4, 0.3, 0.2], way: "in" },
					{ at: rear + 0.01, seen: false, way: "jump" },
				],
			},
			blank: {
				keys: [
					{ at: 0, to: [0, 0.5, 0.2], seen: false },
					{
						at: rear + 1,
						to: [0, 0.5, 0.2],
						seen: true,
						way: "jump",
					},
					{ at: rear + 1.8, to: [0, 0, 0], way: "in" },
				],
			},
		},
	},
	size: [4.4, 1.48, 1.3],
	straight: 0,
	pages: {
		any: page(0, 1.7, 4.15),
		// Leave two lines of caption space below the pack even when the roof rises.
		"comes-apart": page(-0.38, 2.3, 4.72),
		"two-then-one": page(0, 1.3, 3.4),
	},
} as const satisfies Model;
export const cutcar = planned(section);
