/** What the tale of the dinosaur's thumb has: a tooth, a jaw to compare it with, the spiked bone that was left over,
 * a skeleton put together three ways, and the golden bones from a mine (scripts/stage-props/dinosaur.py). */
import type { Model } from "./plans";

export const dinosaurs = {
	fossiltooth: {
		version: 1,
		label: "大きな歯の化石",
		means:
			"A large worn tooth that was found in rock, flattened and ridged down its face, on a small block of stone; whoever holds it shows it to those who watch",
		can: ["pickUp", "putDown"],
		size: [0.14, 0.185, 0.075],
		grip: { palm: [0.05, 0.09, 0], into: [-1, 0, 0] },
	},
	iguanatooth: {
		version: 1,
		label: "イグアナのあご",
		means:
			"A piece of an iguana's jaw on a museum tray, with a row of small teeth like the large tooth in miniature; it is there to be compared with the large tooth",
		can: ["pickUp", "putDown"],
		size: [0.19, 0.052, 0.09],
		grip: { palm: [0.08, 0.026, 0], into: [-1, 0, 0] },
	},
	iguanodon: {
		version: 2,
		label: "イグアノドンの骨格",
		means:
			"A skeleton put together on a low stand, as tall as a person: with the spike on its nose like a rhinoceros, standing like a kangaroo with the spike for a thumb, or as it is put together now with its back level and the spike for a thumb; nobody can carry it, nor stand where it is",
		can: [],
		of: {
			name: "does",
			means:
				"how it is put together: on its nose (nose), standing like a kangaroo (kangaroo), or as now (today)",
			usual: "today",
			of: ["nose", "kangaroo", "today"],
		},
		files: {
			nose: "iguanodon-nose",
			kangaroo: "iguanodon-kangaroo",
			today: "iguanodon-today",
		},
		size: [2.76, 1.95, 0.6],
	},
	goldenbones: {
		version: 2,
		label: "金色に光る骨",
		means:
			"Bones lying in dark rock as they were found in a coal mine, flecked with gold-coloured mineral that catches the light; nobody can carry them, nor stand where they are",
		can: [],
		size: [0.9, 0.19, 0.55],
	},
} as const satisfies Record<string, Model>;
