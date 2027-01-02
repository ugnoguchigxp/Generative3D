/** What the people of One Drop see through their glass, and how it swims there. See scripts/stage-props/onedrop_views.py. */
import type { V } from "../../algorithms/vector";
import { still, views } from "./fields";
import type { Model } from "./plans";
import type { Key, Played, Plays } from "./playing";

/** The middle of the round is so high; and nothing that swims goes further from it than this. */
const MID = 1.5;
const OUT = 0.9;
const LONG = 66;
const middle: V = [0, MID, 0];
/** Always the same chances: 0 to 1. */
const chance = (seed: number, i: number) => {
	const it = Math.sin(seed * 78.233 + i * 12.9898) * 43758.5453;
	return it - Math.floor(it);
};
const many = <T>(count: number, each: (i: number) => T) =>
	Array.from({ length: count }, (_, i) => each(i));
const named = (name: string, count: number, each: (i: number) => Played) =>
	Object.fromEntries(many(count, (i) => [`${name}-${i}`, each(i)]));
/** Places that lie evenly in a round, metres to the side and up from its middle. */
const spread = (i: number, count: number, wide: number) => {
	const [r, a] = [wide * Math.sqrt((i + 0.5) / count), i * 2.4];
	return [r * Math.cos(a), r * Math.sin(a)] as const;
};

type Swims = {
	from: readonly [number, number];
	/** Metres that it goes at a time, and that it goes in a second. */
	hop: number;
	pace: number;
	/** What lies nearer to those who watch is drawn over the rest. */
	deep: number;
	wide?: number;
	size?: number;
	/** It has come to where it can live no longer. */
	ends?: (x: number, z: number, at: number) => boolean;
};
/** It darts from place to place and turns that way first: up, down and round about, each its own way. */
function swims(
	seed: number,
	{ from, hop, pace, deep, wide = OUT, size = 1, ends }: Swims,
): Played {
	let [x, z] = from;
	let way = chance(seed, 0) * 360;
	let at = 0;
	const keys: Key[] = [{ at, to: [x, z, deep], turn: way, size }];
	for (let i = 1; at < LONG; i++) {
		if (ends?.(x, z, at)) {
			// It goes on a little, turns over slowly, and moves no more.
			const by = 0.35 * hop;
			const turn = way + 70 * (chance(seed, i) - 0.5);
			const [dx, dz] = [
				Math.cos((way * Math.PI) / 180),
				Math.sin((way * Math.PI) / 180),
			];
			keys.push({
				at: at + 1.1,
				to: [x + by * dx, z - by * dz, deep],
				turn,
				way: "out",
			});
			break;
		}
		let next = way + 260 * (chance(seed, 3 * i) - 0.5);
		const far = hop * (0.5 + chance(seed, 3 * i + 1));
		const goes = (turn: number) => {
			const a = (-turn * Math.PI) / 180;
			return [x + far * Math.cos(a), z + far * Math.sin(a)] as const;
		};
		// (At the edge it turns back to the middle.)
		if (Math.hypot(...goes(next)) > wide) {
			const home = (-Math.atan2(-z, -x) * 180) / Math.PI;
			next = way + ((((home - way) % 360) + 540) % 360) - 180;
		}
		const turned = at + 0.1 + Math.abs(next - way) / 700;
		keys.push({ at: turned, turn: next });
		[x, z] = goes(next);
		way = next;
		at = turned + far / pace;
		keys.push({ at, to: [x, z, deep], turn: way, way: "out" });
		if (chance(seed, 3 * i + 2) > 0.72) at += 0.35;
	}
	return { about: middle, keys };
}
/** The same round a place of its own, so that what is large does not swim over another. */
const around = (
	[x, z]: readonly [number, number],
	{ keys, ...swim }: Played,
): Played => ({
	...swim,
	keys: keys.map((key) =>
		key.to ? { ...key, to: [key.to[0] + x, key.to[1] + z, key.to[2]] } : key,
	),
});
/** It hangs in the water and goes up and down there. */
const hangs = (
	[x, z]: readonly [number, number],
	deep: number,
	{
		up,
		side = 0,
		every,
		phase = 0,
		turn = 0,
		rolls = 0,
		size = 1,
	}: {
		up: number;
		side?: number;
		every: number;
		phase?: number;
		turn?: number;
		rolls?: number;
		size?: number;
	},
): Played => ({
	about: middle,
	keys: many(12 * Math.ceil(LONG / every) + 1, (i) => {
		const a = phase + (Math.PI * i) / 6;
		return {
			at: (every * i) / 12,
			to: [x + side * Math.cos(a), z + up * Math.sin(a), deep] as V,
			turn: turn + rolls * Math.sin(a * 0.5),
			size,
		};
	}),
});
/** What beats at its side, on it and with it. */
const beats = (on: string, about: V, by: number, every: number): Played => ({
	with: on,
	about,
	keys: [{ at: 0 }],
	sways: { every, by },
});

/** Of each of the three that row, on both its sides. */
const sides = (
	part: string,
	[x, z]: readonly [number, number],
	by: number,
	every: number,
) =>
	Object.assign(
		{},
		...(["up", "down"] as const).map((side) => {
			const s = side === "up" ? 1 : -1;
			return named(`${part}-${side}`, 3, (i) =>
				beats("rower-" + i, [x, MID + s * z, 0], s * by, every),
			);
		}),
	) as Plays;
const lake: Plays = {
	lake: still,
	...named("coil", 4, (i) =>
		hangs(
			(
				[
					[-0.5, 0.42],
					[0.55, -0.1],
					[-0.35, -0.52],
					[0.5, 0.72],
				] as const
			)[i]!,
			0,
			{
				up: 0.02,
				side: 0.03,
				every: 7 + i,
				phase: i * 1.7,
				turn: [-24, 58, 12, -8][i]!,
				rolls: 5,
				size: [1, 0.84, 0.92, 0.7][i]!,
			},
		),
	),
	...named("globe", 8, (i) =>
		hangs(spread(i * 3 + 1, 24, 1), 0, {
			up: 0.03,
			every: 5 + (i % 3),
			phase: i,
		}),
	),
	...named("rower", 3, (i) =>
		around(
			(
				[
					[-0.02, -0.02],
					[0.56, 0.08],
					[-0.56, -0.06],
				] as const
			)[i]!,
			// (Of many ways that are drawn by lot, those on which they are farthest from each other.)
			swims([231, 22, 88][i]!, {
				from: [0, 0],
				hop: i ? 0.4 : 0.34,
				pace: [0.8, 0.62, 0.95][i]!,
				deep: 0.09 + 0.012 * i,
				wide: i ? 0.28 : 0.2,
				size: [1, 0.82, 0.9][i]!,
			}),
		),
	),
	...sides("leg", [0.1, 0.076], 30, 0.4),
	...sides("fin", [-0.14, 0.036], -13, 0.55),
	...named("clear", 4, (i) =>
		swims(i + 31, {
			from: spread(i * 2 + 1, 9, 0.8),
			hop: 0.36,
			pace: 0.42 + 0.1 * i,
			deep: 0.05 + 0.008 * i,
			wide: 0.84,
			size: 1 - 0.13 * i,
		}),
	),
	"slow-0": around(
		[0.42, -0.55],
		swims(43, { from: [0, 0], hop: 0.2, pace: 0.1, deep: 0.03, wide: 0.18 }),
	),
	...named("tiny", 16, (i) =>
		swims(i + 51, {
			from: spread(i, 16, 0.88),
			hop: 0.2,
			pace: 0.34 + 0.02 * (i % 7),
			deep: 0.13 + 0.005 * i,
		}),
	),
};
/** Crumbs of earth, which only hang there. */
const earth = Object.assign(
	{},
	...many(3, (k) =>
		named("mote-" + k, 4, (i) =>
			hangs(spread(i * 3 + k, 12, 0.86), 0, {
				up: 0.02,
				side: 0.03,
				every: 9 + 2 * k + i,
				phase: 2.1 * i + k,
				turn: 70 * i,
				rolls: 12,
				size: 1.1 - 0.1 * i,
			}),
		),
	),
) as Plays;
/** The seconds at which one day has gone by since it was caught, two, three and four; and at which there are some in it. */
export const DAYS = [6.4, 8.8, 11, 14.7] as const;
export const SOME = 17;
/** In the rain-water, after four days: hardly any, and those only from then on. */
const few = (some: number): Plays =>
	named("few", 3, (i) => {
		const own = swims(i + 81, {
			from: (
				[
					[-0.3, 0.12],
					[0.36, -0.2],
					[0.05, 0.42],
				] as const
			)[i]!,
			hop: 0.26,
			pace: 0.2 + 0.05 * i,
			deep: 0.01 * i,
			wide: 0.6,
			size: [1, 0.86, 0.74][i]!,
		});
		return {
			...own,
			keys: [
				{ at: 0, seen: false },
				...own.keys.map((it, k) => ({
					...it,
					at: it.at + some,
					...(!k && { seen: true }),
				})),
			],
		};
	});
const days: Plays = {
	rain: still,
	...earth,
	...few(SOME),
	...Object.fromEntries(
		DAYS.map((at, i) => [
			`day-${i + 1}`,
			{
				keys: [
					{ at: 0, seen: false },
					{ at, seen: true },
					...(i < 3 ? [{ at: DAYS[i + 1]!, seen: false }] : []),
				],
			},
		]),
	),
};
/** When each row of the table of days begins, when the first suns go up in the first of them, and how fast the many do. */
export const WAITS = {
	hooke: 0.4,
	few: 6.7,
	antoni: 8.9,
	rain: 12.3,
	each: 0.09,
};
const from = (at: number): Played => ({
	keys: [
		{ at: 0, seen: false },
		{ at, seen: true },
	],
});
const waits: Plays = {
	board: still,
	hooke: from(WAITS.hooke),
	antoni: from(WAITS.antoni),
	rain: from(WAITS.rain),
	maybe: from(WAITS.few + 1),
	...named("sun", 27, (i) =>
		from(
			i < 2
				? WAITS.few + 0.5 * i
				: i < 23
					? WAITS.antoni + 0.8 + WAITS.each * (i - 2)
					: WAITS.rain + 0.6 + 0.3 * (i - 23),
		),
	),
};
/** It goes on, its slanting end first; rolls over on its way; turns as round as a top, and goes back. */
const slant: Played = {
	about: middle,
	keys: many(7, (i): Key[] => {
		const t = 10 * i;
		const full = 1440 * i;
		return [
			{ at: t, to: [-0.95, 0.12, 0.1], turn: full, size: 1 },
			{ at: t + 1.7, to: [-0.18, 0.02, 0.1], turn: full + 6 },
			{ at: t + 1.95, size: [1, 0.45, 1] },
			{ at: t + 2.2, size: 1 },
			{ at: t + 2.45, size: [1, 0.45, 1] },
			{ at: t + 2.7, to: [0.3, -0.05, 0.1], size: 1 },
			{ at: t + 3.7, to: [0.62, -0.1, 0.1], turn: full, way: "out" },
			{ at: t + 5.1, turn: full + 900, way: "out" },
			{ at: t + 7.4, to: [-0.36, 0.2, 0.1], turn: full + 912 },
			{ at: t + 9, to: [-0.95, 0.12, 0.1], turn: full + 890, way: "out" },
			{ at: t + 9.9, turn: full + 1440 },
		];
	}).flat(),
};
const pepper: Plays = {
	day: still,
	slant,
	feet: beats("slant", [0.24, MID, 0], 7, 0.16),
	...named("little", 44, (i) =>
		swims(i + 101, {
			from: spread(i, 44, 0.93),
			hop: 0.24,
			pace: 0.36 + 0.03 * (i % 5),
			deep: 0.0016 * i,
			size: 0.62 + 0.09 * (i % 5),
		}),
	),
};
const dust: Plays = {
	candle: still,
	...Object.assign(
		{},
		...many(4, (k) =>
			named("crumb-" + k, 6, (i) =>
				hangs(spread(i * 4 + k, 24, 0.92), 0.004 * (i * 4 + k), {
					up: 0.05 + 0.02 * k,
					side: 0.012,
					every: 2.3 + 0.4 * ((i + k) % 4),
					phase: 1.9 * i + k,
					turn: 60 * i,
					rolls: 16,
					size: 1.25 - 0.08 * i,
				}),
			),
		),
	),
};
/** Its two ends are not alike: it turns before it goes back, the broad one always ahead. */
const egg: Played = {
	about: middle,
	keys: many(8, (i): Key[] => {
		const t = 8.6 * i;
		const full = 360 * i;
		return [
			{ at: t, to: [-0.7, 0.06, 0.13], turn: full },
			{ at: t + 1.5, to: [0.05, -0.03, 0.13], way: "out" },
			{ at: t + 2.1 },
			{ at: t + 3.1, to: [0.6, 0.02, 0.13], way: "out" },
			{ at: t + 3.5 },
			{ at: t + 4.2, turn: full + 180 },
			{ at: t + 5.1, to: [0.02, 0.1, 0.13], way: "in" },
			{ at: t + 7.4, to: [-0.7, 0.06, 0.13] },
			{ at: t + 8.4, turn: full + 360 },
		];
	}).flat(),
};
const bubbles: Plays = {
	candle: still,
	"egg-0": egg,
	...Object.fromEntries(
		many(11, (i) => [
			"egg-" + (i + 1),
			swims(i + 131, {
				from: spread(i, 11, 0.86),
				hop: 0.3,
				pace: 0.24 + 0.03 * (i % 5),
				deep: 0.006 * i,
				size: 0.3 + 0.03 * (i % 4),
			}),
		]),
	),
};

/** The vinegar comes in from above, and grows so in so many seconds. */
const SOUR = { at: [0.12, 0.42] as const, from: 1.6, till: 8.6, wide: 1.78 };
const sourAt = (at: number) => {
	const part = Math.min(
		1,
		Math.max(0, (at - SOUR.from) / (SOUR.till - SOUR.from)),
	);
	return 0.02 + (SOUR.wide - 0.02) * part * (2 - part);
};
const reached = (x: number, z: number, at: number) =>
	Math.hypot(x - SOUR.at[0], z - SOUR.at[1]) < 0.8 * sourAt(at);
// As it is drawn it gets no larger than fills the round, and comes down as it grows: the dark about ends 1.7 m over the
// middle of it, and its edge goes up to 1.07 times as far as it is large.
const sourDrawn = (wide: number) => {
	const size = Math.min(wide, 1.5);
	return {
		to: [SOUR.at[0], Math.min(SOUR.at[1], 1.68 - 1.07 * size), 0] as V,
		size: [size, size, 1] as V,
	};
};
const swarm = (how: "swims" | "ends" | "lies"): Plays => {
	const all = (
		name: string,
		count: number,
		first: number,
		hop: number,
		pace: number,
	) =>
		named(name, count, (i) => {
			const own = swims(first + i, {
				from: spread(3 * i + (first % 3), 3 * count, 0.92),
				hop,
				pace: pace * (0.75 + 0.5 * chance(first, i)),
				deep: 0.004 * i + first * 0.0001,
				...(how !== "swims" && { ends: reached }),
			});
			// (Seen again when all of it is over: it is where it came to lie.)
			return how === "lies"
				? { ...own, keys: [{ ...whole(own.keys), at: 0 }] }
				: own;
		});
	return {
		well: still,
		...all("grain", 37, 201, 0.26, 0.44),
		...all("rod", 25, 261, 0.3, 0.52),
		...all("dot", 32, 301, 0.16, 0.3),
		// (What is nothing but specks turns about, each layer of it another way, until the vinegar is there.)
		...named("haze", 3, (i) => {
			const [side, size] = [i % 2 ? -1 : 1, 1 - 0.035 * i];
			const done = SOUR.from + 0.6 * (SOUR.till - SOUR.from);
			const long = how === "swims" ? 60 : done;
			const till = 57 * i + side * (3 + i) * long;
			const at: V = [0, 0, 0.0004 * i];
			return {
				about: middle,
				keys:
					how === "lies"
						? [{ at: 0, to: at, turn: till, size }]
						: [
								{ at: 0, to: at, turn: 57 * i, size },
								{ at: long, turn: till, ...(how === "ends" && { way: "out" }) },
							],
			};
		}),
	};
};
/** How it is at its last key, all said. */
const whole = (keys: readonly Key[]): Key => Object.assign({}, ...keys) as Key;
const sour = (over: boolean): Played => ({
	about: middle,
	keys: over
		? [{ at: 0, ...sourDrawn(SOUR.wide) }]
		: many(29, (i) => {
				const at = i * 0.35;
				return {
					at,
					...sourDrawn(sourAt(at)),
					turn: 1.4 * i,
					seen: at > SOUR.from,
				};
			}),
});

/** The little eels: where the middle of each is, which way it lies, and how large it is. */
const EELS = [
	[-0.36, 0.44, 18, 0.95],
	[0.42, 0.34, -38, 0.8],
	[-0.02, -0.06, 6, 1.1],
	[0.42, -0.52, 28, 0.85],
	[-0.5, -0.46, -24, 0.9],
] as const;
const JOINTS = 14;
/** Thin at its tail, and a little at its head; each joint is as far from the last as they are large. */
const thick = many(JOINTS, (joint) =>
	Math.min(1, 0.74 + 0.13 * joint, 1 - 0.115 * (joint - (JOINTS - 7))),
);
const lying = thick.map((_, joint) =>
	thick
		.slice(0, joint)
		.reduce((sum, it, i) => sum + 0.036 * (it + thick[i + 1]!), 0),
);
/** How long they wriggle, seconds. */
export const WRIGGLE = 14;
/** A wave goes through each from its head to its tail, and it goes along a little with that. */
const wriggles = (i: number): Played => {
	const [eel, joint] = [Math.floor(i / JOINTS), i % JOINTS];
	const [x, z, lies, large] = EELS[eel]!;
	const a = (lies * Math.PI) / 180;
	const along = large * (lying[joint]! - lying.at(-1)! / 2);
	const high = large * (0.05 + 0.055 * Math.abs(joint / (JOINTS / 2) - 1));
	const size = large * thick[joint]!;
	const bends = 9.2 / large;
	return {
		// (About its own edge, or a small joint would lie deeper, and the next one's edge be drawn across it.)
		about: [0, MID, 0.05],
		keys: many(Math.ceil(WRIGGLE / 0.11), (k): Key => {
			const at = 0.11 * k;
			const wave =
				bends * along - ((2 * Math.PI) / (0.95 + 0.13 * eel)) * at + eel;
			const goes = along + 0.09 * Math.sin(0.5 * at + 2 * eel);
			const off = high * Math.sin(wave);
			return {
				at,
				to: [
					x + goes * Math.cos(a) - off * Math.sin(a),
					z + goes * Math.sin(a) + off * Math.cos(a),
					0.0025 * eel,
				],
				turn:
					-lies - (Math.atan(high * bends * Math.cos(wave)) * 180) / Math.PI,
				size,
			};
		}),
	};
};

const LANES = [0.3, -0.34, 0.06, 0.5, -0.12] as const;
/** When the first darts through and how often; and from when on all is full of them. */
export const DARTS = { first: 1.4, every: 1.7, crowd: 8.4 };
const mouth = (crowd: number): Plays => ({
	spit: still,
	...named("crowd", 3, (i) => ({
		about: middle,
		keys: [
			// (Each smaller than the last, so that none lies right on another.)
			{ at: 0, turn: 47 * i, size: 1 - 0.13 * i, seen: false },
			{ at: crowd + 0.8 * i, seen: true },
			{ at: LONG, turn: 47 * i + (i % 2 ? -1 : 1) * 2.5 * LONG },
		],
	})),
	dart: {
		about: middle,
		keys: many(30, (i): Key[] => {
			const [t, side] = [DARTS.first + DARTS.every * i, i % 2 ? -1 : 1];
			const [z, to] = [LANES[i % 5]!, LANES[(i + 2) % 5]! * 0.4];
			const turn =
				(side < 0 ? 180 : 0) -
				(Math.atan2(to - z, 2.7 * side) * 180) / Math.PI +
				(side < 0 ? 180 : 0);
			return [
				{ at: t, to: [-1.35 * side, z, 0], turn, seen: true, way: "jump" },
				{ at: t + 1.25, to: [1.35 * side, to, 0], turn },
				{ at: t + 1.3, seen: false },
			];
		}).flat(),
	},
	wake: { with: "dart", keys: [{ at: 0 }] },
	...named("top", 5, (i) => {
		const own = hangs(
			(
				[
					[-0.42, -0.28],
					[0.36, -0.5],
					[0.62, 0.22],
					[-0.16, 0.56],
					[-0.72, 0.2],
				] as const
			)[i]!,
			0.01 * i,
			{
				up: 0.05,
				side: 0.07,
				every: 3.4 + 0.5 * i,
				phase: i,
				size: 1 - 0.07 * i,
			},
		);
		return {
			...own,
			keys: own.keys.map((it) => ({
				...it,
				turn: 300 * (1 + 0.14 * i) * it.at,
			})),
		};
	}),
	...named("gnat", 46, (i) =>
		swims(i + 301, {
			from: spread(i, 46, 0.95),
			hop: 0.11,
			pace: 0.42,
			deep: 0.0012 * i,
			wide: 0.98,
			size: 0.85 + 0.12 * (i % 4),
		}),
	),
});

/** The first of thirty; what is in it, larger, and how many; then one after the other, as they are counted; and what it comes to. */
export const COUNT = {
	first: 6.5,
	near: 7.1,
	thousand: 8.3,
	rest: 10.6,
	each: 0.07,
	whole: 13.6,
	drop: 18.4,
	ninety: 20.6,
	million: 23.4,
};
/** It comes up at once, about its own middle. */
const comes = (about: V, at: number): Played => ({
	about,
	keys: [
		{ at: 0, size: 0.6, seen: false },
		{ at: at - 0.3, seen: true },
		{ at, size: 1, way: "out" },
	],
});
/** And it goes again, for what comes after it. */
const until = ({ keys, ...it }: Played, at: number): Played => ({
	...it,
	keys: [...keys, { at, seen: false }],
});
/** It stays as it has come until then, and goes on from there. */
const moved = (it: Played, at: number, key: Omit<Key, "at">): Played => ({
	...it,
	keys: [...it.keys, { at }, { at: at + 0.7, ...key }],
});
const ROUND: V = [-1.32, 2.22, 0];
const counted: Plays = {
	...named("cell", 30, (i) => {
		const at = i ? COUNT.rest + i * COUNT.each : COUNT.first;
		return {
			keys: [
				{ at: 0, seen: false },
				{ at, seen: true },
			],
		};
	}),
	round: {
		about: [-2.03, 1.03, 0],
		keys: [
			{ at: 0, size: 0.03, seen: false },
			{ at: COUNT.near, seen: true },
			{ at: COUNT.near + 0.8, size: 1, way: "out" },
		],
	},
	...Object.assign(
		{},
		...(
			[
				["grain", 8, 401, 0.42],
				["rod", 6, 421, 0.5],
			] as const
		).map(([name, count, first, pace]) =>
			named(name, count, (i) => ({
				...swims(first + i, {
					from: spread(i, count, 0.52),
					hop: 0.2,
					pace,
					deep: 0.003 * i,
					wide: 0.56,
				}),
				with: "round",
				about: ROUND,
			})),
		),
	),
	...named("swarm", 4, (i) => ({
		with: "round",
		about: ROUND,
		keys: [
			{ at: 0, turn: 90 * i },
			{ at: 40, turn: 90 * i + (i % 2 ? 70 : -70) },
		],
	})),
	thousand: until(comes([0.3, 2.5, 0], COUNT.thousand), COUNT.drop),
	signs: comes([1.29, 2.51, 0], COUNT.rest),
	thirty: until(comes([1.85, 2.51, 0], COUNT.rest), COUNT.drop),
	// (What it came to goes up, to be taken as many times again as a drop is larger.)
	whole: moved(comes([0.12, 1.5, 0], COUNT.whole), COUNT.drop, {
		to: [-0.56, 0.82, 0],
		size: 0.65,
	}),
	ninety: comes([1.85, 2.51, 0], COUNT.ninety),
	million: comes([0.9, 1.79, 0], COUNT.million),
};

/** A round of bright water, larger than the picture is high, in the dark: looked at from straight before it. */
const seen = {
	version: 2,
	straight: 0,
	can: ["comeOpen"],
	pages: { any: { from: 0.55, to: 2.45, wide: 2.4 } },
} as const;

export const oneDropViews = {
	lakeview: {
		size: [6.8, 3.2, 0.301],
		...seen,
		version: 3,
		label: "湖の水をのぞく",
		means:
			"What is seen in the water of a lake, with green coils and animals with little legs that dart about; to be put on the floor of a wide dark room by itself",
		plays: { "": lake },
	},
	rainview: {
		size: [6.8, 3.2, 0.331],
		...seen,
		version: 2,
		label: "雨の水をのぞく",
		means:
			"What is seen in clean water, day after day or once; to be put on the floor of a wide dark room by itself",
		...views(
			"rainview",
			"rain: crumbs of earth and no animal; one day after the other goes by, with their number beside it, and after the fourth there are a very few clear ones; the crumbs alone, or with the few; or common water with nothing in it at all",
			{
				"rain-days": days,
				"rain-none": { rain: still, ...earth },
				"rain-some": { rain: still, ...earth, ...few(0.2) },
				"only-water": { rain: still },
			},
		),
	},
	waitdays: {
		size: [10.8, 3.9, 0.021],
		...seen,
		version: 2,
		pages: { any: { from: 0.31, to: 3, wide: 4.7 } },
		label: "水につけた日数",
		means:
			"Three rows one after the other, each with a small sun for every day that a water has stood and what is in it by then: two or three days under the long microscope of Hooke, and only crumbs; three weeks at the small one of Leeuwenhoek, and many animals; four days in the dish of rain, and a few; to be put on the floor of a wide dark room by itself",
		plays: { "": waits },
	},
	pepperview: {
		size: [6.8, 3.2, 0.301],
		...seen,
		label: "コショウの水をのぞく",
		means:
			"What is seen in pepper-water: by day in Delft, or by a candle in London; to be put on the floor of a wide dark room by itself",
		...views(
			"pepperview",
			"follow the one with the slanting end, dust that goes up and down, or clear eggs that swim with their broad end ahead",
			{ "slant-first": pepper, "pepper-dust": dust, "broad-first": bubbles },
		),
	},
	witnessglass: {
		size: [6.8, 3.2, 0.301],
		...seen,
		version: 4,
		label: "牧師たちがのぞいた水",
		means:
			"What the witnesses saw: a swarm of small animals, how vinegar comes to them and they stop one after the other, and how they lie then; or a pipe with fifty parts; to be put on the floor of a wide dark room by itself",
		...views(
			"witnessglass",
			"show the swarm, vinegar that stops it, the swarm after that, or one fiftieth of a pipe",
			{
				"swimming-specks": swarm("swims"),
				"vinegar-stops": { ...swarm("ends"), sour: sour(false) },
				"still-specks": { ...swarm("lies"), sour: sour(true) },
				"one-section": {
					well: still,
					tube: still,
					section: {
						keys: [
							{ at: 0, seen: false },
							{ at: 0.85, seen: true },
						],
					},
				},
			},
		),
	},
	mouthview: {
		size: [6.8, 3.2, 0.301],
		...seen,
		version: 3,
		label: "歯の間から来た生き物",
		means:
			"What is seen of the white matter between teeth: one that darts through as a pike does, some that spin like a top, and a swarm like gnats, until all is full of them; to be put on the floor of a wide dark room by itself",
		...views(
			"mouthview",
			"show the one that darts and those that spin before the swarm, or all of it alive at once",
			{ "darts-first": mouth(DARTS.crowd), "all-alive": mouth(0.3) },
		),
	},
	eelview: {
		size: [6.8, 3.2, 0.301],
		...seen,
		label: "お酢の中の、細い虫",
		means:
			"What is seen in vinegar: five little eels that wriggle, each on its place; to be put on the floor of a wide dark room by itself",
		plays: { "": { sharp: still, ...named("eel", 5 * JOINTS, wriggles) } },
	},
	pipecount: {
		size: [8, 3.6, 0.074],
		...seen,
		version: 3,
		pages: { any: { from: 0.55, to: 2.95, wide: 4.5 } },
		label: "三十に区切ったくだ",
		means:
			"A thin pipe of water parted into thirty: the first part lights up and is shown larger with what swims in it, with 1000 beside it, and then all thirty light up one after the other, with × 30 and = 30000, for how one counts them, and in their place 30000 × 91 = 2730000, for a whole drop; to be put on the floor of a wide dark room by itself",
		plays: { "": counted },
	},
} as const satisfies Record<string, Model>;
