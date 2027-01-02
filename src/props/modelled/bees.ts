/** On the comb and on the map, the same origin and two needles (scripts/stage-props/bees.py).
 * Clockwise bearings from the top. A turn to the left is negative. */
import type { V } from "../../algorithms/vector";
import type { Model } from "./plans";
import type { Key, Played, Plays } from "./playing";

const centre: V = [0, 1.02, 0];
const fixed = (seen: boolean, turn = 0): Played => ({
	about: centre,
	keys: [{ at: 0, seen, turn }],
});
const hidden = fixed(false);
const visible = fixed(true);
const ray = (degrees: number, metres: number): V => {
	const a = (degrees * Math.PI) / 180;
	return [Math.sin(a) * metres, Math.cos(a) * metres, 0];
};

// The first bee leaves. A cut in the story skips the minutes before the group returns.
const guests: Plays = Object.fromEntries(
	[-58, 32, 128, 215].map((a, i) => {
		const [x, z] = ray(a, 1);
		const to: V = [x * 1.5, 0.72, z * 1.5];
		const arrival = 6 + i * 0.68;
		const keys: Key[] = i
			? [{ at: 0, seen: false }]
			: [
					{ at: 0 },
					{ at: 0.65, spin: 180, to: [0, 0.13, 0] },
					{ at: 2, to, seen: false, way: "in" },
				];
		keys.push(
			{ at: arrival, seen: true, to, spin: 0, way: "jump" },
			{ at: arrival + 1.3, to: [x * 0.07, 0.12, z * 0.07], way: "out" },
			{ at: arrival + 1.9, to: [0, 0, 0] },
		);
		return ["guest-" + i, { about: [x * 0.29, 0.52, z * 0.29], keys }];
	}),
);

/** Half a circle at either end of a return. On a round dance the halves touch, with no straight run. */
function dance(seconds: number, bearing = 0, trace = false) {
	const path: Key[] = [];
	const wag: Key[] = [];
	const half = seconds ? 0.2 : 0;
	const radius = 0.18;
	const leg = seconds ? 0.86 : 0;
	const period = seconds + 2.4 + leg;
	const place = (at: number, x: number, y: number, turn: number) => {
		const [u, v] = ray(bearing, 1);
		path.push({
			at,
			to: [v * x + u * y, v * y - u * x, 0],
			turn: bearing + turn,
		});
	};
	for (let i = 0; i < 12; i++) {
		const start = i * period;
		// Alternate complete turns so the next run starts at the last heading.
		const heading = i % 2 ? 360 : 0;
		const side = i % 2 ? -1 : 1;
		if (seconds) {
			if (!i) place(start, 0, -half, heading);
			// Four oscillations per second for the enlarged exhibit. The abdomen alone swings.
			const steps = seconds * 8;
			if (!i) wag.push({ at: 0, turn: 0 });
			for (let j = 0; j < steps; j++)
				wag.push({ at: start + (j + 0.5) / 8, turn: j % 2 ? -23 : 23 });
			wag.push(
				{ at: start + seconds, turn: 0 },
				{ at: start + period, turn: 0 },
			);
		}
		for (let k = 0; k <= 24; k++) {
			if (k === 0 && !seconds && i) continue;
			const t = (k * Math.PI) / 12;
			const after = k > 12;
			const y = (after ? -half : half) + radius * Math.sin(t);
			place(
				start + seconds + k / 10 + (after ? leg : 0),
				side * radius * (1 - Math.cos(t)),
				y,
				heading + side * k * 15,
			);
			if (k === 12 && leg)
				place(start + seconds + 1.2 + leg, side * 2 * radius, -half, 180);
		}
	}
	return {
		dancer: { about: centre, keys: path },
		abdomen: {
			with: "dancer",
			about: [0, 0.99, 0],
			keys: seconds ? wag : [{ at: 0 }],
		},
		loops: fixed(trace, bearing),
		vertical: fixed(trace && bearing !== 0),
		run: fixed(trace, bearing),
	} satisfies Plays;
}

const hive = {
	"round-dance": dance(0),
	"eight-dance": dance(2, 0, true),
	"short-run": dance(0.5),
	"long-run": dance(4),
	"left-run": dance(4, -40, true),
};

const gather: Played = {
	keys: [
		{ at: 0, seen: false },
		{ at: 0.3, seen: true },
	],
};
const field = {
	"all-ways": { other: gather, towards: gather },
	"one-way": {
		other: { keys: [{ at: 0 }, { at: 1.2, seen: false }] },
		towards: visible,
	},
};

// The blue flower stays put. The sun moves 40 degrees clockwise, so the dance turns 40 degrees left.
const day: Played = {
	about: centre,
	keys: [
		{ at: 0, turn: -35 },
		{ at: 5, turn: 5 },
	],
};
const question = {
	flowers: visible,
	sun: fixed(true, 65),
	guide: hidden,
	course: hidden,
	overlay: hidden,
	flier: hidden,
};
// A pause leaves the two arrows on the comb before the audience turns the diagram.
const needle = (turn: number): Played => ({
	about: centre,
	keys: [
		{ at: 0, seen: false, turn },
		{ at: 0.1, seen: true },
		{ at: 6 },
		{ at: 9, turn: turn + 65 },
	],
});
const flight: Played = {
	about: centre,
	keys: [
		{ at: 0, turn: 25, seen: false },
		{ at: 0.1, seen: true },
		{ at: 3.8, to: ray(25, 0.57), turn: 25 },
		{ at: 4.6, to: ray(31, 0.63), turn: 62 },
		{ at: 5.2, to: ray(31, 0.72), turn: -18 },
		{ at: 6.1, to: ray(22, 0.77), turn: -90 },
		{ at: 6.8, to: ray(19, 0.7), turn: -167 },
		{ at: 7.6, to: ray(25, 0.68), turn: -268, way: "out" },
	],
};
const map = {
	"moving-sun": {
		...question,
		flowers: hidden,
		sun: day,
		guide: day,
		course: { about: centre, keys: [{ at: 0, turn: -35, size: 0.7 }] },
	},
	"match-sun": {
		...question,
		overlay: {
			keys: [
				{ at: 0, seen: false },
				{ at: 0.1, seen: true },
			],
		},
		guide: needle(0),
		course: needle(-40),
	},
	"find-flower": { ...question, flier: flight },
};

function panel<T extends Record<string, Plays>>(
	name: string,
	label: string,
	means: string,
	plays: T,
): Model & { plays: T } {
	const choices = Object.keys(plays);
	return {
		version: 1,
		label,
		means,
		can: ["comeOpen"],
		straight: 0.045,
		size: [2.7, 1.95, 0.38],
		of: {
			name: "does",
			means: "What the model shows when it comes open",
			usual: choices[0]!,
			of: choices,
		},
		files: Object.fromEntries(choices.map((word) => [word, name])),
		plays,
	};
}

export const bees = {
	beedish: {
		version: 1,
		label: "砂糖水の皿",
		means:
			"A low field table. One bee leaves the dish of syrup and four settle on it by ten seconds.",
		can: ["comeOpen"],
		size: [1.06, 0.55, 0.8],
		plays: { "": guests },
	},
	markedbee: {
		version: 1,
		label: "七番のミツバチ",
		means:
			"An enlarged worker with a pair of coloured marks and the number seven on her back.",
		can: [],
		straight: 0.18,
		size: [1.36, 1.41, 0.69],
	},
	glasshive: panel(
		"glasshive",
		"ガラスの観察巣",
		"A round dance, a traced figure eight, or a waggle run lasting half a second or four seconds. The last dance is forty degrees left of vertical.",
		hive,
	),
	scentfield: panel(
		"scentfield",
		"同じにおいの皿",
		"The same scented plates attract recruits in four directions, then only in the direction of the feeder.",
		field,
	),
	flowermap: {
		pages: {
			any: { from: 0.62, to: 2.08, wide: 2.28 },
			"find-flower": { from: 0.92, to: 1.96, wide: 1.8 },
		},
		...panel(
			"flowermap",
			"花の地図",
			"The sun moves past a fixed flower. A separate puzzle has three flowers. Turn the two needles together and follow a bee to the far white flower.",
			map,
		),
	},
} as const satisfies Record<string, Model>;
