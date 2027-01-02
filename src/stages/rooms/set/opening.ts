/** From where a set is seen as a scene opens: all who act there, and as little as can be of bare floor before them. */
import type { P } from "../../../algorithms/rooms";
import type { Box, Site, Taken } from "../../site";
import { ASPECT, seenFrom, tanOf, type View } from "../../view";
import { cornersOf, toSide } from "./boxes";
import { clear, covers, hiddenBy, TALL } from "./sight";

/** What is so near to a mark has to do with whoever is there. */
const ACTS = 0.9;
/** Metres from the floor to the eye, and to the top of a grown-up's head; nobody is missed who is higher than the last. */
const [EYE, GROWN, HEADS] = [1.5, 1.7, 2.15] as const;
/** Degrees of the longest lens, and of one so wide that it pulls apart what is at its rim. */
const [LONG, SHORT] = [24, 58] as const;
/** Parts of the picture that are left free at either side, over the heads and under the feet. */
const FREE = { side: 0.05, over: 0.05, under: 0.05 } as const;
/** How much of what is over is above: as a rule, and if walls that are left away let no more be seen there. */
const ABOVE = [0.8, 1, 0.6, 0.4, 0.2] as const;
/** Degrees by which it is looked at from a side, if somebody stands behind another from straight before them. */
const ASIDE = [0, 8, -8, 16, -16, 24, -24, 34, -34, 45, -45] as const;
/** How much of the height of a picture a grown-up takes, as it ought to be and at the most; who is larger is seen without the place. */
const TAKES = { from: 0.44, to: 0.52, most: 0.66 } as const;
/** Metres from one try to the next, and to whoever is nearest. */
const [APART, NEAR] = [0.3, 1.4] as const;
/** What it is worth that somebody is not seen, that they are so much smaller or larger, that it is seen from a side, that some of what stands there is not in it, and that it is of the room and not of them. */
const WORTH = {
	unseen: 1,
	size: 4,
	aside: 0.15,
	less: 0.12,
	room: 0.15,
	/** That somebody is seen, but for the most part behind something low or beside whoever is before them. */
	veiled: 0.5,
	/** That what is to be read there is behind somebody or cut off at the edge, or is not in it at all. */
	unread: 0.3,
	away: 0.15,
	/** That something is cut off at the front. */
	before: 0.15,
	/** That of what stands there only the part that is next to them is in it. */
	part: 0.2,
};
/** What is no more amiss than this in a picture from straight before them is well enough. */
const WELL = 0.3;
/** So many signs count in full. */
const SIGNS = 2;
/** So much of the way from them to what stands there is in it. */
const PARTS = [0.75, 0.5, 0.25] as const;
/** Metres to either side of the middle of somebody that are to be in it. */
const HALF = 0.28;
/** Metres up to the chest of those who stand and of those who sit: if that is hidden, little but a head is seen. */
const [CHEST, SAT] = [1.15, 0.85] as const;
/** Metres from the line on which somebody is seen to whoever is before them, for nothing of either to be behind the other. */
const BESIDE = 0.55;
/** Metres to either side of somebody that are theirs. */
const THEIRS = 0.35;

type Corner = { x: number; z: number; high: number };
/** Whoever is there; and what there is to be read, with how high up that is. */
export type Actor = { at: P; sits?: string | boolean | undefined };
export type Sign = { at: P; up: number; half: number };
export type Setting = {
	taken: readonly Taken[];
	signs: readonly Sign[];
	site: Site;
	floorAt: (at: P) => number;
	/** All of it, where there is nothing better. */
	whole: View;
};

export function openingOf(
	all: readonly Actor[],
	{ taken, signs, site, floorAt, whole }: Setting,
): View {
	if (!all.length) return whole;
	const tall = taken.filter(({ is, high }) => is === "thing" && high > TALL);
	const low = taken.filter(({ is, on }) => is === "thing" && on === undefined);
	/** What there is to be read, and is not to be. */
	const unread = (view: View) => {
		const see = seenFrom(view);
		const [x, y, z] = view.eye;
		const missed = signs.reduce((sum, { at, up, half }) => {
			const { x: across, y: down, far } = see(at, up);
			const wide = half / (2 * tanOf(view.fov) * far * ASPECT);
			const side = Math.abs(across - 0.5);
			if (far < 0 || side - wide > 0.5 || down < 0) return sum + WORTH.away;
			if (side + wide > 0.49) return sum + WORTH.unread;
			const long = Math.hypot(at[0] - x, at[1] - z);
			const hidden = all.some(({ at: by }) => {
				const part = Math.hypot(by[0] - x, by[1] - z) / long;
				return y + (up - y) * part < GROWN && covers(view.eye, by, at);
			});
			return hidden ? sum + WORTH.unread : sum;
		}, 0);
		// (One or two of them say what place it is: where there are more, all of them are no reason to be so far off.)
		return missed * Math.min(1, SIGNS / signs.length);
	};
	/** What stands so near that no more than its top is in the picture, large and before all else. */
	const before = (view: View) => {
		const see = seenFrom(view);
		return low.filter(({ at, high }) => {
			const [top, foot] = [see(at, high), see(at, floorAt(at))];
			if (foot.far < 0 || Math.abs(top.x - 0.5) > 0.5) return false;
			return foot.y > 1 && top.y < 0.9;
		}).length;
	};
	/** What is not as it ought to be in a picture of them. */
	const amiss = (view: View) => {
		const see = seenFrom(view);
		const sizes = all.map(({ at }) => {
			const [low, high] = [see(at, floorAt(at)), see(at, floorAt(at) + GROWN)];
			const half = HALF / (2 * tanOf(view.fov) * high.far * ASPECT);
			const within = high.far > 0 && Math.abs(high.x - 0.5) + half < 0.5;
			return { high: low.y - high.y, out: !within || high.y < 0 };
		});
		const unseen = all.filter(
			(it, i) =>
				sizes[i]!.out ||
				hiddenBy(view.eye, it, floorAt(it.at), tall) ||
				all.some((by) => by !== it && covers(view.eye, by.at, it.at)),
		).length;
		const mean = sizes.reduce((sum, it) => sum + it.high, 0) / sizes.length;
		const most = Math.max(...sizes.map(({ high }) => high));
		const off = Math.max(0, TAKES.from - mean) + Math.max(0, most - TAKES.to);
		const veiled = all.reduce(
			(sum, it) => sum + veil(view.eye, it, floorAt(it.at), low, all),
			0,
		);
		return (
			unseen * WORTH.unseen +
			veiled * WORTH.veiled +
			off * WORTH.size +
			unread(view) +
			before(view) * WORTH.before
		);
	};
	const acts = (it: Box) => all.some(({ at }) => toSide(at, it) < ACTS);
	const floor = taken.filter(({ on }) => on === undefined);
	const [some, rest] = [floor.filter(acts), floor.filter((it) => !acts(it))];
	const own = some.flatMap(rim);
	const nearer = nearerBy(all);
	// (Whoever stands at the very front may be before all that could be in one picture: then it is of the others.)
	const first = all.reduce((a, b) => (b.at[1] > a.at[1] ? b : a));
	const later =
		all.length > 2
			? some.filter((it) => toSide(first.at, it) >= ACTS).flatMap(rim)
			: [];
	// (Of a thing that nobody has to do with, half is enough.)
	const halves = rest.flatMap(({ is, at: [x, z], high }) =>
		is === "thing" ? [{ x, z, high: Math.min(high, HEADS) }] : [],
	);
	let best = { view: whole, bad: amiss(whole) + WORTH.room };
	const tries = [
		{ shown: [...own, ...halves], costs: 0 },
		{ shown: own, costs: WORTH.less },
		// (Or a part of what is large or stands further off: that it is there is seen from half of it as well.)
		...PARTS.flatMap((part) => [
			{
				shown: nearer([...own, ...halves], part),
				costs: (1 - part) * WORTH.part,
			},
			{
				shown: nearer(own, part),
				costs: WORTH.less + (1 - part) * WORTH.part,
			},
		]),
		...(later.length ? [{ shown: later, costs: WORTH.less }] : []),
	];
	for (const aside of ASIDE) {
		for (const { shown, costs } of tries) {
			const extra = costs + (Math.abs(aside) / 24) * WORTH.aside;
			if (best.bad <= extra + 0.01) continue;
			for (const view of viewsOf(shown, (aside * Math.PI) / 180, site)) {
				const bad = amiss(view) + extra;
				if (bad < best.bad - 0.01) best = { view, bad };
			}
		}
		// (If they are seen well from straight before them, that is where it is seen from.)
		if (!aside && best.bad < WELL) break;
	}
	return best.view;
}

/** How much of somebody is not to be seen, though their face is: behind something, or in part behind somebody. */
function veil(
	eye: View["eye"],
	{ at, sits }: Actor,
	floor: number,
	things: readonly Taken[],
	all: readonly Actor[],
): number {
	const chest: View["eye"] = [at[0], floor + (sits ? SAT : CHEST), at[1]];
	const hidden = things.some(
		(box) => toSide(at, box) > 0.02 && !clear(eye, chest, [box]),
	);
	if (hidden) return 1;
	const beside = all.map(({ at: by }) => besides(eye, by, at));
	return Math.max(0, 1 - Math.min(...beside) / BESIDE);
}
/** Metres from whoever is nearer to the line on which somebody is seen. */
function besides([x, , z]: View["eye"], by: P, at: P): number {
	const [a, b] = [by[0] - x, by[1] - z];
	const [u, v] = [at[0] - x, at[1] - z];
	const far = Math.hypot(u, v);
	if (far < Math.hypot(a, b) + 0.2) return Number.POSITIVE_INFINITY;
	return Math.abs(a * v - b * u) / far;
}

/** The same for whoever is there at some time: for each who are there what has been found stays. */
export function openings(setting: Setting) {
	const known = new Map<string, View>();
	return (all: readonly { at: P; sits: boolean }[]): View | undefined => {
		if (!all.length) return undefined;
		const key = JSON.stringify(all);
		let view = known.get(key);
		if (!view) known.set(key, (view = openingOf(all, setting)));
		return view;
	};
}

/** What stands there as if it were so much of the way from them; they are in it as they are. */
function nearerBy(all: readonly Actor[]) {
	const [xs, zs] = [all.map(({ at }) => at[0]), all.map(({ at }) => at[1])];
	const ends = (on: readonly number[]) =>
		[Math.min(...on) - THEIRS, Math.max(...on) + THEIRS] as const;
	const [across, deep] = [ends(xs), ends(zs)];
	const towards = (v: number, [from, to]: readonly [number, number]) => {
		const near = Math.min(to, Math.max(from, v));
		return (part: number) => near + (v - near) * part;
	};
	const they = all.flatMap(({ at: [x, z] }) =>
		[-THEIRS, THEIRS].map((by) => ({ x: x + by, z, high: HEADS })),
	);
	return (shown: readonly Corner[], part: number): Corner[] => [
		...they,
		...shown.map(({ x, z, high }) => ({
			x: towards(x, across)(part),
			z: towards(z, deep)(part),
			high,
		})),
	];
}
const rim = (it: Taken): Corner[] =>
	cornersOf(it).map(([x, z]) => ({ x, z, high: Math.min(it.high, HEADS) }));
const turned = ({ x, z }: { x: number; z: number }, by: number) => {
	const [c, s] = [Math.cos(by), Math.sin(by)];
	return { x: x * c + z * s, z: z * c - x * s };
};

/** All of it from one side, from far to near, each time through a lens as long as that takes. */
function viewsOf(shown: readonly Corner[], turn: number, site: Site): View[] {
	const points = shown.map((it) => ({ ...turned(it, turn), high: it.high }));
	const out: View[] = [];
	for (let z = site.off.from; z > site.off.to; z -= APART) {
		const near = points.map((it) => z - it.z);
		if (Math.min(...near) < NEAR) break;
		const middle = middleOf(points.map(({ x }, i) => [x, near[i]!]));
		const wide = Math.max(
			...points.map((it, i) => Math.abs(it.x - middle) / near[i]!),
		);
		const up = Math.max(...points.map((it, i) => (it.high - EYE) / near[i]!));
		const down = Math.max(...near.map((far) => EYE / far));
		const high = Math.max(
			(up + down) / (1 - FREE.over - FREE.under),
			(2 * wide) / ASPECT / (1 - 2 * FREE.side),
			GROWN / Math.min(...near) / TAKES.most,
		);
		const fov = Math.max(LONG, (Math.atan(high / 2) * 360) / Math.PI);
		if (fov > SHORT) break;
		const seen = 2 * tanOf(fov);
		const over = FREE.over * seen;
		const spare = seen - up - down - over - FREE.under * seen;
		const view = ABOVE.map((above): View => {
			const aims = up + over + spare * above - seen / 2;
			const eye = turned({ x: middle, z }, -turn);
			const to = turned({ x: middle, z: z - 4 }, -turn);
			return {
				eye: [eye.x, EYE, eye.z],
				to: [to.x, EYE + aims * 4, to.z],
				fov,
			};
		}).find(site.frames);
		if (view) out.push(view);
	}
	return out;
}
/** Where the middle of a picture is to be for as much to be left at the one side as at the other. */
function middleOf(points: readonly P[]): number {
	let middle = 0;
	for (let k = 0, step = 8; k < 24; k++, step *= 0.7) {
		const sides = points.map(([x, far]) => (x - middle) / far);
		middle += Math.sign(Math.max(...sides) + Math.min(...sides)) * step;
	}
	return middle;
}
