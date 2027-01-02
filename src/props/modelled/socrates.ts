/** The two books by Plato. Parts and pivots in scripts/stage-props/socrates.py. */
import type { V } from "../../algorithms/vector";
import type { Model } from "./plans";
import type { Key, Played, Plays } from "./playing";

const moves = { version: 1, can: ["comeOpen"], straight: 0 } as const;
const hidden: Played = { keys: [{ at: 0, seen: false }] };
const appear = (at: number): Played => ({
	keys: [
		{ at: 0, seen: false },
		{ at, seen: true },
	],
});
function choices<T extends Record<string, Plays>>(
	name: string,
	means: string,
	plays: T,
) {
	const of = Object.keys(plays);
	return {
		of: { name: "does", means, of, usual: of[0]! },
		files: Object.fromEntries(of.map((id) => [id, name])),
		plays,
	};
}
function row(n: number, name: string, part: (i: number) => Played): Plays {
	return Object.fromEntries(
		Array.from({ length: n }, (_, i) => [name + "-" + i, part(i)]),
	);
}

// The first shot ends where the reveal begins. The centre of the pursuing rank is ahead of the wings.
function shields(action: "hold" | "flee" | "return"): Plays {
	const retreat = -1.02;
	return {
		...row(3, "round", (i) => ({
			about: [-0.38, 0.6 + 0.54 * i, 0.16],
			keys:
				action === "hold"
					? [{ at: 0, turn: 180 }]
					: action === "flee"
						? [{ at: 0 }, { at: 1.55, to: [retreat, 0, 0], way: "out" }]
						: [
								{ at: 0, to: [retreat, 0, 0] },
								{ at: 0.56, turn: 180, way: "out" },
								{ at: 1.53, to: [i === 1 ? -0.48 : 0.04, 0, 0], way: "in" },
							],
		})),
		...row(3, "square", (i) => {
			const to: V = [action === "hold" ? -0.96 : i === 1 ? -1.47 : -0.95, 0, 0];
			return {
				keys:
					action === "return"
						? [{ at: 0, to }]
						: [{ at: 0.24 }, { at: 1.75, to, way: "out" }],
			};
		}),
	};
}

function unroll(shield: boolean, close = false): Plays {
	const edges = close ? [1, 0.09] : [0.09, 1];
	return {
		sheet: {
			about: [-1.14, 0, 0],
			keys: edges.map((size, at) => ({ at, size: [size, 1, 1], way: "out" })),
		},
		roller: {
			keys: edges.map((size, at) => ({
				at,
				to: [(size - 1) * 2.28, 0, 0],
				way: "out",
			})),
		},
		columns: shield ? hidden : { keys: [{ at: 0 }] },
		shield: shield ? { keys: [{ at: 0 }] } : hidden,
		line: hidden,
	};
}

/** Both tasks have the same two seconds. A mark stays after the note or footfall. */
function quick(count: 2 | 6): Plays {
	const mark = (i: number) =>
		i < count ? appear((2 * (i + 1)) / count) : hidden;
	return { ...row(6, "step", mark), ...row(6, "glint", mark) };
}

// The centre follows the upper envelope of the rail, offset by the radius of the disc plus that of the rod.
const rail = [
	[-1.52, 0.99],
	[-1.23, 0.939],
	[-0.95, 0.803],
	[-0.62, 0.566],
	[-0.28, 0.392],
	[-0.08, 0.36],
	[0.12, 0.386],
	[0.35, 0.45],
	[0.55, 0.424],
	[0.84, 0.282],
	[1.04, 0.214],
	[1.22, 0.192],
	[1.39, 0.222],
	[1.56, 0.316],
] as const;
function height(x: number) {
	const r = 0.372;
	let top = 0;
	for (let i = 1; i < rail.length; i++) {
		const [a, b] = rail[i - 1]!;
		const [c, d] = rail[i]!;
		const slope = (d - b) / (c - a);
		const at = Math.min(c, Math.max(a, x + (r * slope) / Math.hypot(1, slope)));
		if (Math.abs(x - at) <= r)
			top = Math.max(
				top,
				b + (at - a) * slope + Math.sqrt(r * r - (x - at) ** 2),
			);
	}
	return top;
}

function roll(): Played {
	const keys: Key[] = [];
	let x = -1.33,
		y = height(x),
		turn = 0,
		at = 0;
	function along(to: number, steps: number, speed: number) {
		const dx = (to - x) / steps;
		for (let i = 0; i < steps; i++) {
			const high = height(x + dx);
			const distance = Math.hypot(dx, high - y);
			turn += (Math.sign(dx) * distance * 180) / (Math.PI * 0.34);
			at += distance / speed;
			x += dx;
			y = high;
			keys.push({ at, to: [x + 1.33, y - 1.334, 0], turn });
		}
	}
	keys.push({ at: 0, to: [0, y - 1.334, 0] });
	along(-1.12, 5, 0.5);
	along(-0.74, 10, 1.1);
	along(-0.08, 16, 1.65);
	along(0.36, 11, 0.85);
	along(1.22, 22, 1.5);
	along(1.44, 6, 0.69);
	along(1.17, 7, 0.52);
	along(1.22, 2, 0.22);
	return { about: [-1.33, 1.334, 0.21], keys };
}

const station = (i: number): Plays => ({
	pebble: {
		keys: [
			{ at: 0, to: [1.16 * Math.max(i - 1, 0), 0, 0] },
			{ at: 1.15, to: [1.16 * i, 0, 0], way: "out" },
		],
	},
});
export const socrates = {
	shieldturn: {
		...moves,
		label: "逃げて向き直る盾の盤",
		means:
			"Three round shields and three square ones on a board edged with waves and a sail",
		size: [3.6, 2.04, 0.283],
		...choices(
			"shieldturn",
			"The round shields flee, hold their ground, or turn on their pursuers",
			{
				retreat: shields("flee"),
				"hold-rank": shields("hold"),
				"turn-back": shields("return"),
			},
		),
	},
	dialogroll: {
		...moves,
		label: "盾と柱の巻物",
		means:
			"A reading roll with the mark of a shield or the columns of a temple",
		size: [3, 1.65, 0.39],
		...choices(
			"dialogroll",
			"Open or close either reading, or underline a verse",
			{
				laches: unroll(true),
				"end-laches": unroll(true, true),
				apology: unroll(false),
				"end-apology": unroll(false, true),
				verse: {
					shield: hidden,
					columns: hidden,
					line: {
						about: [-0.673, 0.78, 0.187],
						keys: [
							{ at: 0, size: [0, 1, 1] },
							{ at: 1, size: 1 },
						],
					},
				},
			},
		),
	},
	wavegalley: {
		...moves,
		label: "波間の白い帆",
		means: "A small galley with a striped sail pitching behind a wave",
		size: [3.6, 2.1, 0.526],
		plays: {
			"": {
				galley: {
					about: [0, 0.91, 0.24],
					keys: [
						{ at: 0, turn: -8 },
						{ at: 0.9, to: [0.06, 0.03, 0], turn: 4 },
						{ at: 2, to: [0.16, -0.26, 0], turn: 15 },
						{ at: 3.35, to: [0.29, 0.025, 0], turn: -12, way: "out" },
						{ at: 4.3, to: [0.31, 0, 0], turn: 2 },
					],
				},
				swell: {
					about: [0, 0.09, 0.43],
					keys: [
						{ at: 0, size: [1, 0.91, 1] },
						{ at: 1.05, size: [1, 1.03, 1] },
						{ at: 2, size: [1, 1.39, 1], way: "out" },
						{ at: 3.55, size: [1, 0.94, 1] },
					],
				},
			},
		},
	},
	swiftstrings: {
		...moves,
		label: "足跡と六本の弦",
		means: "Steps and strings of a lyre light up over equal intervals",
		size: [3.6, 2, 0.333],
		...choices("swiftstrings", "Two or six in two seconds", {
			"two-marks": quick(2),
			"six-marks": quick(6),
		}),
	},
	wiseprofit: {
		...moves,
		label: "三枚使って五枚戻る盤",
		means: "Three coins go out in succession and five come in",
		size: [3.5, 1.8, 0.252],
		plays: {
			"": row(8, "coin", (i) =>
				i < 3
					? {
							about: [(i - 1) * 0.54, 1.28, 0.12],
							keys: [
								{ at: 0.65 * i },
								{ at: 0.65 * i + 0.45, size: 0, way: "in" },
							],
						}
					: appear(2.55 + (i - 3) * 0.42),
			),
		},
	},
	loosebadge: {
		...moves,
		label: "転がる獅子のしるし",
		means: "A lion medallion rolls down a rail into the second hollow",
		size: [3.6, 1.84, 0.452],
		plays: { "": { lion: roll() } },
	},
	clayboar: {
		...moves,
		straight: 0.54,
		label: "きばのあるイノシシ",
		means: "A clay boar lifts its snout",
		size: [2.54, 1.503, 0.96],
		plays: {
			"": {
				snout: {
					about: [-0.38, 0.91, 0],
					keys: [
						{ at: 0, turn: -7 },
						{ at: 0.7, turn: 15, way: "out" },
						{ at: 1.6, turn: 3 },
					],
				},
			},
		},
	},
	threecrops: {
		...moves,
		label: "種と芽と麦の穂",
		means:
			"Three views of one field, first the harvest alone, then the seed and shoots too",
		size: [3.6, 1.9, 0.25],
		plays: { "": { "crop-0": appear(0.55), "crop-1": appear(1.65) } },
	},
	delphisteps: {
		...moves,
		straight: 1.1,
		label: "神殿と一つの石",
		means: "A temple between cypresses with one pale pebble on the approach",
		size: [3.5, 1.932, 1.88],
		plays: { "": { pebble: appear(0.45) } },
	},
	agorapath: {
		...moves,
		straight: 1.9,
		label: "演台、詩の巻物、つぼ",
		means: "A marker passes three models standing for the people questioned",
		size: [3.6, 1.073, 1.65],
		...choices("agorapath", "Where the pebble comes to rest", {
			politician: station(0),
			poet: station(1),
			artisan: station(2),
		}),
	},
	potterwheel: {
		...moves,
		straight: 1.4,
		label: "ろくろの上の土とつぼ",
		means: "Clay on a turning wheel and the finished two-handled pot",
		size: [1.588, 1.548, 1.588],
		plays: {
			"": {
				wheel: {
					keys: [
						{ at: 0 },
						{ at: 4, spin: 546 },
						{ at: 6, spin: 720, way: "out" },
					],
				},
				clay: {
					with: "wheel",
					about: [0, 0.463, 0],
					keys: [
						{ at: 0 },
						{ at: 2, size: [0.78, 1.97, 0.78] },
						{ at: 2.01, seen: false },
					],
				},
				jar: {
					with: "wheel",
					about: [0, 0.463, 0],
					keys: [
						{ at: 0, seen: false, size: [0.85, 0.592, 0.85] },
						{ at: 2.01, seen: true },
						{ at: 3.98, size: 1, way: "out" },
					],
				},
			},
		},
	},
	kindroad: {
		...moves,
		label: "荷物と道案内の二枚の絵",
		means: "A case on one side and a fork in the road on the other",
		size: [3.6, 1.96, 0.362],
		plays: { "": { town: appear(0.35), way: appear(1.65) } },
	},
} as const satisfies Record<string, Model>;
