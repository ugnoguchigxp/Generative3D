/**
 * Houses of the Norse about the year 1000. `norseHouse(values, seed)` gives the timbers, the walls, the roof, the doorway and
 * the room each by itself, so that one can be shown without the others; it reads nothing but the algorithms' own files, and
 * needs no page and no three.js. The doorway's sill lies at the origin, and one steps out of it towards +z.
 *
 * What was dug up at L'Anse aux Meadows and in Iceland gives the plan, the breadth of the walls, the courses of turf and the
 * two rows of posts; how high the walls were, how steep the roof and how large the door is not known, and is judged by eye.
 */
import type { Plant } from "../terrain";
import type { Keep } from "../terrain/bits";
import { both, listed, seeded, within } from "../limits";
import { smooth } from "../vector";
import { meshOf, works, type Works } from "../works";
import { room } from "./inside";
import { EAVES, type Plan, planOf } from "./plan";
import { frame, roof } from "./roof";
import { daubWall, doorway, turfWall } from "./walls";

export { meshOf };

/** What may be asked of one; what is not said is as the style has it. */
export type Asked = {
	/** The room: metres long, wide in its middle, and how far its long walls are bowed, 0 to 1. */
	long: number;
	wide: number;
	bow: number;
	wall: { thick: number; high: number; lean: number };
	/** How round the corners are outside, 0 to 1. */
	round: number;
	/** The doorway, and how far along the front it is, 0 (left, as one looks at it) to 1. */
	door: { wide: number; high: number };
	doorAt: number;
	/** The small gable over the door. */
	porch: boolean;
	/** The roof: degrees, how far its ends slope too (0: gables), and what it is of. */
	pitch: number;
	hip: number;
	cover: "turf" | "thatch";
	/** Metres from post to post. The door is in the middle of a bay. */
	bay: number;
	/** Where the smoke goes out, as shares of the ridge from left to right. */
	vents: readonly number[];
	/** Benches along the walls, so deep; and where the fire is. */
	bench: { deep: number } | null;
	hearth: {
		at: readonly [x: number, z: number];
		long: number;
		wide: number;
	} | null;
};

const hall: Asked = {
	long: 13,
	wide: 5.4,
	bow: 0.6,
	wall: { thick: 1.2, high: 1.6, lean: 7 },
	round: 1,
	door: { wide: 1.06, high: 1.9 },
	doorAt: 0.5,
	porch: true,
	pitch: 38,
	hip: 0.75,
	cover: "turf",
	bay: 2.2,
	vents: [0.28, 0.72],
	bench: { deep: 1.15 },
	hearth: { at: [0, -3.9], long: 1.5, wide: 0.8 },
};
export const houseStyles = {
	/** The long hall of turf: Iceland, Greenland, Vinland. */
	"turf-hall": hall,
	/** A small house let into the ground: for weaving, or for those who came along. */
	"pit-hut": {
		...hall,
		long: 3.4,
		wide: 2.7,
		bow: 0,
		wall: { thick: 0.7, high: 0.75, lean: 14 },
		door: { wide: 0.8, high: 1.35 },
		pitch: 42,
		hip: 0.55,
		bay: 1.6,
		vents: [0.5],
		bench: null,
		hearth: null,
	},
	/** The house of a trading town, as at Hedeby: clay on woven sticks, posts leaning against it, a thatched roof with gables. */
	"daub-house": {
		...hall,
		long: 11.6,
		wide: 4.6,
		bow: 0,
		wall: { thick: 0.16, high: 1.75, lean: 0 },
		round: 0,
		door: { wide: 0.95, high: 1.78 },
		doorAt: 0.35,
		porch: false,
		pitch: 39,
		hip: 0,
		cover: "thatch",
		bay: 2.3,
		vents: [0.62],
		hearth: { at: [2, -2.5], long: 1.5, wide: 0.9 },
	},
} as const satisfies Record<string, Asked>;
export type HouseStyle = keyof typeof houseStyles;
export type HouseValues = { style?: HouseStyle } & Partial<Asked>;

export type NorseHouse = {
	values: Asked & { style: HouseStyle };
	/** Boxes of pieces; `meshOf` makes a shape of one. */
	frame: Works;
	walls: Works;
	roof: Works;
	door: Works;
	/** The walls as far as they have been built, 0 to 1. */
	wallsUpTo(share: number): Works;
	/** The room as one sees it from within; the doorway is open then. */
	inside(): Works;
	/** What grows out of the walls, and on the roof. */
	plants: { walls: Plant[]; roof: Plant[] };
	/** The level place it stands on, and the one before the door. */
	keep: Keep[];
	/** How high its ridge is; how far it reaches with all that belongs to it, the stones before the door too: x from, x to, z from, z to. */
	high: number;
	reach: readonly [number, number, number, number];
	/** What is left after a thousand years: how high the grown-over bank stands over the ground there. */
	remains(x: number, z: number): number;
};

function check(v: Asked) {
	within("long", v.long, 2, 60);
	within("wide", v.wide, 1.8, 9);
	within("bow", v.bow, 0, 1);
	within("the wall's thickness", v.wall.thick, 0.08, 2.4);
	within("the wall's height", v.wall.high, 0.4, 3);
	within("the wall's lean", v.wall.lean, 0, 25);
	within("round", v.round, 0, 1);
	within("the door's width", v.door.wide, 0.5, 2.4);
	within("the door's height", v.door.high, 0.9, 2.6);
	within("doorAt", v.doorAt, 0, 1);
	const aside = Math.min(v.doorAt, 1 - v.doorAt) * v.long;
	if (aside < v.door.wide / 2 + 0.7)
		throw new RangeError("the door is too near the corner");
	within("pitch", v.pitch, 15, 60);
	within("hip", v.hip, 0, 1);
	if (!["turf", "thatch"].includes(v.cover))
		throw new RangeError(`cover is turf or thatch, not ${String(v.cover)}`);
	within("bay", v.bay, 1, 6);
	listed("vents", v.vents, 0, 12);
	for (const share of v.vents) within("a vent", share, 0, 1);
	if (v.bench) within("the bench's depth", v.bench.deep, 0.3, 2.5);
	if (v.hearth) {
		both("the hearth's place", v.hearth.at, -60, 60);
		within("the hearth's length", v.hearth.long, 0.3, 10);
		within("the hearth's width", v.hearth.wide, 0.3, 4);
	}
}

/** The house these values and this seed make: the same each time on the same engine. */
export function norseHouse(values: HouseValues, seed: number): NorseHouse {
	seeded(seed);
	const { style = "turf-hall", ...own } = values;
	if (!Object.hasOwn(houseStyles, style))
		throw new RangeError(
			`style is one of ${Object.keys(houseStyles).join(", ")}, not ${String(style)}`,
		);
	const asked: Asked = { ...houseStyles[style], ...own };
	check(asked);
	const plan = planOf(asked, seed);
	const box = (put: (out: Works) => void) => {
		const out = works();
		put(out);
		return out;
	};
	const turf = asked.wall.thick > 0.4;
	const wallsUpTo = (share: number) => {
		within("how far the walls are built", share, 0, 1);
		return box((o) => {
			if (turf) turfWall(o, plan, share);
			else daubWall(o, plan, share);
		});
	};
	const plants: NorseHouse["plants"] = { walls: [], roof: [] };
	const walls = box((o) => {
		if (turf) plants.walls = turfWall(o, plan);
		else daubWall(o, plan);
	});
	const over = box((o) => {
		plants.roof = roof(o, plan);
	});
	const off = asked.wall.thick + EAVES;
	const timbers = box((o) => frame(o, plan));
	const door = box((o) => doorway(o, plan, { porch: asked.porch }));
	return {
		values: { ...asked, style },
		frame: timbers,
		walls,
		roof: over,
		door,
		wallsUpTo,
		inside: () =>
			box((o) => {
				room(o, plan);
				doorway(o, plan, { porch: asked.porch, open: true });
			}),
		plants,
		keep: [
			{
				at: [(plan.left + plan.right) / 2, plan.middle],
				long: plan.right - plan.left + 2 * off,
				wide: 2 * (plan.half(0) + asked.wall.thick),
				soft: 1.6,
				clear: true,
			},
			{ at: [0, 1], long: 2.2, wide: 2.4, soft: 1.2, trodden: 0.8 },
		],
		high: plan.ridge.high,
		reach: reachOf([timbers, walls, over, door]),
		remains: remainsOf(plan),
	};
}

function reachOf(boxes: readonly Works[]): NorseHouse["reach"] {
	const [xs, zs] = [0, 2].map((k) => {
		const ends = [Infinity, -Infinity] as [number, number];
		for (const { position } of boxes)
			for (let i = k; i < position.length; i += 3) {
				ends[0] = Math.min(ends[0], position[i]!);
				ends[1] = Math.max(ends[1], position[i]!);
			}
		return ends;
	}) as [[number, number], [number, number]];
	return [...xs, ...zs];
}

function remainsOf(plan: Plan) {
	const edges = plan.outline(plan.wall.thick / 2, 0.5);
	const [bank, spread] = [
		0.42 * Math.min(1.6, plan.wall.high),
		0.75 * plan.wall.thick + 0.45,
	];
	return (x: number, z: number) => {
		let least = Infinity;
		let which = 0;
		for (const [i, { p }] of edges.entries()) {
			const q = edges[(i + 1) % edges.length]!.p;
			const [ex, ez] = [q[0] - p[0], q[1] - p[1]];
			const t = Math.min(
				1,
				Math.max(0, ((x - p[0]) * ex + (z - p[1]) * ez) / (ex * ex + ez * ez)),
			);
			const d = Math.hypot(x - p[0] - ex * t, z - p[1] - ez * t);
			if (d < least) [least, which] = [d, i];
		}
		if (least > spread) return 0;
		const gate = z > plan.middle ? smooth(0.35, 1, Math.abs(x)) : 1;
		// Here it has slumped further than there.
		const own = 0.72 + 0.4 * plan.chance(Math.floor(which / 4), 131);
		return bank * own * gate * (1 - smooth(0.24, 1, least / spread));
	};
}
