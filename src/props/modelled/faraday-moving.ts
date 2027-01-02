/**
 * How the things of ./faraday.ts and ./faraday-lines.ts move, and when: seconds, metres and degrees that they share, and that
 * test/faraday.test.ts holds against what is said and heard of them.
 */
import type { V } from "../../algorithms/vector";
import { each, from, hidden, sampled } from "./karakuri";
import { type Key, type Played, type Plays, playedAt } from "./playing";

export const still: Played = { keys: [{ at: 0 }] };
/** When the needle of the tube on the table leans: as somebody's magnet goes in and comes out (`plungedAt` in src/play/chores.ts; the test holds the two together). */
/** `stays`: seconds that the needle is over each time, for whoever looks at the hand first. */
export const DIPPED = { in: 2.16, out: 4.28, stays: 0.6 } as const;
/** It grows out of one place. */
export const grows = (
	about: V,
	at: number,
	long: number,
	size: number | V = 0,
): Played => ({
	about,
	keys: [
		{ at: 0, size, seen: false },
		{ at, seen: true },
		{ at: at + long, size: 1, way: "out" },
	],
});
export const only = (names: readonly string[], it: Played): Plays =>
	Object.fromEntries(names.map((name) => [name, it]));
export const named = (name: string, many: number) =>
	Array.from({ length: many }, (_, i) => `${name}-${i}`);
/** Seconds after which nobody looks any more. */
export const LONG = 90;

// --- the needle in its box ---
/** Degrees that it leans at the most when something has happened to it for a moment. */
export const KICK = 36;
type Kick = { at: number; way: 1 | -1 };
/** It is pushed, stays there for so many seconds, comes back, goes a little too far, and is still. */
export const kicked = (
	about: V,
	kicks: readonly Kick[],
	stays = 0,
): Played => ({
	about,
	keys: [
		{ at: 0, turn: 0 },
		...kicks.flatMap(({ at, way }): Key[] => [
			{ at, turn: 0 },
			{ at: at + 0.16, turn: way * KICK, way: "out" },
			{ at: at + 0.34 + stays },
			{ at: at + 0.75 + stays, turn: -way * 9, way: "in" },
			{ at: at + 1.1 + stays, turn: way * 4 },
			{ at: at + 1.4 + stays, turn: 0, way: "out" },
		]),
	],
});

/** A needle is over from the first of these seconds to the last, to the right (1) or the left. */
export const leans = (
	about: V,
	times: readonly { from: number; till: number; way: 1 | -1 }[],
	much: number = KICK,
): Played => ({
	about,
	keys: [
		{ at: 0, turn: 0 },
		...times.flatMap(({ from: at, till, way }): Key[] => [
			{ at, turn: 0 },
			{ at: at + 0.3, turn: way * much, way: "out" },
			{ at: till, turn: way * (much - 5) },
			{ at: till + 0.45, turn: 0, way: "soft" },
		]),
	],
});

// --- the wire that goes round ---
export const HOOK: V = [0, 1.62, 0];
/** Seconds that it takes to go round once. */
export const ROUND = 1.9;
/** From `at` on it goes faster till it is as fast as it stays; `first`: how it stood. */
export const goesRound = (at: number, first = 0): Key[] => [
	{ at: 0, spin: first },
	{ at, spin: first },
	{ at: at + ROUND, spin: first + 180, way: "in" },
	{ at: at + ROUND * (1 + LONG), spin: first + 180 + 360 * LONG },
];
/** The wire that the current goes through is in the place of the other. */
export const flows = (at: number, about: V = HOOK) => {
	const keys = goesRound(at);
	return {
		wire: { about, keys: [...keys.slice(0, 2), { at, seen: false }] },
		"wire-live": {
			about,
			keys: [
				{ at: 0, seen: false, spin: 0 },
				{ at, seen: true, spin: 0 },
				...keys.slice(2),
			],
		},
	} satisfies Plays;
};
export const POST: V = [0.7, 0.165, 0.16];
/** The end of a wire is put to the cell. */
export const joined = (about: V, open: number, at: number): Played => ({
	about,
	keys: [
		{ at: 0, turn: open },
		{ at: at - 0.35, turn: open },
		{ at, turn: 0, way: "in" },
	],
});

// --- the shop ---
export const LEAF: V = [0, 0.83, 0.026];
export const bound = {
	open: hidden,
	leaf: hidden,
	under: still,
	...each("sheet", 5, (k) => ({
		keys: [
			{ at: 0, to: [0, 1.25, 0] as V, seen: false },
			{ at: 0.3 + 0.42 * k, seen: true },
			{ at: 0.7 + 0.42 * k, to: [0, 0, 0] as V, way: "in" as const },
		],
	})),
	thread: from(3),
	cover: {
		keys: [
			{ at: 0, to: [0, 1.3, 0], seen: false },
			{ at: 4, seen: true },
			{ at: 4.7, to: [0, 0, 0], way: "in" },
		],
	},
	frame: {
		keys: [
			{ at: 0 },
			{ at: 3.3 },
			{ at: 3.9, to: [0, 1.6, 0], way: "in" },
			{ at: 3.9, seen: false },
		],
	},
} satisfies Plays;

// --- the glass that is rubbed ---
/** So many times does the bottle go round while the wheel does once: as their drums are wide. */
export const GEAR = 0.365 / 0.095;
export const TURN = 2.4;
/** When a spark jumps, for as long as anybody looks, and how long it is seen. */
export const SPARKS = [6.2, 7.4, 8.6, 9.8, 11, 12.2, 13.4, 14.6] as const;
export const SPARKLES = 0.55;

// --- what is drawn on the page ---
/** Where the point of the pencil is to be on the sheet. */
export const pencilAt = (x: number, y: number): V => [x, y - 0.5, -0.03];
/** Seconds in which the round is drawn; and its pieces: how long each is, in degrees, that comes out from under those before it, which are as long in all. */
export const DRAWS = { from: 1.2, long: 2.4 } as const;
export const ARCS = Array.from(
	{ length: 6 },
	(_, k) => 360 / 2 ** (k ? 6 - k : 5),
);
/** So many degrees on along the round, with the clock from its top. */
export const onRound = (degrees: number) => {
	const a = (degrees * Math.PI) / 180;
	return pencilAt(0.56 * Math.sin(a), 0.98 + 0.56 * Math.cos(a));
};

// --- the needles round a wire ---
export const NEEDLES = 8;
export const ringAt = (k: number): V => {
	const a = -Math.PI / 2 - (2 * Math.PI * k) / NEEDLES;
	return [0.68 * Math.cos(a), 0.55, -0.68 * Math.sin(a)];
};
/** Degrees with the clock from where north is to where a needle points at its place when there is a current. */
export const swung = (k: number) => {
	const much = (247.5 + (360 * k) / NEEDLES) % 360;
	return much > 180 ? much - 360 : much;
};
export const swings = (k: number, at: number, seen = 0): Played => ({
	about: ringAt(k),
	keys: [
		{ at: 0, seen: seen === 0 },
		{ at: seen, seen: true, spin: 0 },
		{ at, spin: 0 },
		{ at: at + 0.35, spin: 1.22 * swung(k), way: "out" },
		{ at: at + 0.7, spin: 0.87 * swung(k) },
		{ at: at + 1, spin: 1.06 * swung(k) },
		{ at: at + 1.3, spin: swung(k), way: "out" },
	],
});
/** Alone it is larger, and points neither to the wire nor away from it at first: so nobody can tell what it will do. */
export const LONE = {
	size: 1.6,
	from: 22.5,
	nearer: [0, 0, -0.08] as V,
} as const;
export const alone = (it: Played): Played => ({
	...it,
	keys: it.keys.map((key, i) => ({
		...key,
		...(i ? {} : { size: LONE.size, to: LONE.nearer }),
		...(key.spin === 0 ? { spin: LONE.from } : {}),
	})),
});
export const others = Array.from({ length: NEEDLES - 1 }, (_, i) => i + 1);

// --- the round that is drawn ---
export const PAGE: V = [0, 0.98, 0];
/** Metres that the ends of the magnet are from the middle of the page. */
export const END = 0.74;
/** Degrees that the wire goes, from over the end of the magnet, till it is at that. */
export const BLOCKED = 249;
/** Seconds in which the page is raised to those who watch, and times as long as in its file that the wire on it is till then. */
export const RAISED = { from: 0.8, till: 2.8, long: 70 } as const;
export const withoutRunning = {
	upright: hidden,
	standing: hidden,
	"runner-small": hidden,
	"runner-large": hidden,
} satisfies Plays;
/** When the arrows on the page are joined to two rounds, if somebody first tells what they are. */
export const GATHERS = 7.8;
/** When the magnet that lies on the page is stood on its end. */
export const STOOD = { from: 0.3, till: 1.5 } as const;
export const roundPage: Plays = {
	upright: hidden,
	...only([...named("mark", 8), ...named("piece", 12)], hidden),
	"runner-small": hidden,
};
/** The wire goes along the large round from then on; it is there from `seen` on. */
export const alongPage = (at: number, seen = 0): Played => ({
	about: PAGE,
	keys: [
		...(seen ? [{ at: 0, seen: false }] : []),
		{ at: seen, turn: 0, seen: true },
		{ at, turn: 0 },
		{ at: at + ROUND, turn: 180, way: "in" },
		{ at: at + ROUND * (1 + LONG), turn: 180 + 360 * LONG },
	],
});

// --- horses ---
export const GALLOP = 6.5;
/** Times that they go round before nobody looks any more. */
export const ROUNDS = Math.ceil(LONG / GALLOP);
export const gallops = (of: (k: number) => Played): Plays => ({
	horse: of(0),
	...each("other", 2, (k) => of(k + 1)),
});

// --- a coil ---
export const COILED: V = [0.98, 0.38, 0.05];
/** The magnet goes in and comes out: when it moves, and for how long. */
export const STROKE = 0.24;
export const PLUNGE = { in: 1.2, out: 6.4 } as const;
/** Metres that it is over its place while it is out. */
const OUT: V = [0, 0.76, 0];
export const plunges = (
	times: readonly { at: number; in: boolean }[],
	out: V = OUT,
): Played => ({
	keys: [
		{ at: 0, to: out },
		...times.flatMap(({ at, in: into }): Key[] => [
			{ at },
			{ at: at + STROKE, to: into ? [0, 0, 0] : out },
		]),
	],
});
export const often = Array.from({ length: Math.ceil(LONG / 0.8) }, (_, i) => ({
	at: 0.8 + 0.8 * i,
	in: i % 2 === 0,
}));

/** For whoever is told of it as it goes: the magnet goes in and out slowly, lies there, and goes on; the needle leans for as long as it moves. */
export const SLOWLY = [
	{ at: 1, long: 2.4, in: true },
	{ at: 6.4, long: 1.8, in: false },
	{ at: 8.8, long: 1, in: true },
	{ at: 12.8, long: 0.9, in: false },
	{ at: 14.2, long: 0.9, in: true },
	{ at: 15.6, long: 0.9, in: false },
	{ at: 17, long: 0.9, in: true },
] as const;
export const slowly: Played = {
	keys: [
		{ at: 0, to: OUT },
		...SLOWLY.flatMap(({ at, long, in: into }): Key[] => [
			{ at },
			{ at: at + long, to: into ? [0, 0, 0] : OUT },
		]),
	],
};

// --- two coils on a ring ---
/** When the left wire is put to the cell, or taken off. */
export const RING = 1.2;
/** Seconds that its needle stays over, for whoever looks at the ring first. */
export const LINGERS = 0.8;
export const CLIP: V = [-0.76, 0.18, 0.2];
export const RINGED: V = [1.35, 0.368, 0.05];

// --- what is asked of the page with three pictures ---
/** Seconds after which the answer is marked: till then somebody tells what they are, and asks. */
export const ANSWERED = 7.8;

// --- the line in the sea ---
export const TIP: V = [0.34, 1.66, -0.02];
/** The mouth of the fish as it lies in the file; when it is pulled up, and when it hangs from the line, and where its mouth is then. */
export const MOUTH: V = [0.5, 0.45, 0.03];
export const LEAP = {
	from: 1,
	till: 2.4,
	hangs: [0.34, 1.42],
	size: 0.88,
} as const;
/** Where its mouth is when so much of the leap is over: up out of the water in a bow, and down to where the line holds it. */
export const leapt = (much: number) => {
	const [x, y] = LEAP.hangs;
	return [
		MOUTH[0] + (x - MOUTH[0]) * much - 0.5 * Math.sin(Math.PI * much),
		MOUTH[1] + (y - MOUTH[1]) * much + 0.62 * Math.sin(Math.PI * much),
	] as const;
};
/** The line, a metre long in the file, from the tip of the rod to there. */
export const taut = (much: number): Omit<Key, "at"> => {
	const [x, y] = leapt(much);
	const [dx, dy] = [x - TIP[0], y - TIP[1]];
	return {
		seen: true,
		size: [1, Math.hypot(dx, dy), 1],
		turn: (Math.atan2(-dx, -dy) * 180) / Math.PI,
	};
};
/** Now and then, and never before it hangs still again. */
export const tugs = Array.from({ length: LONG / 6 }, (_, i) =>
	[1, 2.1, 2.75, 3.9, 5, 5.65].map((at) => at + 6 * i),
).flat();

// --- lines that nobody sees ---
/** Which of the three it is stands in the corner; 0: none of them. */
export const marked = (k: 0 | 1 | 2 | 3): Plays =>
	Object.fromEntries(
		[1, 2, 3].map((it) => [`no-${it}`, it === k ? still : hidden]),
	);
export const MIDDLE = 0.84;
/** Metres from the magnet at which each of the lines goes over its middle. */
export const HEIGHTS = [0.193, 0.338, 0.475, 0.608, 0.776] as const;
export const CUTS = { from: 1.2, till: 5.2 } as const;
/** From between the magnet and the nearest of the lines to beyond the fourth. */
export const REACH = [0.13, 0.69] as const;
/** When it is at so many metres from the magnet. */
export const cutAt = (high: number) =>
	CUTS.from +
	((high - REACH[0]) / (REACH[1] - REACH[0])) * (CUTS.till - CUTS.from);
/** Places along the third of the lines, from the red end on. */
export const ALONG = [
	[0.423, 0.163],
	[0.367, 0.246],
	[0.316, 0.308],
	[0.244, 0.377],
	[0.161, 0.432],
	[0.086, 0.461],
	[-0.012, 0.475],
	[-0.111, 0.46],
	[-0.185, 0.429],
	[-0.267, 0.373],
	[-0.337, 0.302],
	[-0.385, 0.238],
	[-0.439, 0.153],
] as const;
/** The end of the wire is `x` to the right of the middle of the magnet and `y` over it; its cords reach to there from the foot. */
export const held = (
	places: readonly { at: number; x: number; y: number }[],
): Plays => ({
	rod: { keys: places.map(({ at, x, y }) => ({ at, to: [x, y, 0] })) },
	cords: {
		about: [0, 0.02, 0],
		keys: places.map(({ at, x, y }) => ({
			at,
			to: [x, 0, 0],
			size: [1, (MIDDLE - 0.02 + y) / (MIDDLE - 0.02), 1],
		})),
	},
});
export const cut = HEIGHTS.filter((high) => high < REACH[1]);
export const METER: V = [1.38, 0.178, 0.094];
/** The wire stays, and the magnet, with its lines and `small` for the board, comes down to it and goes up again: how high it is, and when. */
export const PASSES = {
	wire: -0.36,
	small: 0.6,
	high: 0.34,
	low: -0.1,
	goes: 2.4,
	back: 7,
	long: 2.4,
} as const;
/** The wire stays under the iron, and the lines swell out over it as that becomes a magnet, and shrink as it is none any more. */
export const SWELLS = {
	wire: -0.42,
	comes: 1.2,
	goes: 4.6,
	long: 1,
	again: 6.4,
} as const;
/** All of it over again, for as long as anybody looks: after `long` seconds it is as it was at first. */
export const overAgain = ({ keys, ...rest }: Played, long: number): Played => ({
	...rest,
	keys: Array.from({ length: Math.ceil(LONG / long) }, (_, i) =>
		keys.map((key) => ({ ...key, at: key.at + i * long })),
	).flat(),
});
/** It leans from the first of these seconds to the last, to the right or the left. */
export const leaning = (
	times: readonly { from: number; till: number; way: 1 | -1 }[],
): Played => ({
	about: METER,
	keys: [
		{ at: 0, turn: 0 },
		...times.flatMap(({ from: at, till, way }): Key[] => [
			{ at: at - 0.2, turn: 0 },
			{ at, turn: way * KICK, way: "out" },
			{ at: (at + till) / 2, turn: way * (KICK - 6) },
			{ at: till, turn: way * KICK },
			{ at: till + 0.35, turn: 0, way: "in" },
		]),
	],
});
/** A line lights up for a moment as it meets the wire: the keys of the line, and besides when it is seen. */
export const flashes = (
	keys: readonly Key[],
	times: readonly number[],
): Played => ({
	about: [0, MIDDLE, 0],
	keys: [
		...keys.map((key) => ({
			...key,
			seen: times.some((at) => key.at > at && key.at < at + 0.3),
		})),
		...times.flatMap((at): Key[] => {
			const { to, size } = playedAt({ keys }, at);
			const after = playedAt({ keys }, at + 0.3);
			return [
				{ at, to, size, seen: true },
				{ at: at + 0.3, to: after.to, size: after.size, seen: false },
			];
		}),
	]
		.sort((a, b) => a.at - b.at)
		.map((key) => ({ ...key, turn: 180 })),
});
export const passing: Played = {
	about: [0, MIDDLE, 0],
	keys: [
		[0, PASSES.high],
		[PASSES.goes, PASSES.high],
		[PASSES.goes + PASSES.long, PASSES.low],
		[PASSES.back, PASSES.low],
		[PASSES.back + PASSES.long, PASSES.high],
	].map(([at, y]) => ({
		at: at!,
		to: [0, y!, 0],
		size: [PASSES.small, PASSES.small, 1],
	})),
};
/** Where the magnet is as the lowest part of the line that is so high over it, were it not small, is at the wire. */
export const metAt = (high: number) => PASSES.wire + PASSES.small * high;
/** When that is: as it comes, and as it goes. */
export const passedAt = (high: number) => {
	const part = (PASSES.high - metAt(high)) / (PASSES.high - PASSES.low);
	return [
		PASSES.goes + PASSES.long * part,
		PASSES.back + PASSES.long * (1 - part),
	] as const;
};
const FLAT: V = [1, 0.02, 1];
export const swell: readonly Key[] = [
	{ at: 0, size: FLAT },
	{ at: SWELLS.comes, size: FLAT },
	{ at: SWELLS.comes + SWELLS.long, size: 1 },
	{ at: SWELLS.goes, size: 1 },
	{ at: SWELLS.goes + SWELLS.long, size: FLAT },
];
/** When a line that is so high in the end goes over the wire: as it swells, and as it shrinks. */
export const swelledAt = (high: number) => {
	const part = (SWELLS.long * (-SWELLS.wire / high - 0.02)) / 0.98;
	return [SWELLS.comes + part, SWELLS.goes + SWELLS.long - part] as const;
};

// --- light in a window ---
export const WHEEL: V = [-1.1, 0.76, 0];
export const MAGNET: V = [0.16, 0.76, 0.23];
export const wheels = (long: number): Key[] => [
	{ at: 0, turn: 0 },
	{ at: 1.2, turn: 0 },
	{ at: 1.2 + long, turn: -180, way: "in" },
	{ at: 1.2 + long * (1 + LONG), turn: -180 - 360 * LONG },
];

// --- lines that become signs ---
export const waves = (from_: number, name: number): Played => ({
	about: [0.32, 0.96, 0.02],
	keys: Array.from({ length: LONG / 1.8 }, (_, i) => from_ + 1.8 * i).flatMap(
		(at): Key[] => [
			{ at: at - 0.01, seen: false },
			{ at: at + 0.22 * name, seen: true },
			{ at: at + 0.22 * name + 0.7, seen: false },
		],
	),
});
/** Seconds at which the waves begin, the telephone is there, and they have come to it. */
export const WAVES = { from: 1.6, phone: 5.6, lit: 6.8 } as const;
export const GROUPS = 5;

// --- a sheet that takes the dust up ---
export const SHEET: V = [0, 0.98, 0.03];
export const OVER = { from: 3, long: 1.4 } as const;
/** It comes near, so that nothing is in its way, and goes round to show its back. */
export const turnedOver = (first: number, before = 0): Key[] =>
	sampled(OVER.from, OVER.long, 14, (much) => ({
		spin: first + 180 * much * much * (3 - 2 * much),
		to: [0, 0, 1.7 * Math.sin(Math.PI * much) + 0.2 * much + before],
	}));

// --- the ring and the plate, drawn so that the lines can be seen with them ---
export const LINKS = 18;
/** When the ring opens out, and how the bar lies there after that; metres between the middles of its pieces, as a ring and as a bar. */
export const OPENS = { from: 1.8, till: 3.2, ring: 0.42, up: 0.22 } as const;
const apart = [(2 * Math.PI * OPENS.ring) / LINKS, 1.05 / (LINKS - 1)] as const;
/** Where a piece of it is, and how it is turned, when so much of that is over: it bends less and less, and nothing of it gets longer at once. */
function linkAt(k: number, part: number) {
	const place = k - (LINKS - 1) / 2;
	const long = apart[0] + (apart[1] - apart[0]) * part;
	const bend = (2 * Math.PI * (1 - part)) / LINKS;
	const angle = place * bend;
	const [x, y] = bend
		? [(Math.sin(angle) * long) / bend, ((1 - Math.cos(angle)) * long) / bend]
		: [place * long, 0];
	const low = (OPENS.up - OPENS.ring) * (1 - part);
	return { x, y: y + low, turn: (-angle * 180) / Math.PI };
}
export const opensOut = (k: number): Played => {
	const x = (k - (LINKS - 1) / 2) * apart[1];
	return {
		about: [x, MIDDLE, 0],
		keys: [
			...sampled(OPENS.from, OPENS.till - OPENS.from, 12, (part) => {
				const at = linkAt(k, part * part * (3 - 2 * part));
				return { to: [at.x - x, at.y, 0] as V, turn: at.turn };
			}),
		],
	};
};
/** The one place of the plate that is left, from the middle of the board; and when it is alone, and over the magnet. */
export const SPOT = [-0.5, 0.55] as const;
/** It turns about its middle, that is so far from there, and comes to a stop. */
const AWAY = [-0.4, -0.25] as const;
export const wheeled = (part: number): Omit<Key, "at"> => {
	const turn = -200 * (1 - part) ** 2;
	const a = (turn * Math.PI) / 180;
	const [x, y] = AWAY;
	return {
		turn,
		to: [
			x - (x * Math.cos(a) + y * Math.sin(a)),
			y - (y * Math.cos(a) - x * Math.sin(a)),
			0,
		],
	};
};
/** Second in which all three needles of the last board lean over at once. */
export const CROSSED = 3;
export const ALONE = {
	shown: 1.2,
	from: 2,
	till: 2.9,
	comes: 3.1,
	there: 3.9,
} as const;

// --- on somebody's table ---
const SMALL = 0.19;
const small = ([x, y, z]: V): V => [x * SMALL, y * SMALL, z * SMALL];
export const [BOXED, FROM_HOOK]: [V, V] = [
	small([0.66, 0.24, 0.094]),
	small([0, 1.62, 0]),
];

/** (The box of the tube is larger: its needle is what they look at.) */
export const BOXED_ALONE: V = [0.4 * 0.29, 0.24 * 0.29, 0.094 * 0.29];

// --- a plate that a magnet goes after ---
/** When the plate begins to turn and the magnet to follow, and the seconds that each takes to go round once. */
export const FOLLOWS = {
	plate: 1.2,
	magnet: 1.8,
	round: 1.5,
	slower: 2.6,
} as const;
/** From `at` on it is turned about the upright, and soon as fast as it stays. */
export const turnsOn = (at: number, round: number, first = 0): Key[] => [
	{ at: 0, spin: first },
	{ at, spin: first },
	{ at: at + round, spin: first + 180, way: "in" },
	{ at: at + round * (1 + LONG), spin: first + 180 + 360 * LONG },
];

// --- a book on a table ---
/** The line that a flap of the paper goes over about, and that of the leaves. */
const FOLD: V = [0.135, 0.0245, 0];
export const flap = (side: 1 | -1, at: number): Played => ({
	about: [side * FOLD[0], FOLD[1], 0],
	keys: [
		{ at: 0, turn: 0 },
		{ at, turn: 0 },
		{ at: at + 0.8, turn: -side * 180, way: "out" },
	],
});

// --- at home ---
/** When the paper is tapped: each time more of what lies on it goes to its line. */
export const TAPS = [4.7, 5.25, 5.8, 6.35] as const;
