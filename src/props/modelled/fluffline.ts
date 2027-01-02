/**
 * What the tale of the fluff has, and when what of it goes: the robot with its mat, its line, and what was made better
 * there before anybody asked what it was for. The shapes are made in scripts/stage-props/fluff.py, which has the same
 * places of the joints of the arm.
 */
import { mix, smooth, type V } from "../../algorithms/vector";
import type { Page } from "../../play/registered";
import type { Model } from "./plans";
import type { Key, Played, Plays } from "./playing";

/**
 * Seconds after a thing has come open at which it goes on: they go by what is said over it in the tale, so they are told
 * here together. scripts/play/tales/the-fluff-robot.json has the words.
 */
export const TIMES = {
	/** The robot of the first scene: when a mat slides, the next one is laid askew, the robot comes near, and another slides. */
	tries: { slips: 13.9, astray: 19.6, near: 24, again: 33.3 },
	/** The short way, after the long one. */
	short: 2.8,
	/** How long it goes fast before it loses the mat. */
	fast: 5.4,
	/** The bolt that goes slowly on until then, and the next, which goes straight on. */
	slow: 7.4,
	straight: 9.2,
	/** Four dabs, after glue all over. */
	dabs: 20.6,
	/** The robot is switched off. */
	off: 1.6,
	/** The hole, the plate over it, and the boxes that have none. */
	hole: 4.9,
	lid: 7.7,
	noHole: 21.6,
	/** The car without a motor at its front. */
	rear: 3.4,
	/** The first cap is put on; the first is taken off; prongs without any go in. */
	capsOn: 7.9,
	capsOff: 4.5,
	plugs: 32.5,
	/** In order, and backwards. */
	order: { fast: 5.1, lamp: 7.3 },
	backwards: { fast: 1.4, by: 4.3 },
	/** The robot that grasps nothing gets its cross. */
	sprays: 5.5,
	/** The piece of the wall begins to fall, and is down. */
	falls: 0.7,
	hits: 2.2,
	/** The robot gives up. */
	stops: 19,
} as const;

type At = readonly [x: number, y: number];
const hidden: Played = { keys: [{ at: 0, seen: false }] };
const still: Played = { keys: [{ at: 0 }] };
/** It is there from one second to another; without the second, from then on. */
const seenFrom = (at: number, till?: number): Played => ({
	keys: [
		...(at > 0 ? [{ at: 0, seen: false }] : []),
		{ at, seen: true },
		...(till === undefined ? [] : [{ at: till, seen: false }]),
	],
});

// --- the arm: where its wrist is to be says how its joints are turned ---

const SHOULDER: At = [1.05, 1.3];
const [UPPER, FORE, HAND] = [1.05, 1, 0.4];
const ELBOW: At = [SHOULDER[0], SHOULDER[1] + UPPER];
/** Its wrist as it lies in its file, which is also where it is when it has its hand up out of the way. */
const UP: At = [ELBOW[0] - FORE, ELBOW[1]];
const degrees = (it: number) => (it * 180) / Math.PI;
/** Turns of the upper arm, of the forearm on it and of the hand on that, which hangs straight down; the elbow is over it. */
function turnsFor([x, y]: At) {
	const [dx, dy] = [x - SHOULDER[0], y - SHOULDER[1]];
	const far = Math.min(UPPER + FORE - 0.005, Math.hypot(dx, dy));
	const upper =
		Math.atan2(dx, dy) +
		Math.acos((UPPER ** 2 + far ** 2 - FORE ** 2) / (2 * UPPER * far));
	const [ex, ey] = [UPPER * Math.sin(upper), UPPER * Math.cos(upper)];
	const fore = Math.atan2(dx - ex, dy - ey) + Math.PI / 2;
	return [degrees(upper), degrees(fore - upper), degrees(-fore)] as const;
}

/** A smooth line through places, by how much of the way has been gone. */
function curve(places: readonly At[]) {
	const at = (i: number) =>
		places[Math.min(places.length - 1, Math.max(0, i))]!;
	return (much: number): At => {
		const all = Math.min(1, Math.max(0, much)) * (places.length - 1);
		const i = Math.min(places.length - 2, Math.floor(all));
		const t = all - i;
		const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
		const mixed = (k: 0 | 1) =>
			0.5 *
			(2 * b[k] +
				(c[k] - a[k]) * t +
				(2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
				(3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3);
		return [mixed(0), mixed(1)];
	};
}
/** As scripts/stage-props/fluff.py draws them. */
const LONG_WAY = curve([
	[-0.2, 1.6],
	[-0.58, 1.84],
	[-0.7, 2.26],
	[-0.42, 2.68],
	[0.05, 2.96],
	[0.6, 2.98],
	[0.98, 2.72],
	[1, 2.24],
	[0.84, 1.8],
	[0.62, 1.5],
]);
const SHORT_WAY = curve([
	[-0.2, 1.6],
	[0.02, 1.76],
	[0.3, 1.76],
	[0.62, 1.5],
]);
const GRASP: At = [-0.24, 1.47];
const LAYS: At = [0.62, 1.5];

type Act =
	/** To there, or along a way, in so many seconds. */
	| { go: At | ((much: number) => At); in: number }
	| { wait: number }
	/** Its fingers. */
	| { grip: "shut" | "open" }
	/** The mat goes with its hand from here on; it slides out of it; or it is let go over the corner of the battery. */
	| { mat: "taken" | "slips" | "laid" }
	| { lamp: "on" | "red" | "off" }
	| { way: "long" | "short" | "none" }
	/** So many batteries go by under it, each in so many seconds. */
	| { by: number; in: number };

const STEP = 0.1;
const TRAY = { left: -1.06, high: 1.06 };
/** The mat as it hangs is made under the fingers of a hand that is up. */
const TIP: At = [UP[0], UP[1] - HAND];
const APART = 2.3;
/** Its own piece of the line, and where it ends. */
const ENDS = 1.7;

/** One battery on a line from `-end` to `end`, `gone` metres on from where it began; what is beyond the ends is not there. */
function onLine(middle: number, end: number, wide: number, round: number) {
	const from = -end - wide / 2;
	const at = ((((middle - from) % round) + round) % round) + from;
	const [left, right] = [
		Math.max(-end, at - wide / 2),
		Math.min(end, at + wide / 2),
	];
	const much = Math.max(0, right - left) / wide;
	return { at, x: (left + right) / 2, much };
}
/** The keys of such a one, that has gone so far by each second. */
function goesAlong(
	middle: number,
	{ end, wide, round }: { end: number; wide: number; round: number },
	gone: (seconds: number) => number,
	till: number,
): Played {
	const keys: Key[] = [];
	let last = Number.POSITIVE_INFINITY;
	for (let i = 0; i <= till / STEP; i++) {
		const { at, x, much } = onLine(middle + gone(i * STEP), end, wide, round);
		const own: Key = {
			at: i * STEP,
			to: [x, 0, 0],
			size: [Math.max(0.0005, much), 1, 1],
			seen: much > 0.002,
			...(at < last - 1 && { way: "jump" }),
		};
		last = at;
		keys.push(own);
	}
	return { about: [0, 0.7, 0.34], keys };
}

/** What the robot does, one after the other. */
function does(
	acts: readonly Act[],
	from: { at?: At; lamp?: "on" | "red" | "off" } = {},
): Plays {
	let now = 0;
	let at: At = from.at ?? UP;
	const wrist: { at: number; to: At }[] = [{ at: 0, to: at }];
	const fingers: Key[] = [{ at: 0 }];
	const lamps: { at: number; is: "on" | "red" | "off" }[] = [
		{ at: 0, is: from.lamp ?? "on" },
	];
	const ways: { at: number; is: "long" | "short" | "none" }[] = [
		{ at: 0, is: "none" },
	];
	const flows: { from: number; till: number; many: number }[] = [];
	const hangs: Key[] = [{ at: 0, seen: false }];
	const lies: Key[] = [{ at: 0 }];
	const askew: Key[] = [{ at: 0, seen: false }];
	let held = false;
	const holds = () => {
		const [x, y] = [at[0] - TIP[0], at[1] - HAND - TIP[1]];
		const up = Math.max(0, at[1] - HAND - TRAY.high);
		const much = Math.min(1, Math.max(0.1, up / 0.52));
		hangs.push({ at: now, to: [x, y, 0], size: [1.15 - 0.15 * much, much, 1] });
		lies.push({ at: now, size: [Math.max(0.02, 1 - 1.15 * much), 1, 1] });
	};
	const moves = (seconds: number, to: (much: number) => At) => {
		const many = Math.max(1, Math.round(seconds / STEP));
		const begun = now;
		for (let i = 1; i <= many; i++) {
			now = begun + (seconds * i) / many;
			at = to(i / many);
			wrist.push({ at: now, to: at });
			if (held) holds();
		}
	};
	for (const act of acts) {
		if ("go" in act) {
			const [was, to] = [at, act.go];
			moves(act.in, (much) => {
				const t = smooth(0, 1, much);
				return typeof to === "function"
					? to(t)
					: [was[0] + (to[0] - was[0]) * t, was[1] + (to[1] - was[1]) * t];
			});
		} else if ("wait" in act) {
			now += act.wait;
			wrist.push({ at: now, to: at });
		} else if ("grip" in act) {
			fingers.push({ at: now, to: fingers.at(-1)!.to ?? [0, 0, 0] });
			now += 0.2;
			fingers.push({ at: now, to: [act.grip === "shut" ? 0.062 : 0, 0, 0] });
			wrist.push({ at: now, to: at });
		} else if ("mat" in act) {
			if (act.mat === "taken") {
				held = true;
				hangs.push({ at: now, seen: true, way: "jump" });
				lies.push({ at: now, seen: true });
				holds();
			} else if (act.mat === "slips") {
				held = false;
				const [x, y] = [at[0] - TIP[0], at[1] - HAND - TIP[1]];
				// (It sinks out of the fingers, and lies in the tray again as if nobody had touched it.)
				hangs.push(
					{ at: now, to: [x, y, 0] },
					{ at: now + 0.35, to: [x - 0.04, y - 0.14, 0], size: [1.05, 0.9, 1] },
					{
						at: now + 0.75,
						to: [GRASP[0] - 0.12 - TIP[0], TRAY.high - TIP[1] + 0.02, 0],
						size: [1.7, 0.1, 1],
						way: "in",
					},
					{ at: now + 0.76, seen: false, way: "jump" },
				);
				lies.push(
					{ at: now, size: lies.at(-1)!.size ?? 1 },
					{ at: now + 0.45, size: [0.4, 1, 1] },
					{ at: now + 0.8, size: [1.02, 1.12, 1] },
					{ at: now + 1.1, size: 1, way: "out" },
				);
			} else {
				held = false;
				hangs.push({ at: now + 0.02, seen: false, way: "jump" });
				askew.push(
					{ at: now, seen: false },
					{ at: now + 0.01, seen: true, size: [0.9, 1.05, 1], way: "jump" },
					{ at: now + 0.35, size: 1, way: "out" },
				);
			}
		} else if ("lamp" in act) lamps.push({ at: now, is: act.lamp });
		else if ("way" in act) ways.push({ at: now, is: act.way });
		else {
			const lasts = act.by * act.in;
			flows.push({ from: now, till: now + lasts, many: act.by });
			now += lasts;
			wrist.push({ at: now, to: at });
		}
	}
	const turns = wrist.map((it) => ({ at: it.at, by: turnsFor(it.to) }));
	const joint = (k: 0 | 1 | 2, about: At, others: object = {}): Played => ({
		about: [...about, 0.1],
		...others,
		keys: turns.map((it): Key => ({ at: it.at, turn: it.by[k] })),
	});
	const when = <T extends string>(list: { at: number; is: T }[], is: T) => ({
		keys: list.map((it): Key => ({ at: it.at, seen: it.is === is })),
	});
	/** Of what goes by, how far that has gone: a battery starts and stops with the line. */
	const gone = (seconds: number) =>
		flows.reduce((sum, { from, till, many }) => {
			const much = Math.min(1, Math.max(0, (seconds - from) / (till - from)));
			const eased = much < 0.06 ? (much * much) / 0.12 : much - 0.03;
			return sum + (APART * many * eased) / 0.97;
		}, 0);
	const way = { end: ENDS, wide: 2, round: 2 * APART };
	const ends = (flows.at(-1)?.till ?? 0) + STEP;
	return {
		upper: joint(0, SHOULDER),
		fore: joint(1, ELBOW, { with: "upper" }),
		hand: joint(2, UP, { with: "fore" }),
		"finger-l": { with: "hand", keys: fingers },
		"finger-r": {
			with: "hand",
			keys: fingers.map(({ to, ...it }) => ({
				...it,
				...(to && { to: [-to[0], 0, 0] as V }),
			})),
		},
		eye: {
			with: "hand",
			keys: lamps.map((it): Key => ({ at: it.at, seen: it.is !== "off" })),
		},
		"lamp-on": when(lamps, "on"),
		"lamp-red": when(lamps, "red"),
		"way-long": when(ways, "long"),
		"way-short": when(ways, "short"),
		"mat-lies": { about: [TRAY.left, TRAY.high - 0.02, 0.1], keys: lies },
		"mat-hangs": { about: [...TIP, 0.1], keys: hangs },
		"mat-askew": { about: [0.62, 0.8, 0.9], keys: askew },
		"pack-0": flows.length ? goesAlong(0, way, gone, ends) : still,
		"pack-1": flows.length ? goesAlong(-APART, way, gone, ends) : hidden,
	};
}

/** It takes the mat by its edge, and has it for a moment. */
const takes = (seconds = 1): Act[] => [
	{ go: [GRASP[0], GRASP[1] + 0.22], in: 0.9 * seconds },
	{ go: GRASP, in: 0.6 * seconds },
	{ grip: "shut" },
	{ mat: "taken" },
];
const loses = (seconds = 1): Act[] => [
	...takes(seconds),
	{ go: [GRASP[0] + 0.06, 1.98], in: 1.1 * seconds },
	{ mat: "slips" },
	{ wait: 0.5 },
	{ go: [GRASP[0] + 0.1, 2.05], in: 0.5 },
	{ grip: "open" },
];
/** To and fro over the short way. */
const quick = (many: number, seconds = 0.62): Act[] =>
	Array.from({ length: many }, (_, i): Act[] => [
		{ go: i % 2 ? (much) => SHORT_WAY(1 - much) : SHORT_WAY, in: seconds },
		{ wait: 0.14 },
	]).flat();
/** Over the tray, here and there: it looks for the mat. */
const looks = (...ways: readonly (readonly [At, number, number])[]): Act[] =>
	ways.flatMap(([go, seconds, wait]): Act[] => [{ go, in: seconds }, { wait }]);

const until = (acts: readonly Act[], second: number): Act[] => {
	const lasts = acts.reduce(
		(sum, it) =>
			sum +
			("go" in it
				? it.in
				: "wait" in it
					? it.wait
					: "grip" in it
						? 0.2
						: "by" in it
							? it.by * it.in
							: 0),
		0,
	);
	if (lasts > second + 1e-6)
		throw new Error(`what is done takes ${lasts} seconds, and not ${second}`);
	return [...acts, { wait: Math.max(0, second - lasts) }];
};

const RESTS: At = [0.3, 2.2];
const tries = (() => {
	const { slips, astray, near, again } = TIMES.tries;
	let acts = until(
		[
			{ wait: 0.6 },
			...looks(
				[[0.3, 2.1], 2.8, 0.4],
				[[-0.1, 1.86], 2.2, 0.6],
				[[-0.55, 1.78], 1.6, 0.6],
				[[-0.3, 1.74], 1.1, 0.5],
			),
		],
		slips - 2.8,
	);
	acts = until([...acts, ...loses()], astray - 4.5);
	acts = until(
		[
			...acts,
			...takes(),
			{ go: [-0.05, 2.06], in: 0.9 },
			{ go: [0.62, 2.02], in: 1 },
			{ go: LAYS, in: 0.9 },
			{ mat: "laid" },
			{ grip: "open" },
			{ go: RESTS, in: 1.4 },
		],
		near,
	);
	acts = until([...acts, { go: [0, 1.68], in: 2.2 }], again - 2.8);
	return [...acts, ...loses()];
})();

const plays: Readonly<Record<string, Plays>> = {
	tries: does(tries),
	slips: does([{ wait: 0.3 }, ...loses(0.9), { lamp: "red" }], {
		at: [-0.3, 1.9],
	}),
	"cuts-way": does(
		[
			...until(
				[{ wait: 0.3 }, { way: "long" }, { go: LONG_WAY, in: 2.3 }],
				TIMES.short,
			),
			{ way: "short" },
			{ wait: 0.3 },
			{ go: (much) => SHORT_WAY(1 - much), in: 0.62 },
			{ wait: 0.14 },
			...quick(16),
		],
		{ at: LONG_WAY(0) },
	),
	"fast-slips": does(
		[
			...until(quick(Math.floor(TIMES.fast / 0.76)), TIMES.fast),
			{ go: [-0.2, 1.75], in: 0.4 },
			...loses(0.75),
			{ lamp: "red" },
		],
		{ at: SHORT_WAY(0) },
	),
	"switched-off": does(
		[
			...until(
				looks([[0.1, 1.8], 0.8, 0.2], [[-0.1, 1.72], 0.5, 0]),
				TIMES.off,
			),
			{ lamp: "off" },
			{ go: UP, in: 2 },
		],
		{ at: [-0.3, 1.74] },
	),
	"lets-by": does([{ wait: 0.4 }, { by: 9, in: 3.6 }], { lamp: "off" }),
	"in-order": does(
		[
			...until(
				[
					{ by: 1, in: 3.6 },
					{ go: SHORT_WAY(0), in: 0.8 },
				],
				TIMES.order.fast,
			),
			...until(quick(3, 0.5), TIMES.order.lamp - TIMES.order.fast),
			{ lamp: "red" },
			{ wait: 0.4 },
			{ lamp: "on" },
			...looks([[0.1, 1.9], 1.4, 0.4], [[-0.2, 1.8], 1.4, 0.4]),
		],
		{ lamp: "off" },
	),
	backwards: does(
		[
			...until(
				[
					{ wait: 0.2 },
					{ lamp: "on" },
					{ go: [0.1, 1.9], in: 0.7 },
					{ go: SHORT_WAY(0), in: 0.5 },
				],
				TIMES.backwards.fast,
			),
			...until(
				[...quick(3, 0.5), { go: UP, in: 0.7 }, { lamp: "off" }],
				TIMES.backwards.by - TIMES.backwards.fast,
			),
			{ by: 4, in: 2.4 },
		],
		{ lamp: "off", at: RESTS },
	),
	"gives-up": does([
		...until(
			[{ wait: 0.2 }, ...loses(), { go: [0, 1.68], in: 2.4 }],
			TIMES.stops - 1.4,
		),
		{ grip: "shut" },
		{ wait: 0.2 },
		{ grip: "open" },
		{ wait: 0.8 },
		{ lamp: "off" },
	]),
};
const seenWith = (from: number, to: number, wide: number): Page => ({
	from,
	to,
	wide,
});

// --- the line ---

const HALL = { end: 4.07, wide: 2, round: 5 * 2.15 };
/** Metres that all of it stands behind its mark, as in scripts/stage-props/fluff.py: whoever is at a table's place is before it. */
const AWAY = 0.7;
const SLOTS = [2.9, 0.75, -1.4, -3.55, -5.7];
/** The first of them gives a little start, stands, and then all of them go. */
const starts = (seconds: number) =>
	0.09 * smooth(0.5, 0.75, seconds) +
	0.34 * Math.max(0, seconds - 1.7) * smooth(1.7, 3.4, seconds);
/** Each that waits behind another comes after it. */
const after = (i: number) => (seconds: number) =>
	starts(seconds - 0.28 * i * (1 - smooth(4, 9, seconds)));
const lineGoes = (gone: (i: number) => (seconds: number) => number): Plays =>
	Object.fromEntries(
		SLOTS.map((at, i) => [`pack-${i}`, goesAlong(at, HALL, gone(i), 70)]),
	);
const waits = (i: number): Played => {
	const { x, much } = onLine(SLOTS[i]!, HALL.end, HALL.wide, HALL.round);
	return {
		about: [0, 0.7, 0.34],
		keys: [
			{
				at: 0,
				to: [x, 0, 0],
				size: [Math.max(0.0005, much), 1, 1],
				seen: much > 0,
			},
		],
	};
};
const atItsEnd: Played = {
	about: [2.75, SHOULDER[1], 0.1 - AWAY],
	keys: [{ at: 0 }],
};

// --- bolts, glue, holes, caps ---

const turned = ([at, spin, down]: readonly [number, number, number]): Key => ({
	at,
	spin,
	to: [0, -down, 0],
});
/** Twice back, which lifts it a little, and then slowly on; later another one on at once, five times as fast. */
const DOWN = 0.28;
/** How high the driver goes off the one that is in, and brings the next one from. */
const LIFT = 0.25;
const { slow: SLOW, straight: STRAIGHT } = TIMES;
const FIRST_BOLT: readonly Key[] = (
	[
		[0, 0, 0],
		[0.6, 0, 0],
		[3, -720, -0.05],
		[3.5, -720, -0.05],
		[SLOW, 360, DOWN],
		[STRAIGHT - 1.4, 360, DOWN],
	] as const
).map(turned);
const NEXT_BOLT: readonly Key[] = (
	[
		[STRAIGHT, 360, 0],
		[STRAIGHT + 1.3, 2160, DOWN],
	] as const
).map(turned);
/** Off the one that is in, over to the next, and down with it. */
const DRIVES: readonly Key[] = [
	...FIRST_BOLT,
	{ at: STRAIGHT - 0.9, to: [0, LIFT, 0], way: "soft" },
	{ at: STRAIGHT - 0.6 },
	...NEXT_BOLT,
];
const bolts: Plays = {
	driver: { about: [0, 0.9, 0.1], keys: DRIVES },
	// What it hangs in goes up and down with it, and does not turn.
	carriage: { keys: DRIVES.map((key) => ({ ...key, spin: 0 })) },
	// The one that is in is no more, and the next comes down in the driver: it does not spring up out of the hole.
	bolt: {
		about: [0, 0.9, 0.1],
		keys: [
			...FIRST_BOLT,
			{ at: STRAIGHT - 0.9, seen: false, way: "jump" },
			{ at: STRAIGHT - 0.6, to: [0, LIFT, 0], seen: true, way: "jump" },
			...NEXT_BOLT,
		],
	},
	back: seenFrom(0.6, 3.1),
	on: {
		keys: [
			{ at: 0, seen: false },
			{ at: 3.5, seen: true },
			{ at: SLOW, seen: false },
			{ at: STRAIGHT, seen: true },
			{ at: STRAIGHT + 1.4, seen: false },
		],
	},
};

/** To and fro over the lid, from the left to the right. */
const SPREADS = 4.6;
const zigzag: Key[] = Array.from({ length: 65 }, (_, i): Key => {
	const much = i / 64;
	const k = (much * 9) % 2;
	return {
		at: 0.4 + SPREADS * much,
		to: [-0.9 + 1.8 * much, 0, 0.34 + 0.56 * (k < 1 ? 1 - 2 * k : 2 * k - 3)],
	};
});
const DABS: readonly (readonly [number, number])[] = [
	[-0.62, 0.7],
	[0.62, 0.7],
	[0.62, -0.04],
	[-0.62, -0.04],
];
const dabbed = (at: number): Played => ({
	about: [0, 0.79, 0],
	keys: [
		{ at: 0, size: 0 },
		{ at, size: 0 },
		{ at: at + 0.16, size: 1, way: "out" },
	],
});
/** So far before the post the nozzle lies in its file: the ram to it is drawn out by what it goes further. */
const RAM = 0.515;
/** The post goes to and fro with the nozzle, the ram besides up and down and out after it. */
const held = (nozzle: readonly Key[]): Plays => ({
	nozzle: { keys: nozzle },
	post: {
		keys: nozzle.map(({ to, ...key }) => ({
			...key,
			...(to && { to: [to[0], 0, 0] as V }),
		})),
	},
	boom: {
		about: [0, 1.27, -RAM],
		keys: nozzle.map(({ to, ...key }) => ({
			...key,
			...(to && {
				to: [to[0], to[1], 0] as V,
				size: [1, 1, 1 + to[2] / RAM] as V,
			}),
		})),
	},
});
/** Each: over it, down, and up again. */
const dabs = (
	first: number,
	every: number,
	before: readonly Key[] = [],
): Plays => ({
	...held([
		...before,
		{
			at: before.length ? first - 1 : 0,
			to: [DABS[0]![0], 0.24, DABS[0]![1]],
		},
		...DABS.flatMap(([x, z], i): Key[] => {
			const at = first + every * i;
			return [
				{ at: at - every * 0.3, to: [x, 0.2, z] },
				{ at, to: [x, 0.03, z], way: "in" },
				{ at: at + every * 0.3, to: [x, 0.24, z], way: "out" },
			];
		}),
	]),
	...Object.fromEntries(
		// (Each of them grows where it is.)
		DABS.map(([x, z], i) => [
			`dab-${i}`,
			{ ...dabbed(first + every * i), about: [x, 0.79, z] as V },
		]),
	),
});

const capped: Plays = Object.fromEntries(
	Array.from({ length: 4 }, (_, i) => [
		`cap-${i}`,
		{
			keys: [
				{ at: 0, to: [0.62, 0, 0], seen: false },
				{
					at: TIMES.capsOn + 0.75 * i,
					to: [0.62, 0, 0],
					seen: true,
					way: "jump",
				},
				{ at: TIMES.capsOn + 0.6 + 0.75 * i, to: [0, 0, 0], way: "out" },
			],
		} satisfies Played,
	]),
);
/** Taken off and thrown away one after the other; later they go in without any. */
const uncapped: Plays = {
	...Object.fromEntries(
		Array.from({ length: 4 }, (_, i) => {
			const at = TIMES.capsOff + 0.7 * (3 - i);
			return [
				`cap-${i}`,
				{
					keys: [
						{ at },
						{ at: at + 0.4, to: [0.42, 0, 0], way: "in" },
						{ at: at + 0.9, to: [0.5, -0.42 - 0.16 * i, 0], way: "in" },
						{ at: at + 0.95, seen: false, way: "jump" },
					],
				} satisfies Played,
			];
		}),
	),
	socket: {
		keys: [
			{ at: 0, seen: false },
			{ at: TIMES.plugs - 2, to: [0.3, 0, 0], seen: true, way: "jump" },
			...[0, 1, 2].flatMap((k): Key[] => {
				const at = TIMES.plugs + 2.6 * k;
				return [
					{ at: at + 0.3, to: [0.3, 0, 0] },
					{ at: at + 1, to: [-0.27, 0, 0], way: "out" },
					{ at: at + 1.9, to: [-0.27, 0, 0] },
					{ at: at + (k === 2 ? 60 : 2.6), to: [k === 2 ? -0.27 : 0.3, 0, 0] },
				];
			}),
		],
	},
};

/** They fall from over the picture into the box; the hill in it grows. */
const rained: Plays = {
	heap: {
		about: [0, 0.12, 0],
		keys: [
			{ at: 0, size: [0.97, 0.84, 0.97] },
			{ at: 0.7, size: [0.97, 0.84, 0.97] },
			{ at: 5, size: 1, way: "out" },
		],
	},
	...Object.fromEntries(
		Array.from({ length: 10 }, (_, i) => {
			const wave = (k: number) => Math.sin(i * 12.9898 + k * 78.233);
			const [x, z] = [0.3 * wave(1), 0.18 * wave(2)];
			const keys: Key[] = [{ at: 0, seen: false }];
			// (Each of them falls three times.)
			for (let k = 0; k < 3; k++) {
				const at = 0.3 + i * 0.16 + k * 1.62;
				keys.push(
					{ at, to: [x, 1.1, z], turn: 40 * wave(3), seen: true, way: "jump" },
					{
						at: at + 0.52,
						to: [x * 1.1, -0.06, z],
						turn: 260 * wave(4),
						way: "in",
					},
					{ at: at + 0.9, seen: k === 2, way: "jump" },
				);
			}
			return [`drop-${i}`, { about: [0, 0.7, 0], keys } satisfies Played];
		}),
	),
};

/** A hole, its plate; then all of it goes off to the right, and boxes that never had one come by. */
const { hole: HOLE, lid: LID, noHole: PLAIN } = TIMES;
const leaves: Key[] = [
	{ at: PLAIN - 1.6, to: [0, 0, 0] },
	{ at: PLAIN, to: [2.6, 0, 0], way: "in" },
];
const CUTS: readonly Key[] = [
	{ at: 0, to: [1.9, 0.6, 0.6] },
	{ at: 0.8, to: [1.9, 0.6, 0.6] },
	{ at: 2.8, to: [0, 0, 0.5], way: "out" },
	{ at: HOLE - 0.5, to: [0, 0, 0.5] },
	{ at: HOLE, to: [0, 0, 0.02], way: "in" },
	{ at: HOLE + 0.2, to: [0, 0, 0.02] },
	{ at: HOLE + 0.8, to: [0.9, 0.35, 0.6], way: "out" },
	{ at: HOLE + 1.1, to: [1.9, 0.6, 0.6] },
	{ at: HOLE + 1.15, seen: false, way: "jump" },
];
const holed: Plays = {
	box: {
		keys: [
			{ at: 0 },
			...leaves,
			...Array.from({ length: 8 }, (_, k): Key[] => [
				{ at: PLAIN + 0.1 + 4.4 * k, to: [-2.6, 0, 0], way: "jump" },
				{ at: PLAIN + 4.4 + 4.4 * k, to: [2.6, 0, 0] },
			]).flat(),
		],
	},
	hole: {
		keys: [
			{ at: 0, seen: false },
			{ at: HOLE, seen: true },
			...leaves,
			{ at: PLAIN + 0.05, seen: false, way: "jump" },
		],
	},
	slug: {
		about: [0, 0.72, 0.2],
		keys: [
			{ at: 0, seen: false },
			{ at: HOLE + 0.35, seen: true, way: "jump" },
			{ at: HOLE + 0.6, to: [0.02, 0, 0.16] },
			{ at: HOLE + 1.05, to: [0.06, -0.62, 0.3], turn: 70, way: "in" },
			{ at: HOLE + 1.4, to: [0.1, -0.62, 0.34], turn: 90 },
			{ at: HOLE + 1.45, seen: false, way: "jump" },
		],
	},
	cutter: { keys: CUTS },
	// Under the arm at its side, and drawn up as high as that is.
	stand: {
		about: [0.52, 0, 0.62],
		keys: CUTS.map(({ to, ...key }) => ({
			...key,
			...(to && {
				to: [to[0], 0, to[2]] as V,
				size: [1, 1 + to[1] / 0.72, 1] as V,
			}),
		})),
	},
	plate: {
		keys: [
			{ at: 0, to: [0, 0.9, 0.3], seen: false },
			{ at: LID - 0.9, to: [0, 0.9, 0.3], seen: true, way: "jump" },
			{ at: LID - 0.25, to: [0, 0, 0.14], way: "out" },
			{ at: LID, to: [0, 0, 0], way: "in" },
			...leaves,
			{ at: PLAIN + 0.05, seen: false, way: "jump" },
		],
	},
};

// --- the other robots, and the wall ---

const drawnOut = (at: number, seconds: number, about: V): Played => ({
	about,
	keys: [
		{ at: 0, size: 0 },
		{ at, size: 0 },
		{ at: at + seconds, size: 1, way: "out" },
	],
});
/** A cross of paint, one stroke and at once the other, from `at` on. */
const crossed = (at: number): Plays => ({
	"cross-1": drawnOut(at, 0.32, [-0.17, 0.69, 0.16]),
	"cross-2": drawnOut(at + 0.42, 0.32, [0.17, 0.69, 0.16]),
	mist: {
		about: [0, 0.52, 0.3],
		keys: [
			{ at: 0, seen: false },
			{ at, to: [-0.16, 0.17, 0], size: 0.5, seen: true, way: "jump" },
			{ at: at + 0.32, to: [0.16, -0.17, 0], size: 0.9 },
			{ at: at + 0.35, seen: false, way: "jump" },
			{
				at: at + 0.42,
				to: [0.16, 0.17, 0],
				size: 0.5,
				seen: true,
				way: "jump",
			},
			{ at: at + 0.74, to: [-0.16, -0.17, 0], size: 0.9 },
			{ at: at + 0.77, seen: false, way: "jump" },
		],
	},
});
/** So many times it comes down beside the piece, shuts, and goes up with nothing. */
const grasps = (times: number): Plays => {
	const each = Array.from({ length: times }, (_, k) => k);
	return {
		arm: {
			about: [0, 0.96, 0],
			keys: each.flatMap((k): Key[] => [
				{ at: 3.4 * k, turn: 0 },
				{ at: 3.4 * k + 1.1, turn: 11, way: "out" },
				{ at: 3.4 * k + 1.5, turn: 11 },
				{ at: 3.4 * k + 1.7, turn: 8.5 },
				{ at: 3.4 * k + 1.9, turn: 11 },
				{ at: 3.4 * k + 2.9, turn: 0, way: "out" },
			]),
		},
		thing: {
			keys: each.flatMap((k): Key[] => [
				{ at: 3.4 * k + 1.5, to: [0.035 * k, 0, 0] },
				{ at: 3.4 * k + 1.7, to: [0.035 * (k + 1), 0, 0], way: "out" },
			]),
		},
	};
};
const idles: Readonly<Record<string, Plays>> = {
	"grasps-air": {
		...grasps(4),
		"cross-1": hidden,
		"cross-2": hidden,
		mist: hidden,
	},
	"grasps-then-sprayed": { ...grasps(1), ...crossed(TIMES.sprays) },
	sprayed: { arm: still, thing: still, ...crossed(0.5) },
	"stands-by": {
		arm: {
			about: [0, 0.96, 0],
			keys: [{ at: 0 }],
			sways: { every: 6, by: 1.2 },
		},
		thing: still,
		"cross-1": hidden,
		"cross-2": hidden,
		mist: hidden,
	},
};

/**
 * What is seen from within of a piece of a wall that turns over about its foot, away from there: it gets lower, by the
 * cosine of how far it has turned.
 */
const { falls: FALLS, hits: HIT } = TIMES;
const HIGH = 3.1;
const turnsOver: Key[] = Array.from({ length: 16 }, (_, i): Key => {
	const t = i / 15;
	const turned = (Math.PI / 2) * t ** 2.4;
	return {
		at: mix(FALLS, HIT, t),
		size: [1 + 0.02 * t, Math.max(0.012, Math.cos(turned)), 1],
		to: [0, 0, -0.5 * HIGH * Math.sin(turned) * 0.7],
	};
});
/** It comes from the right, so far from the middle, goes out through the hole, and away over the dry ground. */
const wheeled = (from: number, x: number): Played => ({
	about: [0, 0, 0],
	keys: [
		{ at: 0, seen: false },
		{ at: from, to: [x, 0, 1.9], seen: true, way: "jump" },
		{ at: from + 2.6, to: [x * 0.18, 0, 0.75], spin: 24 },
		{ at: from + 5.6, to: [x * 0.1, 0.18, -0.85], size: 0.86, spin: 34 },
		{ at: from + 10, to: [x * -0.1 + 0.6, 0.72, -1.75], size: 0.42 },
		{ at: from + 15, to: [x * -0.3 + 1.1, 0.86, -2.05], size: 0.2 },
	],
});
const wall: Plays = {
	slab: {
		about: [0, 0, 0],
		keys: [
			{ at: 0 },
			...turnsOver,
			{ at: HIT + 0.4, seen: false, way: "jump" },
		],
	},
	seams: seenFrom(0, FALLS + 0.15),
	beam: {
		about: [0, 0, 0.12],
		keys: [
			{ at: 0, seen: false },
			{ at: FALLS + 0.5, size: [1, 1, 0.05], seen: true, way: "jump" },
			{ at: HIT, size: 1, way: "in" },
		],
	},
	"cart-0": wheeled(HIT + 0.6, 3.6),
	"cart-1": wheeled(HIT + 3.6, 4),
	"cart-2": wheeled(HIT + 7, 4.4),
	...Object.fromEntries(
		Array.from({ length: 6 }, (_, i) => {
			const x = (i - 2.5) * 0.62;
			return [
				`dust-${i}`,
				{
					about: [0, 0.1, 0],
					keys: [
						{ at: 0, seen: false },
						{
							at: HIT - 0.1,
							to: [x, 0, -0.5],
							size: 0.2,
							seen: true,
							way: "jump",
						},
						{ at: HIT + 0.6, to: [x * 1.35, 0.16, -0.1], size: 1, way: "out" },
						{ at: HIT + 1.9, to: [x * 1.6, 0.05, 0], size: [1.3, 0.05, 1.3] },
						{ at: HIT + 1.95, seen: false, way: "jump" },
					],
				} satisfies Played,
			];
		}),
	),
};

const nobody = "; nobody can carry it, nor stand where it is";
export const fluffline = {
	fluffbot: {
		version: 2,
		label: "ふわふわを貼るロボット",
		means: `A robot taller than anybody, with one arm that is there to lay a mat of fluff on a battery as wide as a car, and its piece of the line${nobody}`,
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"what goes on: it looks for the mat, which slides out of its fingers, lays the next one askew over the corner of the battery, comes near and loses one again (tries); the mat slides out of its fingers at 2.8 seconds (slips); its hand goes a long way round, which is drawn as a line, and then to and fro by a short one, fast (cuts-way); it goes to and fro fast, and then loses a mat, and its lamp goes red (fast-slips); it is switched off after a moment and puts up its arm (switched-off); its arm is up, and batteries go by under it, one in 3.6 seconds (lets-by); a battery goes by, then it goes to and fro fast, then its lamp comes on (in-order); the same from the last to the first, in half the time (backwards); or a mat slides out of its fingers at 3, it comes near, and in the end opens its hand, and its lamp goes out (gives-up)",
			usual: "slips",
			of: [
				"tries",
				"slips",
				"cuts-way",
				"fast-slips",
				"switched-off",
				"lets-by",
				"in-order",
				"backwards",
				"gives-up",
			],
		},
		files: Object.fromEntries(Object.keys(plays).map((it) => [it, "fluffbot"])),
		plays,
		size: [3.42, 3.02, 2.3],
		pages: {
			any: seenWith(0.62, 2.5, 2.5),
			"cuts-way": seenWith(0.6, 3.1, 2.6),
			"lets-by": seenWith(0.4, 2.7, 2.2),
		},
		straight: 0,
	},
	fluff: {
		version: 2,
		label: "ふわふわのマット",
		means:
			"A mat of white fluff, sewn down in squares, that sinks between the two hands it is held by: whoever holds it shows it to those who watch",
		can: ["pickUp", "putDown"],
		size: [0.58, 0.37, 0.12],
		grip: { palm: [0.262, 0.3, 0], into: [-1, 0, 0] },
	},
	fluffspread: {
		version: 1,
		label: "広げた、ふわふわのマット",
		means:
			"The same mat of white fluff as it lies on the floor or a table, one of its corners a little up; it stays flat in the hands too",
		can: ["pickUp", "putDown"],
		size: [0.66, 0.12, 0.5],
		grip: { palm: [0.295, 0.04, 0], into: [-1, 0, 0] },
	},
	packline: {
		version: 2,
		label: "電池の列",
		means: `Nine metres of a line on which batteries as wide as a car stand one behind the other, with the robot that lays the fluff at its end, on the right as one looks at it${nobody}`,
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"whether nothing on it goes on and its lamp is red (choked), or the first battery gives a start at 0.5 seconds and all of them go on from 1.7, by under the robot, whose arm is up and whose lamp is out (flows), or they have gone on for long (keeps-on)",
			usual: "choked",
			of: ["choked", "flows", "keeps-on"],
		},
		files: { choked: "packline", flows: "packline", "keeps-on": "packline" },
		plays: {
			choked: {
				...Object.fromEntries(SLOTS.map((_, i) => [`pack-${i}`, waits(i)])),
				arm: { ...atItsEnd, sways: { every: 4.2, by: 1.6 } },
				"lamp-on": hidden,
				"lamp-red": still,
			},
			flows: {
				...lineGoes(after),
				arm: atItsEnd,
				"lamp-on": hidden,
				"lamp-red": hidden,
			},
			"keeps-on": {
				...lineGoes(() => (seconds) => 0.34 * seconds),
				arm: atItsEnd,
				"lamp-on": hidden,
				"lamp-red": hidden,
			},
		},
		full: true,
		size: [9.18, 2.58, 2.42],
		ahead: -AWAY,
		bulks: [
			{ from: [-3.38, 1.21, -AWAY], to: [3.38, 1.21, -AWAY], round: 1.21 },
		],
	},
	packbolt: {
		version: 2,
		label: "ねじと、締める機械",
		means: `A bolt in the edge of a battery and what turns it, many times as large as they are, to be seen from near: it goes back twice from 0.6 to 3 seconds, then slowly on; and later another goes on at once, five times as fast${nobody}`,
		can: ["comeOpen"],
		of: {
			name: "does",
			means: "it goes in (back-then-on)",
			usual: "back-then-on",
			of: ["back-then-on"],
		},
		files: { "back-then-on": "packbolt" },
		plays: { "back-then-on": bolts },
		size: [1.52, 1.68, 0.96],
		straight: 0,
		pages: { any: seenWith(0.36, 1.66, 1.3) },
	},
	packglue: {
		version: 2,
		label: "電池の上の、のり",
		means: `The lid of a battery and what puts glue on it, to be looked down on${nobody}`,
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"whether glue goes over all of it, from the left to the right by 5 seconds, and later, on a clean one, four dabs are put (all-then-dabs), or the four dabs at once, one each 0.4 seconds (quick-dabs)",
			usual: "all-then-dabs",
			of: ["all-then-dabs", "quick-dabs"],
		},
		files: { "all-then-dabs": "packglue", "quick-dabs": "packglue" },
		plays: {
			"all-then-dabs": {
				...dabs(TIMES.dabs, 0.8, zigzag),
				"all-over": {
					about: [-0.9, 0.79, 0],
					keys: [
						{ at: 0, size: [0.002, 1, 1] },
						{ at: 0.4, size: [0.002, 1, 1] },
						{ at: 0.4 + SPREADS, size: 1 },
						{ at: TIMES.dabs - 2, seen: false, way: "jump" },
					],
				},
			},
			"quick-dabs": { ...dabs(0.4, 0.4), "all-over": hidden },
		},
		size: [2.52, 1.62, 1.66],
		pages: { any: seenWith(0.4, 1.5, 2.2) },
	},
	packhole: {
		version: 2,
		label: "電池の箱の、穴とふた",
		means: `The front of the box of a battery, larger than it is: a hole is cut into it when it has been there for a while, a plate goes over the hole, and later it goes off to the right, and boxes without a hole come by${nobody}`,
		can: ["comeOpen"],
		of: {
			name: "does",
			means: "a hole and its plate (hole-and-plate)",
			usual: "hole-and-plate",
			of: ["hole-and-plate"],
		},
		files: { "hole-and-plate": "packhole" },
		plays: { "hole-and-plate": holed },
		size: [2.92, 1.12, 1.3],
		straight: 0,
		pages: { any: seenWith(0.3, 1.14, 1.9) },
	},
	packplug: {
		version: 1,
		label: "差しこむ棒と、キャップ",
		means: `Four prongs of metal at the side of a battery, their caps, and what they go into in a car, larger than they are${nobody}`,
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"whether after a while a cap is put on each of them (caps-on), or all are taken off and thrown away, and later they go without any into what is in the car, three times (caps-off)",
			usual: "caps-on",
			of: ["caps-on", "caps-off"],
		},
		files: { "caps-on": "packplug", "caps-off": "packplug" },
		plays: {
			"caps-on": { ...capped, socket: hidden },
			"caps-off": uncapped,
		},
		size: [1.92, 1.1, 0.64],
		straight: 0,
		pages: { any: seenWith(0.12, 1.1, 1.5) },
	},
	capbin: {
		version: 1,
		label: "捨てたキャップの箱",
		means: `A box nearly as high as one's waist, full of small caps, into which more of them fall for five seconds${nobody}`,
		can: ["comeOpen"],
		of: {
			name: "does",
			means: "caps fall into it (fills)",
			usual: "fills",
			of: ["fills"],
		},
		files: { fills: "capbin" },
		plays: { fills: rained },
		size: [0.98, 0.86, 0.74],
	},
	idlebot: {
		version: 1,
		label: "いらないロボット",
		means: `A robot of another kind and colour, on wheels, beside a small table with a piece on it that it is to take${nobody}`,
		can: ["comeOpen"],
		of: {
			name: "does",
			means:
				"whether it reaches for the piece again and again and only pushes it away (grasps-air), stands there (stands-by), gets a cross of orange paint on its front from 0.5 to 1.3 seconds (sprayed), or reaches for it once and gets its cross 5.5 seconds after it began (grasps-then-sprayed)",
			usual: "stands-by",
			of: ["grasps-air", "stands-by", "sprayed", "grasps-then-sprayed"],
		},
		files: {
			"grasps-air": "idlebot",
			"stands-by": "idlebot",
			sprayed: "idlebot",
			"grasps-then-sprayed": "idlebot",
		},
		plays: idles,
		size: [1.5, 1.78, 1.02],
		pages: {
			any: seenWith(0.1, 1.76, 1.3),
			sprayed: seenWith(0.2, 1.2, 0.9),
			"grasps-air": seenWith(0.6, 1.76, 1.2),
			"grasps-then-sprayed": seenWith(0.2, 1.76, 1.2),
		},
	},
	wallhole: {
		version: 1,
		label: "切りぬかれる壁",
		means: `A wall eleven metres wide, for the far end of a hall, that looks like the hall's own: a piece of it as high as a gate has been cut round. It falls out at 0.7 seconds and is down at 2.2, the morning is seen, and from 2.8 on three robots with orange crosses are rolled out through the hole, from the right${nobody}`,
		can: ["comeOpen"],
		of: {
			name: "does",
			means: "the piece falls out (falls-out)",
			usual: "falls-out",
			of: ["falls-out"],
		},
		files: { "falls-out": "wallhole" },
		plays: { "falls-out": wall },
		size: [11.42, 4.9, 5],
		straight: 0,
		pages: { any: seenWith(0, 3.6, 5) },
	},
	steelship: {
		version: 1,
		label: "銀色のロケットの足もと",
		means: `The foot of a ship of steel, nine metres through and higher than any picture, on a ring of iron${nobody}`,
		can: [],
		size: [9.24, 15.6, 9.24],
	},
} as const satisfies Record<string, Model>;
