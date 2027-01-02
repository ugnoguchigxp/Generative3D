/** The thirteen models of falling-together. Geometry in scripts/stage-props/falling.py. */
import type { Model } from "./plans";
import type { V } from "../../algorithms/vector";
import type { Key, Played, Plays } from "./playing";

const TOWER = ["frame", "sky", "tower"];
const PANE = ["sky", "wall"];
const SHOTS = ["frame", "space", "mountain", "near", "far", "ring"];
const CABIN = [
	"frame",
	"shaft",
	"cabin-0",
	"cabin-1",
	...Array.from({ length: 8 }, (_, i) => `tick-${i}`),
];

const hidden: Played = { keys: [{ at: 0, seen: false }] };
const still: Played = { keys: [{ at: 0 }] };
/** All the parts of what looks back into the room have to be among those that move. */
const all = (parts: readonly string[], plays: Plays): Plays => ({
	...Object.fromEntries(parts.map((it) => [it, still])),
	...plays,
});

const lift: Played = {
	keys: [
		{ at: 0 },
		{ at: 0.8, to: [0, 0.16, 0], way: "in" },
		{ at: 4.4, to: [0, 1.32, 0] },
		{ at: 5.2, to: [0, 1.48, 0], way: "out" },
	],
};
const up: Played = { keys: [lift.keys.at(-1)!] };
const pass: Played = {
	keys: [
		{ at: 0, to: [-1.3, 0, 0] },
		{ at: 4, to: [1.3, 0, 0] },
	],
};

// The boots show a person's feet. Measure compression with the same spring in all three places.
function weighs(kg: number): Plays {
	const from = kg ? 0 : 53;
	const motion = (pose: (k: number) => Omit<Key, "at">): Key[] => [
		{ at: 0, ...pose(from) },
		{ at: 1.2, ...pose(kg), way: "out" },
	];
	return {
		plate: { keys: motion((k) => ({ to: [0, -k * 0.002, 0] })) },
		load: { keys: motion((k) => ({ to: [0, -k * 0.002, 0] })) },
		spring: {
			about: [-0.53, 0.12, 0],
			keys: motion((k) => ({ size: [1, 1 - (k * 0.002) / 0.432, 1] })),
		},
		hand: {
			about: [0.49, 0.72, 0],
			keys: motion((k) => ({ turn: k * 3.6 - 126 })),
		},
	};
}

// The same of a scale that somebody stands on. It has 2.7 degrees for a kilogram, from 0 at the lower left.
const reads = (
	...keys: readonly (readonly [at: number, kg: number])[]
): Plays => ({
	hand: {
		about: [0, 1.06, 0],
		keys: keys.map(([at, kg], i): Key => ({
			at,
			turn: kg * 2.7 - 135,
			...(i && { way: "out" as const }),
		})),
	},
});
// Somebody leaps on it (src/acting/leaping.ts): it is lighter as they go down, heavy as they push off, and
// has nothing on it from 0.72 to 1.2 seconds.
const leaps = reads(
	[0, 60],
	[0.2, 44],
	[0.45, 78],
	[0.64, 98],
	[0.73, 0],
	[1.2, 0],
	[1.32, 100],
	[1.6, 52],
	[1.9, 64],
	[2.2, 60],
);

// From apogee to contact, sampled at equal increments of eccentric anomaly.
// Kepler's equation gives the time for each point. The model magnifies the height.
const radius = 0.86;
const period = 12;
const circle: Played = {
	about: [0, 1, 0],
	keys: [{ at: 0 }, { at: period * 5, turn: 1800 }],
};
const appears = (at: number): Played => ({
	keys: [
		{ at: 0, seen: false },
		{ at, seen: true },
	],
});
function fired(e: number): Plays {
	const a = radius / (1 + e);
	const end = Math.acos((0.68 / a - 1) / e);
	const keys = Array.from({ length: 33 }, (_, i): Key => {
		const u = (end * i) / 32;
		return {
			at:
				(period / (2 * Math.PI)) * (a / radius) ** 1.5 * (u + e * Math.sin(u)),
			to: [a * Math.sqrt(1 - e * e) * Math.sin(u), a * (Math.cos(u) - 1), 0],
		};
	});
	const path = appears(keys.at(-1)!.at);
	return {
		station: hidden,
		shot: { keys },
		near: e === 0.78 ? path : still,
		far: e === 0.28 ? path : hidden,
		ring: hidden,
	};
}

const glints = (of: (i: number) => Played): Plays =>
	Object.fromEntries(
		Array.from({ length: 6 }, (_, i) => [`glint-${i}`, of(i)]),
	);

/** Whatever is not there before the thing comes open is there from now on: sooner than one picture follows another. */
const SOON = 0.00001;
/** Light goes along the stream, so many times, one glint after the other. */
const runs = (i: number, times: number): Played => {
	const long = 0.72;
	const keys = Array.from({ length: times }, (_, k) =>
		Array.from({ length: 7 }, (_, n): Key => {
			const t = n / 6;
			return {
				at: SOON + (k + i / 6) * long + t * (long - 0.01),
				to: [0.405 * t, -1.066 * t * t, 0.188 * t],
				...(!n && { way: "jump" as const, seen: true }),
			};
		}),
	).flat();
	return {
		keys: [
			{ at: 0, seen: false },
			...keys,
			{ at: keys.at(-1)!.at + 0.005, seen: false, way: "jump" },
		],
	};
};

// The stream that has already left the cup breaks into drops. Follow each from its own release.
const fallTime = 3;
const fallingCup: Plays = {
	fork: { keys: [{ at: 0 }, { at: 0.12, to: [-0.262, 0, 0] }] },
	cup: {
		keys: [
			{ at: 0.12 },
			{ at: 0.12 + fallTime, to: [0, -0.996, 0], way: "in" },
		],
	},
	stream: {
		keys: [
			{ at: 0, seen: true },
			{ at: 0.12, seen: false },
		],
	},
	...glints(() => hidden),
	...Object.fromEntries(
		Array.from({ length: 12 }, (_, i) => {
			const before = i / 12;
			const keys = Array.from({ length: 13 }, (_, k): Key => {
				const t = ((1 - before) * k) / 12;
				return {
					at: 0.12 + t * fallTime * Math.sqrt(1.066 / 0.996),
					to: [0.405 * t, -1.066 * t * (t + 2 * before), 0.188 * t],
					seen: k < 12,
				};
			});
			return [`bead-${i}`, { keys: [{ at: 0, seen: false }, ...keys] }];
		}),
	),
};

// The same as one sees who falls beside the cup: that stays, and what holds nothing of it goes up. The water that has
// left it goes on as it went, straight, for nothing pulls it away from the cup any more; no more comes out.
const [LETS_GO, SLOWER, CUT] = [1.5, 7, 10.5];
const ENDS = LETS_GO + SLOWER * 0.8;
/** It is there from when it begins until the picture is another one. */
const meanwhile = (...keys: readonly Key[]): Played => ({
	keys: [
		{ at: 0, seen: false },
		{ at: SOON, seen: true, way: "jump" },
		...keys,
		{ at: CUT, seen: false, way: "jump" },
	],
});
const rises: Key = { at: ENDS, to: [0, 0.996 * 0.8 ** 2, 0], way: "in" };
const beside: Plays = {
	basin: meanwhile({ at: LETS_GO }, rises),
	fork: meanwhile(
		{ at: LETS_GO },
		{ at: LETS_GO + 0.12, to: [-0.262, 0, 0] },
		{ ...rises, to: [-0.262, rises.to![1], 0] },
	),
	cup: meanwhile(),
	stream: {
		keys: [
			{ at: 0, seen: false },
			{ at: SOON, seen: true, way: "jump" },
			{ at: LETS_GO, seen: false, way: "jump" },
		],
	},
	// (No more light goes along it than there is of the stream.)
	...glints((i) => ({
		keys: [
			...runs(i, 2).keys.filter(({ at }) => at < LETS_GO),
			{ at: LETS_GO, seen: false, way: "jump" },
		],
	})),
	...Object.fromEntries(
		Array.from({ length: 12 }, (_, i) => [
			`bead-${i}`,
			{
				keys: [
					{ at: 0, seen: false },
					{ at: LETS_GO, seen: true, way: "jump" },
					{
						at: ENDS,
						to: [0.405 * 0.8, -1.066 * 2 * (i / 12) * 0.8, 0.188 * 0.8],
					},
					{ at: CUT, seen: false, way: "jump" },
				],
			} satisfies Played,
		]),
	),
};
// The cup stands on its fork, and the water runs: light goes along the stream.
const pours: Plays = {
	...Object.fromEntries(
		Array.from({ length: 12 }, (_, i) => [`bead-${i}`, hidden]),
	),
	...glints((i) => runs(i, 24)),
};

// The right camera travels with the cabin at 1.25x magnification. Recycle the ticks behind the masks.
const windowTicks: Plays = Object.fromEntries(
	Array.from({ length: 8 }, (_, i) => {
		const y = 0.1 + i * 0.225;
		const keys: Key[] = [];
		let previous = 0;
		for (let k = 0; k <= 72; k++) {
			const dy = 1.175 * (k / 72) ** 2;
			const offset = ((y - 0.1 + dy) % 1.8) + 0.1 - y;
			keys.push({
				at: k / 12,
				to: [0, offset, 0],
				...(offset < previous - 1 && { way: "jump" }),
			});
			previous = offset;
		}
		return [`tick-${i}`, { keys }];
	}),
);
const falls: Played = {
	keys: [{ at: 0 }, { at: 6, to: [0, -0.94, 0], way: "in" }],
};
const looseBall = (scale: number): Played => ({
	keys: [{ at: 0 }, { at: 2.4, to: [0, -0.432 * scale, 0], way: "in" }],
});
const letGo: Plays = {
	"hand-0": {
		with: "cabin-0",
		about: [-0.91, 1.574, 0],
		keys: [{ at: 0 }, { at: 0.45, turn: 66, way: "out" }],
	},
	"hand-1": {
		about: [0.87125, 1.13, 0],
		keys: [{ at: 0 }, { at: 0.45, turn: 66, way: "out" }],
	},
};
const cabin: Plays = all(CABIN, {
	...letGo,
	"cabin-1": still,
	"ball-1": { with: "cabin-1", ...still },
	"cabin-0": falls,
	"ball-0": { with: "cabin-0", ...still },
	...windowTicks,
});
const released: Plays = all(CABIN, {
	...letGo,
	"cabin-0": still,
	"ball-0": looseBall(1),
	"ball-1": looseBall(1.25),
});

/** Water that nothing presses on trembles: it is wide and low, then high and narrow, less and less. */
const trembles = (
	about: V,
	seconds: number,
	at: (t: number) => V,
	much = 0.075,
): Played => ({
	about,
	keys: Array.from({ length: seconds * 5 + 1 }, (_, i): Key => {
		const t = i / 5;
		const wave =
			much *
			(0.45 + 0.55 * Math.exp(-t / 6)) *
			Math.sin((2 * Math.PI * t) / 1.7);
		return {
			at: t,
			to: at(t),
			size: [1 + wave, 1 - 1.3 * wave, 1 + 0.4 * wave],
		};
	}),
});
const drift: Plays = {
	drop: trembles([0, 1.06, 0.46], 24, (t) => [
		-0.38 + (0.82 * t) / 24,
		0.065 - (0.125 * t) / 24,
		0,
	]),
	spray: {
		about: [0, 1.06, 0.46],
		keys: [
			{ at: 0, to: [-0.38, 0.065, 0] },
			{ at: 24, to: [0.3, -0.02, 0], turn: 24 },
		],
	},
	pencil: {
		about: [-0.4, 0.59, 0.38],
		keys: [{ at: 0 }, { at: 24, to: [0.58, -0.06, 0], turn: 96 }],
	},
};

const afloat: Plays = {
	drop: trembles([0, 1.72, 0], 40, (t) => [
		0.03 * Math.sin(t / 4),
		0.045 * Math.sin(t / 2.6),
		0,
	]),
	spray: {
		about: [0, 1.72, 0],
		keys: [{ at: 0 }, { at: 40, to: [0.05, 0.06, 0], spin: 70, turn: 30 }],
	},
};

// So many metres that the lift has fallen: ever faster at first, and then as fast as an eye can still follow.
const FAST = 6;
const fallen = (t: number) =>
	t < FAST / 9.8 ? 4.9 * t * t : FAST * t - (FAST * FAST) / 19.6;
/** How far the floors are apart that go by, and how many of them there are. */
const [FLOOR, FLOORS] = [0.8, 3];
const goesBy = (i: number): Played => {
	const keys: Key[] = [];
	const loop = FLOOR * FLOORS;
	let last = 0;
	for (let k = 0; k <= 45 * 12; k++) {
		const t = k / 12;
		const up = ((i * FLOOR + fallen(t)) % loop) - i * FLOOR;
		keys.push({
			at: t,
			to: [0, up, 0],
			...(up < last && { way: "jump" as const }),
		});
		last = up;
	}
	return { keys };
};
const lights = (i: number): Played => ({
	keys: Array.from({ length: 180 }, (_, k): Key => ({
		at: k / 4,
		seen: k === 0 || k % 2 === i,
		way: "jump",
	})),
});
const STATION = [
	"wall",
	"view",
	...["bags", "work", "marks", "over", "under", "lamp"].flatMap((it) => [
		`${it}-0`,
		`${it}-1`,
	]),
	...Array.from({ length: 4 }, (_, i) => `rail-${i}`),
];
const LIFT = ["wall", "shaft"];
const liftFalls: Plays = all(LIFT, {
	// (The ropes stay where they are when they part, and the lift goes.)
	rope: {
		keys: [
			{ at: 0 },
			{ at: 0.6, to: [0, 1.76, 0], way: "in" },
			{ at: 0.62, seen: false, way: "jump" },
		],
	},
	...Object.fromEntries([0, 1, 2].map((i) => [`beam-${i}`, goesBy(i)])),
	...Object.fromEntries([0, 1].map((i) => [`arrow-${i}`, lights(i)])),
});

const opens = (side: number): Played => ({
	keys: [{ at: 0 }, { at: 0.36, to: [0, 0, side * 0.05] }],
});
const leaf = (i: number, angle: number): Played => ({
	about: [0, 0.05, 0],
	keys: [
		{ at: 0.6 * i },
		{ at: 0.6 * i + 0.76, turn: angle - 180 + 1.1 * i, way: "in" },
	],
});
const sushi: Plays = {
	front: opens(1),
	back: opens(-1),
	food: { keys: [{ at: 0.08 }, { at: 0.88, to: [0, -0.229, 0], way: "in" }] },
	magazine: hidden,
	"page-0": hidden,
	"page-1": hidden,
	"page-2": hidden,
};
const paper: Plays = {
	plate: hidden,
	front: hidden,
	back: hidden,
	food: hidden,
	"page-0": leaf(0, 124),
	"page-1": leaf(1, 108),
	"page-2": leaf(2, 93),
};

export const falling = {
	homecoming: {
		version: 1,
		label: "地上のおすしと雑誌",
		means:
			"Two enlarged tabletop close-ups of ordinary things falling under their own weight",
		can: ["comeOpen"],
		of: {
			name: "does",
			usual: "sushi-drops",
			of: ["sushi-drops", "pages-fall"],
			means:
				"chopsticks release a piece of sushi, or three leaves of a magazine fall in succession",
		},
		files: { "sushi-drops": "homecoming", "pages-fall": "homecoming" },
		plays: { "sushi-drops": sushi, "pages-fall": paper },
		size: [0.84, 0.63, 0.51],
		straight: 0.12,
		pages: {
			"sushi-drops": { from: 0, to: 0.42, wide: 0.58 },
			"pages-fall": { from: 0, to: 0.45, wide: 0.84 },
		},
	},
	skytower: {
		version: 1,
		label: "雲を抜ける塔",
		means:
			"A model tower up to the height of a space station, with a lift on the front",
		can: ["comeOpen"],
		of: {
			name: "does",
			usual: "up-tower",
			of: ["up-tower", "fly-past"],
			means: "ride to the top in 5.2 seconds or watch the station pass in four",
		},
		files: { "up-tower": "skytower", "fly-past": "skytower" },
		plays: {
			"up-tower": all(TOWER, { car: lift, station: hidden }),
			"fly-past": all(TOWER, { car: up, station: pass }),
		},
		looksBack: true,
		size: [3.7, 2.4, 0.515],
		straight: 0,
		pages: { any: { from: 1.68, to: 2.39, wide: 2.84 } },
	},
	springdial: {
		version: 1,
		label: "ばねの見える体重計",
		means:
			"A cutaway model of a bathroom scale, with boots to stand for the person on it",
		can: ["comeOpen"],
		of: {
			name: "does",
			usual: "sea-level",
			of: ["sea-level", "tower-top", "no-load"],
			means:
				"weigh at sea level, weigh at the top of the tower or let the scale and the load fall together",
		},
		files: {
			"sea-level": "springdial",
			"tower-top": "springdial",
			"no-load": "springdial",
		},
		plays: {
			"sea-level": weighs(60),
			"tower-top": weighs(53),
			"no-load": weighs(0),
		},
		size: [2.02, 1.225, 0.66],
		straight: 0.06,
		pages: { any: { from: 0.17, to: 1.225, wide: 2.04 } },
	},
	standscale: {
		version: 1,
		label: "人が乗る体重計",
		means:
			"A tall weighing machine with a round dial, whose plate is under the feet of whoever stands at its mark",
		can: ["comeOpen"],
		of: {
			name: "does",
			usual: "steps-on",
			of: ["steps-on", "high-up", "falls", "leaps"],
			means:
				"the needle goes from 0 to 60 for whoever steps on it, stands at 60 and goes back to 53 high up, goes from 60 to 0 as all of it falls, or goes with a leap",
		},
		files: {
			"steps-on": "standscale",
			"high-up": "standscale",
			falls: "standscale",
			leaps: "standscale",
		},
		plays: {
			"steps-on": reads([0, 0], [0.5, 66], [0.9, 57], [1.3, 60]),
			"high-up": reads([0, 60], [1.6, 53]),
			falls: reads([0, 60], [0.35, 0]),
			leaps,
		},
		size: [0.6, 1.36, 0.92],
		straight: 0.38,
		pages: { any: { from: 0.77, to: 1.35, wide: 0.6 } },
	},
	earthwindow: {
		version: 1,
		label: "地球の縁が見える大きなまど",
		means:
			"A wide window high above the Earth, with its curved edge below and black sky above",
		can: ["comeOpen"],
		of: {
			name: "does",
			usual: "quiet",
			of: ["quiet", "station-passes"],
			means:
				"nothing goes by, or the station does, from the left to the right in five seconds",
		},
		files: { quiet: "earthwindow", "station-passes": "earthwindow" },
		plays: {
			quiet: all(PANE, { station: hidden }),
			"station-passes": all(PANE, {
				station: {
					keys: [
						{ at: 0, to: [-2.5, 0, 0], seen: false },
						{ at: 0.02, to: [-1.45, 0, 0], seen: true },
						{ at: 5, to: [1.45, 0.02, 0] },
						{ at: 5.02, to: [1.45, 0.02, 0], seen: false },
					],
				},
			}),
		},
		looksBack: true,
		size: [4.0, 2.46, 0.4],
		straight: 0.1,
	},
	orbitmount: {
		version: 1,
		label: "山から飛ぶ玉と地球",
		means:
			"A diagram of horizontal launches above a spherical Earth, with an enlarged mountain",
		can: ["comeOpen"],
		of: {
			name: "does",
			usual: "short-shot",
			of: ["short-shot", "far-shot", "round-earth", "in-orbit"],
			means:
				"a short or a longer flight to the ground, a circular orbit or the station on that orbit",
		},
		files: {
			"short-shot": "orbitmount",
			"far-shot": "orbitmount",
			"round-earth": "orbitmount",
			"in-orbit": "orbitmount",
		},
		plays: {
			"short-shot": all(SHOTS, fired(0.78)),
			"far-shot": all(SHOTS, fired(0.28)),
			"round-earth": all(SHOTS, {
				shot: circle,
				station: hidden,
				ring: appears(period),
			}),
			"in-orbit": all(SHOTS, {
				shot: hidden,
				station: circle,
				mountain: hidden,
				near: hidden,
				far: hidden,
			}),
		},
		looksBack: true,
		size: [3.7, 2, 0.142],
		straight: 0,
		pages: { any: { from: 0.05, to: 1.95, wide: 2.1 } },
	},
	leakingcup: {
		version: 1,
		label: "横に穴のある紙コップ",
		means:
			"A paper cup with a stream from a hole in its side, which stands on a fork over a basin",
		can: ["comeOpen"],
		of: {
			name: "does",
			usual: "let-go",
			of: ["let-go", "pours", "seen-beside"],
			means:
				"the support is pulled and it drops into the basin, slowly, in three seconds; it stands there and the water runs for 17 seconds; or it is dropped and seen by one who falls beside it: the cup stays, no more water comes out and what stood round it goes up. That last one is not to be seen before it begins, so that it can be put behind a cut",
		},
		files: {
			"let-go": "leakingcup",
			pours: "leakingcup",
			"seen-beside": "leakingcup",
		},
		plays: { "let-go": fallingCup, pours, "seen-beside": beside },
		size: [1.08, 1.28, 1.08],
		straight: 0,
		pages: {
			any: { from: 0.82, to: 1.32, wide: 0.93 },
			pours: { from: 0.94, to: 1.3, wide: 0.6 },
			"seen-beside": { from: 0.9, to: 1.32, wide: 0.7 },
		},
	},
	dropcabin: {
		version: 1,
		label: "落ちる部屋の内と外",
		means:
			"A cutaway of a cabin seen from outside on the left and from a camera fixed to it on the right",
		can: ["comeOpen"],
		of: {
			name: "does",
			usual: "cabin-falls",
			of: ["ball-falls", "cabin-falls"],
			means:
				"drop just the ball, or let it go along with the whole room for six seconds",
		},
		files: { "ball-falls": "dropcabin", "cabin-falls": "dropcabin" },
		plays: { "ball-falls": released, "cabin-falls": cabin },
		looksBack: true,
		size: [3.7, 2, 0.108],
		straight: 0,
	},
	waterglobe: {
		version: 1,
		label: "丸窓に浮かぶ水の玉",
		means:
			"A water sphere and a slowly turning pencil before a porthole looking out on Earth",
		can: ["comeOpen"],
		plays: { "": all(["wall", "sky"], drift) },
		looksBack: true,
		size: [2.74, 1.86, 0.832],
		straight: 0,
		pages: { any: { from: 0.26, to: 1.48, wide: 1.88 } },
	},
	childletter: {
		version: 2,
		label: "絵の付いた子どもの手紙",
		means:
			"A letter that a child wrote by hand, with lines of writing for whoever holds it and, on the other side, a drawing in crayon of a space station and round water, which those across from them see",
		can: ["pickUp", "putDown"],
		// (Whoever is given it turns it to read it.)
		alike: true,
		size: [0.19, 0.25, 0.008],
		grip: { palm: [0.09, 0.075, 0], into: [-1, 0, 0] },
	},
	waterball: {
		version: 1,
		label: "空中にうく水の玉",
		means:
			"Clear water that nothing holds up, as large as a head and as high as one, with three drops beside it and one near the floor; it trembles and drifts a little for 40 seconds",
		can: ["comeOpen"],
		plays: { "": afloat },
		aloft: true,
		size: [0.68, 1.92, 0.36],
		pages: { any: { from: 1.48, to: 1.96, wide: 0.7 } },
	},
	liftwall: {
		version: 1,
		label: "ガラスから外が見えるエレベーターのかべ",
		means:
			"The back of a lift, before a wall: buttons, a rail and lights that tell where it goes; through its glass one sees the ropes and the beams of the floors, which go up past it once the ropes part and it falls, for 45 seconds",
		can: ["comeOpen"],
		plays: { "": liftFalls },
		looksBack: true,
		size: [3.56, 2.7, 0.28],
		straight: 0,
	},
	stationwall: {
		version: 1,
		label: "宇宙ステーションの中のかべ",
		means:
			"The inside of a space station, before a wall: racks with screens and bags on both sides, rails to pull oneself along by and, in the middle, the hatch through which one sees the next modules",
		can: ["comeOpen"],
		plays: { "": all(STATION, {}) },
		looksBack: true,
		size: [5.86, 2.74, 0.6],
		straight: 0,
	},
} as const satisfies Record<string, Model>;
